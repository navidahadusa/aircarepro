import { useEffect, useState } from 'react';
import { customerName, get, list, LEAD_SOURCES, save, type Customer, type Job } from '../lib/db';
import { go } from '../App';

const props = ['', 'house', 'two-flat', 'condo', 'apartment building', 'townhome', 'other'];

export default function CustomerDetail({ id }: { id: string }) {
  const [c, setC] = useState<Customer | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [saved, setSaved] = useState('');
  useEffect(() => {
    get<Customer>('customers', id).then(setC);
    list<Job>('jobs', { eq: ['customer_id', id], order: 'scheduled_start' }).then(setJobs);
  }, [id]);
  if (!c) return <p>Loading…</p>;

  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setC({ ...c, [k]: e.target.value });
  async function submit(e: React.FormEvent) { e.preventDefault(); await save('customers', c!); setSaved('Saved'); setTimeout(() => setSaved(''), 1500); }
  async function newJob() {
    const address = [c!.street, c!.unit, c!.city, c!.zip].filter(Boolean).join(', ');
    const j = await save<Partial<Job>>('jobs', { customer_id: c!.id, title: 'Service call', job_type: 'repair', status: 'unscheduled', address, payment_status: 'unpaid', payment_link: '' });
    go({ page: 'job', id: j.id });
  }

  return (
    <section>
      <div className="bar"><h1>{customerName(c)}</h1><a className="btn ghost" href="#/customers">← Customers</a></div>
      <form className="card grid" onSubmit={submit}>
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
        <label className="wide">Equipment<input placeholder="e.g. Carrier furnace 2014, steam boiler" value={c.equipment} onChange={set('equipment')} /></label>
        <label className="wide">Notes<textarea rows={3} value={c.notes} onChange={set('notes')} /></label>
        <div className="wide actions">
          <button>Save</button>
          {c.phone && <a className="btn ghost" href={`tel:${c.phone}`}>Call</a>}
          {c.phone && <a className="btn ghost" href={`sms:${c.phone}`}>Text</a>}
          <span className="ok" aria-live="polite">{saved}</span>
        </div>
      </form>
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
