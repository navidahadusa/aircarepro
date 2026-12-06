import { Help } from '../components/Help';
import { useEffect, useState } from 'react';
import { customerName, list, save, type Customer } from '../lib/db';
import { go } from '../App';

export default function Customers() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { list<Customer>('customers', { order: 'created_at' }).then(setRows).catch((e) => setErr(e.message)); }, []);

  async function add() {
    const c = await save<Partial<Customer>>('customers', { first_name: '', last_name: '', city: 'Chicago' });
    go({ page: 'customer', id: c.id });
  }

  const s = q.trim().toLowerCase();
  const shown = s ? rows.filter((c) => [customerName(c), c.phone, c.email, c.street, c.city].join(' ').toLowerCase().includes(s)) : rows;

  return (
    <section>
      <div className="bar"><h1>Customers</h1><button onClick={add}>+ New customer</button></div>
      <Help>Search any customer by name, phone or address. Open one to see their equipment, estimates and job history.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <input className="search" type="search" placeholder="Search name, phone, address…" aria-label="Search customers" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="list">
        {shown.map((c) => (
          <li key={c.id}><a href={`#/customer/${c.id}`}>
            <strong>{customerName(c)}</strong>
            <span>{[c.street, c.unit, c.city].filter(Boolean).join(', ')}</span>
            <small>{c.phone}</small>
          </a></li>
        ))}
        {!shown.length && <li className="empty">No customers yet.</li>}
      </ul>
    </section>
  );
}
