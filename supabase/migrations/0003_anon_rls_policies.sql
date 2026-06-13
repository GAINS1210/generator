-- Allow anonymous users full access to all app tables.
-- Auth is currently disabled; all traffic comes via the anon key.
-- The sync still uses service_role (admin client) so writes always bypass RLS.

-- product_overrides: allow anon to read/write (for override editing)
drop policy if exists "authenticated full access" on public.product_overrides;
create policy "full access" on public.product_overrides
  for all to anon, authenticated using (true) with check (true);

-- sync_cache: allow anon to read/write
drop policy if exists "authenticated full access" on public.sync_cache;
create policy "full access" on public.sync_cache
  for all to anon, authenticated using (true) with check (true);

-- label_selection_sets / items: allow anon to read/write
drop policy if exists "authenticated full access" on public.label_selection_sets;
create policy "full access" on public.label_selection_sets
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "authenticated full access" on public.label_selection_items;
create policy "full access" on public.label_selection_items
  for all to anon, authenticated using (true) with check (true);

-- sync_runs: enable RLS and allow anon to read (sync inserts via service_role)
alter table public.sync_runs enable row level security;
drop policy if exists "anon read" on public.sync_runs;
create policy "anon read" on public.sync_runs
  for select to anon using (true);
drop policy if exists "service write" on public.sync_runs;
create policy "service write" on public.sync_runs
  for all to service_role using (true) with check (true);
