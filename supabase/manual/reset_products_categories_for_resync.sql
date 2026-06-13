-- Manual one-time reset before a clean helloCash resync.
--
-- Run this in the Supabase SQL Editor only when you intentionally want to
-- delete all current products/categories and rebuild them from helloCash.
-- This is intentionally NOT a migration, because it is destructive.

begin;

delete from public.product_overrides;
delete from public.label_selection_items;
delete from public.label_selection_sets;
delete from public.sync_cache
where provider = 'hellocash';

delete from public.products;
delete from public.categories;

commit;
