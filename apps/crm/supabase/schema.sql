-- CHICAGO AIRCARE PRO CRM: Phase 1 schema (customers, leads, jobs, photos, staff).
-- Run once in Supabase: SQL Editor → New query → paste → Run.
-- Row-level security: only signed-in staff can read or write. Customer data never leaves this database.

create extension if not exists "pgcrypto";

-- Staff profile (one row per login user)
create table if not exists public.staff (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'office' check (role in ('owner', 'office', 'tech')),
  color text not null default '#1f6feb',
  active boolean not null default false,  -- new logins get no access until activated (see the end of this file)
  created_at timestamptz not null default now()
);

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
  zip text not null default '',
  property_type text not null default '' check (property_type in ('', 'house', 'two-flat', 'condo', 'apartment building', 'townhome', 'other')),
  equipment text not null default '',   -- e.g. "Carrier 95% furnace 2014, steam boiler"
  notes text not null default '',
  source text not null default '',      -- first lead source
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete set null,
  name text not null default '',
  phone text not null default '',
  email text not null default '',
  city text not null default '',
  service text not null default '',     -- furnace repair, boiler repair, AC repair...
  urgency text not null default 'normal' check (urgency in ('emergency', 'soon', 'normal', 'planned')),
  source text not null default 'phone' check (source in ('google-ads', 'lsa', 'gbp', 'website', 'yelp', 'meta', 'referral', 'repeat', 'nextdoor', 'phone', 'other')),
  status text not null default 'new' check (status in ('new', 'contacted', 'booked', 'won', 'lost')),
  lost_reason text not null default '',
  value_estimate numeric(10,2),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  lead_id uuid references public.leads(id) on delete set null,
  title text not null default '',       -- "No heat: furnace repair"
  job_type text not null default 'repair' check (job_type in ('repair', 'maintenance', 'install', 'estimate', 'warranty', 'other')),
  status text not null default 'scheduled' check (status in ('unscheduled', 'scheduled', 'on-the-way', 'in-progress', 'completed', 'canceled')),
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  tech_id uuid references public.staff(id) on delete set null,
  address text not null default '',
  description text not null default '',
  work_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.job_photos (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  storage_path text not null,
  kind text not null default 'before' check (kind in ('before', 'after', 'other')),
  caption text not null default '',
  ok_for_marketing boolean not null default false,  -- owner ticks this to send it to the GBP photo queue
  created_at timestamptz not null default now()
);

create index if not exists leads_status_idx on public.leads(status, created_at desc);
create index if not exists leads_source_idx on public.leads(source, created_at desc);
create index if not exists jobs_schedule_idx on public.jobs(scheduled_start);
create index if not exists jobs_customer_idx on public.jobs(customer_id);

-- updated_at trigger
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['customers','leads','jobs'] loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- New login → staff row
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.staff (id, full_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))) on conflict do nothing; return new; end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row-level security: active staff only
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where id = auth.uid() and active);
$$;

alter table public.staff enable row level security;
alter table public.customers enable row level security;
alter table public.leads enable row level security;
alter table public.jobs enable row level security;
alter table public.job_photos enable row level security;

drop policy if exists staff_read on public.staff;
create policy staff_read on public.staff for select using (public.is_staff());
drop policy if exists staff_self_update on public.staff;
create policy staff_self_update on public.staff for update using (id = auth.uid()) with check (id = auth.uid());

do $$ declare t text; begin
  foreach t in array array['customers','leads','jobs','job_photos'] loop
    execute format('drop policy if exists %I_all on public.%I', t, t);
    execute format('create policy %I_all on public.%I for all using (public.is_staff()) with check (public.is_staff())', t, t);
  end loop;
end $$;

-- Private bucket for job photos (staff only)
insert into storage.buckets (id, name, public) values ('job-photos', 'job-photos', false) on conflict (id) do nothing;
drop policy if exists job_photos_staff on storage.objects;
create policy job_photos_staff on storage.objects for all
  using (bucket_id = 'job-photos' and public.is_staff())
  with check (bucket_id = 'job-photos' and public.is_staff());

-- Existing logins (the users you created in Authentication → Users before running this file) get access now.
insert into public.staff (id, full_name, active)
select id, split_part(email, '@', 1), true from auth.users
on conflict (id) do update set active = true;

-- Later, to give a NEW user access, run (with their email):
--   update public.staff set active = true where id = (select id from auth.users where email = 'name@example.com');
