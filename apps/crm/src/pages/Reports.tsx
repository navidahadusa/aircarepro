import { useEffect, useState } from 'react';
import {
  invoiceTotal, jobTotal, LEAD_SOURCES, list, money, paidByInvoice, type InvoicePayment,
  type Customer, type Estimate, type EstimateItem, type Invoice, type Job, type Lead, type ServicePlan, type Staff, type TimeEntry,
} from '../lib/db';
import { Help } from '../components/Help';
import { getSettings } from '../lib/db';
import { computeFollowUps, loadFollowUpData, RULES, type FollowUp, type Rule } from '../lib/followups';
import { hhmm, minutes } from '../components/TimeClock';

type Period = 'month' | 'last-month' | '30' | '90' | 'year';
const PERIODS: Record<Period, string> = { month: 'This month', 'last-month': 'Last month', '30': 'Last 30 days', '90': 'Last 90 days', year: 'This year' };
function range(p: Period): [Date, Date] {
  const now = new Date(), end = new Date(now.getTime() + 1);
  if (p === 'month') return [new Date(now.getFullYear(), now.getMonth(), 1), end];
  if (p === 'last-month') return [new Date(now.getFullYear(), now.getMonth() - 1, 1), new Date(now.getFullYear(), now.getMonth(), 1)];
  if (p === 'year') return [new Date(now.getFullYear(), 0, 1), end];
  return [new Date(now.getTime() - Number(p) * 86400000), end];
}
const SPEND_KEY = 'crm-ad-spend';

/** Bar for one value in a table row: single hue, magnitude only. The number is in the next cell. */
const Bar = ({ v, max, label }: { v: number; max: number; label: string }) => (
  <span className="bar-track" title={label}><span className="bar-fill" style={{ width: `${max ? Math.max(2, (v / max) * 100) : 0}%` }} /></span>
);

/** Sales and lead dashboard: revenue, close rate, leads and revenue by source, cost per lead, technician hours. */
const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = (k: string) => new Date(k + '-15T12:00:00').toLocaleDateString(undefined, { month: 'short', year: 'numeric' });

