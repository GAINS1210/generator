'use client';

import { useMemo, useState } from 'react';

import type { EffectiveProduct, LabelSettings } from '@/types';
import { PriceTag } from '@/components/labels/PriceTagPreview';

const SAMPLE: EffectiveProduct = {
  id: 'preview',
  source: 'hellocash',
  source_id: '',
  name: 'Shadowhey Vanilla Flavour',
  manufacturer: 'ESN',
  quantity: '908 g',
  unit: 'Stück',
  price_cents: 2790,
  currency: 'EUR',
  ean: '',
  category_id: null,
  category_name: null,
  icon: null,
  has_override: false,
  active: true,
  created_at: null,
};

const fieldClass =
  'rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const FONT_OPTIONS = [
  { value: 'Arial, Helvetica, sans-serif', label: 'Arial (Standard)' },
  { value: 'Inter, sans-serif', label: 'Inter' },
  { value: 'Roboto, sans-serif', label: 'Roboto' },
  { value: 'DM Sans, sans-serif', label: 'DM Sans' },
  { value: 'Barlow, sans-serif', label: 'Barlow' },
  { value: 'Nunito, sans-serif', label: 'Nunito' },
];

function Field({
  label, name, value, onChange, hint, type = 'text', step,
}: {
  label: string; name: string; value: string | number;
  onChange: (v: string) => void; hint?: string; type?: string; step?: string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-zinc-700">{label}</span>
      <input
        type={type}
        step={step}
        name={name}
        value={value}
        inputMode={type === 'number' ? 'decimal' : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={fieldClass}
      />
      {hint ? <span className="text-[11px] leading-snug text-zinc-400">{hint}</span> : null}
    </label>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
      {description ? <p className="mb-3 mt-0.5 text-xs text-zinc-500">{description}</p> : <div className="mb-3" />}
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </section>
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
  const [pending, setPending] = useState(false);

  // Controlled values that feed both the form submission and the live preview.
  const [v, setV] = useState({
    tag_w: String(settings.tag_w),
    tag_h: String(settings.tag_h),
    margin: String(settings.margin),
    gap_h: String(settings.gap_h),
    gap_v: String(settings.gap_v),
    font_name: String(settings.font_name),
    font_price: String(settings.font_price),
    font_mfr: String(settings.font_mfr),
    font_qty: String(settings.font_qty),
    font_unit: String(settings.font_unit),
    currency: settings.currency,
    price_label: settings.price_label,
    font_family: settings.font_family,
  });

  const set = (k: keyof typeof v) => (val: string) => {
    setSaved(false);
    setV((prev) => ({ ...prev, [k]: val }));
  };

  const num = (s: string, fallback: number) => {
    const n = Number(String(s).replace(',', '.'));
    return Number.isFinite(n) ? n : fallback;
  };

  const previewSettings: LabelSettings = useMemo(
    () => ({
      ...settings,
      tag_w: num(v.tag_w, settings.tag_w),
      tag_h: num(v.tag_h, settings.tag_h),
      margin: num(v.margin, settings.margin),
      gap_h: num(v.gap_h, settings.gap_h),
      gap_v: num(v.gap_v, settings.gap_v),
      font_name: num(v.font_name, settings.font_name),
      font_price: num(v.font_price, settings.font_price),
      font_mfr: num(v.font_mfr, settings.font_mfr),
      font_qty: num(v.font_qty, settings.font_qty),
      font_unit: num(v.font_unit, settings.font_unit),
      currency: v.currency,
      price_label: v.price_label,
      font_family: v.font_family,
    }),
    [v, settings],
  );

  async function handleAction(formData: FormData) {
    setPending(true);
    setSaved(false);
    try {
      await saveAction(formData);
      setSaved(true);
    } finally {
      setPending(false);
    }
  }

  const previewZoom = 1;
  const tagWpx = previewSettings.tag_w * (96 / 2.54) * previewZoom;
  const tagHpx = previewSettings.tag_h * (96 / 2.54) * previewZoom;

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Form */}
      <form action={handleAction} className="flex min-w-0 flex-1 flex-col gap-4">
        <Section
          title="Etikett-Maße"
          description="Größe eines einzelnen Preisschilds. Standard: 5,03 × 3,75 cm."
        >
          <Field label="Breite (cm)" name="tag_w" type="number" step="0.01" value={v.tag_w} onChange={set('tag_w')} />
          <Field label="Höhe (cm)" name="tag_h" type="number" step="0.01" value={v.tag_h} onChange={set('tag_h')} />
        </Section>

        <Section
          title="Bogen-Layout"
          description="Anordnung auf dem Blatt. Format ist fest A4 (210 × 297 mm)."
        >
          <Field label="Seitenrand (mm)" name="margin" type="number" step="1" value={v.margin} onChange={set('margin')}
            hint="Abstand der Etiketten vom Blattrand ringsum." />
          <div />
          <Field label="Spaltenabstand (mm)" name="gap_h" type="number" step="1" value={v.gap_h} onChange={set('gap_h')}
            hint="Horizontaler Abstand zwischen zwei Etiketten nebeneinander." />
          <Field label="Zeilenabstand (mm)" name="gap_v" type="number" step="1" value={v.gap_v} onChange={set('gap_v')}
            hint="Vertikaler Abstand zwischen zwei Etiketten untereinander." />
        </Section>

        <Section title="Schriftgrößen (pt)" description="Größe der einzelnen Textelemente auf dem Schild.">
          <Field label="Produktname" name="font_name" type="number" step="1" value={v.font_name} onChange={set('font_name')} />
          <Field label="Preis" name="font_price" type="number" step="1" value={v.font_price} onChange={set('font_price')} />
          <Field label="Marke (Kopfzeile)" name="font_mfr" type="number" step="1" value={v.font_mfr} onChange={set('font_mfr')} />
          <Field label="Menge" name="font_qty" type="number" step="1" value={v.font_qty} onChange={set('font_qty')} />
          <Field label="Einheit (Fußzeile)" name="font_unit" type="number" step="1" value={v.font_unit} onChange={set('font_unit')} />
        </Section>

        <Section title="Text" description="Beschriftung und Schriftart.">
          <Field label="Währungssymbol" name="currency" value={v.currency} onChange={set('currency')} />
          <Field label="Preis-Label (Fußzeile)" name="price_label" value={v.price_label} onChange={set('price_label')} />
          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-xs font-medium text-zinc-700">Schriftart</span>
            <select
              name="font_family"
              value={v.font_family}
              onChange={(e) => set('font_family')(e.target.value)}
              className={fieldClass}
            >
              {FONT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} style={{ fontFamily: opt.value }}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </Section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
          >
            {pending ? 'Speichern …' : 'Einstellungen speichern'}
          </button>
          {saved ? <span className="text-sm font-medium text-emerald-600">✓ Gespeichert</span> : null}
        </div>
      </form>

      {/* Live preview */}
      <div className="lg:w-80 lg:flex-shrink-0">
        <div className="flex flex-col items-center gap-3 rounded-xl border border-zinc-200 bg-white p-4 lg:sticky lg:top-6">
          <div className="self-start text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
            Live-Vorschau
          </div>
          <div
            className="flex items-center justify-center"
            style={{ width: Math.round(tagWpx), height: Math.round(tagHpx), overflow: 'hidden' }}
          >
            <div style={{ transform: `scale(${previewZoom})`, transformOrigin: 'top left' }}>
              <PriceTag product={SAMPLE} settings={previewSettings} />
            </div>
          </div>
          <p className="text-center text-xs text-zinc-400">
            {previewSettings.tag_w.toFixed(2).replace('.', ',')} cm × {previewSettings.tag_h.toFixed(2).replace('.', ',')} cm · Beispielprodukt
          </p>
        </div>
      </div>
    </div>
  );
}
