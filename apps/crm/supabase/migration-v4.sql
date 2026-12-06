-- CHICAGO AIRCARE PRO CRM: migration v4 (customer proposal link + remote signing, Comfortmaker/Heil price book).
-- Run once in Supabase: SQL Editor → New query → paste everything (nothing highlighted) → Run. Safe to run again.

-- ---------- Public link for estimates / proposals ----------
alter table public.estimates add column if not exists public_token uuid not null default gen_random_uuid();
create unique index if not exists estimates_public_token_idx on public.estimates(public_token);

-- What the customer sees from the link (no internal notes, costs or staff data).
create or replace function public.public_estimate(t uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', e.number, 'title', e.title, 'status', e.status, 'message', e.message, 'valid_until', e.valid_until,
    'options', e.options, 'selected_option', e.selected_option,
    'customer', jsonb_build_object('first_name', c.first_name, 'last_name', c.last_name, 'city', c.city),
    'company', jsonb_build_object('name', s.company_name, 'phone', s.company_phone, 'email', s.company_email, 'license', s.license, 'terms', s.terms_estimate),
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'description', i.description, 'qty', i.qty, 'unit_price', i.unit_price, 'option', i.option) order by i.position)
                       from public.estimate_items i where i.estimate_id = e.id), '[]'::jsonb),
    'signed', (select jsonb_build_object('name', g.signer_name, 'at', g.signed_at) from public.signatures g where g.doc_type = 'estimate' and g.doc_id = e.id order by g.signed_at desc limit 1)
  )
  from public.estimates e join public.customers c on c.id = e.customer_id cross join public.settings s
  where e.public_token = t and s.id = 1;
$$;

-- Customer approves from the link: one signature, then the estimate is locked.
create or replace function public.public_approve(t uuid, opt text, signer text, sig text, ua text) returns jsonb language plpgsql security definer set search_path = public as $$
declare e public.estimates; tot numeric; snap jsonb; terms text;
begin
  select * into e from public.estimates where public_token = t;
  if e.id is null then raise exception 'Not found'; end if;
  if e.status in ('approved', 'declined') then raise exception 'This estimate is already %', e.status; end if;
  if coalesce(length(trim(signer)), 0) < 2 then raise exception 'Please type your full name'; end if;
  if sig is null or left(sig, 22) <> 'data:image/png;base64,' or length(sig) > 400000 then raise exception 'Invalid signature'; end if;
  if e.options is not null and (opt is null or opt not in ('good', 'better', 'best')) then raise exception 'Choose an option'; end if;
  select coalesce(sum(qty * unit_price), 0), coalesce(jsonb_agg(jsonb_build_object('name', name, 'qty', qty, 'unit_price', unit_price)), '[]'::jsonb)
    into tot, snap from public.estimate_items where estimate_id = e.id and (e.options is null or option = opt);
  select terms_estimate into terms from public.settings where id = 1;
  insert into public.signatures (doc_type, doc_id, signer_name, signature_png, terms_text, amount, items_snapshot, user_agent)
    values ('estimate', e.id, trim(signer), sig, coalesce(terms, ''), tot, snap, left(coalesce(ua, ''), 400));
  update public.estimates set status = 'approved', approved_at = now(), selected_option = case when e.options is null then null else opt end where id = e.id;
  return jsonb_build_object('ok', true, 'total', tot);
end $$;

revoke all on function public.public_estimate(uuid) from public;
revoke all on function public.public_approve(uuid, text, text, text, text) from public;
grant execute on function public.public_estimate(uuid) to anon, authenticated;
grant execute on function public.public_approve(uuid, text, text, text, text) to anon, authenticated;

-- Estimate message now includes the link.
update public.settings set msg_estimate = 'Hi {customer}, here is your estimate #{number} from {company}. View your options and approve online: {link}'
where id = 1 and msg_estimate like 'Hi {customer}, here is your estimate #{number} from {company}: {items}.%';

