import { useEffect, useState } from 'react';
import { customerName, getSettings, invoiceTotal, list, money, paidByInvoice, type Customer, type Invoice, type InvoicePayment, type Job, type Lead } from '../lib/db';
import { computeFollowUps, loadFollowUpData, RULES, type FollowUp } from '../lib/followups';
import { isManager, useMe } from '../App';
import { Help } from '../components/Help';

/**
 * Dashboard (visual redesign, owner brief 2027-01-01; data and logic unchanged).
 * Order: today's jobs → new leads → unpaid → this month's money. One tap to call, text or navigate on every card.
 * Styles: `.dash` block in styles.css (8-point spacing, four type sizes, glass cards, light and dark).
 */
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const STATUS: Record<Job['status'], string> = { unscheduled: 'Needs a time', scheduled: 'Scheduled', 'on-the-way': 'On the way', 'in-progress': 'Working', completed: 'Finished', canceled: 'Canceled' };
const maps = (a: string) => `https://maps.google.com/?q=${encodeURIComponent(a)}`;
const time = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'No time');

export default function Today() {
  const me = useMe();
  const mgr = isManager(me);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [cust, setCust] = useState<Record<string, Customer>>({});
  const [leads, setLeads] = useState<Lead[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [pays, setPays] = useState<InvoicePayment[]>([]);
  const [err, setErr] = useState('');
  const [fus, setFus] = useState<FollowUp[]>([]);

  useEffect(() => {
    Promise.all([list<Job>('jobs', { order: 'scheduled_start', ascending: true }), list<Customer>('customers')])
      .then(([j, c]) => { setJobs(j); setCust(Object.fromEntries(c.map((x) => [x.id, x]))); })
      .catch((e) => setErr(e.message));
    if (mgr) list<Lead>('leads', { order: 'created_at' }).then((l) => setLeads(l.filter((x) => x.status === 'new'))).catch(() => {});
    if (mgr) Promise.all([loadFollowUpData(), getSettings()]).then(([d, s]) => setFus(computeFollowUps(d, s))).catch(() => {});
    if (mgr) Promise.all([list<Invoice>('invoices').catch(() => [] as Invoice[]), list<InvoicePayment>('invoice_payments').catch(() => [] as InvoicePayment[])])
      .then(([i, p]) => { setInvoices(i); setPays(p); }).catch(() => {});
  }, []);

  const now = new Date();
  const mine = (j: Job) => mgr || j.tech_id === me?.id;
  const today = jobs.filter((j) => mine(j) && j.scheduled_start && sameDay(new Date(j.scheduled_start), now) && j.status !== 'canceled');
  const open = jobs.filter((j) => mine(j) && ['on-the-way', 'in-progress'].includes(j.status) && !today.includes(j));
  const unpaidJobs = mgr ? jobs.filter((j) => j.status === 'completed' && j.payment_status !== 'paid') : [];
  const unscheduled = mgr ? jobs.filter((j) => j.status === 'unscheduled') : [];
  const next = [...open, ...today].find((j) => j.status !== 'completed');

  // Money: same rules as Reports (payments received this month, plus invoices marked paid before payments were tracked).
  const paidMap = paidByInvoice(invoices, pays);
  const owedInv = invoices.filter((i) => i.status === 'sent' || i.status === 'partial').map((i) => ({ i, due: Math.max(0, invoiceTotal(i) - (paidMap[i.id] ?? 0)) })).filter((x) => x.due > 0);
  const owedTotal = owedInv.reduce((t, x) => t + x.due, 0);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const inMonth = (iso: string | null | undefined) => !!iso && new Date(iso) >= monthStart;
  const collected = pays.filter((p) => inMonth(p.paid_at)).reduce((t, p) => t + Number(p.amount), 0)
    + invoices.filter((i) => i.status === 'paid' && !pays.some((p) => p.invoice_id === i.id) && inMonth(i.paid_at)).reduce((t, i) => t + invoiceTotal(i), 0);

  const actions = (phone: string, address: string) => (
    <div className="d-acts">
      {phone && <a className="d-act" href={`tel:${phone}`} aria-label="Call">Call</a>}
      {phone && <a className="d-act" href={`sms:${phone}`} aria-label="Text">Text</a>}
      {address && <a className="d-act" href={maps(address)} target="_blank" rel="noopener" aria-label="Directions">Go</a>}
    </div>
  );

  const jobCard = (j: Job) => {
    const c = cust[j.customer_id];
    return (
      <li key={j.id} className={`d-card st-${j.status}`}>
        <a className="d-main" href={`#/job/${j.id}`}>
          <span className="d-time">{time(j.scheduled_start)}</span>
          <span className="d-title">{j.title || 'Job'}</span>
          <span className="d-sub">{customerName(c)}{j.address ? ` · ${j.address}` : ''}</span>
          <span className={`d-pill st-${j.status}`}>{STATUS[j.status]}</span>
        </a>
        {actions(c?.phone ?? '', j.address)}
      </li>
    );
  };

  return (
    <section className="dash">
      <header className="d-hero">
        <p className="d-date">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1>{next ? <>Next: {next.title || 'Job'}<span className="d-hero-sub">{time(next.scheduled_start)} · {next.address || customerName(cust[next.customer_id])}</span></> : today.length ? 'All done for today' : 'No jobs today'}</h1>
        <div className="d-kpis">
          <a href="#d-jobs"><b>{today.length}</b><span>jobs today</span></a>
          {mgr && <a href="#d-leads"><b>{leads.length}</b><span>waiting for a call</span></a>}
          {mgr && <a href="#d-owed"><b>{money(owedTotal)}</b><span>owed</span></a>}
        </div>
      </header>

      <Help>{mgr ? 'Today\'s jobs for the whole team, then new requests, unpaid work and this month\'s money.' : 'Your jobs for today. Tap a job to move it forward step by step, or call, text or get directions right from the card.'}</Help>
      {err && <p className="err" role="alert">{err}</p>}

      <h2 id="d-jobs" className="d-h">Jobs today</h2>
      <ul className="d-list">{today.map(jobCard)}{!today.length && <li className="d-empty">No jobs scheduled today.</li>}</ul>
      {!!open.length && <><h2 className="d-h">Still open</h2><ul className="d-list">{open.map(jobCard)}</ul></>}

      {mgr && !!leads.length && (
        <>
          <h2 id="d-leads" className="d-h">New requests to call back <span className="d-count lead">{leads.length}</span></h2>
          <ul className="d-list">{leads.map((l) => (
            <li key={l.id} className="d-card is-lead">
              <a className="d-main" href="#/leads">
                <span className="d-time">{l.online ? 'Online' : 'Lead'}</span>
                <span className="d-title">{l.name}</span>
                <span className="d-sub">{l.service}{[l.address, l.city].filter(Boolean).length ? ` · ${[l.address, l.city].filter(Boolean).join(', ')}` : ''}{l.preferred_time ? ` · wants ${l.preferred_time}` : ''}</span>
                <span className={`d-pill ${l.urgency === 'emergency' ? 'st-overdue' : 'st-lead'}`}>{l.urgency}</span>
              </a>
              {actions(l.phone, [l.address, l.city].filter(Boolean).join(', '))}
            </li>
          ))}</ul>
        </>
      )}

      {mgr && (!!owedInv.length || !!unpaidJobs.length) && (
        <>
          <h2 id="d-owed" className="d-h">Unpaid <span className="d-count owed">{owedTotal > 0 ? money(owedTotal) : unpaidJobs.length}</span></h2>
          <ul className="d-list">
            {owedInv.map(({ i, due }) => {
              const c = cust[i.customer_id];
              return (
                <li key={i.id} className="d-card is-owed">
                  <a className="d-main" href={`#/invoice/${i.id}`}>
                    <span className="d-time">#{i.number ?? ''}</span>
                    <span className="d-title">{customerName(c)}</span>
                    <span className="d-sub">{i.status === 'partial' ? 'Partly paid' : 'Sent'}{i.sent_at ? ` ${new Date(i.sent_at).toLocaleDateString()}` : ''}</span>
                    <span className="d-amount">{money(due)}</span>
                  </a>
                  {actions(c?.phone ?? '', '')}
                </li>
              );
            })}
          </ul>
          {!!unpaidJobs.length && <><h2 className="d-h sub">Finished jobs not marked paid ({unpaidJobs.length})</h2><ul className="d-list">{unpaidJobs.map(jobCard)}</ul></>}
        </>
      )}

      {mgr && (
        <a className="d-money" href="#/reports">
          <span>Collected in {now.toLocaleDateString(undefined, { month: 'long' })}</span>
          <b>{money(collected)}</b>
          <small>Open reports</small>
        </a>
      )}

      {mgr && now.getDate() <= 5 && (
        <a className="d-note" href="#/reports?monthly=1">
          <b>{new Date(now.getFullYear(), now.getMonth() - 1, 15).toLocaleDateString(undefined, { month: 'long' })} report is ready</b>
          <span>Revenue, jobs, leads by source and close rate for last month. Open it, or print it as a PDF.</span>
        </a>
      )}
      {!!fus.length && (
        <a className="d-note" href="#/followups">
          <b>{fus.length} follow-up{fus.length === 1 ? '' : 's'} to send today</b>
          <span>{Object.entries(fus.reduce<Record<string, number>>((m, f) => ({ ...m, [f.rule]: (m[f.rule] ?? 0) + 1 }), {})).map(([r, n]) => `${n} ${RULES[r as keyof typeof RULES].label.toLowerCase()}`).join(' · ')}</span>
        </a>
      )}
      {!!unscheduled.length && <><h2 className="d-h">Needs a time ({unscheduled.length})</h2><ul className="d-list">{unscheduled.map(jobCard)}</ul></>}
    </section>
  );
}
