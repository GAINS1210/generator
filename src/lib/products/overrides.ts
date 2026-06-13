'use server';

import { randomUUID } from 'crypto';
import { updateTag } from 'next/cache';

import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { parsePriceCents } from '@/lib/labels/format';
import { PRODUCTS_TAG } from '@/lib/products/queries';
import type { ProductEditFields } from '@/types';

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = typeof value === 'string' ? value.trim() : '';
  return str.length > 0 ? str : null;
}

function trimOrNull(value: string | null | undefined): string | null {
  const str = (value ?? '').trim();
  return str.length > 0 ? str : null;
}

function refreshProductViews() {
  // read-your-own-writes: the operator sees their edit immediately.
  updateTag(PRODUCTS_TAG);
}

/**
 * Inline edit of any product. Always writes to product_overrides so the change
 * survives the next helloCash sync (override-wins). Works for manual products
 * too (their base row stays as the original).
 */
export async function saveProductEdit(
  productId: string,
  fields: ProductEditFields,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = getSupabaseAdmin();
    const price = trimOrNull(fields.price);

    const { error } = await supabase.from('product_overrides').upsert(
      {
        product_id: productId,
        display_name: trimOrNull(fields.name),
        manufacturer: trimOrNull(fields.manufacturer),
        quantity: trimOrNull(fields.quantity),
        unit: trimOrNull(fields.unit),
        price_cents: price === null ? null : parsePriceCents(price),
        ean: trimOrNull(fields.ean),
        category_id: trimOrNull(fields.category_id),
      },
      { onConflict: 'product_id' },
    );
    if (error) return { ok: false, error: error.message };

    refreshProductViews();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unbekannter Fehler' };
  }
}

/** Removes the local override, reverting the product to its source values. */
export async function resetProductEdit(
  productId: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('product_overrides')
      .delete()
      .eq('product_id', productId);
    if (error) return { ok: false, error: error.message };
    refreshProductViews();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unbekannter Fehler' };
  }
}

/** Creates a manual product that is independent of the helloCash sync. */
export async function createManualProduct(
  fields: ProductEditFields,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = getSupabaseAdmin();
    const name = trimOrNull(fields.name);
    if (!name) return { ok: false, error: 'Name ist erforderlich.' };

    const price = trimOrNull(fields.price);
    const now = new Date().toISOString();

    const { error } = await supabase.from('products').insert({
      source: 'manual',
      source_id: randomUUID(),
      name,
      manufacturer: trimOrNull(fields.manufacturer),
      quantity: trimOrNull(fields.quantity),
      unit: trimOrNull(fields.unit),
      price_cents: price === null ? null : parsePriceCents(price),
      currency: 'EUR',
      ean: trimOrNull(fields.ean),
      category_id: trimOrNull(fields.category_id),
      active: true,
      last_seen_at: now,
      last_synced_at: now,
    });
    if (error) return { ok: false, error: error.message };

    refreshProductViews();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unbekannter Fehler' };
  }
}

/** Deletes a manual product (and its override). Refuses to delete synced ones. */
export async function deleteManualProduct(
  productId: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const supabase = getSupabaseAdmin();
    const { data: prod } = await supabase
      .from('products')
      .select('source')
      .eq('id', productId)
      .maybeSingle();

    if (!prod) return { ok: false, error: 'Produkt nicht gefunden.' };
    if (prod.source !== 'manual') {
      return { ok: false, error: 'Nur manuell angelegte Produkte können gelöscht werden.' };
    }

    await supabase.from('product_overrides').delete().eq('product_id', productId);
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) return { ok: false, error: error.message };

    refreshProductViews();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unbekannter Fehler' };
  }
}

// ---------------------------------------------------------------------------
// Legacy FormData-based actions (kept for compatibility; not used by the new UI)
// ---------------------------------------------------------------------------
export async function saveOverride(productId: string, formData: FormData) {
  const supabase = getSupabaseAdmin();
  const priceRaw = emptyToNull(formData.get('price'));

  const { error } = await supabase.from('product_overrides').upsert(
    {
      product_id: productId,
      display_name: emptyToNull(formData.get('display_name')),
      manufacturer: emptyToNull(formData.get('manufacturer')),
      quantity: emptyToNull(formData.get('quantity')),
      unit: emptyToNull(formData.get('unit')),
      price_cents: priceRaw === null ? null : parsePriceCents(priceRaw),
      ean: emptyToNull(formData.get('ean')),
      icon: emptyToNull(formData.get('icon')),
      label_note: emptyToNull(formData.get('label_note')),
    },
    { onConflict: 'product_id' },
  );

  if (error) throw new Error(`Failed to save override: ${error.message}`);
  refreshProductViews();
}

export async function resetOverride(productId: string) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('product_overrides')
    .delete()
    .eq('product_id', productId);
  if (error) throw new Error(`Failed to reset override: ${error.message}`);
  refreshProductViews();
}
