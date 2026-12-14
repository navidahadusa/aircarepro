-- v15: customer signs the invoice online before paying (owner 2026-12-14: "if the customer isn't home,
-- send the quote and invoice, and they must sign, then pay"). Estimates already require a signature online.

alter table public.invoices add column if not exists signed_at timestamptz;
alter table public.invoices add column if not exists signer_name text;

alter table public.signatures drop constraint if exists signatures_doc_type_check;
alter table public.signatures add constraint signatures_doc_type_check
  check (doc_type = any (array['estimate', 'work_authorization', 'completion', 'consumer_rights', 'invoice']));

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind = any (array['estimate_viewed', 'invoice_viewed', 'portal_viewed', 'estimate_approved', 'payment', 'booking', 'invoice_signed']));

-- Public invoice: also says whether it still needs a signature and which terms the customer agrees to.
-- A job already signed off on site (completion signature) does not need a second signature.
create or replace function public.public_invoice(t uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', i.number, 'status', i.status, 'items', i.items, 'tax_rate', i.tax_rate, 'notes', i.notes, 'due_date', i.due_date,
    'payment_link', i.payment_link, 'paid_at', i.paid_at, 'created_at', i.created_at,
    'signed_at', coalesce(i.signed_at, (select max(sg.signed_at) from public.signatures sg where sg.doc_type = 'completion' and sg.doc_id = i.job_id)),
    'signer_name', coalesce(i.signer_name, (select sg.signer_name from public.signatures sg where sg.doc_type = 'completion' and sg.doc_id = i.job_id order by sg.signed_at desc limit 1)),
    'terms', coalesce(s.terms_completion, ''),
    'payments', coalesce((select jsonb_agg(jsonb_build_object('amount', p.amount, 'method', p.method, 'paid_at', p.paid_at) order by p.paid_at) from public.invoice_payments p where p.invoice_id = i.id), '[]'::jsonb),
    'customer', jsonb_build_object('first_name', c.first_name, 'last_name', c.last_name, 'street', c.street, 'unit', c.unit, 'city', c.city, 'zip', c.zip),
    'company', jsonb_build_object('name', s.company_name, 'phone', s.company_phone, 'email', s.company_email, 'license', s.license)
  )
  from public.invoices i join public.customers c on c.id = i.customer_id cross join public.settings s
  where i.public_token = t and s.id = 1 and i.status <> 'draft';
$$;

create or replace function public.public_sign_invoice(t uuid, signer text, sig text, ua text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.invoices; c public.customers; tot numeric; terms text;
begin
  select * into i from public.invoices where public_token = t;
  if i.id is null or i.status = 'draft' then raise exception 'Not found'; end if;
  if i.status = 'void' then raise exception 'This invoice was canceled'; end if;
  if i.signed_at is not null then return jsonb_build_object('ok', true, 'already', true); end if;
  if coalesce(length(trim(signer)), 0) < 2 then raise exception 'Please type your full name'; end if;
  if sig is null or left(sig, 22) <> 'data:image/png;base64,' or length(sig) > 400000 then raise exception 'Invalid signature'; end if;
  select * into c from public.customers where id = i.customer_id;
  select coalesce(sum((x->>'qty')::numeric * (x->>'unit_price')::numeric), 0) into tot from jsonb_array_elements(i.items) x;
  tot := round(tot * (1 + coalesce(i.tax_rate, 0) / 100), 2);
  select terms_completion into terms from public.settings where id = 1;
  insert into public.signatures (doc_type, doc_id, signer_name, signature_png, terms_text, amount, items_snapshot, user_agent)
    values ('invoice', i.id, trim(signer), sig, coalesce(terms, ''), tot, i.items, left(coalesce(ua, ''), 400));
  update public.invoices set signed_at = now(), signer_name = trim(signer) where id = i.id;
  insert into public.notifications (kind, title, body, customer_id, invoice_id)
    values ('invoice_signed', 'Invoice #' || i.number || ' signed', public.cust_name(c) || ' signed invoice #' || i.number || ' online.', i.customer_id, i.id);
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.public_sign_invoice(uuid, text, text, text) to anon, authenticated;
grant execute on function public.public_invoice(uuid) to anon, authenticated;
