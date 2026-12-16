/**
 * Installed prices for the online price tool (/instant-price/). Owner-supplied 2026-12-16; never change without the owner.
 * Furnace: Comfortmaker, installed. 96% single-stage = 80% price + 10%; 96% two-stage variable-speed = 80% price + 20%.
 * AC: Comfortmaker N5A5S 14.3 SEER2 (R-454B) with matching coil, installed.
 * Furnace + AC = the sum (owner gave no package discount). APCO UV light: optional add-on.
 * Final price is confirmed in writing after a free in-home visit.
 */
export interface SizeRow { id: string; label: string; price: number }

export const furnaceSizes: SizeRow[] = [
  { id: 'f45', label: '40,000–45,000 BTU', price: 3150 },
  { id: 'f70', label: '60,000–70,000 BTU', price: 3650 },
  { id: 'f90', label: '80,000–90,000 BTU', price: 3999 },
  { id: 'f110', label: '100,000–110,000 BTU', price: 4360 },
  { id: 'f130', label: '130,000 BTU', price: 4980 },
];

export const furnaceTiers = [
  { id: 'basic', label: '80% furnace', model: 'Comfortmaker 80% single-stage', factor: 1, note: 'Vents into the chimney like most older Chicago furnaces.' },
  { id: 'better', label: '96% high-efficiency', model: 'Comfortmaker 96% single-stage', factor: 1.1, note: 'Burns less gas; vents out the side wall with PVC pipe.' },
  { id: 'best', label: '96% two-stage, variable speed', model: 'Comfortmaker 96% two-stage variable-speed', factor: 1.2, note: 'Runs low most of the time: quieter, more even heat, lower bills.' },
] as const;

export const acSizes: SizeRow[] = [
  { id: 'a15', label: '1.5 ton', price: 3100 },
  { id: 'a20', label: '2 ton', price: 3350 },
  { id: 'a25', label: '2.5 ton', price: 3890 },
  { id: 'a30', label: '3 ton', price: 4360 },
  { id: 'a35', label: '3.5 ton', price: 4620 },
  { id: 'a40', label: '4 ton', price: 4999 },
  { id: 'a50', label: '5 ton', price: 6655 },
];
export const acModel = 'Comfortmaker 14.3 SEER2 central air with matching coil (R-454B)';

export const uvAddon = { label: 'APCO UV air purifier light', price: 1275 };

export const furnacePrice = (sizeId: string, tierId: string) => {
  const s = furnaceSizes.find((x) => x.id === sizeId); const t = furnaceTiers.find((x) => x.id === tierId);
  return s && t ? Math.round(s.price * t.factor) : 0;
};
export const fromPrice = Math.min(furnaceSizes[0].price, acSizes[0].price);
