/**
 * Project case studies (owner rule 2026-12-15): every finished job with photos becomes a project page
 * (about 450 to 500 words, city + neighborhood, date, before and after photos) AND a Google Business Profile
 * post about the same job, linking to the project page and published THE SAME DAY as the page (owner rule 2026-12-21):
 * draft dated today in gbp-post-drafts.md, merge, then run gbp-manage.yml mode=post-dates with today's date. Facts come only from the owner (what was done, where, when) and from what the
 * photos show. Never invent customer names, street addresses, prices, durations or results.
 * Owners: Maya Lin (text), Chloe Vance (photos), Hannah Carter (GBP post), Elena Brooks (links/schema).
 */
import { photos, type Photo } from './photos';

export interface Project {
  slug: string;
  title: string;
  description: string;
  /** Meta description, ≤ 155 characters (the description above is the longer page lead). */
  meta?: string;
  /** Town or Chicago neighborhood, and the wider place. */
  city: string;
  area: string;
  /** Area page on this site, when one exists. */
  areaHref?: string;
  /** When the job was done, as the owner gave it. */
  date: string;
  dateLabel: string;
  service: { name: string; href: string };
  before: Photo[];
  after: Photo[];
  /** Body HTML (H2 sections). */
  html: string;
  related: { name: string; href: string }[];
  gbpPostDate?: string;
  /** Optional short job video (muted, in public/video/). */
  video?: { src: string; poster: string; caption: string };
}

