# Aircare CRM (Phase 1)

Company CRM for CHICAGO AIRCARE PRO: roles (admin/office/tech), Housecall-Pro-style new job screen, price book, job line items and totals, QuickBooks payment link per job, pipeline with lead source, customers, weekly schedule, technician On my way/Start/Finish, GPS map (admin), before/after photos. Plan: `marketing/crm/crm-plan.md`.

- `npm install && npm run dev` in this folder. For demo mode (data stays in the browser), set `VITE_SUPABASE_URL=` and `VITE_SUPABASE_ANON_KEY=` empty in `.env`.
- Connect: run `supabase/schema.sql` in the Supabase SQL editor, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (`.env` locally; GitHub repository variables for the deploy).
- Published at `https://aircareprohvac.com/crm/` by the root `npm run build` (`scripts/build-crm.mjs` copies the build to `dist/crm/`). Supabase settings: `src/config.ts` (public values).
- Customer data lives only in Supabase, never in this repo.
