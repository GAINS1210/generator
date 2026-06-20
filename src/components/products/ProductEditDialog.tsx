'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import type { Category, EffectiveProduct, ProductEditFields } from '@/types';
import {
  saveProductEdit,
  resetProductEdit,
  createManualProduct,
  deleteManualProduct,
} from '@/lib/products/overrides';

function centsToInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return (cents / 100).toFixed(2).replace('.', ',');
}

const inputClass =
  'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
const labelClass = 'flex flex-col gap-1 text-xs font-medium text-zinc-600';
const AUTOSAVE_DELAY_MS = 3500;

export function ProductEditDialog({
  open,
  onClose,
  product,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  /** null → create a new manual product */
  product: EffectiveProduct | null;
  categories: Category[];
}) {
  if (!open) return null;
  // Remount per product so field state initializes fresh without an effect.
  return (
    <DialogBody
      key={product?.id ?? 'new'}
      onClose={onClose}
      product={product}
      categories={categories}
    />
  );
}

function DialogBody({
  onClose,
  product,
  categories,
}: {
  onClose: () => void;
  product: EffectiveProduct | null;
  categories: Category[];
}) {
  const router = useRouter();
  const closeOnPointerUp = useRef(false);
  const savedInBackground = useRef(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [autoSaveState, setAutoSaveState] = useState<'idle' | 'saved' | 'error'>('idle');
  const [fields, setFields] = useState<ProductEditFields>(() => ({
    name: product?.name ?? '',
    manufacturer: product?.manufacturer ?? '',
    quantity: product?.quantity ?? '',
    unit: product?.unit ?? '',
    price: centsToInput(product?.price_cents),
    ean: product?.ean ?? '',
    category_id: product?.category_id ?? '',
  }));

  const isNew = product === null;
  const isManual = product?.source === 'manual';

  function closeDialog() {
    if (savedInBackground.current) {
      router.refresh();
    }
    onClose();
  }

  function set<K extends keyof ProductEditFields>(key: K, value: string) {
    if (!isNew) {
      setDirty(true);
      setAutoSaveState('idle');
    }
    setFields((f) => ({ ...f, [key]: value }));
  }

  function done(res: { ok: boolean; error?: string }) {
    if (!res.ok) {
      setError(res.error ?? 'Speichern fehlgeschlagen');
      return;
    }
    setDirty(false);
    router.refresh();
    onClose();
  }

  useEffect(() => {
    if (isNew || !product || !dirty || pending) return;

    const timeout = window.setTimeout(() => {
      startTransition(async () => {
        const res = await saveProductEdit(product.id, fields);
        if (!res.ok) {
          setAutoSaveState('error');
          setError(res.error ?? 'Automatisches Speichern fehlgeschlagen');
          return;
        }

        setDirty(false);
        setAutoSaveState('saved');
        savedInBackground.current = true;
      });
    }, AUTOSAVE_DELAY_MS);

    return () => window.clearTimeout(timeout);
  }, [dirty, fields, isNew, pending, product]);

  function handleSave() {
    setError(null);
    startTransition(async () => {
      done(isNew ? await createManualProduct(fields) : await saveProductEdit(product!.id, fields));
    });
  }

  function handleReset() {
    setError(null);
    startTransition(async () => {
      done(await resetProductEdit(product!.id));
    });
  }

  function handleDelete() {
    if (!product) return;
    setError(null);
    startTransition(async () => {
      done(await deleteManualProduct(product.id));
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/40 p-0 sm:items-center sm:p-4"
      onPointerDown={(event) => {
        closeOnPointerUp.current = event.target === event.currentTarget;
      }}
      onPointerUp={(event) => {
        if (closeOnPointerUp.current && event.target === event.currentTarget) {
          closeDialog();
        }
        closeOnPointerUp.current = false;
      }}
      onPointerCancel={() => {
        closeOnPointerUp.current = false;
      }}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3">
          <h2 className="text-base font-semibold text-zinc-900">
            {isNew ? 'Neues Produkt' : 'Produkt bearbeiten'}
          </h2>
          <button onClick={closeDialog} className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100" aria-label="Schließen">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-3 overflow-y-auto px-5 py-4">
          {!isNew && product?.has_override ? (
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
              Dieses Produkt hat lokale Änderungen. Sie überschreiben die helloCash-Daten und bleiben beim Sync erhalten.
            </div>
          ) : null}

          <label className={labelClass}>
            Produktname
            <input className={inputClass} value={fields.name ?? ''} onChange={(e) => set('name', e.target.value)} placeholder="z. B. Shadowhey Vanilla" />
          </label>

          <label className={labelClass}>
            Marke / Hersteller
            <input className={inputClass} value={fields.manufacturer ?? ''} onChange={(e) => set('manufacturer', e.target.value)} placeholder="z. B. ESN" />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className={labelClass}>
              Menge / Inhalt
              <input className={inputClass} value={fields.quantity ?? ''} onChange={(e) => set('quantity', e.target.value)} placeholder="z. B. 908 g" />
            </label>
            <label className={labelClass}>
              Einheit
              <input className={inputClass} value={fields.unit ?? ''} onChange={(e) => set('unit', e.target.value)} placeholder="z. B. Stück" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className={labelClass}>
              Preis (€)
              <input className={inputClass} value={fields.price ?? ''} onChange={(e) => set('price', e.target.value)} placeholder="z. B. 27,90" inputMode="decimal" />
            </label>
            <label className={labelClass}>
              EAN / Barcode
              <input className={inputClass} value={fields.ean ?? ''} onChange={(e) => set('ean', e.target.value)} placeholder="z. B. 4260..." />
            </label>
          </div>

          <label className={labelClass}>
            Kategorie
            <select className={inputClass} value={fields.category_id ?? ''} onChange={(e) => set('category_id', e.target.value)}>
              <option value="">— keine —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-zinc-100 px-5 py-3">
          <div>
            {isManual ? (
              <button onClick={handleDelete} disabled={pending} className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                Löschen
              </button>
            ) : !isNew && product?.has_override ? (
              <button onClick={handleReset} disabled={pending} className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 disabled:opacity-50">
                Auf helloCash zurücksetzen
              </button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {!isNew ? (
              <span className="text-xs text-zinc-400">
                {pending
                  ? 'Speichert ...'
                  : autoSaveState === 'saved'
                    ? 'Automatisch gespeichert'
                    : autoSaveState === 'error'
                      ? 'Autosave fehlgeschlagen'
                      : dirty
                        ? 'Autosave in Kürze'
                        : ''}
              </span>
            ) : null}
            <button onClick={closeDialog} disabled={pending} className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 disabled:opacity-50">
              Abbrechen
            </button>
            <button onClick={handleSave} disabled={pending} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60">
              {pending ? 'Speichern …' : isNew ? 'Anlegen' : 'Speichern'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
