-- CRM v5 part 6 of 7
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
