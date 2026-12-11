# Aircare CRM (Phase 1)

Company CRM for CHICAGO AIRCARE PRO: roles (admin/office/tech), Housecall-Pro-style new job screen, price book, job line items and totals, QuickBooks payment link per job, pipeline with lead source, customers, weekly schedule, technician On my way/Start/Finish, GPS map (admin), before/after photos. Plan: `marketing/crm/crm-plan.md`.

- `npm install && npm run dev` in this folder. For demo mode (data stays in the browser), set `VITE_SUPABASE_URL=` and `VITE_SUPABASE_ANON_KEY=` empty in `.env`.
- Connect: run `supabase/schema.sql`, then `supabase/migration-v3.sql`, `supabase/migration-v4.sql` and `supabase/migration-v5.sql` (equipment, estimates and Good/Better/Best proposals, signatures, settings, price book descriptions) in the Supabase SQL editor, then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (`.env` locally; GitHub repository variables for the deploy).
- **Database status (2026-12-10):** v5, v6, v7 and v8 (function hardening) were applied to the live project through the Supabase connector; existing customers were assigned to the owner (`created_by`). Remaining security advisor notes are intended: public_* RPCs serve customer links, qbo_connection has no client policies on purpose.
- Published at `https://aircareprohvac.com/crm/` by the root `npm run build` (`scripts/build-crm.mjs` copies the build to `dist/crm/`). Supabase settings: `src/config.ts` (public values).
- Customer data lives only in Supabase, never in this repo.

- v3 (2026-12-06): Today page, step-by-step job actions with help text, customer messages (appointment confirmation, on my way with the technician's name, estimate, payment link) through the phone's Messages/Mail app, equipment model/serial, estimates and Good/Better/Best proposals, customer signatures (estimate approval, work authorization, completion) stored permanently with the exact terms shown, Settings (terms drafts for attorney review, message templates), printable documents, mobile tab bar, installable on iPhone (Add to Home Screen).
- v4 (2026-12-06): customer link for estimates/proposals (view, choose an option and sign without logging in, via security-definer RPCs), Comfortmaker/Heil equipment in the price book (model numbers from distributor listings and spec sheets; prices empty), ready Good/Better/Best templates (furnace, AC, furnace + AC, boiler), Illinois consumer-rights pamphlet acknowledgment signature, admin-only job delete, fix for converting a proposal to a job.

## v5 (2026-12-09): Jobber + GoHighLevel + Housecall Pro features
- **Invoices** (`#/invoices`): created from a job's items, numbered, tax and due date, QuickBooks payment link, text/email the customer link (`#/i/<token>`), mark paid (card/check/cash/financing), void, print.
- **Follow-ups** (`#/followups`): the automation inbox. Rules: new lead not answered, appointment tomorrow, estimate not approved (2 follow-ups), invoice unpaid (3 reminders), review request after a finished job, Comfort Club visit due. Messages and timing in Settings. Sending opens the phone's Messages/Mail with the text ready (no paid SMS service) and logs it.
- **Customer timeline + tags**: calls, texts, emails, notes, jobs, estimates, invoices on one feed; tag filter on Customers.
- **Comfort Club plans** (`#/plans`): visits per year, next due, Schedule visit; finishing a plan job moves the next due date.
- **Dispatch board**: Schedule → Day view, one column per technician, reassign from the card, schedule waiting jobs.
- **Job checklists** (furnace, AC, boiler hot water/steam, heat pump, install) with readings; **time clock** (drive/work) per job.
- **Reports** (`#/reports`): collected, invoiced, owed, average ticket, close rate, leads and revenue by source, cost per lead and return (spend typed in, kept on that device), technician revenue and hours.
- **Customer portal** (`#/c/<token>`): visits, estimates to approve, invoices to pay, plan, equipment, Book again.
- **Import from Housecall Pro** (`#/import`, admin): CSV export → column mapping (auto-guessed, editable) → preview → import. Customers are matched by phone, email or name; existing records only get empty fields filled and a "from Housecall Pro" tag. Job history can create paid/open invoices so Reports shows past revenue.
- **v7 (2026-12-10) Access:** technicians add their own customers and jobs (`customers.created_by`), and see only those plus customers on jobs assigned to them; the owner's and office's customers stay hidden. Admin assigns jobs from New job ("Assign to"), the job page or the dispatch board, and filters Customers by who added them. Tested on Postgres with RLS as the technician.
- **Reports → Sales summary:** quotes given, won, lost, waiting for an answer, invoices issued/paid/unpaid/overdue, leads, and follow-ups due today; Team table with quotes and wins per person.
