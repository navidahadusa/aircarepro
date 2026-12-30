# Yelp: complete prompt set for a browser agent (Muse)

Owner request 2026-12-30. Hannah Carter + Olivia Bennett, approved by Sophia Reynolds.
Give each prompt to the agent while it is logged in to **biz.yelp.com** as the owner. Run 1–5 once (in order), 6 every day, 7–8 every Monday, 9 on the 1st of each month, 10 only when needed.

The same rules apply to every prompt. They are repeated in each one so the agent never works without them.

---

## Prompt 1: Profile check and basic information (once)

```
You are logged in to Yelp for Business (biz.yelp.com) for the business CHICAGO AIRCARE PRO, public page https://www.yelp.com/biz/chicago-aircare-pro-chicago-2.

RULES FOR EVERYTHING YOU DO:
- Do not buy anything, do not start/stop/change any ad or budget, do not accept any paid upgrade or trial. If a step needs payment, skip it and tell me.
- Do not delete anything, do not close or merge pages, do not contact Yelp support, without asking me first.
- Never write a price, a service call fee, a discount or an offer anywhere.
- Never write the owner's or founder's name anywhere.
- Never ask anyone for a Yelp review or offer anything for one.

TASK: set the basic information exactly like this, then save:
- Business name: CHICAGO AIRCARE PRO (exactly, all caps)
- Phone: (773) 644-8227
- Website: https://aircareprohvac.com/?utm_source=yelp&utm_medium=organic&utm_campaign=yelp_profile
- Address: keep the street address HIDDEN (we go to customers; service-area business). City shows Chicago, IL.
- Hours: Open 24 hours, every day. If Yelp asks about holiday hours, set them to open 24 hours.
- Categories: main category "Heating & Air Conditioning/HVAC". Remove any category for work we don't do (plumbing, duct cleaning, water heaters, appliances).
- Service area: Chicago, Evanston, Skokie, Wilmette, Highland Park, Lincolnwood, Morton Grove, Niles, Park Ridge, Norridge, Des Plaines, Arlington Heights, Schaumburg, Naperville, Ingleside.

Then report: each field, its old value, its new value, and anything Yelp did not let you change (with the reason Yelp showed). Add a screenshot of the Business information page after saving.
```

## Prompt 2: About the business, services and attributes (once)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO.

RULES: no purchases, no ad changes, no deletions, no prices/fees/offers, never the owner's or founder's name, never ask for reviews.

TASK:
1. "Specialties" (About the business): replace the text with exactly this:
"Furnace, boiler and air conditioning repair and installation for Chicago homes and nearby suburbs, 24 hours a day, nights and holidays included.

We work on gas furnaces, steam and hot-water boilers, central air, heat pumps and ductless mini-splits, plus whole-home humidifiers, air purifiers and carbon monoxide safety. Much of our work is in Chicago two-flats, greystones and bungalows, where steam and hot-water heat are still common.

Every visit starts with a diagnosis. We explain what we found and give you options with prices before any work begins, and we repair what can be repaired. Free estimates on new systems.

City of Chicago License #3065598 · NATE and EPA 608 certified technicians · BBB accredited · Authorized Comfortmaker dealer. We service Carrier, Lennox, Trane, Goodman, Rheem, York and Comfortmaker."

2. "History" and "Established in": leave EMPTY. "Meet the business owner": leave EMPTY.

3. Services offered: tick only these and untick anything else: Furnace repair, Furnace installation, Furnace maintenance, Boiler repair, Boiler installation, Heat pump repair, Heat pump installation, AC repair, AC installation, AC maintenance, Ductless mini-split installation, Ductless mini-split repair, Thermostat installation, Humidifier installation, Air purifier installation, Ductwork repair, Emergency services.

4. Attributes / amenities: Offers free estimates = Yes. Emergency services / available 24 hours = Yes. Licensed = Yes. Accepts credit cards = Yes. Offers financing = Yes (do not name any lender). Anything else: leave as it is and list it for me.

5. License: if Yelp offers to verify a license (Verified License badge) for free, enter: City of Chicago, license #3065598, business name CHICAGO AIRCARE PRO. If it costs money, skip and tell me.

