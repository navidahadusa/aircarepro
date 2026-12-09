import type { CheckItem } from '../lib/db';

/** Standard checklists the tech can load onto a job. Edit freely; add your own items on the job. */
export const CHECKLISTS: Record<string, string[]> = {
  'Furnace tune-up': [
    'Thermostat: operation and settings checked', 'Filter checked / replaced (size noted)', 'Burners and ignition inspected', 'Flame sensor cleaned',
    'Igniter checked', 'Inducer motor and pressure switch checked', 'Heat exchanger visually inspected', 'Flue / venting checked for blockage and leaks',
    'Gas pressure checked', 'Blower wheel and motor inspected', 'Temperature rise measured', 'Safety limits tested', 'Condensate drain cleared (high-efficiency)',
    'CO reading taken near the furnace', 'Electrical connections tightened',
  ],
  'AC tune-up': [
    'Thermostat: cooling operation checked', 'Filter checked / replaced', 'Outdoor coil cleaned', 'Indoor coil inspected', 'Refrigerant pressures and temperatures recorded',
    'Capacitor tested (µF recorded)', 'Contactor inspected', 'Condenser fan motor checked', 'Condensate drain and pan cleared', 'Temperature split measured',
    'Electrical connections tightened', 'Disconnect and wiring inspected',
  ],
  'Boiler: hot water': [
    'Pressure and temperature gauge readings recorded', 'Expansion tank checked', 'Circulator pump checked', 'Air purged / radiators bled where needed',
    'Relief valve inspected', 'Burner and ignition inspected', 'Venting / chimney checked', 'Low-water cutoff tested (if equipped)', 'Zone valves checked', 'CO reading taken near the boiler',
  ],
  'Boiler: steam': [
    'Gauge glass: water level checked, glass cleaned', 'Low-water cutoff blown down and tested', 'Pressuretrol setting checked', 'Main vents checked',
    'Radiator vents checked', 'Burner and ignition inspected', 'Venting / chimney checked', 'Pigtail siphon checked', 'Near-boiler piping inspected for leaks', 'CO reading taken near the boiler',
  ],
  'Heat pump': [
    'Heating and cooling modes tested', 'Defrost cycle checked', 'Auxiliary / emergency heat tested', 'Outdoor coil cleaned', 'Refrigerant readings recorded',
    'Reversing valve operation checked', 'Capacitor and contactor tested', 'Filter checked / replaced', 'Condensate drain cleared',
  ],
  'Install / start-up': [
    'Permit number recorded', 'Old equipment removed', 'Equipment model and serial added to Equipment', 'Gas leak test passed', 'Venting installed and checked',
    'Condensate drain installed and tested', 'Refrigerant charge set and recorded', 'Thermostat set up', 'Customer shown how to use the system', 'Warranty registration info given', 'Work area cleaned',
  ],
};

export default function Checklist({ items, onChange, disabled }: { items: CheckItem[]; onChange: (items: CheckItem[]) => void; disabled?: boolean }) {
  const done = items.filter((i) => i.done).length;
  const load = (name: string) => {
    const have = new Set(items.map((i) => i.label));
    onChange([...items, ...CHECKLISTS[name].filter((l) => !have.has(l)).map((label) => ({ label, done: false, note: '' }))]);
  };
  return (
    <div className="checklist">
      {!!items.length && <p className="hint">{done} of {items.length} done</p>}
      <ul>
        {items.map((it, k) => (
          <li key={k} className={it.done ? 'done' : ''}>
            <label className="check"><input type="checkbox" checked={it.done} disabled={disabled} onChange={() => onChange(items.map((x, i) => (i === k ? { ...x, done: !x.done } : x)))} /> {it.label}</label>
            <input className="cl-note" placeholder="Reading / note" value={it.note ?? ''} disabled={disabled} aria-label={`Note for ${it.label}`} onChange={(e) => onChange(items.map((x, i) => (i === k ? { ...x, note: e.target.value } : x)))} />
            {!disabled && <button type="button" className="link" aria-label={`Remove ${it.label}`} onClick={() => onChange(items.filter((_, i) => i !== k))}>✕</button>}
          </li>
        ))}
      </ul>
      {!disabled && (
        <div className="row">
          <select aria-label="Add a checklist" value="" onChange={(e) => e.target.value && load(e.target.value)}>
            <option value="">+ Add a checklist…</option>
            {Object.keys(CHECKLISTS).map((n) => <option key={n}>{n}</option>)}
          </select>
          <button type="button" className="ghost small" onClick={() => { const l = prompt('Checklist item'); if (l?.trim()) onChange([...items, { label: l.trim(), done: false, note: '' }]); }}>+ Item</button>
        </div>
      )}
    </div>
  );
}
