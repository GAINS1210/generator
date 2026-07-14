-- Base schema for a FRESH Supabase project.
--
-- Migrations 0001-0007 in this folder are all ADDITIVE (ALTER TABLE ... ADD
-- COLUMN) on top of `products`, `categories`, and `sync_runs`. In the
-- original project these three tables were created manually (outside of any
-- committed migration), so a brand-new Supabase project fails on 0001 with
-- "relation public.products does not exist".
--
-- This file reconstructs the base tables from evidence in the app code
-- (import script, sync code, type definitions) so 0001-0007 can run
-- unmodified afterwards. Run this FIRST, before 0001.
--
-- Reconstructed, not copied from an original migration — see the code
-- references below each column. A few fields could not be confirmed from
-- code (see notes at the bottom) and were left out; add them later if needed.

-- ---------------------------------------------------------------------------
-- categories: lookup table (name -> id).
-- ---------------------------------------------------------------------------
create table if not exists public.categories (
  id   uuid primary key default gen_random_uuid(),
  name text not null,
  unique (name)
);

-- ---------------------------------------------------------------------------
-- products: read-only mirror of helloCash articles (+ manual rows).
-- Columns added later by 0001 (payload_hash, missing_since, last_seen_at,
-- last_synced_at) and 0005 (created_at) are intentionally NOT here.
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id             uuid primary key default gen_random_uuid(),
  source         text not null,
  source_id      text not null,
  category_id    uuid references public.categories (id) on delete set null,
  name           text,
  manufacturer   text,
  quantity       text,
  unit           text,
  price_cents    integer,
  currency       text not null default 'EUR',
  ean            text,
  icon           text,
  selected       boolean not null default false,
  local_modified boolean not null default false,
  active         boolean not null default true,
  api_snapshot   jsonb,
  raw_source     jsonb,
  unique (source, source_id)
);

-- ---------------------------------------------------------------------------
-- sync_runs: sync log. Columns added later by 0001 (created_count etc.),
-- 0004 (fetched_count etc.), and 0006 (category_count etc.) are NOT here.
-- RLS + policies for this table are added by 0003 - do not duplicate here.
-- ---------------------------------------------------------------------------
create table if not exists public.sync_runs (
  id             uuid primary key default gen_random_uuid(),
  provider       text not null,
  status         text not null,
  imported_count integer not null default 0,
  raw_result     jsonb
);

-- No RLS/policies on `products` or `categories`: confirmed absent from all
-- of migrations 0001-0007 (auth is disabled app-wide, so the anon key needs
-- raw read access; see AGENTS.md "Auth Status: DISABLED").
