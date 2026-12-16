-- v17: alerts for technicians about their own jobs (owner 2026-12-15).
-- A notification with staff_id goes only to that person (bell + phone push); staff_id null = owner and office, as before.
-- Techs get: a job assigned to them, their job's time changed, a job taken off their schedule, their job canceled.
-- Nothing is sent when the tech makes the change themself, or for jobs already completed or canceled.

alter table public.notifications add column if not exists staff_id uuid references public.staff(id) on delete cascade;
alter table public.notifications add column if not exists job_id uuid references public.jobs(id) on delete cascade;
create index if not exists notifications_staff_idx on public.notifications(staff_id, created_at desc);

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'estimate_viewed', 'invoice_viewed', 'portal_viewed', 'estimate_approved', 'payment', 'booking', 'invoice_signed',
  'job_assigned', 'job_changed', 'job_removed', 'job_canceled'));

drop policy if exists notifications_mgr_select on public.notifications;
create policy notifications_mgr_select on public.notifications for select to authenticated
  using ((staff_id is null and public.is_manager()) or staff_id = auth.uid());
drop policy if exists notifications_mgr_update on public.notifications;
create policy notifications_mgr_update on public.notifications for update to authenticated
  using ((staff_id is null and public.is_manager()) or staff_id = auth.uid())
  with check ((staff_id is null and public.is_manager()) or staff_id = auth.uid());

create or replace function public.job_when(t timestamptz) returns text language sql stable as $$
  select case when t is null then 'no time set yet' else to_char(t at time zone 'America/Chicago', 'Dy Mon FMDD, FMHH12:MI AM') end;
$$;

create or replace function public.notify_tech_jobs() returns trigger language plpgsql security definer set search_path = public as $$
declare
  c public.customers;
  who text;
  what text;
  actor uuid := auth.uid();
begin
  select * into c from public.customers where id = new.customer_id;
  who := public.cust_name(c);
  what := coalesce(nullif(new.title, ''), 'Job') || case when new.number is not null then ' #' || new.number else '' end;

  -- assigned to a tech (new job, or moved to a different tech)
  if new.tech_id is not null and new.status not in ('completed', 'canceled')
     and (tg_op = 'INSERT' or new.tech_id is distinct from old.tech_id) and new.tech_id is distinct from actor then
    insert into public.notifications (kind, title, body, customer_id, job_id, staff_id)
    values ('job_assigned', 'New job: ' || what,
            who || ' · ' || public.job_when(new.scheduled_start) || case when coalesce(new.address, '') <> '' then ' · ' || new.address else '' end,
            new.customer_id, new.id, new.tech_id);
  end if;

  if tg_op = 'UPDATE' then
    -- taken off the old tech's schedule
    if old.tech_id is not null and new.tech_id is distinct from old.tech_id and old.status not in ('completed', 'canceled') and old.tech_id is distinct from actor then
      insert into public.notifications (kind, title, body, customer_id, job_id, staff_id)
      values ('job_removed', 'Job taken off your schedule: ' || what, who || ' · ' || public.job_when(old.scheduled_start), new.customer_id, new.id, old.tech_id);
    end if;
    -- same tech: canceled, or the time changed
    if new.tech_id is not null and new.tech_id = old.tech_id and new.tech_id is distinct from actor then
      if new.status = 'canceled' and old.status <> 'canceled' then
        insert into public.notifications (kind, title, body, customer_id, job_id, staff_id)
        values ('job_canceled', 'Job canceled: ' || what, who || ' · was ' || public.job_when(old.scheduled_start), new.customer_id, new.id, new.tech_id);
      elsif new.status not in ('completed', 'canceled') and new.scheduled_start is distinct from old.scheduled_start then
        insert into public.notifications (kind, title, body, customer_id, job_id, staff_id)
        values ('job_changed', 'Job time changed: ' || what,
                who || ' · now ' || public.job_when(new.scheduled_start) || case when old.scheduled_start is not null then ' (was ' || public.job_when(old.scheduled_start) || ')' else '' end,
                new.customer_id, new.id, new.tech_id);
      end if;
    end if;
  end if;
  return new;
exception when others then
  return new;  -- an alert problem must never block saving a job
end $$;
revoke all on function public.notify_tech_jobs() from public, anon, authenticated;
drop trigger if exists jobs_notify_tech on public.jobs;
create trigger jobs_notify_tech after insert or update of tech_id, scheduled_start, status on public.jobs
  for each row execute function public.notify_tech_jobs();
