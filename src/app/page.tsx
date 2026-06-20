import { getCachedProducts, getCachedCategories } from '@/lib/products/queries';
import { getCachedSettings, getCachedSettingTemplates, DEFAULT_LABEL_SETTINGS } from '@/lib/labels/settings';
import { applyLabelSettingsTemplate } from '@/lib/labels/settings-actions';
import { LabelsWorkbench } from '@/components/labels/LabelsWorkbench';
import { AppNav } from '@/components/layout/AppNav';
import type { Category, EffectiveProduct, LabelSettings, LabelSettingsTemplate } from '@/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let products: EffectiveProduct[] = [];
  let categories: Category[] = [];
  let settings: LabelSettings = DEFAULT_LABEL_SETTINGS;
  let templates: LabelSettingsTemplate[] = [];
  let errorMessage: string | null = null;

  try {
    [products, categories, settings, templates] = await Promise.all([
      getCachedProducts(),
      getCachedCategories(),
      getCachedSettings(),
      getCachedSettingTemplates(),
    ]);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler';
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50">
      <AppNav userEmail={null} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {errorMessage ? (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-800">
            <h1 className="mb-2 text-base font-semibold">Daten konnten nicht geladen werden</h1>
            <p className="font-mono text-xs opacity-80">{errorMessage}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="no-print">
              <h1 className="text-2xl font-bold text-zinc-900">Generator</h1>
              <p className="text-sm text-zinc-500">Produkte auswählen, bearbeiten und als A4-Bogen drucken.</p>
            </div>
            <LabelsWorkbench
              products={products}
              categories={categories}
              settings={settings}
              templates={templates}
              applyTemplateAction={applyLabelSettingsTemplate}
            />
          </div>
        )}
      </main>
    </div>
  );
}