-- ---------- Comfortmaker / Heil equipment (model numbers from distributor listings and spec sheets; prices empty) ----------
insert into public.price_items (kind, category, name, unit, description)
select v.kind, v.category, v.name, v.unit, v.description from (values
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0451412A 80% furnace, 44,000 BTU input, 14-3/16" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 44,000 BTU input, 14-3/16" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0451712A 80% furnace, 44,000 BTU input, 17-1/2" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 44,000 BTU input, 17-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0701412A 80% furnace, 66,000 BTU input, 14-3/16" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 66,000 BTU input, 14-3/16" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0701712A 80% furnace, 66,000 BTU input, 17-1/2" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 66,000 BTU input, 17-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0701716A 80% furnace, 66,000 BTU input, 17-1/2" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 66,000 BTU input, 17-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0702116A 80% furnace, 66,000 BTU input, 21" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 66,000 BTU input, 21" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0901714A 80% furnace, 88,000 BTU input, 17-1/2" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 88,000 BTU input, 17-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0902116A 80% furnace, 88,000 BTU input, 21" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 88,000 BTU input, 21" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0902120A 80% furnace, 88,000 BTU input, 21" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 88,000 BTU input, 21" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN0902420A 80% furnace, 88,000 BTU input, 24-1/2" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 88,000 BTU input, 24-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN1102120A 80% furnace, 110,000 BTU input, 21" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 110,000 BTU input, 21" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN1102420A 80% furnace, 110,000 BTU input, 24-1/2" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 110,000 BTU input, 24-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN1352420A 80% furnace, 132,000 BTU input, 24-1/2" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 132,000 BTU input, 24-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80ESN1552420A 80% furnace, 154,000 BTU input, 24-1/2" wide','each','Comfortmaker 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 154,000 BTU input, 24-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0451412A 80% furnace, 44,000 BTU input, 14-3/16" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 44,000 BTU input, 14-3/16" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0451712A 80% furnace, 44,000 BTU input, 17-1/2" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 44,000 BTU input, 17-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0701412A 80% furnace, 66,000 BTU input, 14-3/16" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 66,000 BTU input, 14-3/16" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0701712A 80% furnace, 66,000 BTU input, 17-1/2" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 66,000 BTU input, 17-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0701716A 80% furnace, 66,000 BTU input, 17-1/2" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 66,000 BTU input, 17-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0702116A 80% furnace, 66,000 BTU input, 21" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 66,000 BTU input, 21" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0901714A 80% furnace, 88,000 BTU input, 17-1/2" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 88,000 BTU input, 17-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0902116A 80% furnace, 88,000 BTU input, 21" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 88,000 BTU input, 21" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0902120A 80% furnace, 88,000 BTU input, 21" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 88,000 BTU input, 21" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN0902420A 80% furnace, 88,000 BTU input, 24-1/2" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 88,000 BTU input, 24-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN1102120A 80% furnace, 110,000 BTU input, 21" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 110,000 BTU input, 21" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN1102420A 80% furnace, 110,000 BTU input, 24-1/2" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 110,000 BTU input, 24-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN1352420A 80% furnace, 132,000 BTU input, 24-1/2" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 132,000 BTU input, 24-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80ESN1552420A 80% furnace, 154,000 BTU input, 24-1/2" wide','each','Heil 80% AFUE single-stage gas furnace (N80ESN) with a multi-speed ECM blower, 154,000 BTU input, 24-1/2" cabinet. Vents through a chimney or approved Category I vent. Confirm input/output and width on the spec sheet before ordering.'),
  ('equipment','Heil furnace 80%','Heil N80VSL0902120B 80% variable-speed furnace, 88,000 BTU input, 21" wide','each','Heil 80% AFUE single-stage gas furnace with a variable-speed blower for quieter, more even airflow. Confirm specifications before ordering.'),
  ('equipment','Comfortmaker furnace 96%','Comfortmaker N96MSN0601716A 96% furnace, 60,000 BTU, 17-1/2" wide','each','Comfortmaker 96% AFUE single-stage condensing gas furnace with ECM blower, direct vent (2-pipe PVC) and condensate drain, 60,000 BTU class. Confirm specifications before ordering.'),
  ('equipment','Comfortmaker furnace 96%','Comfortmaker N96MSN1002120A 96% furnace, 100,000 BTU, 21" wide','each','Comfortmaker 96% AFUE single-stage condensing gas furnace with ECM blower, direct vent (2-pipe PVC) and condensate drain, 100,000 BTU class. Confirm specifications before ordering.'),
  ('equipment','Comfortmaker furnace 96%','Comfortmaker G96VTN0801716B 96% two-stage variable-speed furnace, 80,000 BTU, 17-1/2" wide','each','Comfortmaker 96% AFUE two-stage gas furnace with a variable-speed blower: longer, quieter low-stage heat and more even temperatures. Direct vent PVC and condensate drain. Confirm specifications before ordering.'),
  ('equipment','Comfortmaker furnace 96%','Comfortmaker N96MSN 96% single-stage furnace (size per load calculation)','each','Comfortmaker 96% AFUE single-stage condensing gas furnace with ECM blower, direct vent and condensate drain. Size chosen from the home''s heat-loss calculation.'),
  ('equipment','Comfortmaker furnace 96%','Comfortmaker G96VTN 96% two-stage variable-speed furnace (size per load calculation)','each','Comfortmaker 96% AFUE two-stage gas furnace with variable-speed blower. Size chosen from the home''s heat-loss calculation.'),
  ('equipment','Comfortmaker AC','Comfortmaker N5A5S18AKAWA AC condenser, 1.5 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage central air conditioner, 1.5 ton, up to 14.3 SEER2 with a matched coil, R-454B refrigerant. Must be paired with an R-454B rated coil.'),
  ('equipment','Comfortmaker AC','Comfortmaker N5A5S24AKAWA AC condenser, 2 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage central air conditioner, 2 ton, up to 14.3 SEER2 with a matched coil, R-454B refrigerant. Must be paired with an R-454B rated coil.'),
  ('equipment','Comfortmaker AC','Comfortmaker N5A5S30AKAWA AC condenser, 2.5 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage central air conditioner, 2.5 ton, up to 14.3 SEER2 with a matched coil, R-454B refrigerant. Must be paired with an R-454B rated coil.'),
  ('equipment','Comfortmaker AC','Comfortmaker N5A5S36AKAWA AC condenser, 3 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage central air conditioner, 3 ton, up to 14.3 SEER2 with a matched coil, R-454B refrigerant. Must be paired with an R-454B rated coil.'),
  ('equipment','Comfortmaker AC','Comfortmaker N5A5S42AKAWA AC condenser, 3.5 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage central air conditioner, 3.5 ton, up to 14.3 SEER2 with a matched coil, R-454B refrigerant. Must be paired with an R-454B rated coil.'),
  ('equipment','Comfortmaker AC','Comfortmaker N5A5S48AKAWA AC condenser, 4 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage central air conditioner, 4 ton, up to 14.3 SEER2 with a matched coil, R-454B refrigerant. Must be paired with an R-454B rated coil.'),
  ('equipment','Comfortmaker AC','Comfortmaker N5A5S60AKAWA AC condenser, 5 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage central air conditioner, 5 ton, up to 14.3 SEER2 with a matched coil, R-454B refrigerant. Must be paired with an R-454B rated coil.'),
  ('equipment','Comfortmaker heat pump','Comfortmaker R5H5S24AKAAA heat pump, 2 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage heat pump for cooling and heating, 2 ton, 14.3+ SEER2 depending on the indoor match, R-454B. Pairs with an R-454B coil or air handler; with a gas furnace it works as a dual-fuel system.'),
  ('equipment','Comfortmaker heat pump','Comfortmaker R5H5S36AKAAA heat pump, 3 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage heat pump for cooling and heating, 3 ton, 14.3+ SEER2 depending on the indoor match, R-454B. Pairs with an R-454B coil or air handler; with a gas furnace it works as a dual-fuel system.'),
  ('equipment','Comfortmaker heat pump','Comfortmaker R5H5S42AKAAA heat pump, 3.5 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage heat pump for cooling and heating, 3.5 ton, 14.3+ SEER2 depending on the indoor match, R-454B. Pairs with an R-454B coil or air handler; with a gas furnace it works as a dual-fuel system.'),
  ('equipment','Comfortmaker heat pump','Comfortmaker R5H5S48AKAAA heat pump, 4 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage heat pump for cooling and heating, 4 ton, 14.3+ SEER2 depending on the indoor match, R-454B. Pairs with an R-454B coil or air handler; with a gas furnace it works as a dual-fuel system.'),
  ('equipment','Comfortmaker heat pump','Comfortmaker R5H5S60AKAAA heat pump, 5 ton, 14.3 SEER2, R-454B','each','Comfortmaker single-stage heat pump for cooling and heating, 5 ton, 14.3+ SEER2 depending on the indoor match, R-454B. Pairs with an R-454B coil or air handler; with a gas furnace it works as a dual-fuel system.'),
  ('equipment','Comfortmaker heat pump','Comfortmaker C5H8T36AKAAA Ion two-stage heat pump, 3 ton, 18 SEER2, R-454B','each','Comfortmaker Ion two-stage heat pump, 3 ton, up to 18 SEER2, R-454B: quieter low stage, better humidity control and lower energy use. Pairs with an R-454B coil or air handler.'),
  ('equipment','Comfortmaker heat pump','Comfortmaker C5H8T48AKAAA Ion two-stage heat pump, 4 ton, 18 SEER2, R-454B','each','Comfortmaker Ion two-stage heat pump, 4 ton, up to 18 SEER2, R-454B: quieter low stage, better humidity control and lower energy use. Pairs with an R-454B coil or air handler.'),
  ('equipment','Comfortmaker coil','Comfortmaker EVM5X60M24A evaporator coil, 5 ton multipoise cased V-coil, R-454B','each','Comfortmaker 5 ton multipoise cased V-coil, R-454B rated, matched to the outdoor unit. Confirm size and orientation before ordering.'),
  ('equipment','Comfortmaker coil','Comfortmaker EVD5X24M17A evaporator coil, 2 ton upflow/downflow cased coil, 17-1/2" wide, R-454B','each','Comfortmaker 2 ton upflow/downflow cased coil, 17-1/2" wide, R-454B rated, matched to the outdoor unit. Confirm size and orientation before ordering.'),
  ('equipment','Comfortmaker coil','Comfortmaker EVD5X60M24A evaporator coil, 5 ton upflow/downflow cased coil, 24" wide, R-454B','each','Comfortmaker 5 ton upflow/downflow cased coil, 24" wide, R-454B rated, matched to the outdoor unit. Confirm size and orientation before ordering.'),
  ('equipment','Comfortmaker coil','Comfortmaker EAM5X24M14A evaporator coil, 2 ton multipoise cased A-coil, 14" wide, R-454B','each','Comfortmaker 2 ton multipoise cased A-coil, 14" wide, R-454B rated, matched to the outdoor unit. Confirm size and orientation before ordering.'),
  ('equipment','Comfortmaker coil','Comfortmaker ESH5X30M12A evaporator coil, 2.5 ton horizontal slab coil, R-454B','each','Comfortmaker 2.5 ton horizontal slab coil, R-454B rated, matched to the outdoor unit. Confirm size and orientation before ordering.'),
  ('equipment','Comfortmaker coil','Comfortmaker ESH5X36M12A evaporator coil, 3 ton horizontal slab coil, R-454B','each','Comfortmaker 3 ton horizontal slab coil, R-454B rated, matched to the outdoor unit. Confirm size and orientation before ordering.'),
  ('equipment','Comfortmaker coil','Matching cased evaporator coil, R-454B (size per system)','each','Indoor coil matched to the new outdoor unit and furnace width, R-454B rated.'),
  ('service','Installation','Furnace installation labor','each','Install the new furnace: set the unit, connect gas, venting, ductwork transitions, electrical and thermostat, startup, combustion and safety checks.'),
  ('service','Installation','AC installation labor (condenser, coil, line set)','each','Install the outdoor unit and indoor coil: pad, line set connection or replacement, pressure test, evacuation, refrigerant charge to specification, electrical and startup.'),
  ('service','Installation','Heat pump installation labor','each','Install the heat pump outdoor unit and indoor coil or air handler, line set, pressure test, evacuation, charge, controls and startup.'),
  ('service','Installation','Boiler installation labor','each','Install the new boiler: near-boiler piping, gas, venting, controls, fill and purge (hot water) or skim (steam), startup and safety checks.'),
  ('material','Installation','Refrigerant line set (new)','each','New insulated copper refrigerant line set, by the foot or per system.'),
  ('material','Installation','PVC venting kit for high-efficiency furnace','each','PVC intake and exhaust venting, termination kit and condensate drain for a condensing furnace.'),
  ('material','Installation','Condenser pad and disconnect','each','New outdoor equipment pad, electrical disconnect and whip.')
) as v(kind, category, name, unit, description)
where not exists (select 1 from public.price_items p where p.name = v.name);