export const projects: Project[] = [
  {
    slug: 'boiler-cleaning-check-chicago',
    meta: 'Gas boiler cleaned and checked in Lakeview, Chicago, on December 30, 2026: all nine burners taken out and brushed clean. Photos of the burners in and out.',
    title: 'Boiler Cleaning and Check in Lakeview, Chicago',
    description: 'On December 30, 2026 we cleaned and checked a gas boiler in Lakeview, on Chicago’s North Side. All nine burner tubes came out of the boiler and were brushed clean. Photos of the burners in place and after cleaning.',
    city: 'Lakeview, Chicago',
    area: 'Lakeview, Chicago, IL (North Side)',
    areaHref: '/hvac-lakeview/',
    date: '2026-12-30',
    dateLabel: 'December 30, 2026',
    service: { name: 'Boiler repair', href: '/boiler-repair/' },
    before: [photos.chiBoilerBurnersIn],
    after: [photos.chiBoilerBurnersWide, photos.chiBoilerBurnersOut],
    gbpPostDate: '2026-12-30',
    related: [
      { name: 'Boiler repair in Chicago', href: '/boiler-repair/' },
      { name: 'HVAC service in Lakeview', href: '/hvac-lakeview/' },
      { name: 'How to flush a boiler system', href: '/flush-boiler-system/' },
      { name: 'Boiler not heating: what to check', href: '/boiler-not-heating/' },
      { name: 'Comfort Club maintenance plan', href: '/maintenance-plan/' },
    ],
    html: `
<h2>The job</h2>
<p>On December 30, 2026 we cleaned and checked a gas boiler in a basement in Lakeview, on Chicago’s North Side. The main part of the work was the burners: we took every burner tube out of the boiler, cleaned it, and checked the boiler before putting it back in service.</p>

<h2>What the photos show</h2>
<p>The first photo is the burner area with the front panel off and the burners still in place. You can see the row of burner tubes sitting under the heat exchanger, the black gas manifold that feeds them, and the Honeywell gas valve at the top left.</p>
<p>The other two photos are the same boiler with the burners out. All nine burner tubes are laid side by side on the floor after brushing, with the wire brush and the clips that hold the burners in place next to them. In the wider photo you can see the empty burner rack and the manifold with its gas outlets, one for each burner.</p>

<h2>What we did</h2>
<ul>
<li>Took the front panel off and removed all nine burner tubes.</li>
<li>Brushed each burner clean, including the slotted ports along the top where the flame burns.</li>
<li>Checked the boiler and put the burners back in place.</li>
</ul>

<h2>Why boiler burners get cleaned</h2>
<p>A gas boiler like this one burns gas at a row of burner tubes. Gas from the manifold mixes with air inside each tube and burns at the small ports along the top. Over the seasons, dust, lint and rust flakes from above can settle on and inside the burners. When the ports are partly blocked, the flame can't burn the way it should. Cleaning the burners is part of a proper boiler check, and it's a good time to look at everything around them.</p>
<p>Things you might notice when a boiler's burners need attention:</p>
<ul>
<li>Flames that look lazy, uneven or yellow instead of mostly blue.</li>
<li>A louder start, a puff or a rumble when the burners light.</li>
<li>Soot or dark marks around the burner opening.</li>
</ul>
<p>Any of these is a reason to have the boiler looked at, and a working carbon monoxide detector near the boiler and the bedrooms matters with any gas appliance. More on our <a href="/carbon-monoxide-safety/">carbon monoxide safety</a> page.</p>

<h2>Boiler due for a cleaning in Lakeview?</h2>
<p>Steam and hot-water boilers heat a lot of two-flats, greystones and older buildings in Lakeview and across Chicago, and a yearly check keeps them running through the cold months. If your boiler hasn't been cleaned in a while, or it's making noise or not heating like it used to, call or text us any time, day or night, or book a <a href="/boiler-repair/">boiler repair</a> visit online. For yearly service, see our <a href="/maintenance-plan/">Comfort Club</a>. We find the cause first and you get the price before any work starts.</p>
`,
  },
  {
    slug: 'furnace-inducer-motor-flue-pipe-replacement-skokie',
    meta: 'Furnace inducer motor and flue pipe replaced on a Luxaire furnace in Skokie, IL, on December 28, 2026. Photos of the old inducer and the rusted flue pipe.',
    title: 'Furnace Inducer Motor and Flue Pipe Replacement in Skokie',
    description: 'On December 28, 2026 we replaced the inducer motor and the flue pipe on a Luxaire gas furnace in Skokie, IL. Photos of the dust-caked old inducer, the rusted old flue pipe and the chimney connection.',
    city: 'Skokie',
    area: 'Skokie, IL (north suburbs of Chicago)',
    areaHref: '/hvac-skokie/',
    date: '2026-12-28',
    dateLabel: 'December 28, 2026',
    service: { name: 'Furnace repair', href: '/furnace-repair-skokie/' },
    before: [photos.skInducerDusty, photos.skOldFlue, photos.skChimneyLiner, photos.skLuxaire],
    after: [],
    gbpPostDate: '2026-12-29',
    related: [
      { name: 'Furnace repair in Skokie', href: '/furnace-repair-skokie/' },
      { name: 'HVAC service in Skokie', href: '/hvac-skokie/' },
      { name: 'Furnace clicking but not turning on', href: '/furnace-clicking-but-not-turning-on/' },
    ],
    html: `
<h2>The job</h2>
<p>On December 28, 2026 we worked on a Luxaire gas furnace in a basement in Skokie. We replaced two parts: the inducer motor and the flue pipe that carries the furnace exhaust to the chimney.</p>

<h2>What we found</h2>
<p>The first photo is the old inducer motor after it came off the furnace. Its blower wheel is caked with dust and lint, packed between the blades. Behind it you can see the open burner compartment, the opening where the inducer mounts, and the gas valve and wiring below.</p>
<p>The second photo is the old flue pipe seen from above, with rust around its edge and seams. The third is the chimney liner opening in the basement wall, with the old pipe taken off, ready for the new connection.</p>

<h2>What we did</h2>
<ul>
<li>Removed the old inducer motor and installed a new one in its place.</li>
<li>Took out the old flue pipe and put in new flue pipe from the furnace to the chimney connection.</li>
</ul>
<p>We didn't get photos after the new parts went in on this job. The before photos show what came out.</p>

<h2>What the inducer motor does</h2>
<p>On most gas furnaces, the inducer is the small fan that starts first when the thermostat calls for heat. It pulls air through the burners and pushes the exhaust out through the flue pipe. The furnace checks that the inducer is running and moving air before it lets the burners light. When the inducer is worn out or can't move enough air, the furnace won't start, even though the thermostat is calling for heat. A clicking sound with no flame can be part of that: see our guide to a <a href="/furnace-clicking-but-not-turning-on/">furnace clicking but not turning on</a>. When the control shows a pressure switch error, see <a href="/furnace-pressure-switch-error/">why the pressure switch won't close</a>.</p>
<p>Signs the inducer may be the problem:</p>
<ul>
<li>A hum, rattle or grinding from the small motor near the top of the furnace when the heat starts.</li>
<li>The inducer runs, but the burners never light and the furnace tries again a few minutes later.</li>
<li>Nothing at all from the inducer when the thermostat calls for heat.</li>
</ul>

<h2>Why the flue pipe matters</h2>
<p>The flue pipe carries combustion gases, including carbon monoxide, from the furnace to the chimney. Rust and gaps in that pipe are not something to wait on. If your furnace's flue pipe is rusted or loose at its joints, have it looked at, and make sure you have a working carbon monoxide detector. More on our <a href="/carbon-monoxide-safety/">carbon monoxide safety</a> page.</p>

<h2>Furnace not starting in Skokie?</h2>
<p>If your furnace runs its fan but never lights, or you can see rust on the pipe between the furnace and the chimney, call or text us any time, day or night, or book a <a href="/furnace-repair-skokie/">furnace repair in Skokie</a> online. We find the cause first and you get the price before any work starts.</p>
`,
  },
  {
    slug: 'emergency-furnace-replacement-lincoln-square',
    meta: 'Sunday emergency furnace replacement in a Lincoln Square building, Chicago: the first of 8 units. Before and after photos of the work.',
    title: 'Furnace Replacements in a Lincoln Square Building, Chicago',
    description: 'Furnace replacements in one Lincoln Square building in Chicago: a Sunday emergency on December 20, 2026, then the next unit; 8 furnaces in all, 2 done so far. Before and after photos.',
    city: 'Lincoln Square, Chicago',
    area: 'Lincoln Square, Chicago, IL (North Side)',
    areaHref: '/hvac-lincoln-square/',
    date: '2026-12-20',
    dateLabel: 'Sunday, December 20, 2026',
    service: { name: 'Furnace installation', href: '/furnace-installation/' },
    before: [photos.lsqOldFurnace, photos.lsqOldBlower, photos.lsqOldCoil],
    after: [photos.lsqDelivered, photos.lsqSetBeforeVent, photos.lsqDuctwork, photos.lsqDuctSeam, photos.lsqGasPiping, photos.lsqNewFurnace, photos.lsqNewFurnaceFront, photos.lsq2Front, photos.lsq2GasFlue, photos.lsq2VentDuct, photos.lsq2Flame],
    gbpPostDate: '2026-12-21',
    related: [
      { name: 'Furnace installation in Chicago', href: '/furnace-installation/' },
      { name: 'Instant furnace and AC price', href: '/instant-price/' },
      { name: 'Emergency HVAC service', href: '/emergency-hvac/' },
      { name: 'HVAC service in Lincoln Square', href: '/hvac-lincoln-square/' },
    ],
    html: `
<h2>The job</h2>
<p>On Sunday, December 20, 2026, we replaced a gas furnace in a Lincoln Square home on Chicago's North Side as an emergency job. It's the kind of call nobody wants in December: the heat is out, it's the weekend, and the house is getting colder by the hour. The old furnace came out and a new one went in the same day.</p>

<h2>What came out</h2>
<p>The before photos show the old furnace with its panels off, and its blower assembly after we carried it outside. The blower motor and wheel were caked with dust, the kind of buildup that chokes airflow over the years. We also removed the old air conditioning evaporator coil that sat above the furnace in the duct, so the new furnace could be set and connected cleanly.</p>
<p>Dust on a blower wheel matters more than it looks. The wheel's curved blades fill up, the blower moves less air, and the furnace runs hotter than it should, which wears parts and can trip its high-limit switch. Here's <a href="/how-to-clean-furnace-blower-wheel/">how a furnace blower wheel gets cleaned</a> during service.</p>

<h2>What went in</h2>
<p>The new furnace is a <strong>Goodman 80% gas furnace</strong>. Its rating plate lists model GR9S800403ANAA, with a heating input of 40,000 BTU per hour and an output of 32,000 BTU per hour. An 80% furnace vents through a metal flue pipe, like the one it replaced, instead of the PVC pipes a high-efficiency furnace needs.</p>
<ul>
<li><strong>Ductwork:</strong> we measured and fitted the sheet-metal connection between the new furnace and the existing supply duct, leveled the furnace and fastened the duct to it.</li>
<li><strong>Gas:</strong> the gas line was connected to the new furnace's gas valve, with a drip leg on the line to catch debris before it reaches the valve.</li>
<li><strong>Venting:</strong> the metal flue pipe was connected to the new furnace's vent outlet.</li>
<li><strong>Cleanup:</strong> the furnace closet floor was vacuumed once the new furnace was in.</li>
</ul>

<h2>The second unit, and the rest of the building</h2>
<p>The emergency was the first of eight. The building has <strong>eight furnaces to replace</strong> in all, and the second is now done. The after photos of the second unit show the new Goodman furnace in a laundry closet, the gas line with its drip leg and the flue pipe connected, the vent and supply duct tied in on top, and the blue burner flame through the viewport after startup. We're working through the remaining units and will add them here as they're finished.</p>
<p>Replacing furnaces unit by unit in a multi-unit building has its own logistics: every furnace has to be carried in through the same halls and stairs, and every closet is a little different.</p>

<h2>Repair or replace in an emergency?</h2>
<p>A no-heat call doesn't automatically mean a new furnace. We diagnose first, and if the furnace can be repaired safely and makes sense to repair, that's the first option you hear. When replacement is the better answer, you see the options and prices before any work starts. For a sense of what a new furnace costs, our <a href="/instant-price/">instant price page</a> shows installed prices by size and efficiency.</p>

<h2>Signs your furnace is near the end</h2>
<ul>
<li>Repairs are coming more often, and each one costs more.</li>
<li>Some rooms never warm up, or the furnace runs a few minutes and shuts off.</li>
<li>Dust keeps building up inside, or the blower is loud.</li>
</ul>
<p>If you're in Lincoln Square, North Center, Ravenswood or anywhere else we serve and the heat is out, call or text us any time, day or night, including weekends and holidays, or book a <a href="/furnace-installation/">furnace installation</a> estimate online. Estimates on new systems are free.</p>
`,
  },
  {
    slug: 'furnace-gas-valve-replacement-lincolnwood',
    meta: 'Gas valve replacement on a Lennox furnace in Lincolnwood, IL: new Resideo valve on the gas line, wired to the furnace control. Before and after photos.',
    title: 'Furnace Gas Valve Replacement in Lincolnwood',
    description: 'A gas valve replacement on a Lennox furnace in Lincolnwood, IL, in December 2026: a new Resideo gas valve installed on the gas line and wired to the furnace control. Before and after photos.',
    city: 'Lincolnwood',
    area: 'Lincolnwood, IL (north suburbs of Chicago)',
    areaHref: '/hvac-lincolnwood/',
    date: '2026-12-15',
    dateLabel: 'December 15, 2026',
    service: { name: 'Furnace repair', href: '/furnace-repair/' },
    before: [photos.oldGasValve, photos.furnaceOpenGasValve],
    after: [photos.newGasValve],
    gbpPostDate: '2027-01-05',
    related: [
      { name: 'Thermostat says heat on but no heat', href: '/thermostat-says-heat-on-but-no-heat/' },
      { name: 'Furnace won’t turn on', href: '/furnace-wont-turn-on/' },
      { name: 'HVAC service in Lincolnwood', href: '/hvac-lincolnwood/' },
    ],
    html: `
<h2>The job</h2>
<p>On December 15, 2026 we replaced the gas valve on a Lennox gas furnace in Lincolnwood. The before photos show the old Honeywell gas valve after it came off, and the furnace with its upper door off: the inducer motor and its pressure switch at the top, the gas line coming in from the left, the gas valve in the middle, and the burners below it. The after photo is the new valve in place.</p>

<h2>What a gas valve does</h2>
<p>The gas valve is the part that lets gas into the burners. It stays shut until the furnace control board tells it to open, and the board only does that after the rest of the start-up has checked out: the inducer is running, the pressure switch has proved the venting, and the igniter is hot. When the board sends the signal, the valve opens, the burners light, and the flame sensor confirms the flame. If anything in that chain fails, the valve closes again.</p>
<p>That's why a furnace with a failed gas valve often looks like it's trying: you hear the inducer start, the igniter glows, and then nothing lights, or the furnace tries a few times and locks out.</p>

<h2>What we did</h2>
<ul>
<li>Opened the furnace and removed the old gas valve from the gas line.</li>
<li>Installed a new Resideo gas valve, threaded onto the gas piping on both sides.</li>
<li>Reconnected the valve's wiring to the furnace control.</li>
</ul>
<p>A gas valve is a safety part, so it's replaced, not taken apart. The label on the valve says the same: don't try to repair it, and replace it if it doesn't work properly. After any gas valve replacement, every gas connection should be leak-checked and the burners watched through a full heating cycle.</p>

<h2>Is it always the gas valve?</h2>
<p>No, and that's the point of testing first. The same no-flame symptom can come from a cracked igniter, a dirty flame sensor, a pressure switch that won't close, a weak inducer, a bad control board or simply no voltage reaching the valve. We measure the signal at the valve before condemning it. If the valve is getting the signal and still won't open, it's the valve. If it isn't getting the signal, the problem is somewhere upstream and a new valve wouldn't fix it.</p>

<h2>Signs your furnace may have the same problem</h2>
<ul>
<li>The inducer runs and the igniter glows, but the burners never light.</li>
<li>The furnace tries to start several times, then stops and blinks a code.</li>
<li>The thermostat says Heat On and the house keeps getting colder.</li>
</ul>
<p>Don't open or tap on a gas valve yourself, and if you smell gas, leave the house and call your gas utility from outside. If you're in Lincolnwood, Skokie, Niles or anywhere else we serve and the furnace won't light, call or text us any time, day or night, or book a <a href="/furnace-repair/">furnace repair</a> visit online. You get the price before any work starts.</p>
`,
  },
  {
    slug: 'water-heater-leak-repair-skokie',
    meta: 'Water heater leaking at the top in Skokie, IL: corroded fittings replaced with stainless flex connectors, so the tank could stay. Before and after photos.',
    title: 'Leaking Water Heater Repair in Skokie',
    description: 'A gas water heater leaking at the top in Skokie, IL: corroded copper and old fittings replaced with new stainless steel flexible connectors, so the tank could stay. Before and after photos.',
    city: 'Skokie',
    area: 'Skokie, IL (north suburbs of Chicago)',
    areaHref: '/hvac-skokie/',
    date: '2026-12',
    dateLabel: 'December 2026',
    service: { name: 'Water heater repair', href: '/services/' },
    before: [photos.waterHeaterBefore],
    after: [photos.waterHeaterAfter],
    gbpPostDate: '2027-01-03',
    related: [
      { name: 'Hot water heater replacement in Chicago', href: '/hot-water-heater-replacement-chicago/' },
      { name: 'Carbon monoxide safety checks', href: '/carbon-monoxide-safety/' },
      { name: 'Furnace leaking water: what it means', href: '/furnace-leaking-water/' },
      { name: 'HVAC service in Skokie', href: '/hvac-skokie/' },
    ],
    html: `
<h2>The call</h2>
<p>The homeowner in Skokie called because the water heater was leaking. A wet floor next to a water heater makes most people think the tank is done and a new one is coming. Sometimes that's true. Often the water is coming from the connections on top, and replacing them is a much smaller job than a new tank.</p>

<h2>What we found</h2>
<p>The before photo shows the top of this Richmond gas water heater. The copper pipe at the hot water outlet was corroded, with green and white crust built up around the joint. The old fittings on both the hot and cold side had rust on them, and the top of the tank carried rust stains where water had been seeping and drying over time. A foam pipe sleeve had come off and was sitting on top of the tank.</p>
<p>Corrosion like this is common where copper meets steel at a water heater. The two metals react with each other in the water, the joint weakens, and it starts to weep. A small drip at the top runs down the side of the tank and ends up on the floor, so the leak looks like it's coming from the tank itself.</p>

<h2>What we did</h2>
<ul>
<li>Removed the corroded copper and the old fittings from the hot and cold connections.</li>
<li>Installed new stainless steel flexible water connectors on both sides, with new fittings and unions so the heater can be serviced or replaced later without cutting pipe.</li>
<li>Reconnected the small water line that tees off the cold side, with its own new quarter-turn shutoff valve.</li>
</ul>
<p>The after photo shows the result: clean new connections and a dry tank top. The tank itself stayed in service. Flexible stainless connectors also give the piping a little room to move as it heats and cools, instead of putting that stress on a rigid joint at the top of the tank.</p>

<h2>Repair or replace a leaking water heater?</h2>
<ul>
<li>If the water is coming from the fittings, valves or connectors on top, a repair like this one usually fixes it.</li>
<li>If the water is coming from the bottom of the tank or the tank wall, the tank has rusted through and needs to be replaced. Our guide to <a href="/hot-water-heater-replacement-chicago/">hot water heater replacement in Chicago</a> covers what sets the cost and what the install includes.</li>
<li>Rust-colored hot water, rumbling and an older tank point toward replacement sooner rather than later.</li>
<li>Water heaters burn gas and vent through the flue, so any repair should also leave the venting and the gas connection in safe shape.</li>
</ul>
<p>We find where the water is really coming from before we recommend anything, and you get the options and the price before any work starts. If you're in Skokie, Evanston, Lincolnwood or anywhere else we serve and there's water around your water heater, turn off the water to the heater and call or text us any time, day or night.</p>
`,
  },
  {
    slug: 'hvac-zoning-installation-norridge',
    meta: 'HVAC zoning in Norridge, IL: a Honeywell zone panel on a high-efficiency Payne furnace, with an ecobee thermostat in each zone. Before and after photos.',
    title: 'HVAC Zoning with an ecobee in Every Zone, Norridge',
    description: 'A zoning installation in Norridge, IL, next to Chicago’s Northwest Side: a Honeywell HZ322 zone panel wired to a high-efficiency Payne furnace, with its own ecobee smart thermostat in each zone. Before and after photos.',
    city: 'Norridge',
    area: 'Norridge, IL (next to Chicago’s Northwest Side)',
    areaHref: '/hvac-norridge/',
    date: '2026-11',
    dateLabel: 'November 2026',
    service: { name: 'Thermostats and zoning', href: '/thermostat-installation/' },
    before: [photos.payneFurnace, photos.zonePanelWired],
    after: [photos.zonePanelNormal, photos.ecobeeZoneThermostat],
    gbpPostDate: '2027-01-01',
    related: [
      { name: 'HVAC zoning explained', href: '/hvac-zoning-explained/' },
      { name: 'Thermostat and zoning installation', href: '/thermostat-installation/' },
      { name: 'HVAC service in Norridge', href: '/hvac-norridge/' },
    ],
    html: `
<h2>The problem zoning solves</h2>
<p>One thermostat can only read the temperature in the room it hangs in. In a Chicago-area home with more than one floor, or with rooms that face the lake wind, that means one part of the house is comfortable and another is too warm or too cold. Zoning splits the house into areas that each get their own thermostat, so the furnace heats the part that asks for it. The same zones work for central air in summer, when the upstairs bedrooms are usually the hot ones.</p>

<h2>What we installed</h2>
<p>On this job in Norridge in November 2026 we set up a zoned system on the home's high-efficiency Payne gas furnace (the one with the two white PVC pipes for intake and exhaust in the first photo).</p>
<ul>
<li>A Honeywell HZ322 zone control panel, mounted on the wall and wired to the furnace. The HZ322 can run up to three zones.</li>
<li>An ecobee smart thermostat in each zone, so every part of the house has its own setting and schedule.</li>
<li>Low-voltage wiring from each thermostat and each zone damper back to the panel, run neatly along the ceiling and strapped in place.</li>
</ul>
<p>The panel is the traffic controller. When a thermostat calls for heat, the panel opens the dampers in the ducts for that zone, keeps the others closed, and tells the furnace to run. When every zone is satisfied, the furnace shuts off.</p>

<h2>Startup and checkout</h2>
<p>The before photo shows the panel wired but not yet powered. After startup the display reads Normal Mode and the zone lights show which zones are calling. The ecobee in the after photo is set to Heat, with its menu open on System, Sensors and Schedule, the settings each zone uses to run on its own.</p>

<h2>Why smart thermostats on a zoned system</h2>
<p>Each zone can follow its own schedule: bedrooms cooler at night, the main floor warmer in the evening, rooms nobody uses during the day set back. The U.S. Department of Energy's Energy Saver guide notes that turning the thermostat back <a href="https://www.energy.gov/sites/default/files/2022-08/energy-saver-guide-2022.pdf" rel="noopener" target="_blank">7 to 10 degrees for 8 hours a day</a> can save up to 10% a year on heating and cooling. A zoned house can set back the rooms it isn't using, not the whole home at once.</p>

<h2>Is zoning right for your home?</h2>
<ul>
<li>One floor is always warmer than the other, winter or summer.</li>
<li>A finished basement, an addition or an attic room never matches the rest of the house.</li>
<li>Someone in the family is always adjusting the thermostat.</li>
</ul>
<p>Whether zoning fits depends on the ductwork, where dampers can go and what the furnace can handle, so we look at all three before quoting. You get the options and prices in writing before any work starts. If you're in Norridge, Norwood Park, Park Ridge or nearby and any of this sounds like your home, call or text us any time, or book a <a href="/thermostat-installation/">thermostat and zoning</a> visit online.</p>
`,
  },
  {
    slug: 'ac-installation-lincoln-park',
    meta: 'Rooftop AC replacement in Lincoln Park, Chicago: old condenser out, new R-454B condenser in, with a refrigerant leak sensor. Before and after photos.',
    title: 'Rooftop AC Replacement in Lincoln Park, Chicago',
    description: 'A central air conditioner replacement on a flat roof in Lincoln Park, Chicago: the old condenser removed, a new R-454B condenser installed with a refrigerant leak sensor at the indoor unit. Before and after photos and video.',
    city: 'Lincoln Park, Chicago',
    area: 'Lincoln Park, Chicago, IL (North Side)',
    areaHref: '/hvac-lincoln-park/',
    date: '2026-09',
    dateLabel: 'September 2026',
    service: { name: 'AC installation', href: '/ac-installation/' },
    before: [photos.oldAcRoofBefore, photos.oldAcRemoved],
    after: [photos.newAcRoof, photos.newAcWiringRain, photos.a2lControlBoard],
    video: { src: '/video/ac-install-lincoln-park-roof.mp4', poster: '/video/ac-install-lincoln-park-roof.jpg', caption: 'The new condenser on the roof, filmed on install day in the rain.' },
    gbpPostDate: '2026-12-30',
    related: [
      { name: 'AC installation in Chicago', href: '/ac-installation/' },
      { name: 'Furnace and AC replacement together', href: '/furnace-and-ac-replacement-together/' },
      { name: 'HVAC in Lincoln Park', href: '/hvac-lincoln-park/' },
    ],
    html: `
<h2>The job</h2>
<p>This Lincoln Park building has its air conditioner condenser up on a flat roof, which is common on Chicago two-flats and greystones where there's no yard space for the outdoor unit. The old condenser was coming out and a new central air system was going in, with the work split between the roof and the furnace room below.</p>

<h2>Removing the old condenser</h2>
<p>On the roof we disconnected the old outdoor unit and took it apart where it sat: the compressor, the coil, the fan and motor, and the cabinet panels. Taking it apart on the roof makes the pieces small enough to carry down, instead of moving a whole condenser over the parapet.</p>

<h2>Installing the new condenser</h2>
<p>The new condenser went onto a pad in the same spot, then connected to the refrigerant lines and wired. Rain came in during the install, so the crew finished the electrical and refrigerant connections under an umbrella to keep the open control panel and the fittings dry. The video on this page was taken on the roof that day.</p>

<h2>R-454B and the leak sensor</h2>
<p>The new system uses R-454B, the refrigerant replacing R-410A in new home air conditioners. R-454B is classed as mildly flammable (A2L), so systems built for it include a leak sensor at the indoor unit. Carrier explains that this sensor <a href="https://www.carrier.com/us/en/residential/hvac-resources/r-454b-refrigerant/" rel="noopener" target="_blank">continuously monitors for leaks and turns on the blower to disperse the refrigerant</a> if it finds one. On this job the sensor and its control board were mounted on the indoor unit next to the furnace, and the cabinet carries the R-454B label so any future technician knows which tools and procedures to use.</p>

<h2>What this means if your AC is on a roof</h2>
<ul>
<li>A rooftop condenser can often be replaced without lifting the whole unit off the roof: the old one comes apart where it sits and goes down in pieces.</li>
<li>New systems use R-454B, so the indoor side gets work too: the coil, the line connections and the leak sensor have to match the new condenser.</li>
<li>Roof access, the parapet and the condition of the roof around the pad are part of the estimate, so we look at them before quoting.</li>
</ul>
<p>Estimates on new systems are free, and you see the options and prices before any work starts. If you're in Lincoln Park or anywhere else on the North Side and your air conditioner is near the end of its life, call or text us any time, or book an <a href="/ac-installation/">AC installation</a> estimate online.</p>
`,
  },
  {
    slug: 'boiler-repipe-lincolnwood',
    meta: 'Boiler repipe in Lincolnwood, IL: corroded fittings, an old circulator and a scaled feed valve replaced with new copper piping. Before and after photos.',
    title: 'Full Hot-Water Boiler Repipe in Lincolnwood',
    description: 'A full repipe of a hot-water boiler in Lincolnwood, IL: corroded steel fittings, an old circulator pump and a scaled feed valve replaced with new copper piping. Before and after photos.',
    city: 'Lincolnwood',
    area: 'Lincolnwood, IL (north suburbs of Chicago)',
    areaHref: '/hvac-lincolnwood/',
    date: '2026-12',
    dateLabel: 'December 2026',
    service: { name: 'Boiler repair', href: '/boiler-repair/' },
    before: [photos.corrodedZoneFittings, photos.scaledFeedValve, photos.cuttingCirculatorPiping],
    after: [photos.boilerRepipeAssembly],
    gbpPostDate: '2026-12-28',
    related: [
      { name: 'Boiler pipe replacement: repipe or spot repair?', href: '/boiler-pipe-replacement/' },
      { name: 'Boiler keeps losing pressure? Finding the leak', href: '/boiler-losing-pressure/' },
      { name: 'Boiler leaking water: what it means', href: '/boiler-leaking-water/' },
      { name: 'Boiler pressure too high or too low', href: '/boiler-pressure-guide/' },
    ],
    html: `
<h2>What we found</h2>
<p>The piping around this hot-water boiler in Lincolnwood had reached the end of its life. The steel fittings and threaded joints next to the boiler were heavily corroded, with rust and green crust at the brass and copper connections. The circulator pump that moves hot water out to the radiators sat on rusted steel pipe, and its flanges were rusted through the paint.</p>
<p>The pressure-reducing feed valve, the part that keeps the system topped up with water, had an inlet packed with mineral scale. A feed valve in that condition can't refill the system properly, so every small leak around the boiler shows up as falling pressure and cold radiators. Patching one fitting at a time would have meant coming back for the next one.</p>

<h2>What we did</h2>
<p>We replaced all of the piping around the boiler: a full repipe of the near-boiler piping rather than a single repair.</p>
<ul>
<li>Drained the heating system at the expansion tank so the old piping could come out dry.</li>
<li>Cut out the rusted steel pipe and fittings, and removed the old circulator pump with its corroded flanges.</li>
<li>Removed the scaled feed valve.</li>
<li>Built and brazed the new copper piping ahead of time, then fitted it in place.</li>
</ul>
<p>Building the new copper assembly ahead of time meant the pipe runs, joints and pump connections were laid out and brazed on a bench, where every joint can be done carefully, before the work in the basement started.</p>

<h2>Why a repipe instead of spot repairs</h2>
<p>On older Chicago-area boiler systems, the piping right next to the boiler takes the most heat, water and corrosion. When several fittings, the pump connections and the feed valve are all worn at the same time, replacing them together gives the boiler a clean start: new joints, a feed valve that can do its job, and no old steel left to rust through next winter.</p>

<h2>Signs your boiler piping may need the same work</h2>
<ul>
<li>Rust, white crust or green corrosion on fittings and valves around the boiler.</li>
<li>Pressure that keeps dropping, or a feed valve you keep having to help along.</li>
<li>Drips at the circulator pump flanges or a pump that sounds rough.</li>
<li>Water on the floor near the boiler after it runs.</li>
</ul>
<p>We look at the whole system before recommending anything, and you see the options and the price before any work starts. If you're in Lincolnwood, Skokie, Niles or anywhere else we serve and your boiler piping looks like the photos on this page, call or text us any time, day or night, or book a <a href="/boiler-repair/">boiler repair</a> visit online.</p>
`,
  },
];

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
