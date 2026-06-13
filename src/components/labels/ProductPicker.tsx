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
  onlySelected: boolean;
}) {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((p) => {
      if (onlySelected && !selected.has(p.id)) return false;
      if (categoryId !== 'all' && p.category_id !== categoryId) return false;
      if (!term) return true;
      return [p.name, p.manufacturer, p.ean]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(term));
    });
  }, [products, search, categoryId, onlySelected, selected]);

  return (
    <div className="flex flex-col gap-3">
      {/* Category filter */}
      <div>
        <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Kategorie filtern
        </label>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        >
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
          placeholder="Name, Hersteller oder EAN suchen …"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-md border border-zinc-300 px-3 py-1.5 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        />
        <button
          onClick={() => onSelectAll(filtered.map((p) => p.id))}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Alle
        </button>
        <button
          onClick={onSelectNone}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Keine
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className="w-10 px-3 py-2" />
              <th className="px-3 py-2 font-medium">Produktname</th>
              <th className="px-3 py-2 font-medium">Hersteller</th>
              <th className="px-3 py-2 font-medium">Kategorie</th>
              <th className="px-3 py-2 font-medium">Menge</th>
              <th className="px-3 py-2 font-medium">Einheit</th>
              <th className="px-3 py-2 text-right font-medium">Preis</th>
              <th className="px-3 py-2 font-medium">EAN</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const isSelected = selected.has(p.id);
              const isActive = p.id === activeId;
              return (
                <tr
                  key={p.id}
                  onClick={() => { onActivate(p.id); onToggle(p.id); }}
                  className={`cursor-pointer border-t border-zinc-100 transition-colors dark:border-zinc-800 ${
                    isActive
                      ? 'bg-blue-50 ring-1 ring-inset ring-blue-400 dark:bg-blue-950/40 dark:ring-blue-600'
                      : isSelected
                        ? 'bg-blue-50/60 dark:bg-blue-950/20'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-900'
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
                  <td className="max-w-[200px] truncate px-3 py-1.5 font-medium text-zinc-900 dark:text-zinc-50">
                    {p.name ?? '—'}
                  </td>
                  <td className="px-3 py-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {p.manufacturer || '—'}
                  </td>
                  <td className="px-3 py-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {p.category_name || '—'}
                  </td>
                  <td className="px-3 py-1.5 tabular-nums text-zinc-700 dark:text-zinc-300">
                    {p.quantity || '—'}
                  </td>
                  <td className="px-3 py-1.5 text-zinc-700 dark:text-zinc-300">
                    {p.unit || '—'}
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums font-medium text-zinc-900 dark:text-zinc-50">
                    {formatPrice(p.price_cents, p.currency === 'EUR' ? '€' : (p.currency ?? '€'))}
                  </td>
                  <td className="max-w-[110px] truncate px-3 py-1.5 font-mono text-xs text-zinc-400">
                    {p.ean || ''}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400">
                  {onlySelected ? 'Keine ausgewählten Produkte im aktuellen Filter.' : 'Keine Produkte gefunden.'}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="text-xs text-zinc-500 dark:text-zinc-400">
        {filtered.length} von {products.length} Produkten · {selected.size} ausgewählt
      </div>
    </div>
  );
}
