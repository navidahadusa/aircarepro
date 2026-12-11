# Company CRM + Lead & Sales Dashboard: plan (owner request 2026-12-06)

Owner: "Two apps: a company CRM, and a lead and sales dashboard that connects every lead channel (cost per lead etc.). I pay Housecall Pro; I don't want to pay." Owner choices: CRM first; hosting left to the team; before cancelling Housecall Pro the CRM must have online booking, card payments + invoices, customer texts, technician schedule + job photos.

Team: Sophia Reynolds (owner of the plan), Rachel Morgan (booking, tracking, lead flow), Chloe Vance (UI), Olivia Bennett (pipeline and dashboard metrics), Roya Kostoplian (invoices, payments, QuickBooks sync), Elena Brooks (booking page SEO).

## Decisions
- **One app, two parts.** The CRM and the dashboard share one database, so every lead the CRM records is counted in the dashboard with its source, and every paid invoice becomes revenue per channel. Address: `https://aircareprohvac.com/crm/` (built and uploaded with the website by the same deploy; `noindex` + `Disallow: /crm/`; login required). No new subdomain needed.
- **Database and login: Supabase, free tier.** Postgres database, secure email login, row-level security, file storage for job photos. No monthly fee at our size (free tier limits: 500 MB database, 1 GB file storage; a free project pauses after 7 days with no use, which a daily-used CRM never hits). If we outgrow it, the paid tier is a choice for later, not a surprise.
- **Front end:** static React app built in this repo (`apps/crm/`) and uploaded by the same deploy workflow. No server to maintain.
- **Pay-per-use services (no monthly fee):** Stripe for card payments (per-payment fee set by Stripe), Twilio for texts (per-message fee set by Twilio). Both need the owner's own accounts; keys go only into GitHub Secrets / Supabase secrets, never in chat or in the repo.
- **Housecall Pro stays on until the CRM is proven.** Cancel only after two clean weeks of real bookings, payments and texts in the new app. Leads must never be lost in the switch.

## Phases
| Phase | What the owner gets | Needs from the owner |
|---|---|---|
| 1. Core CRM | Login; customers (contact, address, equipment); leads pipeline (new → contacted → booked → won/lost, with source); jobs and the technician schedule (day/week); job notes and before/after photos | Create the free Supabase project (steps below) |
| 2. Estimates, invoices, payments | Estimates with line items → invoice → card payment link (Stripe) → paid; PDF; sync paid invoices to QuickBooks (Roya) | Stripe account; OK for QuickBooks sync |
| 3. Online booking + texts | Booking page on the website that writes straight into the CRM (replaces the Housecall Pro link); texts: booking confirmation, reminder, on-my-way, review request with the Google review link | Twilio account + a texting number; owner's "merge" for the site change (lead destination change) |
| 4. Lead & sales dashboard | Leads, booked jobs, revenue and **cost per lead / cost per booked job by channel** (Google Ads, LSA, GBP, organic, Yelp, Meta, referrals); daily trend | Ad spend sources: Google Ads + LSA (API or Windsor), Meta, Yelp (monthly spend entered if no API) |
| 5. Switch-off | Two weeks side by side, then the owner cancels Housecall Pro | Owner's decision |

## Supabase project (owner, 2026-12-06)
Project URL `https://psancmlklgssvbhbtkeu.supabase.co`, publishable key in `apps/crm/src/config.ts` (public by design). Security comes from row-level security plus: public sign-ups OFF, and new logins inactive until activated.

## Owner steps for Phase 1 (done: project created)
1. Go to supabase.com → Sign up (free) with the company Google account.
2. New project → name `chicago-aircare-crm`, region **East US (Ohio)** or the closest US region, set a strong database password and keep it in a password manager (never send it to us).
3. When the project is ready: Project Settings → API. Send the team the **Project URL** and the **anon public key** (both are safe to share; the anon key only works within the security rules). **Do not** send the `service_role` key; if it's ever needed it goes into GitHub Secrets.
4. Authentication → Users → invite the people who will log in (owner, office, technicians).

## Data rules
- Customer data lives only in the CRM database, never in this repo or in reports.
- Row-level security on every table: only logged-in staff can read or write. Technicians see the jobs assigned to them (phase 1 starts with one staff role; roles added before techs log in).
- No founder name, no service call fee and no invented prices anywhere in the app's public booking page.

