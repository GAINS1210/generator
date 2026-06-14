import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

import { createHellocashClient } from '@/lib/hellocash/client';
import { buildCategoryNameMap, mapArticle, type NormalizedArticle } from '@/lib/hellocash/mapArticle';
import { stableHash } from '@/lib/sync/hash';
import type { SyncResult } from '@/types';

const PROVIDER = 'hellocash' as const;

export async function syncHellocash(
  supabase: SupabaseClient,
): Promise<SyncResult> {
  const startedAtMs = Date.now();
  const startedAt = new Date(startedAtMs).toISOString();
  const result: SyncResult = {
    provider: PROVIDER,
    status: 'success',
    created_count: 0,
    updated_count: 0,
    unchanged_count: 0,
    skipped_count: 0,
    imported_count: 0,
    fetched_count: 0,
    total_available: null,
    pages_fetched: 0,
    missing_count: 0,
    category_count: 0,
    category_created_count: 0,
    categorized_count: 0,
    uncategorized_count: 0,
    protected_override_count: 0,
    duration_ms: 0,
  };

  try {
    const client = createHellocashClient();
    const [{ articles, totalAvailable, pagesFetched }, categories] = await Promise.all([
      client.fetchArticles(),
      client.fetchCategories(),
    ]);
    result.fetched_count = articles.length;
    result.total_available = totalAvailable;
    result.pages_fetched = pagesFetched;
    result.category_count = categories.length;
    const categoryNameById = buildCategoryNameMap(categories);

    const normalized = articles
      .map((article) => mapArticle(article, categoryNameById))
      .filter((a): a is NormalizedArticle => a !== null);

    // Articles that arrived but lacked a usable id were dropped by mapArticle.
    result.skipped_count = articles.length - normalized.length;

    // Load all existing hashes in one query.
    const { data: cacheRows } = await supabase
      .from('sync_cache')
      .select('external_id, payload_hash')
      .eq('provider', PROVIDER);

    const hashByExternalId = new Map<string, string>(
      (cacheRows ?? []).map((r) => [r.external_id as string, r.payload_hash as string]),
    );

    const now = new Date().toISOString();
    const seenExternalIds: string[] = [];
    const [categorySync, existingCategoryIdBySourceId, protectedOverrides] = await Promise.all([
      ensureCategories(supabase, normalized, categories.map((category) => category.name)),
      loadExistingCategoryIds(supabase),
      countProtectedOverrides(supabase),
    ]);
    const categoryIdByName = categorySync.idByName;
    result.category_created_count = categorySync.createdCount;
    result.protected_override_count = protectedOverrides;

    // Buckets for batch writes.
    const unchangedIds: string[] = [];
    const changedProducts: ReturnType<typeof buildProductRow>[] = [];
    const changedCacheRows: ReturnType<typeof buildCacheRow>[] = [];

    for (const article of normalized) {
      seenExternalIds.push(article.external_id);
      if (article.category_name && categoryIdByName.has(article.category_name)) {
        result.categorized_count += 1;
      } else {
        result.uncategorized_count += 1;
      }
      const payloadHash = stableHash(article);
      const previousHash = hashByExternalId.get(article.external_id);

      if (previousHash === payloadHash) {
        unchangedIds.push(article.external_id);
        result.unchanged_count += 1;
      } else {
        const isNew = previousHash === undefined;
        changedProducts.push(
          buildProductRow(
            article,
            payloadHash,
            now,
            existingCategoryIdBySourceId.get(article.external_id) ??
              (article.category_name ? categoryIdByName.get(article.category_name) : null) ??
              null,
          ),
        );
        changedCacheRows.push(buildCacheRow(article, payloadHash, now));

        if (isNew) result.created_count += 1;
        else result.updated_count += 1;
      }
    }

    // Batch-write changed products and cache rows.
    if (changedProducts.length > 0) {
      const CHUNK = 200;
      for (let i = 0; i < changedProducts.length; i += CHUNK) {
        await supabase
          .from('products')
          .upsert(changedProducts.slice(i, i + CHUNK), { onConflict: 'source,source_id' });
        await supabase
          .from('sync_cache')
          .upsert(changedCacheRows.slice(i, i + CHUNK), { onConflict: 'provider,external_id' });
      }
    }

    // Batch-touch unchanged timestamps.
    if (unchangedIds.length > 0) {
      const CHUNK = 500;
      for (let i = 0; i < unchangedIds.length; i += CHUNK) {
        const chunk = unchangedIds.slice(i, i + CHUNK);
        await supabase
          .from('sync_cache')
          .update({ last_seen_at: now, last_synced_at: now })
          .eq('provider', PROVIDER)
          .in('external_id', chunk);
        await supabase
          .from('products')
          .update({ last_seen_at: now, last_synced_at: now, active: true, missing_since: null })
          .eq('source', PROVIDER)
          .in('source_id', chunk);
      }
    }

    result.missing_count = await flagMissing(supabase, seenExternalIds, now);

    result.imported_count =
      result.created_count + result.updated_count + result.unchanged_count;
  } catch (error) {
    result.status = 'error';
    result.error_message =
      error instanceof Error ? error.message : 'Unknown sync error';
  }

  result.duration_ms = Date.now() - startedAtMs;

  const finishedAt = new Date().toISOString();
  const baseRow = {
    provider: PROVIDER,
    status: result.status,
    imported_count: result.imported_count,
    created_count: result.created_count,
    updated_count: result.updated_count,
    unchanged_count: result.unchanged_count,
    skipped_count: result.skipped_count,
    error_message: result.error_message ?? null,
    started_at: startedAt,
    finished_at: finishedAt,
  };

  // Try to log the full diagnostics (migration 0004). If those columns don't
  // exist yet (deployed before the migration was applied), fall back to the
  // base columns so the sync itself still succeeds.
  const { error: insertError } = await supabase.from('sync_runs').insert({
    ...baseRow,
    fetched_count: result.fetched_count,
    total_available: result.total_available,
    pages_fetched: result.pages_fetched,
    missing_count: result.missing_count,
    duration_ms: result.duration_ms,
    category_count: result.category_count,
    category_created_count: result.category_created_count,
    categorized_count: result.categorized_count,
    uncategorized_count: result.uncategorized_count,
    protected_override_count: result.protected_override_count,
  });

  if (insertError) {
    await supabase.from('sync_runs').insert(baseRow);
  }

  return result;
}

