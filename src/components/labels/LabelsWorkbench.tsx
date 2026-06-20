'use client';

import { useEffect, useMemo, useState } from 'react';

import type { Category, EffectiveProduct, LabelSettings, LabelSettingsTemplate } from '@/types';
import { ProductPicker, SELECTED_PRODUCTS_CATEGORY } from '@/components/labels/ProductPicker';
import { SelectedProductsBar } from '@/components/labels/SelectedProductsBar';
import { PriceTag, PriceTagSheet } from '@/components/labels/PriceTagPreview';
import { LabelTemplatePicker } from '@/components/labels/LabelTemplatePicker';
import { ProductEditDialog } from '@/components/products/ProductEditDialog';
import { useSelection } from '@/components/labels/SelectionContext';
import { printLabels } from '@/lib/labels/print';

const MIN_PREVIEW_ZOOM = 0.9;
const MAX_PREVIEW_ZOOM = 1.3;
const DEFAULT_PREVIEW_ZOOM = 1.0;

export function LabelsWorkbench({
  products,
  categories,
  settings,
  templates,
  applyTemplateAction,
}: {
  products: EffectiveProduct[];
  categories: Category[];
  settings: LabelSettings;
  templates: LabelSettingsTemplate[];
  applyTemplateAction: (templateId: string) => Promise<void>;
}) {
  const { selected, toggle, add, clear, count } = useSelection();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [onlySelected, setOnlySelected] = useState(false);
  const [pickerCategoryId, setPickerCategoryId] = useState('');
  const [zoom, setZoom] = useState(DEFAULT_PREVIEW_ZOOM);
  const [isMobilePreview, setIsMobilePreview] = useState(false);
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

  useEffect(() => {
    const media = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobilePreview(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  function showSelectedProducts() {
    setOnlySelected(true);
    setPickerCategoryId(SELECTED_PRODUCTS_CATEGORY);
  }

  function handleToggleOnlySelected() {
    if (onlySelected) {
      setOnlySelected(false);
      if (pickerCategoryId === SELECTED_PRODUCTS_CATEGORY) {
        setPickerCategoryId('all');
      }
      return;
    }

    showSelectedProducts();
  }

  function clearSelection() {
    clear();
    setOnlySelected(false);
    if (pickerCategoryId === SELECTED_PRODUCTS_CATEGORY) {
      setPickerCategoryId('');
    }
  }

  if (mode === 'preview') {
    return (
      <div className="flex flex-col gap-4">
        <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white p-2 shadow-sm">
          <button
            onClick={() => setMode('pick')}
            className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
          >
            Zurück zur Auswahl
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
  const previewZoom = isMobilePreview ? DEFAULT_PREVIEW_ZOOM : zoom;
  const previewHeight = Math.max(172, Math.round(tagHeightPx * previewZoom) + 34);

  return (
    <div className="flex flex-col gap-4">
      <LabelTemplatePicker templates={templates} applyTemplateAction={applyTemplateAction} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_304px] lg:gap-6">
        <ProductPicker
          products={products}
          categories={categories}
          selected={selected}
          activeId={activeId}
          onToggle={toggle}
          onActivate={setActiveId}
          onSelectAll={add}
          onSelectNone={clearSelection}
          onEdit={setEditing}
          onlySelected={onlySelected}
          onOnlySelectedChange={setOnlySelected}
          categoryId={pickerCategoryId}
          onCategoryChange={setPickerCategoryId}
        />

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                  Live-Vorschau
                </div>
                <div className="mt-1 max-w-48 truncate text-sm font-medium text-zinc-800">
                  {activeProduct?.name ?? 'Kein Produkt aktiv'}
                </div>
              </div>
              <span className="hidden rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500 sm:inline-flex">
                {Math.round(zoom * 100)}%
              </span>
            </div>

            <div
              className="flex items-center justify-center overflow-hidden rounded-lg border border-zinc-100 bg-zinc-50 p-3"
              style={{ height: previewHeight }}
            >
              <div
                style={{
                  transform: `scale(${previewZoom})`,
                  transformOrigin: 'center',
                  flexShrink: 0,
                  width: tagWidthPx,
                  height: tagHeightPx,
                }}
              >
                <PriceTag product={activeProduct} settings={settings} />
              </div>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-xs text-zinc-400">Zoom</span>
              <input
                type="range"
                min={MIN_PREVIEW_ZOOM}
                max={MAX_PREVIEW_ZOOM}
                step={0.01}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="min-w-0 flex-1"
              />
            </div>
            <div className="text-center text-xs text-zinc-400">
              {settings.tag_w.toFixed(2).replace('.', ',')} cm x {settings.tag_h.toFixed(2).replace('.', ',')} cm
            </div>
            {activeProduct ? (
              <button
                onClick={() => setEditing(activeProduct)}
                className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
              >
                Dieses Produkt bearbeiten
              </button>
            ) : (
              <div className="rounded-lg border border-dashed border-zinc-200 px-3 py-2 text-center text-xs text-zinc-400">
                Wähle ein Produkt aus der Liste, dann erscheint hier die Vorschau.
              </div>
            )}
          </div>
        </aside>
      </div>

      <SelectedProductsBar
        count={count}
        onlySelected={onlySelected}
        onToggleOnlySelected={handleToggleOnlySelected}
        onClear={clearSelection}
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
