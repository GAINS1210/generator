import { unstable_cache } from 'next/cache';

import type { LabelSettings, LabelSettingsTemplate } from '@/types';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { PRODUCTS_TAG } from '@/lib/products/queries';

/**
 * Default label layout, mirroring the values the legacy app shipped with
 * (and what the legacy import seeds into `label_settings`). Used as a fallback
 * when no settings row exists yet.
 */
export const DEFAULT_LABEL_SETTINGS: LabelSettings = {
  user_id: null,
  theme: 'light',
  currency: '€',
  format: 'a4',
  tag_w: 5.03,
  tag_h: 3.75,
  zoom: 1.45,
  gap_h: 0,
  gap_v: 0,
  margin: 5,
  font_family: 'Arial, Helvetica, sans-serif',
  font_mfr: 11,
  font_name: 12,
  font_qty: 12,
  font_price: 50,
  font_unit: 8,
  price_label: 'Price per:',
  icon_size: 13,
  accent: 'dark',
};

/** Reads the single global label settings row, falling back to defaults. */
export const getCachedSettings = unstable_cache(
  async (): Promise<LabelSettings> => {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('label_settings')
      .select('*')
      .is('user_id', null)
      .maybeSingle();
    return { ...DEFAULT_LABEL_SETTINGS, ...(data ?? {}) };
  },
  ['label-settings'],
  { tags: [PRODUCTS_TAG, 'settings'], revalidate: 300 },
);

function normalizeTemplateSettings(value: unknown): LabelSettings {
  if (!value || typeof value !== 'object') return DEFAULT_LABEL_SETTINGS;
  return { ...DEFAULT_LABEL_SETTINGS, ...(value as Partial<LabelSettings>), user_id: null };
}

export const getCachedSettingTemplates = unstable_cache(
  async (): Promise<LabelSettingsTemplate[]> => {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('label_setting_templates')
      .select('id, name, description, settings, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (error) return [];

    return (data ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      description: (row.description as string | null) ?? null,
      settings: normalizeTemplateSettings(row.settings),
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
    }));
  },
  ['label-setting-templates'],
  { tags: ['settings', 'label-setting-templates'], revalidate: 300 },
);
