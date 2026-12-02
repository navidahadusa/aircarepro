# Google Ads review: 2026-12-02 (Grace Whitman, Lauren Hayes; approved by Sophia Reynolds)

Account: "Shad Hvac" (637-538-5691), read through Windsor (connected 2026-12-02). Period: last 90 days. Read-only: nothing was changed.

## Campaigns
| Campaign | Status | Type | Spend | Clicks | Avg CPC | Conversions | Cost/conv. | Impr. share |
|---|---|---|---|---|---|---|---|---|
| Local Services (system generated) | Enabled | LSA | $739.76 | 142 | n/a (pay per lead) | 7 | ≈ $106 | n/a |
| Shad HVAC, High Value Search, Chicago | **Paused** (ran Sep 2–13 only) | Search, Maximize conversions | $846.67 | 45 | **$18.81** | 7 | ≈ $121 | 14.6% |

- LSA charged leads came about 1 to 2 a week, at $104 to $122 each (Oct 19, Oct 31, Nov 2, Nov 8, Nov 14, Nov 25). That matches the owner's report that most leads were low quality (see `lsa-leads-2026-11-29.md`).
- The Search campaign spent $847 in 12 days, then was paused.

## What went wrong in Search (search terms that cost money)
| Problem | Examples | Cost |
|---|---|---|
| **Competitor names** | four season heating and cooling ($47.27 + $21.50), five star hvac services ($47.41), polar heating & ac orland park ($14.20), airko heating, abc air conditioning, heat cool chicago | ≈ $154 |
| **Wrong cities** | furnace repair tampa, furnace repair vancouver, orland park | ≈ $23 |
| **DIY / small appliances** | how can i fix my air conditioner, portable air con repairs, window air conditioner not as cold | ≈ $17 |
| Good intent | best home air conditioner repair near me (converted) | $18.84 |

Only 14 search terms with cost are visible (Google hides low-volume terms), but more than 80% of the visible spend went to searches that weren't ours. Broad match plus "Maximize conversions" with no conversion history let Google buy competitor-brand and out-of-area clicks at $18.81 a click.

## Recommendations (each needs the owner's OK; no spend changes without it)
1. **Keep Search paused for now.** Restart only with the fixes below, at a small daily cap the owner picks.
2. **Negative keywords** (ready to paste, at campaign level):
   `four season`, `four seasons`, `five star`, `polar`, `airko`, `abc`, `heat cool`, `tampa`, `vancouver`, `orland park`, `how to`, `how can i`, `diy`, `fix my`, `portable`, `window air conditioner`, `window ac`, `car`, `auto`, `jobs`, `salary`, `training`, `school`, `parts`, `home depot`, `lowes`.
   Plus a competitor-name list kept up to date from each week's search terms.
3. **Match types:** phrase and exact only, built on our real lead terms: "furnace repair", "no heat", "boiler repair", "furnace not working", "emergency hvac", plus the service-area city names.
4. **Location:** target people *in* the service areas only ("Presence"), not people "interested in" them.
5. **Bidding:** start with Maximize clicks and a CPC cap, or manual CPC. Switch to Maximize conversions only after about 15–30 real conversions are recorded.
6. **Conversions:** the Google Ads tag (AW-17854617709) went live on the site 2026-12-02 and records booking, call and text clicks. Also add Google's call-from-ad conversion (call assets) so phone leads count.
7. **Landing pages:** send ads to the matching service page (/furnace-repair/, /boiler-repair/, /emergency-hvac/), not the homepage.
8. **LSA:** keep rating every lead, and dispute or report spam inside the lead (see `lsa-leads-2026-11-29.md`). Consider turning off maintenance job types in winter.

## Update (owner 2026-12-02): Shad is gone; work on the new Aircare campaigns
Campaigns now: "Aircare pro search" (Search, paused, $50/day, Maximize conversions), "aircare pro max" (Performance Max, paused, $25/day, Maximize conversion value), LSA (enabled, $107.14/day budget). "Shad HVAC | High Value Search" is paused; the two other Shad campaigns are already removed. The API has no delete, so the owner removes the last Shad campaign in the Google Ads UI. Owner location rule: **no further south than downtown**.

Done by Grace Whitman (campaigns still paused, no spend):
- **Aircare pro search:**
  - Added 36 campaign negatives: competitors, other cities including Naperville (south), DIY, window/portable, jobs, parts, commercial.
  - Paused the 25 broad keywords, which included competitor-style terms ("comfort/quality/care/air care heating and cooling", "best heating and cooling", "furnace guys").
  - Added 28 phrase/exact lead keywords (furnace/boiler/heating repair, no heat, emergency, replacement, plus city terms), paused until launch.

Blocked / needs the owner:
- **EU political ads question:** Google refuses location and settings changes until each campaign answers "Does this campaign have EU political ads?" (answer: No). This is a one-time click in the UI per campaign. After that, the team sets the location: Loop and north (ZIPs 60601–60661 north of Roosevelt), North/Northwest/West Side ZIPs, Evanston, Skokie, Wilmette, Lincolnwood, Niles, Morton Grove, Park Ridge, Des Plaines, Highland Park, Arlington Heights, Schaumburg. The team also sets "Presence" only.
- **Bidding** (Google treats this as a change that can raise spend, so it needs the owner's OK): PMax from Maximize conversion **value** (wrong for leads with no values) to Maximize conversions. Search to Maximize clicks with a CPC cap until conversions build up.
- **Budgets:** Search $50 + PMax $25 a day, plus LSA $107/day, is far above the $1,000/month plan. The owner should pick the split.
- **PMax images:** both are Google "free stock image". Replace them with the owner's real job photos (house rule: no stock photos). Ad strength: Poor.
- **Search ads:** no responsive search ad is visible in the data yet. Create one with 15 headlines and 4 descriptions after the EU confirmation.
