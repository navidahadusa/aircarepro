-- v14: saved proposal / estimate templates (owner request 2026-12-13, like Housecall Pro proposal templates)
-- and the "install scope" items from the owner's Housecall Pro price book ($0 lines = included in the install price).

create table if not exists public.estimate_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  options jsonb,                         -- null = single-price estimate; {"good":{"title","description"},...}
  items jsonb not null default '[]',     -- [{option, name, description, kind, qty, unit_price, taxable, price_item_id}]
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.estimate_templates enable row level security;
drop policy if exists tpl_read on public.estimate_templates;
create policy tpl_read on public.estimate_templates for select using (public.is_staff());
drop policy if exists tpl_mgr on public.estimate_templates;
create policy tpl_mgr on public.estimate_templates for all using (public.is_manager()) with check (public.is_manager());
grant select, insert, update, delete on public.estimate_templates to authenticated;

-- Install scope items ($0, included). Skipped when an item with the same name exists.
insert into public.price_items (kind, category, name, description, unit, price, taxable, active)
select 'service', c, n, 'Included in the installation price.', 'each', 0, false, true
from (values
  ('Install scope - Furnace / AH', 'Custom sheet metal plenum transition'),
  ('Install scope - Furnace / AH', 'Elevate furnace on blocks'),
  ('Install scope - Furnace / AH', 'New hard pipe gas connection'),
  ('Install scope - Furnace / AH', 'New flue venting for existing water heater'),
  ('Install scope - Furnace / AH', 'New 80% flue venting to chimney'),
  ('Install scope - A/C', 'New waterproof heavy-duty outdoor disconnect box'),
  ('Install scope - A/C', 'New AC waterproof electrical whip'),
  ('Install scope - A/C', 'New AC outdoor unit electric breaker'),
  ('Install scope - A/C', 'Flush and condition refrigerant line set'),
  ('Install scope - A/C', 'Build new custom sheet metal for the coil')
) v(c, n)
where not exists (select 1 from public.price_items p where lower(p.name) = lower(v.n));

-- Starter templates: scope checklists in every option; the equipment and prices are added per job.
insert into public.estimate_templates (name, description, options, items)
select t.name, t.descr, t.opts::jsonb, coalesce((
  select jsonb_agg(jsonb_build_object('option', o.opt, 'name', p.name, 'description', p.description, 'kind', p.kind,
         'qty', 1, 'unit_price', coalesce(p.price, 0), 'taxable', p.taxable, 'price_item_id', p.id) order by o.opt, p.category desc, p.name)
  from public.price_items p cross join unnest(t.optkeys) as o(opt)
  where p.category = any (t.cats)), '[]'::jsonb)
from (values
  ('Furnace installation (3 options)', 'Good / Better / Best with the furnace install scope. Add the furnace for each option.',
   '{"good":{"title":"Good","description":""},"better":{"title":"Better","description":""},"best":{"title":"Best","description":""}}',
   array['good','better','best'], array['Install scope - Furnace / AH']),
  ('AC installation (3 options)', 'Good / Better / Best with the AC install scope. Add the AC and coil for each option.',
   '{"good":{"title":"Good","description":""},"better":{"title":"Better","description":""},"best":{"title":"Best","description":""}}',
   array['good','better','best'], array['Install scope - A/C']),
  ('Furnace + AC installation (3 options)', 'Good / Better / Best with both install scopes. Add the equipment for each option.',
   '{"good":{"title":"Good","description":""},"better":{"title":"Better","description":""},"best":{"title":"Best","description":""}}',
   array['good','better','best'], array['Install scope - Furnace / AH', 'Install scope - A/C']),
  ('Repair or replace', 'Option 1 repairs the current system, option 2 replaces it. Add the repair and the new equipment.',
   '{"good":{"title":"Repair","description":"Repair the current system."},"better":{"title":"Replace","description":"Replace with new equipment."},"best":{"title":"Best","description":""}}',
   array[]::text[], array[]::text[])
) t(name, descr, opts, optkeys, cats)
where not exists (select 1 from public.estimate_templates e where e.name = t.name);

-- 2026-12-13 (owner): "Furnace installation (3 options)" was then set in the database to
-- Basic (single-stage) / Two-stage / Two-stage + APCO UV light, each with labor, removal, permit,
-- thermostat setup and the 5 furnace install-scope items; Best adds "Fresh-Aire APCO UV light, installed"
-- (from the owner's "Install UV Air Purification System" price item). Edit it in the CRM, not here.
