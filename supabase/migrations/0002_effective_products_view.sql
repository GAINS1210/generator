-- effective_products: the single source of truth for what the UI and the
-- printed labels display. Override values always win over source values.
--
-- It joins the imported source data (`products`) with the local edits
-- (`product_overrides`) and resolves the effective category name.
--
-- Depends on 0001_extended_product_model.sql.

create or replace view public.effective_products as
select
  p.id,
  p.source,
  p.source_id,
  coalesce(o.display_name, p.name)                       as name,
  coalesce(o.manufacturer, p.manufacturer)               as manufacturer,
  coalesce(o.quantity, p.quantity)                        as quantity,
  coalesce(o.unit, p.unit)                                as unit,
  coalesce(o.price_cents, p.price_cents)                  as price_cents,
  coalesce(o.currency, p.currency, 'EUR')                 as currency,
  coalesce(o.ean, p.ean)                                  as ean,
  coalesce(o.category_id, p.category_id)                  as category_id,
  coalesce(oc.name, pc.name)                              as category_name,
  o.icon                                                  as icon,
  (o.id is not null)                                      as has_override,
  coalesce(o.is_hidden, false)                            as is_hidden,
  p.active
from public.products p
left join public.product_overrides o on o.product_id = p.id
left join public.categories pc on pc.id = p.category_id
left join public.categories oc on oc.id = o.category_id;

comment on view public.effective_products is
  'Override-wins merge of products + product_overrides. Read-only; the UI '
  'and labels should query this instead of raw source data.';
