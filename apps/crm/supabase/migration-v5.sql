-- CHICAGO AIRCARE PRO CRM: migration v5 (invoices, follow-ups/automations, activity timeline, service plans,
-- job checklists, time clock, tags, customer portal).
-- Run once in Supabase: SQL Editor → New query → paste everything (nothing highlighted) → Run. Safe to run again.

-- ---------- Invoices ----------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  number serial,
  customer_id uuid not null references public.customers(id) on delete restrict,
  job_id uuid references public.jobs(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'void')),
  items jsonb not null default '[]'::jsonb,           -- [{name, description, qty, unit_price}] snapshot
  tax_rate numeric(6,3) not null default 0,           -- percent, e.g. 10.25
  notes text not null default '',                     -- shown to the customer
  due_date date,
  payment_link text not null default '',              -- QuickBooks payment link
  paid_at timestamptz,
  paid_method text not null default '',               -- card, check, cash, financing, other
  sent_at timestamptz,
  public_token uuid not null default gen_random_uuid(),
  created_by uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists invoices_public_token_idx on public.invoices(public_token);
create index if not exists invoices_customer_idx on public.invoices(customer_id);
create index if not exists invoices_job_idx on public.invoices(job_id);

-- ---------- Activity timeline (notes, calls, texts, emails, follow-ups done) ----------
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete cascade,
  estimate_id uuid references public.estimates(id) on delete cascade,
  invoice_id uuid references public.invoices(id) on delete cascade,
  plan_id uuid,
  kind text not null default 'note' check (kind in ('note', 'call', 'text', 'email', 'followup', 'system')),
  rule text not null default '',                      -- follow-up rule that produced it (lead_new, reminder, estimate_followup, invoice_reminder, review, plan_due)
  body text not null default '',
  created_by uuid references public.staff(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists activities_customer_idx on public.activities(customer_id, created_at desc);
create index if not exists activities_rule_idx on public.activities(rule);

-- ---------- Service plans / memberships (Comfort Club) ----------
create table if not exists public.service_plans (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null default 'Comfort Club',
  visits_per_year int not null default 2,
  price numeric(10,2),                                -- per year or per visit, as the owner sets it
  billing text not null default 'yearly' check (billing in ('yearly', 'monthly', 'per-visit')),
  start_date date not null default current_date,
  next_due date,
  status text not null default 'active' check (status in ('active', 'paused', 'canceled')),
  covers text not null default '',                    -- furnace + AC, boiler, etc.
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists service_plans_customer_idx on public.service_plans(customer_id);
alter table public.jobs add column if not exists plan_id uuid references public.service_plans(id) on delete set null;

-- ---------- Job checklists + time clock ----------
alter table public.jobs add column if not exists checklist jsonb not null default '[]'::jsonb;   -- [{label, done, note}]
create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references public.jobs(id) on delete cascade,
  staff_id uuid not null references public.staff(id) on delete cascade,
  kind text not null default 'work' check (kind in ('travel', 'work')),
  start_at timestamptz not null default now(),
  end_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists time_entries_staff_idx on public.time_entries(staff_id, start_at desc);

-- ---------- Tags, customer portal ----------
alter table public.customers add column if not exists tags text[] not null default '{}';
alter table public.customers add column if not exists portal_token uuid not null default gen_random_uuid();
create unique index if not exists customers_portal_token_idx on public.customers(portal_token);
alter table public.leads add column if not exists tags text[] not null default '{}';

-- ---------- Settings: automation messages and timing ----------
alter table public.settings add column if not exists review_url text not null default '';
alter table public.settings add column if not exists tax_rate numeric(6,3) not null default 0;
alter table public.settings add column if not exists invoice_due_days int not null default 0;
alter table public.settings add column if not exists estimate_followup_days int not null default 2;
alter table public.settings add column if not exists invoice_reminder_days int not null default 3;
alter table public.settings add column if not exists review_delay_days int not null default 0;
alter table public.settings add column if not exists plan_notice_days int not null default 30;
alter table public.settings add column if not exists msg_lead_reply text not null default 'Hi {customer}, this is {company}. Thanks for reaching out about {service}. When is a good time for us to come out? You can also book online: {link}';
alter table public.settings add column if not exists msg_reminder text not null default 'Hi {customer}, a reminder from {company}: your appointment is tomorrow, {date}, between {window}. Reply to this text if you need to change it.';
alter table public.settings add column if not exists msg_estimate_followup text not null default 'Hi {customer}, this is {company} checking in on estimate #{number}. Any questions about the options? You can view and approve it here: {link}';
alter table public.settings add column if not exists msg_invoice_reminder text not null default 'Hi {customer}, a friendly reminder from {company}: invoice #{number} for {total} is still open. You can view and pay it here: {link}';
alter table public.settings add column if not exists msg_review text not null default 'Hi {customer}, thank you for choosing {company}. If {tech} took good care of you, a quick Google review helps our small team a lot: {link}';
alter table public.settings add column if not exists msg_plan_due text not null default 'Hi {customer}, it''s time for your {plan} visit with {company}. Reply with a day that works, or book online: {link}';
update public.settings set review_url = 'https://g.page/r/CclD2bGyjAf7EBE/review' where id = 1 and review_url = '';
update public.settings set msg_invoice = 'Hi {customer}, thank you for choosing {company}. Your invoice #{number} for {total} is ready. View and pay securely: {link}'
where id = 1 and msg_invoice like 'Hi {customer}, thank you for choosing {company}. Your invoice total is {total}.%';

-- ---------- Row-level security ----------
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

-- ---------- Public invoice link (no login): what the customer sees ----------
create or replace function public.public_invoice(t uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', i.number, 'status', i.status, 'items', i.items, 'tax_rate', i.tax_rate, 'notes', i.notes, 'due_date', i.due_date,
    'payment_link', i.payment_link, 'paid_at', i.paid_at, 'created_at', i.created_at,
    'customer', jsonb_build_object('first_name', c.first_name, 'last_name', c.last_name, 'street', c.street, 'unit', c.unit, 'city', c.city, 'zip', c.zip),
    'company', jsonb_build_object('name', s.company_name, 'phone', s.company_phone, 'email', s.company_email, 'license', s.license)
  )
  from public.invoices i join public.customers c on c.id = i.customer_id cross join public.settings s
  where i.public_token = t and s.id = 1 and i.status <> 'draft';
$$;

-- ---------- Customer portal (no login): estimates, invoices, plan, upcoming visits ----------
create or replace function public.public_portal(t uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'customer', jsonb_build_object('first_name', c.first_name, 'last_name', c.last_name, 'city', c.city),
    'company', jsonb_build_object('name', s.company_name, 'phone', s.company_phone, 'email', s.company_email, 'license', s.license),
    'estimates', coalesce((select jsonb_agg(jsonb_build_object('number', e.number, 'title', e.title, 'status', e.status, 'token', e.public_token, 'created_at', e.created_at) order by e.created_at desc)
                           from public.estimates e where e.customer_id = c.id and e.status <> 'draft'), '[]'::jsonb),
    'invoices', coalesce((select jsonb_agg(jsonb_build_object('number', i.number, 'status', i.status, 'token', i.public_token, 'created_at', i.created_at,
                            'total', (select coalesce(sum((x->>'qty')::numeric * (x->>'unit_price')::numeric), 0) from jsonb_array_elements(i.items) x) * (1 + i.tax_rate / 100)) order by i.created_at desc)
                          from public.invoices i where i.customer_id = c.id and i.status <> 'draft'), '[]'::jsonb),
    'visits', coalesce((select jsonb_agg(jsonb_build_object('title', j.title, 'start', j.scheduled_start, 'end', j.scheduled_end, 'status', j.status) order by j.scheduled_start)
                        from public.jobs j where j.customer_id = c.id and j.scheduled_start >= now() - interval '1 day' and j.status not in ('canceled', 'completed')), '[]'::jsonb),
    'plans', coalesce((select jsonb_agg(jsonb_build_object('name', p.name, 'next_due', p.next_due, 'status', p.status, 'covers', p.covers))
                       from public.service_plans p where p.customer_id = c.id and p.status = 'active'), '[]'::jsonb),
    'equipment', coalesce((select jsonb_agg(jsonb_build_object('kind', q.kind, 'brand', q.brand, 'model', q.model, 'install_year', q.install_year))
                           from public.equipment q where q.customer_id = c.id), '[]'::jsonb)
  )
  from public.customers c cross join public.settings s
  where c.portal_token = t and s.id = 1;
$$;

revoke all on function public.public_invoice(uuid) from public;
revoke all on function public.public_portal(uuid) from public;
grant execute on function public.public_invoice(uuid) to anon, authenticated;
grant execute on function public.public_portal(uuid) to anon, authenticated;

-- ---------- Online booking: accept "repeat" as a source (Book again from the customer portal) ----------
create or replace function public.public_book(p_name text, p_phone text, p_email text, p_address text, p_city text, p_service text,
  p_urgency text, p_date date, p_time text, p_notes text, p_source text) returns jsonb language plpgsql security definer set search_path = public as $$
declare digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Please enter your name'; end if;
  if length(digits) < 10 then raise exception 'Please enter a phone number we can call or text'; end if;
  -- basic flood protection
  if (select count(*) from public.leads where online and regexp_replace(phone, '\D', '', 'g') = digits and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'We already have your request. We will contact you soon.'; end if;
  if (select count(*) from public.leads where online and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'Please call or text us instead.'; end if;
  insert into public.leads (name, phone, email, city, address, service, urgency, source, status, notes, preferred_date, preferred_time, online)
  values (left(trim(p_name), 120), left(trim(p_phone), 40), left(trim(coalesce(p_email, '')), 160), left(trim(coalesce(p_city, '')), 80),
          left(trim(coalesce(p_address, '')), 200), left(trim(coalesce(p_service, '')), 120),
          case when p_urgency in ('emergency', 'soon', 'normal', 'planned') then p_urgency else 'normal' end,
          case when p_source in ('google-ads', 'lsa', 'gbp', 'website', 'yelp', 'meta', 'referral', 'nextdoor', 'repeat') then p_source else 'website' end,
          'new', left(coalesce(p_notes, ''), 2000), p_date, left(coalesce(p_time, ''), 40), true);
  return jsonb_build_object('ok', true);
end $$;
