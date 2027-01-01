import { useEffect, useState } from 'react';
import {
  ai, AI_READY, createInvoice, customerName, fill, get, getSettings, invoiceTotal, JOB_STATUSES, jobTotal, list, mailLink, money, photoUrl, remove, save, smsLink, uploadPhoto,
  type Customer, type Estimate, type Invoice, type Job, type JobItem, type JobPhoto, type PriceItem, type Settings, type Signature, type Staff,
} from '../lib/db';
import type { GpsState } from '../lib/gps';
import { go, isManager, useMe } from '../App';
import ItemPicker from '../components/ItemPicker';
import EquipmentList from '../components/EquipmentList';
import { IL_ACK_TEXT, IL_PAMPHLET_URL, SignatureView, SignDialog } from '../components/Sign';
import { Help, JobSteps } from '../components/Help';
import Checklist from '../components/Checklist';
import TimeClock from '../components/TimeClock';
import { advancePlan } from '../components/ServicePlans';

type Line = Omit<JobItem, 'id' | 'job_id'> & { id?: string };
const toLocal = (iso: string | null) => { if (!iso) return ''; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null);
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : '');
const fmtTime = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');

export default function JobDetail({ id, gps }: { id: string; gps: GpsState }) {
  const me = useMe();
  const isMgr = isManager(me);
  const [job, setJob] = useState<Job | null>(null);
  const [tidy, setTidy] = useState<{ busy?: boolean; text?: string; err?: string }>({});
  const [cust, setCust] = useState<Customer | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [photos, setPhotos] = useState<JobPhoto[]>([]);
  const [uploading, setUploading] = useState('');
  const [sigs, setSigs] = useState<Signature[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [signing, setSigning] = useState<null | 'work_authorization' | 'completion' | 'consumer_rights'>(null);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  const loadPhotos = async () => {
    const p = await list<JobPhoto>('job_photos', { eq: ['job_id', id], order: 'created_at', ascending: true });
    setPhotos(await Promise.all(p.map(async (x) => ({ ...x, url: await photoUrl(x) }))));
  };
  const loadSigs = () => list<Signature>('signatures', { eq: ['doc_id', id], order: 'signed_at', ascending: true }).then((s) => setSigs(s.filter((x) => x.doc_type !== 'estimate')));
  useEffect(() => {
    get<Job>('jobs', id).then((j) => { setJob(j); if (j) get<Customer>('customers', j.customer_id).then(setCust); });
    list<Staff>('staff').then((s) => setStaff(s.filter((x) => x.active)));
    list<PriceItem>('price_items', { order: 'name', ascending: true }).then((p) => setPrices(p.filter((x) => x.active)));
    list<JobItem>('job_items', { eq: ['job_id', id], order: 'position', ascending: true }).then(setLines);
    getSettings().then(setSettings);
    list<Invoice>('invoices', { eq: ['job_id', id], order: 'created_at' }).then(setInvoices).catch(() => {});
    loadPhotos(); loadSigs();
    gps.setJobId(id);
    return () => gps.setJobId(null);
  }, [id]);
  if (!job) return <p>Loading…</p>;
  // technicians may edit details of jobs for customers they added themselves; office/admin edit everything
  const mgr = isMgr || (!!cust && !!me && cust.created_by === me.id && job.tech_id === me.id);

  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(''), 2000); };
  const set = (k: keyof Job) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setJob({ ...job, [k]: e.target.value || (k === 'tech_id' || k === 'equipment_id' ? null : '') });
  const tech = staff.find((s) => s.id === job.tech_id);
  const authSig = sigs.find((s) => s.doc_type === 'work_authorization');
  const doneSig = sigs.find((s) => s.doc_type === 'completion');
  const rightsSig = sigs.find((s) => s.doc_type === 'consumer_rights');
  const total = jobTotal(lines);
  const myJob = me?.role === 'tech' && job.tech_id === me.id;
  const addr = job.address || (cust ? [cust.street, cust.unit, cust.city, cust.zip].filter(Boolean).join(', ') : '');

  const vars = () => ({
    customer: cust?.first_name || customerName(cust), company: settings?.company_name ?? '', tech: tech?.full_name ?? 'our technician',
    date: fmtDate(job.scheduled_start), window: `${fmtTime(job.scheduled_start)}${job.scheduled_end ? ' and ' + fmtTime(job.scheduled_end) : ''}`,
    total: money(total), link: job.payment_link, number: String(job.number ?? ''), items: lines.map((l) => l.name).join(', '),
  });
  const msg = (tpl?: string) => fill(tpl ?? '', vars());

  async function persist(j: Job) {
    if (j.scheduled_start && j.status === 'unscheduled') j.status = 'scheduled';
    const wasDone = job?.status === 'completed';
    if (j.status === 'completed' && !j.completed_at) j.completed_at = new Date().toISOString();
    // A payment can land while this page is open (QuickBooks online payment, the office). Never save an older
    // "unpaid" over a newer "paid" (owner 2027-01-01); the database also guards this (migration v22).
    if (j.id && j.payment_status !== 'paid') {
      const cur = await get<Job>('jobs', j.id).catch(() => null);
      if (cur?.payment_status === 'paid') { j.payment_status = 'paid'; j.paid_at = cur.paid_at; }
    }
    const out = await save('jobs', j);
    if (j.status === 'completed' && !wasDone && j.plan_id) await advancePlan(j.plan_id).catch(() => {});
    for (const rid of removed) await remove('job_items', rid);
    setRemoved([]);
    const fresh: Line[] = [];
    for (const [i, l] of lines.entries()) fresh.push(await save<Partial<JobItem>>('job_items', { ...l, job_id: id, position: i }) as Line);
    setLines(fresh); setJob(out);
    return out;
  }
  async function submit(e: React.FormEvent) { e.preventDefault(); try { await persist({ ...job! }); flash('Saved'); } catch (x) { setErr((x as Error).message); } }

  async function onMyWay() {
    try {
      await persist({ ...job!, status: 'on-the-way' });
      flash('Status: on the way');
      if (cust?.phone) location.href = smsLink(cust.phone, msg(settings?.msg_on_the_way));
    } catch (x) { setErr((x as Error).message); }
  }
  async function startJob() {
    if (!authSig && !confirm('The customer has not signed the work authorization yet. Start anyway?')) return;
    try { await persist({ ...job!, status: 'in-progress', started_at: job!.started_at ?? new Date().toISOString() }); flash('Job started'); } catch (x) { setErr((x as Error).message); }
  }
  async function signed(s: Signature) {
    const kind = signing; setSigning(null); await loadSigs();
    if (kind === 'work_authorization') { flash('Work authorized and signed'); if (job!.status !== 'in-progress') await persist({ ...job!, status: 'in-progress', started_at: job!.started_at ?? s.signed_at }); }
    if (kind === 'consumer_rights') flash('Consumer rights acknowledgment signed');
    if (kind === 'completion') { await persist({ ...job!, status: 'completed', completed_at: s.signed_at }); flash('Job finished and signed'); }
  }
  async function newEstimate() {
    try {
      const e = await save<Partial<Estimate>>('estimates', { customer_id: job!.customer_id, job_id: null, title: job!.title, status: 'draft', message: '', created_by: me?.id ?? null });
      go({ page: 'estimate', id: e.id });
    } catch (x) { setErr((x as Error).message); }
  }
  async function deleteJob() {
    if (!confirm(`Delete job ${job!.number ? '#' + job!.number : ''} "${job!.title}" for good?\n\nIts items and photos are deleted too. Signatures, estimates and invoices stay on record.`)) return;
    try {
      for (const l of lines) if (l.id) await remove('job_items', l.id);
      for (const p of photos) await remove('job_photos', p.id);
      await remove('jobs', id);
      go({ page: 'today' });
    } catch (x) { setErr((x as Error).message); }
  }
  async function makeInvoice() {
    try {
      const j = await persist({ ...job! });
      const days = Number(settings?.invoice_due_days ?? 0);
      const due = new Date(); due.setDate(due.getDate() + days);
      const inv = await createInvoice({
        customer_id: j.customer_id, job_id: j.id, status: 'draft', created_by: me?.id ?? null,
        items: lines.map((l) => ({ name: l.name, description: l.description, qty: Number(l.qty), unit_price: Number(l.unit_price) })),
        tax_rate: Number(settings?.tax_rate ?? 0), notes: '', due_date: due.toISOString().slice(0, 10), payment_link: j.payment_link ?? '', paid_at: null, paid_method: '', sent_at: null,
      });
      go({ page: 'invoice', id: inv.id });
    } catch (x) { setErr((x as Error).message); }
  }
  async function markPaid() { try { await persist({ ...job!, payment_status: 'paid', paid_at: new Date().toISOString() }); flash('Marked paid'); } catch (x) { setErr((x as Error).message); } }
  async function onFiles(e: React.ChangeEvent<HTMLInputElement>, kind: JobPhoto['kind']) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;
    let failed = 0;
    for (let i = 0; i < files.length; i++) {
      setUploading(`Uploading ${i + 1} of ${files.length}…`);
      try { await uploadPhoto(id, files[i], kind); } catch { failed++; }
    }
    setUploading('');
    await loadPhotos();
    if (failed) setErr(`${failed} of ${files.length} photos did not upload. Check the signal and try those again.`);
    else flash(files.length === 1 ? 'Photo added' : `${files.length} photos added`);
  }
  async function toggleMarketing(p: JobPhoto) { await save('job_photos', { id: p.id, ok_for_marketing: !p.ok_for_marketing }); loadPhotos(); }
  async function delPhoto(p: JobPhoto) { if (confirm('Delete this photo?')) { await remove('job_photos', p.id); loadPhotos(); } }

  // progress
  const step = job.payment_status === 'paid' ? 6 : job.status === 'completed' ? 5 : job.status === 'in-progress' ? 4 : authSig ? 3 : job.status === 'on-the-way' ? 2 : job.scheduled_start ? 1 : 0;
  const next = [
    'Set the date, time and technician below, then send the customer a confirmation.',
    'When the technician leaves for the job, tap "On my way". The customer gets a text with the technician\'s name.',
    'At the door: add the work and prices, then have the customer sign "Authorize work".',
    'Do the work. Add notes, equipment model and serial, and before/after photos.',
    'When done, have the customer sign "Confirm work completed".',
    'Send the payment link and mark the job paid when the payment comes in.',
    'Done. Ask the customer for a Google review.',
  ][step];

  return (
    <section className="doc-page">
      <div className="bar">
        <h1>{job.number ? `#${job.number} · ` : ''}{job.title || 'Job'}</h1>
        <div className="row noprint">
          {cust && (mgr ? <a className="btn ghost" href={`#/customer/${cust.id}`}>{customerName(cust)}</a> : <strong>{customerName(cust)}</strong>)}
          <button className="ghost" onClick={() => window.print()}>Print / PDF</button>
          {me?.role === 'admin' && <button className="danger-btn" onClick={deleteJob}>Delete job</button>}
        </div>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <span className="ok toast" aria-live="polite">{saved}</span>
      <p className="print-only">{settings?.company_name} · {settings?.company_phone} · {settings?.license}<br />Customer: {customerName(cust)} · {addr}</p>

      <JobSteps current={step} next={next} />

      <div className="card noprint">
        <h2>Customer</h2>
        <Help>Call, text or get directions with one tap.</Help>
        <div className="row">
          {cust?.phone && <a className="btn" href={`tel:${cust.phone}`}>Call {cust.first_name}</a>}
          {cust?.phone && <a className="btn ghost" href={`sms:${cust.phone}`}>Text</a>}
          {addr && <a className="btn ghost" href={`https://maps.google.com/?q=${encodeURIComponent(addr)}`} target="_blank" rel="noopener">Directions</a>}
        </div>
      </div>

      {(myJob || mgr) && job.status !== 'canceled' && (
        <div className="card noprint">
          <h2>Job actions</h2>
          <Help>Tap these in order on the day of the job. Each one updates the office, and some send the customer a message.</Help>
          <div className="flow">
            {job.scheduled_start && cust && (
              <>
                {cust.phone && <a className="btn ghost" href={smsLink(cust.phone, msg(settings?.msg_scheduled))}>1 · Text appointment confirmation</a>}
                {cust.email && <a className="btn ghost" href={mailLink(cust.email, `Your appointment with ${settings?.company_name ?? ''}`, msg(settings?.msg_scheduled))}>Email confirmation</a>}
              </>
            )}
            <button type="button" className={job.status === 'on-the-way' ? '' : 'ghost'} onClick={onMyWay}>2 · On my way</button>
            {!rightsSig && <button type="button" className="ghost" onClick={() => setSigning('consumer_rights')}>3a · Illinois consumer rights (signature)</button>}
            {!authSig && <button type="button" className="ghost" onClick={async () => { await persist({ ...job! }); setSigning('work_authorization'); }}>3b · Customer authorizes work (signature)</button>}
            <button type="button" className={job.status === 'in-progress' ? '' : 'ghost'} onClick={startJob}>4 · Start job</button>
            {!doneSig && <button type="button" className="ghost" onClick={async () => { await persist({ ...job! }); setSigning('completion'); }}>5 · Finish: customer confirms (signature)</button>}
          </div>
          {me?.role === 'tech' && (
            <label className="check gpsbox"><input type="checkbox" checked={gps.enabled} onChange={(e) => gps.setEnabled(e.target.checked)} /> Share my location with the office while the app is open · <small>{gps.status}</small></label>
          )}
          <p className="hint">Texts open your phone's Messages app with the message ready; check it and tap send.</p>
        </div>
      )}

      <form className="card grid" onSubmit={submit}>
        <h2 className="wide">Job details</h2>
        <Help>When, who and what. The office sets the schedule; the technician adds notes.</Help>
        <label className="wide">Title<input value={job.title} onChange={set('title')} disabled={!mgr} /></label>
        <label>Type<select value={job.job_type} onChange={set('job_type')} disabled={!mgr}>{['repair', 'maintenance', 'install', 'estimate', 'warranty', 'other'].map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Status<select value={job.status} onChange={set('status')}>{JOB_STATUSES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Arrival from<input type="datetime-local" value={toLocal(job.scheduled_start)} disabled={!mgr} onChange={(e) => setJob({ ...job, scheduled_start: fromLocal(e.target.value) })} /></label>
        <label>Arrival to<input type="datetime-local" value={toLocal(job.scheduled_end)} disabled={!mgr} onChange={(e) => setJob({ ...job, scheduled_end: fromLocal(e.target.value) })} /></label>
        <label>Technician<select value={job.tech_id ?? ''} onChange={set('tech_id')} disabled={!isMgr}><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></label>
        <label>Address<input value={addr} onChange={set('address')} disabled={!mgr} /></label>
        <label className="wide">What the customer reported<textarea rows={2} value={job.description} onChange={set('description')} disabled={!mgr} /></label>
        <label className="wide">Technician notes: what you found, parts used, work done<textarea rows={4} value={job.work_notes} onChange={set('work_notes')} /></label>
        {AI_READY && (
          <div className="wide ai-box">
            <button type="button" className="ghost small" disabled={tidy.busy || !job.work_notes?.trim()} onClick={async () => {
              setTidy({ busy: true });
              try { const r = await ai<{ text: string }>('tidy', { text: job.work_notes }); setTidy({ text: r.text }); } catch (x) { setTidy({ err: (x as Error).message }); }
            }}>{tidy.busy ? 'Tidying…' : 'Tidy up wording'}</button>
            {tidy.err && <span className="err">{tidy.err}</span>}
            {tidy.text && (
              <div className="ai-suggest">
                <p className="hint">Suggested wording. Check that every fact is right before using it.</p>
                <p>{tidy.text}</p>
                <div className="row">
                  <button type="button" className="small" onClick={() => { setJob({ ...job, work_notes: tidy.text! }); setTidy({}); }}>Use this</button>
                  <button type="button" className="ghost small" onClick={() => setTidy({})}>Keep mine</button>
                </div>
              </div>
            )}
          </div>
        )}
        <div className="wide">
          <h2>Services and parts</h2>
          <Help>Type to add items from the price book. Change quantity or price if needed. The customer signs this list.</Help>
          <ItemPicker prices={prices} lines={lines} setLines={setLines} onRemove={(l) => l.id && setRemoved([...removed, l.id])} />
          <p className="total">Total <b>{money(total)}</b></p>
        </div>
        <div className="wide actions noprint"><button>Save job</button></div>
      </form>

      <div className="card">
        <h2>Checklist</h2>
        <Help>Load a standard checklist (furnace, AC, boiler, heat pump, install), tick items as you go and write readings. It saves with the job and prints with it.</Help>
        <Checklist items={job.checklist ?? []} onChange={(items) => { const j = { ...job, checklist: items }; setJob(j); save('jobs', { id: job.id, checklist: items }).catch((x) => setErr((x as Error).message)); }} disabled={!mgr && !myJob} />
      </div>

      {(myJob || mgr) && (
        <div className="card noprint">
          <h2>Time clock</h2>
          <Help>Tap Start drive when you leave, Start work when you arrive, Clock out when you're done. The office sees hours per job and per technician in Reports.</Help>
          <TimeClock jobId={id} me={me} staff={staff} />
        </div>
      )}

      {cust && (
        <div className="card">
          <h2>Equipment</h2>
          <Help>Brand, model and serial number of each unit at this address. Pick the unit this job is for.</Help>
          <EquipmentList customerId={cust.id} selectedId={job.equipment_id ?? null} onSelect={async (eid) => { try { await persist({ ...job!, equipment_id: eid }); } catch (x) { setErr((x as Error).message); } }} />
        </div>
      )}

      <div className="card">
        <h2>Signatures</h2>
        <Help>Permanent record: who signed, when, the items and total, and the exact terms shown. Signatures can't be edited or deleted.</Help>
        {authSig ? <><h3>Work authorization</h3><SignatureView s={authSig} /></> : <p className="empty">Work authorization not signed yet.</p>}
        {rightsSig ? <><h3>Illinois consumer rights pamphlet received</h3><SignatureView s={rightsSig} /></> : <p className="empty">Illinois consumer rights acknowledgment not signed yet. <a href={IL_PAMPHLET_URL} target="_blank" rel="noopener">Pamphlet (PDF)</a></p>}
        {doneSig ? <><h3>Work completed</h3><SignatureView s={doneSig} /></> : <p className="empty">Completion not signed yet.</p>}
        {!settings?.terms_authorization && mgr && <p className="notice">No terms set yet. Admin: add them in Settings (have your attorney review).</p>}
      </div>

      <div className="card pay noprint">
        <h2>Payment <span className={`pill p-${job.payment_status}`}>{job.payment_status}</span></h2>
        {mgr && (
          <div className="invoice-box">
            {invoices.map((i) => <a key={i.id} className="btn ghost" href={`#/invoice/${i.id}`}>Invoice #{i.number} · {money(invoiceTotal(i))} · {i.status}</a>)}
            {!invoices.some((i) => i.status !== 'void') && <button type="button" onClick={makeInvoice} disabled={!lines.length}>Create invoice from this job</button>}
            {!lines.length && <span className="hint">Add services and parts first.</span>}
          </div>
        )}
        <Help>The customer pays through QuickBooks. The office pastes the QuickBooks payment link here; then text or email it to the customer.</Help>
        {mgr && (
          <label>QuickBooks payment link
            <input type="url" placeholder="https://…" value={job.payment_link} onChange={set('payment_link')} onBlur={() => persist({ ...job, payment_status: job.payment_link && job.payment_status === 'unpaid' ? 'invoiced' : job.payment_status })} />
          </label>
        )}
        <div className="row">
          {job.payment_link ? <a className="btn" href={job.payment_link} target="_blank" rel="noopener">Open payment page ({money(total)})</a> : <span className="hint">No payment link yet.</span>}
          {job.payment_link && cust?.phone && <a className="btn ghost" href={smsLink(cust.phone, msg(settings?.msg_invoice))}>Text payment link</a>}
          {job.payment_link && cust?.email && <a className="btn ghost" href={mailLink(cust.email, `Your invoice from ${settings?.company_name ?? ''}`, msg(settings?.msg_invoice))}>Email payment link</a>}
          {mgr && job.payment_status !== 'paid' && <button type="button" className="ghost" onClick={markPaid}>Mark paid</button>}
        </div>
      </div>

      <div className="card noprint">
        <h2>Estimate</h2>
        <Help>Need to quote bigger work (replacement, extra repairs)? Create an estimate the customer can approve and sign.</Help>
        <button type="button" className="ghost" onClick={newEstimate}>+ Create estimate for this customer</button>
      </div>

      <div className="card noprint">
        <div className="bar"><h2>Photos</h2>
          <div className="row">
            <label className="btn ghost file">+ Before<input type="file" accept="image/*" multiple disabled={!!uploading} onChange={(e) => onFiles(e, 'before')} /></label>
            <label className="btn ghost file">+ After<input type="file" accept="image/*" multiple disabled={!!uploading} onChange={(e) => onFiles(e, 'after')} /></label>
          </div>
        </div>
        {uploading && <p className="hint" role="status">{uploading}</p>}
        <Help>Tap + Before or + After, then Take Photo, or Photo Library to pick up to 10 at once. Take before and after photos, and a photo of each equipment nameplate. Photos marked "OK for Google profile" can be posted by the marketing team.</Help>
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
          {!photos.length && <p className="empty">No photos yet.</p>}
        </div>
      </div>

      {me?.role === 'admin' && (
        <div className="card danger noprint">
          <h2>Delete job</h2>
          <Help>Admin only. Removes the job, its items and photos. Signatures are kept as a legal record.</Help>
          <button type="button" className="danger-btn" onClick={deleteJob}>Delete this job</button>
        </div>
      )}

      {signing && (
        <SignDialog docType={signing} docId={id} items={signing === 'consumer_rights' ? [] : lines} defaultName={customerName(cust)}
          terms={signing === 'consumer_rights' ? IL_ACK_TEXT : (signing === 'work_authorization' ? settings?.terms_authorization : settings?.terms_completion) ?? ''}
          onDone={signed} onCancel={() => setSigning(null)} />
      )}
    </section>
  );
}
