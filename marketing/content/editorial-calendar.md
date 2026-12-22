# Editorial calendar & daily publishing program

Owner: **Maya Lin, HVAC Content Strategist** · Structure and links: **Elena Brooks** · CTAs: **Rachel Morgan** · GBP mirror posts: **Hannah Carter** · Final approval: **Sophia Reynolds** · Publishing: the owner merges to `main`.

## Cadence (Sophia's decision, 2026-11-19)
The owner wants daily posting. The team advised against a brand-new long-form post every day: with one writer and limited real job details, that produces thin, overlapping posts, and Google demotes those. So **something publishes every day**:

| Day | Website | Google Business Profile |
|---|---|---|
| Mon | **New** guide (900–1,500 words) | Draft post mirroring Monday's guide |
| Tue | **Refresh** a migrated post (update facts, add FAQ, add internal links) | Tip post |
| Wed | **New** post (seasonal / single-question answer) | Draft post |
| Thu | **Refresh** a migrated post | Tip post |
| Fri | **New** post (area-specific or job story when the owner supplies details) | Draft post |
| Sat–Sun | — | Seasonal reminder / Comfort Club post |

After 8 weeks, Elena reviews Search Console. If impressions and clicks are growing and quality holds, we can add more new posts.

## Rules for every post
- Follow `post-template.md`. One search intent per post, checked against the existing posts (`src/content/blog/`) first. No city-swapped copies.
- At least 1 real Chicago detail (two-flats, greystones, steam, lake-effect cold, humid summers).
- **Never invent** prices, response times, statistics, reviews or customer stories. Job stories need the owner's real details and photos.
- Links: at least 1 service page, 1 related post, and 1–2 area pages for local posts. Set `related` in frontmatter.
- Set `intent: emergency` for urgent-fix topics (Call leads) and `planned` for the rest (Book online leads).
- Fact-check anything regulatory or utility-related, or point readers to the official source (311, ComEd, Peoples Gas, North Shore Gas, Nicor Gas).

## Avoid cannibalization (existing posts)
Merge these pairs later with 301s (Elena, at production switch): `ac-not-cooling` + `air-conditioner-not-cooling`, `repair-or-replace-furnace` + `furnace-replacement-vs-repair`, `heat-pumps-in-chicago` + `heat-pump-installation-chicago`.
Don't write new posts on: furnace won't turn on, furnace noises, short-cycling, blowing cold air, air in boiler, boiler pressure, banging steam pipes, dry winter air, frozen condensate, zoning.

