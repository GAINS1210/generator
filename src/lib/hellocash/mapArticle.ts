import { parsePriceCents } from '@/lib/labels/format';
import type { HellocashArticle } from '@/lib/hellocash/client';

export interface NormalizedArticle {
  external_id: string;
  name: string | null;
  manufacturer: string | null;
  quantity: string | null;
  unit: string | null;
  price_cents: number | null;
  currency: string;
  ean: string | null;
  category_name: string | null;
  provider_updated_at: string | null;
}

function str(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

// helloCash embeds manufacturer as prefix before " - " in article_name.
// e.g. "DY Nutrition - Shadowhey Vanilla Flavour" → "DY Nutrition"
function extractManufacturer(fullName: string | null): string | null {
  if (!fullName) return null;
  const idx = fullName.indexOf(' - ');
  return idx > 0 ? fullName.slice(0, idx).trim() : null;
}

export function mapArticle(article: HellocashArticle): NormalizedArticle | null {
  // helloCash confirmed field names (from /api/hellocash/debug response):
  // article_id, article_name, article_gross_sellingPrice, article_eanCode,
  // article_comment (quantity/content), article_unit, article_category_id (numeric, no name)

  const external_id = str(article['article_id']);
  if (!external_id) return null;

  const fullName = str(article['article_name']);

  return {
    external_id,
    name: fullName,
    manufacturer: extractManufacturer(fullName),
    quantity: str(article['article_comment']),
    unit: str(article['article_unit']),
    price_cents: parsePriceCents(
      article['article_gross_sellingPrice'] as string | number | null | undefined,
    ),
    currency: 'EUR',
    ean: str(article['article_eanCode']),
    // helloCash has no category name endpoint (all return 400); only a numeric ID.
    // Categories that came from the legacy import remain intact in the DB.
    category_name: null,
    provider_updated_at: str(article['article_modified'] ?? article['article_updated_at']),
  };
}
