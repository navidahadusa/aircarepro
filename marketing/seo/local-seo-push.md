# Local SEO push (owner decision 2026-12-18)

The owner approved strengthening the local pages, on top of the daily article (which stays: real keywords, copywriting, human voice). The team works on local SEO on every front: technical, on-page and off-page.

Owners:
- Elena Brooks: lead, on-page and technical.
- Maya Lin: copy.
- Hannah Carter and Natalie Foster: off-page.
- Rachel Morgan: CTAs and tracking.
- Sophia Reynolds: approval.

The work is logged in `marketing/seo/page-actions-log.md` with a 14-day before/after check.

## 1. On-page: 3 local page upgrades a week (Mon, Wed, Fri)
Pages:
- 27 service+city pages (`src/content/local/*.md`)
- 38 area pages (`src/data/areaContent.ts`)

Order: by local Search Console impressions (from the `localQueries` list in `gsc/latest.json`), with towns where we have real jobs first.

Each upgrade:
1. Read that page's real queries in Search Console. Put the main phrase (service + town) in the title, H1 and meta if it isn't already there.
2. Add a **"Recent work in <town>"** section from real jobs only:
   - Use the owner's job details, project pages and job articles, and link them.
   - No customer names, street addresses or prices.
   - If there's no job in that town yet, skip this step. Never invent one.
3. Add 1–2 FAQs written from the page's real queries. FAQ answers in schema must match the visible text.
4. Add internal links to and from the matching service page, area page, related articles and projects.
5. Check the schema, then `npm run check`, build and site-metrics.

Queue (Search Console 2026-12-17, local impressions over 28 days):

| # | Page | Impr. | Avg pos. | Real job there |
|---|---|---|---|---|
| ✓ 2026-12-18 | /furnace-repair-skokie/ | (winter intent) | | Blower motor Dec 2026, water heater project |
| ✓ 2026-12-18 | /ac-repair-skokie/ | 143 | 55.0 | Skokie jobs (link) |
| ✓ 2026-12-21 | /hvac-andersonville-edgewater/ | 79 | 52.7 | Radiator flush Dec 2026 (title/H1 "24-Hour HVAC Service in Edgewater", Recent work, FAQ) |
| ✓ 2026-12-23 | /hvac-portage-park/ | 1,066 | 68.4 | none yet (title/H1 "24/7 Furnace, Heating & AC Repair in Portage Park", 24/7 section, AC tune-up FAQ; Rogers Park queries also land here) |
| ✓ 2026-12-25 | /hvac-rogers-park/ | (Rogers Park queries spread over 8 pages) | 18–70 | none yet (title/H1/meta lead with "Furnace Repair & Maintenance in Rogers Park", furnace maintenance FAQ) |
| 4 | /ac-repair-arlington-heights/ | 142 | 60.2 | none yet |
| 5 | /hvac-west-town/ | 140 | 74.0 | none yet |
| 6 | /ac-repair-schaumburg/ | 99 | 72.4 | none yet |
| 7 | /hvac-lakeview/ | 57 | 59.8 | none yet |
| 8 | /hvac-lincolnwood/ (area) | | | Boiler repipe, gas valve, SpacePak |
| 9 | /hvac-lincoln-park/ | | | AC installation project |
| 10 | /hvac-norridge/ | | | Zoning project |

## 2. Technical (Monday, in the weekly audit)
- `node scripts/seo-audit.mjs` plus Lighthouse mobile. High issues are fixed the same day.
- Every Monday also check:
  - Index status of the local pages
  - The sitemap
  - Canonicals
  - Redirects from the old WordPress URLs
  - Core Web Vitals on the local template
- Verification: the owner's Search Console meta tag stays in `BaseLayout` (2026-12-18).

## 3. Off-page (weekly)
- **Hannah Carter:**
  - 5 citations a week. The owner submits them, using `marketing/citations/directory-rollout-2026-11.md`.
  - NAP must match `business.ts` exactly.
  - Local chambers first: Andersonville, Edgewater, Skokie, Lincolnwood.
- **Natalie Foster:** 1 local link opportunity a week (chambers, community groups, the Illinois heating-help guide outreach).
- **Google Business Profile:**
  - A post every 2 days during the test.
  - A real job photo whenever the owner sends one.
  - Same-day review replies.
  - A review request after every finished job (the CRM sends it automatically, with a 3-day reminder).

## 4. Measuring
Every Monday, in the report:
- Local query impressions and average position for the queue pages (before vs. now)
- GBP calls and website clicks
- Branded searches

No estimates. Leads from the site show up in GA4 only after the owner adds the GTM custom-event tag.
