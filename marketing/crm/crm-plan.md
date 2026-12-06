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
Project URL `https://psancmlklgssvbhbtkeu.supabase.co`, publishable key in `apps/crm/.env.production` (public by design). Security comes from row-level security plus: public sign-ups OFF, and new logins inactive until activated.

## Owner steps for Phase 1 (done: project created)
1. Go to supabase.com → Sign up (free) with the company Google account.
2. New project → name `chicago-aircare-crm`, region **East US (Ohio)** or the closest US region, set a strong database password and keep it in a password manager (never send it to us).
3. When the project is ready: Project Settings → API. Send the team the **Project URL** and the **anon public key** (both are safe to share; the anon key only works within the security rules). **Do not** send the `service_role` key; if it's ever needed it goes into GitHub Secrets.
4. Authentication → Users → invite the people who will log in (owner, office, technicians).

## Data rules
- Customer data lives only in the CRM database, never in this repo or in reports.
- Row-level security on every table: only logged-in staff can read or write. Technicians see the jobs assigned to them (phase 1 starts with one staff role; roles added before techs log in).
- No founder name, no service call fee and no invented prices anywhere in the app's public booking page.
