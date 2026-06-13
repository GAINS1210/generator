/**
 * Backfill script: split the legacy `products` rows into the clean
 * source/override model introduced by supabase/migrations/0001.
 *
 * Background: the legacy import wrote *edited* values straight into `products`
 * and flagged them with `local_modified = true`, keeping the untouched
 * original in `products.raw_source`. Going forward we want:
 *   - `products`           = a faithful mirror of the helloCash source data
 *   - `product_overrides`  = only the local edits
 *
 * For every locally-modified product this script:
 *   1. reads the original values from `raw_source`
 *   2. creates a `product_overrides` row for the fields that actually differ
 *   3. (optionally) restores the `products` columns to the original values
 *
 * It is NON-DESTRUCTIVE: no rows are deleted. Run with --dry-run first.
 *
 *   npx tsx scripts/backfill-overrides.ts --dry-run
 *   npx tsx scripts/backfill-overrides.ts            # apply
 *   npx tsx scripts/backfill-overrides.ts --restore  # also reset products
 */
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.local' });

const DRY_RUN = process.argv.includes('--dry-run');
const RESTORE = process.argv.includes('--restore');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL in .env.local');
if (!supabaseSecretKey) throw new Error('Missing SUPABASE_SECRET_KEY in .env.local');

const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function clean(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const t = value.trim();
  return t.length > 0 ? t : null;
}

function parsePriceCents(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Math.round(value * 100);
  const n = Number.parseFloat(
    String(value).replace(/\s/g, '').replace('€', '').replace(',', '.'),
  );
  return Number.isNaN(n) ? null : Math.round(n * 100);
}

async function main() {
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, manufacturer, quantity, unit, price_cents, ean, icon, local_modified, raw_source')
    .eq('local_modified', true);

  if (error) throw new Error(`Failed to load products: ${error.message}`);

  console.log(`Found ${products?.length ?? 0} locally-modified products`);

  let overrideCount = 0;

  for (const product of products ?? []) {
    const original = (product.raw_source ?? {}) as Record<string, unknown>;

    const origName = clean(original.name);
    const origManufacturer = clean(original.manufacturer);
    const origQuantity = clean(original.quantity);
    const origUnit = clean(original.unit);
    const origPrice = parsePriceCents(original.price);
    const origEan = clean(original.ean);

    // Build an override only from the fields that genuinely changed.
    const override: Record<string, unknown> = { product_id: product.id };
    if (product.name !== origName) override.display_name = product.name;
    if (product.manufacturer !== origManufacturer) override.manufacturer = product.manufacturer;
    if (product.quantity !== origQuantity) override.quantity = product.quantity;
    if (product.unit !== origUnit) override.unit = product.unit;
    if (product.price_cents !== origPrice) override.price_cents = product.price_cents;
    if (product.ean !== origEan) override.ean = product.ean;
    if (product.icon) override.icon = product.icon;

    const hasChanges = Object.keys(override).length > 1;
    if (!hasChanges) continue;

    overrideCount += 1;

    if (DRY_RUN) {
      console.log(`[dry-run] override for ${product.id}:`, override);
      continue;
    }

    const { error: upsertError } = await supabase
      .from('product_overrides')
      .upsert(override, { onConflict: 'product_id' });

    if (upsertError) {
      throw new Error(`Failed to upsert override for ${product.id}: ${upsertError.message}`);
    }

    if (RESTORE) {
      await supabase
        .from('products')
        .update({
          name: origName,
          manufacturer: origManufacturer,
          quantity: origQuantity,
          unit: origUnit,
          price_cents: origPrice,
          ean: origEan,
        })
        .eq('id', product.id);
    }
  }

  console.log(
    `${DRY_RUN ? '[dry-run] would create' : 'Created'} ${overrideCount} overrides` +
      (RESTORE && !DRY_RUN ? ' and restored source values' : ''),
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
