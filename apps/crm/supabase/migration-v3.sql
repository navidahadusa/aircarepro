-- CHICAGO AIRCARE PRO CRM: migration v3 (equipment, estimates, signatures, company settings).
-- Run once in Supabase: SQL Editor → New query → paste everything (nothing highlighted) → Run. Safe to run again.

-- ---------- Equipment (model / serial per unit) ----------
create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  kind text not null default 'furnace',      -- furnace, AC, boiler, heat pump, mini-split, water heater, humidifier, thermostat, other
  brand text not null default '',
  model text not null default '',
  serial text not null default '',
  install_year text not null default '',
  location text not null default '',         -- basement, attic, roof, closet, unit 2...
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists equipment_customer_idx on public.equipment(customer_id);
alter table public.jobs add column if not exists equipment_id uuid references public.equipment(id) on delete set null;

-- ---------- Estimates ----------
create table if not exists public.estimates (
  id uuid primary key default gen_random_uuid(),
  number serial,
  customer_id uuid not null references public.customers(id) on delete restrict,
  job_id uuid references public.jobs(id) on delete set null,       -- the job it became (or came from)
  title text not null default '',
  status text not null default 'draft' check (status in ('draft', 'sent', 'approved', 'declined')),
  message text not null default '',          -- note to the customer
  valid_until date,
  created_by uuid references public.staff(id) on delete set null,
  sent_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.estimate_items (
  id uuid primary key default gen_random_uuid(),
  estimate_id uuid not null references public.estimates(id) on delete cascade,
  price_item_id uuid references public.price_items(id) on delete set null,
  kind text not null default 'service',
  name text not null,
  description text not null default '',
  qty numeric(10,2) not null default 1,
  unit_price numeric(10,2) not null default 0,
  taxable boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists estimate_items_idx on public.estimate_items(estimate_id);

-- ---------- Signatures (estimate approval, work authorization, job completion) ----------
create table if not exists public.signatures (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null check (doc_type in ('estimate', 'work_authorization', 'completion')),
  doc_id uuid not null,                       -- estimate id or job id
  signer_name text not null,
  signature_png text not null,                -- data:image/png;base64,...
  terms_text text not null default '',        -- exact terms shown when signing (snapshot)
  amount numeric(10,2),                       -- total shown when signing
  items_snapshot jsonb,                       -- line items shown when signing
  collected_by uuid references public.staff(id) on delete set null,
  lat double precision, lng double precision,
  user_agent text not null default '',
  signed_at timestamptz not null default now()
);
create index if not exists signatures_doc_idx on public.signatures(doc_type, doc_id);

-- ---------- Company settings (one row): terms, message templates ----------
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  company_name text not null default 'CHICAGO AIRCARE PRO',
  company_phone text not null default '(773) 644-8227',
  company_email text not null default 'info@aircareprohvac.com',
  license text not null default 'City of Chicago License #3065598',
  terms_estimate text not null default '',
  terms_authorization text not null default '',
  terms_completion text not null default '',
  msg_scheduled text not null default 'Hi {customer}, this is {company}. Your appointment is set for {date} between {window}. Your technician will be {tech}. Reply to this text with any questions.',
  msg_on_the_way text not null default 'Hi {customer}, {tech} from {company} is on the way to your home now.',
  msg_estimate text not null default 'Hi {customer}, here is your estimate #{number} from {company}: {items}. Total {total}. Reply to approve, or call us with any questions.',
  msg_invoice text not null default 'Hi {customer}, thank you for choosing {company}. Your invoice total is {total}. Secure payment link: {link}',
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

do $$ declare t text; begin
  foreach t in array array['estimates','settings'] loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- ---------- Row-level security ----------
alter table public.equipment enable row level security;
alter table public.estimates enable row level security;
alter table public.estimate_items enable row level security;
alter table public.signatures enable row level security;
alter table public.settings enable row level security;

-- equipment: managers all; techs read/add/edit equipment of customers on their jobs
drop policy if exists equipment_mgr on public.equipment;
create policy equipment_mgr on public.equipment for all using (public.is_manager()) with check (public.is_manager());
drop policy if exists equipment_tech on public.equipment;
create policy equipment_tech on public.equipment for all
  using (exists (select 1 from public.jobs j where j.customer_id = equipment.customer_id and j.tech_id = auth.uid() and public.is_staff()))
  with check (exists (select 1 from public.jobs j where j.customer_id = equipment.customer_id and j.tech_id = auth.uid() and public.is_staff()));

-- estimates: managers all; techs read/create/update estimates for customers on their jobs
create or replace function public.tech_has_customer(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.jobs j where j.customer_id = c and j.tech_id = auth.uid()) and public.is_staff();
$$;
drop policy if exists estimates_mgr on public.estimates;
create policy estimates_mgr on public.estimates for all using (public.is_manager()) with check (public.is_manager());
drop policy if exists estimates_tech on public.estimates;
create policy estimates_tech on public.estimates for all using (public.tech_has_customer(customer_id)) with check (public.tech_has_customer(customer_id));

create or replace function public.can_see_estimate(e uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_manager() or exists (select 1 from public.estimates x where x.id = e and public.tech_has_customer(x.customer_id));
$$;
drop policy if exists estimate_items_all on public.estimate_items;
create policy estimate_items_all on public.estimate_items for all using (public.can_see_estimate(estimate_id)) with check (public.can_see_estimate(estimate_id));

-- signatures: anyone who can see the document can add/read; nobody can edit or delete (legal record)
drop policy if exists signatures_read on public.signatures;
create policy signatures_read on public.signatures for select using (
  (doc_type = 'estimate' and public.can_see_estimate(doc_id)) or (doc_type <> 'estimate' and public.can_see_job(doc_id)));
drop policy if exists signatures_insert on public.signatures;
create policy signatures_insert on public.signatures for insert with check (
  (doc_type = 'estimate' and public.can_see_estimate(doc_id)) or (doc_type <> 'estimate' and public.can_see_job(doc_id)));

-- settings: everyone reads, admin edits
drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select using (public.is_staff());
drop policy if exists settings_admin on public.settings;
create policy settings_admin on public.settings for update using (public.is_admin()) with check (public.is_admin());

-- ---------- Privileges for signed-in users (RLS above still applies) ----------
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
revoke update, delete on public.signatures from authenticated;  -- signatures are permanent

-- ---------- Good / Better / Best proposals ----------
alter table public.estimates add column if not exists options jsonb;          -- {"good":{"title":"","description":""},"better":{...},"best":{...}}
alter table public.estimates add column if not exists selected_option text;   -- good | better | best (after the customer chooses)
alter table public.estimate_items add column if not exists option text;       -- null = single-price estimate; good | better | best for proposals

-- ---------- Price book descriptions (customer-facing; only fills empty descriptions) ----------
update public.price_items p set description = d.description from (values
  ('Diagnostic: heating system','Full check of the furnace or heating system to find the cause of the problem: thermostat, power, gas supply, ignition, safety controls, airflow and venting. We explain what we find and give you options with prices before any repair.'),
  ('Diagnostic: cooling system','Full check of the air conditioner to find the cause of the problem: thermostat, power, capacitor and contactor, refrigerant pressures, airflow and drain. We explain what we find and give you options with prices before any repair.'),
  ('Diagnostic: boiler','Full check of the steam or hot-water boiler: burner and ignition, water level and pressure, low-water cutoff, controls, circulators or vents, and venting. We explain what we find and give you options with prices before any repair.'),
  ('Furnace tune-up','Seasonal furnace maintenance: clean and test the flame sensor and burners, check the igniter, inducer and blower, test safety controls, check gas pressure and venting, inspect the heat exchanger, test for carbon monoxide and check the filter.'),
  ('AC tune-up','Seasonal air conditioner maintenance: clean the outdoor coil, check refrigerant pressures, test the capacitor and contactor, check the fan motor, clear the condensate drain, check airflow and temperature split, and check the filter.'),
  ('Boiler tune-up (hot water)','Hot-water boiler maintenance: check burner and ignition, test the relief valve and low-water cutoff, check system pressure and the expansion tank, check circulators and zone valves, bleed air where needed, and check venting.'),
  ('Boiler tune-up (steam)','Steam boiler maintenance: clean the gauge glass and pigtail, flush and test the low-water cutoff, check the pressure control and water level, check burner and ignition, inspect main vents, and check venting.'),
  ('Mini-split cleaning (per head)','Cleaning of one ductless indoor unit: filters, coil and blower wheel, drain line check, and a performance check of the system.'),
  ('Furnace repair labor','Technician labor for furnace repairs, billed by the hour.'),
  ('Boiler repair labor','Technician labor for boiler and radiator repairs, billed by the hour.'),
  ('Flame sensor cleaning','Remove, clean and test the flame sensor. A dirty sensor is a common reason a furnace lights and then shuts off.'),
  ('Blower wheel cleaning','Remove and clean the furnace blower wheel. A dirty wheel cuts airflow, makes the furnace work harder and can cause overheating.'),
  ('Steam boiler gauge glass / pigtail cleaning','Clean the sight glass and the pressure control pigtail so the boiler reads its water level and pressure correctly.'),
  ('AC repair labor','Technician labor for air conditioner repairs, billed by the hour.'),
  ('Refrigerant leak search','Search for a refrigerant leak using electronic detection and/or bubble testing, so the leak can be repaired before adding refrigerant.'),
  ('Condenser coil cleaning','Clean the outdoor condenser coil so the air conditioner can release heat properly and run efficiently.'),
  ('Humidifier installation','Install a whole-home humidifier on the furnace, including the water supply, drain, wiring and humidity control.'),
  ('UV light installation','Install an ultraviolet light in the air handler or ductwork to help control mold and bacteria on the coil and in the air.'),
  ('After-hours labor','Technician labor for night, weekend or holiday service, billed by the hour.'),
  ('Flame sensor','New flame sensor. It confirms the burner flame is lit; when it fails, the furnace shuts the gas off a few seconds after lighting.'),
  ('Hot surface igniter','New hot surface igniter. It heats up to light the gas burners; when it cracks or wears out, the furnace won''t light.'),
  ('Pressure switch','New pressure switch. It confirms the venting is working before the furnace lights; a failed switch keeps the furnace from starting.'),
  ('Limit switch','New high-limit safety switch. It shuts the burners off if the furnace overheats.'),
  ('Inducer motor','New draft inducer motor. It pulls combustion gases out through the vent before and while the furnace burns; when it fails, the furnace won''t run.'),
  ('Blower motor','New blower motor. It moves warm or cool air through the ducts to the rooms.'),
  ('Control board','New furnace control board. It runs the furnace''s sequence: inducer, ignition, gas valve and blower.'),
  ('Gas valve','New gas valve. It controls the gas flow to the burners.'),
  ('Thermocouple / thermopile','New thermocouple or thermopile. It keeps the pilot-light gas valve open on older furnaces, boilers and water heaters.'),
  ('Boiler circulator pump','New circulator pump. It moves hot water from the boiler through the pipes and radiators.'),
  ('Zone valve','New zone valve. It opens and closes hot water to one heating zone when that zone''s thermostat calls for heat.'),
  ('Expansion tank','New expansion tank. It absorbs the expansion of water as it heats so boiler pressure stays steady.'),
  ('Low-water cutoff','New low-water cutoff. It shuts the boiler off if the water level drops too low, protecting the boiler from damage.'),
  ('Steam main vent','New main vent for a steam system. It lets air out of the steam mains so steam can reach the radiators evenly.'),
  ('Radiator air vent','New radiator air vent. It lets air out of the radiator so it can fill with steam or water and heat fully.'),
  ('Run capacitor','New run capacitor. It helps the AC compressor and fan motor start and run; a failed capacitor is a common reason an AC stops cooling.'),
  ('Contactor','New contactor. It is the switch that turns the outdoor AC unit on and off when the thermostat calls for cooling.'),
  ('Condenser fan motor','New outdoor fan motor. It pulls air across the outdoor coil so the AC can release heat.'),
  ('TXV valve','New thermostatic expansion valve. It meters refrigerant into the indoor coil for proper cooling.'),
  ('Condensate pump','New condensate pump. It pumps water from the furnace or AC to a drain when gravity drainage isn''t possible.'),
  ('Float switch','New float safety switch. It shuts the system off if the condensate drain backs up, to help prevent water damage.'),
  ('Thermostat (non-programmable)','New basic thermostat, installed and set up.'),
  ('Smart / wireless thermostat','New smart or wireless thermostat, installed, connected and set up.'),
  ('Zone damper actuator','New damper motor for a zoned duct system. It opens and closes the damper so each zone gets air when it needs it.'),
  ('Humidifier pad','New humidifier water panel. Replace once a season for clean, effective humidification.'),
  ('UV lamp','New UV lamp for an existing UV air treatment system. Lamps lose strength over time and should be replaced on schedule.'),
  ('Furnace filter 1"','New 1-inch furnace filter.'),
  ('Furnace filter 4"/5" media','New 4- or 5-inch media filter for a filter cabinet.'),
  ('Refrigerant R-410A','R-410A refrigerant, charged by the pound to the manufacturer''s specification.'),
  ('Refrigerant R-454B','R-454B refrigerant (used in newer systems), charged by the pound to the manufacturer''s specification.'),
  ('Refrigerant R-22','R-22 refrigerant for older systems, charged by the pound. R-22 is no longer produced, so supply is limited.'),
  ('Condensate line / fittings','Condensate drain line, fittings and materials.'),
  ('PVC vent pipe','PVC venting pipe and fittings for high-efficiency equipment, by the foot.'),
  ('Thermostat wire','Thermostat control wire, by the foot.')
) as d(name, description)
where p.name = d.name and p.description = '';

-- ---------- Installation items for proposals (names + descriptions; prices empty until the owner sets them) ----------
insert into public.price_items (kind, category, name, unit, description)
select v.kind, v.category, v.name, v.unit, v.description from (values
  ('equipment','Installation','Gas furnace 80% AFUE: installed','each','80% efficiency gas furnace vented through the existing chimney, installed with new connections, startup and safety checks.'),
  ('equipment','Installation','Gas furnace 96% AFUE single-stage: installed','each','High-efficiency gas furnace with PVC venting and condensate drain, installed with startup, combustion and safety checks.'),
  ('equipment','Installation','Gas furnace 96%+ AFUE two-stage / variable-speed: installed','each','High-efficiency furnace with two-stage or modulating heat and a variable-speed blower for quieter, more even comfort. Installed with PVC venting, condensate drain, startup and combustion checks.'),
  ('equipment','Installation','Central AC system: installed','each','Outdoor condenser and matching indoor coil, installed with new refrigerant line connections, pressure test, evacuation, charge to specification and startup.'),
  ('equipment','Installation','Heat pump system: installed','each','Heat pump outdoor unit and matching indoor equipment for heating and cooling, installed with pressure test, evacuation, charge and startup.'),
  ('equipment','Installation','Ductless mini-split (per zone): installed','each','Ductless indoor head and outdoor unit with line set, condensate drain and electrical connection, pressure tested and started up.'),
  ('equipment','Installation','Hot-water boiler: installed','each','New hot-water boiler with controls, connections to the existing piping, venting, startup and safety checks.'),
  ('equipment','Installation','Steam boiler: installed','each','New steam boiler with near-boiler piping to manufacturer specification, low-water cutoff, controls, venting, skim and startup.'),
  ('service','Installation','Removal and disposal of old equipment','each','Disconnect, remove and haul away the old equipment, with refrigerant recovered where required.'),
  ('service','Installation','Chimney liner for water heater','each','Liner sized for the water heater when the furnace no longer shares the chimney, so the water heater vents safely.'),
  ('service','Installation','Permit','each','City or village permit and inspection, where required.'),
  ('service','Installation','Thermostat setup and system walkthrough','each','Thermostat setup and a walkthrough of the new system: filter location, settings and maintenance.')
) as v(kind, category, name, unit, description)
where not exists (select 1 from public.price_items p where p.name = v.name);
