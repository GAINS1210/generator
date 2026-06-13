'use server';

import { revalidatePath } from 'next/cache';

import { createClient } from '@/lib/supabase/server';
import type { LabelSettings } from '@/types';

/**
 * Persists the global label settings (user_id null). There is at most one
 * global row, so we update it in place or insert if none exists yet — no
 * destructive delete-then-insert.
 */

const NUMERIC_FIELDS: (keyof LabelSettings)[] = [
  'tag_w',
  'tag_h',
  'zoom',
  'gap_h',
  'gap_v',
  'margin',
  'font_mfr',
  'font_name',
  'font_qty',
  'font_price',
  'font_unit',
  'icon_size',
];

const TEXT_FIELDS: (keyof LabelSettings)[] = [
  'theme',
  'currency',
  'format',
  'font_family',
  'price_label',
  'accent',
];

export async function saveLabelSettings(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error('Unauthorized');
  }

  const payload: Record<string, unknown> = { user_id: null };

  for (const key of NUMERIC_FIELDS) {
    const raw = formData.get(key);
    if (typeof raw === 'string' && raw.trim() !== '') {
      const num = Number(raw.replace(',', '.'));
      if (!Number.isNaN(num)) {
        payload[key] = num;
      }
    }
  }

  for (const key of TEXT_FIELDS) {
    const raw = formData.get(key);
    if (typeof raw === 'string' && raw.trim() !== '') {
      payload[key] = raw.trim();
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

  if (error) {
    throw new Error(`Failed to save settings: ${error.message}`);
  }

  revalidatePath('/settings');
  revalidatePath('/labels');
}
