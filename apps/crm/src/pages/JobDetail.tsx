import { useEffect, useState } from 'react';
import {
  customerName, get, JOB_STATUSES, jobTotal, list, money, photoUrl, remove, save, uploadPhoto,
  type Customer, type Job, type JobItem, type JobPhoto, type PriceItem, type Staff,
} from '../lib/db';
import type { GpsState } from '../lib/gps';
import { isManager, useMe } from '../App';
import ItemPicker from '../components/ItemPicker';

type Line = Omit<JobItem, 'id' | 'job_id'> & { id?: string };
const toLocal = (iso: string | null) => { if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

export default function JobDetail({ id, gps }: { id: string; gps: GpsState }) {
  const me = useMe();
  const mgr = isManager(me);
  const [job, setJob] = useState<Job | null>(null);
  const [cust, setCust] = useState<Customer | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [photos, setPhotos] = useState<JobPhoto[]>([]);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  const loadPhotos = async () => {
    const p = await list<JobPhoto>('job_photos', { eq: ['job_id', id], order: 'created_at', ascending: true });
    setPhotos(await Promise.all(p.map(async (x) => ({ ...x, url: await photoUrl(x) }))));
  };
  useEffect(() => {
    get<Job>('jobs', id).then((j) => { setJob(j); if (j) get<Customer>('customers', j.customer_id).then(setCust); });
    list<Staff>('staff').then((s) => setStaff(s.filter((x) => x.active)));
    list<PriceItem>('price_items', { order: 'name', ascending: true }).then((p) => setPrices(p.filter((x) => x.active)));
    list<JobItem>('job_items', { eq: ['job_id', id], order: 'position', ascending: true }).then(setLines);
    loadPhotos();
    gps.setJobId(id);
    return () => gps.setJobId(null);
  }, [id]);
  if (!job) return <p>Loading…</p>;

  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(''), 1800); };
  const set = (k: keyof Job) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setJob({ ...job, [k]: e.target.value || (k === 'tech_id' ? null : '') });

  async function persist(j: Job) {
    if (j.scheduled_start && j.status === 'unscheduled') j.status = 'scheduled';
    const out = await save('jobs', j);
    for (const rid of removed) await remove('job_items', rid);
    setRemoved([]);
    const saved: Line[] = [];
    for (const [i, l] of lines.entries()) saved.push(await save<Partial<JobItem>>('job_items', { ...l, job_id: id, position: i }) as Line);
    setLines(saved);
    setJob(out);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await persist({ ...job! }); flash('Saved'); } catch (x) { setErr((x as Error).message); }
  }
  async function step(status: Job['status']) {
    const now = new Date().toISOString();
    const j = { ...job!, status, ...(status === 'in-progress' && !job!.started_at ? { started_at: now } : {}), ...(status === 'completed' ? { completed_at: now } : {}) };
    try { await persist(j); flash(status === 'on-the-way' ? 'On the way' : status === 'in-progress' ? 'Job started' : 'Job finished'); } catch (x) { setErr((x as Error).message); }
  }
  async function markPaid() {
    try { await persist({ ...job!, payment_status: 'paid', paid_at: new Date().toISOString() }); flash('Marked paid'); } catch (x) { setErr((x as Error).message); }
  }
  async function onFiles(e: React.ChangeEvent<HTMLInputElement>, kind: JobPhoto['kind']) {
    const files = Array.from(e.target.files ?? []);
    try { for (const f of files) await uploadPhoto(id, f, kind); await loadPhotos(); } catch (x) { setErr((x as Error).message); }
    e.target.value = '';
  }
  async function toggleMarketing(p: JobPhoto) { await save('job_photos', { id: p.id, ok_for_marketing: !p.ok_for_marketing }); loadPhotos(); }
  async function delPhoto(p: JobPhoto) { if (confirm('Delete this photo?')) { await remove('job_photos', p.id); loadPhotos(); } }

  const addr = job.address || (cust ? [cust.street, cust.unit, cust.city, cust.zip].filter(Boolean).join(', ') : '');
  const total = jobTotal(lines);
  const myJob = me?.role === 'tech' && job.tech_id === me.id;

  return (
    <section>
      <div className="bar">
        <h1>{job.number ? `#${job.number} · ` : ''}{job.title || 'Job'}</h1>
        {cust && (mgr ? <a className="btn ghost" href={`#/customer/${cust.id}`}>{customerName(cust)}</a> : <strong>{customerName(cust)}</strong>)}
      </div>
      {err && <p className="err" role="alert">{err}</p>}

      <div className="row quick">
        {cust?.phone && <a className="btn" href={`tel:${cust.phone}`} data-track="crm_call_customer">Call</a>}
        {cust?.phone && <a className="btn ghost" href={`sms:${cust.phone}`}>Text</a>}
        {addr && <a className="btn ghost" href={`https://maps.google.com/?q=${encodeURIComponent(addr)}`} target="_blank" rel="noopener">Directions</a>}
        <span className="ok" aria-live="polite">{saved}</span>
      </div>

      {(myJob || mgr) && job.status !== 'completed' && job.status !== 'canceled' && (
        <div className="card flow">
          <button type="button" className={job.status === 'on-the-way' ? '' : 'ghost'} onClick={() => step('on-the-way')}>On my way</button>
          <button type="button" className={job.status === 'in-progress' ? '' : 'ghost'} onClick={() => step('in-progress')}>Start job</button>
          <button type="button" className="ghost" onClick={() => step('completed')}>Finish job</button>
          {me?.role === 'tech' && (
            <label className="check gpsbox"><input type="checkbox" checked={gps.enabled} onChange={(e) => gps.setEnabled(e.target.checked)} /> Share my location with the office · <small>{gps.status}</small></label>
          )}
        </div>
      )}

      <form className="card grid" onSubmit={submit}>
        <label className="wide">Title<input value={job.title} onChange={set('title')} disabled={!mgr} /></label>
        <label>Type<select value={job.job_type} onChange={set('job_type')} disabled={!mgr}>{['repair', 'maintenance', 'install', 'estimate', 'warranty', 'other'].map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Status<select value={job.status} onChange={set('status')}>{JOB_STATUSES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Start<input type="datetime-local" value={toLocal(job.scheduled_start)} disabled={!mgr} onChange={(e) => setJob({ ...job, scheduled_start: fromLocal(e.target.value) })} /></label>
        <label>End<input type="datetime-local" value={toLocal(job.scheduled_end)} disabled={!mgr} onChange={(e) => setJob({ ...job, scheduled_end: fromLocal(e.target.value) })} /></label>
        <label>Technician<select value={job.tech_id ?? ''} onChange={set('tech_id')} disabled={!mgr}><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></label>
        <label>Address<input value={addr} onChange={set('address')} disabled={!mgr} /></label>
        <label className="wide">What the customer reported<textarea rows={2} value={job.description} onChange={set('description')} disabled={!mgr} /></label>
        <label className="wide">Technician notes (findings, parts, work done)<textarea rows={4} value={job.work_notes} onChange={set('work_notes')} /></label>

        <div className="wide">
          <h2>Services and parts</h2>
          <ItemPicker prices={prices} lines={lines} setLines={setLines} onRemove={(l) => l.id && setRemoved([...removed, l.id])} />
          <p className="total">Total <b>{money(total)}</b></p>
        </div>
        <div className="wide actions"><button>Save job</button></div>
      </form>

      <div className="card pay">
        <h2>Payment <span className={`pill p-${job.payment_status}`}>{job.payment_status}</span></h2>
        {mgr && (
          <label>QuickBooks payment link (from the QuickBooks invoice)
            <input type="url" placeholder="https://…" value={job.payment_link} onChange={set('payment_link')} onBlur={() => persist({ ...job, payment_status: job.payment_link && job.payment_status === 'unpaid' ? 'invoiced' : job.payment_status })} />
          </label>
        )}
        <div className="row">
          {job.payment_link
            ? <a className="btn" href={job.payment_link} target="_blank" rel="noopener">Open payment page ({money(total)})</a>
            : <span className="hint">No payment link yet. The office creates the QuickBooks invoice and pastes its link here.</span>}
          {job.payment_link && cust?.phone && (
            <a className="btn ghost" href={`sms:${cust.phone}?&body=${encodeURIComponent(`Chicago Aircare Pro: here is your invoice and secure payment link: ${job.payment_link}`)}`}>Text link to customer</a>
          )}
          {mgr && job.payment_status !== 'paid' && <button type="button" className="ghost" onClick={markPaid}>Mark paid</button>}
        </div>
      </div>

      <div className="bar"><h2>Photos</h2>
        <div className="row">
          <label className="btn ghost file">Before<input type="file" accept="image/*" capture="environment" multiple onChange={(e) => onFiles(e, 'before')} /></label>
          <label className="btn ghost file">After<input type="file" accept="image/*" capture="environment" multiple onChange={(e) => onFiles(e, 'after')} /></label>
        </div>
      </div>
      <div className="photos">
        {photos.map((p) => (
          <figure key={p.id}>
            <img src={p.url} alt={`${p.kind} photo`} loading="lazy" />
            <figcaption>
              <span className="pill">{p.kind}</span>
              {mgr && <label className="check"><input type="checkbox" checked={p.ok_for_marketing} onChange={() => toggleMarketing(p)} /> OK for Google profile</label>}
              <button className="link" onClick={() => delPhoto(p)}>Delete</button>
            </figcaption>
          </figure>
        ))}
        {!photos.length && <p className="empty">No photos yet. Take before and after shots on site.</p>}
      </div>
    </section>
  );
}
