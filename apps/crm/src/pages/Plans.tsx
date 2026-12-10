import { useEffect, useState } from 'react';
import { customerName, list, money, type Customer, type ServicePlan } from '../lib/db';
import { Help } from '../components/Help';

/** All Comfort Club / maintenance plan members, by next visit due. */
export default function Plans() {
  const [plans, setPlans] = useState<ServicePlan[]>([]);
  const [cust, setCust] = useState<Record<string, Customer>>({});
  const [show, setShow] = useState<'active' | 'all'>('active');
  const [err, setErr] = useState('');
  useEffect(() => {
    Promise.all([list<ServicePlan>('service_plans', { order: 'next_due', ascending: true }), list<Customer>('customers')])
      .then(([p, c]) => { setPlans(p); setCust(Object.fromEntries(c.map((x) => [x.id, x]))); })
      .catch((x) => setErr(x.message));
  }, []);
  const today = new Date().toISOString().slice(0, 10);
  const shown = show === 'active' ? plans.filter((p) => p.status === 'active') : plans;
  const active = plans.filter((p) => p.status === 'active');
  const yearly = active.reduce((t, p) => t + (p.price == null ? 0 : p.billing === 'monthly' ? Number(p.price) * 12 : p.billing === 'per-visit' ? Number(p.price) * p.visits_per_year : Number(p.price)), 0);

  return (
    <section>
      <div className="bar"><h1>Comfort Club</h1><div className="row">
        <button className={show === 'active' ? 'small' : 'ghost small'} onClick={() => setShow('active')}>Active</button>
        <button className={show === 'all' ? 'small' : 'ghost small'} onClick={() => setShow('all')}>All</button>
      </div></div>
      <Help>Maintenance plan members. Add a plan from the customer's page. When a visit comes due, it shows on the Follow-ups page with the reminder text ready; finishing a plan visit moves the next due date forward automatically.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="stats">
        <div className="stat"><span>Active members</span><b>{active.length}</b></div>
        <div className="stat warn"><span>Overdue visits</span><b>{active.filter((p) => p.next_due && p.next_due < today).length}</b></div>
        <div className="stat good"><span>Plan revenue / year</span><b>{money(yearly)}</b><small>from plans with a price set</small></div>
      </div>
      <ul className="list">
        {shown.map((p) => (
          <li key={p.id}><a href={`#/customer/${p.customer_id}`}>
            <strong>{customerName(cust[p.customer_id])} · {p.name}</strong>
            <span>{p.covers} · next visit {p.next_due ? new Date(p.next_due + 'T12:00:00').toLocaleDateString() : '—'}</span>
            <small className={`pill ${p.status === 'active' && p.next_due && p.next_due < today ? 'i-overdue' : 'pl-' + p.status}`}>{p.status === 'active' && p.next_due && p.next_due < today ? 'overdue' : p.status}</small>
          </a></li>
        ))}
        {!shown.length && <li className="empty">No members yet.</li>}
      </ul>
    </section>
  );
}
