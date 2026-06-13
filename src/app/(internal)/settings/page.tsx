import { createClient } from '@/lib/supabase/server';
import { DEFAULT_LABEL_SETTINGS } from '@/lib/labels/settings';
import type { LabelSettings } from '@/types';

export const dynamic = 'force-dynamic';

const FIELDS: { key: keyof LabelSettings; label: string }[] = [
  { key: 'format', label: 'Format' },
  { key: 'tag_w', label: 'Etikettbreite (cm)' },
  { key: 'tag_h', label: 'Etiketthöhe (cm)' },
  { key: 'margin', label: 'Rand (mm)' },
  { key: 'gap_h', label: 'Abstand horizontal (cm)' },
  { key: 'gap_v', label: 'Abstand vertikal (cm)' },
  { key: 'font_name', label: 'Schrift Name' },
  { key: 'font_price', label: 'Schrift Preis' },
  { key: 'font_mfr', label: 'Schrift Hersteller' },
  { key: 'currency', label: 'Währung' },
];

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from('label_settings')
    .select('*')
    .is('user_id', null)
    .maybeSingle();

  const settings: LabelSettings = { ...DEFAULT_LABEL_SETTINGS, ...(data ?? {}) };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Einstellungen
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Aktuelle Etiketten-Einstellungen (Bearbeitung folgt).
        </p>
      </div>

      <dl className="grid gap-px overflow-hidden rounded-lg border border-zinc-200 bg-zinc-200 sm:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-800">
        {FIELDS.map((f) => (
          <div
            key={String(f.key)}
            className="flex items-center justify-between bg-white px-4 py-3 dark:bg-zinc-950"
          >
            <dt className="text-sm text-zinc-500 dark:text-zinc-400">{f.label}</dt>
            <dd className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
              {String(settings[f.key])}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
