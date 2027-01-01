# Citations tracker: CHICAGO AIRCARE PRO

Owner: **Hannah Carter, Local Citations & NAP Specialist** · Reports to Sophia Reynolds
Rows: `citations/citation-tracker.csv` · Rules: `citations/nap-standard.md` · Code: `business.rebrand` in `src/data/business.ts`

## Rebrand status (updated 2026-11-19)
| Item | Status |
|---|---|
| Legal rebrand **Shad Heating and Cooling LLC → CHICAGO AIRCARE PRO** | ✅ **Approved** |
| Google Business Profile name update | ✅ **Live 2026-11-20** → `sameAs`: https://www.google.com/maps?cid=18088581127472759753 |
| Yelp name update | ✅ **New page live**: https://www.yelp.com/biz/chicago-aircare-pro-chicago-2 (URL from the owner 2026-11-23) · old Shad page **merged** (owner, by phone with Yelp, 2026-11-24) |
| BBB name update (business name / DBA on the accredited profile) | ✅ **Live 2026-12-05** as CHICAGO AIRCARE PRO (BBB ID 1000136232) |
| Housecall Pro public booking name (still "Shad Heating and Cooling") | ⏳ Pending: owner can change it in HCP settings |
| `sameAs` / review links for GBP, Yelp, BBB | ✅ GBP · ✅ Yelp (2026-11-23) · ✅ BBB (2026-12-05) |
| New citations (Bing, Apple, Nextdoor, aggregators, directories) | 🔒 **Blocked** until all three existing listings show the new name |

**Why we wait:** if new directories go live while Google, Yelp and BBB still show the old name, the aggregators spread two competing names, which is the NAP inconsistency that suppresses local rankings. Rename the core three first, then roll out.

## Canonical NAP (use exactly)
```
CHICAGO AIRCARE PRO
Chicago, IL   (service-area business, street address hidden)
(773) 644-8227
https://aircareprohvac.com
```
Email info@aircareprohvac.com · City of Chicago License #3065598 · Open 24/7
Former names to retire everywhere: `Shad Heating and Cooling LLC`, `Shad Heating and Cooling`

## Step 1: Rename the existing listings (owner actions, Hannah prepared)
| Listing | What to change | Proof the platform may ask for | When live → |
|---|---|---|---|
| **Google Business Profile** | Business name → `CHICAGO AIRCARE PRO` (no added keywords). Confirm phone (773) 644-8227, website, 24/7 hours, service areas, categories (*HVAC contractor* primary) | Updated business registration / assumed-name filing, license, branded signage or vehicle photos, invoice with the new name | Send the profile/share URL → added to `sameAs` + `reviewProfiles` |
| **Yelp** | Business name → `CHICAGO AIRCARE PRO` via biz.yelp.com (name changes may go to Yelp support for review) | Registration documents, website showing the new name | Send the `yelp.com/biz/...` URL |
| **BBB** | Update the accredited profile's business name (keep the legal entity record accurate) | Updated registration with the state | Send the `bbb.org/us/il/chicago/profile/...` URL; we'll add the seal link on the site |
| Facebook | Page name matches; "Call now" button; service area | n/a | Already in `sameAs` |
| Housecall Pro | Public business name → CHICAGO AIRCARE PRO (booking URL slug may stay) | n/a | Reply when done |

**Audit checklist for each renamed listing:** exact name · phone (773) 644-8227 · website https://aircareprohvac.com (GBP with `?utm_source=google&utm_medium=organic&utm_campaign=gbp`) · hours 24/7 · address hidden (service area) · categories · description from `nap-standard.md` · photos · no duplicate listings under the old name.