-- ---------- Illinois consumer-rights acknowledgment as a signature type ----------
alter table public.signatures drop constraint if exists signatures_doc_type_check;
alter table public.signatures add constraint signatures_doc_type_check check (doc_type in ('estimate', 'work_authorization', 'completion', 'consumer_rights'));

-- ---------- Only admins can delete jobs (office can create and edit, not delete) ----------
drop policy if exists jobs_mgr on public.jobs;
drop policy if exists jobs_mgr_read on public.jobs;
drop policy if exists jobs_mgr_insert on public.jobs;
drop policy if exists jobs_mgr_update on public.jobs;
drop policy if exists jobs_admin_delete on public.jobs;
create policy jobs_mgr_read on public.jobs for select using (public.is_manager());
create policy jobs_mgr_insert on public.jobs for insert with check (public.is_manager());
create policy jobs_mgr_update on public.jobs for update using (public.is_manager()) with check (public.is_manager());
create policy jobs_admin_delete on public.jobs for delete using (public.is_admin());

grant select, insert, update, delete on all tables in schema public to authenticated;
revoke update, delete on public.signatures from authenticated;

-- ---------- Photos for price book items ----------
alter table public.price_items add column if not exists image_path text not null default '';  -- storage path in "price-photos" or a full https URL
insert into storage.buckets (id, name, public) values ('price-photos', 'price-photos', true) on conflict (id) do nothing;
drop policy if exists price_photos_read on storage.objects;
create policy price_photos_read on storage.objects for select using (bucket_id = 'price-photos');
drop policy if exists price_photos_write on storage.objects;
create policy price_photos_write on storage.objects for insert with check (bucket_id = 'price-photos' and public.is_manager());
drop policy if exists price_photos_update on storage.objects;
create policy price_photos_update on storage.objects for update using (bucket_id = 'price-photos' and public.is_manager());
drop policy if exists price_photos_delete on storage.objects;
create policy price_photos_delete on storage.objects for delete using (bucket_id = 'price-photos' and public.is_manager());

