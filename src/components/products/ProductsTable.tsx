'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

import type { Category, EffectiveProduct } from '@/types';
import { formatPrice } from '@/lib/labels/format';

export function ProductsTable({
  products,
  categories,
}: {
  products: EffectiveProduct[];
  categories: Category[];
}) {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId !== 'all' && p.category_id !== categoryId) {
        return false;
      }
      if (!term) {
        return true;
      }
      return [p.name, p.manufacturer, p.ean, p.category_name]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(term));
    });
  }, [products, search, categoryId]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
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
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
        >
          <option value="all">Alle Kategorien</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {filtered.length} von {products.length} Produkten
      </p>

      {/* View mode toggle - visible only on mobile */}
      <div className="flex gap-1 md:hidden">
        <button
          onClick={() => setViewMode('table')}
          className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
            viewMode === 'table'
              ? 'bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900'
              : 'border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800'
          }`}
        >
          Tabelle
        </button>
        <button
          onClick={() => setViewMode('card')}
          className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
            viewMode === 'card'
              ? 'bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900'
              : 'border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800'
          }`}
        >
          Karten
        </button>
      </div>

      {/* Table view - always visible on desktop, toggle on mobile */}
      <div className={`${viewMode === 'table' ? 'block' : 'hidden'} md:block overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800`}>
        <table className="w-full border-collapse text-sm">
          <thead className="bg-zinc-100 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className="px-2 sm:px-4 py-2 font-medium">Produkt</th>
              <th className="hidden sm:table-cell px-2 sm:px-4 py-2 font-medium">Kategorie</th>
              <th className="hidden lg:table-cell px-2 sm:px-4 py-2 font-medium">EAN</th>
              <th className="px-2 sm:px-4 py-2 text-right font-medium">Preis</th>
              <th className="hidden sm:table-cell px-2 sm:px-4 py-2 font-medium text-xs">Quelle</th>
              <th className="hidden md:table-cell px-2 sm:px-4 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr
                key={p.id}
                className="border-t border-zinc-100 dark:border-zinc-800"
              >
                <td className="px-2 sm:px-4 py-2">
                  <div className="flex items-start gap-2">
                    {p.icon ? <span className="flex-shrink-0">{p.icon}</span> : null}
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/products/${p.id}`}
                        className="font-medium text-zinc-900 hover:underline dark:text-zinc-50 text-sm line-clamp-2"
                      >
                        {p.name ?? '—'}
                      </Link>
                      {p.manufacturer ? (
                        <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {p.manufacturer}
                        </div>
                      ) : null}
                      {p.has_override ? (
                        <span className="inline-block mt-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 flex-shrink-0">
                          lokal geändert
                        </span>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className="hidden sm:table-cell px-2 sm:px-4 py-2 text-zinc-600 dark:text-zinc-400 text-xs">
                  {p.category_name ?? '—'}
                </td>
                <td className="hidden lg:table-cell px-2 sm:px-4 py-2 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                  {p.ean ?? '—'}
                </td>
                <td className="px-2 sm:px-4 py-2 text-right tabular-nums text-zinc-900 dark:text-zinc-50 font-medium">
                  {formatPrice(p.price_cents, p.currency === 'EUR' ? '€' : p.currency ?? '€')}
                </td>
                <td className="hidden sm:table-cell px-2 sm:px-4 py-2 text-zinc-600 dark:text-zinc-400 text-xs">
                  {p.source}
                </td>
                <td className="hidden md:table-cell px-2 sm:px-4 py-2 text-xs">
                  {p.active ? (
                    <span className="text-green-600 dark:text-green-400">aktiv</span>
                  ) : (
                    <span className="text-zinc-400">inaktiv</span>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400"
                >
                  Keine Produkte gefunden.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Card view - mobile only */}
      <div className={`${viewMode === 'card' ? 'block' : 'hidden'} md:hidden grid gap-2`}>
        {filtered.map((p) => (
          <Link
            key={p.id}
            href={`/products/${p.id}`}
            className="rounded-lg border border-zinc-300 p-3 transition-colors hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
          >
            <div className="flex items-start gap-2">
              {p.icon ? <span className="flex-shrink-0 text-lg">{p.icon}</span> : null}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-zinc-900 dark:text-zinc-50 truncate text-sm">
                  {p.name ?? '—'}
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {p.manufacturer || '—'}
                </p>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-600 dark:text-zinc-400">{p.category_name}</span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                    {formatPrice(p.price_cents, p.currency === 'EUR' ? '€' : p.currency ?? '€')}
                  </span>
                </div>
                {p.has_override ? (
                  <span className="inline-block mt-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                    lokal geändert
                  </span>
                ) : null}
              </div>
            </div>
          </Link>
        ))}
        {filtered.length === 0 ? (
          <div className="py-8 text-center text-zinc-500 dark:text-zinc-400 text-sm">
            Keine Produkte gefunden.
          </div>
        ) : null}
      </div>
    </div>
  );
}