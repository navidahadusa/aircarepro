# Aircare CRM (Phase 1)

Company CRM for CHICAGO AIRCARE PRO: leads pipeline (with lead source), customers, jobs and the weekly schedule, job notes, before/after photos (with an "OK for Google profile" flag). Plan: `marketing/crm/crm-plan.md`.

- `npm install && npm run dev` in this folder. Without Supabase keys the app runs in **demo mode** (data stays in the browser).
- Connect: run `supabase/schema.sql` in the Supabase SQL editor, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (`.env` locally; GitHub repository variables for the deploy).
- Not published yet: it will deploy to `app.aircareprohvac.com` (noindex, login required) once the Supabase project exists and the owner merges the deploy change.
- Customer data lives only in Supabase, never in this repo.