-- The company's own job photos already on the website, for matching items (only where no photo is set).
update public.price_items p set image_path = v.url from (values
  ('Inducer motor', 'https://aircareprohvac.com/gbp/photos/furnace-inducer-motor-closeup.jpg'),
  ('Blower wheel cleaning', 'https://aircareprohvac.com/gbp/photos/furnace-blower-wheel-dust.jpg'),
  ('Control board', 'https://aircareprohvac.com/gbp/photos/furnace-control-board-blower-housing.jpg'),
  ('Gas valve', 'https://aircareprohvac.com/gbp/photos/furnace-inducer-gas-valve-service.jpg'),
  ('Blower motor', 'https://aircareprohvac.com/gbp/photos/furnace-service-blower-removed-cabinet.jpg'),
  ('Smart / wireless thermostat', 'https://aircareprohvac.com/gbp/photos/wireless-thermostat-equipment-module-furnace.jpg'),
  ('Zone damper actuator', 'https://aircareprohvac.com/gbp/photos/zone-damper-new-honeywell-actuator.jpg'),
  ('UV light installation', 'https://aircareprohvac.com/gbp/photos/uv-air-treatment-install-prep.jpg')
) as v(name, url) where p.name = v.name and p.image_path = '';

-- Customer link shows item photos too.
create or replace function public.public_estimate(t uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'number', e.number, 'title', e.title, 'status', e.status, 'message', e.message, 'valid_until', e.valid_until,
    'options', e.options, 'selected_option', e.selected_option,
    'customer', jsonb_build_object('first_name', c.first_name, 'last_name', c.last_name, 'city', c.city),
    'company', jsonb_build_object('name', s.company_name, 'phone', s.company_phone, 'email', s.company_email, 'license', s.license, 'terms', s.terms_estimate),
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', i.name, 'description', i.description, 'qty', i.qty, 'unit_price', i.unit_price, 'option', i.option,
                         'image', coalesce((select p.image_path from public.price_items p where p.id = i.price_item_id), '')) order by i.position)
                       from public.estimate_items i where i.estimate_id = e.id), '[]'::jsonb),
    'signed', (select jsonb_build_object('name', g.signer_name, 'at', g.signed_at) from public.signatures g where g.doc_type = 'estimate' and g.doc_id = e.id order by g.signed_at desc limit 1)
  )
  from public.estimates e join public.customers c on c.id = e.customer_id cross join public.settings s
  where e.public_token = t and s.id = 1;
