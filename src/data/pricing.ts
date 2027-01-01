/**
 * Installed prices for the online price tool (/instant-price/). Owner-supplied 2026-12-16; never change without the owner.
 * Furnace: Comfortmaker, installed. 80% two-stage = 80% single-stage + $200 (owner 2026-12-18; was +5%); 96% single-stage = 80% price + 10%;
 * 96% two-stage variable-speed = 80% price + 20% (owner 2026-12-16).
 * AC: Comfortmaker N5A5S 14.3 SEER2 (R-454B) with matching coil, installed.
 * Packages (owner 2026-12-16): furnace + AC = 5% off; furnace + AC + APCO UV = 10% off. APCO UV light: optional add-on.
 * The site shows a range: the price to RANGE_PCT above it (owner asked for ranges; the % is the team's proposal until confirmed).
 * Final price is confirmed in writing after a free in-home visit.
 */
export interface SizeRow { id: string; label: string; price: number }

/** Price increase (owner 2027-01-01): every price on the site and in the CRM price book goes up 10% from Feb 1, 2027
 *  (Chicago time); the service call fee does not change. Rounding (team default, owner gave none): prices ending in 9
 *  stay ending in 9 (3,999 → 4,399; 199 → 219), everything else goes to the nearest $5. The switch happens at build time:
 *  the deploy workflow rebuilds the site early on Feb 1 (cron), and every later build keeps the new prices. */
export const PRICE_RISE = { fromUtc: '2027-02-01T06:00:00Z', pct: 0.10 };
export const priceRiseLive = (d = new Date()) => d >= new Date(PRICE_RISE.fromUtc);
export const raise = (n: number, d = new Date()) => {
  if (!priceRiseLive(d) || !n) return n;
  const x = n * (1 + PRICE_RISE.pct);
  return n % 10 === 9 ? Math.round((x - 9) / 10) * 10 + 9 : Math.round(x / 5) * 5;
};
const up = <T extends { price: number }>(rows: T[]): T[] => rows.map((r) => ({ ...r, price: raise(r.price) }));

export const furnaceSizes: SizeRow[] = up([
  { id: 'f45', label: '40,000–45,000 BTU', price: 3150 },
  { id: 'f70', label: '60,000–70,000 BTU', price: 3650 },
  { id: 'f90', label: '80,000–90,000 BTU', price: 3999 },
  { id: 'f110', label: '100,000–110,000 BTU', price: 4360 },
  { id: 'f130', label: '130,000 BTU', price: 4980 },
]);

export const furnaceTiers = [
  { id: 'basic', label: '80% furnace', model: 'Comfortmaker 80% single-stage', factor: 1, add: 0, note: 'Vents into the chimney like most older Chicago furnaces.' },
  { id: 'basic2', label: '80% two-stage', model: 'Comfortmaker 80% two-stage', factor: 1, add: raise(200), note: 'Same chimney venting, but runs on low most of the time: quieter, more even heat.' },
  { id: 'better', label: '96% high-efficiency', model: 'Comfortmaker 96% single-stage', factor: 1.1, add: 0, note: 'Burns less gas; vents out the side wall with PVC pipe.' },
  { id: 'best', label: '96% two-stage, variable speed', model: 'Comfortmaker 96% two-stage variable-speed', factor: 1.2, add: 0, note: 'Two-stage plus high efficiency: the quietest, most even heat and the lowest gas use.' },
] as const;

export const acSizes: SizeRow[] = up([
  { id: 'a15', label: '1.5 ton', price: 3100 },
  { id: 'a20', label: '2 ton', price: 3350 },
  { id: 'a25', label: '2.5 ton', price: 3890 },
  { id: 'a30', label: '3 ton', price: 4360 },
  { id: 'a35', label: '3.5 ton', price: 4620 },
  { id: 'a40', label: '4 ton', price: 4999 },
  { id: 'a50', label: '5 ton', price: 6655 },
]);
export const acModel = 'Comfortmaker 14.3 SEER2 central air with matching coil (R-454B)';

