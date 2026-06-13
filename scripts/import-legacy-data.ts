import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.local' });

type LegacyProduct = {
  id?: string;
  category?: string;
  quantity?: string;
  unit?: string;
  price?: string | number | null;
  ean?: string;
  icon?: string;
  selected?: boolean;
  name?: string;
  manufacturer?: string;
  source?: string;
  localModified?: boolean;
  apiSnapshot?: Record<string, unknown>;
  sourceId?: string | number;
  categoryId?: string | number;
};

type LegacyState = {
  theme?: string;
  currency?: string;
  categories?: string[];
  products?: LegacyProduct[];

  tagW?: number;
  tagH?: number;
  zoom?: number;
  gapH?: number;
  gapV?: number;
  margin?: number;
  format?: string;

  fontFamily?: string;
  fontMfr?: number;
  fontName?: number;
  fontQty?: number;
  fontPrice?: number;
  fontUnit?: number;
  priceLabel?: string;
  iconSize?: number;
  accent?: string;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL in .env.local');
}

if (!supabaseSecretKey) {
  throw new Error('Missing SUPABASE_SECRET_KEY in .env.local');
}

const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

function parsePriceCents(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    return Math.round(value * 100);
  }

  const normalized = value
    .replace(/\s/g, '')
    .replace('€', '')
    .replace(',', '.');

  const parsed = Number.parseFloat(normalized);

  if (Number.isNaN(parsed)) {
    return null;
  }

  return Math.round(parsed * 100);
}

function cleanText(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function main() {
  const legacyPath = path.join(process.cwd(), 'legacy', 'data.json');

  if (!fs.existsSync(legacyPath)) {
    throw new Error(`Legacy data not found: ${legacyPath}`);
  }

  const raw = fs.readFileSync(legacyPath, 'utf8');
  const legacy = JSON.parse(raw) as LegacyState;

  const products = Array.isArray(legacy.products) ? legacy.products : [];
  const categoryNamesFromList = Array.isArray(legacy.categories) ? legacy.categories : [];
  const categoryNamesFromProducts = products
    .map((product) => cleanText(product.category))
    .filter((categoryName): categoryName is string => Boolean(categoryName));

  const categoryNames = Array.from(
    new Set([...categoryNamesFromList, ...categoryNamesFromProducts].map((name) => name.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, 'de'));

  console.log(`Found ${categoryNames.length} categories`);
  console.log(`Found ${products.length} products`);

  if (categoryNames.length > 0) {
    const { error } = await supabase
      .from('categories')
      .upsert(
        categoryNames.map((name) => ({ name })),
        { onConflict: 'name' },
      );

    if (error) {
      throw new Error(`Failed to upsert categories: ${error.message}`);
    }
  }

  const { data: categories, error: categoriesError } = await supabase
    .from('categories')
    .select('id, name');

  if (categoriesError) {
    throw new Error(`Failed to load categories: ${categoriesError.message}`);
  }

  const categoryIdByName = new Map<string, string>();

  for (const category of categories ?? []) {
    categoryIdByName.set(category.name, category.id);
  }

  const rows = products
    .map((product) => {
      const name = cleanText(product.name);

      if (!name) {
        return null;
      }

      const source = cleanText(product.source) ?? 'manual';
      const legacySourceId = product.sourceId ?? product.id ?? name;
      const sourceId = String(legacySourceId).replace(/^hc:/, '');
      const categoryName = cleanText(product.category);
      const categoryId = categoryName ? categoryIdByName.get(categoryName) ?? null : null;

      return {
        source,
        source_id: sourceId,
        category_id: categoryId,

        name,
        manufacturer: cleanText(product.manufacturer),
        quantity: cleanText(product.quantity),
        unit: cleanText(product.unit),
        price_cents: parsePriceCents(product.price),
        currency: 'EUR',
        ean: cleanText(product.ean),
        icon: cleanText(product.icon),

        selected: Boolean(product.selected),
        local_modified: Boolean(product.localModified),
        active: true,

        api_snapshot: product.apiSnapshot ?? null,
        raw_source: product,
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  const chunkSize = 250;
  let importedCount = 0;

  for (let index = 0; index < rows.length; index += chunkSize) {
    const chunk = rows.slice(index, index + chunkSize);

    const { error } = await supabase
      .from('products')
      .upsert(chunk, { onConflict: 'source,source_id' });

    if (error) {
      throw new Error(`Failed to upsert products at chunk ${index / chunkSize + 1}: ${error.message}`);
    }

    importedCount += chunk.length;
    console.log(`Imported ${importedCount}/${rows.length} products`);
  }

  await supabase
    .from('label_settings')
    .delete()
    .is('user_id', null);

  const { error: settingsError } = await supabase
    .from('label_settings')
    .insert({
      user_id: null,
      theme: legacy.theme ?? 'light',
      currency: legacy.currency ?? '€',
      format: legacy.format ?? 'a4',
      tag_w: legacy.tagW ?? 5.03,
      tag_h: legacy.tagH ?? 3.75,
      zoom: legacy.zoom ?? 1.45,
      gap_h: legacy.gapH ?? 0,
      gap_v: legacy.gapV ?? 0,
      margin: legacy.margin ?? 5,
      font_family: legacy.fontFamily ?? 'Arial, Helvetica, sans-serif',
      font_mfr: legacy.fontMfr ?? 11,
      font_name: legacy.fontName ?? 12,
      font_qty: legacy.fontQty ?? 12,
      font_price: legacy.fontPrice ?? 50,
      font_unit: legacy.fontUnit ?? 8,
      price_label: legacy.priceLabel ?? 'Price per:',
      icon_size: legacy.iconSize ?? 13,
      accent: legacy.accent ?? 'dark',
    });

  if (settingsError) {
    throw new Error(`Failed to import label settings: ${settingsError.message}`);
  }

  const { error: syncRunError } = await supabase
    .from('sync_runs')
    .insert({
      provider: 'legacy',
      status: 'success',
      imported_count: importedCount,
      raw_result: {
        categories: categoryNames.length,
        products: importedCount,
      },
    });

  if (syncRunError) {
    throw new Error(`Failed to write sync run: ${syncRunError.message}`);
  }

  console.log('Legacy import completed successfully');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});