$$;
grant execute on function public.public_estimate(uuid) to anon, authenticated;

-- ---------- Online booking (public page → new lead in the Pipeline) ----------
alter table public.leads add column if not exists address text not null default '';
alter table public.leads add column if not exists preferred_date date;
alter table public.leads add column if not exists preferred_time text not null default '';
alter table public.leads add column if not exists online boolean not null default false;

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
          case when p_source in ('google-ads', 'lsa', 'gbp', 'website', 'yelp', 'meta', 'referral', 'nextdoor') then p_source else 'website' end,
          'new', left(coalesce(p_notes, ''), 2000), p_date, left(coalesce(p_time, ''), 40), true);
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.public_book(text, text, text, text, text, text, text, date, text, text, text) from public;
grant execute on function public.public_book(text, text, text, text, text, text, text, date, text, text, text) to anon, authenticated;


-- ---------- Weil-McLain boilers (models and ratings from Weil-McLain sales flyers/brochures; prices empty) + current Comfortmaker N80MSN ----------
insert into public.price_items (kind, category, name, unit, description)
select v.kind, v.category, v.name, v.unit, v.description from (values
  ('equipment','Weil-McLain steam boiler','Weil-McLain EG-30 steam boiler, 75 MBH input, 196 sq ft steam','each','Weil-McLain EG Series 7 cast iron gas steam boiler, natural draft, 82% AFUE (steam), 75 MBH input, net rating 196 sq ft of steam radiation. Size it from the radiators (EDR) in the building. Order PEG for factory-assembled. 20-year heat exchanger warranty (residential).'),
  ('equipment','Weil-McLain steam boiler','Weil-McLain EG-35 steam boiler, 100 MBH input, 258 sq ft steam','each','Weil-McLain EG Series 7 cast iron gas steam boiler, natural draft, 82% AFUE (steam), 100 MBH input, net rating 258 sq ft of steam radiation. Size it from the radiators (EDR) in the building. Order PEG for factory-assembled. 20-year heat exchanger warranty (residential).'),
  ('equipment','Weil-McLain steam boiler','Weil-McLain EG-40 steam boiler, 125 MBH input, 321 sq ft steam','each','Weil-McLain EG Series 7 cast iron gas steam boiler, natural draft, 82% AFUE (steam), 125 MBH input, net rating 321 sq ft of steam radiation. Size it from the radiators (EDR) in the building. Order PEG for factory-assembled. 20-year heat exchanger warranty (residential).'),
  ('equipment','Weil-McLain steam boiler','Weil-McLain EG-45 steam boiler, 150 MBH input, 388 sq ft steam','each','Weil-McLain EG Series 7 cast iron gas steam boiler, natural draft, 82% AFUE (steam), 150 MBH input, net rating 388 sq ft of steam radiation. Size it from the radiators (EDR) in the building. Order PEG for factory-assembled. 20-year heat exchanger warranty (residential).'),
  ('equipment','Weil-McLain steam boiler','Weil-McLain EG-50 steam boiler, 175 MBH input, 454 sq ft steam','each','Weil-McLain EG Series 7 cast iron gas steam boiler, natural draft, 82% AFUE (steam), 175 MBH input, net rating 454 sq ft of steam radiation. Size it from the radiators (EDR) in the building. Order PEG for factory-assembled. 20-year heat exchanger warranty (residential).'),
  ('equipment','Weil-McLain steam boiler','Weil-McLain EG-55 steam boiler, 200 MBH input, 521 sq ft steam','each','Weil-McLain EG Series 7 cast iron gas steam boiler, natural draft, 82% AFUE (steam), 200 MBH input, net rating 521 sq ft of steam radiation. Size it from the radiators (EDR) in the building. Order PEG for factory-assembled. 20-year heat exchanger warranty (residential).'),
  ('equipment','Weil-McLain steam boiler','Weil-McLain EG-65 steam boiler, 238 MBH input, 621 sq ft steam','each','Weil-McLain EG Series 7 cast iron gas steam boiler, natural draft, 82% AFUE (steam), 238 MBH input, net rating 621 sq ft of steam radiation. Size it from the radiators (EDR) in the building. Order PEG for factory-assembled. 20-year heat exchanger warranty (residential).'),
  ('equipment','Weil-McLain steam boiler','Weil-McLain EG-75 steam boiler, 282 MBH input, 733 sq ft steam','each','Weil-McLain EG Series 7 cast iron gas steam boiler, natural draft, 82% AFUE (steam), 282 MBH input, net rating 733 sq ft of steam radiation. Size it from the radiators (EDR) in the building. Order PEG for factory-assembled. 20-year heat exchanger warranty (residential).'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain EG-30 hot-water boiler, 75 MBH input','each','Weil-McLain EG Series 7 cast iron gas hot-water boiler, natural draft, 84% AFUE, 75 MBH input, 56 MBH net AHRI rating.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain EG-35 hot-water boiler, 100 MBH input','each','Weil-McLain EG Series 7 cast iron gas hot-water boiler, natural draft, 84% AFUE, 100 MBH input, 74 MBH net AHRI rating.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain EG-40 hot-water boiler, 125 MBH input','each','Weil-McLain EG Series 7 cast iron gas hot-water boiler, natural draft, 84% AFUE, 125 MBH input, 92 MBH net AHRI rating.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain EG-45 hot-water boiler, 150 MBH input','each','Weil-McLain EG Series 7 cast iron gas hot-water boiler, natural draft, 84% AFUE, 150 MBH input, 110 MBH net AHRI rating.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain EG-50 hot-water boiler, 175 MBH input','each','Weil-McLain EG Series 7 cast iron gas hot-water boiler, natural draft, 84% AFUE, 175 MBH input, 129 MBH net AHRI rating.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain EG-55 hot-water boiler, 200 MBH input','each','Weil-McLain EG Series 7 cast iron gas hot-water boiler, natural draft, 84% AFUE, 200 MBH input, 147 MBH net AHRI rating.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain EG-65 hot-water boiler, 238 MBH input','each','Weil-McLain EG Series 7 cast iron gas hot-water boiler, natural draft, 84% AFUE, 238 MBH input, 175 MBH net AHRI rating.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain EG-75 hot-water boiler, 282 MBH input','each','Weil-McLain EG Series 7 cast iron gas hot-water boiler, natural draft, 84% AFUE, 282 MBH input, 206 MBH net AHRI rating.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain CGa-25 hot-water boiler, 38 MBH input','each','Weil-McLain CGa Series 4 cast iron gas hot-water boiler, chimney vented, 84% AFUE, 38 MBH input, 28 MBH net AHRI rating. Built-in low water cutoff.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain CGa-3 hot-water boiler, 67 MBH input','each','Weil-McLain CGa Series 4 cast iron gas hot-water boiler, chimney vented, 84% AFUE, 67 MBH input, 49 MBH net AHRI rating. Built-in low water cutoff.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain CGa-4 hot-water boiler, 100 MBH input','each','Weil-McLain CGa Series 4 cast iron gas hot-water boiler, chimney vented, 84% AFUE, 100 MBH input, 74 MBH net AHRI rating. Built-in low water cutoff.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain CGa-5 hot-water boiler, 133 MBH input','each','Weil-McLain CGa Series 4 cast iron gas hot-water boiler, chimney vented, 84% AFUE, 133 MBH input, 98 MBH net AHRI rating. Built-in low water cutoff.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain CGa-6 hot-water boiler, 166 MBH input','each','Weil-McLain CGa Series 4 cast iron gas hot-water boiler, chimney vented, 84% AFUE, 166 MBH input, 123 MBH net AHRI rating. Built-in low water cutoff.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain CGa-7 hot-water boiler, 200 MBH input','each','Weil-McLain CGa Series 4 cast iron gas hot-water boiler, chimney vented, 84% AFUE, 200 MBH input, 148 MBH net AHRI rating. Built-in low water cutoff.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain CGa-8 hot-water boiler, 233 MBH input','each','Weil-McLain CGa Series 4 cast iron gas hot-water boiler, chimney vented, 84% AFUE, 233 MBH input, 172 MBH net AHRI rating. Built-in low water cutoff.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Ultra 80 high-efficiency boiler, 80 MBH input','each','Weil-McLain Ultra Series 4 condensing gas boiler, cast aluminum heat exchanger, modulating with outdoor reset, 93.5% AFUE, 80 MBH maximum input. Direct vent PVC.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Ultra 105 high-efficiency boiler, 105 MBH input','each','Weil-McLain Ultra Series 4 condensing gas boiler, cast aluminum heat exchanger, modulating with outdoor reset, 94% AFUE, 105 MBH maximum input. Direct vent PVC.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Ultra 155 high-efficiency boiler, 155 MBH input','each','Weil-McLain Ultra Series 4 condensing gas boiler, cast aluminum heat exchanger, modulating with outdoor reset, 94% AFUE, 155 MBH maximum input. Direct vent PVC.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Ultra 230 high-efficiency boiler, 230 MBH input','each','Weil-McLain Ultra Series 4 condensing gas boiler, cast aluminum heat exchanger, modulating with outdoor reset, 94.1% AFUE, 230 MBH maximum input. Direct vent PVC.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Ultra 299 high-efficiency boiler, 299 MBH input','each','Weil-McLain Ultra Series 4 condensing gas boiler, cast aluminum heat exchanger, modulating with outdoor reset, 92.5% AFUE, 299 MBH maximum input. Direct vent PVC.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Ultra 399 high-efficiency boiler, 399 MBH input','each','Weil-McLain Ultra Series 4 condensing gas boiler, cast aluminum heat exchanger, modulating with outdoor reset, 91.7% AFUE, 399 MBH maximum input. Direct vent PVC.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Evergreen Pro 110 high-efficiency boiler, 110 MBH input','each','Weil-McLain Evergreen Pro Series 2 condensing gas boiler, stainless steel fire-tube heat exchanger, modulating with outdoor reset, 95.0% AFUE, 110 MBH maximum input. Direct vent.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Evergreen Pro 155 high-efficiency boiler, 155 MBH input','each','Weil-McLain Evergreen Pro Series 2 condensing gas boiler, stainless steel fire-tube heat exchanger, modulating with outdoor reset, 95.1% AFUE, 155 MBH maximum input. Direct vent.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Evergreen Pro 220 high-efficiency boiler, 220 MBH input','each','Weil-McLain Evergreen Pro Series 2 condensing gas boiler, stainless steel fire-tube heat exchanger, modulating with outdoor reset, 95.0% AFUE, 220 MBH maximum input. Direct vent.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Evergreen Pro 299 high-efficiency boiler, 299 MBH input','each','Weil-McLain Evergreen Pro Series 2 condensing gas boiler, stainless steel fire-tube heat exchanger, modulating with outdoor reset, 95.0% AFUE, 299 MBH maximum input. Direct vent.'),
  ('equipment','Weil-McLain hot-water boiler','Weil-McLain Evergreen Pro 399 high-efficiency boiler, 399 MBH input','each','Weil-McLain Evergreen Pro Series 2 condensing gas boiler, stainless steel fire-tube heat exchanger, modulating with outdoor reset, 96.5% (gross) AFUE, 399 MBH maximum input. Direct vent.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80MSN0451412A 80% furnace, 44,000 BTU input, 14-3/16" wide','each','Comfortmaker Performance 80 (N80MSN, current line) 80% AFUE single-stage gas furnace with 18-speed ECM blower, 44,000 BTU input, 14-3/16" cabinet.'),
  ('equipment','Comfortmaker furnace 80%','Comfortmaker N80MSN 80% furnace (current line, size per load calculation)','each','Comfortmaker Performance 80 (N80MSN) 80% AFUE single-stage gas furnace with 18-speed ECM blower, 45,000–155,000 BTU family. Size from the heat-loss calculation; confirm the exact model with the distributor.')
) as v(kind, category, name, unit, description)
where not exists (select 1 from public.price_items p where p.name = v.name);

-- ---------- Manufacturer product photos (downloaded from comfortmaker.com, heil-hvac.com, weil-mclain.com; hosted with the CRM) ----------
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-80-furnace.webp' where image_path = '' and name like 'Comfortmaker N80%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/heil-80-furnace.webp' where image_path = '' and name like 'Heil N80%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-96-furnace.webp' where image_path = '' and name like 'Comfortmaker N96MSN%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-g96vtn.webp' where image_path = '' and name like 'Comfortmaker G96VTN%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-n5a5s.webp' where image_path = '' and name like 'Comfortmaker N5A5S%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-r5h5s.webp' where image_path = '' and name like 'Comfortmaker R5H5S%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-c5h8t.webp' where image_path = '' and name like 'Comfortmaker C5H8T%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-evm5x.webp' where image_path = '' and (name like 'Comfortmaker EVM5X%' or name like 'Matching cased evaporator coil%');
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-evd5x.webp' where image_path = '' and name like 'Comfortmaker EVD5X%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-eam5x.webp' where image_path = '' and name like 'Comfortmaker EAM5X%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-esh5x.webp' where image_path = '' and name like 'Comfortmaker ESH5X%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/wm-eg.webp' where image_path = '' and (name like 'Weil-McLain EG-%' or name = 'Steam boiler: installed');
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/wm-cga.webp' where image_path = '' and (name like 'Weil-McLain CGa-%' or name = 'Hot-water boiler: installed');
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/wm-ultra.webp' where image_path = '' and name like 'Weil-McLain Ultra%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/wm-evergreen.webp' where image_path = '' and name like 'Weil-McLain Evergreen%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-80-furnace.webp' where image_path = '' and name like 'Gas furnace 80%%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-96-furnace.webp' where image_path = '' and name like 'Gas furnace 96%%';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-n5a5s.webp' where image_path = '' and name = 'Central AC system: installed';
update public.price_items set image_path = 'https://aircareprohvac.com/crm/products/cm-r5h5s.webp' where image_path = '' and name = 'Heat pump system: installed';
