-- CRM v5 part 2 of 7
create table if not exists public.service_plans (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null default 'Comfort Club',
  visits_per_year int not null default 2,
  price numeric(10,2),
  billing text not null default 'yearly' check (billing in ('yearly', 'monthly', 'per-visit')),
  start_date date not null default current_date,
  next_due date,
  status text not null default 'active' check (status in ('active', 'paused', 'canceled')),
  covers text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists service_plans_customer_idx on public.service_plans(customer_id);
alter table public.jobs add column if not exists plan_id uuid references public.service_plans(id) on delete set null;
alter table public.jobs add column if not exists checklist jsonb not null default '[]'::jsonb;
create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  kind text not null default 'work' check (kind in ('travel', 'work')),
  start_at timestamptz not null default now(),
  end_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists time_entries_staff_idx on public.time_entries(staff_id, start_at desc);
alter table public.customers add column if not exists tags text[] not null default '{}';
alter table public.customers add column if not exists portal_token uuid not null default gen_random_uuid();
create unique index if not exists customers_portal_token_idx on public.customers(portal_token);
alter table public.leads add column if not exists tags text[] not null default '{}';