## Owner update 2026-12-06 (second message)
- **Users:** owner = admin (main user); Scott = technician; one part-time technician. The company will grow, so roles are built in from the start: admin, office, tech. New logins have no access until an admin turns it on (Team page).
- **GPS:** admin-only map of technicians' last position. Web limitation: a phone shares its position only while the CRM is open; tracking with the phone locked needs the installable app (later phase). Employees must be told in writing.
- **Price book:** every service, part and material. QuickBooks has no item list yet (only "Services"), so the CRM starts with a list of common HVAC items **with no prices**; the owner sets each price.
- **New job, like Housecall Pro:** one screen with customer (search or new: name, phone, email, address), schedule, technician, job details and price-book line items.
- **Payments through QuickBooks (Roya Kostoplian checked, 2026-12-06):** QuickBooks Payments is available on the account (US); Affirm is on; card acceptance shows as not confirmed, so the owner should check QuickBooks → Settings → Payments. No payment links exist yet. Phase 2 now: the office creates the QuickBooks invoice, pastes its payment link into the job, and the CRM opens it or texts it to the customer. Later: the CRM creates the QuickBooks invoice and link automatically (needs an Intuit developer app and a small server function).
- **Pipeline:** new → contacted → estimate sent → booked → won / lost, each with its lead source (the dashboard phase uses it for cost per lead).

## Owner request 2026-12-09: "a mix of Jobber, GoHighLevel and Housecall Pro"
Shipped as CRM v5 (PR "CRM v5"). Owner step: run `apps/crm/supabase/migration-v5.sql` once in Supabase (SQL Editor → New query → paste all → Run), then add the Google review link in Settings.

| Feature | Like | Status |
|---|---|---|
| Invoices + customer invoice page + QuickBooks Pay button | Jobber / HCP | v5 |
| Follow-ups automation inbox (lead reply, reminder, estimate follow-up, payment reminder, review request, plan due) | GoHighLevel / Jobber | v5 (sent from the owner's phone, no paid SMS) |
| Customer timeline, notes, tags | GoHighLevel | v5 |
| Comfort Club memberships with due dates | HCP service plans | v5 |
| Dispatch board by technician | HCP / Jobber | v5 |
| Job checklists, time clock | Jobber / HCP | v5 |
| Reports: revenue, close rate, leads/revenue by source, cost per lead | GoHighLevel / Jobber | v5 |
| Client hub / customer portal | Jobber | v5 |
| Automatic texts without tapping send | GHL / HCP | Needs a paid SMS provider (e.g. Twilio, about 1 cent per text) and A2P 10DLC registration; owner decision |
| QuickBooks two-way sync (customers, invoices, payments) | Jobber / HCP | Next: needs an Intuit developer app; planned |
| Online card payments inside the CRM | HCP | Uses QuickBooks payment links for now |
| Import from Housecall Pro (customers + job history CSV) | owner 2026-12-09 | v5 (Settings → Import) |

## Checklist before canceling Housecall Pro (owner decision 2026-12-10: cancel once the CRM and QuickBooks are ready)
| # | Step | Who | Status |
|---|---|---|---|
| 1 | CRM database v5–v8 applied | Sophia (Supabase connector) | ✅ 2026-12-10 |
| 2 | Google review link in Settings | Sophia | ✅ 2026-12-10 |
| 3 | QuickBooks function deployed | Sophia | ✅ 2026-12-10 (waits for keys) |
| 4 | Intuit app + keys, Connect QuickBooks, Payments on | Owner (laptop) | ☐ |
| 5 | Test invoice: create in QuickBooks, Pay link works, payment comes back as paid | Roya + owner | ☐ |
| 6 | Export customers + job history CSV from Housecall Pro, import in CRM (Settings → Import) | Owner | ☐ |
| 7 | Scott signs up, set to tech, does one job end to end on his phone | Owner + Scott | ☐ |
| 8 | Site "Book online" buttons and GBP Appointment link switched to the CRM booking page | Rachel (owner OK) | ☐ |
| 9 | Two weeks of daily use with no Housecall Pro | Owner | ☐ |
| 10 | Supabase Pro (daily backups) on, then cancel Housecall Pro | Owner | ☐ |
