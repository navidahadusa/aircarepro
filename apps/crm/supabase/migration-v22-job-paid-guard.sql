-- v22 (2027-01-01, owner: "it must mark paid automatically"): a paid invoice always keeps its job paid.
-- 1) When an invoice becomes paid (QuickBooks online payment, CRM payment, manual), its job is marked paid.
-- 2) A job whose invoice is paid can't be set back to unpaid/invoiced by a stale save from a job page opened before the payment.
create or replace function public.invoice_paid_marks_job() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'paid' and new.job_id is not null and (old.status is distinct from 'paid') then
    update public.jobs set payment_status = 'paid', paid_at = coalesce(paid_at, new.paid_at, now())
    where id = new.job_id and payment_status is distinct from 'paid';
  end if;
  return new;
end $$;
drop trigger if exists invoice_paid_marks_job on public.invoices;
create trigger invoice_paid_marks_job after update of status on public.invoices for each row execute function public.invoice_paid_marks_job();

create or replace function public.keep_job_paid() returns trigger language plpgsql set search_path = public as $$
begin
  if old.payment_status = 'paid' and new.payment_status is distinct from 'paid'
     and exists (select 1 from public.invoices i where i.job_id = new.id and i.status = 'paid') then
    new.payment_status := 'paid';
    new.paid_at := old.paid_at;
  end if;
  return new;
end $$;
drop trigger if exists keep_job_paid on public.jobs;
create trigger keep_job_paid before update of payment_status on public.jobs for each row execute function public.keep_job_paid();

-- one-time repair: jobs whose invoice is already paid
update public.jobs j set payment_status = 'paid', paid_at = coalesce(j.paid_at, i.paid_at, now())
from public.invoices i where i.job_id = j.id and i.status = 'paid' and j.payment_status is distinct from 'paid';
