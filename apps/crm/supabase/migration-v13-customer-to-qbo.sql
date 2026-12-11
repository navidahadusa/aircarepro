-- v13: a customer added in the CRM (by anyone: owner, office, technician, import) is created in QuickBooks right away.
-- The trigger calls the qbo Edge Function through pg_net with the server-only secret in public.push_config.
-- Customers that came FROM QuickBooks (qbo_id already set) are skipped. If QuickBooks isn't connected, the function skips.
create or replace function public.customer_to_qbo() returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare s text;
begin
  if coalesce(new.qbo_id, '') <> '' then return new; end if;
  select hook_secret into s from public.push_config where id = 1;
  if s is null or s = '' then return new; end if;
  perform net.http_post(
    url := 'https://psancmlklgssvbhbtkeu.supabase.co/functions/v1/qbo',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', s),
    body := jsonb_build_object('action', 'push_customer', 'customer_id', new.id),
    timeout_milliseconds := 20000
  );
  return new;
exception when others then
  return new;  -- never block saving a customer
end $$;
revoke all on function public.customer_to_qbo() from public, anon, authenticated;
drop trigger if exists customers_to_qbo on public.customers;
create trigger customers_to_qbo after insert on public.customers for each row execute function public.customer_to_qbo();
