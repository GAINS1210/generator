/**
 * Shared domain types for the Pricetag generator.
 *
 * These describe the "effective" product model used by the UI and the
 * separation between imported source data (read-only mirror of helloCash)
 * and local overrides made inside the tool.
 */

export type ProductSource = 'hellocash' | 'manual';

/** Currency is stored as an ISO code; the UI formats the symbol. */
export type CurrencyCode = string;

/**
 * Read-only mirror of an article as delivered by an external provider
 * (currently helloCash). The sync writes this; the tool never edits it
 * and never writes it back to the provider.
 */
export interface ProductSourceData {
  id: string;
  product_id: string;
  provider: ProductSource;
  external_id: string;
  name: string | null;
  manufacturer: string | null;
  quantity: string | null;
  unit: string | null;
  price_cents: number | null;
  currency: CurrencyCode | null;
  ean: string | null;
  category_name: string | null;
  raw_payload: Record<string, unknown> | null;
  payload_hash: string;
  provider_updated_at: string | null;
  first_seen_at: string;
  last_seen_at: string;
  last_synced_at: string;
}

/**
 * Local edits made inside the tool. Overrides win over source data when
 * computing effective values. A sync must never touch these.
 */
export interface ProductOverride {
  id: string;
  product_id: string;
  display_name: string | null;
  manufacturer: string | null;
  quantity: string | null;
  unit: string | null;
  price_cents: number | null;
  currency: CurrencyCode | null;
  ean: string | null;
  category_id: string | null;
  icon: string | null;
  label_note: string | null;
  is_hidden: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * The values actually shown in the UI and on labels. Computed from the
 * `effective_products` view (override ?? source):
 *
 *   effective_name     = override.display_name ?? source.name
 *   effective_price    = override.price_cents  ?? source.price_cents
 *   effective_category = override.category_id  ?? mapped source category
 *   effective_ean      = override.ean          ?? source.ean
 *   effective_icon     = override.icon
 */
export interface EffectiveProduct {
  id: string;
  source: ProductSource;
  source_id: string;
  name: string | null;
  manufacturer: string | null;
  quantity: string | null;
  unit: string | null;
  price_cents: number | null;
  currency: CurrencyCode | null;
  ean: string | null;
  category_id: string | null;
  category_name: string | null;
  icon: string | null;
  has_override: boolean;
  active: boolean;
}

export interface Category {
  id: string;
  name: string;
}

/** Layout / typography settings for the printed A4 label sheet. */
export interface LabelSettings {
  id?: string;
  user_id: string | null;
  theme: string;
  currency: string;
  format: string;
  tag_w: number;
  tag_h: number;
  zoom: number;
  gap_h: number;
  gap_v: number;
  margin: number;
  font_family: string;
  font_mfr: number;
  font_name: number;
  font_qty: number;
  font_price: number;
  font_unit: number;
  price_label: string;
  icon_size: number;
  accent: string;
}

/** Outcome counters produced by a single sync run. */
export interface SyncResult {
  provider: ProductSource;
  status: 'success' | 'error';
  created_count: number;
  updated_count: number;
  unchanged_count: number;
  skipped_count: number;
  imported_count: number;
  error_message?: string | null;
}
