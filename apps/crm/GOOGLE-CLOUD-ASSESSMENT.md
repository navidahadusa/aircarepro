# Google Cloud for the CRM? Assessment, 2027-01-01

Owner request (reel shared 2026-12-31). Prepared by Sophia Reynolds with Rachel Morgan.
Nothing was created, enabled, migrated or deployed. The skills `firebase-basics`, `cloud-run-basics` and `gemini-api` are installed as instructions only (`.claude/skills/`).

## What the CRM runs on today
| Part | Runs on | What it does |
|---|---|---|
| The app (office + technician screens, booking page, customer invoice and estimate pages, customer portal) | Static files on **Hostinger**, published by `deploy.yml` with the website | Loads in the browser; no server of our own |
| Database, logins, photos, row-level security | **Supabase** (Pro plan, upgraded by the owner 2026-12-27) | Customers, jobs, invoices, payments, signatures, staff roles |
| Server tasks | **Supabase Edge Functions**: `qbo` (QuickBooks sync and payment links), `push` (phone notifications) | Run only when called |

## 1. Would Firebase, Cloud Run or Gemini help, and where?
| Google product | Verdict | Why |
|---|---|---|
| **Firebase** (customer portal) | **No. Keep Supabase.** | The customer portal, invoice and estimate links, logins and security rules already run on Supabase. Firebase would do the same job a second time, and we'd have to rebuild the database and logins to use it. |
| **Cloud Run** (deploying the app) | **No. Keep Hostinger + Supabase.** | The CRM is a static app. Hostinger serves it, and the two server tasks run as Supabase Edge Functions. Cloud Run only makes sense for a long-running server, and the CRM doesn't have one. |
| **Gemini** (AI features) | **Maybe, as an add-on. No move needed.** | It's the only one of the three that adds something new. It could be called from one new Supabase Edge Function, with nothing else changed. Useful places (none built yet): (a) a technician photographs the equipment nameplate and the model and serial fill in by themselves; (b) the technician's short notes turn into a clean "work performed" paragraph for the invoice, which the tech approves before sending; (c) a draft reply to a new lead, sent only after a person reads it. |

## 2. Cost per month
- **Today:** Supabase Pro is listed at $25 a month plus usage ([Supabase pricing](https://supabase.com/pricing)). Hostinger is the plan the owner already pays for the website. Nothing extra.
- **Firebase / Cloud Run:** not recommended, so no cost. For reference, Cloud Run has a free monthly tier of 2 million requests ([Cloud Run pricing](https://cloud.google.com/run/pricing)), so a small app like ours would probably cost nothing there. We still don't need it.
- **Gemini:** billed per use. Google's official page lists standard Flash pricing from January 1, 2027 at $1.50 per million input tokens and $7.50 per million output tokens ([Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing); check the page before deciding, since prices change). **Estimate, not a quote:** a nameplate photo or a job note is a few thousand tokens at most, so a few hundred uses a month comes to a few dollars. It needs a Google AI Studio API key with billing turned on: a Google account step that only the owner can approve.

## 3. What would have to move or be rebuilt
- **Firebase or Cloud Run:** a full move. The database, the logins of every staff member, photo storage, the two server functions, the QuickBooks connection and the customer links would all have to be rebuilt and tested. High risk, no gain. **Not recommended.**
- **Gemini:** nothing moves. One new Edge Function, one button per feature in the CRM, and the API key stored as a Supabase secret. Customer card data is never sent to it, and no text goes to a customer without a person approving it.

## Update 2027-01-01
The owner approved the two AI helpers ("use it, and let it tidy the sentences"). Built: the `ai` Edge Function (Gemini API through a Google AI Studio key, no Cloud project), a "Read nameplate photo" button in the equipment form, and "Tidy up wording" on the technician notes. Both only suggest: a person checks before anything is saved. The `ai` function is deployed to Supabase (2027-01-01; it refuses anyone who isn't signed-in staff). It turns on once the owner adds the secret `GEMINI_API_KEY` in Supabase → Edge Functions → Secrets (the GitHub deploy workflow is not in use yet: its secrets are not set).

## Recommendation
Keep the current stack (Supabase + Hostinger): it already does the job. If the owner wants AI help in the CRM, start with the **nameplate photo → model and serial** feature through Gemini (or the Claude API, which the team already knows), after the owner approves the API key and billing.
