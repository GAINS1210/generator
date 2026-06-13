import type { SupabaseClient } from '@supabase/supabase-js';
import type { Category, EffectiveProduct } from '@/types';

export async function fetchEffectiveProducts(
  supabase: SupabaseClient,
  options: { includeHidden?: boolean; includeInactive?: boolean } = {},
): Promise<EffectiveProduct[]> {
  const all: EffectiveProduct[] = [];
  const CHUNK = 1000;
  let from = 0;

  while (true) {
    let query = supabase
      .from('effective_products')
      .select(
        'id, source, source_id, name, manufacturer, quantity, unit, price_cents, currency, ean, category_id, category_name, icon, has_override, active',
      )
      .order('name', { ascending: true })
      .range(from, from + CHUNK - 1);

    if (!options.includeInactive) query = query.eq('active', true);
    if (!options.includeHidden) query = query.eq('is_hidden', false);

    const { data, error } = await query;
    if (error) throw new Error(`Failed to load effective products: ${error.message}`);

    const rows = (data ?? []) as EffectiveProduct[];
    all.push(...rows);
    if (rows.length < CHUNK) break;
    from += CHUNK;
  }

  return all;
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
