import { useEffect, useState } from 'react';
import { customerName, get, JOB_STATUSES, list, photoUrl, remove, save, uploadPhoto, type Customer, type Job, type JobPhoto, type Staff } from '../lib/db';

// datetime-local needs local time without a zone
const toLocal = (iso: string | null) => { if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);

export default function JobDetail({ id }: { id: string }) {
  const [job, setJob] = useState<Job | null>(null);
  const [cust, setCust] = useState<Customer | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [photos, setPhotos] = useState<JobPhoto[]>([]);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  const loadPhotos = async () => {
    const p = await list<JobPhoto>('job_photos', { eq: ['job_id', id], order: 'created_at', ascending: true });
    setPhotos(await Promise.all(p.map(async (x) => ({ ...x, url: await photoUrl(x) }))));
  };
  useEffect(() => {
    get<Job>('jobs', id).then((j) => { setJob(j); if (j) get<Customer>('customers', j.customer_id).then(setCust); });
    list<Staff>('staff').then(setStaff);
    loadPhotos();
  }, [id]);
  if (!job) return <p>Loading…</p>;

  const set = (k: keyof Job) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setJob({ ...job, [k]: e.target.value || (k === 'tech_id' ? null : '') });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const j = { ...job! };
    if (j.scheduled_start && j.status === 'unscheduled') j.status = 'scheduled';
    try { setJob(await save('jobs', j)); setSaved('Saved'); setTimeout(() => setSaved(''), 1500); } catch (x) { setErr((x as Error).message); }
  }
  async function onFiles(e: React.ChangeEvent<HTMLInputElement>, kind: JobPhoto['kind']) {
    const files = Array.from(e.target.files ?? []);
    try { for (const f of files) await uploadPhoto(id, f, kind); await loadPhotos(); } catch (x) { setErr((x as Error).message); }
    e.target.value = '';
  }
  async function toggleMarketing(p: JobPhoto) { await save('job_photos', { id: p.id, ok_for_marketing: !p.ok_for_marketing }); loadPhotos(); }
  async function delPhoto(p: JobPhoto) { if (confirm('Delete this photo?')) { await remove('job_photos', p.id); loadPhotos(); } }

  const addr = job.address || (cust ? [cust.street, cust.unit, cust.city, cust.zip].filter(Boolean).join(', ') : '');
  return (
    <section>
      <div className="bar">
        <h1>{job.title || 'Job'}</h1>
        {cust && <a className="btn ghost" href={`#/customer/${cust.id}`}>{customerName(cust)}</a>}
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row quick">
        {cust?.phone && <a className="btn" href={`tel:${cust.phone}`}>Call</a>}
        {cust?.phone && <a className="btn ghost" href={`sms:${cust.phone}`}>Text</a>}
        {addr && <a className="btn ghost" href={`https://maps.google.com/?q=${encodeURIComponent(addr)}`} target="_blank" rel="noopener">Directions</a>}
      </div>
      <form className="card grid" onSubmit={submit}>
        <label className="wide">Title<input value={job.title} onChange={set('title')} /></label>
        <label>Type<select value={job.job_type} onChange={set('job_type')}>{['repair', 'maintenance', 'install', 'estimate', 'warranty', 'other'].map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Status<select value={job.status} onChange={set('status')}>{JOB_STATUSES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Start<input type="datetime-local" value={toLocal(job.scheduled_start)} onChange={(e) => setJob({ ...job, scheduled_start: fromLocal(e.target.value) })} /></label>
        <label>End<input type="datetime-local" value={toLocal(job.scheduled_end)} onChange={(e) => setJob({ ...job, scheduled_end: fromLocal(e.target.value) })} /></label>
        <label>Technician<select value={job.tech_id ?? ''} onChange={set('tech_id')}><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></label>
        <label>Address<input value={addr} onChange={set('address')} /></label>
        <label className="wide">What the customer reported<textarea rows={2} value={job.description} onChange={set('description')} /></label>
        <label className="wide">Technician notes (findings, parts, work done)<textarea rows={4} value={job.work_notes} onChange={set('work_notes')} /></label>
        <div className="wide actions"><button>Save job</button><span className="ok" aria-live="polite">{saved}</span></div>
      </form>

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
              <label className="check"><input type="checkbox" checked={p.ok_for_marketing} onChange={() => toggleMarketing(p)} /> OK for Google profile</label>
              <button className="link" onClick={() => delPhoto(p)}>Delete</button>
            </figcaption>
          </figure>
        ))}
        {!photos.length && <p className="empty">No photos yet. Take before and after shots on site.</p>}
      </div>
    </section>
  );
}
