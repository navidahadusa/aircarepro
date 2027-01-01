# Marketing skills audit: 2026-12-31

Owner request (reel shared 2026-12-30). Skills used: `mk-seo-audit`, `mk-ai-seo`, `mk-cro`, `mk-analytics` (coreyhaines31/marketingskills, reviewed and installed today), plus the team's own data: Search Console and GA4 from `seo-data` (2026-12-30) and the live site.
Team: Elena Brooks (SEO, AI SEO), Rachel Morgan (CRO, analytics), Sophia Reynolds (sign-off). No facts, services or service areas were changed (owner 2026-12-30/31).

## 1. SEO: why the site doesn't rank yet for furnace/boiler repair in our area

**Numbers (Search Console, 28 days to 2026-12-27):** 28 clicks (previous 28 days: 1), 9,251 impressions, CTR 0.3%, average position 41.3 (previous: 54.5). Indexing is healthy: the sitemap has 186 URLs, and every key page checked is "Submitted and indexed" except one (below).

| # | Finding | Why it holds us back | Action | Owner |
|---|---|---|---|---|
| 1 | **The site is young in Google's eyes.** Positions rose from 54 to 41 in a month. The service and area pages sit at 40–70 for "furnace repair <town>" and "boiler repair <town>". | Local pages rank on top of the GBP, reviews and links. A two-month-old domain with few links starts on page 3–5. | Keep the plan: 3 area-page upgrades a week, a real project page per job, daily articles. Movement is measured in the weekly scorecard. | Elena |
| 2 | **Few referring domains.** Directories submitted by the owner don't all show as links yet, and many directory links are nofollow. | Links from local sites (chambers, suppliers, local press) are what move area pages from position 40 to 10. | This week's 5 easiest citations and links (Monday audit). Comfortmaker dealer locator, the BBB website field and chamber listings come first. | Natalie / Hannah |
| 3 | **`/ac-repair-chicago/` is still listed as "Excluded by noindex"** (Google's last crawl was 2026-11-18). The live page has no noindex today. | Google hasn't recrawled it since the fix. | **Owner:** Search Console → URL inspection → `https://aircareprohvac.com/ac-repair-chicago/` → Request indexing. | Owner |
| 4 | **Some impressions come from the wrong page.** For example, "ac contractor rogers park" shows `/hvac-irving-park/`, `/hvac-norwood-park/` and others besides `/hvac-rogers-park/`. | Google is unsure which page answers the query, so none of them rank well. | Each area page gets its own real jobs, reviews and FAQs (the Mon/Wed/Fri queue). Internal links go to the matching town page with the town's name in the link text. | Elena |
| 5 | **Pages on page 1 that get no clicks:** "thermostat says heat on but no heat" (position 9.3, 322 impressions, 0 clicks) and "emergency heat not working" (7.6, 580 impressions, 2 clicks). | The title and description don't win the click. | Rewrite both titles and metas (in tomorrow's daily data fixes, logged in `page-actions-log.md`). | Elena / Maya |

## 2. AI SEO: what ChatGPT, Perplexity and others need before they recommend us

Checked with `mk-ai-seo/scripts/check-ai-crawlers.mjs --probe` on the live site.

| Check | Result |
|---|---|
| robots.txt | One `User-agent: *` / `Allow: /` rule. Every AI search, user-fetch and training bot is allowed. Good. |
| Live fetch as OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User, Claude-SearchBot, Claude-User, Googlebot | HTTP 200 (ok) |
| **Fetch as Bingbot** | **HTTP 403 (blocked at the server)**, even though robots.txt allows it. ChatGPT search and Copilot rely heavily on Bing's index. |
| Fetch as GPTBot and meta-externalagent | HTTP 429 (rate limited by the host) |
| `/llms.txt` | Present (200) |
| Structured data | `HVACBusiness` with one `@id`, phone, license, areas served and `sameAs` (GBP, Yelp, BBB, Facebook). FAQ schema matches the visible text. 0 JSON-LD errors. |

