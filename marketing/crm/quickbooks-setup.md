# QuickBooks ↔ CRM: one-time setup (owner, about 15 minutes)

Roya Kostoplian (Accounting) + Sophia Reynolds. Status 2026-12-10: QuickBooks Online Simple Start, company CHICAGO AIRCARE PRO. QuickBooks has one sample customer and the default "Services" item, so the CRM becomes the single source: every CRM invoice is created in QuickBooks with its own **Pay now** link, and payments flow back to the CRM.

Why not one fixed payment link: QuickBooks payment links always carry a fixed amount, so one link can't fit every invoice. An invoice created in QuickBooks gets its own Pay now link for the exact total.

## Steps
1. **Turn on QuickBooks Payments** (card and bank transfer) in QuickBooks if it isn't on: Settings ⚙ → Account and settings → Payments. Without it QuickBooks gives no Pay now link.
2. **Create the app** at https://developer.intuit.com (sign in with the QuickBooks login) → Dashboard → Create an app → QuickBooks Online and Payments → scope **Accounting**.
3. In the app, go to **Production** → Keys and credentials (Intuit asks a short questionnaire for production keys).
   - Add this **Redirect URI**: `https://psancmlklgssvbhbtkeu.supabase.co/functions/v1/qbo/callback`
   - For the privacy policy and terms URLs use https://aircareprohvac.com/privacy-policy-2/ (TODO(owner): a terms page if Intuit requires one).
4. **GitHub** → repository Settings → Secrets and variables → Actions → New repository secret:
   - `QBO_CLIENT_ID` and `QBO_CLIENT_SECRET` (Production keys)
   - `SUPABASE_ACCESS_TOKEN` (supabase.com → your avatar → Account → Access Tokens → Generate)
   - Never paste these in a chat.
5. **Supabase SQL Editor:** run `apps/crm/supabase/migration-v6.sql` (short, one paste).
6. GitHub → Actions → **CRM functions (QuickBooks)** → Run workflow. It deploys the connection to Supabase. It also runs by itself on the next merge.
7. **CRM → Settings → Connect QuickBooks** → sign in → choose the company → back in the CRM it says "connected".
8. Click **Send CRM customers to QuickBooks** once, so both have the same customer list.

## Daily use
- **Invoice** → "Create in QuickBooks + get Pay link" → Text/Email invoice. The customer pays by card or bank in QuickBooks.
- Opening **Invoices** checks QuickBooks and marks paid invoices (and their jobs) paid. "Check payments now" in Settings does the same.
- QuickBooks stays the official books (taxes, P&L). The CRM shows the day-to-day: jobs, follow-ups, revenue by lead source.

## Monthly numbers
- **CRM → Reports:** month-by-month table for the last 12 months, plus "Print last month's report" (PDF). Today shows a banner on the 1st–5th of each month.
- **On the 1st of each month** the daily run adds a monthly report in chat: Roya reads QuickBooks (P&L vs the prior month, unpaid invoices) and Olivia adds leads and calls. Figures stay out of the repo.

## Automatic customer sync (2026-12-11)
Every customer added in the CRM (owner, office, technician or the Housecall Pro import) is created in QuickBooks within a second, matched first by email and then by name so nothing is duplicated. Database trigger `customers_to_qbo` (migration v13) → `qbo` function (`push_customer`, secret header). Customers that came from QuickBooks are skipped. The Settings button "Send CRM customers to QuickBooks" still works as a catch-up.
