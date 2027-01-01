import { Help } from '../components/Help';
import { QuickActions } from '../components/QuickActions';
import { useEffect, useState } from 'react';
import { LEAD_SOURCES, LEAD_STATUSES, list, save, type Customer, type Job, type Lead, type LeadStatus } from '../lib/db';
import { go } from '../App';

const blank: Partial<Lead> = { name: '', phone: '', email: '', city: '', service: '', urgency: 'normal', source: 'phone', status: 'new', notes: '' };
const label: Record<LeadStatus, string> = { new: 'New', contacted: 'Contacted', 'estimate-sent': 'Estimate sent', booked: 'Booked', won: 'Won', lost: 'Lost' };

export default function Leads() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [form, setForm] = useState<Partial<Lead> | null>(null);
  const [err, setErr] = useState('');
  const load = () => list<Lead>('leads', { order: 'created_at' }).then(setLeads).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await save('leads', form!); setForm(null); load(); } catch (x) { setErr((x as Error).message); }
  }
  async function move(l: Lead, status: LeadStatus) { await save('leads', { id: l.id, status }); load(); }

  async function convert(l: Lead) {
    const [first, ...rest] = l.name.trim().split(' ');
    const c = await save<Partial<Customer>>('customers', { first_name: first ?? '', last_name: rest.join(' '), phone: l.phone, email: l.email, city: l.city || 'Chicago', source: l.source });
    const j = await save<Partial<Job>>('jobs', { customer_id: c.id, lead_id: l.id, title: l.service || 'Service call', job_type: 'repair', status: 'unscheduled', description: l.notes, source: l.source, payment_status: 'unpaid', payment_link: '', address: l.city });
    await save('leads', { id: l.id, customer_id: c.id, status: 'booked' });
    go({ page: 'job', id: j.id });
  }

  const set = (k: keyof Lead) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <section>
      <div className="bar"><h1>Pipeline</h1><button onClick={() => setForm({ ...blank })}>+ New lead</button></div>
      <Help>Every call, text or web request that hasn’t become a job yet. Record where they found us (this feeds cost per lead), move them along, and tap “Book job” when they say yes.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      {form && (
        <form className="card grid" onSubmit={submit}>
          <label>Name<input required value={form.name} onChange={set('name')} /></label>
          <label>Phone<input type="tel" value={form.phone} onChange={set('phone')} /></label>
          <label>Email<input type="email" value={form.email} onChange={set('email')} /></label>
          <label>Town / neighborhood<input value={form.city} onChange={set('city')} /></label>
          <label>Service<input placeholder="No heat, boiler repair, AC tune-up…" value={form.service} onChange={set('service')} /></label>
          <label>Urgency<select value={form.urgency} onChange={set('urgency')}><option value="emergency">Emergency</option><option value="soon">Soon</option><option value="normal">Normal</option><option value="planned">Planned</option></select></label>
          <label>Where did they find us?<select value={form.source} onChange={set('source')}>{Object.entries(LEAD_SOURCES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="wide">Notes<textarea rows={2} value={form.notes} onChange={set('notes')} /></label>
          <div className="wide actions"><button>Save lead</button><button type="button" className="ghost" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}
      <div className="board">
        {LEAD_STATUSES.map((s) => {
          const col = leads.filter((l) => l.status === s);
          return (
            <div key={s} className={`col col-${s}`}>
              <h2>{label[s]} <span>{col.length}</span></h2>
              {col.map((l) => (
                <article key={l.id} className={`lead ${l.urgency === 'emergency' ? 'urgent' : ''}`}>
                  <strong>{l.name}{l.online && <span className="pill online">Online</span>}</strong>
                  {l.address && <span>{l.address}</span>}
                  {(l.preferred_date || l.preferred_time) && <span>Wants: {l.preferred_date ? new Date(l.preferred_date + 'T12:00:00').toLocaleDateString() : ''} {l.preferred_time}</span>}
                  <span>{l.service || 'No service noted'}{l.city ? ` · ${l.city}` : ''}</span>
                  <small>{LEAD_SOURCES[l.source]} · {new Date(l.created_at).toLocaleDateString()}</small>
                  {l.phone && <a href={`tel:${l.phone}`}>{l.phone}</a>}
                  <QuickActions compact phone={l.phone} address={[l.address, l.city].filter(Boolean).join(', ')} />
                  <div className="row">
                    <select aria-label="Move to" value={l.status} onChange={(e) => move(l, e.target.value as LeadStatus)}>
                      {LEAD_STATUSES.map((x) => <option key={x} value={x}>{label[x]}</option>)}
                    </select>
                    {!l.customer_id && l.status !== 'lost' && <button className="small" onClick={() => convert(l)}>Book job</button>}
                  </div>
                </article>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