export default function Reports() {
  const [period, setPeriod] = useState<Period>(() => (/[?&]monthly=1/.test(location.hash) ? 'last-month' : 'month'));
  const printMonth = () => { setPeriod('last-month'); setTimeout(() => window.print(), 300); };
  const [d, setD] = useState<{ leads: Lead[]; jobs: Job[]; invoices: Invoice[]; estimates: Estimate[]; eItems: EstimateItem[]; customers: Customer[]; staff: Staff[]; time: TimeEntry[]; plans: ServicePlan[]; pays: InvoicePayment[] } | null>(null);
  const [spend, setSpend] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(SPEND_KEY) || '{}'); } catch { return {}; } });
  const [err, setErr] = useState('');
  const [fus, setFus] = useState<FollowUp[]>([]);

  useEffect(() => {
    Promise.all([
      list<Lead>('leads'), list<Job>('jobs'), list<Invoice>('invoices').catch(() => []), list<Estimate>('estimates'), list<EstimateItem>('estimate_items'),
      list<Customer>('customers'), list<Staff>('staff'), list<TimeEntry>('time_entries').catch(() => []), list<ServicePlan>('service_plans').catch(() => []), list<InvoicePayment>('invoice_payments').catch(() => [] as InvoicePayment[]),
    ]).then(([leads, jobs, invoices, estimates, eItems, customers, staff, time, plans, pays]) => setD({ leads, jobs, invoices, estimates, eItems, customers, staff, time, plans, pays }))
      .catch((x) => setErr(x.message));
  }, []);
  useEffect(() => { Promise.all([loadFollowUpData(), getSettings()]).then(([fd, st]) => setFus(computeFollowUps(fd, st))).catch(() => {}); }, []);
  useEffect(() => { try { localStorage.setItem(SPEND_KEY, JSON.stringify(spend)); } catch { /* ignore */ } }, [spend]);
  if (!d) return <p>{err || 'Loading…'}</p>;

  const [from, to] = range(period);
  const inP = (iso: string | null | undefined) => !!iso && new Date(iso) >= from && new Date(iso) < to;
  // Money collected = payments received in the period (cash, card, split, QuickBooks online),
  // plus invoices marked paid before payments were tracked one by one.
  const invById = Object.fromEntries(d.invoices.map((i) => [i.id, i]));
  const legacyPaid = (i: Invoice) => i.status === 'paid' && !d.pays.some((p) => p.invoice_id === i.id);
  const collectedIn = (inRange: (iso: string | null | undefined) => boolean) => {
    const m: Record<string, number> = {};
    for (const p of d.pays) if (inRange(p.paid_at)) m[p.invoice_id] = (m[p.invoice_id] ?? 0) + Number(p.amount);
    for (const i of d.invoices) if (legacyPaid(i) && inRange(i.paid_at)) m[i.id] = (m[i.id] ?? 0) + invoiceTotal(i);
    return m;
  };
  const collP = collectedIn(inP);
  const revenue = Object.values(collP).reduce((t, v) => t + v, 0);
  const paid = d.invoices.filter((i) => i.status === 'paid' && inP(i.paid_at));  // paid in full during the period
  const paidMap = paidByInvoice(d.invoices, d.pays);
  const balanceOf = (i: Invoice) => Math.max(0, invoiceTotal(i) - (paidMap[i.id] ?? 0));
  const invoiced = d.invoices.filter((i) => i.status !== 'void' && i.status !== 'draft' && inP(i.sent_at ?? i.created_at)).reduce((t, i) => t + invoiceTotal(i), 0);
  const owed = d.invoices.filter((i) => i.status === 'sent' || i.status === 'partial').reduce((t, i) => t + balanceOf(i), 0);
  const done = d.jobs.filter((j) => j.status === 'completed' && inP(j.completed_at));
  const avg = paid.length ? paid.reduce((t, i) => t + invoiceTotal(i), 0) / paid.length : 0;
  const sentEst = d.estimates.filter((e) => e.status !== 'draft' && inP(e.sent_at ?? e.created_at));
  const won = sentEst.filter((e) => e.status === 'approved');
  const estValue = (e: Estimate) => {
    const items = d.eItems.filter((i) => i.estimate_id === e.id);
    if (!e.options) return jobTotal(items);
    if (e.selected_option) return jobTotal(items.filter((i) => i.option === e.selected_option));
    const totals = (['good', 'better', 'best'] as const).map((o) => jobTotal(items.filter((i) => i.option === o))).filter((t) => t > 0);
    return totals.length ? Math.min(...totals) : 0;  // proposal not chosen yet: count its lowest option
  };
  const wonValue = won.reduce((t, e) => t + estValue(e), 0);
  const leadsP = d.leads.filter((l) => inP(l.created_at));

  // by source: leads from the Pipeline; revenue from paid invoices of customers whose "found us via" is that source
  const custSource = Object.fromEntries(d.customers.map((c) => [c.id, c.source || 'other']));
  const sources = Object.keys(LEAD_SOURCES).map((k) => {
    const ls = leadsP.filter((l) => l.source === k);
    const rev = Object.entries(collP).filter(([id]) => custSource[invById[id]?.customer_id ?? ''] === k).reduce((t, [, v]) => t + v, 0);
    const sp = Number(spend[k] || 0);
    return { k, label: LEAD_SOURCES[k as keyof typeof LEAD_SOURCES], leads: ls.length, won: ls.filter((l) => l.status === 'won' || l.status === 'booked').length, rev, spend: sp };
  }).filter((r) => r.leads || r.rev || r.spend).sort((a, b) => b.rev - a.rev || b.leads - a.leads);
  const maxRev = Math.max(0, ...sources.map((s) => s.rev)), maxLeads = Math.max(0, ...sources.map((s) => s.leads));

  const techRows = d.staff.filter((s) => s.active).map((s) => {
    const jobs = done.filter((j) => j.tech_id === s.id);
    const ids = new Set(jobs.map((j) => j.id));
    const rev = Object.entries(collP).filter(([id]) => { const j = invById[id]?.job_id; return !!j && ids.has(j); }).reduce((t, [, v]) => t + v, 0);
    const t = d.time.filter((e) => e.staff_id === s.id && inP(e.start_at));
    const q = d.estimates.filter((e) => e.status !== 'draft' && inP(e.sent_at ?? e.created_at) && e.created_by === s.id);
    return { s, quotes: q.length, wonQ: q.filter((e) => e.status === 'approved').length, jobs: jobs.length, rev, work: t.filter((e) => e.kind === 'work').reduce((m, e) => m + minutes(e), 0), drive: t.filter((e) => e.kind === 'travel').reduce((m, e) => m + minutes(e), 0) };
  }).filter((r) => r.jobs || r.work || r.drive || r.rev || r.quotes);
  const maxTech = Math.max(0, ...techRows.map((r) => r.rev));
  const activePlans = d.plans.filter((p) => p.status === 'active');
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  // Sales summary: quotes, wins, invoices, and what needs a follow-up now
  const quotes = d.estimates.filter((e) => e.status !== 'draft' && inP(e.sent_at ?? e.created_at));
  const wonP = d.estimates.filter((e) => e.status === 'approved' && inP(e.approved_at ?? e.created_at));
  const lostP = d.estimates.filter((e) => e.status === 'declined' && inP(e.approved_at ?? e.sent_at ?? e.created_at));
  const waiting = d.estimates.filter((e) => e.status === 'sent');
  const issued = d.invoices.filter((i) => i.status !== 'draft' && i.status !== 'void' && inP(i.sent_at ?? i.created_at));
  const unpaid = d.invoices.filter((i) => (i.status === 'sent' || i.status === 'partial') && balanceOf(i) > 0);
  const overdueNow = unpaid.filter((i) => i.due_date && new Date(i.due_date + 'T23:59:59') < new Date());
  const fuCount = (r: Rule) => fus.filter((f) => f.rule === r).length;
  const sumE = (a: Estimate[]) => a.reduce((t, e) => t + estValue(e), 0);
  const sumI = (a: Invoice[]) => a.reduce((t, i) => t + invoiceTotal(i), 0);
  const salesRows: { label: string; n: number; amount?: number; note?: string; href?: string }[] = [
    { label: 'Quotes given (estimates sent)', n: quotes.length, amount: sumE(quotes), href: '#/estimates' },
    { label: 'Won (customer approved)', n: wonP.length, amount: sumE(wonP), note: quotes.length ? `${Math.round((wonP.length / quotes.length) * 100)}% of quotes given` : '' },
    { label: 'Lost (declined)', n: lostP.length, amount: sumE(lostP) },
    { label: 'Waiting for an answer (now)', n: waiting.length, amount: sumE(waiting), note: `${fuCount('estimate_followup')} need a follow-up today`, href: '#/followups' },
    { label: 'Invoices issued', n: issued.length, amount: sumI(issued), href: '#/invoices' },
    { label: 'Invoices paid in full', n: paid.length, amount: paid.reduce((t, i) => t + invoiceTotal(i), 0) },
    { label: 'Money collected (all payments)', n: Object.keys(collP).length, amount: revenue, note: 'includes deposits and split payments' },
    { label: 'Unpaid balances (now)', n: unpaid.length, amount: unpaid.reduce((t, i) => t + balanceOf(i), 0), note: `${overdueNow.length} overdue · ${fuCount('invoice_reminder')} reminders due today`, href: '#/followups' },
    { label: 'New leads', n: leadsP.length, note: `${d.leads.filter((l) => l.status === 'new').length} not answered yet · ${fuCount('lead_new')} to reply today`, href: '#/leads' },
    { label: 'Leads booked or won', n: leadsP.filter((l) => l.status === 'booked' || l.status === 'won').length },
  ];

  // Month by month, last 12 months (calendar months, local time)
  const months = Array.from({ length: 12 }, (_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); return ym(d); });
  const inM = (iso: string | null | undefined, k: string) => !!iso && ym(new Date(iso)) === k;
  const monthly = months.map((k) => {
    const p = d.invoices.filter((i) => i.status === 'paid' && inM(i.paid_at, k));
    const coll = Object.values(collectedIn((iso) => inM(iso, k))).reduce((t, v) => t + v, 0);
    const se = d.estimates.filter((e) => e.status !== 'draft' && inM(e.sent_at ?? e.created_at, k));
    return {
      k, collected: coll, paidCount: p.length, avg: p.length ? p.reduce((t, i) => t + invoiceTotal(i), 0) / p.length : 0,
      invoiced: d.invoices.filter((i) => i.status !== 'void' && i.status !== 'draft' && inM(i.sent_at ?? i.created_at, k)).reduce((t, i) => t + invoiceTotal(i), 0),
      jobs: d.jobs.filter((j) => j.status === 'completed' && inM(j.completed_at, k)).length,
      leads: d.leads.filter((l) => inM(l.created_at, k)).length,
      customers: d.customers.filter((c) => inM(c.created_at, k)).length,
      est: se.length, won: se.filter((e) => e.status === 'approved').length,
    };
  });
  const maxColl = Math.max(0, ...monthly.map((m) => m.collected));

  return (
    <section>
      <p className="print-only">Monthly report · {PERIODS[period]} ({from.toLocaleDateString()} – {new Date(to.getTime() - 1).toLocaleDateString()}) · printed {new Date().toLocaleDateString()}</p>
      <div className="bar">
        <h1>Reports</h1>
        <div className="row">
        <button className="ghost noprint" onClick={printMonth}>Print last month's report</button>
        <select aria-label="Period" value={period} onChange={(e) => setPeriod(e.target.value as Period)} className="period noprint">
          {Object.entries(PERIODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        </div>
      </div>
      <Help>Sales and leads at a glance. Revenue counts invoices marked paid in the CRM; for your official books, use QuickBooks.</Help>
      {err && <p className="err" role="alert">{err}</p>}

      <div className="stats">
        <div className="stat good"><span>Collected</span><b>{money(revenue)}</b><small>{paid.length} paid invoices</small></div>
        <div className="stat"><span>Invoiced</span><b>{money(invoiced)}</b><small>sent in period</small></div>
        <div className="stat warn"><span>Owed now</span><b>{money(owed)}</b><small>all open invoices</small></div>
        <div className="stat"><span>Average ticket</span><b>{money(avg)}</b><small>per paid invoice</small></div>
        <div className="stat"><span>Jobs finished</span><b>{done.length}</b><small>{PERIODS[period].toLowerCase()}</small></div>
        <div className="stat"><span>Estimate close rate</span><b>{sentEst.length ? Math.round((won.length / sentEst.length) * 100) + '%' : '—'}</b><small>{won.length} of {sentEst.length} · {money(wonValue)} approved</small></div>
        <div className="stat"><span>New leads</span><b>{leadsP.length}</b><small>{leadsP.filter((l) => l.online).length} booked online</small></div>
        <div className="stat"><span>Comfort Club members</span><b>{activePlans.length}</b><small>{activePlans.filter((p) => p.next_due && p.next_due <= in30).length} visits due in 30 days</small></div>
      </div>

      <div className="card">
        <h2>Sales summary ({PERIODS[period].toLowerCase()})</h2>
        <Help>How many quotes went out, how many were won, invoices issued and paid, and what needs a follow-up right now. Rows marked "now" count everything open today, whatever the period.</Help>
        <div className="table-wrap">
          <table className="lines report">
            <thead><tr><th>What</th><th className="num">How many</th><th className="num">Amount</th><th>Notes</th></tr></thead>
            <tbody>
              {salesRows.map((r) => (
                <tr key={r.label}>
                  <td>{r.href ? <a href={r.href}>{r.label}</a> : r.label}</td>
                  <td className="num"><b>{r.n}</b></td>
                  <td className="num">{r.amount === undefined ? '' : money(r.amount)}</td>
                  <td className="hint">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!!fus.length && (
          <p className="fu-summary"><a className="btn small" href="#/followups">Follow-ups due today: {fus.length}</a> <span className="hint">{(Object.keys(RULES) as Rule[]).filter((r) => fuCount(r)).map((r) => `${fuCount(r)} ${RULES[r].label.toLowerCase()}`).join(' · ')}</span></p>
        )}
      </div>

      <div className="card">
        <h2>Leads and revenue by source ({PERIODS[period].toLowerCase()})</h2>
        <Help>Leads come from the Pipeline; revenue is paid invoices from customers whose "First found us via" is that source. Enter what you spent on each channel this period to see cost per lead and return. Spend is saved only on this device.</Help>
        <div className="table-wrap">
          <table className="lines report">
            <thead><tr><th>Source</th><th className="num">Leads</th><th className="barcol" aria-hidden /><th className="num">Booked / won</th><th className="num">Revenue</th><th className="barcol" aria-hidden /><th className="num">Spend</th><th className="num">Cost / lead</th><th className="num">Return</th></tr></thead>
            <tbody>
              {sources.map((r) => (
                <tr key={r.k}>
                  <td>{r.label}</td>
                  <td className="num">{r.leads}</td>
                  <td className="barcol"><Bar v={r.leads} max={maxLeads} label={`${r.label}: ${r.leads} leads`} /></td>
                  <td className="num">{r.won}</td>
                  <td className="num">{money(r.rev)}</td>
                  <td className="barcol"><Bar v={r.rev} max={maxRev} label={`${r.label}: ${money(r.rev)} revenue`} /></td>
                  <td className="num"><input className="spend" inputMode="decimal" aria-label={`${r.label} spend`} value={spend[r.k] ?? ''} onChange={(e) => setSpend({ ...spend, [r.k]: e.target.value })} placeholder="$" /></td>
                  <td className="num">{r.spend && r.leads ? money(r.spend / r.leads) : '—'}</td>
                  <td className="num">{r.spend ? `${(r.rev / r.spend).toFixed(1)}×` : '—'}</td>
                </tr>
              ))}
              {!sources.length && <tr><td colSpan={9} className="empty">No leads or revenue in this period yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <details className="add-source">
          <summary>Add spend for a source with no leads yet</summary>
          <div className="row">{Object.entries(LEAD_SOURCES).filter(([k]) => !sources.some((s) => s.k === k)).map(([k, v]) => (
            <label key={k}>{v}<input className="spend" inputMode="decimal" value={spend[k] ?? ''} onChange={(e) => setSpend({ ...spend, [k]: e.target.value })} placeholder="$" /></label>
          ))}</div>
        </details>
      </div>

      <div className="card">
        <h2>Month by month (last 12 months)</h2>
        <Help>Every month on one line, so you can compare. Collected = invoices marked paid that month (including payments QuickBooks reports back).</Help>
        <div className="table-wrap">
          <table className="lines report">
            <thead><tr><th>Month</th><th className="num">Collected</th><th className="barcol" aria-hidden /><th className="num">Invoiced</th><th className="num">Avg ticket</th><th className="num">Jobs done</th><th className="num">New leads</th><th className="num">New customers</th><th className="num">Estimates won</th></tr></thead>
            <tbody>
              {monthly.map((m) => (
                <tr key={m.k}>
                  <td>{monthLabel(m.k)}</td>
                  <td className="num">{money(m.collected)}</td>
                  <td className="barcol"><Bar v={m.collected} max={maxColl} label={`${monthLabel(m.k)}: ${money(m.collected)} collected`} /></td>
                  <td className="num">{money(m.invoiced)}</td>
                  <td className="num">{m.paidCount ? money(m.avg) : '—'}</td>
                  <td className="num">{m.jobs}</td>
                  <td className="num">{m.leads}</td>
                  <td className="num">{m.customers}</td>
                  <td className="num">{m.est ? `${m.won} of ${m.est}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Team ({PERIODS[period].toLowerCase()})</h2>
        <div className="table-wrap">
          <table className="lines report">
            <thead><tr><th>Person</th><th className="num">Quotes given</th><th className="num">Won</th><th className="num">Jobs finished</th><th className="num">Revenue</th><th className="barcol" aria-hidden /><th className="num">Work time</th><th className="num">Drive time</th></tr></thead>
            <tbody>
              {techRows.map((r) => (
                <tr key={r.s.id}><td>{r.s.full_name}</td><td className="num">{r.quotes}</td><td className="num">{r.wonQ}</td><td className="num">{r.jobs}</td><td className="num">{money(r.rev)}</td><td className="barcol"><Bar v={r.rev} max={maxTech} label={`${r.s.full_name}: ${money(r.rev)}`} /></td><td className="num">{hhmm(r.work)}</td><td className="num">{hhmm(r.drive)}</td></tr>
              ))}
              {!techRows.length && <tr><td colSpan={8} className="empty">No quotes, finished jobs or clocked time in this period.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
