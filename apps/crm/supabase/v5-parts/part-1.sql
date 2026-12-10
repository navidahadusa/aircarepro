-- CRM v5 part 1 of 7
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number serial,
  customer_id uuid not null references public.customers(id) on delete restrict,
  job_id uuid references public.jobs(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'void')),
  items jsonb not null default '[]'::jsonb,
  tax_rate numeric(6,3) not null default 0,
  notes text not null default '',
  due_date date,
  payment_link text not null default '',
  paid_at timestamptz,
  paid_method text not null default '',
  sent_at timestamptz,
  public_token uuid not null default gen_random_uuid(),
  created_by uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists invoices_public_token_idx on public.invoices(public_token);
create index if not exists invoices_customer_idx on public.invoices(customer_id);
create index if not exists invoices_job_idx on public.invoices(job_id);
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete cascade,
  estimate_id uuid references public.estimates(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete cascade,
  plan_id uuid,
  kind text not null default 'note' check (kind in ('note', 'call', 'text', 'email', 'followup', 'system')),
  rule text not null default '',
  body text not null default '',
  created_by uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists activities_customer_idx on public.activities(customer_id, created_at desc);
create index if not exists activities_rule_idx on public.activities(rule);
