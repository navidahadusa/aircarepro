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

-- v19 follow-up (2026-12-26): no webhook needed. The database checks info@ every 2 minutes through the function,
-- and the Mail API token lives in this server-only row (stored by the function's set_mail_token action).
alter table public.lead_intake_config add column if not exists mail_token text not null default '';
alter table public.lead_intake_config add column if not exists mailbox_id text not null default '';
grant select, insert, update on public.lead_intake_config to service_role;
grant select, insert, update on public.lead_intake_seen to service_role;
grant select, insert, update on public.leads to service_role;

create or replace function public.lead_mail_check_tick() returns void language plpgsql security definer set search_path = public, extensions as $$
declare k text;
begin
  select intake_key into k from public.lead_intake_config where id = 1;
  if k is null then return; end if;
  perform net.http_post(
    url := 'https://psancmlklgssvbhbtkeu.supabase.co/functions/v1/leads-in?action=check_mail',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-intake-key', k),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
end $$;
revoke all on function public.lead_mail_check_tick() from public, anon, authenticated;
select cron.schedule('lead-mail-check', '*/2 * * * *', 'select public.lead_mail_check_tick()');
