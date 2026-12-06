-- CHICAGO AIRCARE PRO CRM schema (v2: roles, price book, job line items, payments via QuickBooks link, GPS).
-- Run once in Supabase: SQL Editor → New query → paste everything → Run. Safe to run again.
-- Security: row-level security on every table. Roles: admin (owner), office, tech. New logins have NO access
-- until an admin activates them on the Team page. Customer data never leaves this database.

create extension if not exists "pgcrypto";

-- ---------- Staff (one row per login) ----------
create table if not exists public.staff (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  role text not null default 'tech' check (role in ('admin', 'office', 'tech')),
  color text not null default '#1565d0',
  active boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.my_role() returns text language sql stable security definer set search_path = public as $$
  select role from public.staff where id = auth.uid() and active;
$$;
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() is not null;
$$;
create or replace function public.is_manager() returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() in ('admin', 'office');
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin';
$$;

-- ---------- Customers ----------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null default '',
  last_name text not null default '',
  company text not null default '',
  phone text not null default '',
  email text not null default '',
  street text not null default '',
  unit text not null default '',
  city text not null default 'Chicago',
  state text not null default 'IL',
  zip text not null default '',
  property_type text not null default '',
  equipment text not null default '',
  notes text not null default '',
  source text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Leads / pipeline ----------
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  name text not null default '',
  phone text not null default '',
  email text not null default '',
  city text not null default '',
  service text not null default '',
  urgency text not null default 'normal' check (urgency in ('emergency', 'soon', 'normal', 'planned')),
  source text not null default 'phone' check (source in ('google-ads', 'lsa', 'gbp', 'website', 'yelp', 'meta', 'referral', 'repeat', 'nextdoor', 'phone', 'other')),
  status text not null default 'new' check (status in ('new', 'contacted', 'estimate-sent', 'booked', 'won', 'lost')),
  lost_reason text not null default '',
  value_estimate numeric(10,2),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Price book ----------
create table if not exists public.price_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'service' check (kind in ('service', 'part', 'material', 'equipment')),
  category text not null default '',   -- Heating, Cooling, Air quality, Diagnostics, Maintenance...
  name text not null,
  sku text not null default '',
  description text not null default '',
  unit text not null default 'each',   -- each, hour, lb, ft
  price numeric(10,2),                 -- null = owner hasn't set a price yet
  cost numeric(10,2),
  taxable boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Jobs ----------
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  number serial,
  customer_id uuid not null references public.customers(id) on delete restrict,
  lead_id uuid references public.leads(id) on delete set null,
  title text not null default '',
  job_type text not null default 'repair' check (job_type in ('repair', 'maintenance', 'install', 'estimate', 'warranty', 'other')),
  status text not null default 'scheduled' check (status in ('unscheduled', 'scheduled', 'on-the-way', 'in-progress', 'completed', 'canceled')),
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  tech_id uuid references public.staff(id) on delete set null,
  address text not null default '',
  description text not null default '',
  work_notes text not null default '',
  source text not null default '',
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'invoiced', 'paid', 'void')),
  payment_link text not null default '',   -- QuickBooks payment link / invoice link (created by the office)
  paid_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.job_items (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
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

create table if not exists public.job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  storage_path text not null,
  kind text not null default 'before' check (kind in ('before', 'after', 'other')),
  caption text not null default '',
  ok_for_marketing boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- GPS (technician locations while the app is open and sharing is on) ----------
create table if not exists public.tech_locations (
  staff_id uuid primary key references public.staff(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  accuracy double precision,
  job_id uuid references public.jobs(id) on delete set null,
  recorded_at timestamptz not null default now()
);

create index if not exists leads_status_idx on public.leads(status, created_at desc);
create index if not exists leads_source_idx on public.leads(source, created_at desc);
create index if not exists jobs_schedule_idx on public.jobs(scheduled_start);
create index if not exists jobs_customer_idx on public.jobs(customer_id);
create index if not exists jobs_tech_idx on public.jobs(tech_id);
create index if not exists job_items_job_idx on public.job_items(job_id);
create index if not exists price_items_name_idx on public.price_items(name);

-- ---------- updated_at ----------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['customers','leads','jobs','price_items'] loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- ---------- New login → inactive staff row (an admin activates it) ----------
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.staff (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), coalesce(new.email, ''))
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Row-level security ----------
alter table public.staff enable row level security;
alter table public.customers enable row level security;
alter table public.leads enable row level security;
alter table public.price_items enable row level security;
alter table public.jobs enable row level security;
alter table public.job_items enable row level security;
alter table public.job_photos enable row level security;
alter table public.tech_locations enable row level security;

-- helper: can the current user see this job? (managers: all; techs: jobs assigned to them)
create or replace function public.can_see_job(j uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_manager() or exists (select 1 from public.jobs where id = j and tech_id = auth.uid() and public.is_staff());
$$;

drop policy if exists staff_read on public.staff;
create policy staff_read on public.staff for select using (public.is_staff() or id = auth.uid());
drop policy if exists staff_admin on public.staff;
create policy staff_admin on public.staff for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists staff_self on public.staff;
create policy staff_self on public.staff for update using (id = auth.uid() and public.is_staff())
  with check (id = auth.uid() and role = public.my_role() and active);  -- users can edit their name/phone/color, never their own role or access

-- customers: managers all; techs read customers of their jobs
drop policy if exists customers_mgr on public.customers;
create policy customers_mgr on public.customers for all using (public.is_manager()) with check (public.is_manager());
drop policy if exists customers_tech on public.customers;
create policy customers_tech on public.customers for select using (exists (select 1 from public.jobs j where j.customer_id = customers.id and j.tech_id = auth.uid() and public.is_staff()));

-- leads: managers only
drop policy if exists leads_mgr on public.leads;
create policy leads_mgr on public.leads for all using (public.is_manager()) with check (public.is_manager());

-- price book: everyone reads, managers edit
drop policy if exists price_read on public.price_items;
create policy price_read on public.price_items for select using (public.is_staff());
drop policy if exists price_mgr on public.price_items;
create policy price_mgr on public.price_items for all using (public.is_manager()) with check (public.is_manager());

-- jobs: managers all; techs read + update their own jobs
drop policy if exists jobs_mgr on public.jobs;
create policy jobs_mgr on public.jobs for all using (public.is_manager()) with check (public.is_manager());
drop policy if exists jobs_tech_read on public.jobs;
create policy jobs_tech_read on public.jobs for select using (tech_id = auth.uid() and public.is_staff());
drop policy if exists jobs_tech_update on public.jobs;
create policy jobs_tech_update on public.jobs for update using (tech_id = auth.uid() and public.is_staff()) with check (tech_id = auth.uid());

-- job items and photos follow the job
drop policy if exists job_items_all on public.job_items;
create policy job_items_all on public.job_items for all using (public.can_see_job(job_id)) with check (public.can_see_job(job_id));
drop policy if exists job_photos_all on public.job_photos;
create policy job_photos_all on public.job_photos for all using (public.can_see_job(job_id)) with check (public.can_see_job(job_id));

-- GPS: each tech writes only their own row; only admins read the map
drop policy if exists loc_self on public.tech_locations;
create policy loc_self on public.tech_locations for all using (staff_id = auth.uid() and public.is_staff()) with check (staff_id = auth.uid() and public.is_staff());
drop policy if exists loc_admin on public.tech_locations;
create policy loc_admin on public.tech_locations for select using (public.is_admin());

-- ---------- Table privileges for signed-in users ----------
-- New Supabase projects don't expose new tables to the API by default ("permission denied for table ...").
-- Grant to signed-in users only (never anon); row-level security above still decides what each role sees.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;

-- ---------- Private bucket for job photos ----------
insert into storage.buckets (id, name, public) values ('job-photos', 'job-photos', false) on conflict (id) do nothing;
drop policy if exists job_photos_staff on storage.objects;
create policy job_photos_staff on storage.objects for all
  using (bucket_id = 'job-photos' and public.can_see_job((storage.foldername(name))[1]::uuid))
  with check (bucket_id = 'job-photos' and public.can_see_job((storage.foldername(name))[1]::uuid));

-- ---------- Price book starter list (names only; prices stay empty until the owner sets them) ----------
insert into public.price_items (kind, category, name, unit)
select v.kind, v.category, v.name, v.unit from (values
  ('service','Diagnostics','Diagnostic: heating system','each'),
  ('service','Diagnostics','Diagnostic: cooling system','each'),
  ('service','Diagnostics','Diagnostic: boiler','each'),
  ('service','Maintenance','Furnace tune-up','each'),
  ('service','Maintenance','AC tune-up','each'),
  ('service','Maintenance','Boiler tune-up (hot water)','each'),
  ('service','Maintenance','Boiler tune-up (steam)','each'),
  ('service','Maintenance','Mini-split cleaning (per head)','each'),
  ('service','Heating','Furnace repair labor','hour'),
  ('service','Heating','Boiler repair labor','hour'),
  ('service','Heating','Flame sensor cleaning','each'),
  ('service','Heating','Blower wheel cleaning','each'),
  ('service','Heating','Steam boiler gauge glass / pigtail cleaning','each'),
  ('service','Cooling','AC repair labor','hour'),
  ('service','Cooling','Refrigerant leak search','each'),
  ('service','Cooling','Condenser coil cleaning','each'),
  ('service','Air quality','Humidifier installation','each'),
  ('service','Air quality','UV light installation','each'),
  ('service','Other','After-hours labor','hour'),
  ('part','Heating','Flame sensor','each'),
  ('part','Heating','Hot surface igniter','each'),
  ('part','Heating','Pressure switch','each'),
  ('part','Heating','Limit switch','each'),
  ('part','Heating','Inducer motor','each'),
  ('part','Heating','Blower motor','each'),
  ('part','Heating','Control board','each'),
  ('part','Heating','Gas valve','each'),
  ('part','Heating','Thermocouple / thermopile','each'),
  ('part','Heating','Boiler circulator pump','each'),
  ('part','Heating','Zone valve','each'),
  ('part','Heating','Expansion tank','each'),
  ('part','Heating','Low-water cutoff','each'),
  ('part','Heating','Steam main vent','each'),
  ('part','Heating','Radiator air vent','each'),
  ('part','Cooling','Run capacitor','each'),
  ('part','Cooling','Contactor','each'),
  ('part','Cooling','Condenser fan motor','each'),
  ('part','Cooling','TXV valve','each'),
  ('part','Cooling','Condensate pump','each'),
  ('part','Cooling','Float switch','each'),
  ('part','Controls','Thermostat (non-programmable)','each'),
  ('part','Controls','Smart / wireless thermostat','each'),
  ('part','Controls','Zone damper actuator','each'),
  ('part','Air quality','Humidifier pad','each'),
  ('part','Air quality','UV lamp','each'),
  ('material','Filters','Furnace filter 1"','each'),
  ('material','Filters','Furnace filter 4"/5" media','each'),
  ('material','Refrigerant','Refrigerant R-410A','lb'),
  ('material','Refrigerant','Refrigerant R-454B','lb'),
  ('material','Refrigerant','Refrigerant R-22','lb'),
  ('material','Supplies','Condensate line / fittings','each'),
  ('material','Supplies','PVC vent pipe','ft'),
  ('material','Supplies','Thermostat wire','ft')
) as v(kind, category, name, unit)
where not exists (select 1 from public.price_items p where p.name = v.name);

-- ---------- Make the people already invited active. The owner's email becomes admin. ----------
-- BEFORE running: in Authentication → Users, add yourself (and Scott, and the part-timer).
-- Replace OWNER_EMAIL below with your login email, then run.
insert into public.staff (id, full_name, email, role, active)
select id, split_part(email, '@', 1), email, case when email = 'OWNER_EMAIL' then 'admin' else 'tech' end, true from auth.users
on conflict (id) do update set active = true, email = excluded.email,
  role = case when excluded.email = 'OWNER_EMAIL' then 'admin' else public.staff.role end;
