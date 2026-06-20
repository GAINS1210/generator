'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import type { EffectiveProduct, LabelSettingsTemplate } from '@/types';
import { PriceTag } from '@/components/labels/PriceTagPreview';
import { LABEL_FONT_OPTIONS, normalizeLabelFontFamily } from '@/lib/labels/fonts';

const SAMPLE: EffectiveProduct = {
  id: 'template-preview',
  source: 'hellocash',
  source_id: '',
  name: 'Template Preview 330ml',
  manufacturer: 'MUSCLEZONE',
  quantity: '330ml',
  unit: 'Stück',
  price_cents: 299,
  currency: 'EUR',
  ean: '',
  category_id: null,
  category_name: null,
  icon: null,
  has_override: false,
  active: true,
  created_at: null,
};

function fontLabel(fontFamily: string) {
  const normalized = normalizeLabelFontFamily(fontFamily);
  return LABEL_FONT_OPTIONS.find((option) => option.value === normalized)?.label ?? 'Eigene Schrift';
}

export function LabelTemplatePicker({
  templates,
  applyTemplateAction,
}: {
  templates: LabelSettingsTemplate[];
  applyTemplateAction: (templateId: string) => Promise<void>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (templates.length === 0) return null;

  function applyTemplate(templateId: string) {
    startTransition(async () => {
      await applyTemplateAction(templateId);
      router.refresh();
    });
  }

  return (
    <section className="no-print rounded-xl border border-zinc-200 bg-white p-3 shadow-sm">
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Vorlagen</h2>
          <p className="text-xs text-zinc-500">Gespeicherte Schildgrößen, Abstände und Schriften schnell anwenden.</p>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {templates.map((template) => {
          const settings = template.settings;
          return (
            <button
              key={template.id}
              type="button"
              disabled={pending}
              onClick={() => applyTemplate(template.id)}
              className="group grid grid-cols-[92px_minmax(0,1fr)] gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-2 text-left transition-colors hover:border-blue-300 hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60"
            >
              <div className="h-16 overflow-hidden rounded-md bg-white p-1">
                <div style={{ transform: 'scale(0.31)', transformOrigin: 'top left' }}>
                  <PriceTag product={SAMPLE} settings={settings} />
                </div>
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-zinc-900">{template.name}</div>
                <div className="mt-1 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] leading-snug text-zinc-500">
                  <span>{settings.tag_w.toFixed(2).replace('.', ',')} x {settings.tag_h.toFixed(2).replace('.', ',')} cm</span>
                  <span>{fontLabel(settings.font_family)}</span>
                  <span>Preis {settings.font_price} pt</span>
                  <span>Rand {settings.margin} mm</span>
                </div>
                <div className="mt-1 text-[11px] font-medium text-blue-600 opacity-0 transition-opacity group-hover:opacity-100">
                  Vorlage anwenden
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
