-- CRM v5 part 7 of 7
create or replace function public.public_book(p_name text, p_phone text, p_email text, p_address text, p_city text, p_service text,
  p_urgency text, p_date date, p_time text, p_notes text, p_source text) returns jsonb language plpgsql security definer set search_path = public as $$
declare digits text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Please enter your name'; end if;
  if length(digits) < 10 then raise exception 'Please enter a phone number we can call or text'; end if;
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
