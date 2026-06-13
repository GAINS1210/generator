-- Richer diagnostics for each sync run so the Sync tool can show exactly
-- what happened: how many articles helloCash reported as available, how many
-- we actually fetched across all pages, how many requests/pages that took,
-- how many products we flagged as missing, and how long the run took.
--
-- ADDITIVE and NON-DESTRUCTIVE: only new nullable columns are added.

alter table public.sync_runs
  add column if not exists fetched_count integer not null default 0;
-- Total articles actually pulled from helloCash across all pages.

alter table public.sync_runs
  add column if not exists total_available integer;
-- The `count` helloCash reports for the catalogue (its own total). NULL if unknown.

alter table public.sync_runs
  add column if not exists pages_fetched integer not null default 0;
-- How many API pages were requested for this run.

alter table public.sync_runs
  add column if not exists missing_count integer not null default 0;
-- Products marked active = false this run (present before, absent now).

alter table public.sync_runs
  add column if not exists duration_ms integer;
-- Wall-clock duration of the run in milliseconds.
