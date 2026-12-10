-- CRM v5 part 5 of 7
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
