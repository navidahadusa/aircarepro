-- v23: +10% on the CRM price book from Feb 1, 2027 (owner 2027-01-01: "every price on the site and in the price book goes up;
-- the service fee stays"). Runs once by pg_cron at 06:20 UTC on Feb 1 (00:20 Chicago) and then removes its own schedule.
-- Left alone: the service call / diagnostic fee rows (Diagnostic Service*, the $85 "Book Online Today!" repair rows),
-- inactive items (the 97 suggested drafts added 2027-01-01 stay as they are until the owner checks them), rows with no price or $0, and existing customers' service plans (signed contracts keep their price).
-- Rounding (team default): cents .95/.99 keep their ending (89.95 -> 98.95), whole prices ending in 9 keep the 9
-- (199 -> 219), everything else goes to the nearest $5 (2165 -> 2380).

create or replace function public.round_price_rise(p numeric) returns numeric
language sql immutable set search_path = public as $$
  select case
    when p is null or p = 0 then p
    when p <> trunc(p) then round(p * 1.10 - (p - trunc(p))) + (p - trunc(p))
    when mod(p, 10) = 9 then round((p * 1.10 - 9) / 10) * 10 + 9
    else round(p * 1.10 / 5) * 5
  end
$$;

create or replace function public.apply_price_rise_2027_02() returns void
language plpgsql security definer set search_path = public as $$
begin
  if now() < timestamptz '2027-02-01 06:00:00+00' then return; end if;
  if exists (select 1 from activities where kind = 'system' and rule = 'price_rise_2027_02') then return; end if;
  update price_items set price = round_price_rise(price)
   where price > 0
     and active
     and name not ilike 'Diagnostic Service%'
     and not (category = 'Book Online Today!' and price = 85);
  insert into activities (kind, rule, body) values ('system', 'price_rise_2027_02', 'Price book +10% (owner 2027-01-01); service fee rows and inactive draft items unchanged.');
  perform cron.unschedule('price-rise-2027-02');
end $$;

select cron.schedule('price-rise-2027-02', '20 6 1 2 *', $$select public.apply_price_rise_2027_02()$$);

revoke execute on function public.apply_price_rise_2027_02() from public, anon, authenticated;