function buildProductRow(
  article: NormalizedArticle,
  payloadHash: string,
  now: string,
  categoryId: string | null,
) {
  return {
    source: PROVIDER,
    source_id: article.external_id,
    category_id: categoryId,
    name: article.name,
    manufacturer: article.manufacturer,
    quantity: article.quantity,
    unit: article.unit,
    price_cents: article.price_cents,
    currency: article.currency,
    ean: article.ean,
    active: true,
    missing_since: null,
    payload_hash: payloadHash,
    last_seen_at: now,
    last_synced_at: now,
  };
}

function buildCacheRow(
  article: NormalizedArticle,
  payloadHash: string,
  now: string,
) {
  return {
    provider: PROVIDER,
    external_id: article.external_id,
    payload_hash: payloadHash,
    last_seen_at: now,
    last_synced_at: now,
    raw_payload: article as unknown as Record<string, unknown>,
  };
}

async function ensureCategories(
  supabase: SupabaseClient,
  articles: NormalizedArticle[],
  knownCategoryNames: string[] = [],
): Promise<{ idByName: Map<string, string>; createdCount: number }> {
  const articleCategoryNames = articles
    .map((a) => a.category_name)
    .filter((n): n is string => Boolean(n));
  const names = Array.from(
    new Set(
      [...knownCategoryNames, ...articleCategoryNames]
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  );

  let createdCount = 0;

  if (names.length > 0) {
    const { data: existing } = await supabase.from('categories').select('name');
    const existingNames = new Set((existing ?? []).map((row) => row.name as string));
    const missingNames = names.filter((name) => !existingNames.has(name));

    if (missingNames.length > 0) {
      await supabase
        .from('categories')
        .insert(missingNames.map((name) => ({ name })));
      createdCount = missingNames.length;
    }
  }

  const { data } = await supabase.from('categories').select('id, name');
  const map = new Map<string, string>();
  for (const row of data ?? []) {
    map.set(row.name as string, row.id as string);
  }
  return { idByName: map, createdCount };
}

async function loadExistingCategoryIds(
  supabase: SupabaseClient,
): Promise<Map<string, string>> {
  const { data } = await supabase
    .from('products')
    .select('source_id, category_id')
    .eq('source', PROVIDER)
    .not('category_id', 'is', null);

  const map = new Map<string, string>();
  for (const row of data ?? []) {
    map.set(row.source_id as string, row.category_id as string);
  }
  return map;
}

async function countProtectedOverrides(supabase: SupabaseClient): Promise<number> {
  const { count } = await supabase
    .from('product_overrides')
    .select('*', { count: 'exact', head: true });

  return count ?? 0;
}

async function flagMissing(
  supabase: SupabaseClient,
  seenExternalIds: string[],
  now: string,
): Promise<number> {
  const { data: existing } = await supabase
    .from('products')
    .select('id, source_id, active')
    .eq('source', PROVIDER);

  const seen = new Set(seenExternalIds);
  const missingIds = (existing ?? [])
    .filter((p) => p.active !== false && !seen.has(p.source_id as string))
    .map((p) => p.id as string);

  if (missingIds.length > 0) {
    const CHUNK = 500;
    for (let i = 0; i < missingIds.length; i += CHUNK) {
      await supabase
        .from('products')
        .update({ active: false, missing_since: now })
        .in('id', missingIds.slice(i, i + CHUNK));
    }
  }

  return missingIds.length;
}
