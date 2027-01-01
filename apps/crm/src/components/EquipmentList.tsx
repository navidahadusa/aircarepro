import { useEffect, useState } from 'react';
import { ai, AI_READY, list, photoToBase64, remove, save, type Equipment } from '../lib/db';

const KINDS = ['furnace', 'AC condenser', 'evaporator coil', 'boiler', 'heat pump', 'mini-split', 'water heater', 'humidifier', 'air purifier / UV', 'thermostat', 'other'];
const AI_KIND: Record<string, string> = { furnace: 'furnace', boiler: 'boiler', 'air conditioner': 'AC condenser', 'heat pump': 'heat pump', 'mini-split': 'mini-split', thermostat: 'thermostat' };
const blank = (customer_id: string): Partial<Equipment> => ({ customer_id, kind: 'furnace', brand: '', model: '', serial: '', install_year: '', location: '', notes: '' });

/** Customer's equipment with model and serial numbers. Optional select mode for linking a job to one unit. */
export default function EquipmentList({ customerId, selectedId, onSelect }: { customerId: string; selectedId?: string | null; onSelect?: (id: string | null) => void }) {
  const [items, setItems] = useState<Equipment[]>([]);
  const [reading, setReading] = useState(false);
  const [aiMsg, setAiMsg] = useState('');
  const readPlate = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f || !edit) return;
    setReading(true); setAiMsg('');
    try {
      const r = await ai<{ brand: string; model: string; serial: string; kind: string; install_year: string }>('nameplate', { image: await photoToBase64(f), mime: 'image/jpeg' });
      setEdit((x) => x && ({ ...x, brand: r.brand || x.brand, model: r.model || x.model, serial: r.serial || x.serial, install_year: r.install_year || x.install_year, kind: AI_KIND[r.kind] ?? x.kind }));
      setAiMsg(r.model || r.serial ? 'Filled in from the photo. Check every number against the plate before saving.' : 'Could not read the plate clearly. Try a closer photo, or type the numbers.');
    } catch (x) { setAiMsg((x as Error).message); } finally { setReading(false); }
  };
  const [edit, setEdit] = useState<Partial<Equipment> | null>(null);
  const [err, setErr] = useState('');
  const load = () => list<Equipment>('equipment', { eq: ['customer_id', customerId], order: 'created_at', ascending: true }).then(setItems).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [customerId]);

  const set = (k: keyof Equipment) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setEdit({ ...edit, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault(); e.stopPropagation();
    try { const saved = await save('equipment', edit!); setEdit(null); await load(); if (onSelect && !edit!.id) onSelect(saved.id); } catch (x) { setErr((x as Error).message); }
  }
  async function del(x: Equipment) { if (confirm(`Remove ${x.brand} ${x.kind}?`)) { await remove('equipment', x.id); load(); } }

  return (
    <div className="equip">
      {err && <p className="err" role="alert">{err}</p>}
      {items.map((x) => (
        <div key={x.id} className={`unit ${selectedId === x.id ? 'sel' : ''}`}>
          <div>
            <strong>{x.brand || 'Unknown brand'} {x.kind}</strong>
            <span>Model {x.model || '—'} · Serial {x.serial || '—'}{x.install_year ? ` · ${x.install_year}` : ''}{x.location ? ` · ${x.location}` : ''}</span>
          </div>
          <div className="row">
            {onSelect && <button type="button" className={selectedId === x.id ? 'small' : 'ghost small'} onClick={() => onSelect(selectedId === x.id ? null : x.id)}>{selectedId === x.id ? 'On this job' : 'Use on job'}</button>}
            <button type="button" className="link" onClick={() => setEdit(x)}>Edit</button>
            <button type="button" className="link" onClick={() => del(x)}>Remove</button>
          </div>
        </div>
      ))}
      {!items.length && !edit && <p className="empty">No equipment saved yet.</p>}
      {edit ? (
        <form className="grid sub" onSubmit={submit}>
          {AI_READY && (
            <div className="wide ai-box">
              <label className="btn ghost file">{reading ? 'Reading the nameplate…' : 'Read nameplate photo'}
                <input type="file" accept="image/*" capture="environment" disabled={reading} onChange={readPlate} />
              </label>
              <span className="hint">{aiMsg || 'Take a clear photo of the rating plate. Brand, model and serial fill in below; check them before saving.'}</span>
            </div>
          )}
          <label>Equipment<select value={edit.kind} onChange={set('kind')}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
          <label>Brand<input placeholder="Carrier, Lennox, Weil-McLain…" value={edit.brand} onChange={set('brand')} /></label>
          <label>Model number<input value={edit.model} onChange={set('model')} autoCapitalize="characters" /></label>
          <label>Serial number<input value={edit.serial} onChange={set('serial')} autoCapitalize="characters" /></label>
          <label>Install year<input inputMode="numeric" value={edit.install_year} onChange={set('install_year')} /></label>
          <label>Location<input placeholder="Basement, attic, roof, unit 2" value={edit.location} onChange={set('location')} /></label>
          <label className="wide">Notes<input placeholder="Filter size, refrigerant type, warranty…" value={edit.notes} onChange={set('notes')} /></label>
          <div className="wide actions"><button>Save equipment</button><button type="button" className="ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      ) : (
        <button type="button" className="ghost small" onClick={() => setEdit(blank(customerId))}>+ Add equipment (model / serial)</button>
      )}
    </div>
  );
}
