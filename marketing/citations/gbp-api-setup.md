# Google Business Profile API setup (owner, once) · Hannah Carter + Rachel Morgan

Free. Gives the team a daily read-only report: calls from the profile, website clicks, direction requests, Maps/Search views, the search keywords that showed the profile, and reviews (with "needs a reply" flags). Output: `seo-data` branch → `gbp/latest.md`.

## Status
- **2026-12-02: CONNECTED.** All 4 APIs enabled, OAuth app published (In production), client created, the 3 GitHub secrets set (Client ID corrected once after an `invalid_client` error). First snapshot on `seo-data` → `gbp/latest.md`: 56 reviews, average 5, 0 unanswered of the last 50; 28-day calls from profile 4, website clicks 7. Next: build the posting/reply script (team posts every 3 days through the API, owner rule).
- **2026-12-01: APPROVED by Google** for project `952241976468` (default quota 300 QPM). Next: owner does Step 2 → 5 below. Policy reminder from Google: no public statements suggesting a Google partnership or endorsement.
- **2026-11-28:** owner restarted the setup and **submitted the API access request** (Application for Basic API Access) for CHICAGO AIRCARE PRO (Verified, service-area business).
  - Google Cloud project: **My First Project** (number `952241976468`) on the Google account that manages the Business Profile. This is a different project from the Search Console one (`aircarepro-data`, other account); that's fine.
  - Support case ID **1-7727000041480**. Google says review takes about 7–10 business days. **Submit only one request** (duplicates slow it down).
  - Next, after approval: Step 2 (enable APIs in My First Project) → Step 3 → Step 4 → Step 5. No payment or free-trial prepayment is needed for any step; ignore the Cloud "prepayment" banner.

**Use after approval (owner decision 2026-11-28, replaces the read-only rule):** the owner wants the team to use full access: reply to every review and rewrite older replies (rules in `marketing/reviews/review-playbook.md`), publish a post **every 3 days** (owner 2026-11-30) (`marketing/content/gbp-post-drafts.md`), and add **one new real job photo per day** when the owner has sent new photos. Also a **full profile audit** (description, services, attributes, everything): `marketing/citations/gbp-profile-audit.md`. Never: change the business name, phone, address, categories, hours or service area, delete reviews or photos, or upload stock or repeated photos, without the owner's explicit OK.

**Earlier read-only rule (superseded):** Google offers only one GBP permission (`business.manage`), which could also edit. The team uses it for reports only. Any profile edit or post needs the owner's explicit OK in a conversation.

## Step 1: Request API access (Google must approve; can take several days)
1. Google Cloud console → the same project as Search Console (`aircarepro-data`) → **Dashboard**: copy the **Project number**.
2. Open the GBP API access request form: https://developers.google.com/my-business/content/prereqs → "Request access to the API" → fill it in with the business email that manages the profile, the project number, and the reason "Reporting for our own business profile (performance and reviews)".
3. Wait for Google's approval email. Until then the APIs answer with quota 0 / 403, and the daily report says so.

## Step 2: Enable the APIs (APIs & Services → Library → Enable)
- My Business Account Management API
- My Business Business Information API
- Business Profile Performance API
- Google My Business API (for reviews; it appears after approval)

## Step 3: OAuth client (browser only, no code)
1. APIs & Services → **OAuth consent screen** → External → app name `Aircare reports` → your email → Save. Then **Publish app → In production**. (In "Testing", Google expires the login after 7 days. An unverified production app for your own account is fine; you'll see a "Google hasn't verified this app" warning: Advanced → Continue.)
2. APIs & Services → **Credentials → Create credentials → OAuth client ID** → type **Web application** → under *Authorized redirect URIs* add `https://developers.google.com/oauthplayground` → Create. Keep the **Client ID** and **Client secret** window open.

## Step 4: Refresh token (OAuth Playground)
1. Open https://developers.google.com/oauthplayground → ⚙️ (top right) → tick **Use your own OAuth credentials** → paste the Client ID and Client secret.
2. Left box "Input your own scopes": `https://www.googleapis.com/auth/business.manage` → **Authorize APIs** → sign in with the Google account that **manages the Business Profile** → Allow.
3. Click **Exchange authorization code for tokens** → copy the **Refresh token**.

## Step 5: GitHub secrets (never paste them in chat)
GitHub → Settings → Secrets and variables → Actions → New repository secret, three times:
- `GBP_OAUTH_CLIENT_ID`
- `GBP_OAUTH_CLIENT_SECRET`
- `GBP_REFRESH_TOKEN`

Then tell Sophia "GBP done". She runs the workflow and reports the first numbers.

## Notes
- The profile is found automatically (optional repo variable `GBP_LOCATION`).
- Rebrand: the report shows the profile's current name and its Maps link. `sameAs` in `business.ts` stays TODO until the name shows **CHICAGO AIRCARE PRO** and the owner confirms the URL.
