import { unstable_cache } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Category, EffectiveProduct } from '@/types';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

/** Cache tag for everything derived from products/overrides/categories. */
export const PRODUCTS_TAG = 'products';

export async function fetchEffectiveProducts(
  supabase: SupabaseClient,
  options: { includeHidden?: boolean; includeInactive?: boolean } = {},
): Promise<EffectiveProduct[]> {
  async function fetchRows(includeCreatedAt: boolean): Promise<EffectiveProduct[]> {
    const all: EffectiveProduct[] = [];
    const CHUNK = 1000;
    let from = 0;

    while (true) {
      let query = supabase
        .from('effective_products')
        .select('*')
        .order(includeCreatedAt ? 'created_at' : 'name', { ascending: !includeCreatedAt })
        .range(from, from + CHUNK - 1);

      if (includeCreatedAt) query = query.order('name', { ascending: true });
      if (!options.includeInactive) query = query.eq('active', true);
      if (!options.includeHidden) query = query.eq('is_hidden', false);

      const { data, error } = await query;
      if (error) {
        if (includeCreatedAt && error.message.includes('created_at')) {
          return fetchRows(false);
        }
        throw new Error(`Failed to load effective products: ${error.message}`);
      }

      const rows = ((data ?? []) as Record<string, unknown>[]).map((row) => ({
        ...row,
        created_at: includeCreatedAt ? (row.created_at as string | null) : null,
      })) as EffectiveProduct[];
      all.push(...rows);
      if (rows.length < CHUNK) break;
      from += CHUNK;
    }

    return all;
  }

  return fetchRows(true);
}

/** Live inventory counts for the Sync dashboard. */
export interface ProductInventory {
  total: number;
  active: number;
  inactive: number;
  fromHellocash: number;
  manual: number;
  withOverride: number;
}

export async function fetchProductInventory(
  supabase: SupabaseClient,
): Promise<ProductInventory> {
  const base = () => supabase.from('products').select('*', { count: 'exact', head: true });

  const [total, active, fromHellocash, manual, overrides] = await Promise.all([
    base(),
    base().eq('active', true),
    base().eq('source', 'hellocash'),
    base().eq('source', 'manual'),
    supabase.from('product_overrides').select('*', { count: 'exact', head: true }),
  ]);

  const totalN = total.count ?? 0;
  const activeN = active.count ?? 0;

  return {
    total: totalN,
    active: activeN,
    inactive: totalN - activeN,
    fromHellocash: fromHellocash.count ?? 0,
    manual: manual.count ?? 0,
    withOverride: overrides.count ?? 0,
  };
}

export async function fetchCategories(supabase: SupabaseClient): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .order('name', { ascending: true });

  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return (data ?? []) as Category[];
}

/**
 * Cached readers used by the navigated pages (/, /labels, /products). The full
 * ~2000-row product fetch is expensive; caching it (busted by `PRODUCTS_TAG`
 * on every sync/edit) is what stops each menu click from re-querying the DB.
 */
export const getCachedProducts = unstable_cache(
  async (): Promise<EffectiveProduct[]> => fetchEffectiveProducts(getSupabaseAdmin()),
  ['effective-products'],
  { tags: [PRODUCTS_TAG], revalidate: 300 },
);

export const getCachedCategories = unstable_cache(
  async (): Promise<Category[]> => fetchCategories(getSupabaseAdmin()),
  ['categories'],
  { tags: [PRODUCTS_TAG], revalidate: 300 },
);
