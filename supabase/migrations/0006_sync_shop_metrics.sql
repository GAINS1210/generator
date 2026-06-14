-- Shop-readable sync metrics for the Sync dashboard.
-- These fields explain category import, category assignment, and protected
-- local edits without needing to interpret developer logs.

alter table public.sync_runs
  add column if not exists category_count integer not null default 0;

alter table public.sync_runs
  add column if not exists category_created_count integer not null default 0;

alter table public.sync_runs
  add column if not exists categorized_count integer not null default 0;

alter table public.sync_runs
  add column if not exists uncategorized_count integer not null default 0;

alter table public.sync_runs
  add column if not exists protected_override_count integer not null default 0;
