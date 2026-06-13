'use server';

import { updateTag } from 'next/cache';

import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { PRODUCTS_TAG } from '@/lib/products/queries';
import { normalizeLabelFontFamily } from '@/lib/labels/fonts';
import type { LabelSettings } from '@/types';

const NUMERIC_FIELDS: (keyof LabelSettings)[] = [
  'tag_w', 'tag_h', 'zoom', 'gap_h', 'gap_v', 'margin',
  'font_mfr', 'font_name', 'font_qty', 'font_price', 'font_unit', 'icon_size',
];

const TEXT_FIELDS: (keyof LabelSettings)[] = [
  'theme', 'currency', 'format', 'font_family', 'price_label', 'accent',
];

export async function saveLabelSettings(formData: FormData) {
  const supabase = getSupabaseAdmin();
  const payload: Record<string, unknown> = { user_id: null };

  for (const key of NUMERIC_FIELDS) {
    const raw = formData.get(key);
    if (typeof raw === 'string' && raw.trim() !== '') {
      const num = Number(raw.replace(',', '.'));
      if (!Number.isNaN(num)) payload[key] = num;
    }
  }

  for (const key of TEXT_FIELDS) {
    const raw = formData.get(key);
    if (typeof raw === 'string' && raw.trim() !== '') {
      payload[key] = key === 'font_family' ? normalizeLabelFontFamily(raw) : raw.trim();
    }
  }

  const { data: existing } = await supabase
    .from('label_settings')
    .select('id')
    .is('user_id', null)
    .maybeSingle();

  const { error } = existing?.id
    ? await supabase.from('label_settings').update(payload).eq('id', existing.id)
    : await supabase.from('label_settings').insert(payload);

  if (error) throw new Error(`Failed to save settings: ${error.message}`);

  updateTag('settings');
  updateTag(PRODUCTS_TAG);
}
