-- v12: phone / desktop push notifications.
-- Each device that turns on alerts saves a Web Push subscription. When a row lands in public.notifications,
-- a trigger calls the "push" Edge Function (pg_net), which sends it to the owner's and office's devices.
create extension if not exists pg_net;

-- Server-only settings: VAPID keys (created by the push function on first use) and the secret the trigger sends.
create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  vapid_public text not null default '',
  vapid_private text not null default '',
  hook_secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  updated_at timestamptz not null default now()
);
insert into public.push_config (id) values (1) on conflict do nothing;
alter table public.push_config enable row level security;  -- no policies: only service_role and security-definer code
revoke all on public.push_config from anon, authenticated;
grant select, insert, update on public.push_config to service_role;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null default auth.uid() references public.staff(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text not null default '',
  created_at timestamptz not null default now(),
  last_ok_at timestamptz
);
alter table public.push_subscriptions enable row level security;
drop policy if exists push_subs_own on public.push_subscriptions;
create policy push_subs_own on public.push_subscriptions for all to authenticated using (staff_id = auth.uid()) with check (staff_id = auth.uid());
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;

create or replace function public.push_on_notification() returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare s text;
begin
  select hook_secret into s from public.push_config where id = 1;
  if s is null or s = '' then return new; end if;
  perform net.http_post(
    url := 'https://psancmlklgssvbhbtkeu.supabase.co/functions/v1/push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', s),
    body := jsonb_build_object('notification_id', new.id),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  return new;  -- a push problem must never block the customer page or the CRM
end $$;
revoke all on function public.push_on_notification() from public, anon, authenticated;
drop trigger if exists notifications_push on public.notifications;
create trigger notifications_push after insert on public.notifications for each row execute function public.push_on_notification();