## Step 2: Rollout queue (starts when Step 1 is complete)
| # | Directory | Why |
|---|---|---|
| 1 | Bing Places | Imports from GBP; feeds Bing, Copilot and ChatGPT search. **Created via GBP import and verified 2026-11-22; publishing in 7–12 days (~Dec 1–4)**. 2027-01-01: owner requested a new PIN; Bing is mailing it as a postcard to the verification address. Enter the PIN in Bing Places when it arrives. |
| 2 | Apple Business Connect | Apple Maps and Siri. **Owner files right after Yelp is live** (2026-11-22). Kit: `citations/apple-business-connect-kit.md` |
| 3 | Nextdoor Business | Neighborhood referrals (Edgewater, Lincoln Square, Evanston) |
| 4 | Comfortmaker dealer locator | Confirmed dealer: high-trust, relevant |
| 5 | Data Axle · Neustar Localeze · Foursquare | Aggregators that push the new name to hundreds of sites |
| 6 | Angi / HomeAdvisor · Thumbtack · Houzz · Porch | Home-services directories |
| 7 | Andersonville and Edgewater chambers | Local citation + backlink (with Natalie Foster) |
| 8 | ComEd / Peoples Gas / North Shore Gas / Nicor Gas contractor lists | Rebate-shopper referrals |

## Step 3: Clean-up (after rollout)
- [ ] Search for listings under "Shad Heating and Cooling" (Google, Yelp, BBB, Facebook, aggregators). Request merges or name updates.
- [ ] Live WordPress site: merge the two LocalBusiness schema blocks into one (`CHICAGO AIRCARE PRO`, `+17736448227`, valid 24/7 hours) and add `sameAs`.
- [ ] Remove "Operated by Shad Heating and Cooling LLC" from the live site footer once the legal paperwork is final.

## Already done in this repo
- `business.ts`: `legalName: CHICAGO AIRCARE PRO`, `formerNames`, `rebrand` status object, `reviewProfiles` placeholders (render without links until the URLs arrive).
- The site footer and schema show **CHICAGO AIRCARE PRO** only. The former name appears nowhere on the site.

## Old-name cleanup ("Shad" still showing), checked 2026-11-20 (Hannah Carter)
- **Website:** clean. The only "Shad" left is the **Housecall Pro booking URL slug** (`book.housecallpro.com/book/Shad-Heating-and-Cooling/…`), and the HCP booking page itself shows the old name to customers. **Fix:** rename the company in Housecall Pro (Settings → Company profile / Online booking), then send the new booking link; it's changed once in `business.bookingUrl` and updates all 137 pages.
- **Web search** (2026-11-20): no indexed third-party listings found for "Shad Heating and Cooling" + Chicago or + the phone number. The old name isn't widely syndicated, which keeps the cleanup small.
- **Where it can still appear:** Google Search/Maps caches (update within days to a few weeks after the approved rename) · Apple Maps (claim at Apple Business Connect, after Yelp/BBB) · Bing Places (re-import from GBP) · BBB (pending) · Housecall Pro texts/invoices/estimates · Facebook page name · business cards, van, invoices.
- **Owner:** send screenshots of any place that still shows "Shad"; Hannah adds each one here with the fix.

### Old site deleted (owner, 2026-11-21): erase remaining traces
- **Check (Sophia):** aircareprohvac.com is fully up after the deletion (all key pages 200; WordPress paths blocked). A web search for the old domain returned no pages from it, only unrelated, similarly named companies in other cities.
- **Old domain (shadheatingandcooling.com):** keep it registered and set a **permanent (301) redirect to https://aircareprohvac.com** (Hostinger → Domains → Redirect) for at least a year. If it expires, anyone can buy it and pose as the old company. A redirect shows no old name; visitors land on the new site.
- **Google:** any old URL still in results → **Remove outdated content** tool (search.google.com/search-console/remove-outdated-content). Pages that no longer exist drop out of Google on their own within weeks.
- **Bing:** Bing Webmaster Tools → Content Removal tool.
- **Wayback Machine (archive.org):** the owner can email info@archive.org from a domain email, or with proof of ownership, asking to exclude the old domain.
- **Where the old name really still lives:** Housecall Pro (name + booking link), LSA profile, BBB (pending), Facebook page name. Fixing these matters more than the deleted site.

