-- CRM v8 (applied 2026-12-10 through the Supabase connector): lock down internal helper functions.
-- Internal helpers used by row-level security: signed-in staff only, never anonymous visitors.
revoke execute on function public.can_see_estimate(uuid), public.can_see_job(uuid), public.is_admin(), public.is_manager(), public.is_staff(), public.my_role(), public.tech_has_customer(uuid) from public, anon;
grant execute on function public.can_see_estimate(uuid), public.can_see_job(uuid), public.is_admin(), public.is_manager(), public.is_staff(), public.my_role(), public.tech_has_customer(uuid) to authenticated;
-- Trigger function: runs from the auth trigger, not callable through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
alter function public.touch_updated_at() set search_path = public;
