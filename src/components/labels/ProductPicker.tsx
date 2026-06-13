'use client';

import { useMemo, useState } from 'react';

import type { Category, EffectiveProduct } from '@/types';
import { formatPrice } from '@/lib/labels/format';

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
}) {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');

  const hasFilter = search.trim() !== '' || categoryId !== '' || onlySelected;

  const filtered = useMemo(() => {
    if (!hasFilter) return [];
    const term = search.trim().toLowerCase();
    return products.filter((p) => {
      if (onlySelected && !selected.has(p.id)) return false;
      if (categoryId !== 'all' && categoryId !== '' && p.category_id !== categoryId) return false;
      if (!term) return true;
      return [p.name, p.manufacturer, p.ean]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(term));
    });
  }, [products, search, categoryId, onlySelected, selected, hasFilter]);

  return (
    <div className="flex flex-col gap-3">
      {/* Category filter */}
      <div>
        <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
          Kategorie filtern
        </label>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500"
        >
          <option value="">Kategorie auswählen</option>
          <option value="all">Alle Kategorien ({products.length} Produkte)</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Search + controls */}
      <div className="flex items-center gap-2">
        <input
          type="search"
          placeholder="Name, Marke oder EAN suchen …"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <button
          onClick={() => onSelectAll(filtered.map((p) => p.id))}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Alle
        </button>
        <button
          onClick={onSelectNone}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Keine
        </button>
      </div>

      {/* Table or empty state */}
      {!hasFilter ? (
        <div className="rounded-xl border border-zinc-200 bg-white px-4 py-12 text-center">
          <p className="text-sm font-medium text-zinc-700">Kategorie wählen oder suchen</p>
          <p className="mt-1 text-xs text-zinc-400">
            Wähle eine Kategorie aus dem Dropdown oder tippe einen Suchbegriff ein.
          </p>
        </div>
      ) : (
        <div className="max-h-[60vh] overflow-y-auto overflow-x-auto rounded-xl border border-zinc-200 bg-white">
          <table className="w-full border-collapse text-sm">
            <thead className="sticky top-0 bg-zinc-50 text-left text-[11px] uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="w-10 px-3 py-2" />
                <th className="px-3 py-2 font-medium">Produktname</th>
                <th className="px-3 py-2 font-medium">Marke</th>
                <th className="px-3 py-2 font-medium">Menge</th>
                <th className="px-3 py-2 font-medium">Einheit</th>
                <th className="px-3 py-2 text-right font-medium">Preis</th>
                <th className="w-10 px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const isSelected = selected.has(p.id);
                const isActive = p.id === activeId;
                return (
                  <tr
                    key={p.id}
                    onClick={() => { onActivate(p.id); }}
                    className={`cursor-pointer border-t border-zinc-100 transition-colors ${
                      isActive
                        ? 'bg-blue-50 ring-1 ring-inset ring-blue-400'
                        : isSelected
                          ? 'bg-blue-50/50'
                          : 'hover:bg-zinc-50'
                    }`}
                  >
                    <td className="px-3 py-1.5" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => { onActivate(p.id); onToggle(p.id); }}
                        className="h-4 w-4 accent-blue-600"
                      />
                    </td>
                    <td className="max-w-[220px] px-3 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-zinc-900">{p.name ?? '—'}</span>
                        {p.has_override ? (
                          <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-medium text-amber-700">geänd.</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-1.5 text-xs text-zinc-600">{p.manufacturer || '—'}</td>
                    <td className="px-3 py-1.5 tabular-nums text-zinc-700">{p.quantity || '—'}</td>
                    <td className="px-3 py-1.5 text-zinc-700">{p.unit || '—'}</td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums font-medium text-zinc-900">
                      {formatPrice(p.price_cents, p.currency === 'EUR' ? '€' : (p.currency ?? '€'))}
                    </td>
                    <td className="px-3 py-1.5" onClick={(e) => e.stopPropagation()}>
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
                  <td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
                    {onlySelected ? 'Keine ausgewählten Produkte im aktuellen Filter.' : 'Keine Produkte gefunden.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}

      <div className="text-xs text-zinc-500">
        {hasFilter ? `${filtered.length} von ${products.length} Produkten` : `${products.length} Produkte gesamt`} · {selected.size} ausgewählt
      </div>
    </div>
  );
}