- **2026-11-22:** owner renamed the company in **Housecall Pro**. Next: the new booking link (Online booking → copy link) → update `business.bookingUrl` once (all pages).
- **2026-11-22:** new Housecall Pro booking link live in `business.bookingUrl` (orgName CHICAGO-AIRCARE-PRO, same token). The site no longer contains the old name anywhere.

## Service-area log
- **2026-11-28:** owner added Lincolnwood, Niles, Park Ridge and Morton Grove to the website (`/hvac-<town>/`, PR #39) **and to the Google Business Profile service area** (owner confirmed in chat). Next: add the same towns on Yelp, Bing Places, Thumbtack and Facebook when each profile is edited.

## NAP problem found (owner screenshot, Google AI answer, 2026-11-29)
Google's AI answer for "chicago aircare pro" cites **Yelp** and **MapQuest**. It shows:
- **Wrong phone:** (773) 644-3493 instead of (773) 644-8227. That number sits in a Bandwidth.com block, which is typical of call-tracking numbers. The most likely source is Yelp Ads call tracking showing on the Yelp page.
- **A street address** is displayed. The rule is a hidden address (service-area business).
- **"Air duct cleaning"** is listed as a service, but we don't sell duct cleaning. It probably comes from a Yelp category.

Our own site, schema and llms.txt are clean (checked 2026-11-29). MapQuest copies data from Yelp and data aggregators.

**Fixes (owner, in Yelp for Business):**
1. Business info → phone (773) 644-8227.
2. Yelp Ads → Settings → turn **call tracking OFF** if available. Otherwise ask Yelp to show the main number.
3. Hide the address (service-area business).
4. Remove the "Air Duct Cleaning" category or service.

Then MapQuest: claim the listing or wait for the Yelp update. Recheck the Google AI answer in 1–2 weeks. Status: **fixed by the owner 2026-11-30** (AI answer recheck due 2026-12-14).
- 2026-11-30: **owner confirmed: Yelp phone corrected to (773) 644-8227, "duct cleaning" removed, MapQuest fixed, LinkedIn name corrected.** Google's AI answer and data aggregators can take days to weeks to pick it up; Elena rechecks on 2026-12-14.
- 2026-11-29: the owner **doesn't recognize** (773) 644-3493. Next step: call it from another phone. If it rings the owner's phone, it's a forwarding/tracking number (Yelp Ads). If someone else answers, a wrong number was attached to our listing; report it to Yelp support.

### Yelp profile check (owner via browser agent, 2026-12-30)
- Done and live: logo centered, all 6 projects added (105 photos), name/website/description/services/highlights corrected, messages and Request a Quote on (response: 10 min, 100%), no duplicate or old Shad page, owner is the only user, street address hidden.
- **Phone:** Yelp shows its own call-tracking number (773) 644-3493 on the public page (Yelp ads are running). The real number (773) 644-8227 is on the account. Calls forward to us. If ads stop, check that the public number goes back to (773) 644-8227. Never copy the Yelp tracking number into any other listing or the site.
- Not possible on free Yelp: saved reply templates, a booking link on the button, keyword and spend detail for the ads.
- **Reviews:** the 2 five-star reviews (Nov 23 and 24) are "not recommended" by Yelp's automatic software, so the page shows no rating. Nothing to do on Yelp: never ask for Yelp reviews. Real customers who find us on Yelp will add reviews over time.
- Running from now on: leads every 15 min, reviews and report Mondays, refresh on the 1st (`marketing/citations/yelp-muse-prompts.md`).

- **2026-12-31:** the Dec 16 GBP post about the Skokie water heater job was deleted at the owner's request (no water heater content anywhere). Checked: the API now returns "not found" for it. Hannah Carter.
