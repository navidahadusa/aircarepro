# GBP audit + competitor comparison: 2026-12-02 (Hannah Carter, Elena Brooks)

Sources: our GBP API snapshot (`seo-data:gbp/latest.md`) and OpenSEO Google Maps results (live, 2026-12-02) for "furnace repair" from Lincoln Square (41.9688, -87.6890) and from our own map pin (41.9337, -87.8795).

## Our profile today
| Item | Ours |
|---|---|
| Name / phone / website | CHICAGO AIRCARE PRO · (773) 644-8227 · site with GBP UTM ✅ |
| Primary category | HVAC contractor |
| Additional categories | Air conditioning contractor, Air conditioning repair service, Furnace repair service, Heating contractor, **Service establishment** |
| Reviews | **56, average 5.0** (55× 5-star, 1× 4-star), all of the last 50 answered |
| Photos | 177 |
| Hours | Open 24 hours, 7 days |
| Booking button | Housecall Pro ✅ |
| Description | Present (good, written earlier); refreshed version ready in `marketing/gbp/profile.json` |
| Topics Google pulls from reviews | friendly technician 8, fair pricing 7, efficient work 6, furnace repair 4, AC installation 3 |
| Map pin | 41.9337, -87.8795 (near Schiller Park / O'Hare, west of the city), from the hidden verification address |

## Where we rank
- "furnace repair" from **Lincoln Square**: **not in the top 20**. Top 3: Oasis (4.9, **1,562** reviews), an unbranded "HVAC Services" listing (6 reviews, sits 0.1 mi from the search point), Guardian (4.8, **1,273**).
- "furnace repair" from **our own pin**: **not in the top 20** either. Top: Bauman (55 reviews, 0.8 mi away), Freedom (4.9, **2,198**), Casa (201), Precision Today (720).

## What the leaders have that we don't
1. **Review volume.** The top Chicago listings have 120 to 2,200 reviews. We have 56. This is the biggest gap. A steady review ask after every job (`marketing/reviews/review-playbook.md`, `/review/` page and QR) matters more than any other profile setting.
2. **Proximity.** Map results lean hard on distance from the searcher. Our pin sits west of the city, far from the North Side neighborhoods we target. We can't move it without re-verification (owner decision only). The fix is to win on relevance and reviews instead.
3. **Categories.** Leaders use the same core set we have. Some add "Boiler supplier" or "Radiator repair service". Our "**Service establishment**" is a generic filler category that adds nothing. **Owner OK needed** to remove it (categories are owner-only).
4. **Posts.** Several leaders post weekly. We now post every 3 days, through the API starting Dec 6.
5. **Services list.** Fourteen services with descriptions are ready to add (`marketing/gbp/profile.json`), each naming the problem people search for.
6. **Photos.** We have 177, more than most leaders (Oasis 225, Guardian 166). Keep adding one real job photo a day.

## Team actions (no owner OK needed, owner rule 2026-11-28/12-02)
- Refresh the description (727/750 characters, no phone or links) and add the 14 services: `profile.json` → `gbp-manage.yml` mode `profile`.
- Posts every 3 days via API from Dec 6 (`gbp-post-drafts.md` → `gbp-manage.yml`, daily 8:40 AM Chicago).
- Daily real job photo from `marketing/gbp/queue/photos.json` (first: the thermostat module, Dec 3).
- Full review audit with reply text → rewrite older replies with service + town naturally (`replies.json`), samples to the owner first.

## Needs the owner's OK
- Remove the "Service establishment" category; consider "Boiler supplier" only if the company sells boilers directly (it installs them).
- Opening date (year founded) for the profile.
