import type { Opt, PriceItem } from './db';

/**
 * Ready-made Good / Better / Best installation proposals (owner request 2026-12-06):
 * furnace only, AC only, AC + furnace, boiler only. Items come from the price book by name,
 * so the prices the owner sets there flow into every proposal. Missing items are skipped.
 */
export type TemplateKind = 'furnace' | 'ac' | 'ac-furnace' | 'boiler';
export const TEMPLATE_LABEL: Record<TemplateKind, string> = {
  furnace: 'Furnace replacement', ac: 'AC replacement', 'ac-furnace': 'Furnace + AC replacement', boiler: 'Boiler replacement',
};
export const FURNACE_SIZES = ['045', '070', '090', '110', '135', '155'] as const;
export const FURNACE_LABEL: Record<string, string> = { '045': '44,000 BTU', '070': '66,000 BTU', '090': '88,000 BTU', '110': '110,000 BTU', '135': '132,000 BTU', '155': '154,000 BTU' };
export const AC_TONS: Record<string, string> = { '18': '1.5 ton', '24': '2 ton', '30': '2.5 ton', '36': '3 ton', '42': '3.5 ton', '48': '4 ton', '60': '5 ton' };

type Pick = (p: PriceItem) => boolean;
interface OptSpec { title: string; description: string; picks: Pick[] }
const named = (name: string): Pick => (p) => p.name === name;
const starts = (prefix: string): Pick => (p) => p.name.startsWith(prefix);
/** Alternatives in order of preference: the first one found in the price book wins. */
const first = (...alts: Pick[]): Pick => Object.assign((p: PriceItem) => alts.some((a) => a(p)), { alts });

export function buildTemplate(kind: TemplateKind, furnace: string, tons: string): Record<Opt, OptSpec> {
  const f80 = starts(`Comfortmaker N80ESN${furnace}`);
  const f96 = first(starts(`Comfortmaker N96MSN${furnace === '070' ? '06' : furnace === '090' ? '08' : furnace === '110' ? '10' : '__'}`), named('Comfortmaker N96MSN 96% single-stage furnace (size per load calculation)'));
  const f96vs = first(starts(`Comfortmaker G96VTN${furnace === '090' ? '08' : '__'}`), named('Comfortmaker G96VTN 96% two-stage variable-speed furnace (size per load calculation)'));
  const ac = starts(`Comfortmaker N5A5S${tons}`);
  const hp = starts(`Comfortmaker R5H5S${tons}`);
  const ion = starts(`Comfortmaker C5H8T${tons}`);
  const coil = named('Matching cased evaporator coil, R-454B (size per system)');
  const common = [named('Removal and disposal of old equipment'), named('Permit'), named('Thermostat setup and system walkthrough')];
  const furnLabor = named('Furnace installation labor');
  const acLabor = named('AC installation labor (condenser, coil, line set)');
  const hpLabor = named('Heat pump installation labor');
  const pvc = named('PVC venting kit for high-efficiency furnace');
  const pad = named('Condenser pad and disconnect');
  const smart = named('Smart / wireless thermostat');

  if (kind === 'furnace') return {
    good: { title: 'Good: 80% furnace', description: 'Comfortmaker 80% single-stage furnace with an ECM blower. Lowest upfront cost; vents through the existing chimney.', picks: [f80, furnLabor, ...common] },
    better: { title: 'Better: 96% furnace', description: 'Comfortmaker 96% high-efficiency furnace. Uses less gas every winter; PVC venting and condensate drain. Often qualifies for gas utility rebates.', picks: [f96, furnLabor, pvc, ...common] },
    best: { title: 'Best: 96% two-stage variable-speed', description: 'Comfortmaker 96% two-stage furnace with a variable-speed blower: quieter, more even heat, better air filtration. Smart thermostat included.', picks: [f96vs, furnLabor, pvc, smart, ...common] },
  };
  if (kind === 'ac') return {
    good: { title: 'Good: 14.3 SEER2 AC', description: 'Comfortmaker single-stage air conditioner with a matching R-454B coil.', picks: [ac, coil, acLabor, pad, ...common] },
    better: { title: 'Better: heat pump', description: 'Comfortmaker heat pump: cools in summer and heats in spring and fall, with your furnace as backup in deep cold (dual fuel).', picks: [hp, coil, hpLabor, pad, ...common] },
    best: { title: 'Best: Ion two-stage heat pump', description: 'Comfortmaker Ion two-stage heat pump, up to 18 SEER2: quieter, better humidity control, lower energy use. Smart thermostat included.', picks: [ion, coil, hpLabor, pad, smart, ...common] },
  };
  if (kind === 'ac-furnace') return {
    good: { title: 'Good: 80% furnace + 14.3 SEER2 AC', description: 'Comfortmaker 80% furnace and single-stage AC with a matching coil. Lowest upfront cost.', picks: [f80, ac, coil, furnLabor, acLabor, pad, ...common] },
    better: { title: 'Better: 96% furnace + 14.3 SEER2 AC', description: 'Comfortmaker 96% high-efficiency furnace and single-stage AC. Lower gas bills; often qualifies for utility rebates.', picks: [f96, ac, coil, furnLabor, acLabor, pvc, pad, ...common] },
    best: { title: 'Best: 96% two-stage furnace + Ion heat pump', description: 'Comfortmaker 96% two-stage variable-speed furnace with an Ion two-stage heat pump (dual fuel): the quietest, most even comfort and lowest energy use. Smart thermostat included.', picks: [f96vs, ion, coil, furnLabor, hpLabor, pvc, pad, smart, ...common] },
  };
  return {
    good: { title: 'Good: standard boiler replacement', description: 'Replacement boiler matched to your steam or hot-water system. Technician adds the brand and model.', picks: [first(named('Hot-water boiler: installed'), named('Steam boiler: installed')), named('Boiler installation labor'), ...common] },
    better: { title: 'Better: boiler + new controls', description: 'Replacement boiler with new controls and safety devices (low-water cutoff, relief valve, expansion tank as needed). Technician adds the brand and model.', picks: [first(named('Hot-water boiler: installed'), named('Steam boiler: installed')), named('Boiler installation labor'), named('Low-water cutoff'), named('Expansion tank'), ...common] },
    best: { title: 'Best: high-efficiency boiler', description: 'High-efficiency boiler (hot-water systems) with new controls and a smart thermostat. Technician adds the brand and model.', picks: [first(named('Hot-water boiler: installed'), named('Steam boiler: installed')), named('Boiler installation labor'), named('Expansion tank'), smart, ...common] },
  };
}

/** Turn a template into line items using the price book (first match per pick). */
export function templateLines(spec: OptSpec, prices: PriceItem[], option: Opt) {
  const out: { price_item_id: string; kind: string; name: string; description: string; qty: number; unit_price: number; taxable: boolean; position: number; option: Opt }[] = [];
  for (const pick of spec.picks) {
    const alts = (pick as Pick & { alts?: Pick[] }).alts ?? [pick];
    let p: PriceItem | undefined;
    for (const a of alts) { p = prices.find(a); if (p) break; }
    if (p && !out.some((o) => o.price_item_id === p.id)) out.push({ price_item_id: p.id, kind: p.kind, name: p.name, description: p.description, qty: 1, unit_price: p.price ?? 0, taxable: p.taxable, position: out.length, option });
  }
  return out;
}
