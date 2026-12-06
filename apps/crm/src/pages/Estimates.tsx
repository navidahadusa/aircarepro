import { useEffect, useState } from 'react';
import { customerName, jobTotal, list, money, type Customer, type Estimate, type EstimateItem } from '../lib/db';

const LABEL: Record<Estimate['status'], string> = { draft: 'Draft', sent: 'Sent', approved: 'Approved', declined: 'Declined' };

export default function Estimates() {
  const [rows, setRows] = useState<Estimate[]>([]);
  const [cust, setCust] = useState<Record<string, Customer>>({});
  const [totals, setTotals] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<'' | Estimate['status']>('');
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([list<Estimate>('estimates', { order: 'created_at' }), list<Customer>('customers'), list<EstimateItem>('estimate_items')])
      .then(([e, c, items]) => {
        setRows(e);
        setCust(Object.fromEntries(c.map((x) => [x.id, x])));
        const t: Record<string, number> = {};
        for (const est of e) t[est.id] = jobTotal(items.filter((i) => i.estimate_id === est.id));
        setTotals(t);
      })
      .catch((x) => setErr(x.message));
  }, []);

  const shown = filter ? rows.filter((r) => r.status === filter) : rows;
  return (
    <section>
      <div className="bar"><h1>Estimates</h1></div>
      <p className="hint">Start an estimate from a customer's page or a job.</p>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row filters">
        {(['', 'draft', 'sent', 'approved', 'declined'] as const).map((s) => (
          <button key={s} className={filter === s ? 'small' : 'ghost small'} onClick={() => setFilter(s)}>{s ? LABEL[s] : 'All'}</button>
        ))}
      </div>
      <ul className="list">
        {shown.map((e) => (
          <li key={e.id}><a href={`#/estimate/${e.id}`}>
            <strong>{e.number ? `#${e.number} · ` : ''}{e.title || 'Estimate'}</strong>
            <span>{customerName(cust[e.customer_id])} · {new Date(e.created_at).toLocaleDateString()} · {money(totals[e.id] ?? 0)}</span>
            <small className={`pill e-${e.status}`}>{LABEL[e.status]}</small>
          </a></li>
        ))}
        {!shown.length && <li className="empty">No estimates.</li>}
      </ul>
    </section>
  );
}
