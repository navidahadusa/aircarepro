-- CRM v5 part 4 of 7
alter table public.invoices enable row level security;
alter table public.activities enable row level security;
alter table public.service_plans enable row level security;
alter table public.time_entries enable row level security;
drop policy if exists invoices_mgr on public.invoices;
create policy invoices_mgr on public.invoices for all using (public.is_manager()) with check (public.is_manager());
drop policy if exists invoices_tech on public.invoices;
create policy invoices_tech on public.invoices for select using (job_id is not null and public.can_see_job(job_id));
drop policy if exists invoices_tech_insert on public.invoices;
create policy invoices_tech_insert on public.invoices for insert with check (job_id is not null and public.can_see_job(job_id));
drop policy if exists activities_mgr on public.activities;
create policy activities_mgr on public.activities for all using (public.is_manager()) with check (public.is_manager());
drop policy if exists activities_tech on public.activities;
create policy activities_tech on public.activities for select using (job_id is not null and public.can_see_job(job_id));
drop policy if exists activities_tech_insert on public.activities;
create policy activities_tech_insert on public.activities for insert with check (public.is_staff() and created_by = auth.uid() and (job_id is null or public.can_see_job(job_id)));
drop policy if exists plans_mgr on public.service_plans;
create policy plans_mgr on public.service_plans for all using (public.is_manager()) with check (public.is_manager());
drop policy if exists plans_tech on public.service_plans;
create policy plans_tech on public.service_plans for select using (public.tech_has_customer(customer_id));
drop policy if exists time_self on public.time_entries;
create policy time_self on public.time_entries for all using (staff_id = auth.uid() and public.is_staff()) with check (staff_id = auth.uid() and public.is_staff());
drop policy if exists time_mgr on public.time_entries;
create policy time_mgr on public.time_entries for all using (public.is_manager()) with check (public.is_manager());
do $$ declare t text; begin
  foreach t in array array['invoices','service_plans'] loop
    execute format('drop trigger if exists %I_touch on public.%I', t, t);
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
