-- v19: leads from Yelp and Thumbtack land in the CRM (owner 2026-12-26).
-- Yelp and Thumbtack email each new lead to info@aircareprohvac.com; a Hostinger mailbox webhook calls the
-- "leads-in" Edge Function, which reads the email through the Mail API (no Zapier),
-- creates the lead and a "New lead" notification (bell + phone push through the existing push trigger).
-- The intake key lives only in this server-only table; nobody with a CRM login can read it.

alter table public.leads drop constraint if exists leads_source_check;
alter table public.leads add constraint leads_source_check check (source in (
  'google-ads', 'lsa', 'gbp', 'website', 'yelp', 'thumbtack', 'meta', 'referral', 'repeat', 'nextdoor', 'phone', 'other'));

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'estimate_viewed', 'invoice_viewed', 'portal_viewed', 'estimate_approved', 'payment', 'booking', 'invoice_signed',
  'job_assigned', 'job_changed', 'job_removed', 'job_canceled', 'lead'));

create table if not exists public.lead_intake_config (
  id int primary key default 1 check (id = 1),
  intake_key text not null default encode(extensions.gen_random_bytes(24), 'hex'),
  webhook_secret text not null default '',   -- the Hostinger mailbox webhook's secret (set once, server-only)
  updated_at timestamptz not null default now()
);
insert into public.lead_intake_config (id) values (1) on conflict (id) do nothing;
alter table public.lead_intake_config enable row level security;
revoke all on public.lead_intake_config from anon, authenticated;

-- Emails the intake looked at but did not turn into a lead (e.g. a receptionist call that was only transferred).
create table if not exists public.lead_intake_seen (tag text primary key, created_at timestamptz not null default now());
alter table public.lead_intake_seen enable row level security;
revoke all on public.lead_intake_seen from anon, authenticated;
