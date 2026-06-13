import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

import { createHellocashClient } from '@/lib/hellocash/client';
import { mapArticle, type NormalizedArticle } from '@/lib/hellocash/mapArticle';
import { stableHash } from '@/lib/sync/hash';
import type { SyncResult } from '@/types';

const PROVIDER = 'hellocash' as const;

/**
 * Reads all articles from helloCash and reconciles them into Supabase.
 *
 * Guarantees:
 *  - helloCash is only READ, never written.
 *  - `product_overrides` (local edits) are never touched here.
 *  - Unchanged articles (same payload hash) are skipped — only `last_seen_at`
 *    / `last_synced_at` are bumped.
 *  - Articles that disappear from helloCash are flagged inactive, never
 *    hard-deleted.
 *
 * Pass the admin (service-role) client so RLS doesn't block the writes.
 */
export async function syncHellocash(
  supabase: SupabaseClient,
): Promise<SyncResult> {
  const startedAt = new Date().toISOString();
  const result: SyncResult = {
    provider: PROVIDER,
    status: 'success',
    created_count: 0,
    updated_count: 0,
    unchanged_count: 0,
    skipped_count: 0,
    imported_count: 0,
  };

  try {
    const client = createHellocashClient();
    const articles = await client.fetchArticles();

    const normalized = articles
      .map(mapArticle)
      .filter((a): a is NormalizedArticle => a !== null);

    // Ensure all referenced categories exist, then map name -> id.
    const categoryIdByName = await ensureCategories(supabase, normalized);

    // Existing cache entries for this provider, keyed by external_id.
    const { data: cacheRows } = await supabase
      .from('sync_cache')
      .select('external_id, payload_hash')
      .eq('provider', PROVIDER);

    const hashByExternalId = new Map<string, string>(
      (cacheRows ?? []).map((r) => [r.external_id as string, r.payload_hash as string]),
    );

    const now = new Date().toISOString();
    const seenExternalIds: string[] = [];

    for (const article of normalized) {
      seenExternalIds.push(article.external_id);
      const payloadHash = stableHash(article);
      const previousHash = hashByExternalId.get(article.external_id);

      if (previousHash === payloadHash) {
        // Unchanged: touch timestamps only, leave source + overrides alone.
        await touchUnchanged(supabase, article.external_id, now);
        result.unchanged_count += 1;
        continue;
      }

      const isNew = previousHash === undefined;
      await upsertSourceProduct(supabase, article, categoryIdByName, payloadHash, now);
      await upsertCache(supabase, article, payloadHash, now);

      if (isNew) {
        result.created_count += 1;
      } else {
        result.updated_count += 1;
      }
    }

    // Flag products that vanished from helloCash as inactive (never delete).
    await flagMissing(supabase, seenExternalIds, now);

    result.imported_count =
      result.created_count + result.updated_count + result.unchanged_count;
  } catch (error) {
    result.status = 'error';
    result.error_message =
      error instanceof Error ? error.message : 'Unknown sync error';
  }

  await supabase.from('sync_runs').insert({
    provider: PROVIDER,
    status: result.status,
    imported_count: result.imported_count,
    created_count: result.created_count,
    updated_count: result.updated_count,
    unchanged_count: result.unchanged_count,
    skipped_count: result.skipped_count,
    error_message: result.error_message ?? null,
    started_at: startedAt,
    finished_at: new Date().toISOString(),
    raw_result: {
      created: result.created_count,
      updated: result.updated_count,
      unchanged: result.unchanged_count,
      skipped: result.skipped_count,
    },
  });

  return result;
}

async function ensureCategories(
  supabase: SupabaseClient,
  articles: NormalizedArticle[],
): Promise<Map<string, string>> {
  const names = Array.from(
    new Set(
      articles
        .map((a) => a.category_name)
        .filter((n): n is string => Boolean(n)),
    ),
  );

  if (names.length > 0) {
    await supabase
      .from('categories')
      .upsert(names.map((name) => ({ name })), { onConflict: 'name' });
  }

  const { data } = await supabase.from('categories').select('id, name');
  const map = new Map<string, string>();
  for (const row of data ?? []) {
    map.set(row.name as string, row.id as string);
  }
  return map;
}

async function upsertSourceProduct(
  supabase: SupabaseClient,
  article: NormalizedArticle,
  categoryIdByName: Map<string, string>,
  payloadHash: string,
  now: string,
): Promise<void> {
  const categoryId = article.category_name
    ? categoryIdByName.get(article.category_name) ?? null
    : null;

  await supabase.from('products').upsert(
    {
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
      api_snapshot: article as unknown as Record<string, unknown>,
    },
    { onConflict: 'source,source_id' },
  );
}

async function upsertCache(
  supabase: SupabaseClient,
  article: NormalizedArticle,
  payloadHash: string,
  now: string,
): Promise<void> {
  await supabase.from('sync_cache').upsert(
    {
      provider: PROVIDER,
      external_id: article.external_id,
      payload_hash: payloadHash,
      last_seen_at: now,
      last_synced_at: now,
      raw_payload: article as unknown as Record<string, unknown>,
    },
    { onConflict: 'provider,external_id' },
  );
}

async function touchUnchanged(
  supabase: SupabaseClient,
  externalId: string,
  now: string,
): Promise<void> {
  await supabase
    .from('sync_cache')
    .update({ last_seen_at: now, last_synced_at: now })
    .eq('provider', PROVIDER)
    .eq('external_id', externalId);

  await supabase
    .from('products')
    .update({ last_seen_at: now, last_synced_at: now, active: true, missing_since: null })
    .eq('source', PROVIDER)
    .eq('source_id', externalId);
}

async function flagMissing(
  supabase: SupabaseClient,
  seenExternalIds: string[],
  now: string,
): Promise<void> {
  // Mark hellocash products not seen in this run as inactive. Supabase has no
  // "not in (huge list)" sugar, so filter client-side via a fetch of ids.
  const { data: existing } = await supabase
    .from('products')
    .select('id, source_id, active')
    .eq('source', PROVIDER);

  const seen = new Set(seenExternalIds);
  const missingIds = (existing ?? [])
    .filter((p) => p.active !== false && !seen.has(p.source_id as string))
    .map((p) => p.id as string);

  if (missingIds.length > 0) {
    await supabase
      .from('products')
      .update({ active: false, missing_since: now })
      .in('id', missingIds);
  }
}
