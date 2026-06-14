'use client';

import type { CSSProperties } from 'react';

import type { EffectiveProduct, LabelSettings } from '@/types';
import { normalizeLabelFontFamily } from '@/lib/labels/fonts';

function parsePriceDisplay(cents: number | null): { main: string; cents: string } {
  if (cents === null) return { main: '0', cents: '00' };
  const abs = Math.abs(cents);
  return {
    main: String(Math.floor(abs / 100)),
    cents: String(abs % 100).padStart(2, '0'),
  };
}

function chunkProducts<T>(items: T[], chunkSize: number): T[][] {
  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += chunkSize) {
    pages.push(items.slice(index, index + chunkSize));
  }
  return pages.length > 0 ? pages : [[]];
}

function getA4LabelLayout(settings: LabelSettings): { columns: number; rows: number; perPage: number } {
  const pageWidthCm = 21;
  const pageHeightCm = 29.7;
  const marginCm = Math.max(0, settings.margin / 10);
  const gapHCm = Math.max(0, settings.gap_h / 10);
  const gapVCm = Math.max(0, settings.gap_v / 10);
  const usableWidth = Math.max(0, pageWidthCm - marginCm * 2);
  const usableHeight = Math.max(0, pageHeightCm - marginCm * 2);
  const columns = Math.max(1, Math.floor((usableWidth + gapHCm) / (settings.tag_w + gapHCm)));
  const rows = Math.max(1, Math.floor((usableHeight + gapVCm) / (settings.tag_h + gapVCm)));
  return { columns, rows, perPage: columns * rows };
}

export function PriceTag({
  product,
  settings,
}: {
  product: EffectiveProduct | null;
  settings: LabelSettings;
}) {
  const symbol = settings.currency || '€';
  const { main, cents: centsStr } = parsePriceDisplay(product?.price_cents ?? null);
  const centsSize = Math.max(9, Math.round(settings.font_price * 0.35));

  return (
    <div
      style={{
        width: `${settings.tag_w}cm`,
        height: `${settings.tag_h}cm`,
        fontFamily: normalizeLabelFontFamily(settings.font_family),
        border: '2px solid #111',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: '#fff',
        color: '#111',
        boxSizing: 'border-box',
        printColorAdjust: 'exact',
        WebkitPrintColorAdjust: 'exact',
      }}
    >
      {/* Header – black bar */}
      <div
        style={{
          background: '#000',
          color: '#fff',
          boxShadow: 'inset 0 0 0 999px #000',
          padding: '2px 5px',
          fontWeight: 800,
          fontSize: settings.font_mfr,
          textTransform: 'uppercase',
          flexShrink: 0,
          lineHeight: 1.3,
          letterSpacing: '0.03em',
          printColorAdjust: 'exact',
          WebkitPrintColorAdjust: 'exact',
        }}
      >
        {product?.manufacturer || 'HERSTELLER'}
      </div>

      {/* Body */}
      <div style={{ flex: 1, padding: '4px 5px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Product name */}
        <div
          style={{
            fontWeight: 800,
            fontSize: settings.font_name,
            lineHeight: 1.2,
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {product?.name || 'Produktname'}
        </div>
        {/* Quantity */}
        <div style={{ fontSize: settings.font_qty, color: '#444', marginTop: 2, lineHeight: 1.2 }}>
          {product?.quantity || ''}
        </div>

        {/* Price – pushed to bottom-right */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
          {product?.price_cents !== null && product?.price_cents !== undefined ? (
            <div style={{ display: 'flex', alignItems: 'flex-start', lineHeight: 1, whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: settings.font_price, fontWeight: 900, lineHeight: 1 }}>
                {main}
              </span>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-end',
                  paddingTop: Math.round(settings.font_price * 0.04),
                }}
              >
                <span style={{ fontSize: centsSize, fontWeight: 800, lineHeight: 1 }}>{centsStr}</span>
                <span
                  style={{
                    fontSize: centsSize,
                    fontWeight: 800,
                    lineHeight: 1,
                    marginTop: Math.round(settings.font_price * 0.16),
                    transform: `translateX(-${Math.max(1, Math.round(settings.font_price * 0.03))}px)`,
                  }}
                >
                  {symbol}
                </span>
              </div>
            </div>
          ) : (
            <span style={{ fontSize: settings.font_price * 0.4, color: '#aaa' }}>kein Preis</span>
          )}
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          borderTop: '1.5px solid #111',
          padding: '1px 5px',
          fontSize: settings.font_unit,
          textAlign: 'right',
          flexShrink: 0,
          lineHeight: 1.4,
          printColorAdjust: 'exact',
          WebkitPrintColorAdjust: 'exact',
        }}
      >
        {settings.price_label || 'Price per:'} {product?.unit || '1 Stück'}
      </div>
    </div>
  );
}

/** A4 sheet of tags for print mode. */
export function PriceTagSheet({
  products,
  settings,
}: {
  products: EffectiveProduct[];
  settings: LabelSettings;
}) {
  const mobilePreviewScale = 0.72;
  const layout = getA4LabelLayout(settings);
  const pages = chunkProducts(products, layout.perPage);
  const sheetVars = {
    '--tag-w': `${settings.tag_w}cm`,
    '--tag-h': `${settings.tag_h}cm`,
    '--screen-w': `${settings.tag_w * mobilePreviewScale}cm`,
    '--screen-h': `${settings.tag_h * mobilePreviewScale}cm`,
    '--screen-scale': mobilePreviewScale,
    '--sheet-padding': `${settings.margin}mm`,
    '--sheet-gap-x': `${settings.gap_h}mm`,
    '--sheet-gap-y': `${settings.gap_v}mm`,
    '--sheet-columns': layout.columns,
  } as CSSProperties;

  return (
    <div className="print-sheet label-preview-sheet bg-white" style={sheetVars}>
      {pages.map((pageProducts, pageIndex) => (
        <div
          key={`page-${pageIndex}`}
          className={`label-print-page ${pageProducts.length === layout.perPage ? 'is-full-print-page' : ''}`}
        >
          {pageProducts.map((product) => (
            <div key={product.id} className="label-preview-slot">
              <div className="label-preview-inner">
                <PriceTag product={product} settings={settings} />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
