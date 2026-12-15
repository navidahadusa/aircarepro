-- v16: online payments made through a QuickBooks Pay link show up in the CRM by themselves.
-- Every 5 minutes, if any open invoice is in QuickBooks, the database asks the qbo Edge Function to sync payments
-- (same x-push-secret hook as v13). A new payment row fires the existing "Payment received" notification + phone push.
create extension if not exists pg_cron;

create or replace function public.qbo_payment_sync_tick() returns void language plpgsql security definer set search_path = public, extensions as $$
declare s text;
begin
  if not exists (select 1 from public.qbo_connection where id = 1) then return; end if;
  if not exists (select 1 from public.invoices where status in ('draft', 'sent', 'partial') and coalesce(qbo_id, '') <> '') then return; end if;
  select hook_secret into s from public.push_config where id = 1;
  if s is null or s = '' then return; end if;
  perform net.http_post(
    url := 'https://psancmlklgssvbhbtkeu.supabase.co/functions/v1/qbo',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', s),
    body := jsonb_build_object('action', 'sync_payments'),
    timeout_milliseconds := 30000
  );
exception when others then
  return;
end $$;
revoke all on function public.qbo_payment_sync_tick() from public, anon, authenticated;

select cron.unschedule('qbo-payment-sync') where exists (select 1 from cron.job where jobname = 'qbo-payment-sync');
select cron.schedule('qbo-payment-sync', '*/5 * * * *', 'select public.qbo_payment_sync_tick()');