## Daily new article (owner rule, 2026-11-27)
**Every day ships a new article** (7 a week), not only Mon/Wed/Fri. Refreshes of migrated posts continue as extra work when the daily article is done, and as page fixes from Search Console. Every article:
- starts from real searches (Autocomplete + Search Console questions, in the searcher's words);
- reads like a Chicago technician wrote it (`hvac-blog-post` skill: human voice, no AI tells);
- has **1–3 external links to authoritative sources** (City of Chicago / 311, State of Illinois, ComEd, Peoples Gas, Nicor, ENERGY STAR, energy.gov, EPA, CDC, manufacturer manuals), taken from search results and checked, never guessed;
- uses the owner's real job photos where one fits.

## Shipped
| Date | Type | Title | Target keyword | Links | Flags | Status |
|---|---|---|---|---|---|---|
| Fri Nov 20 | New guide | Chicago Heat Ordinance: What Renters and Two-Flat Owners Should Know | chicago heat ordinance | /boiler-repair/, /heating/, /hvac-chicago/ | F (point to City/311) | ✍ shipped Nov 21 → /chicago-heat-ordinance/ |
| Sat Nov 21 | Refresh | boiler-not-heating | boiler not heating | /boiler-repair/, /emergency-hvac/ | | ✍ shipped Nov 21 → /boiler-not-heating/ (rewritten: steam vs hot-water, cold-snap "heat not keeping up", 5 FAQs) |
| Mon Nov 23 | New | Snow Blocking Your Furnace's PVC Vents: What to Do | furnace vent blocked by snow | /furnace-repair/, /carbon-monoxide-safety/ | | ✍ shipped Nov 22 → /furnace-vent-blocked-by-snow/ |
| Tue Nov 24 | New guide | Steam or Hot-Water Boiler? How to Tell Which You Have | steam vs hot water boiler | /boiler-repair/, /boiler-installation/ | | ✍ shipped Nov 23 → /steam-vs-hot-water-boiler/ |
| Wed Nov 25 | Seasonal | Hosting Thanksgiving: Thermostat and Furnace Prep | thermostat settings for guests | /furnace-tune-up/, /thermostat-installation/ | | ✍ shipped Nov 24 → /thanksgiving-thermostat-furnace-prep/ (before the holiday) |
| Fri Nov 27 | Refresh | carbon-monoxide-safety-tips | carbon monoxide safety | /carbon-monoxide-safety/, /furnace-repair/ | F (Illinois CO Alarm Detector Act 430 ILCS 135; Chicago rules → 311) | ✍ shipped Nov 25 → /carbon-monoxide-safety-tips/ (rewritten: Illinois/Chicago alarm rules, placement, symptoms, alarm steps, Chicago chimney/vent sources, 5 FAQs) |
| Mon Nov 30 | Job story | Steam Boiler Not Working? A Clogged Gauge Glass and Pigtail | steam boiler not working, clogged pigtail steam boiler | /boiler-repair/, /boiler-not-heating/ | Owner photos + details 2026-11-26 (area not given) | ✍ shipped Nov 26 → /steam-boiler-not-working-clogged-gauge-glass/ |
| Wed Dec 2 | Refresh | cracked-heat-exchanger-signs | cracked heat exchanger | /furnace-repair/, /carbon-monoxide-safety/ | | ✍ shipped Nov 26 (Thu refresh slot; Mon Nov 30 is O) → /cracked-heat-exchanger-signs/ (rewritten: signs, how it's confirmed, repair vs replace, check the diagnosis, 5 FAQs) |

## Next 14 days (one new article per day, lead-first: owner 2026-11-27)
Owner: "Topics must be real, the ones that bring leads and customers." Every topic below is a phrase Google Autocomplete returned on 2026-11-27 (`scripts/keyword-ideas.mjs`), with **repair, emergency or replacement intent** (someone with a problem, about to call or book). Each article ends with Call/Text + booking and links to the service page that converts.

| Date | Type | Title | Real search (Autocomplete) | Converts on | External sources to cite | Status |
|---|---|---|---|---|---|---|
| Fri Nov 27 | Job story | How to Clean a Furnace Blower Wheel (and How Often) | how to clean furnace blower wheel | /furnace-tune-up/, /furnace-repair/ | ENERGY STAR checklist; Illinois Keep Warm | ✍ shipped → /how-to-clean-furnace-blower-wheel/ |
| Sat Nov 28 | Job story | Furnace Inducer Motor Replacement: Signs, Testing and Cost | draft inducer motor replacement · furnace inducer motor cost to replace | /furnace-repair/, /furnace-wont-turn-on/ | CPSC 2025 heating safety release; ENERGY STAR checklist | ✍ shipped Nov 28 → /furnace-inducer-motor-replacement/ (owner photos, job done Nov 28) |
| Sun Nov 29 | Emergency | Furnace Not Working? How to Keep the House Warm Until We Get There | furnace not working how to keep house warm · is heat not working an emergency | /emergency-hvac/, /furnace-repair/ | CPSC 2026 winter heating release; City of Chicago Nov 2026 winter guidance (311) | ✍ shipped Nov 28 → /furnace-not-working-keep-house-warm/ |
| Mon Nov 30 | Repair | Heat Pump Not Heating When It's Cold Outside | heat pump not heating when cold outside · why is my heat pump not heating but ac works | /heat-pump-repair/ | DOE homeowner ASHP guide (defrost 5–15 min); DOE FEMP cold-climate heat pumps | ✍ shipped Nov 29 → /heat-pump-not-heating-when-cold/ |
| Tue Dec 1 | Local repair | Steam Boiler Repair in Chicago: What We Fix Most Often | steam boiler repair chicago · steam boiler not firing · steam boiler keeps shutting off · keeps filling with water | /boiler-repair/, /hvac-chicago/ | City of Chicago DOH renter guide (68/66°F); Peoples Gas emergency page | ✍ shipped Nov 30 → /steam-boiler-repair-chicago/ |
| Wed Dec 2 | Repair | Radiator Not Heating Up? How to Fix It (Steam and Hot Water) | radiator not heating up how to fix | radiator not heating up how to fix · why is one of my radiators not heating up · not heating up after bleeding | DOE renovation guide (bleed each season); CHI 311 heat ordinance | ✍ shipped Dec 1 → /radiator-not-heating-up/ |
| Thu Dec 3 | Replacement | Furnace Replacement Cost in Chicago: What Changes the Price | furnace replacement cost chicago · hvac replacement cost chicago | /furnace-installation/, /free-estimate/, /financing/ | ENERGY STAR furnace key criteria (97% AFUE North); Peoples Gas home energy rebates (no amounts quoted) | ✍ shipped Dec 2 → /furnace-replacement-cost-chicago/ |
| Fri Dec 4 | Landlord | No Heat in a Chicago Two-Flat: A Landlord's Same-Day Checklist | no heat complaint chicago · landlord will not fix heat | /emergency-hvac/, /boiler-repair/, /chicago-heat-ordinance/ | City of Chicago heat ordinance / 311 | ✍ shipped 2026-12-03 → /no-heat-two-flat-landlord-checklist/ (311 heat ordinance page; NFPA heating safety) |
| Sat Dec 5 | Repair | Furnace Smells Like Burning When Turned On: Normal or Not? | furnace smells like burning when turned on · what to do if furnace smells like burning | /furnace-repair/, /carbon-monoxide-safety/ | CPSC / U.S. Fire Administration | ✍ shipped 2026-12-04 → /furnace-smells-like-burning/ (ENERGY STAR HVAC maintenance; Peoples Gas emergency) |
| Sun Dec 6 | Repair | Furnace Repair Cost: What Drives the Price of a Repair | furnace not working repair cost · average furnace repair cost · furnace blower motor repair cost | /furnace-repair/, /maintenance-plan/ | ENERGY STAR | ✍ shipped 2026-12-05 → /furnace-repair-cost/ (FTC contractor advice; ENERGY STAR maintenance); no prices |
| Mon Dec 7 | Emergency | Frozen Pipes in Chicago: What to Do When the Furnace Goes Out Overnight | frozen pipes chicago · how do you keep your pipes from freezing when your furnace goes out · pipes freezing chicago | /emergency-hvac/ | Red Cross; City of Chicago water dept | ✍ shipped 2026-12-06 → /frozen-pipes-furnace-out-chicago/ |
| Tue Dec 8 | Replacement | Boiler Replacement Cost in Chicago: Steam vs. Hot Water | boiler replacement cost chicago | /boiler-installation/, /free-estimate/, /financing/ | Weil-McLain EG flyer; Peoples Gas rebates | ✍ shipped 2026-12-07 → /boiler-replacement-cost-chicago/ |
| Wed Dec 9 | Repair | Emergency Heat on the Thermostat Not Working | emergency heat on thermostat not working | /heat-pump-repair/, /thermostat-installation/ | manufacturer support | ✍ shipped 2026-12-08 → /emergency-heat-not-working/ |
| Thu Dec 10 | Replacement | Furnace and AC Replacement Together: When It Makes Sense | furnace and ac replacement cost chicago | /furnace-installation/, /ac-installation/, /free-estimate/ | ENERGY STAR; ComEd rebates | ✍ shipped 2026-12-09 → /furnace-and-ac-replacement-together/ |
| Fri Dec 11 | Repair | Furnace Not Turning On When the Temperature Drops | furnace not turning on when temp drops | /furnace-repair/, /emergency-hvac/ | manufacturer manual | ✍ shipped 2026-12-10 → /furnace-not-turning-on-when-cold/ |
| Sat Dec 12 | Local | Furnace Repair Near Me With a Free Estimate: What to Ask on the Phone | furnace repair near me free estimate | /furnace-repair/, /free-estimate/ | FTC / BBB hiring-a-contractor tips | ✍ shipped 2026-12-11 → /furnace-repair-free-estimate/ |
| Sun Dec 13 | Repair | Boiler Leaking Water: What It Means and How It's Fixed | boiler leaking water repair · boiler leaking water how to fix | /boiler-repair/, /emergency-hvac/ | manufacturer manual / energy.gov | ✍ shipped 2026-12-12 → /boiler-leaking-water/ |
| Mon Dec 14 | Repair | Furnace Leaking Water: Causes and Repair | furnace leaking water how to fix · furnace leaking water repair cost | /furnace-repair/ | manufacturer manual | ✍ shipped 2026-12-13 → /furnace-leaking-water/ |
| Tue Dec 15 | Repair | Boiler Pressure Dropping: Why It Keeps Losing Pressure | boiler losing pressure · boiler pressure dropping | /boiler-repair/, /boiler-pressure-guide/ | manufacturer manual | ✍ shipped 2026-12-14 → /boiler-losing-pressure/ |
| Wed Dec 16 | Repair | Thermostat Says Heat On but No Heat: What to Check | thermostat shows heat on but no heat · why does my thermostat say heat on but no heat | /furnace-repair/, /thermostat-installation/ | manufacturer manual | ✍ shipped 2026-12-15 → /thermostat-says-heat-on-but-no-heat/ |
| Thu Dec 17 | Repair | Steam Boiler Short Cycling: Why It Keeps Turning On and Off | steam boiler short cycling · why is my steam boiler short cycling · what causes a steam boiler to short cycle | /boiler-repair/, /steam-boiler-repair-chicago/ | Weil-McLain steam boiler user manual; Plumbing & Mechanical (pressure controls) | ✍ shipped 2026-12-16 → /steam-boiler-short-cycling/ |
| Fri Dec 18 | Repair | Furnace Keeps Shutting Off After a Few Minutes | furnace keeps shutting off · furnace turns on then off after a few minutes | /furnace-repair/, /furnace-short-cycling/ | manufacturer manual | ✍ 2026-12-17: folded into a refresh of /furnace-short-cycling/ (same intent; a new post would compete with it) |
| Sat Dec 19 | Repair | Furnace Blower Motor Not Working: Signs and Repair | furnace blower motor replacement · can a furnace blower motor be repaired · furnace blower motor repair cost | /furnace-repair/, /furnace-repair-skokie/ | Carrier limit switch guide; Trane blower troubleshooting; ENERGY STAR checklist | ✍ shipped 2026-12-17 → /furnace-blower-motor-replacement/ (owner job, Skokie, Dec 16) |
| Sun Dec 20 | Replacement | Steam Boiler Replacement in Chicago: Sizing by Radiators (EDR) | steam boiler replacement · average cost of steam boiler replacement · steam boiler repair chicago | /boiler-installation/, /free-estimate/ | Weil-McLain EG Series 7 manual (ratings note, near-boiler piping, skimming) | ✍ shipped 2026-12-18 → /steam-boiler-replacement-chicago/ |
| Mon Dec 21 | Repair | Furnace Ignitor Not Glowing: Causes and Repair | furnace ignitor not glowing · furnace ignitor fix · furnace ignitor how to replace · furnace ignitor cost | /furnace-repair/ | Carrier furnace ignitor guide; ACHR News hot surface igniter article | ✍ shipped 2026-12-19 → /furnace-ignitor-not-glowing/ |
| Tue Dec 22 | Repair | Boiler Pressure Too High: Why the Relief Valve Keeps Dripping | boiler pressure relief valve dripping · boiler pressure too high | /boiler-repair/, /boiler-pressure-guide/ | manufacturer manual | ✍ shipped 2026-12-20 → /boiler-pressure-relief-valve-dripping/ (Autocomplete: boiler pressure relief valve dripping / keeps opening / keeps going too high; sources Watts 174A page, Amtrol Extrol manual) |
| Wed Dec 23 | Repair | Furnace Flame Sensor: Clean or Replace? | furnace flame sensor clean or replace · flame sensor for furnace near me | /furnace-repair/ | manufacturer manual | ✍ shipped 2026-12-21 → /furnace-flame-sensor-clean-or-replace/ (Autocomplete: bad furnace flame sensor symptoms, can a furnace flame sensor be cleaned, are all furnace flame sensors the same; sources Carrier flame sensor guide, White-Rodgers 790 cross-reference) |
| Thu Dec 24 | Emergency | Furnace Not Working on Christmas Eve: What to Do | furnace not working emergency · no heat holiday | /emergency-hvac/, /furnace-repair/ | gas utility safety | ✍ shipped 2026-12-22 → /no-heat-christmas-eve/ (phrases: what to do if you have no heat, why is my heat not working, no heat christmas; sources Peoples Gas "smell gas" page, City of Chicago Heat Ordinance; links the Lincoln Square emergency project) |
| Fri Dec 25 | Repair | Furnace Makes Noise When It Starts: Banging, Grinding, Squealing | furnace makes noise when first starting · furnace makes grinding noise when starting | /furnace-repair/ | manufacturer manual | ☐ |
| Sat Dec 26 | Repair | Boiler Making Noise: Popping, Banging and Buzzing Explained | boiler makes popping noise when firing up · boiler making loud sound in chicago | /boiler-repair/ | manufacturer manual | ☐ |
| Sun Dec 27 | Repair | Condensate Pump Not Working: Furnace and AC Water Backing Up | condensate pump not working · condensate pump for ac not working | /furnace-repair/, /ac-repair/ | manufacturer manual | ☐ |
| Mon Dec 28 | Repair | Furnace Clicking but Not Turning On: What the Clicks Mean | furnace clicking but not turning on · furnace clicking but not igniting | /furnace-repair/, /furnace-noises/ | manufacturer manual | ☐ |
| Tue Dec 29 | Repair | Boiler Pipe Replacement: When the Pipes Around Your Boiler Need Redoing | boiler pipe replacement cost · boiler repipe | /boiler-repair/, /boiler-losing-pressure/ | manufacturer manual | ☐ |
| Wed Dec 30 | Replacement | Water Heater Replacement Cost in Chicago: Tank Size, Venting and What's Included | water heater replacement cost chicago · hot water heater replacement cost chicago · water heater installation cost chicago | /instant-price/, /free-estimate/ | A.O. Smith product pages (hotwater.com); City of Chicago permit info | ☐ (replaces a duplicate of Dec 26; owner 2026-12-21: NO water heater prices, only "50% off with a complete furnace + AC system") |
| Thu Dec 31 | Repair | Radiators Not Heating the House? When a Hot-Water System Flush Helps | flush radiator system · hydronic heating system flush · radiator flush near me | /boiler-repair/, /radiator-not-heating-up/ | manufacturer manual (boiler/system cleaner) | ☐ (owner job, Edgewater: dirty radiators flushed; no prices) |
| Fri Jan 1 | Emergency | No Heat on New Year's Day: What to Check Before You Call | no heat emergency · furnace not working emergency · boiler not working no heat | /emergency-hvac/, /furnace-repair/, /boiler-repair/ | gas utility safety page; City of Chicago 311 heat | ☐ |
| Sat Jan 2 | Repair | Furnace Pressure Switch Problems: Why the Furnace Won't Light | furnace pressure switch problems · furnace pressure switch stuck open | /furnace-repair/, /furnace-ignitor-not-glowing/ | manufacturer manual | ☐ (verify phrases with keyword-ideas on the day) |
| Sun Jan 3 | Repair | Heat Pump Not Heating in Cold Weather: What's Normal and What Isn't | heat pump not heating in cold weather · heat pump blowing cold air in heat mode | /heat-pump-repair/, /emergency-heat-not-working/ | manufacturer manual; energy.gov heat pump page | ☐ (verify phrases with keyword-ideas on the day) |
| Mon Jan 4 | Repair | Furnace Limit Switch Keeps Tripping: Causes and Fixes | furnace limit switch keeps tripping · furnace high limit switch problems | /furnace-repair/, /furnace-short-cycling/ | manufacturer manual | ☐ (verify phrases with keyword-ideas on the day) |
| Tue Jan 5 | Repair | Furnace Blowing Cold Air: What It Means and What to Check | furnace blowing cold air · furnace blowing cold air not heat | /furnace-repair/, /furnace-blowing-cold-air/ | manufacturer manual | ☐ (check overlap with /furnace-blowing-cold-air/ first: refresh instead if it covers the intent) |
| Later | Area post | Heating Courtyard Buildings in Rogers Park and Edgewater | rogers park heating | /hvac-rogers-park/ | | **O** (actual jobs there) |
| Later (next free slot) | Job story | Wireless Thermostat Installation on a High-Efficiency Furnace | can you install a wireless thermostat yourself · honeywell smart thermostat installation | /thermostat-installation/, /furnace-repair/ | Owner photos 2026-11-30 (`thermostatModule`, `wirelessThermostat`); town TODO(owner); manufacturer install guide | ☐ |
| Later | Job story | Zone Damper Not Working: Replacing a Honeywell Damper Actuator | zone damper not working · hvac zone damper motor replacement | /thermostat-installation/, /hvac-zoning-explained/ | Honeywell Home product page | **O** (town, symptom the customer had) |
| Later | Job story | Installing a UV Air Treatment System on a Furnace | uv light for hvac system · apco-x uv light | /uv-air-sanitizers/ | manufacturer page; EPA UV guidance | **O** (town, why the customer wanted it) |
| Later | Job story | Furnace replacement in a Chicago bungalow | furnace replacement chicago | /furnace-installation/ | | **O** (photos, area, findings) |
