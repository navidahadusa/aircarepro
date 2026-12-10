import { Help } from '../components/Help';
import { useEffect, useMemo, useState } from 'react';
import { customerName, jobTotal, LEAD_SOURCES, list, money, save, type Customer, type Job, type JobItem, type PriceItem, type Staff } from '../lib/db';
import { go, isManager, useMe } from '../App';
import ItemPicker from '../components/ItemPicker';

type Line = Omit<JobItem, 'id' | 'job_id'>;
const emptyCustomer = { first_name: '', last_name: '', phone: '', email: '', street: '', unit: '', city: 'Chicago', state: 'IL', zip: '' };
const toIso = (date: string, time: string) => (date && time ? new Date(`${date}T${time}`).toISOString() : null);

export default function NewJob() {
  const me = useMe();
  const mgr = isManager(me);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<Customer | null>(null);
  const [c, setC] = useState({ ...emptyCustomer });
  const [job, setJob] = useState({ title: '', job_type: 'repair' as Job['job_type'], description: '', source: '', tech_id: '' });
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    list<Customer>('customers').then(setCustomers);
    list<Staff>('staff').then((s) => setStaff(s.filter((x) => x.active)));
    list<PriceItem>('price_items', { order: 'name', ascending: true }).then((p) => setPrices(p.filter((x) => x.active)));
  }, []);

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    return customers.filter((x) => [customerName(x), x.phone, x.email, x.street].join(' ').toLowerCase().includes(s)).slice(0, 6);
  }, [q, customers]);

  const setCF = (k: keyof typeof emptyCustomer) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value });
  const setJF = (k: keyof typeof job) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setJob({ ...job, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!picked && !c.first_name && !c.last_name) { setErr('Add the customer name.'); return; }
    if (!picked && !c.phone) { setErr('Add the customer phone number.'); return; }
    setBusy(true); setErr('');
    try {
      const cust = picked ?? (await save<Partial<Customer>>('customers', { ...c, source: job.source })) as Customer;
      const address = [cust.street, cust.unit, cust.city, cust.state, cust.zip].filter(Boolean).join(', ');
      const s = toIso(date, start);
      const j = await save<Partial<Job>>('jobs', {
        customer_id: cust.id, title: job.title || 'Service call', job_type: job.job_type, description: job.description, source: job.source,
        tech_id: mgr ? job.tech_id || null : me?.id ?? null, scheduled_start: s, scheduled_end: toIso(date, end), status: s ? 'scheduled' : 'unscheduled', address,
        payment_status: 'unpaid', payment_link: '',
      });
      for (const [i, l] of lines.entries()) await save<Partial<JobItem>>('job_items', { ...l, job_id: j.id, position: i });
      go({ page: 'job', id: j.id });
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  }

  return (
    <section>
      <div className="bar"><h1>New job</h1><a className="btn ghost" href="#/schedule">Cancel</a></div>
      <Help>Fill in the customer, the time and the technician, add the work from the price book, and save. You can send the customer a confirmation from the job page.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <form onSubmit={submit} className="newjob">
        <div className="card">
          <h2>Customer</h2>
          {picked ? (
            <div className="picked">
              <div><strong>{customerName(picked)}</strong><span>{[picked.street, picked.city].filter(Boolean).join(', ')} · {picked.phone}</span></div>
              <button type="button" className="ghost small" onClick={() => setPicked(null)}>Change</button>
            </div>
          ) : (
            <>
              <input type="search" placeholder="Search existing customer by name, phone or address" aria-label="Search existing customer" value={q} onChange={(e) => setQ(e.target.value)} />
              {!!matches.length && (
                <ul className="list compact matches">{matches.map((m) => (
                  <li key={m.id}><button type="button" className="match" onClick={() => { setPicked(m); setQ(''); }}>
                    <strong>{customerName(m)}</strong><span>{[m.street, m.city].filter(Boolean).join(', ')} · {m.phone}</span>
                  </button></li>
                ))}</ul>
              )}
              <p className="hint">Or add a new customer:</p>
              <div className="grid">
                <label>First name<input value={c.first_name} onChange={setCF('first_name')} autoComplete="off" /></label>
                <label>Last name<input value={c.last_name} onChange={setCF('last_name')} autoComplete="off" /></label>
                <label>Mobile phone<input type="tel" value={c.phone} onChange={setCF('phone')} /></label>
                <label>Email<input type="email" value={c.email} onChange={setCF('email')} /></label>
                <label className="wide">Street address<input value={c.street} onChange={setCF('street')} /></label>
                <label>Unit / apt<input value={c.unit} onChange={setCF('unit')} /></label>
                <label>City<input value={c.city} onChange={setCF('city')} /></label>
                <label>State<input value={c.state} onChange={setCF('state')} /></label>
                <label>ZIP<input inputMode="numeric" value={c.zip} onChange={setCF('zip')} /></label>
              </div>
            </>
          )}
        </div>

        <div className="card">
          <h2>Schedule</h2>
          <div className="grid">
            <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label>Arrival from<input type="time" value={start} onChange={(e) => setStart(e.target.value)} /></label>
            <label>To<input type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
            {mgr ? <label>Assign to<select value={job.tech_id} onChange={setJF('tech_id')}><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></label> : <p className="hint">This job is assigned to you.</p>}
          </div>
        </div>

        <div className="card">
          <h2>Job</h2>
          <div className="grid">
            <label className="wide">Job title<input placeholder="No heat: furnace repair" value={job.title} onChange={setJF('title')} /></label>
            <label>Type<select value={job.job_type} onChange={setJF('job_type')}>{['repair', 'maintenance', 'install', 'estimate', 'warranty', 'other'].map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Lead source<select value={job.source} onChange={setJF('source')}><option value="">—</option>{Object.entries(LEAD_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="wide">What the customer reported<textarea rows={2} value={job.description} onChange={setJF('description')} /></label>
          </div>
        </div>

        <div className="card">
          <h2>Services and parts</h2>
          <ItemPicker prices={prices} lines={lines} setLines={setLines} />
          <p className="total">Total <b>{money(jobTotal(lines))}</b></p>
        </div>

        <div className="actions sticky"><button disabled={busy}>{busy ? 'Saving…' : 'Save job'}</button></div>
      </form>
    </section>
  );
}
