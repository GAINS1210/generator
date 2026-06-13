-- Extended product model for the Pricetag generator.
--
-- This migration is ADDITIVE and NON-DESTRUCTIVE. It introduces the clean
-- separation between:
--   * imported source data (the existing `products` table, a read-only mirror
--     of helloCash that the sync may update)
--   * local overrides (`product_overrides`, edited inside the tool, never sent
--     back to helloCash and never overwritten by a sync)
--   * sync bookkeeping (`sync_cache`, plus extra counters on `sync_runs`)
--   * saved label selections (`label_selection_sets` / `_items`)
--
-- No existing rows are deleted or rewritten.

-- ---------------------------------------------------------------------------
-- products: additive columns used by the cache-aware sync.
-- ---------------------------------------------------------------------------
alter table public.products
  add column if not exists payload_hash text;

alter table public.products
  add column if not exists missing_since timestamptz;

alter table public.products
  add column if not exists last_seen_at timestamptz;

alter table public.products
  add column if not exists last_synced_at timestamptz;

-- ---------------------------------------------------------------------------
-- product_overrides: local edits. One row per product (at most).
-- ---------------------------------------------------------------------------
create table if not exists public.product_overrides (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  display_name text,
  manufacturer text,
  quantity text,
  unit text,
  price_cents integer,
  currency text,
  ean text,
  category_id uuid references public.categories (id) on delete set null,
  icon text,
  label_note text,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id)
);

create index if not exists product_overrides_product_id_idx
  on public.product_overrides (product_id);

-- ---------------------------------------------------------------------------
-- sync_cache: hash per external article so unchanged articles are skipped.
-- ---------------------------------------------------------------------------
create table if not exists public.sync_cache (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  external_id text not null,
  payload_hash text not null,
  last_seen_at timestamptz not null default now(),
  last_synced_at timestamptz not null default now(),
  raw_payload jsonb,
  unique (provider, external_id)
);

-- ---------------------------------------------------------------------------
-- sync_runs: additive counters for created/updated/unchanged/skipped.
-- ---------------------------------------------------------------------------
alter table public.sync_runs
  add column if not exists created_count integer not null default 0;
alter table public.sync_runs
  add column if not exists updated_count integer not null default 0;
alter table public.sync_runs
  add column if not exists unchanged_count integer not null default 0;
alter table public.sync_runs
  add column if not exists skipped_count integer not null default 0;
alter table public.sync_runs
  add column if not exists error_message text;
alter table public.sync_runs
  add column if not exists started_at timestamptz;
alter table public.sync_runs
  add column if not exists finished_at timestamptz;

-- ---------------------------------------------------------------------------
-- label_selection_sets / label_selection_items: saved selections (e.g.
-- "Aktion Juni"). Optional for the MVP (client state is enough), but the
-- schema is here so the UI can persist selections later without a migration.
-- ---------------------------------------------------------------------------
create table if not exists public.label_selection_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.label_selection_items (
  id uuid primary key default gen_random_uuid(),
  selection_set_id uuid not null
    references public.label_selection_sets (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  sort_order integer not null default 0,
  quantity integer not null default 1,
  created_at timestamptz not null default now(),
  unique (selection_set_id, product_id)
);

create index if not exists label_selection_items_set_idx
  on public.label_selection_items (selection_set_id);

-- ---------------------------------------------------------------------------
-- keep updated_at fresh on the new tables.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists product_overrides_set_updated_at on public.product_overrides;
create trigger product_overrides_set_updated_at
  before update on public.product_overrides
  for each row execute function public.set_updated_at();

drop trigger if exists label_selection_sets_set_updated_at on public.label_selection_sets;
create trigger label_selection_sets_set_updated_at
  before update on public.label_selection_sets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security: lock the new tables down. The service-role key (sync,
-- admin client) bypasses RLS; logged-in users get full access for the MVP.
-- Tighten into admin/staff/viewer roles later.
-- ---------------------------------------------------------------------------
alter table public.product_overrides enable row level security;
alter table public.sync_cache enable row level security;
alter table public.label_selection_sets enable row level security;
alter table public.label_selection_items enable row level security;

drop policy if exists "authenticated full access" on public.product_overrides;
create policy "authenticated full access" on public.product_overrides
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated full access" on public.sync_cache;
create policy "authenticated full access" on public.sync_cache
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated full access" on public.label_selection_sets;
create policy "authenticated full access" on public.label_selection_sets
  for all to authenticated using (true) with check (true);

drop policy if exists "authenticated full access" on public.label_selection_items;
create policy "authenticated full access" on public.label_selection_items
  for all to authenticated using (true) with check (true);
