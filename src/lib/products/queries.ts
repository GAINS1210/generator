import type { SupabaseClient } from '@supabase/supabase-js';

import type { Category, EffectiveProduct } from '@/types';

/**
 * Loads effective products (override-wins merge) from the `effective_products`
 * view. Pass any Supabase client (server client for RSC, admin for jobs).
 *
 * Hidden products (local `is_hidden` override) are excluded by default.
 */
export async function fetchEffectiveProducts(
  supabase: SupabaseClient,
  options: { includeHidden?: boolean; includeInactive?: boolean } = {},
): Promise<EffectiveProduct[]> {
  let query = supabase
    .from('effective_products')
    .select(
      'id, source, source_id, name, manufacturer, quantity, unit, price_cents, currency, ean, category_id, category_name, icon, has_override, active',
    )
    .order('name', { ascending: true });

  if (!options.includeInactive) {
    query = query.eq('active', true);
  }

  if (!options.includeHidden) {
    query = query.eq('is_hidden', false);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to load effective products: ${error.message}`);
  }

  return (data ?? []) as EffectiveProduct[];
}

/** Loads all categories sorted by name. */
export async function fetchCategories(
  supabase: SupabaseClient,
): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name')
    .order('name', { ascending: true });

  if (error) {
    throw new Error(`Failed to load categories: ${error.message}`);
  }

  return (data ?? []) as Category[];
}
