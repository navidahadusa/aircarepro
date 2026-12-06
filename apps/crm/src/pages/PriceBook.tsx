import { Help } from '../components/Help';
import { useEffect, useState } from 'react';
import { imageUrl, list, money, save, uploadPriceImage, type PriceItem } from '../lib/db';
import { isManager, useMe } from '../App';

const blank: Partial<PriceItem> = { kind: 'service', category: '', name: '', sku: '', description: '', unit: 'each', price: null, cost: null, taxable: false, active: true };
const KINDS = ['service', 'part', 'material', 'equipment'] as const;

export default function PriceBook() {
  const me = useMe();
  const canEdit = isManager(me);
  const [items, setItems] = useState<PriceItem[]>([]);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [edit, setEdit] = useState<Partial<PriceItem> | null>(null);
  const [err, setErr] = useState('');
  const load = () => list<PriceItem>('price_items', { order: 'name', ascending: true }).then(setItems).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const row = { ...edit!, price: edit!.price === null || (edit!.price as unknown) === '' ? null : Number(edit!.price), cost: edit!.cost === null || (edit!.cost as unknown) === '' ? null : Number(edit!.cost) };
    try { await save('price_items', row); setEdit(null); load(); } catch (x) { setErr((x as Error).message); }
  }
  const set = (k: keyof PriceItem) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setEdit({ ...edit, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  const s = q.trim().toLowerCase();
  const shown = items.filter((i) => (!kind || i.kind === kind) && (!s || [i.name, i.sku, i.category].join(' ').toLowerCase().includes(s)));
  const missing = items.filter((i) => i.active && i.price == null).length;

  return (
    <section>
      <div className="bar"><h1>Price book</h1>{canEdit && <button onClick={() => setEdit({ ...blank })}>+ New item</button>}</div>
      <Help>Your services, parts and materials with prices. Jobs and estimates pull items from here. Tap an item to edit it; “set price” means no price yet.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      {canEdit && missing > 0 && <p className="notice">{missing} items have no price yet. Tap an item to set its price.</p>}
      {edit && (
        <form className="card grid" onSubmit={submit}>
          <label className="wide">Name<input required value={edit.name} onChange={set('name')} /></label>
          <label>Type<select value={edit.kind} onChange={set('kind')}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
          <label>Category<input placeholder="Heating, Cooling, Filters…" value={edit.category} onChange={set('category')} /></label>
          <label>Price (customer)<input type="number" step="0.01" min="0" value={edit.price ?? ''} onChange={set('price')} /></label>
          <label>Our cost<input type="number" step="0.01" min="0" value={edit.cost ?? ''} onChange={set('cost')} /></label>
          <label>Unit<select value={edit.unit} onChange={set('unit')}>{['each', 'hour', 'lb', 'ft'].map((u) => <option key={u}>{u}</option>)}</select></label>
          <label>SKU / part #<input value={edit.sku} onChange={set('sku')} /></label>
          <label className="wide">Description (shows on the invoice)<textarea rows={2} value={edit.description} onChange={set('description')} /></label>
          <div className="wide photo-edit">
            {edit.image_path ? <img src={imageUrl(edit.image_path)} alt="" /> : <span className="noimg big">No photo</span>}
            <label className="btn ghost file">{edit.image_path ? 'Change photo' : '+ Add photo'}<input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setEdit({ ...edit, image_path: await uploadPriceImage(f) }); } catch (x) { setErr((x as Error).message); } }} /></label>
            {edit.image_path && <button type="button" className="link" onClick={() => setEdit({ ...edit, image_path: '' })}>Remove photo</button>}
            <span className="hint">Use your own photo of the part or unit, or the manufacturer's product image from your dealer resources.</span>
          </div>
          <label className="check"><input type="checkbox" checked={!!edit.taxable} onChange={set('taxable')} /> Taxable</label>
          <label className="check"><input type="checkbox" checked={edit.active !== false} onChange={set('active')} /> Active</label>
          <div className="wide actions"><button>Save item</button><button type="button" className="ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}
      <div className="row filters">
        <input type="search" placeholder="Search name or part #" aria-label="Search price book" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value)}><option value="">All types</option>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
      </div>
      <table className="table">
        <thead><tr><th>Item</th><th>Type</th><th>Category</th><th className="num">Price</th>{canEdit && <th className="num">Cost</th>}</tr></thead>
        <tbody>
          {shown.map((i) => (
            <tr key={i.id} className={i.active ? '' : 'inactive'} onClick={canEdit ? () => setEdit(i) : undefined} tabIndex={canEdit ? 0 : undefined}
              onKeyDown={canEdit ? (e) => { if (e.key === 'Enter') setEdit(i); } : undefined}>
              <td className="itemcell">{i.image_path ? <img src={imageUrl(i.image_path)} alt="" loading="lazy" /> : <span className="noimg" />}<div><strong>{i.name}</strong>{i.sku && <small> · {i.sku}</small>}{i.description && <small className="desc">{i.description}</small>}</div></td>
              <td>{i.kind}</td><td>{i.category}</td>
              <td className="num">{i.price == null ? <span className="missing">set price</span> : `${money(i.price)}/${i.unit}`}</td>
              {canEdit && <td className="num">{money(i.cost)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
