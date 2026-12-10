-- CRM v7: technicians can add their own customers and jobs, and see only those plus jobs assigned to them.
-- The owner's (and office's) customers stay hidden from technicians unless a job for that customer is assigned to them.
alter table public.customers add column if not exists created_by uuid references public.staff(id) on delete set null default auth.uid();
create or replace function public.tech_has_customer(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_staff() and (
    exists (select 1 from public.jobs j where j.customer_id = c and j.tech_id = auth.uid())
    or exists (select 1 from public.customers x where x.id = c and x.created_by = auth.uid()));
$$;
drop policy if exists customers_tech on public.customers;
create policy customers_tech on public.customers for select using (public.tech_has_customer(id));
drop policy if exists customers_tech_insert on public.customers;
create policy customers_tech_insert on public.customers for insert with check (public.is_staff() and created_by = auth.uid());
drop policy if exists customers_tech_update on public.customers;
create policy customers_tech_update on public.customers for update using (public.is_staff() and created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists jobs_tech_insert on public.jobs;
create policy jobs_tech_insert on public.jobs for insert with check (public.is_staff() and tech_id = auth.uid() and public.tech_has_customer(customer_id));
drop policy if exists equipment_tech on public.equipment;
create policy equipment_tech on public.equipment for all using (public.tech_has_customer(customer_id)) with check (public.tech_has_customer(customer_id));
drop policy if exists activities_tech_customer on public.activities;
create policy activities_tech_customer on public.activities for select using (customer_id is not null and public.tech_has_customer(customer_id));
