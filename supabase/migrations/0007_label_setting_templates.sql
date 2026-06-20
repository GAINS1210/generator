-- Saved label setting presets for quickly switching generator layouts.
-- Each template stores a full LabelSettings snapshot as JSONB so future
-- settings fields can be added without migrating the template table again.

create table if not exists public.label_setting_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  settings jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists label_setting_templates_created_at_idx
  on public.label_setting_templates (created_at desc);

alter table public.label_setting_templates enable row level security;

drop policy if exists "full access" on public.label_setting_templates;
create policy "full access" on public.label_setting_templates
  for all to anon, authenticated using (true) with check (true);
