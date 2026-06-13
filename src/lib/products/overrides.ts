'use server';

import { revalidatePath } from 'next/cache';

import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { parsePriceCents } from '@/lib/labels/format';

function emptyToNull(value: FormDataEntryValue | null): string | null {
  const str = typeof value === 'string' ? value.trim() : '';
  return str.length > 0 ? str : null;
}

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

  revalidatePath(`/products/${productId}`);
  revalidatePath('/products');
}

export async function resetOverride(productId: string) {
  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from('product_overrides')
    .delete()
    .eq('product_id', productId);

  if (error) throw new Error(`Failed to reset override: ${error.message}`);

  revalidatePath(`/products/${productId}`);
  revalidatePath('/products');
}
