'use client';

import { useCallback, useMemo, useState } from 'react';

import type { Category, EffectiveProduct, LabelSettings } from '@/types';
import { ProductPicker } from '@/components/labels/ProductPicker';
import { SelectedProductsBar } from '@/components/labels/SelectedProductsBar';
import { PriceTag, PriceTagSheet } from '@/components/labels/PriceTagPreview';
import { SavedSelections, type SavedSet } from '@/components/labels/SavedSelections';
import { printLabels } from '@/lib/labels/print';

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
  const [activeId, setActiveId] = useState<string | null>(products[0]?.id ?? null);
  const [onlySelected, setOnlySelected] = useState(false);
  const [zoom, setZoom] = useState(settings.zoom ?? 1.45);
  const [mode, setMode] = useState<'pick' | 'preview'>('pick');

  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAll = useCallback((ids: string[]) => {
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setSelected(new Set());
    setOnlySelected(false);
  }, []);

  const loadSelection = useCallback(
    (ids: string[]) => {
      const valid = new Set(products.map((p) => p.id));
      setSelected(new Set(ids.filter((id) => valid.has(id))));
    },
    [products],
  );

  const activeProduct = useMemo(
    () => (activeId ? (products.find((p) => p.id === activeId) ?? null) : null),
    [products, activeId],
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

  const tagWidthPx = settings.tag_w * (96 / 2.54);
  const tagHeightPx = settings.tag_h * (96 / 2.54);

  return (
    <div className="flex flex-col gap-4">
      <SavedSelections
        savedSets={savedSets}
        selectedIds={Array.from(selected)}
        onLoad={loadSelection}
      />

      {/* Responsive layout: stacked on mobile, 2-column on desktop */}
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-6">
        {/* Left: product picker - full width on mobile, flex-1 on desktop */}
        <div className="min-w-0 flex-1">
          <ProductPicker
            products={products}
            categories={categories}
            selected={selected}
            activeId={activeId}
            onToggle={toggle}
            onActivate={setActiveId}
            onSelectAll={selectAll}
            onSelectNone={clear}
            onlySelected={onlySelected}
          />
        </div>

        {/* Right: live preview sidebar - full width on mobile, fixed width on desktop */}
        <div className="w-full lg:w-72 lg:flex-shrink-0">
          <div className="sticky top-6 flex flex-col gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Live Vorschau
            </div>

            {/* Tag preview scaled by zoom */}
            <div
              style={{
                width: Math.round(tagWidthPx * zoom),
                height: Math.round(tagHeightPx * zoom),
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
                <PriceTag product={activeProduct} settings={settings} />
              </div>
            </div>

            {/* Zoom slider */}
            <div className="flex items-center gap-2">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-zinc-400"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input
                type="range"
                min={0.5}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1"
              />
              <span className="w-10 text-right text-xs tabular-nums text-zinc-500">
                {Math.round(zoom * 100)}%
              </span>
            </div>
            <div className="text-center text-xs text-zinc-400">
              {settings.tag_w.toFixed(2).replace('.', ',')} cm × {settings.tag_h.toFixed(2).replace('.', ',')} cm
            </div>
          </div>
        </div>
      </div>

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
