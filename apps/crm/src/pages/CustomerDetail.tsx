import { useEffect, useState } from 'react';
import { customerName, get, list, LEAD_SOURCES, save, type Customer, type Estimate, type Job } from '../lib/db';
import { go, useMe } from '../App';
import EquipmentList from '../components/EquipmentList';
import { Help } from '../components/Help';

const props = ['', 'house', 'two-flat', 'condo', 'apartment building', 'townhome', 'other'];

export default function CustomerDetail({ id }: { id: string }) {
  const [c, setC] = useState<Customer | null>(null);
  const me = useMe();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [ests, setEsts] = useState<Estimate[]>([]);
  const [saved, setSaved] = useState('');
  useEffect(() => {
    get<Customer>('customers', id).then(setC);
    list<Job>('jobs', { eq: ['customer_id', id], order: 'scheduled_start' }).then(setJobs);
    list<Estimate>('estimates', { eq: ['customer_id', id], order: 'created_at' }).then(setEsts);
  }, [id]);
  if (!c) return <p>Loading…</p>;

  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setC({ ...c, [k]: e.target.value });
  async function submit(e: React.FormEvent) { e.preventDefault(); await save('customers', c!); setSaved('Saved'); setTimeout(() => setSaved(''), 1500); }
  async function newJob() {
    const address = [c!.street, c!.unit, c!.city, c!.zip].filter(Boolean).join(', ');
    const j = await save<Partial<Job>>('jobs', { customer_id: c!.id, title: 'Service call', job_type: 'repair', status: 'unscheduled', address, payment_status: 'unpaid', payment_link: '' });
    go({ page: 'job', id: j.id });
  }

  async function newEstimate() {
    const e = await save<Partial<Estimate>>('estimates', { customer_id: c!.id, title: '', status: 'draft', message: '', created_by: me?.id ?? null });
    go({ page: 'estimate', id: e.id });
  }

  return (
    <section>
      <div className="bar"><h1>{customerName(c)}</h1><a className="btn ghost" href="#/customers">← Customers</a></div>
      <Help>Everything about this customer: contact info, equipment, estimates and past jobs.</Help>
      <form className="card grid" onSubmit={submit}>
        <h2 className="wide">Contact and address</h2>
        <label>First name<input value={c.first_name} onChange={set('first_name')} /></label>
        <label>Last name<input value={c.last_name} onChange={set('last_name')} /></label>
        <label>Phone<input type="tel" value={c.phone} onChange={set('phone')} /></label>
        <label>Email<input type="email" value={c.email} onChange={set('email')} /></label>
        <label>Street<input value={c.street} onChange={set('street')} /></label>
        <label>Unit<input value={c.unit} onChange={set('unit')} /></label>
        <label>City<input value={c.city} onChange={set('city')} /></label>
        <label>ZIP<input inputMode="numeric" value={c.zip} onChange={set('zip')} /></label>
        <label>Property<select value={c.property_type} onChange={set('property_type')}>{props.map((p) => <option key={p} value={p}>{p || '—'}</option>)}</select></label>
        <label>First found us via<select value={c.source} onChange={set('source')}><option value="">—</option>{Object.entries(LEAD_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                <label className="wide">Notes<textarea rows={3} value={c.notes} onChange={set('notes')} /></label>
        <div className="wide actions">
          <button>Save</button>
          {c.phone && <a className="btn ghost" href={`tel:${c.phone}`}>Call</a>}
          {c.phone && <a className="btn ghost" href={`sms:${c.phone}`}>Text</a>}
          <span className="ok" aria-live="polite">{saved}</span>
        </div>
      </form>
      <div className="card">
        <h2>Equipment</h2>
        <Help>Each unit's brand, model and serial number. Techs can add these on site from the nameplate.</Help>
        <EquipmentList customerId={c.id} />
      </div>
      <div className="bar"><h2>Estimates</h2><button className="ghost" onClick={newEstimate}>+ New estimate</button></div>
      <ul className="list">
        {ests.map((e) => (
          <li key={e.id}><a href={`#/estimate/${e.id}`}><strong>{e.number ? `#${e.number} · ` : ''}{e.title || 'Estimate'}</strong><span>{new Date(e.created_at).toLocaleDateString()}</span><small className={`pill e-${e.status}`}>{e.status}</small></a></li>
        ))}
        {!ests.length && <li className="empty">No estimates yet.</li>}
      </ul>
      <div className="bar"><h2>Jobs</h2><button onClick={newJob}>+ New job</button></div>
      <ul className="list">
        {jobs.map((j) => (
          <li key={j.id}><a href={`#/job/${j.id}`}>
            <strong>{j.title}</strong>
            <span>{j.scheduled_start ? new Date(j.scheduled_start).toLocaleString() : 'Not scheduled'}</span>
            <small className={`pill s-${j.status}`}>{j.status}</small>
          </a></li>
        ))}
        {!jobs.length && <li className="empty">No jobs yet.</li>}
      </ul>
    </section>
  );
}
