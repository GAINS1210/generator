'use client';

import { useMemo, useState } from 'react';

import type { Category, EffectiveProduct } from '@/types';
import { formatPrice } from '@/lib/labels/format';

export const SELECTED_PRODUCTS_CATEGORY = '__selected_products__';
const INITIAL_VISIBLE_ROWS = 150;
const VISIBLE_ROW_STEP = 150;

export function ProductPicker({
  products,
  categories,
  selected,
  activeId,
  onToggle,
  onActivate,
  onSelectAll,
  onSelectNone,
  onEdit,
  onlySelected,
  onOnlySelectedChange,
  categoryId,
  onCategoryChange,
}: {
  products: EffectiveProduct[];
  categories: Category[];
  selected: Set<string>;
  activeId: string | null;
  onToggle: (id: string) => void;
  onActivate: (id: string) => void;
  onSelectAll: (ids: string[]) => void;
  onSelectNone: () => void;
  onEdit: (p: EffectiveProduct) => void;
  onlySelected: boolean;
  onOnlySelectedChange: (value: boolean) => void;
  categoryId: string;
  onCategoryChange: (value: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ROWS);

  const selectedViewActive = categoryId === SELECTED_PRODUCTS_CATEGORY || onlySelected;
  const hasFilter = search.trim() !== '' || categoryId !== '' || selectedViewActive;

  const categoryProducts = useMemo(() => {
    if (!hasFilter) return [];
    if (selectedViewActive) return products.filter((p) => selected.has(p.id));
    if (categoryId === '' || categoryId === 'all') return products;
    return products.filter((p) => p.category_id === categoryId);
  }, [products, categoryId, selected, selectedViewActive, hasFilter]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return categoryProducts;
    return categoryProducts.filter((p) =>
      [p.name, p.manufacturer, p.ean]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(term)),
    );
  }, [categoryProducts, search]);

  const visibleSelectedCount = filtered.filter((p) => selected.has(p.id)).length;
  const visibleProducts = filtered.slice(0, visibleCount);

  function handleCategoryChange(value: string) {
    setVisibleCount(INITIAL_VISIBLE_ROWS);
    onCategoryChange(value);
    onOnlySelectedChange(value === SELECTED_PRODUCTS_CATEGORY);
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    setVisibleCount(INITIAL_VISIBLE_ROWS);
  }

  function handleSelectNone() {
    onSelectNone();
    if (categoryId === SELECTED_PRODUCTS_CATEGORY) {
      onCategoryChange('');
      onOnlySelectedChange(false);
    }
  }

  function handleToggleProduct(product: EffectiveProduct) {
    const wasSelected = selected.has(product.id);
    onActivate(product.id);
    onToggle(product.id);

    if (selectedViewActive && wasSelected && selected.size === 1) {
      onCategoryChange('');
      onOnlySelectedChange(false);
    }
  }

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
          <label className="block min-w-0">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
              Kategorie filtern
            </span>
            <select
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">Kategorie auswählen</option>
              {selected.size > 0 ? (
                <option value={SELECTED_PRODUCTS_CATEGORY}>Ausgewählte Produkte</option>
              ) : null}
              <option value="all">Alle Kategorien</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>

          <div className="flex items-end gap-1.5 sm:gap-2">
            <button
              onClick={() => onSelectAll(filtered.map((p) => p.id))}
              disabled={filtered.length === 0}
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-sm"
            >
              Alle
            </button>
            <button
              onClick={handleSelectNone}
              disabled={selected.size === 0}
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 sm:px-3 sm:text-sm"
            >
              Keine
            </button>
          </div>
        </div>

        <input
          type="search"
          placeholder="Name, Marke oder EAN suchen ..."
          value={search}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {!hasFilter ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-12 text-center">
          <p className="text-sm font-semibold text-zinc-800">Noch keine Produktliste aktiv</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-zinc-500">
            Wähle eine Kategorie, nutze die Suche oder zeige nur deine Auswahl an.
            So bleibt die Liste übersichtlich, auch wenn sehr viele Produkte vorhanden sind.
          </p>
        </div>
      ) : (
        <div className="max-h-[60vh] overflow-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
          <table className="w-full min-w-[600px] border-collapse text-xs sm:text-sm">
            <thead className="sticky top-0 z-10 bg-zinc-50 text-left text-[11px] uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="w-9 px-2 py-2 sm:w-10 sm:px-3" />
                <th className="w-[250px] px-2 py-2 font-medium sm:px-3">Produktname</th>
                <th className="w-[132px] px-2 py-2 font-medium sm:px-3">Marke</th>
                <th className="w-[72px] px-2 py-2 font-medium sm:px-3">Menge</th>
                <th className="hidden w-[78px] px-3 py-2 font-medium sm:table-cell">Einheit</th>
                <th className="w-[86px] px-2 py-2 text-right font-medium sm:px-3">Preis</th>
                <th className="w-9 px-2 py-2 sm:w-10 sm:px-3" />
              </tr>
            </thead>
            <tbody>
              {visibleProducts.map((p) => {
                const isSelected = selected.has(p.id);
                const isActive = p.id === activeId;
                return (
                  <tr
                    key={p.id}
                    onClick={() => { onActivate(p.id); }}
                    className={`cursor-pointer border-t border-zinc-100 transition-colors ${
                      isActive
                        ? 'bg-blue-50'
                        : isSelected
                          ? 'bg-blue-50/50'
                          : 'hover:bg-zinc-50'
                    }`}
                  >
                    <td className="px-2 py-1.5 sm:px-3" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleProduct(p)}
                        className="h-4 w-4 accent-blue-600"
                      />
                    </td>
                    <td className="max-w-[250px] px-2 py-1.5 sm:px-3">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate font-semibold text-zinc-900">{p.name ?? '-'}</span>
                        {p.has_override ? (
                          <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700">lokal</span>
                        ) : null}
                        {!p.active ? (
                          <span className="shrink-0 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[9px] font-semibold text-zinc-500">inaktiv</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="max-w-[132px] px-2 py-1.5 text-zinc-600 sm:px-3">
                      <span className="block truncate">{p.manufacturer || '-'}</span>
                    </td>
                    <td className="max-w-[72px] px-2 py-1.5 tabular-nums text-zinc-700 sm:px-3">
                      <span className="block truncate">{p.quantity || '-'}</span>
                    </td>
                    <td className="hidden px-3 py-1.5 text-zinc-700 sm:table-cell">{p.unit || '-'}</td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums font-semibold text-zinc-900 sm:px-3">
                      {formatPrice(p.price_cents, p.currency === 'EUR' ? '€' : (p.currency ?? '€'))}
                    </td>
                    <td className="px-2 py-1.5 sm:px-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => onEdit(p)}
                        className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-blue-600"
                        aria-label="Bearbeiten"
                        title="Bearbeiten"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center">
                    <p className="text-sm font-medium text-zinc-700">
                      {selectedViewActive ? 'Keine ausgewählten Produkte.' : 'Keine Produkte gefunden.'}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      Suche oder Kategorie ändern, dann wird die Tabelle wieder gefüllt.
                    </p>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}

      {hasFilter && visibleProducts.length < filtered.length ? (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + VISIBLE_ROW_STEP)}
          className="self-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Weitere {Math.min(VISIBLE_ROW_STEP, filtered.length - visibleProducts.length)} Produkte anzeigen
        </button>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span>
          {hasFilter ? `${filtered.length} von ${categoryProducts.length} Produkten` : `${products.length} Produkte gesamt`}
        </span>
        <span>
          {selected.size} ausgewählt{hasFilter && selected.size > 0 ? `, ${visibleSelectedCount} sichtbar` : ''}
        </span>
      </div>
    </section>
  );
}
