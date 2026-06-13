'use client';

import { useMemo, useState } from 'react';

import type { Category, EffectiveProduct } from '@/types';
import { formatPrice } from '@/lib/labels/format';

/**
 * Searchable, selectable product list. Selection lives in the parent as a
 * Set<string> so it survives search/filter changes — products filtered out of
 * view stay selected and still count in the sticky bar.
 */
export function ProductPicker({
  products,
  categories,
  selected,
  onToggle,
  onlySelected,
}: {
  products: EffectiveProduct[];
  categories: Category[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  onlySelected: boolean;
}) {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((p) => {
      if (onlySelected && !selected.has(p.id)) {
        return false;
      }
      if (categoryId !== 'all' && p.category_id !== categoryId) {
        return false;
      }
      if (!term) {
        return true;
      }
      return [p.name, p.manufacturer, p.ean]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(term));
    });
  }, [products, search, categoryId, onlySelected, selected]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          placeholder="Produkt, Hersteller oder EAN suchen …"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        />
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        >
          <option value="all">Alle Kategorien</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className="w-10 px-4 py-2" />
              <th className="px-4 py-2 font-medium">Produkt</th>
              <th className="px-4 py-2 font-medium">Kategorie</th>
              <th className="px-4 py-2 text-right font-medium">Preis</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const isSelected = selected.has(p.id);
              return (
                <tr
                  key={p.id}
                  onClick={() => onToggle(p.id)}
                  className={`cursor-pointer border-t border-zinc-100 transition-colors dark:border-zinc-800 ${
                    isSelected
                      ? 'bg-blue-50 ring-1 ring-inset ring-blue-300 dark:bg-blue-950/40 dark:ring-blue-700'
                      : 'hover:bg-zinc-50 dark:hover:bg-zinc-900'
                  }`}
                >
                  <td className="px-4 py-2">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggle(p.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="h-4 w-4 accent-blue-600"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center gap-2">
                      {p.icon ? <span>{p.icon}</span> : null}
                      <span
                        className={`font-medium ${
                          isSelected
                            ? 'text-blue-900 dark:text-blue-100'
                            : 'text-zinc-900 dark:text-zinc-50'
                        }`}
                      >
                        {p.name ?? '—'}
                      </span>
                      {p.manufacturer ? (
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">
                          {p.manufacturer}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-2 text-zinc-600 dark:text-zinc-400">
                    {p.category_name ?? '—'}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-zinc-900 dark:text-zinc-50">
                    {formatPrice(
                      p.price_cents,
                      p.currency === 'EUR' ? '€' : p.currency ?? '€',
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400"
                >
                  {onlySelected
                    ? 'Keine ausgewählten Produkte im aktuellen Filter.'
                    : 'Keine Produkte gefunden.'}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
