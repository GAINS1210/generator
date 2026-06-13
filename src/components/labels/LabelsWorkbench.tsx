'use client';

import { useCallback, useMemo, useState } from 'react';

import type { Category, EffectiveProduct, LabelSettings } from '@/types';
import { ProductPicker } from '@/components/labels/ProductPicker';
import { SelectedProductsBar } from '@/components/labels/SelectedProductsBar';
import { PriceTagSheet } from '@/components/labels/PriceTagPreview';
import { SavedSelections, type SavedSet } from '@/components/labels/SavedSelections';
import { printLabels } from '@/lib/labels/print';

/**
 * Top-level client container for /labels. Owns the selection (a Set<string>
 * keyed by product id) so it persists across search/filter, and toggles
 * between the picker and the print preview.
 */
export function LabelsWorkbench({
  products,
  categories,
  settings,
  savedSets,
}: {
  products: EffectiveProduct[];
  categories: Category[];
  settings: LabelSettings;
  savedSets: SavedSet[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [onlySelected, setOnlySelected] = useState(false);
  const [mode, setMode] = useState<'pick' | 'preview'>('pick');

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setSelected(new Set());
    setOnlySelected(false);
  }, []);

  const loadSelection = useCallback(
    (ids: string[]) => {
      // Keep only ids that still exist among the loaded products.
      const valid = new Set(products.map((p) => p.id));
      setSelected(new Set(ids.filter((id) => valid.has(id))));
    },
    [products],
  );

  const selectedProducts = useMemo(
    () => products.filter((p) => selected.has(p.id)),
    [products, selected],
  );

  if (mode === 'preview') {
    return (
      <div className="flex flex-col gap-4">
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMode('pick')}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Zurück zur Auswahl
          </button>
          <button
            onClick={printLabels}
            className="rounded-md bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Drucken
          </button>
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            {selectedProducts.length} Preisschilder
          </span>
        </div>
        <PriceTagSheet products={selectedProducts} settings={settings} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SavedSelections
        savedSets={savedSets}
        selectedIds={Array.from(selected)}
        onLoad={loadSelection}
      />
      <ProductPicker
        products={products}
        categories={categories}
        selected={selected}
        onToggle={toggle}
        onlySelected={onlySelected}
      />
      <SelectedProductsBar
        count={selected.size}
        onlySelected={onlySelected}
        onToggleOnlySelected={() => setOnlySelected((v) => !v)}
        onClear={clear}
        onCreateLabels={() => setMode('preview')}
      />
    </div>
  );
}
