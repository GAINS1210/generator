'use client';

import { type ReactNode, useMemo, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import type { Category, EffectiveProduct, ProductEditFields } from '@/types';
import { formatPrice } from '@/lib/labels/format';
import { saveProductEdit } from '@/lib/products/overrides';
import { ProductEditDialog } from '@/components/products/ProductEditDialog';

type EditableField = 'name' | 'manufacturer' | 'category_id' | 'ean' | 'price';
type EditingCell = { productId: string; field: EditableField } | null;
const INITIAL_VISIBLE_ROWS = 250;
const VISIBLE_ROW_STEP = 250;

function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return (cents / 100).toFixed(2).replace('.', ',');
}

function productToFields(product: EffectiveProduct): ProductEditFields {
  return {
    name: product.name ?? '',
    manufacturer: product.manufacturer ?? '',
    quantity: product.quantity ?? '',
    unit: product.unit ?? '',
    price: centsToInput(product.price_cents),
    ean: product.ean ?? '',
    category_id: product.category_id ?? '',
  };
}

function valueForField(product: EffectiveProduct, field: EditableField): string {
  if (field === 'price') return centsToInput(product.price_cents);
  return String(product[field] ?? '');
}

export function ProductsTable({
  products,
  categories,
}: {
  products: EffectiveProduct[];
  categories: Category[];
}) {
  const router = useRouter();
  const skipBlurSave = useRef(false);
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ROWS);
  const [editing, setEditing] = useState<EffectiveProduct | null>(null);
  const [editingCell, setEditingCell] = useState<EditingCell>(null);
  const [draft, setDraft] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);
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

  const visibleProducts = filtered.slice(0, visibleCount);

  function updateSearch(value: string) {
    setSearch(value);
    setVisibleCount(INITIAL_VISIBLE_ROWS);
  }

  function updateCategory(value: string) {
    setCategoryId(value);
    setVisibleCount(INITIAL_VISIBLE_ROWS);
  }

  function startInlineEdit(product: EffectiveProduct, field: EditableField) {
    skipBlurSave.current = false;
    setInlineError(null);
    setEditingCell({ productId: product.id, field });
    setDraft(valueForField(product, field));
  }

  function cancelInlineEdit() {
    setEditingCell(null);
    setDraft('');
  }

  function cancelWithoutSaving() {
    skipBlurSave.current = true;
    cancelInlineEdit();
  }

  function saveInlineEdit(product: EffectiveProduct, field: EditableField, value: string) {
    const fields = productToFields(product);
    fields[field] = value;
    setInlineError(null);

    startTransition(async () => {
      const result = await saveProductEdit(product.id, fields);
      if (!result.ok) {
        setInlineError(result.error ?? 'Speichern fehlgeschlagen');
        return;
      }

      cancelInlineEdit();
      router.refresh();
    });
  }

  function renderEditableCell(
    product: EffectiveProduct,
    field: EditableField,
    display: ReactNode,
    className = '',
    align: 'left' | 'right' = 'left',
  ) {
    const isEditing = editingCell?.productId === product.id && editingCell.field === field;
    const alignClass = align === 'right' ? 'text-right' : 'text-left';

    if (isEditing && field === 'category_id') {
      return (
        <td className={`px-2 py-2 sm:px-4 sm:py-2.5 ${className}`} onClick={(e) => e.stopPropagation()}>
          <select
            autoFocus
            value={draft}
            disabled={pending}
            onChange={(e) => saveInlineEdit(product, field, e.currentTarget.value)}
            onBlur={cancelInlineEdit}
            onKeyDown={(e) => {
              if (e.key === 'Escape') cancelInlineEdit();
            }}
            className="w-full rounded-md border border-blue-300 bg-white px-2 py-1 text-sm text-zinc-900 outline-none ring-2 ring-blue-100 disabled:opacity-60"
          >
            <option value="">— keine —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </td>
      );
    }

    if (isEditing) {
      return (
        <td className={`px-2 py-2 sm:px-4 sm:py-2.5 ${className}`} onClick={(e) => e.stopPropagation()}>
          <input
            autoFocus
            value={draft}
            disabled={pending}
            inputMode={field === 'price' ? 'decimal' : undefined}
            onChange={(e) => setDraft(e.currentTarget.value)}
            onBlur={(e) => {
              if (skipBlurSave.current) {
                skipBlurSave.current = false;
                return;
              }
              saveInlineEdit(product, field, e.currentTarget.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.currentTarget.blur();
              }
              if (e.key === 'Escape') {
                e.preventDefault();
                cancelWithoutSaving();
              }
            }}
            className={`w-full rounded-md border border-blue-300 bg-white px-2 py-1 text-sm text-zinc-900 outline-none ring-2 ring-blue-100 disabled:opacity-60 ${alignClass}`}
          />
        </td>
      );
    }

    return (
      <td className={`px-2 py-2 sm:px-4 sm:py-2.5 ${className}`}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            startInlineEdit(product, field);
          }}
          className={`block min-h-6 w-full rounded px-1 py-0.5 transition-colors hover:bg-blue-100 focus:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-200 ${alignClass}`}
          title="Direkt bearbeiten"
        >
          {display}
        </button>
      </td>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          placeholder="Produkt, Marke oder EAN suchen …"
          value={search}
          onChange={(e) => updateSearch(e.target.value)}
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <select
          value={categoryId}
          onChange={(e) => updateCategory(e.target.value)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500"
        >
          <option value="all">Alle Kategorien</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Neues Produkt
        </button>
      </div>

      <p className="text-xs text-zinc-500">
        {filtered.length} von {products.length} Produkten · Zellen anklicken zum Direktbearbeiten,
        übrige Zeile für Details
      </p>

      {inlineError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {inlineError}
        </p>
      ) : null}

      <div className="max-h-[70vh] overflow-y-auto overflow-x-auto rounded-xl border border-zinc-200 bg-white shadow-sm">
        <table className="min-w-[520px] border-collapse text-xs sm:w-full sm:text-sm">
          <thead className="sticky top-0 z-10 bg-zinc-50 text-left text-[11px] uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="w-[210px] px-2 py-2 font-medium sm:w-[260px] sm:px-4 sm:py-2.5">Produkt</th>
              <th className="w-[96px] px-2 py-2 font-medium sm:w-[130px] sm:px-4 sm:py-2.5">Marke</th>
              <th className="w-[96px] px-2 py-2 font-medium sm:w-[130px] sm:px-4 sm:py-2.5">Kategorie</th>
              <th className="hidden px-4 py-2.5 font-medium sm:table-cell">EAN</th>
              <th className="w-[90px] px-2 py-2 text-right font-medium sm:px-4 sm:py-2.5">Preis</th>
              <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Quelle</th>
              <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Status</th>
            </tr>
          </thead>
          <tbody>
            {visibleProducts.map((p, index) => (
              <tr
                key={p.id}
                onClick={() => setEditing(p)}
                className={`cursor-pointer border-t border-zinc-100 transition-colors hover:bg-blue-50/50 ${
                  index === 0 ? 'animate-[mz-row-highlight_1.8s_ease-out]' : ''
                }`}
              >
                {renderEditableCell(
                  p,
                  'name',
                  <div className="flex min-w-0 items-center gap-1 sm:gap-2">
                    {p.icon ? <span>{p.icon}</span> : null}
                    <span className="truncate font-medium text-zinc-900">{p.name ?? '—'}</span>
                    {p.has_override ? (
                      <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700 sm:px-2 sm:text-[10px]">
                        geändert
                      </span>
                    ) : null}
                  </div>,
                  'max-w-[210px] sm:max-w-[260px]',
                )}
                {renderEditableCell(p, 'manufacturer', <span className="block truncate">{p.manufacturer || '—'}</span>, 'max-w-[110px] text-zinc-700')}
                {renderEditableCell(p, 'category_id', <span className="block truncate">{p.category_name ?? '—'}</span>, 'max-w-[110px] text-zinc-600')}
                {renderEditableCell(p, 'ean', p.ean ?? '—', 'hidden font-mono text-xs text-zinc-500 sm:table-cell')}
                {renderEditableCell(
                  p,
                  'price',
                  formatPrice(p.price_cents, p.currency === 'EUR' ? '€' : p.currency ?? '€'),
                  'whitespace-nowrap tabular-nums font-medium text-zinc-900',
                  'right',
                )}
                <td className="hidden px-4 py-2.5 sm:table-cell">
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    p.source === 'manual' ? 'bg-blue-100 text-blue-700' : 'bg-zinc-100 text-zinc-600'
                  }`}>
                    {p.source === 'manual' ? 'manuell' : 'helloCash'}
                  </span>
                </td>
                <td className="hidden px-4 py-2.5 sm:table-cell">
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

      {visibleProducts.length < filtered.length ? (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + VISIBLE_ROW_STEP)}
          className="self-center rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
        >
          Weitere {Math.min(VISIBLE_ROW_STEP, filtered.length - visibleProducts.length)} Produkte anzeigen
        </button>
      ) : null}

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
