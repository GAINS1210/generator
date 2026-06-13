'use server';

import { revalidatePath } from 'next/cache';

import { createClient } from '@/lib/supabase/server';
import { parsePriceCents } from '@/lib/labels/format';

/**
 * Server actions for local product overrides.
 *
 * Overrides are ALWAYS local: they are written to `product_overrides` and never
 * sent back to helloCash. Empty fields are stored as null so the effective
 * value falls back to the source data.
 */

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Unauthorized');
  }
  return supabase;
}

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = typeof value === 'string' ? value.trim() : '';
  return str.length > 0 ? str : null;
}

export async function saveOverride(productId: string, formData: FormData) {
  const supabase = await requireUser();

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

  if (error) {
    throw new Error(`Failed to save override: ${error.message}`);
  }

  revalidatePath(`/products/${productId}`);
  revalidatePath('/products');
}

/** Removes the local override; effective values revert to source data. */
export async function resetOverride(productId: string) {
  const supabase = await requireUser();

  const { error } = await supabase
    .from('product_overrides')
    .delete()
    .eq('product_id', productId);

  if (error) {
    throw new Error(`Failed to reset override: ${error.message}`);
  }

  revalidatePath(`/products/${productId}`);
  revalidatePath('/products');
}
