'use client';

import { useMemo, useState } from 'react';

import type { Category, EffectiveProduct } from '@/types';
import { formatPrice } from '@/lib/labels/format';
import { ProductEditDialog } from '@/components/products/ProductEditDialog';

export function ProductsTable({
  products,
  categories,
}: {
  products: EffectiveProduct[];
  categories: Category[];
}) {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [editing, setEditing] = useState<EffectiveProduct | null>(null);
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId !== 'all' && p.category_id !== categoryId) return false;
      if (!term) return true;
      return [p.name, p.manufacturer, p.ean, p.category_name]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(term));
    });
  }, [products, search, categoryId]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          placeholder="Produkt, Marke oder EAN suchen …"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500"
        >
          <option value="all">Alle Kategorien</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Neues Produkt
        </button>
      </div>

      <p className="text-xs text-zinc-500">
        {filtered.length} von {products.length} Produkten · Zeile anklicken zum Bearbeiten
      </p>

      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-zinc-50 text-left text-[11px] uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-2.5 font-medium">Produkt</th>
              <th className="px-4 py-2.5 font-medium">Marke</th>
              <th className="px-4 py-2.5 font-medium">Kategorie</th>
              <th className="px-4 py-2.5 font-medium">EAN</th>
              <th className="px-4 py-2.5 text-right font-medium">Preis</th>
              <th className="px-4 py-2.5 font-medium">Quelle</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => (
              <tr
                key={p.id}
                onClick={() => setEditing(p)}
                className="cursor-pointer border-t border-zinc-100 transition-colors hover:bg-blue-50/50"
              >
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    {p.icon ? <span>{p.icon}</span> : null}
                    <span className="font-medium text-zinc-900">{p.name ?? '—'}</span>
                    {p.has_override ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                        geändert
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-zinc-700">{p.manufacturer || '—'}</td>
                <td className="px-4 py-2.5 text-zinc-600">{p.category_name ?? '—'}</td>
                <td className="px-4 py-2.5 font-mono text-xs text-zinc-500">{p.ean ?? '—'}</td>
                <td className="px-4 py-2.5 text-right tabular-nums font-medium text-zinc-900">
                  {formatPrice(p.price_cents, p.currency === 'EUR' ? '€' : p.currency ?? '€')}
                </td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    p.source === 'manual' ? 'bg-blue-100 text-blue-700' : 'bg-zinc-100 text-zinc-600'
                  }`}>
                    {p.source === 'manual' ? 'manuell' : 'helloCash'}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  {p.active ? (
                    <span className="text-emerald-600">aktiv</span>
                  ) : (
                    <span className="text-zinc-400">inaktiv</span>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-zinc-500">
                  Keine Produkte gefunden.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <ProductEditDialog
        open={editing !== null}
        product={editing}
        categories={categories}
        onClose={() => setEditing(null)}
      />
      <ProductEditDialog
        open={creating}
        product={null}
        categories={categories}
        onClose={() => setCreating(false)}
      />
    </div>
  );
}
