'use client';

import { formatPrice } from '@/lib/labels/format';

interface SourceValues {
  name: string | null;
  manufacturer: string | null;
  quantity: string | null;
  unit: string | null;
  price_cents: number | null;
  ean: string | null;
}

interface OverrideValues {
  display_name: string | null;
  manufacturer: string | null;
  quantity: string | null;
  unit: string | null;
  price_cents: number | null;
  ean: string | null;
  icon: string | null;
  label_note: string | null;
}

function Field({
  label,
  name,
  defaultValue,
  original,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue: string;
  original: string | null;
  placeholder?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
      {label}
      <input
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder ?? original ?? ''}
        className="rounded-md border border-zinc-300 px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
      />
      <span className="text-xs font-normal text-zinc-400">
        helloCash: {original ?? '—'}
      </span>
    </label>
  );
}

export function ProductEditForm({
  source,
  override,
  hasOverride,
  saveAction,
  resetAction,
}: {
  source: SourceValues;
  override: OverrideValues | null;
  hasOverride: boolean;
  saveAction: (formData: FormData) => Promise<void>;
  resetAction: () => Promise<void>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <form action={saveAction} className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Anzeigename"
          name="display_name"
          defaultValue={override?.display_name ?? ''}
          original={source.name}
        />
        <Field
          label="Hersteller"
          name="manufacturer"
          defaultValue={override?.manufacturer ?? ''}
          original={source.manufacturer}
        />
        <Field
          label="Menge"
          name="quantity"
          defaultValue={override?.quantity ?? ''}
          original={source.quantity}
        />
        <Field
          label="Einheit"
          name="unit"
          defaultValue={override?.unit ?? ''}
          original={source.unit}
        />
        <Field
          label="Preis (€)"
          name="price"
          defaultValue={
            override?.price_cents != null
              ? (override.price_cents / 100).toFixed(2)
              : ''
          }
          original={formatPrice(source.price_cents) || null}
          placeholder={
            source.price_cents != null
              ? (source.price_cents / 100).toFixed(2)
              : ''
          }
        />
        <Field
          label="EAN"
          name="ean"
          defaultValue={override?.ean ?? ''}
          original={source.ean}
        />
        <Field
          label="Icon (Emoji)"
          name="icon"
          defaultValue={override?.icon ?? ''}
          original={null}
        />
        <Field
          label="Notiz fürs Etikett"
          name="label_note"
          defaultValue={override?.label_note ?? ''}
          original={null}
        />

        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Lokale Änderung speichern
          </button>
        </div>
      </form>

      {hasOverride ? (
        <form action={resetAction}>
          <button
            type="submit"
            className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/40"
          >
            Lokale Änderung zurücksetzen
          </button>
        </form>
      ) : null}
    </div>
  );
}
