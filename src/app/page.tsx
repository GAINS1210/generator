import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { fetchCategories, fetchEffectiveProducts } from '@/lib/products/queries';
import { DEFAULT_LABEL_SETTINGS } from '@/lib/labels/settings';
import { LabelsWorkbench } from '@/components/labels/LabelsWorkbench';
import { AppNav } from '@/components/layout/AppNav';
import type { SavedSet } from '@/components/labels/SavedSelections';
import type { Category, EffectiveProduct, LabelSettings } from '@/types';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  let products: EffectiveProduct[] = [];
  let categories: Category[] = [];
  let settings: LabelSettings = DEFAULT_LABEL_SETTINGS;
  let savedSets: SavedSet[] = [];
  let errorMessage: string | null = null;

  try {
    const supabase = getSupabaseAdmin();
    [products, categories] = await Promise.all([
      fetchEffectiveProducts(supabase),
      fetchCategories(supabase),
    ]);

    const { data: settingsRow } = await supabase
      .from('label_settings')
      .select('*')
      .is('user_id', null)
      .maybeSingle();

    settings = { ...DEFAULT_LABEL_SETTINGS, ...(settingsRow ?? {}) };

    const { data: sets } = await supabase
      .from('label_selection_sets')
      .select('id, name')
      .order('created_at', { ascending: false });

    savedSets = (sets ?? []) as SavedSet[];
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : 'Unbekannter Fehler';
  }

  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50 dark:bg-black">
      <AppNav userEmail={null} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">
        {errorMessage ? (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-6 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <h1 className="mb-2 text-base font-semibold">Daten konnten nicht geladen werden</h1>
            <p className="font-mono text-xs opacity-80">{errorMessage}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="no-print">
              <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">Generator</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Produkte auswählen und als A4-Bogen drucken.
              </p>
            </div>
            <LabelsWorkbench
              products={products}
              categories={categories}
              settings={settings}
              savedSets={savedSets}
            />
          </div>
        )}
      </main>
    </div>
  );
}
