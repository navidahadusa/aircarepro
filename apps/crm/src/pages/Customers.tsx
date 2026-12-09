import { Help } from '../components/Help';
import { useEffect, useState } from 'react';
import { customerName, list, save, type Customer } from '../lib/db';
import { go } from '../App';

export default function Customers() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { list<Customer>('customers', { order: 'created_at' }).then(setRows).catch((e) => setErr(e.message)); }, []);

  async function add() {
    const c = await save<Partial<Customer>>('customers', { first_name: '', last_name: '', city: 'Chicago' });
    go({ page: 'customer', id: c.id });
  }

  const s = q.trim().toLowerCase();
  const allTags = [...new Set(rows.flatMap((c) => c.tags ?? []))].sort();
  const shown = rows.filter((c) => (!s || [customerName(c), c.phone, c.email, c.street, c.city, ...(c.tags ?? [])].join(' ').toLowerCase().includes(s)) && (!tag || (c.tags ?? []).includes(tag)));

  return (
    <section>
      <div className="bar"><h1>Customers</h1><button onClick={add}>+ New customer</button></div>
      <Help>Search any customer by name, phone or address. Open one to see their equipment, estimates and job history.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <input className="search" type="search" placeholder="Search name, phone, address…" aria-label="Search customers" value={q} onChange={(e) => setQ(e.target.value)} />
      {!!allTags.length && (
        <div className="row filters">
          <button className={!tag ? 'small' : 'ghost small'} onClick={() => setTag('')}>All</button>
          {allTags.map((t) => <button key={t} className={tag === t ? 'small' : 'ghost small'} onClick={() => setTag(t)}>{t}</button>)}
        </div>
      )}
      <ul className="list">
        {shown.map((c) => (
          <li key={c.id}><a href={`#/customer/${c.id}`}>
            <strong>{customerName(c)}</strong>
            <span>{[c.street, c.unit, c.city].filter(Boolean).join(', ')}{(c.tags ?? []).length ? ' · ' + (c.tags ?? []).join(', ') : ''}</span>
            <small>{c.phone}</small>
          </a></li>
        ))}
        {!shown.length && <li className="empty">No customers yet.</li>}
      </ul>
    </section>
  );
}
