-- label_settings: the single global row holding the label layout settings.
--
-- Like products/categories/sync_runs (see 0000_base_schema.sql), this table
-- was created manually in the original Supabase project and never committed
-- as a migration. Fresh projects therefore crash on the settings page and on
-- "Vorlage verwenden" (applying a template also writes to label_settings).
--
-- Columns reconstructed from src/lib/labels/settings.ts (DEFAULT_LABEL_SETTINGS)
-- and src/lib/labels/settings-actions.ts (NUMERIC_FIELDS / TEXT_FIELDS,
-- plus `id` and `user_id` used by the read/write helpers).

create table if not exists public.label_settings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid,
  theme       text    not null default 'light',
  currency    text    not null default '€',
  format      text    not null default 'a4',
  tag_w       numeric not null default 5.03,
  tag_h       numeric not null default 3.75,
  zoom        numeric not null default 1.45,
  gap_h       numeric not null default 0,
  gap_v       numeric not null default 0,
  margin      numeric not null default 5,
  font_family text    not null default 'Arial, Helvetica, sans-serif',
  font_mfr    numeric not null default 11,
  font_name   numeric not null default 12,
  font_qty    numeric not null default 12,
  font_price  numeric not null default 50,
  font_unit   numeric not null default 8,
  price_label text    not null default 'Price per:',
  icon_size   numeric not null default 13,
  accent      text    not null default 'dark'
);

-- The app reads/writes this table exclusively through the service-role admin
-- client (getSupabaseAdmin), so no anon RLS policies are required.
