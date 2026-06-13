'use client';

import type { EffectiveProduct, LabelSettings } from '@/types';
import { formatPrice } from '@/lib/labels/format';

/** A single price tag, sized from the label settings (centimetres). */
export function PriceTag({
  product,
  settings,
}: {
  product: EffectiveProduct;
  settings: LabelSettings;
}) {
  const symbol = settings.currency || '€';
  return (
    <div
      className="price-tag flex flex-col justify-between overflow-hidden border border-zinc-300 bg-white p-2 text-black"
      style={{
        width: `${settings.tag_w}cm`,
        height: `${settings.tag_h}cm`,
        fontFamily: settings.font_family,
      }}
    >
      <div className="flex items-start justify-between gap-1">
        <span style={{ fontSize: settings.font_mfr }} className="text-zinc-500">
          {product.manufacturer ?? ''}
        </span>
        {product.icon ? (
          <span style={{ fontSize: settings.icon_size }}>{product.icon}</span>
        ) : null}
      </div>
      <div style={{ fontSize: settings.font_name }} className="font-semibold leading-tight">
        {product.name ?? ''}
      </div>
      <div className="flex items-end justify-between gap-1">
        <span style={{ fontSize: settings.font_qty }} className="text-zinc-600">
          {[product.quantity, product.unit].filter(Boolean).join(' ')}
        </span>
        <span style={{ fontSize: settings.font_price }} className="font-bold leading-none">
          {formatPrice(product.price_cents, symbol)}
        </span>
      </div>
    </div>
  );
}

/** The full A4 sheet of tags shown in print mode. */
export function PriceTagSheet({
  products,
  settings,
}: {
  products: EffectiveProduct[];
  settings: LabelSettings;
}) {
  return (
    <div
      className="print-sheet flex flex-wrap bg-white"
      style={{
        padding: `${settings.margin}mm`,
        gap: `${settings.gap_v}cm ${settings.gap_h}cm`,
      }}
    >
      {products.map((product) => (
        <PriceTag key={product.id} product={product} settings={settings} />
      ))}
    </div>
  );
}
