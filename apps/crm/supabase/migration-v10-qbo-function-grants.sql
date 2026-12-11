-- v10: the QuickBooks Edge Function (qbo) runs as service_role, which had no table rights in this project.
-- Grant only what that function reads and writes. anon/authenticated are unchanged (RLS still applies to them).
grant usage on schema public to service_role;
grant select on public.staff to service_role;
grant select, insert, update, delete on public.qbo_connection to service_role;
grant select, update on public.customers to service_role;
grant insert on public.customers to service_role;
grant select, update on public.invoices to service_role;
grant select, insert, update on public.invoice_payments to service_role;
grant insert on public.activities to service_role;
grant update on public.jobs to service_role;
grant usage, select on all sequences in schema public to service_role;
