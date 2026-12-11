-- v11: notifications for the office when a customer opens an estimate, invoice or portal link,
-- approves an estimate, pays online, or books online. Bell in the CRM header reads this table.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('estimate_viewed', 'invoice_viewed', 'portal_viewed', 'estimate_approved', 'payment', 'booking')),
  title text not null default '',
  body text not null default '',
  customer_id uuid references public.customers(id) on delete cascade,
  estimate_id uuid references public.estimates(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_created_idx on public.notifications(created_at desc);
alter table public.notifications enable row level security;
drop policy if exists notifications_mgr_select on public.notifications;
create policy notifications_mgr_select on public.notifications for select to authenticated using (public.is_manager());
drop policy if exists notifications_mgr_update on public.notifications;
create policy notifications_mgr_update on public.notifications for update to authenticated using (public.is_manager()) with check (public.is_manager());
revoke all on public.notifications from anon;
grant select, update on public.notifications to authenticated;
grant select, insert, update, delete on public.notifications to service_role;

alter table public.estimates add column if not exists view_count integer not null default 0;
alter table public.estimates add column if not exists first_viewed_at timestamptz;
alter table public.estimates add column if not exists last_viewed_at timestamptz;
alter table public.invoices add column if not exists view_count integer not null default 0;
alter table public.invoices add column if not exists first_viewed_at timestamptz;
alter table public.invoices add column if not exists last_viewed_at timestamptz;

create or replace function public.cust_name(c public.customers) returns text language sql immutable as $$
  select coalesce(nullif(trim(coalesce(c.first_name, '') || ' ' || coalesce(c.last_name, '')), ''), nullif(c.company, ''), 'A customer');
$$;

-- Called by the customer pages (no login). Staff previewing a link do not count. One alert per document per 30 minutes.
create or replace function public.public_viewed(p_kind text, t uuid) returns void language plpgsql volatile security definer set search_path = public as $$
declare e public.estimates; i public.invoices; c public.customers;
begin
  if auth.uid() is not null and exists (select 1 from public.staff s where s.id = auth.uid() and s.active) then return; end if;
  if p_kind = 'estimate' then
    select * into e from public.estimates where public_token = t and status <> 'draft';
    if not found then return; end if;
    update public.estimates set view_count = view_count + 1, first_viewed_at = coalesce(first_viewed_at, now()), last_viewed_at = now() where id = e.id;
    if not exists (select 1 from public.notifications n where n.estimate_id = e.id and n.kind = 'estimate_viewed' and n.created_at > now() - interval '30 minutes') then
      select * into c from public.customers where id = e.customer_id;
      insert into public.notifications (kind, title, body, customer_id, estimate_id)
      values ('estimate_viewed', 'Estimate #' || e.number || ' viewed', 'Estimate #' || e.number || ' for ' || public.cust_name(c) || ' was viewed' || case when e.view_count > 0 then ' (' || (e.view_count + 1) || ' times).' else '.' end, e.customer_id, e.id);
    end if;
  elsif p_kind = 'invoice' then
    select * into i from public.invoices where public_token = t and status <> 'draft';
    if not found then return; end if;
    update public.invoices set view_count = view_count + 1, first_viewed_at = coalesce(first_viewed_at, now()), last_viewed_at = now() where id = i.id;
    if not exists (select 1 from public.notifications n where n.invoice_id = i.id and n.kind = 'invoice_viewed' and n.created_at > now() - interval '30 minutes') then
      select * into c from public.customers where id = i.customer_id;
      insert into public.notifications (kind, title, body, customer_id, invoice_id)
      values ('invoice_viewed', 'Invoice #' || i.number || ' viewed', 'Invoice #' || i.number || ' for ' || public.cust_name(c) || ' was viewed' || case when i.view_count > 0 then ' (' || (i.view_count + 1) || ' times).' else '.' end, i.customer_id, i.id);
    end if;
  elsif p_kind = 'portal' then
    select * into c from public.customers where portal_token = t;
    if not found then return; end if;
    if not exists (select 1 from public.notifications n where n.customer_id = c.id and n.kind = 'portal_viewed' and n.created_at > now() - interval '30 minutes') then
      insert into public.notifications (kind, title, body, customer_id) values ('portal_viewed', 'Portal opened', public.cust_name(c) || ' opened their customer portal.', c.id);
    end if;
  end if;
end $$;
revoke all on function public.public_viewed(text, uuid) from public;
grant execute on function public.public_viewed(text, uuid) to anon, authenticated;

-- Estimate approved (by the customer link or in the CRM)
create or replace function public.notify_estimate_approved() returns trigger language plpgsql security definer set search_path = public as $$
declare c public.customers;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    select * into c from public.customers where id = new.customer_id;
    insert into public.notifications (kind, title, body, customer_id, estimate_id)
    values ('estimate_approved', 'Estimate #' || new.number || ' approved', public.cust_name(c) || ' approved estimate #' || new.number || coalesce(' (' || initcap(new.selected_option) || ' option)', '') || '.', new.customer_id, new.id);
  end if;
  return new;
end $$;
drop trigger if exists estimates_notify_approved on public.estimates;
create trigger estimates_notify_approved after update of status on public.estimates for each row execute function public.notify_estimate_approved();

-- Online payment that came back from QuickBooks
create or replace function public.notify_payment() returns trigger language plpgsql security definer set search_path = public as $$
declare i public.invoices; c public.customers;
begin
  if new.method = 'quickbooks' then
    select * into i from public.invoices where id = new.invoice_id;
    select * into c from public.customers where id = i.customer_id;
    insert into public.notifications (kind, title, body, customer_id, invoice_id)
    values ('payment', 'Payment received $' || to_char(new.amount, 'FM999,999,990.00'), public.cust_name(c) || ' paid $' || to_char(new.amount, 'FM999,999,990.00') || ' online on invoice #' || i.number || '.', i.customer_id, i.id);
  end if;
  return new;
end $$;
drop trigger if exists invoice_payments_notify on public.invoice_payments;
create trigger invoice_payments_notify after insert on public.invoice_payments for each row execute function public.notify_payment();

-- Online booking request
create or replace function public.notify_booking() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.online then
    insert into public.notifications (kind, title, body, customer_id, lead_id)
    values ('booking', 'New online booking', coalesce(nullif(new.name, ''), 'Someone') || ' booked online: ' || coalesce(nullif(new.service, ''), 'service') || coalesce(' (' || nullif(new.city, '') || ')', '') || '.', new.customer_id, new.id);
  end if;
  return new;
end $$;
drop trigger if exists leads_notify_booking on public.leads;
create trigger leads_notify_booking after insert on public.leads for each row execute function public.notify_booking();

revoke all on function public.notify_estimate_approved() from public, anon, authenticated;
revoke all on function public.notify_payment() from public, anon, authenticated;
revoke all on function public.notify_booking() from public, anon, authenticated;
