import { useEffect, useState } from 'react';
import { customerName, getSettings, list, type Customer, type Job, type Lead } from '../lib/db';
import { computeFollowUps, loadFollowUpData, RULES, type FollowUp } from '../lib/followups';
import { isManager, useMe } from '../App';
import { Help } from '../components/Help';

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const STATUS: Record<Job['status'], string> = { unscheduled: 'Needs a time', scheduled: 'Scheduled', 'on-the-way': 'On the way', 'in-progress': 'Working', completed: 'Finished', canceled: 'Canceled' };

/** Home screen: today's jobs. Technicians see their own; office and admin see everyone's. */
export default function Today() {
  const me = useMe();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [cust, setCust] = useState<Record<string, Customer>>({});
  const [leads, setLeads] = useState<Lead[]>([]);
  const [err, setErr] = useState('');
  const [fus, setFus] = useState<FollowUp[]>([]);
  const [reviewUrl, setReviewUrl] = useState('');

  useEffect(() => {
    Promise.all([list<Job>('jobs', { order: 'scheduled_start', ascending: true }), list<Customer>('customers')])
      .then(([j, c]) => { setJobs(j); setCust(Object.fromEntries(c.map((x) => [x.id, x]))); })
      .catch((e) => setErr(e.message));
    if (isManager(me)) list<Lead>('leads', { order: 'created_at' }).then((l) => setLeads(l.filter((x) => x.status === 'new'))).catch(() => {});
    getSettings().then((st) => setReviewUrl(st?.review_url ?? '')).catch(() => {});
    if (isManager(me)) Promise.all([loadFollowUpData(), getSettings()]).then(([d, s]) => setFus(computeFollowUps(d, s))).catch(() => {});
  }, []);

  const now = new Date();
  const mine = (j: Job) => isManager(me) || j.tech_id === me?.id;
  const today = jobs.filter((j) => mine(j) && j.scheduled_start && sameDay(new Date(j.scheduled_start), now) && j.status !== 'canceled');
  const open = jobs.filter((j) => mine(j) && ['on-the-way', 'in-progress'].includes(j.status) && !today.includes(j));
  const unpaid = isManager(me) ? jobs.filter((j) => j.status === 'completed' && j.payment_status !== 'paid') : [];
  const unscheduled = isManager(me) ? jobs.filter((j) => j.status === 'unscheduled') : [];

  const card = (j: Job) => (
    <li key={j.id}><a href={`#/job/${j.id}`} className="jobcard">
      <b>{j.scheduled_start ? new Date(j.scheduled_start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '—'}</b>
      <span><strong>{j.title || 'Job'}</strong><br />{customerName(cust[j.customer_id])} · {j.address}</span>
      <small className={`pill s-${j.status}`}>{STATUS[j.status]}</small>
    </a></li>
  );

  return (
    <section>
      <div className="bar"><h1>Today</h1><span className="hint">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span></div>
      <Help>{isManager(me) ? 'Today\'s jobs for the whole team, plus jobs that need a time or a payment.' : 'Your jobs for today. Tap a job to call the customer, get directions, and move it forward step by step.'}</Help>
      {err && <p className="err" role="alert">{err}</p>}
      {!isManager(me) && (
        <details className="card tech-guide" open>
          <summary><b>How to run every job</b> (tap to hide)</summary>
          <ol>
            <li><b>On the way:</b> open the job and tap <b>2 · On my way</b> (the customer gets a text).</li>
            <li><b>Get the customer's email first</b>, inside the house, and add it to the customer. Don't leave without it: the invoice and the card payment page need it.</li>
            <li><b>Signatures at the start:</b> <b>3a · Illinois consumer rights</b> and <b>3b · Customer authorizes work</b>, before any work. Then tap <b>4 · Start job</b>.</li>
            <li><b>Photos of everything:</b> before, during and after, the old parts, the new parts and the data plate. Add them under Photos on the job.</li>
            <li><b>Data plate:</b> enter the brand, model and serial number of the equipment under Equipment.</li>
            <li><b>Do the work.</b> Add notes and the line items with the agreed price.</li>
            <li><b>Signature at the end:</b> tap <b>5 · Finish: customer confirms</b> and have the customer sign.</li>
            <li><b>Get paid before you leave.</b> Create the invoice, then:
              <ul>
                <li><b>Card:</b> on the invoice, tap <b>Open card payment page</b> and let the customer enter their card (or Apple Pay / Google Pay) on your phone.</li>
                <li><b>Cash, check or Zelle:</b> record it under Payments on the invoice.</li>
              </ul>
            </li>
            <li><b>Ask for a Google review</b> if the customer is happy: text them the review link{reviewUrl ? <>: <a href={reviewUrl} target="_blank" rel="noopener">{reviewUrl.replace(/^https?:\/\//, '')}</a></> : '.'}</li>
          </ol>
        </details>
      )}
      {isManager(me) && now.getDate() <= 5 && (
        <a className="card fu-banner month-banner" href="#/reports?monthly=1">
          <b>{new Date(now.getFullYear(), now.getMonth() - 1, 15).toLocaleDateString(undefined, { month: 'long' })} report is ready</b>
          <span>Revenue, jobs, leads by source and close rate for last month. Open it, or print it as a PDF.</span>
        </a>
      )}
      {!!fus.length && (
        <a className="card fu-banner" href="#/followups">
          <b>{fus.length} follow-up{fus.length === 1 ? '' : 's'} to send today</b>
          <span>{Object.entries(fus.reduce<Record<string, number>>((m, f) => ({ ...m, [f.rule]: (m[f.rule] ?? 0) + 1 }), {})).map(([r, n]) => `${n} ${RULES[r as keyof typeof RULES].label.toLowerCase()}`).join(' · ')}</span>
        </a>
      )}
      {!!leads.length && (
        <>
          <h2>New requests to call back ({leads.length})</h2>
          <ul className="list">{leads.map((l) => (
            <li key={l.id}><a href="#/leads" className="jobcard">
              <b>{l.online ? 'Online' : 'Lead'}</b>
              <span><strong>{l.name}</strong> · {l.service}<br />{[l.address, l.city].filter(Boolean).join(', ')}{l.preferred_time ? ` · wants ${l.preferred_time}` : ''}</span>
              <small className={`pill ${l.urgency === 'emergency' ? 's-canceled' : ''}`}>{l.urgency}</small>
            </a></li>
          ))}</ul>
        </>
      )}
      <h2>Jobs today</h2>
      <ul className="list">{today.map(card)}{!today.length && <li className="empty">No jobs scheduled today.</li>}</ul>
      {!!open.length && <><h2>Still open</h2><ul className="list">{open.map(card)}</ul></>}
      {!!unscheduled.length && <><h2>Needs a time ({unscheduled.length})</h2><ul className="list">{unscheduled.map(card)}</ul></>}
      {!!unpaid.length && <><h2>Finished, not paid ({unpaid.length})</h2><ul className="list">{unpaid.map(card)}</ul></>}
    </section>
  );
}
