import { useMemo, useState } from 'react';
import { imageUrl, money, type JobItem, type PriceItem } from '../lib/db';

type Line = Omit<JobItem, 'id' | 'job_id'> & { id?: string };

/** Line items from the price book (or a custom line). Used by New job and the job page. */
export default function ItemPicker({ prices, lines, setLines, onRemove }: {
  prices: PriceItem[]; lines: Line[]; setLines: (l: Line[]) => void; onRemove?: (l: Line) => void;
}) {
  const [q, setQ] = useState('');
  const found = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? prices.filter((p) => [p.name, p.sku, p.category].join(' ').toLowerCase().includes(s)).slice(0, 8) : [];
  }, [q, prices]);

  const add = (p?: PriceItem) => {
    setLines([...lines, p
      ? { price_item_id: p.id, kind: p.kind, name: p.name, description: p.description, qty: 1, unit_price: p.price ?? 0, taxable: p.taxable, position: lines.length }
      : { price_item_id: null, kind: 'service', name: q || 'Custom item', description: '', qty: 1, unit_price: 0, taxable: false, position: lines.length }]);
    setQ('');
  };
  const upd = (i: number, k: keyof Line, v: string) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: k === 'qty' || k === 'unit_price' ? Number(v) : v } : l)));
  const del = (i: number) => { onRemove?.(lines[i]); setLines(lines.filter((_, j) => j !== i)); };

  return (
    <div className="items">
      {lines.map((l, i) => (
        <div key={l.id ?? i} className="line">
          {l.name.length > 40
            ? <textarea aria-label="Item" rows={2} value={l.name} onChange={(e) => upd(i, 'name', e.target.value)} />
            : <input aria-label="Item" value={l.name} onChange={(e) => upd(i, 'name', e.target.value)} />}
          <input aria-label="Quantity" type="number" min="0" step="0.25" value={l.qty} onChange={(e) => upd(i, 'qty', e.target.value)} />
          <input aria-label="Unit price" type="number" min="0" step="0.01" value={l.unit_price} onChange={(e) => upd(i, 'unit_price', e.target.value)} />
          <span className="amt">{money(Number(l.qty) * Number(l.unit_price))}</span>
          <button type="button" className="link" aria-label={`Remove ${l.name}`} onClick={() => del(i)}>✕</button>
        </div>
      ))}
      <div className="adder">
        <input type="search" placeholder="Add from price book: type a service or part" aria-label="Search price book" value={q} onChange={(e) => setQ(e.target.value)} />
        {!!found.length && (
          <ul className="list compact matches">{found.map((p) => (
            <li key={p.id}><button type="button" className="match withimg" onClick={() => add(p)}>
              {p.image_path ? <img src={imageUrl(p.image_path)} alt="" loading="lazy" /> : <span className="noimg" />}
              <strong>{p.name}</strong><span>{p.kind} · {p.price == null ? 'no price set' : `${money(p.price)} / ${p.unit}`}</span>
            </button></li>
          ))}</ul>
        )}
        {q && <button type="button" className="ghost small" onClick={() => add()}>+ Add "{q}" as a custom line</button>}
      </div>
    </div>
  );
}
