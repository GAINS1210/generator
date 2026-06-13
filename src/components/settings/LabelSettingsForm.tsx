'use client';

import { useState } from 'react';

import type { LabelSettings } from '@/types';

function NumberField({
  label,
  name,
  value,
  step = '0.01',
}: {
  label: string;
  name: string;
  value: number;
  step?: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
      <span className="text-xs">{label}</span>
      <input
        type="number"
        step={step}
        name={name}
        defaultValue={value}
        className="rounded-md border border-zinc-300 px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
      />
    </label>
  );
}

function TextField({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">
      <span className="text-xs">{label}</span>
      <input
        name={name}
        defaultValue={value}
        className="rounded-md border border-zinc-300 px-3 py-2 text-base text-zinc-900 outline-none focus:border-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50"
      />
    </label>
  );
}

export function LabelSettingsForm({
  settings,
  saveAction,
}: {
  settings: LabelSettings;
  saveAction: (formData: FormData) => Promise<void>;
}) {
  const [saved, setSaved] = useState(false);

  async function handleAction(formData: FormData) {
    setSaved(false);
    await saveAction(formData);
    setSaved(true);
  }

  return (
    <form action={handleAction} className="flex flex-col gap-6">
      <fieldset className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3">
        <legend className="col-span-full mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Etikett & Bogen
        </legend>
        <NumberField label="Breite (cm)" name="tag_w" value={settings.tag_w} />
        <NumberField label="Höhe (cm)" name="tag_h" value={settings.tag_h} />
        <NumberField label="Rand (mm)" name="margin" value={settings.margin} step="1" />
        <NumberField label="Abstand H (cm)" name="gap_h" value={settings.gap_h} />
        <NumberField label="Abstand V (cm)" name="gap_v" value={settings.gap_v} />
        <TextField label="Format" name="format" value={settings.format} />
      </fieldset>

      <fieldset className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3">
        <legend className="col-span-full mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Schriftgrößen
        </legend>
        <NumberField label="Name" name="font_name" value={settings.font_name} step="1" />
        <NumberField label="Preis" name="font_price" value={settings.font_price} step="1" />
        <NumberField label="Hersteller" name="font_mfr" value={settings.font_mfr} step="1" />
        <NumberField label="Menge" name="font_qty" value={settings.font_qty} step="1" />
        <NumberField label="Einheit" name="font_unit" value={settings.font_unit} step="1" />
        <NumberField label="Icon-Größe" name="icon_size" value={settings.icon_size} step="1" />
      </fieldset>

      <fieldset className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3">
        <legend className="col-span-full mb-2 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Sonstiges
        </legend>
        <TextField label="Währung" name="currency" value={settings.currency} />
        <TextField label="Schriftart" name="font_family" value={settings.font_family} />
        <TextField label="Preis-Label" name="price_label" value={settings.price_label} />
      </fieldset>

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <button
          type="submit"
          className="w-full sm:w-auto rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Speichern
        </button>
        {saved ? (
          <span className="text-sm text-green-600 dark:text-green-400">
            Gespeichert ✓
          </span>
        ) : null}
      </div>
    </form>
  );
}