# Weekly SEO audit (technical, on-page, off-page)

**Owner request (2026-12-09):** check the site every week for technical SEO, on-page and off-page. Runs **every Monday** in the daily run.
- **Lead:** Elena Brooks (technical + on-page).
- **Off-page:** Hannah Carter (citations, GBP, reviews) and Natalie Foster (backlinks).
- **Approval:** Sophia Reynolds.
- Results go in `marketing/seo/audits/YYYY-MM-DD-weekly.md` and in the Monday report's KPI section.

## 1. Run it
```bash
git fetch origin +seo-data:refs/remotes/origin/seo-data
node scripts/seo-audit.mjs            # live site → marketing/seo/audits/<date>-weekly.md
```

**What the script checks:**
- **Technical:**
  - robots.txt, the sitemap, and that every sitemap URL returns 200
  - HTTP→HTTPS, www and trailing-slash redirects (301)
  - Real 404s
  - Canonicals, and noindex pages inside the sitemap
  - Compression and security headers
  - HTML response time and size
  - Broken internal links, internal redirects and orphan pages
- **On-page:**
  - Title and meta description length and duplicates
  - H1 count
  - JSON-LD parse and presence
  - Image alt and width/height
  - lang, viewport and og:title
  - Thin pages
- **Off-page (repo data):**
  - Citation tracker statuses
  - Backlink pipeline statuses
  - GBP calls and clicks from `gbp/latest.md`

## 2. Add the checks by hand
- **Lighthouse (mobile)** for 4 pages: home, one service page, one area page and the newest post. Use PageSpeed Insights if its quota allows, otherwise Lighthouse with the pre-installed Chromium:
  `CHROME_PATH=/opt/pw-browsers/chromium npx lighthouse <url> --form-factor=mobile --chrome-flags="--headless --no-sandbox"`
  (installed in the scratchpad, never in the repo).
- **Domain Rating:** Ahrefs free DR check. Use Semrush/Ahrefs backlink counts only when a connector actually returns them; never estimate.
- **Reviews:** count and average from the GBP data or the owner's screenshot.
- **Search Console:** Pages report reasons (not indexed) and the Core Web Vitals report, from `gsc/latest.md`.

## 3. Act on it
- **High** issues are fixed the same day (Elena/Chloe).
- **Medium** issues are fixed that week.
- **Low** issues are batched, respecting the 14-day rule for pages changed recently.
- **Off-page tasks** become owner to-dos (citations to submit) and Natalie's outreach list. Each week the report names **the 5 easiest citations or links** for the owner.
- Log page fixes in `page-actions-log.md` like daily fixes.

## 4. Trend
Keep one row per week here:

| Week | Score | High / Med / Low | 200 pages | Broken links | Orphans | Lighthouse home (perf/SEO) | DR | Live citations | Live backlinks |
|---|---|---|---|---|---|---|---|---|---|
| 2026-12-08 | 94 | 0 / 2 / 4 | 158/158 | 0 | 0 | 96 / 100 | 0.1 | 6 + BBB | 0 |
| 2026-12-14 | 94 | 0 / 2 / 5 | 163/163 | 0 | 0 | 95 / 100 | 0.1 | 4 live + BBB renamed | 0 |
| 2026-12-21 | 87 | 0 / 3 / 14 | all OK (live crawl) | 0 | 0 | not measured (PageSpeed API daily quota used up; the session browser is blocked from the live site) | 0.0 | 4 live + BBB renamed | 0 |
| 2026-12-28 | 85 → fixes shipped same day (medium alt text + 13 long metas) | 0 / 3 / 18 | 184/184 | 0 | 0 | not measured (PageSpeed API not run this week) | not checked | 4 live + BBB renamed | 0 |
