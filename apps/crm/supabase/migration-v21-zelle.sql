-- v21: Zelle line on the customer invoice page (owner 2026-12-27).
-- The Zelle email/phone lives in Settings (not in code). Customer pages read it through public_financing() (no login).
alter table public.settings add column if not exists zelle_handle text not null default '';
create or replace function public.public_financing() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('url', coalesce(financing_url, ''), 'min', coalesce(financing_min, 2000), 'zelle', coalesce(zelle_handle, '')) from public.settings where id = 1;
$$;
revoke all on function public.public_financing() from public;
grant execute on function public.public_financing() to anon, authenticated;
