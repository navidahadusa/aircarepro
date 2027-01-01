import { Help } from '../components/Help';
import { QuickActions } from '../components/QuickActions';
import { useEffect, useState } from 'react';
import { customerName, list, save, type Customer, type Staff } from '../lib/db';
import { go, isManager, useMe } from '../App';

export default function Customers() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const me = useMe();
  const mgr = isManager(me);
  const [who, setWho] = useState('');
  const [staff, setStaff] = useState<Staff[]>([]);
  const [err, setErr] = useState('');
  useEffect(() => { list<Customer>('customers', { order: 'created_at' }).then(setRows).catch((e) => setErr(e.message)); list<Staff>('staff').then(setStaff).catch(() => {}); }, []);

  async function add() {
    const c = await save<Partial<Customer>>('customers', { first_name: '', last_name: '', city: 'Chicago' });
    go({ page: 'customer', id: c.id });
  }

  const s = q.trim().toLowerCase();
  const allTags = [...new Set(rows.flatMap((c) => c.tags ?? []))].sort();
  const shown = rows.filter((c) => (!s || [customerName(c), c.phone, c.email, c.street, c.city, ...(c.tags ?? [])].join(' ').toLowerCase().includes(s)) && (!tag || (c.tags ?? []).includes(tag)) && (!who || (c.created_by ?? '') === who));
  const staffName = (id?: string | null) => staff.find((s) => s.id === id)?.full_name ?? '';
  const adders = [...new Set(rows.map((c) => c.created_by).filter(Boolean))] as string[];

  return (
    <section>
      <div className="bar"><h1>Customers</h1><button onClick={add}>+ New customer</button></div>
      <Help>{mgr ? 'Search any customer by name, phone or address. Filter by who added them. Technicians only see the customers they added and the customers on jobs you assign them.' : 'Customers you added, and customers on jobs assigned to you. Tap + New customer or + New job to add your own.'}</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <input className="search" type="search" placeholder="Search name, phone, address…" aria-label="Search customers" value={q} onChange={(e) => setQ(e.target.value)} />
      {mgr && adders.length > 1 && (
        <div className="row filters">
          <span className="hint">Added by:</span>
          <button className={!who ? 'small' : 'ghost small'} onClick={() => setWho('')}>Everyone</button>
          {adders.map((id) => <button key={id} className={who === id ? 'small' : 'ghost small'} onClick={() => setWho(id)}>{id === me?.id ? 'Me' : staffName(id) || 'Staff'}</button>)}
        </div>
      )}
      {!!allTags.length && (
        <div className="row filters">
          <button className={!tag ? 'small' : 'ghost small'} onClick={() => setTag('')}>All</button>
          {allTags.map((t) => <button key={t} className={tag === t ? 'small' : 'ghost small'} onClick={() => setTag(t)}>{t}</button>)}
        </div>
      )}
      <ul className="list">
        {shown.map((c) => (
          <li key={c.id} className="cardrow"><a href={`#/customer/${c.id}`}>
            <strong>{customerName(c)}</strong>
            <span>{[c.street, c.unit, c.city].filter(Boolean).join(', ')}{(c.tags ?? []).length ? ' · ' + (c.tags ?? []).join(', ') : ''}{mgr && c.created_by && c.created_by !== me?.id ? ` · added by ${staffName(c.created_by)}` : ''}</span>
            <small>{c.phone}</small>
          </a><QuickActions phone={c.phone} address={[c.street, c.unit, c.city].filter(Boolean).join(', ')} /></li>
        ))}
        {!shown.length && <li className="empty">No customers yet.</li>}
      </ul>
    </section>
  );
}
