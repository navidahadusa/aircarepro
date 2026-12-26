-- v20: email lead intake removed at the owner's request (2026-12-26). Nothing from email goes into the CRM.
-- Removes what v19 (deleted) added: the mail-check schedule, its function and the server-only intake tables.
-- The Edge Function "leads-in" was replaced with an empty stub; delete it in Supabase -> Edge Functions.
select cron.unschedule('lead-mail-check') where exists (select 1 from cron.job where jobname = 'lead-mail-check');
drop function if exists public.lead_mail_check_tick();
drop table if exists public.lead_intake_seen;
drop table if exists public.lead_intake_config;
revoke select, insert, update on public.leads from service_role;
