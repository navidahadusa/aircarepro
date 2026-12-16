-- v18: optional consumer financing on customer invoices (owner 2026-12-16: Wisetack merchant account, invoices of $2,000 or more).
-- The owner pastes Wisetack's Prequal Link (merchant portal → Account settings → Merchant information) in CRM Settings.
-- Customer invoice pages read it through public_financing() (no login). Empty link = no financing shown anywhere.
alter table public.settings add column if not exists financing_url text not null default '';
alter table public.settings add column if not exists financing_min numeric not null default 2000;

create or replace function public.public_financing() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('url', coalesce(financing_url, ''), 'min', coalesce(financing_min, 2000)) from public.settings where id = 1;
$$;
revoke all on function public.public_financing() from public;
grant execute on function public.public_financing() to anon, authenticated;