export const uvAddon = { label: 'APCO UV air purifier light', price: raise(1275) };

/** Add-ons (owner 2026-12-16). One humidifier and one thermostat at most. Humidifiers: AprilAire (owner); Nest: the standard
 *  Nest Thermostat, not the Learning model (owner). */
export const humidifiers = up([
  { id: 'hbypass', label: 'AprilAire bypass humidifier', note: 'Uses the furnace airflow; adds moisture through the winter.', price: 1120 },
  { id: 'hpower', label: 'AprilAire fan-powered humidifier', note: 'Its own fan pushes more moisture, for bigger or drier homes.', price: 1310 },
]);
export const airCleaner = { label: 'Media filter cabinet with a 5-inch filter', price: raise(730) }; // owner 2026-12-18: filter rack like Carrier/Lennox, 20x25x5 filter
/** Standard thermostat: free with any new furnace or AC (owner 2026-12-18). */
export const standardThermostat = { id: 'standard', label: 'Chicago Aircare Pro non-programmable thermostat', note: 'Included free with your new furnace or AC.' }; // owner: no maker name on the site
export const thermostats = up([
  { id: 'ecobee', label: 'ecobee smart thermostat', note: 'Control it from your phone.', price: 330 }, // owner 2026-12-18: was $430
  { id: 'nest', label: 'Google Nest Thermostat', note: 'Control it from your phone.', price: 430 },
]);

/** Water heaters: removed from the site (owner 2026-12-31: no water heater mentions anywhere on the site). */

export const packageDiscount = { furnaceAc: 0.05, furnaceAcUv: 0.10 };
export const RANGE_PCT = 0.10;

/** What the installed price includes, at no extra charge (owner 2026-12-16: required work is part of the job, never priced
 *  separately). `when`: all · furnace (any furnace) · f80 (80% furnaces) · f96 (96% furnaces) · ac. Items come from the owner's
 *  install-scope list in the CRM estimate templates plus the venting the owner named (flue pipe; PVC exhaust and fresh air). */
export type IncludedWhen = 'all' | 'furnace' | 'f80' | 'f96' | 'ac' | 'wh' | 'whAtm' | 'whPv';
export const included: { text: string; when: IncludedWhen }[] = [
  { text: 'Removal and disposal of the old equipment', when: 'all' },
  { text: 'New plenum', when: 'furnace' },
  { text: 'New filter base', when: 'furnace' },
  { text: 'Custom sheet-metal transition to your ductwork', when: 'furnace' },
  { text: 'New hard-pipe gas connection', when: 'furnace' },
  { text: 'Furnace raised on blocks off the floor', when: 'furnace' },
  { text: 'New flue pipe to the chimney', when: 'f80' },
  { text: 'New PVC exhaust and fresh-air pipes for the furnace', when: 'f96' },
  { text: 'Condensate drain line', when: 'f96' },
  { text: 'Chimney venting checked for any appliance still on it', when: 'f96' },
  { text: 'New outdoor disconnect box, electrical whip and breaker', when: 'ac' },
  { text: 'Refrigerant line set flushed and conditioned', when: 'ac' },
  { text: 'Custom sheet metal for the new coil', when: 'ac' },
  { text: 'New non-programmable thermostat (or upgrade to a smart one)', when: 'all' },
  { text: 'Permit', when: 'all' },
  { text: '10-year manufacturer parts warranty on the Comfortmaker equipment', when: 'all' },
  { text: '1-year labor warranty', when: 'all' },
];

export const furnacePrice = (sizeId: string, tierId: string) => {
  const s = furnaceSizes.find((x) => x.id === sizeId); const t = furnaceTiers.find((x) => x.id === tierId);
  return s && t ? Math.round(s.price * t.factor + t.add) : 0;
};
export const fromPrice = Math.min(furnaceSizes[0].price, acSizes[0].price);
