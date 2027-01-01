import { useEffect, useState } from 'react';
import {
  copyText, customerName, get, paidByInvoice, type InvoicePayment, getSettings, invoiceTotal, list, LEAD_SOURCES, logActivity, money, portalLink, save, smsLink,
  type Activity, type ActivityKind, type Customer, type Estimate, type Invoice, type Job, type ServicePlan, type Settings, type Staff,
} from '../lib/db';
import { go, isManager, useMe } from '../App';
import EquipmentList from '../components/EquipmentList';
import ServicePlans from '../components/ServicePlans';
import { Help } from '../components/Help';

const props = ['', 'house', 'two-flat', 'condo', 'apartment building', 'townhome', 'other'];
export const TAG_IDEAS = ['VIP', 'Comfort Club', 'landlord', 'property manager', 'two-flat', 'steam boiler', 'hot-water boiler', 'heat pump', 'needs replacement quote', 'do not service', 'referral source'];
const KIND_ICON: Record<ActivityKind, string> = { note: '✎', call: '☎', text: '✉', email: '@', followup: '✓', system: '•' };

type Entry = { at: string; icon: string; title: string; body?: string; href?: string; by?: string };

export default function CustomerDetail({ id }: { id: string }) {
  const [c, setC] = useState<Customer | null>(null);
  const me = useMe();
  const mgr = isManager(me);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [ests, setEsts] = useState<Estimate[]>([]);
  const [invs, setInvs] = useState<Invoice[]>([]);
  const [pays, setPays] = useState<InvoicePayment[]>([]);
  const [acts, setActs] = useState<Activity[]>([]);
  const [plans, setPlans] = useState<ServicePlan[]>([]);
  const [staff, setStaff] = useState<Record<string, Staff>>({});
  const [settings, setSettings] = useState<Settings | null>(null);
  const [note, setNote] = useState('');
  const [noteKind, setNoteKind] = useState<ActivityKind>('note');
  const [tag, setTag] = useState('');
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  const loadActs = () => list<Activity>('activities', { eq: ['customer_id', id], order: 'created_at' }).then(setActs).catch(() => {});
  const loadPlans = () => list<ServicePlan>('service_plans', { eq: ['customer_id', id], order: 'created_at' }).then(setPlans).catch(() => {});
  useEffect(() => {
    get<Customer>('customers', id).then(setC);
    list<Job>('jobs', { eq: ['customer_id', id], order: 'scheduled_start' }).then(setJobs);
    list<Estimate>('estimates', { eq: ['customer_id', id], order: 'created_at' }).then(setEsts);
    list<Invoice>('invoices', { eq: ['customer_id', id], order: 'created_at' }).then(async (iv) => { setInvs(iv); const all = await list<InvoicePayment>('invoice_payments').catch(() => [] as InvoicePayment[]); setPays(all.filter((p) => iv.some((i) => i.id === p.invoice_id))); }).catch(() => {});
    list<Staff>('staff').then((s) => setStaff(Object.fromEntries(s.map((x) => [x.id, x]))));
    getSettings().then(setSettings);
    loadActs(); loadPlans();
  }, [id]);
  if (!c) return <p>Loading…</p>;

  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(''), 1500); };
  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setC({ ...c, [k]: e.target.value });
  async function submit(e: React.FormEvent) { e.preventDefault(); try { await save('customers', c!); flash('Saved'); } catch (x) { setErr((x as Error).message); } }
  async function setTags(tags: string[]) { try { const out = await save<Partial<Customer>>('customers', { id: c!.id, tags }); setC({ ...c!, ...out, tags }); } catch (x) { setErr((x as Error).message); } }
  async function newJob() {
    const address = [c!.street, c!.unit, c!.city, c!.zip].filter(Boolean).join(', ');
    const j = await save<Partial<Job>>('jobs', { customer_id: c!.id, title: 'Service call', job_type: 'repair', status: 'unscheduled', address, payment_status: 'unpaid', payment_link: '' });
    go({ page: 'job', id: j.id });
  }
  async function newEstimate() {
    const e = await save<Partial<Estimate>>('estimates', { customer_id: c!.id, title: '', status: 'draft', message: '', created_by: me?.id ?? null });
    go({ page: 'estimate', id: e.id });
  }
  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    try { await logActivity({ kind: noteKind, customer_id: c!.id, body: note.trim() }, me?.id); setNote(''); loadActs(); } catch (x) { setErr((x as Error).message); }
  }

  const tags = c.tags ?? [];
  const portal = portalLink(c.portal_token);
  const paidMap = paidByInvoice(invs, pays);
  const lifetime = invs.reduce((t, i) => t + (paidMap[i.id] ?? 0), 0);
  const openInvs = invs.filter((i) => i.status === 'sent' || i.status === 'partial');
  const owed = openInvs.reduce((t, i) => t + Math.max(0, invoiceTotal(i) - (paidMap[i.id] ?? 0)), 0);

  const timeline: Entry[] = [
    ...acts.map((a) => ({ at: a.created_at, icon: KIND_ICON[a.kind], title: a.kind === 'followup' ? 'Follow-up' : a.kind[0].toUpperCase() + a.kind.slice(1), body: a.body, by: staff[a.created_by ?? '']?.full_name })),
    ...jobs.map((j) => ({ at: j.completed_at ?? j.scheduled_start ?? j.created_at, icon: '🔧', title: `Job ${j.number ? '#' + j.number : ''} · ${j.title} · ${j.status}`, href: `#/job/${j.id}` })),
    ...ests.map((e) => ({ at: e.approved_at ?? e.sent_at ?? e.created_at, icon: '📄', title: `Estimate #${e.number ?? ''} · ${e.status}`, href: `#/estimate/${e.id}` })),
    ...invs.map((i) => ({ at: i.paid_at ?? i.sent_at ?? i.created_at, icon: '$', title: `Invoice #${i.number ?? ''} · ${money(invoiceTotal(i))} · ${i.status}`, href: `#/invoice/${i.id}` })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <section>
      <div className="bar"><h1>{customerName(c)}</h1><a className="btn ghost" href="#/customers">← Customers</a></div>
      <Help>Everything about this customer: contact info, tags, Comfort Club plan, equipment, estimates, invoices, jobs and every call, text and note.</Help>
      {err && <p className="err" role="alert">{err}</p>}

      {mgr && <div className="stats">
        <div className="stat good"><span>Paid to date</span><b>{money(lifetime)}</b><small>{invs.filter((i) => i.status === 'paid').length} invoices</small></div>
        <div className="stat warn"><span>Owed</span><b>{money(owed)}</b><small>{openInvs.length} open</small></div>
        <div className="stat"><span>Jobs</span><b>{jobs.length}</b><small>{jobs.filter((j) => j.status === 'completed').length} finished</small></div>
      </div>}

      <div className="card">
        <h2>Tags</h2>
        <div className="tags">
          {tags.map((t) => <span key={t} className="tag">{t}<button className="link" aria-label={`Remove ${t}`} onClick={() => setTags(tags.filter((x) => x !== t))}>✕</button></span>)}
          {!tags.length && <span className="hint">No tags yet.</span>}
        </div>
        <form className="row" onSubmit={(e) => { e.preventDefault(); const t = tag.trim(); if (t && !tags.includes(t)) setTags([...tags, t]); setTag(''); }}>
          <input list="tag-ideas" placeholder="Add a tag" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="New tag" />
          <datalist id="tag-ideas">{TAG_IDEAS.map((t) => <option key={t} value={t} />)}</datalist>
          <button className="ghost">Add</button>
        </form>
      </div>

      <form className="card grid" onSubmit={submit}>{!mgr && c.created_by !== me?.id && <p className="notice wide">This customer belongs to the office. You can see them because a job for them is assigned to you; changes to their details go through the office.</p>}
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
          {(c.street || c.city) && <a className="btn ghost" href={`https://maps.google.com/?q=${encodeURIComponent([c.street, c.unit, c.city, c.state, c.zip].filter(Boolean).join(', '))}`} target="_blank" rel="noopener">Directions</a>}
          <span className="ok" aria-live="polite">{saved}</span>
        </div>
      </form>

      {mgr && portal && (
        <div className="card">
          <h2>Customer portal</h2>
          <Help>A private page for this customer: upcoming visits, estimates to approve, invoices to pay, their equipment and Comfort Club plan, and a Book again button. No password; the link is the key.</Help>
          <div className="linkrow">
            <input readOnly value={portal} onFocus={(e) => e.target.select()} aria-label="Portal link" />
            <button type="button" className="ghost small" onClick={() => { copyText(portal); flash('Link copied'); }}>Copy</button>
            {c.phone && <a className="btn ghost small" href={smsLink(c.phone, `Hi ${c.first_name}, here is your ${settings?.company_name ?? ''} customer page with your visits, estimates and invoices: ${portal}`)} onClick={() => logActivity({ kind: 'text', customer_id: c.id, body: 'Sent customer portal link' }, me?.id).then(loadActs)}>Text it</a>}
            <a className="btn ghost small" href={portal} target="_blank" rel="noopener">Open</a>
          </div>
        </div>
      )}

      {mgr && (
        <div className="card">
          <h2>Comfort Club / service plans</h2>
          <ServicePlans customerId={c.id} plans={plans} reload={loadPlans} />
        </div>
      )}

      <div className="card">
        <h2>Equipment</h2>
        <Help>Each unit's brand, model and serial number. Techs can add these on site from the nameplate.</Help>
        <EquipmentList customerId={c.id} />
      </div>

      <div className="card">
        <h2>Timeline</h2>
        <Help>Calls, texts, emails, notes, jobs, estimates and invoices, newest first. Follow-ups you send from the Follow-ups page land here too.</Help>
        <form className="note-form" onSubmit={addNote}>
          <select value={noteKind} onChange={(e) => setNoteKind(e.target.value as ActivityKind)} aria-label="Type">
            <option value="note">Note</option><option value="call">Call</option><option value="text">Text</option><option value="email">Email</option>
          </select>
          <input placeholder="What happened? e.g. Called, wants a quote for a new furnace in spring" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
          <button>Log</button>
        </form>
        <ol className="timeline">
          {timeline.map((t, k) => (
            <li key={k}>
              <span className="ti" aria-hidden>{t.icon}</span>
              <div>
                {t.href ? <a href={t.href}><b>{t.title}</b></a> : <b>{t.title}</b>}
                {t.body && <p>{t.body}</p>}
                <small>{new Date(t.at).toLocaleString()}{t.by ? ` · ${t.by}` : ''}</small>
              </div>
            </li>
          ))}
          {!timeline.length && <li className="empty">Nothing yet.</li>}
        </ol>
      </div>

      <div className="bar"><h2>Estimates</h2><button className="ghost" onClick={newEstimate}>+ New estimate</button></div>
      <ul className="list">
        {ests.map((e) => (
          <li key={e.id}><a href={`#/estimate/${e.id}`}><strong>{e.number ? `#${e.number} · ` : ''}{e.title || 'Estimate'}</strong><span>{new Date(e.created_at).toLocaleDateString()}</span><small className={`pill e-${e.status}`}>{e.status}</small></a></li>
        ))}
        {!ests.length && <li className="empty">No estimates yet.</li>}
      </ul>
      {mgr && <div className="bar"><h2>Invoices</h2></div>}
      {mgr && (
      <ul className="list">
        {invs.map((i) => (
          <li key={i.id}><a href={`#/invoice/${i.id}`}><strong>#{i.number} · {money(invoiceTotal(i))}</strong><span>{new Date(i.created_at).toLocaleDateString()}</span><small className={`pill i-${i.status}`}>{i.status}</small></a></li>
        ))}
        {!invs.length && <li className="empty">No invoices yet. Create one from a finished job.</li>}
      </ul>
      )}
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
