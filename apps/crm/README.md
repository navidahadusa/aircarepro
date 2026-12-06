# Aircare CRM (Phase 1)

Company CRM for CHICAGO AIRCARE PRO: roles (admin/office/tech), Housecall-Pro-style new job screen, price book, job line items and totals, QuickBooks payment link per job, pipeline with lead source, customers, weekly schedule, technician On my way/Start/Finish, GPS map (admin), before/after photos. Plan: `marketing/crm/crm-plan.md`.

- `npm install && npm run dev` in this folder. For demo mode (data stays in the browser), set `VITE_SUPABASE_URL=` and `VITE_SUPABASE_ANON_KEY=` empty in `.env`.
- Connect: run `supabase/schema.sql`, then `supabase/migration-v3.sql` and `supabase/migration-v4.sql` (equipment, estimates and Good/Better/Best proposals, signatures, settings, price book descriptions) in the Supabase SQL editor, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (`.env` locally; GitHub repository variables for the deploy).
- Published at `https://aircareprohvac.com/crm/` by the root `npm run build` (`scripts/build-crm.mjs` copies the build to `dist/crm/`). Supabase settings: `src/config.ts` (public values).
- Customer data lives only in Supabase, never in this repo.

- v3 (2026-12-06): Today page, step-by-step job actions with help text, customer messages (appointment confirmation, on my way with the technician's name, estimate, payment link) through the phone's Messages/Mail app, equipment model/serial, estimates and Good/Better/Best proposals, customer signatures (estimate approval, work authorization, completion) stored permanently with the exact terms shown, Settings (terms drafts for attorney review, message templates), printable documents, mobile tab bar, installable on iPhone (Add to Home Screen).
- v4 (2026-12-06): customer link for estimates/proposals (view, choose an option and sign without logging in, via security-definer RPCs), Comfortmaker/Heil equipment in the price book (model numbers from distributor listings and spec sheets; prices empty), ready Good/Better/Best templates (furnace, AC, furnace + AC, boiler), Illinois consumer-rights pamphlet acknowledgment signature, admin-only job delete, fix for converting a proposal to a job.
