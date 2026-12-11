-- CRM v9: split and partial payments (part cash, part card, or two cards). Safe to run again.
create table if not exists public.invoice_payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  method text not null default 'card' check (method in ('cash', 'check', 'card', 'zelle', 'financing', 'quickbooks', 'other')),
  reference text not null default '',            -- check number, last 4 of the card, Zelle confirmation
  paid_at timestamptz not null default now(),
  qbo_payment_id text not null default '',
  created_by uuid references public.staff(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists invoice_payments_invoice_idx on public.invoice_payments(invoice_id);
alter table public.invoices drop constraint if exists invoices_status_check;
alter table public.invoices add constraint invoices_status_check check (status in ('draft', 'sent', 'partial', 'paid', 'void'));
alter table public.invoice_payments enable row level security;
drop policy if exists invoice_payments_mgr on public.invoice_payments;
create policy invoice_payments_mgr on public.invoice_payments for all using (public.is_manager()) with check (public.is_manager());
drop policy if exists invoice_payments_tech on public.invoice_payments;
create policy invoice_payments_tech on public.invoice_payments for select using (exists (select 1 from public.invoices i where i.id = invoice_id and i.job_id is not null and public.can_see_job(i.job_id)));
drop policy if exists invoice_payments_tech_insert on public.invoice_payments;
create policy invoice_payments_tech_insert on public.invoice_payments for insert with check (created_by = auth.uid() and exists (select 1 from public.invoices i where i.id = invoice_id and i.job_id is not null and public.can_see_job(i.job_id)));
-- technicians who collect a payment on site can move the invoice to partial/paid
drop policy if exists invoices_tech_update on public.invoices;
create policy invoices_tech_update on public.invoices for update using (job_id is not null and public.can_see_job(job_id)) with check (job_id is not null and public.can_see_job(job_id));
grant select, insert, update, delete on public.invoice_payments to authenticated;
-- older invoices marked paid before this table existed: record one payment for the full amount, so history adds up
insert into public.invoice_payments (invoice_id, amount, method, paid_at, created_by)
select i.id, round((select coalesce(sum((x->>'qty')::numeric * (x->>'unit_price')::numeric), 0) from jsonb_array_elements(i.items) x) * (1 + i.tax_rate / 100), 2),
       case when i.paid_method in ('cash', 'check', 'card', 'zelle', 'financing', 'other') then i.paid_method when lower(i.paid_method) = 'quickbooks' then 'quickbooks' else 'other' end,
       coalesce(i.paid_at, now()), i.created_by
from public.invoices i
where i.status = 'paid' and not exists (select 1 from public.invoice_payments p where p.invoice_id = i.id)
  and (select coalesce(sum((x->>'qty')::numeric * (x->>'unit_price')::numeric), 0) from jsonb_array_elements(i.items) x) > 0;
-- customer link shows what was paid and the balance
create or replace function public.public_invoice(t uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', i.number, 'status', i.status, 'items', i.items, 'tax_rate', i.tax_rate, 'notes', i.notes, 'due_date', i.due_date,
    'payment_link', i.payment_link, 'paid_at', i.paid_at, 'created_at', i.created_at,
    'payments', coalesce((select jsonb_agg(jsonb_build_object('amount', p.amount, 'method', p.method, 'paid_at', p.paid_at) order by p.paid_at) from public.invoice_payments p where p.invoice_id = i.id), '[]'::jsonb),
    'customer', jsonb_build_object('first_name', c.first_name, 'last_name', c.last_name, 'street', c.street, 'unit', c.unit, 'city', c.city, 'zip', c.zip),
    'company', jsonb_build_object('name', s.company_name, 'phone', s.company_phone, 'email', s.company_email, 'license', s.license)
  )
  from public.invoices i join public.customers c on c.id = i.customer_id cross join public.settings s
  where i.public_token = t and s.id = 1 and i.status <> 'draft';
$$;
revoke all on function public.public_invoice(uuid) from public;
grant execute on function public.public_invoice(uuid) to anon, authenticated;
