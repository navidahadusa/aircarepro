/**
 * Project case studies (owner rule 2026-12-15): every finished job with photos becomes a project page
 * (about 450 to 500 words, city + neighborhood, date, before and after photos) AND a Google Business Profile
 * post about the same job. Facts come only from the owner (what was done, where, when) and from what the
 * photos show. Never invent customer names, street addresses, prices, durations or results.
 * Owners: Maya Lin (text), Chloe Vance (photos), Hannah Carter (GBP post), Elena Brooks (links/schema).
 */
import { photos, type Photo } from './photos';

export interface Project {
  slug: string;
  title: string;
  description: string;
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
}

export const projects: Project[] = [
  {
    slug: 'boiler-repipe-lincolnwood',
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
