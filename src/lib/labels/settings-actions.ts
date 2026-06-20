'use server';

import { updateTag } from 'next/cache';

import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { PRODUCTS_TAG } from '@/lib/products/queries';
import { normalizeLabelFontFamily } from '@/lib/labels/fonts';
import { DEFAULT_LABEL_SETTINGS } from '@/lib/labels/settings';
import type { LabelSettings } from '@/types';

const NUMERIC_FIELDS: (keyof LabelSettings)[] = [
  'tag_w', 'tag_h', 'zoom', 'gap_h', 'gap_v', 'margin',
  'font_mfr', 'font_name', 'font_qty', 'font_price', 'font_unit', 'icon_size',
];

const TEXT_FIELDS: (keyof LabelSettings)[] = [
  'theme', 'currency', 'format', 'font_family', 'price_label', 'accent',
];

function applyFormValues(base: LabelSettings, formData: FormData): LabelSettings {
  const next: LabelSettings = { ...base, user_id: null };
  for (const key of NUMERIC_FIELDS) {
    const raw = formData.get(key);
    if (typeof raw === 'string' && raw.trim() !== '') {
      const num = Number(raw.replace(',', '.'));
      if (!Number.isNaN(num)) {
        (next as unknown as Record<string, number>)[key] = num;
      }
    }
  }

  for (const key of TEXT_FIELDS) {
    const raw = formData.get(key);
    if (typeof raw === 'string' && raw.trim() !== '') {
      (next as unknown as Record<string, string>)[key] =
        key === 'font_family' ? normalizeLabelFontFamily(raw) : raw.trim();
    }
  }

  return next;
}

function toSettingsPayload(settings: LabelSettings): Record<string, unknown> {
  const payload: Record<string, unknown> = { user_id: null };
  for (const key of NUMERIC_FIELDS) payload[key] = settings[key];
  for (const key of TEXT_FIELDS) payload[key] = settings[key];
  return payload;
}

async function readCurrentSettings() {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from('label_settings')
    .select('*')
    .is('user_id', null)
    .maybeSingle();

  return {
    supabase,
    existing,
    settings: { ...DEFAULT_LABEL_SETTINGS, ...(existing ?? {}), user_id: null } as LabelSettings,
  };
}

async function writeCurrentSettings(settings: LabelSettings) {
  const { supabase, existing } = await readCurrentSettings();
  const payload = toSettingsPayload(settings);

  const { error } = existing?.id
    ? await supabase.from('label_settings').update(payload).eq('id', existing.id)
    : await supabase.from('label_settings').insert(payload);

  if (error) throw new Error(`Failed to save settings: ${error.message}`);

  updateTag('settings');
  updateTag(PRODUCTS_TAG);
}

export async function saveLabelSettings(formData: FormData) {
  const { settings } = await readCurrentSettings();
  await writeCurrentSettings(applyFormValues(settings, formData));
}

export async function saveLabelSettingsTemplate(formData: FormData) {
  const name = String(formData.get('template_name') ?? '').trim();
  if (!name) throw new Error('Name der Vorlage fehlt');

  const { supabase, settings } = await readCurrentSettings();
  const templateSettings = applyFormValues(settings, formData);
  const { error } = await supabase.from('label_setting_templates').insert({
    name,
    description: null,
    settings: toSettingsPayload(templateSettings),
  });

  if (error) throw new Error(`Failed to save template: ${error.message}`);

  updateTag('settings');
  updateTag('label-setting-templates');
}

export async function applyLabelSettingsTemplate(templateId: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('label_setting_templates')
    .select('settings')
    .eq('id', templateId)
    .maybeSingle();

  if (error || !data) {
    throw new Error(error?.message ?? 'Vorlage nicht gefunden');
  }

  const settings = {
    ...DEFAULT_LABEL_SETTINGS,
    ...(data.settings as Partial<LabelSettings>),
    user_id: null,
  };

  await writeCurrentSettings(settings);
}

export async function deleteLabelSettingsTemplate(templateId: string) {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from('label_setting_templates')
    .delete()
    .eq('id', templateId);

  if (error) throw new Error(`Failed to delete template: ${error.message}`);

  updateTag('settings');
  updateTag('label-setting-templates');
}
