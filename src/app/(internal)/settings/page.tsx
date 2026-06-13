import { createClient } from '@/lib/supabase/server';
import { DEFAULT_LABEL_SETTINGS } from '@/lib/labels/settings';
import { saveLabelSettings } from '@/lib/labels/settings-actions';
import { LabelSettingsForm } from '@/components/settings/LabelSettingsForm';
import type { LabelSettings } from '@/types';

export const dynamic = 'force-dynamic';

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
          Layout und Schrift der Preisschilder. Gilt global für alle Bögen.
        </p>
      </div>

      <LabelSettingsForm settings={settings} saveAction={saveLabelSettings} />
    </div>
  );
}
