/**
 * Formatting helpers for price labels. Pure functions, safe on client and
 * server. Prices are stored as integer cents to avoid float rounding issues.
 */

/**
 * Formats integer cents as a localized price string.
 *
 * @example formatPrice(2790, '€') // "27,90 €"
 */
export function formatPrice(
  cents: number | null | undefined,
  currencySymbol = '€',
  locale = 'de-AT',
): string {
  if (cents === null || cents === undefined) {
    return '';
  }

  const amount = (cents / 100).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return `${amount} ${currencySymbol}`.trim();
}

/**
 * Parses a human-entered price string (e.g. "27,90", "€ 27.90") into integer
 * cents. Returns null for empty / unparseable input. Used by override editing.
 */
export function parsePriceCents(
  value: string | number | null | undefined,
): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return Math.round(value * 100);
  }

  const normalized = value.replace(/\s/g, '').replace('€', '').replace(',', '.');
  const parsed = Number.parseFloat(normalized);

  return Number.isNaN(parsed) ? null : Math.round(parsed * 100);
}
