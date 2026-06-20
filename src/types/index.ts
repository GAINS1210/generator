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
  created_at: string | null;
}

export interface Category {
  id: string;
  name: string;
}

/** Fields editable inline for a product (and for creating a manual product). */
export interface ProductEditFields {
  name?: string | null;
  manufacturer?: string | null;
  quantity?: string | null;
  unit?: string | null;
  price?: string | null;
  ean?: string | null;
  category_id?: string | null;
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

export interface LabelSettingsTemplate {
  id: string;
  name: string;
  description: string | null;
  settings: LabelSettings;
  created_at: string;
  updated_at: string;
}

/** Outcome counters and diagnostics produced by a single sync run. */
export interface SyncResult {
  provider: ProductSource;
  status: 'success' | 'error';
  created_count: number;
  updated_count: number;
  unchanged_count: number;
  skipped_count: number;
  imported_count: number;
  /** Articles actually pulled from helloCash across all pages. */
  fetched_count: number;
  /** helloCash's own reported catalogue total (its `count`), if known. */
  total_available: number | null;
  /** Number of API pages requested. */
  pages_fetched: number;
  /** Products flagged active = false this run (gone from helloCash). */
  missing_count: number;
  /** Categories returned by helloCash. */
  category_count: number;
  /** Categories newly created in our database during this run. */
  category_created_count: number;
  /** Products that could be assigned to a category. */
  categorized_count: number;
  /** Products with no category information from helloCash. */
  uncategorized_count: number;
  /** Existing local edits that were preserved. */
  protected_override_count: number;
  /** Wall-clock duration in milliseconds. */
  duration_ms: number;
  error_message?: string | null;
}

/** A persisted sync run as read back from `sync_runs` for the history table. */
export interface SyncRun {
  id: string;
  provider: string;
  status: string;
  created_count: number | null;
  updated_count: number | null;
  unchanged_count: number | null;
  skipped_count: number | null;
  imported_count: number | null;
  fetched_count: number | null;
  total_available: number | null;
  pages_fetched: number | null;
  missing_count: number | null;
  category_count: number | null;
  category_created_count: number | null;
  categorized_count: number | null;
  uncategorized_count: number | null;
  protected_override_count: number | null;
  duration_ms: number | null;
  error_message: string | null;
  started_at: string | null;
  finished_at: string | null;
}