Report what you changed, with screenshots after saving.
```

## Prompt 3: Photos and portfolio (once, then weekly with new photos)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO.

RULES: no purchases, no ad changes, no deletions without asking me, only our own real job photos (never stock), no photos showing customers' faces, house numbers, street signs, license plates or another company's sticker.

TASK:
1. Logo: download https://aircareprohvac.com/icon-512.png and set it as the business logo.
2. Photos: open each of these pages on our website, download the job photos on it, and upload them to Yelp with a short caption (what + town), newest job first:
- https://aircareprohvac.com/projects/furnace-inducer-motor-flue-pipe-replacement-skokie/ (caption idea: "Furnace inducer motor and flue pipe replacement, Skokie")
- https://aircareprohvac.com/projects/emergency-furnace-replacement-lincoln-square/ ("Emergency furnace replacement, Lincoln Square, Chicago")
- https://aircareprohvac.com/projects/furnace-gas-valve-replacement-lincolnwood/ ("Furnace gas valve replacement, Lincolnwood")
- https://aircareprohvac.com/projects/water-heater-leak-repair-skokie/ ("Water heater leak repair, Skokie")
- https://aircareprohvac.com/projects/hvac-zoning-installation-norridge/ ("HVAC zoning with smart thermostats, Norridge")
- https://aircareprohvac.com/projects/ac-installation-lincoln-park/ ("Rooftop AC replacement, Lincoln Park, Chicago")
- https://aircareprohvac.com/projects/boiler-repipe-lincolnwood/ ("Boiler repipe, Lincolnwood")
Skip any photo that is already on Yelp (don't upload duplicates). Aim for at least 15 photos in total.
3. If Yelp has a "Portfolio" or "Projects" section: add each project above as its own entry with its before/after photos, the title, and 2–3 sentences copied from the project page (no prices, no customer names, no street addresses).
4. Set the clearest finished-job photo as the cover/featured photo if Yelp allows choosing.

Report how many photos you uploaded, which projects you added to the portfolio, and screenshots of the photos page.
```

## Prompt 4: Request a Quote, messaging, booking and notifications (once)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO.

RULES: no purchases, no paid add-ons (for example paid auto-reply tools), no ad changes.

TASK:
1. Make sure "Request a Quote" and messaging are turned ON.
2. If Yelp offers a free booking link or "Book" button, set it to: https://aircareprohvac.com/crm/#/book?src=yelp
3. Settings → Notifications: turn on email and push notifications for new messages, quote requests and reviews.
4. If Yelp has a free "saved replies" or "message templates" feature, save this template named "First reply":
"Hi {first name}, thanks for reaching out to Chicago Aircare Pro. Sorry to hear about the {problem}. We can come out {soonest day/time}. Could you share your ZIP code and, if you know it, the make of your furnace, boiler or AC? You can also call or text us at (773) 644-8227, or book a time here: https://aircareprohvac.com/crm/#/book?src=yelp"
5. If Yelp asks quote-request questions for our category (like "what kind of system"), keep them short: system type, problem, ZIP code, best time.

Report what was on/off before, what you changed, anything that needed payment (not done), with screenshots.
```

## Prompt 5: Clean-up check (once)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO.

RULES: do not delete, close, merge or report anything. Only look and report to me.

TASK:
1. Search Yelp for "Shad Heating and Cooling" and "Chicago Aircare Pro" in Chicago. Tell me if any other page for our business exists besides https://www.yelp.com/biz/chicago-aircare-pro-chicago-2 (the old Shad page was supposed to be merged into it).
2. Check the public page as a customer sees it: name, phone (773) 644-8227, website, hours "Open 24 hours", hidden address, categories. List anything that doesn't match.
3. Check "Users" in account settings: list who has access to this business account.
4. Note the "Responds in about ..." text and response rate shown on the page, if any.
5. Count the reviews under "not currently recommended" at the bottom of the page (do not contact Yelp about them).

Give me a short list of findings with screenshots.
```

## Prompt 6: Daily inbox (every day, ideally morning and evening)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO. Open the Inbox (Request a Quote and messages).

RULES: never quote a price or mention a service call fee; never ask for a Yelp review; do not archive, block, report or mark anyone "not interested" without asking me.

