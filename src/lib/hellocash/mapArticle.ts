import { parsePriceCents } from '@/lib/labels/format';
import type { HellocashArticle } from '@/lib/hellocash/client';

/**
 * A helloCash article normalised into the fields we mirror into source data.
 * Field access is defensive because helloCash payloads differ between
 * accounts; we try several common key spellings before giving up.
 */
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
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = String(value).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function pick(article: HellocashArticle, keys: string[]): unknown {
  for (const key of keys) {
    if (article[key] !== undefined && article[key] !== null) {
      return article[key];
    }
  }
  return undefined;
}

export function mapArticle(article: HellocashArticle): NormalizedArticle | null {
  const external = pick(article, ['articleID', 'article_id', 'id', 'itemID']);
  const external_id = str(external);

  if (!external_id) {
    return null;
  }

  return {
    external_id,
    name: str(pick(article, ['articleName', 'name', 'description'])),
    manufacturer: str(pick(article, ['manufacturer', 'brand', 'vendor'])),
    quantity: str(pick(article, ['quantity', 'amount', 'content'])),
    unit: str(pick(article, ['unit', 'articleUnit'])),
    price_cents: parsePriceCents(
      pick(article, ['articlePrice', 'price', 'grossPrice']) as
        | string
        | number
        | null
        | undefined,
    ),
    currency: str(pick(article, ['currency'])) ?? 'EUR',
    ean: str(pick(article, ['articleBarcode', 'barcode', 'ean', 'gtin'])),
    category_name: str(
      pick(article, ['articleGroup', 'category', 'group', 'groupName']),
    ),
    provider_updated_at: str(
      pick(article, ['articleModified', 'updated_at', 'modified', 'lastModified']),
    ),
  };
}