**Biggest gap: the Bingbot 403.** It may only block fake Bingbot requests (the test can't prove a request came from Microsoft), but it has to be checked. **Owner (or a helper):** Bing Webmaster Tools → URL Inspection → `https://aircareprohvac.com/` → "Live URL". If Bing can't fetch it, turn off bot protection for Bingbot in Hostinger (hPanel → Security), or ask Hostinger support to allow verified Bingbot. If Bing Webmaster Tools isn't set up yet, import the site from Search Console there (free, 5 minutes).

Other AI gaps (no code change needed):
- **Third-party consensus.** AI answers repeat what several sources say about a business. Google shows 57 reviews at 5.0, but Yelp shows no rating because both Yelp reviews are "not recommended". More real Google reviews and local mentions (chamber listings, Block Club Chicago, Nextdoor) are what get us named.
- **Same facts everywhere:** name, phone, 24/7, license number and service area match on the site, GBP, Yelp and BBB (checked 2026-12-30). Keep every new listing identical (`marketing/citations/nap-standard.md`).

## 3. CRO: why visitors don't call

**GA4, 28 days to 2026-12-29:** 119 sessions, 94 users, 40 engaged sessions, **0 call, text or booking clicks recorded**, 2 review-link clicks. Channels: Direct 72, Organic 39, Social 4, AI Assistant 2, Paid 1.

- **Traffic is still too small to judge conversion.** Only 39 organic visits arrived in 28 days. A typical local-service site converts a few percent of visitors, so at this traffic zero calls is not yet proof that the pages fail. The first fix is more qualified visitors (sections 1 and 2).
- **Most calls come from Google Business Profile, not the site.** GBP calls don't pass through the website, so they never appear in GA4. Compare GBP's "Calls" figure in `gbp/latest.md` with the CRM, not with GA4.
- **The 72 "Direct" sessions** are likely the team, the owner and bots. Their engagement is low, which drags the averages down.

Quick wins (look only, done or in design pass 2):
1. On phones, the red emergency strip and the green holiday strip together push the headline down. The holiday strip turns itself off after Jan 5. Design pass 2 makes the mobile strips more compact.
2. The hero shows Call, Text and Book above the fold, plus rating, license and NATE (live since 2026-12-30).
3. The sticky mobile bar (Call, Text, Book) is on every page.
4. The instant price page has 8 landing sessions and is the best pre-sale page. It's linked from the menu ("Instant Quote").

## 4. Analytics: is GA4 installed and are call clicks tracked?

**Yes, both work.** Checked on the live site and in the published GTM container (`GTM-K3PBQCR9`):
- GTM loads on every page. GA4 `G-J25SG73ES5` runs inside it.
- Every `tel:`, `sms:` and booking link has `data-track` plus `data-placement`: 11 call links, 4 text links and 5 booking links on the homepage alone.
- The container has a GA4 event tag with the measurement ID `G-J25SG73ES5`. Its trigger is a custom event matching `click_to_call|click_to_sms|click_book_online|click_review_link|click_form_link`, and it sends the `placement` parameter. So call, text and booking clicks are forwarded to GA4.
- GA4 recorded `click_review_link` twice in 28 days, which shows the pipeline works end to end. The zero for `click_to_call` means no one tapped Call on the site in that period. It is not a tracking failure.
- **Owner step still open:** once `click_to_call`, `click_to_sms` and `click_book_online` have each happened at least once, mark them as key events (GA4 Admin → Data display → Events → star). They only appear in that list after they first happen. To create them early: Admin → Key events → New key event → type the name.
- Google Ads conversions (`click_to_call` and `click_book_online`) are wired through `gtag` in production (`src/lib/tracking.ts`).

## Fixed today
- All water heater mentions removed from the site (owner request), with 301 redirects for the two removed URLs.
- This report, and the marketing and design skills installed and documented (`.claude/skills/README.md`).

## Owner to-do (in order)
1. ~~Search Console: request indexing for `/ac-repair-chicago/`.~~ Done by the owner 2026-12-31.
2. Bing Webmaster Tools: live-test the homepage. If it's blocked, ask Hostinger to allow verified Bingbot.
3. GA4: create the three key events (`click_to_call`, `click_to_sms`, `click_book_online`).
4. Keep asking every happy customer for a Google review (never for Yelp).

## Update 2027-01-01: Bingbot 403 closed
The owner checked Bing Webmaster Tools. URL Inspection for `https://aircareprohvac.com/` shows **Indexed successfully, no SEO/GEO issues, JSON-LD found**; indexing requested again. Bing search performance (about 6 weeks): 43 impressions, 0 clicks. The 403 in our probe came from a spoofed Bingbot user agent, not from real Bingbot. Bing's one recommendation: not enough inbound links from high-quality domains (same gap as Google; citations and local links plan).
