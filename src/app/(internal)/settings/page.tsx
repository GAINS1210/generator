import { getCachedSettings, DEFAULT_LABEL_SETTINGS } from '@/lib/labels/settings';
import { saveLabelSettings } from '@/lib/labels/settings-actions';
import { LabelSettingsForm } from '@/components/settings/LabelSettingsForm';
import type { LabelSettings } from '@/types';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  let settings: LabelSettings = DEFAULT_LABEL_SETTINGS;

  try {
    settings = await getCachedSettings();
  } catch {
    // fall back to defaults
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Einstellungen</h1>
        <p className="text-sm text-zinc-500">
          Layout &amp; Schrift der Preisschilder. Gilt global für alle Bögen. Änderungen sofort in der Vorschau sichtbar.
        </p>
      </div>
      <LabelSettingsForm settings={settings} saveAction={saveLabelSettings} />
    </div>
  );
}