For every new or unanswered message:
1. Reply right away, short and friendly, in English, adapting this to what the customer wrote:
"Hi {first name}, thanks for reaching out to Chicago Aircare Pro. Sorry to hear about the {problem}. We can come out {soonest day/time}. Could you share your ZIP code and, if you know it, the make of your furnace, boiler or AC? You can also call or text us at (773) 644-8227, or book a time here: https://aircareprohvac.com/crm/#/book?src=yelp"
2. If they ask for a price: "Our technician diagnoses first and gives you options with prices before any work starts. Estimates on new systems are free."
3. If it sounds like an emergency (no heat, gas smell, water leaking, carbon monoxide alarm): tell them to call (773) 644-8227 right away, and "If you smell gas or the CO alarm is going off, leave the home and call your gas utility or 911 from outside first."
4. If they already replied with details, answer their question and push for a time: offer the soonest slot and the booking link.
5. If the address is clearly outside our area (south of downtown Chicago or the south suburbs), politely say we can't serve that address and thank them.

Then send me a list: customer first name, what they need, town/ZIP, time of the request, time you replied, and whether they want to book. I put each one in our CRM.
```

## Prompt 7: Reviews (every Monday)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO. Open Reviews.

RULES: never ask anyone for a review or offer anything for one; no prices; no phone numbers in public replies; never name staff, the owner or the founder; no emojis; never argue.

1. For every review without an owner reply:
- 4–5 stars: public reply of 2–4 sentences: thank them by first name as Yelp shows it, mention the service and town ONLY if the review mentions them, one line about how we work ("we diagnose first and give options with prices before any work"), and that we're here if they need us again.
- 3 stars: thank them, acknowledge what they said, say we'd like to hear more, then send a private message offering a call.
- 1–2 stars: write a calm draft (thank them, sorry it fell short, we want to make it right, invite them to message us) and SHOW IT TO ME FIRST. Do not post 1–2 star replies until I say OK.
2. Old replies: if an older owner reply mentions prices, staff names, or sounds defensive, show me the old text and your rewrite; change it only after my OK.

Report: each review (stars, first name, date), your reply text, and posted / waiting for my OK.
```

## Prompt 8: Weekly report and ads check (every Monday, read only)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO. READ ONLY: do not change any setting, ad, budget or bid.

Send me a short report for the last 7 days and last 30 days:
1. Rating and total review count; new reviews this week.
2. Dashboard numbers: page views, leads / Request a Quote, calls, website clicks, messages, direction/map views, and the "Responds in about ..." time.
3. Ads (if running): spend, impressions, clicks, leads, calls, cost per lead, and which keywords/categories/locations Yelp shows the ads for.
4. Any search terms or locations in the ads report that are clearly wrong for us (south of downtown Chicago, south suburbs, plumbing, water heaters, duct cleaning, commercial). List them as suggestions only.
5. Any notice from Yelp asking us to fix, verify or update something.
Add screenshots of the dashboard and the ads page.
```

## Prompt 9: Monthly refresh (1st of each month)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO.

RULES: no purchases, no ad changes, no deletions, no prices/offers, our own real photos only.

1. Check that name, phone (773) 644-8227, website link, hours (24 hours), hidden address, categories and service area are still exactly as set. Fix anything that changed and tell me.
2. Upload any new job photos I send you this month, with captions (what + town). Remove nothing.
3. If a new free Yelp feature for contractors appeared (booking, portfolio, verified license, highlights), tell me what it is and whether it's free. Don't turn on anything paid.
4. Give me last month's totals: leads, calls, messages, website clicks, new reviews, rating, ad spend and leads (if ads ran).
```

## Prompt 10: When something goes wrong (only when needed)

```
You are logged in to Yelp for Business for CHICAGO AIRCARE PRO. Do not delete anything, do not contact Yelp, do not change ads.

Problem: {describe it, e.g. "a review looks fake", "the page shows the wrong phone", "Yelp says the page is closed", "a competitor edited our info"}.

1. Find where Yelp shows this problem and take screenshots.
2. Tell me what Yelp's own options are (report, edit, contact support), and what each one does.
3. Write a draft message to Yelp support if one is needed. Show it to me before sending anything.
```
