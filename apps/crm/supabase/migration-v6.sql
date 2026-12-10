-- CRM v6: QuickBooks connection. Run once in Supabase SQL Editor (safe to run again).
create table if not exists public.qbo_connection (
  id int primary key default 1 check (id = 1),
  realm_id text not null,
  company_name text not null default '',
  access_token text not null,
  refresh_token text not null,
  access_expires_at timestamptz not null,
  refresh_expires_at timestamptz,
  connected_by uuid,
  connected_at timestamptz not null default now(),
  last_sync_at timestamptz
);
alter table public.qbo_connection enable row level security;
revoke all on public.qbo_connection from anon, authenticated;
alter table public.customers add column if not exists qbo_id text not null default '';
alter table public.invoices add column if not exists qbo_id text not null default '';
alter table public.invoices add column if not exists qbo_doc_number text not null default '';
alter table public.invoices add column if not exists qbo_synced_at timestamptz;
