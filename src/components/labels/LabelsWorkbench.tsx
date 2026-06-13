'use client';

import { useMemo, useState } from 'react';

import type { Category, EffectiveProduct, LabelSettings } from '@/types';
import { ProductPicker } from '@/components/labels/ProductPicker';
import { SelectedProductsBar } from '@/components/labels/SelectedProductsBar';
import { PriceTag, PriceTagSheet } from '@/components/labels/PriceTagPreview';
import { ProductEditDialog } from '@/components/products/ProductEditDialog';
import { useSelection } from '@/components/labels/SelectionContext';
import { printLabels } from '@/lib/labels/print';

export function LabelsWorkbench({
  products,
  categories,
  settings,
}: {
  products: EffectiveProduct[];
  categories: Category[];
  settings: LabelSettings;
}) {
  const { selected, toggle, add, clear, count } = useSelection();
  const [activeId, setActiveId] = useState<string | null>(products[0]?.id ?? null);
  const [onlySelected, setOnlySelected] = useState(false);
  const [zoom, setZoom] = useState(1.0);
  const [mode, setMode] = useState<'pick' | 'preview'>('pick');
  const [editing, setEditing] = useState<EffectiveProduct | null>(null);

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
            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
          >
            ← Zurück zur Auswahl
          </button>
          <button
            onClick={printLabels}
            className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-blue-500"
          >
            Drucken
          </button>
          <span className="text-sm text-zinc-500">{selectedProducts.length} Preisschilder</span>
        </div>
        <PriceTagSheet products={selectedProducts} settings={settings} />
      </div>
    );
  }

  const tagWidthPx = settings.tag_w * (96 / 2.54);
  const tagHeightPx = settings.tag_h * (96 / 2.54);
  const previewHeight = Math.max(180, Math.round(tagHeightPx * zoom) + 24);

  return (
    <div className="flex flex-col gap-4">
      {/* Two-column layout: picker left, live preview right (stacked on mobile) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">
        {/* Left: product picker */}
        <div className="min-w-0 flex-1">
          <ProductPicker
            products={products}
            categories={categories}
            selected={selected}
            activeId={activeId}
            onToggle={toggle}
            onActivate={setActiveId}
            onSelectAll={add}
            onSelectNone={clear}
            onEdit={setEditing}
            onlySelected={onlySelected}
          />
        </div>

        {/* Right: live preview sidebar */}
        <div className="lg:w-72 lg:flex-shrink-0">
          <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 lg:sticky lg:top-6">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              Live-Vorschau
            </div>

            <div
              className="flex items-center justify-center overflow-hidden rounded-lg bg-zinc-50 p-3"
              style={{ height: previewHeight }}
            >
              <div
                style={{
                  transform: `scale(${zoom})`,
                  transformOrigin: 'center',
                  flexShrink: 0,
                  width: tagWidthPx,
                  height: tagHeightPx,
                }}
              >
                <PriceTag product={activeProduct} settings={settings} />
              </div>
            </div>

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
              <span className="w-10 text-right text-xs tabular-nums text-zinc-500">{Math.round(zoom * 100)}%</span>
            </div>
            <div className="text-center text-xs text-zinc-400">
              {settings.tag_w.toFixed(2).replace('.', ',')} cm × {settings.tag_h.toFixed(2).replace('.', ',')} cm
            </div>
            {activeProduct ? (
              <button
                onClick={() => setEditing(activeProduct)}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Dieses Produkt bearbeiten
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <SelectedProductsBar
        count={count}
        onlySelected={onlySelected}
        onToggleOnlySelected={() => setOnlySelected((v) => !v)}
        onClear={clear}
        onCreateLabels={() => setMode('preview')}
      />

      <ProductEditDialog
        open={editing !== null}
        product={editing}
        categories={categories}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
