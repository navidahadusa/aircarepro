# Google Business Profile posts (Hannah Carter)

> Copywriting (owner 2026-12-13): each post follows `marketing/copywriting-standard.md` §7 (hook in the reader's words → one useful fact → one CTA).

**Owner decision (2026-12-13): a post every 2 days for one month (2026-12-14 → 2027-01-12) as a test: do more posts bring more calls?** Results in `marketing/gbp/post-frequency-test.md`. Before that (2026-11-30): a post **every 3 days** (briefly set to every 4 days the same day, then back to 3), each built around 1–2 real search phrases (the main service + a town) used naturally, never stuffed. The 2026-11-28 rule was every 3 days. Until the GBP API is approved the owner posts them (2 minutes each); after approval the team posts them through the API. Earlier rule (2026-11-20/23): one post per week. Image: **same photo and layout every week, the headline on the image changes per post** (owner 2026-11-23). Style: same as the GBP cover (owner's pick 2026-11-23): rooftop/skyline job photo, navy gradient, logo + wordmark, license + Call or text pills; no people. Render with `python3 scripts/gbp-post-image.py "Line one|Line two" "Subline" marketing/gbp/posts/YYYY-MM-DD.jpg` and add the image path to each week below. No phone numbers, prices or offers on the image. The owner deleted the old posts that showed the former company name. The cover photo is `marketing/gbp/gbp-cover-2048x1152.jpg` (set once).

**How to post (2 minutes):** Google Maps or Search → your profile → **Add update** → upload the weekly image → paste the text → button **Call now** (it uses the profile's phone) or **Learn more** with the link → **Post**.

**Rules (Google rejects posts that break them):** no phone number in the text (the Call now button carries it), no prices or "free" offers we haven't confirmed, no "best/#1", no reviews or ratings, ≤ 1,500 characters, the first ~100 characters carry the message. Links use `?utm_source=google&utm_medium=organic&utm_campaign=gbp_post` so GA4 shows GBP traffic.

The daily run keeps **the next 5 posts ready below** (every 3 days); mark a post ✅ once it's live.

> **API posting (from 2026-12-06):** `gbp-manage.yml` publishes the post whose image date is today at about 7 AM Chicago (GitHub can start it 1–2 hours late). Its image must also exist at `public/gbp/posts/YYYY-MM-DD.jpg` (copy it there when you make it with `scripts/gbp-post-image.py`). Posts marked "Owner posts" are skipped.

---

## Week of Nov 23 · Button: Call now
Image: `marketing/gbp/posts/2026-11-23.jpg`
No heat tonight? We answer calls and texts 24/7, nights, weekends and holidays included.

When the furnace or boiler stops on a cold Chicago night, start with three quick checks: is the thermostat set to Heat and a few degrees above room temperature, is the furnace switch on, and is the filter clogged? If the heat still won't come on, or you smell gas, stop and call.

Chicago Aircare Pro is a licensed Chicago HVAC company (City of Chicago License #3065598) with NATE-certified technicians. We diagnose first and give you options with prices before any work starts.

Furnaces, steam and hot-water boilers, heat pumps. Chicago and nearby suburbs.

More: https://aircareprohvac.com/furnace-wont-turn-on/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post

## ✅ Posted 2026-11-24 by the owner · Holiday extra: Thanksgiving · Button: Learn more → https://aircareprohvac.com/thanksgiving-thermostat-furnace-prep/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-11-24-thanksgiving.jpg` (owner request 2026-11-24; extra to the weekly Monday post)
Hosting Thanksgiving this week? Check your heat before the guests arrive.

Run the furnace or boiler through a full cycle a few days ahead, not Thursday morning. Change the furnace filter. Press the test button on every carbon monoxide alarm: the furnace, water heater and a gas oven will all be running for hours.

The day before, open the doors and vents in guest rooms that stay closed most of the year, and move rugs and furniture off the registers.

On the day, lower the thermostat a degree or two once the oven is on and the house fills up. Cooking and a full house add a lot of heat.

Traveling instead? Don't turn the heat off. Keep it in the mid-50s or higher so pipes don't freeze.

If the heat goes out on the holiday, we answer calls and texts 24/7, including Thanksgiving. Furnaces, steam and hot-water boilers and heat pumps in Chicago and nearby suburbs.

## ✅ Posted 2026-11-30 by the owner · Mon Nov 30 · Button: Learn more → https://aircareprohvac.com/carbon-monoxide-safety-tips/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-11-30.jpg`
Heating season is carbon monoxide season. Is your CO alarm working?

CO has no smell and no color. Illinois requires a working CO alarm within 15 feet of every bedroom in homes with gas heat, a fireplace or an attached garage. Test your alarms this week, and replace any alarm past its expiration date. If an alarm sounds, or anyone feels headache, dizziness or nausea at home, get everyone outside and call 911 first.

During every furnace and boiler visit, our technicians check venting, the heat exchanger and safety controls, because that's where CO problems usually start. Rusted flue pipes and cracked heat exchangers are common in older Chicago homes.

Licensed, NATE-certified, 24/7 across Chicago and nearby suburbs.

## Post · Wed Dec 2 · Keywords: boiler repair Chicago, steam boiler repair · Button: Learn more → https://aircareprohvac.com/boiler-repair/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-02.jpg`
Banging radiators or a boiler that won't fire? We do steam boiler repair and hot-water boiler repair in Chicago two-flats, greystones and bungalows.

Steam and hot-water boilers heat a lot of Chicago homes, and they need a crew that knows them: low-water cutoffs, gauge glasses, air vents, circulator pumps, zone valves and controls. We repair what can be repaired and explain your options with prices before any work begins.

Common winter signs: cold radiators on one floor, clanking pipes, pressure creeping up, water around the boiler. Don't wait for a full no-heat call on the coldest night of the year.

Boiler repair in Chicago, Evanston, Skokie, Park Ridge and nearby suburbs, 24/7.

## Post · Sun Dec 6 · Keywords: whole-home humidifier installation, dry air in winter · Button: Learn more → https://aircareprohvac.com/whole-home-humidifiers/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-06.jpg`
Static shocks, dry skin and cracked woodwork? That's dry winter air in a Chicago home.

Forced-air heat dries a house out fast. A whole-home humidifier connects to your furnace and adds moisture to every room, with no tanks to fill or clean. We handle whole-home humidifier installation, bypass, fan-powered and steam models, and set them up so windows don't fog or sweat.

Already have one? Winter is the time to replace the pad and check the water line and controls.

Humidifier installation and furnace service in Chicago and nearby suburbs. Calls and texts answered 24/7.

## Post · Wed Dec 9 · Keywords: boiler not heating, radiator not heating · Button: Learn more → https://aircareprohvac.com/boiler-not-heating/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-09.jpg`
Boiler not heating, or the radiators stay cold? Here's what to check first.

Look at the thermostat, the boiler's power switch and the breaker. On a hot-water boiler, check the pressure gauge; on a steam boiler, check the water level in the gauge glass. If the glass is empty, turn the boiler off and don't add water while it's hot.

If the boiler is hot but a radiator is not heating, the usual causes are a failed circulator pump, a stuck zone valve, trapped air or failed steam vents. Smell gas? Leave the building and call your gas utility from outside.

Steam and hot-water boiler repair in Chicago, Lincolnwood, Niles and Morton Grove. Calls and texts answered 24/7.

## Post · Sat Dec 12 · Keywords: furnace not working, furnace repair Chicago, no heat · Button: Learn more → https://aircareprohvac.com/furnace-not-working-keep-house-warm/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-12.jpg`
Furnace not working on a cold night? Before you do anything else, check five things: the thermostat is on Heat and set above room temperature, the furnace switch is on, the breaker hasn't tripped, the filter isn't clogged, and on a high-efficiency furnace, the two plastic vent pipes outside aren't covered by snow or ice.

Still no heat? Keep it in one room: close doors, shut the curtains, and if you use an electric space heater, plug it straight into the wall, keep 3 feet clear around it and turn it off when you sleep. Never heat the house with a gas stove, oven or grill.

Open the cabinet doors under sinks on outside walls and let a faucet drip so the pipes don't freeze.

Furnace repair in Chicago and nearby suburbs, 24/7, nights and holidays included.

## Post · Mon Dec 14 · Keywords: furnace inducer motor replacement, furnace repair Lincolnwood · Button: Learn more → https://aircareprohvac.com/furnace-inducer-motor-replacement/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-14.jpg`
Furnace clicks on, a fan runs, then nothing? On a recent furnace repair in Lincolnwood, the culprit was the draft inducer motor: the small fan that pushes exhaust out the flue before the burners are allowed to light.

When an inducer fails, the furnace tries to start, gives up and locks out. Worn ones usually get louder first: a whine or rattle in the first few seconds after the furnace starts.

We test before we replace anything, because a blocked vent, a cracked hose or a bad pressure switch can look the same. You get the diagnosis and the price before any work starts.

Furnace repair in Lincolnwood, Skokie, Niles, Park Ridge, Morton Grove and across Chicago, 24/7.

## Post · Wed Dec 16 · Keywords: boiler replacement, boiler installation Edgewater · Button: Learn more → https://aircareprohvac.com/boiler-replacement-cost-chicago/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-16.jpg`
Thinking about boiler replacement this winter? The kind of system you have matters more than anything else.

A steam boiler is sized by the radiators in the house, not the square footage, and the near-boiler piping has to be built to the manufacturer's specification or the new boiler won't heat evenly. A hot-water boiler can be standard cast iron or a high-efficiency condensing model, which needs PVC venting and a condensate drain.

Before you compare quotes, check that each one names the model, how it was sized, the piping and venting work, the permit and the warranty.

Boiler installation in Edgewater, Andersonville, Rogers Park and across Chicago. Estimates on new systems are free.

## Post · Fri Dec 18 · Keywords: heat pump repair Evanston, emergency heat not working · Button: Learn more → https://aircareprohvac.com/emergency-heat-not-working/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-18.jpg`
Switched the thermostat to Emergency Heat and the house is still cold?

Emergency Heat turns off the outdoor heat pump and runs only the backup heat: electric heat strips or, in a dual-fuel home, the furnace. If it isn't warming, check that the screen really says Em Heat and is set above room temperature, and look for a tripped breaker. Heat strips often have their own large breaker.

If the blower runs but the air stays cool, the strips, a sequencer or a limit switch has likely failed. Those run on 240 volts, so leave the panel closed.

Heat pump repair in Evanston, Skokie, Wilmette and across Chicago, 24/7.

## Post · Sun Dec 20 · Keywords: furnace leaking water repair, furnace repair Lakeview · Button: Learn more → https://aircareprohvac.com/furnace-leaking-water/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-20.jpg`
Water on the floor under your furnace? A furnace burns gas, so the water is coming from something attached to it.

On a high-efficiency furnace (the one with white PVC pipes) it's usually the condensate drain: a trap full of sludge, a hose that slipped off, a frozen line or a dead condensate pump. Water only in summer means the AC coil drain above the furnace.

Turn the furnace off if water reaches the control board or wiring. Otherwise put a pan under it and snap a photo of where it drips. Most of these are fixed in one visit, and you get the price before any work starts.

Furnace repair in Lakeview, Lincoln Park, North Center and across Chicago, 24/7.

## Post · Tue Dec 22 · Keywords: boiler leaking water repair, boiler repair Highland Park · Button: Learn more → https://aircareprohvac.com/boiler-leaking-water/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-22.jpg`
Boiler leaking water? Where the water comes from tells you most of the story.

A drip from the relief valve pipe on the side usually means the pressure is running too high, often from a waterlogged expansion tank or a fill valve that keeps feeding water. Never cap or plug that valve. A leak at a pipe, fitting or pump is usually corrosion or a worn seal. Water from inside or under the boiler needs a technician to check for a cracked section.

Turn the boiler off if water reaches the burner or wiring, put a bucket under the leak and note the pressure gauge reading.

Boiler repair in Highland Park, Skokie, Evanston and across Chicago, 24/7.

## Post · Thu Dec 24 · Keywords: furnace not turning on when cold, furnace repair Rogers Park · Button: Learn more → https://aircareprohvac.com/furnace-not-turning-on-when-cold/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-24.jpg`
Furnace not turning on now that it's cold? Check the two white PVC pipes outside first.

High-efficiency furnaces pull air in and push exhaust out through those pipes. Drifting snow or a cap of ice can block them, and the furnace shuts itself off for safety. Clear them gently by hand; cold PVC cracks easily.

Still nothing? Check the thermostat, the furnace switch, the breaker and the filter. If it starts and shuts off again, stop resetting it and write down the blinking code on the control board.

Furnace repair in Rogers Park, Edgewater, Evanston and across Chicago, 24/7, holidays included.

## Post · Sat Dec 26 · Keywords: radiator not heating up, boiler repair Logan Square · Button: Learn more → https://aircareprohvac.com/radiator-not-heating-up/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-26.jpg`
One radiator cold while the rest of the house is warm? Start with the valve and the vent.

On a steam system, a radiator stays cold when its air vent is stuck shut or the radiator tilts the wrong way and traps water. On a hot-water system, air in the radiator is the usual cause, and bleeding it often brings the heat back.

If several radiators are cold, or the boiler keeps losing pressure, the problem is at the boiler or the piping. That's a call for a technician.

Boiler and radiator repair in Logan Square, Avondale, Bucktown and across Chicago, 24/7.

## Post · Mon Dec 28 · Project page (owner rule 2026-12-15) · Keywords: boiler pipe replacement, boiler repair Lincolnwood · Button: Learn more → https://aircareprohvac.com/projects/boiler-repipe-lincolnwood/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-28.jpg`
Rust on the pipes around your boiler? That's often where the leaks, the pressure drops and the noisy pump come from.

On a boiler repair in Lincolnwood we replaced all the piping around a hot-water boiler: the corroded steel fittings, an old circulator pump and a feed valve so full of scale it could no longer refill the system. The new copper piping was built and brazed ahead of time, then fitted in place.

If your boiler keeps losing pressure or you see green crust and rust on its fittings, we'll show you what we find and the price before any work starts.

Boiler repair and boiler pipe replacement in Lincolnwood, Skokie, Niles and across Chicago, 24/7.

## Post · Tue Dec 29 · Project page (owner rule 2026-12-15, posted the same day as the page) · Keywords: furnace inducer motor replacement, furnace repair Skokie · Button: Learn more → https://aircareprohvac.com/projects/furnace-inducer-motor-flue-pipe-replacement-skokie/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-29.jpg`
Furnace fan runs but the burners never light? Sometimes it's the inducer motor, the small fan that has to move air before the furnace is allowed to start.

In Skokie we replaced the inducer motor on a Luxaire gas furnace. The old one came out with its wheel packed with dust. The flue pipe from the furnace to the chimney had rust around its edge and seams, so we replaced that too.

The flue pipe carries the furnace exhaust out of the house, so rust or gaps there are worth having checked.

Furnace repair in Skokie, Evanston, Lincolnwood and across Chicago, 24/7. We find the cause first and give you the price before any work starts.

## Post · Wed Dec 30 · Project page (owner rule 2026-12-15) · Keywords: AC replacement Chicago, AC installation Lincoln Park · Button: Learn more → https://aircareprohvac.com/projects/ac-installation-lincoln-park/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-30.jpg`
AC on the roof and near the end of its life? Here's how a rooftop replacement went in Lincoln Park.

We took the old condenser apart on the flat roof so it could come down in pieces, then set the new one on a pad in the same spot. Rain came in during the install, so the crew finished the wiring and refrigerant connections under an umbrella.

The new system runs on R-454B, the refrigerant replacing R-410A, so a leak sensor and its control board went in at the indoor unit too.

Thinking about a new AC before summer? Estimates on new systems are free, with options and prices before any work. AC installation in Lincoln Park and across Chicago's North Side.

## Post · Fri Jan 1 · Project page (owner rule 2026-12-15) · Keywords: HVAC zoning Norridge, smart thermostat installation Chicago · Button: Learn more → https://aircareprohvac.com/projects/hvac-zoning-installation-norridge/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2027-01-01.jpg`
Upstairs too warm, downstairs too cold? One thermostat can only read one room.

On this Norridge job we installed HVAC zoning: a zone panel wired to the home's high-efficiency furnace, dampers that open only for the part of the house asking for heat, and an ecobee smart thermostat in each zone. Each zone keeps its own temperature and schedule.

Fighting over the thermostat every night? We check your ductwork and furnace first and give you options and prices before any work. HVAC zoning and smart thermostat installation in Norridge and across Chicago.

## Post · Tue Jan 5 · Project page (owner rule 2026-12-15) · Keywords: furnace gas valve replacement, furnace repair Lincolnwood · Button: Learn more → https://aircareprohvac.com/projects/furnace-gas-valve-replacement-lincolnwood/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2027-01-05.jpg`
Inducer runs, igniter glows, but the furnace never lights? Here's one we fixed in Lincolnwood.

On a Lennox furnace we replaced the gas valve, the part that lets gas into the burners once every safety check has passed. A new Resideo valve went onto the gas line and was wired back to the furnace control.

The same no-flame symptom can come from an igniter, a flame sensor or a pressure switch, so we test the signal at the valve before replacing it. You get the price before any work starts. Furnace repair in Lincolnwood, Skokie, Niles and across Chicago, 24/7.

## Post · Sun Jan 3 (replaces the removed Skokie water heater post, owner 2026-12-31) · Keywords: furnace limit switch keeps tripping, furnace repair Lincolnwood · Button: Learn more → https://aircareprohvac.com/furnace-limit-switch/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2027-01-03b.jpg`
Furnace lights, runs a few minutes, then the burners go out while the fan keeps blowing? The light code usually says "limit open."

That's the high limit switch shutting the burners off because the furnace is running too hot inside. The switch is rarely what's broken. A clogged filter, closed vents, a blocked return, a dusty blower wheel or a weak blower motor keeps the heat from getting out.

Check the filter and open every vent first. If it keeps shutting off, leave the rest for a technician, and please don't bypass the switch.

Furnace repair in Lincolnwood, Skokie and across Chicago, 24/7. We find the cause first and give you the price before any work starts.

## Post · Mon Jan 11 · Keywords: heat pump not heating in cold weather, heat pump repair Evanston · Button: Learn more → https://aircareprohvac.com/heat-pump-not-heating-when-cold/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2027-01-11.jpg`
Heat pump blowing lukewarm air on the coldest days? Some of that is normal, and some of it isn't.

When it's very cold outside, a heat pump makes less heat and runs longer, and the backup heat helps out. Frost on the outdoor unit is normal too, as long as it melts off during defrost. A unit covered in solid ice, a system that never shuts off, or cold air from the vents is a different story.

Heat pump repair in Evanston, Wilmette, Skokie and across Chicago's North Side, 24/7. We find the cause first and give you the price before any work starts.

## Post · Fri Jan 15 · Keywords: furnace short cycling, furnace repair Park Ridge · Button: Learn more → https://aircareprohvac.com/furnace-short-cycling/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2027-01-15.jpg`
Furnace starts, runs a couple of minutes, shuts off and starts again? That's short cycling, and it's hard on the furnace and the gas bill.

The usual causes: a clogged filter or blocked return, a dirty flame sensor, a furnace that's too big for the house, or a thermostat in the wrong spot. A new filter is the first thing to try. If it keeps cycling, the flame sensor, the limit switch and the airflow need to be tested.

Furnace repair in Park Ridge, Norridge, Des Plaines and across Chicago, 24/7. We find the cause first and give you the price before any work starts.

## Post · Thu Jan 7 · Keywords: furnace pressure switch error, furnace repair Evanston · Button: Learn more → https://aircareprohvac.com/furnace-pressure-switch-error/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2027-01-07.jpg`
The small motor at the top of the furnace runs, but the burners never light? The light code points to the pressure switch.

That switch keeps the burners off until the exhaust is actually leaving the house. Most of the time the switch isn't what's broken: a blocked vent pipe, a clogged condensate drain, a cracked hose or a weak inducer motor keeps it from closing.

Please don't bypass it to get heat. It's there to keep carbon monoxide out of the house.

Furnace repair in Evanston, Skokie and across Chicago, 24/7. We find the real cause and give you the price before any work starts.

## Post · Sat Jan 9 · Keywords: flush boiler system, boiler repair Rogers Park · Button: Learn more → https://aircareprohvac.com/flush-boiler-system/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2027-01-09.jpg`
Radiator cold at the bottom, and black water when you bleed it? That's sludge settling in a hot-water heating system.

Bleeding won't clear it. A flush circulates a cleaner through the pipes and radiators, then drains and refills each zone with clean water. It's also the step boiler makers want before a new boiler goes in, so old sludge doesn't end up in the new heat exchanger.

Boiler repair in Rogers Park, Edgewater and across Chicago's North Side, 24/7. We find the cause first and give you the price before any work starts.

## Post · Mon Dec 28 (second slot, owner job 2026-12-16) · Keywords: furnace blower motor replacement, furnace repair Skokie · Button: Learn more → https://aircareprohvac.com/furnace-short-cycling/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-28b.jpg`
Furnace runs for two minutes, then shuts off? That's what a homeowner in Skokie called us about this month.

The blower motor had stopped working. Without the blower moving air across the furnace, the heat has nowhere to go, so the furnace's safety limit shuts the burners off. It cools down, tries again and shuts off again. We replaced the blower motor.

If your furnace keeps turning on and off, check the filter first. If it still cycles, that's a call for a technician, and you get the price before any work starts.

Furnace repair in Skokie, Evanston, Lincolnwood and across Chicago, 24/7.

## Post · Wed Dec 30 (third slot: project page, posted the same day as the page, owner rule 2026-12-21) · Keywords: boiler cleaning Chicago, boiler repair Chicago · Button: Learn more → https://aircareprohvac.com/projects/boiler-cleaning-check-chicago/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-30c.jpg`
When did your boiler last have its burners out? Dust and rust flakes settle on them over the seasons, and a partly blocked burner can't burn the way it should.

Today in Chicago we cleaned and checked a gas boiler. All nine burner tubes came out, each one was brushed clean, ports included, and the boiler was checked before going back in service.

Flames that look yellow or lazy, a rumble when the burners light, or soot around the burner opening are all reasons to have a boiler looked at.

Boiler repair and cleaning across Chicago and the north suburbs, 24/7. We find the cause first and give you the price before any work starts.

## Post · Wed Dec 30 (second slot, owner job) · Keywords: radiator not heating, boiler repair Edgewater · Button: Learn more → https://aircareprohvac.com/radiator-not-heating-up/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-30b.jpg`
The house won't warm up, but the boiler is running? A homeowner in Edgewater called us with exactly that.

The radiators were badly clogged. When we drained the hot-water system, the water came out dark brown with sediment. Dirty water and sludge slow the flow through the radiators, so the rooms never get the heat the boiler is making. We flushed the radiators and the system.

If some rooms stay cold while the boiler runs, flushing is one of the things we check, along with air in the radiators and the circulator.

Boiler and radiator service in Edgewater, Andersonville, Rogers Park and across Chicago, 24/7.

## Post · Fri Jan 1 (second slot, owner job 2026-12-17) · Keywords: furnace installation Lincoln Park, new furnace Chicago · Button: Learn more → https://aircareprohvac.com/instant-price/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2027-01-01b.jpg`
New furnace in a Lincoln Park laundry closet, installed this month.

It's an 80% single-stage gas furnace, 40,000 BTU. Tight closets are common in Chicago condos and two-flats, so the job came down to the details: a new sheet-metal transition to the existing ductwork, a new flue pipe to the chimney, and the gas line connected with a shutoff valve.

Thinking about replacing an old furnace? You can see the installed price range for your size online before anyone comes out, then book a free in-home estimate.

Furnace installation in Lincoln Park, Lakeview, Old Town and across Chicago.

## Post · Mon Dec 21 (project, posted the same day as the project page: owner rule 2026-12-21) · Keywords: emergency furnace replacement, furnace installation Lincoln Square · Button: Learn more → https://aircareprohvac.com/projects/emergency-furnace-replacement-lincoln-square/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-21.jpg`
No heat on a Sunday in December. That was the call from a home in Lincoln Square on December 20.

We took out the old furnace, its dust-caked blower and the old AC coil, then installed a new Goodman 80% gas furnace: new duct connection, gas line with a drip leg, flue pipe connected, and the floor cleaned up before we left.

A no-heat call doesn't automatically mean a new furnace. We diagnose first, and you see the options and prices before any work starts.

Emergency furnace repair and replacement in Lincoln Square, North Center, Ravenswood and across Chicago, 24/7, weekends included.

## Post · Wed Dec 23 (project update, posted the same day as the page update: owner rule 2026-12-21) · Keywords: furnace replacement Lincoln Square, furnace installation Chicago · Button: Learn more → https://aircareprohvac.com/projects/emergency-furnace-replacement-lincoln-square/?utm_source=google&utm_medium=organic&utm_campaign=gbp_post
Image: `marketing/gbp/posts/2026-12-23.jpg`
Two down, six to go. The Lincoln Square building where we replaced a furnace on a Sunday emergency call has eight furnaces to replace in all, and the second one is now in.

New Goodman gas furnace, gas line with a drip leg, flue and supply duct connected, and a clean blue flame at startup. We're working through the rest of the building unit by unit.

Furnace replacement in Lincoln Square, North Center, Ravenswood and across Chicago. Estimates on new systems are free.
