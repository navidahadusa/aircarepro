import { useEffect, useState } from 'react';
import {
  invoiceTotal, jobTotal, LEAD_SOURCES, list, money,
  type Customer, type Estimate, type EstimateItem, type Invoice, type Job, type Lead, type ServicePlan, type Staff, type TimeEntry,
} from '../lib/db';
import { Help } from '../components/Help';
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
export default function Reports() {
  const [period, setPeriod] = useState<Period>('month');
  const [d, setD] = useState<{ leads: Lead[]; jobs: Job[]; invoices: Invoice[]; estimates: Estimate[]; eItems: EstimateItem[]; customers: Customer[]; staff: Staff[]; time: TimeEntry[]; plans: ServicePlan[] } | null>(null);
  const [spend, setSpend] = useState<Record<string, string>>(() => { try { return JSON.parse(localStorage.getItem(SPEND_KEY) || '{}'); } catch { return {}; } });
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([
      list<Lead>('leads'), list<Job>('jobs'), list<Invoice>('invoices').catch(() => []), list<Estimate>('estimates'), list<EstimateItem>('estimate_items'),
      list<Customer>('customers'), list<Staff>('staff'), list<TimeEntry>('time_entries').catch(() => []), list<ServicePlan>('service_plans').catch(() => []),
    ]).then(([leads, jobs, invoices, estimates, eItems, customers, staff, time, plans]) => setD({ leads, jobs, invoices, estimates, eItems, customers, staff, time, plans }))
      .catch((x) => setErr(x.message));
  }, []);
  useEffect(() => { try { localStorage.setItem(SPEND_KEY, JSON.stringify(spend)); } catch { /* ignore */ } }, [spend]);
  if (!d) return <p>{err || 'Loading…'}</p>;

  const [from, to] = range(period);
  const inP = (iso: string | null | undefined) => !!iso && new Date(iso) >= from && new Date(iso) < to;
  const paid = d.invoices.filter((i) => i.status === 'paid' && inP(i.paid_at));
  const revenue = paid.reduce((t, i) => t + invoiceTotal(i), 0);
  const invoiced = d.invoices.filter((i) => i.status !== 'void' && i.status !== 'draft' && inP(i.sent_at ?? i.created_at)).reduce((t, i) => t + invoiceTotal(i), 0);
  const owed = d.invoices.filter((i) => i.status === 'sent').reduce((t, i) => t + invoiceTotal(i), 0);
  const done = d.jobs.filter((j) => j.status === 'completed' && inP(j.completed_at));
  const avg = paid.length ? revenue / paid.length : 0;
  const sentEst = d.estimates.filter((e) => e.status !== 'draft' && inP(e.sent_at ?? e.created_at));
  const won = sentEst.filter((e) => e.status === 'approved');
  const estValue = (e: Estimate) => jobTotal(d.eItems.filter((i) => i.estimate_id === e.id && (!e.options || !e.selected_option || i.option === e.selected_option)));
  const wonValue = won.reduce((t, e) => t + estValue(e), 0);
  const leadsP = d.leads.filter((l) => inP(l.created_at));

  // by source: leads from the Pipeline; revenue from paid invoices of customers whose "found us via" is that source
  const custSource = Object.fromEntries(d.customers.map((c) => [c.id, c.source || 'other']));
  const sources = Object.keys(LEAD_SOURCES).map((k) => {
    const ls = leadsP.filter((l) => l.source === k);
    const rev = paid.filter((i) => custSource[i.customer_id] === k).reduce((t, i) => t + invoiceTotal(i), 0);
    const sp = Number(spend[k] || 0);
    return { k, label: LEAD_SOURCES[k as keyof typeof LEAD_SOURCES], leads: ls.length, won: ls.filter((l) => l.status === 'won' || l.status === 'booked').length, rev, spend: sp };
  }).filter((r) => r.leads || r.rev || r.spend).sort((a, b) => b.rev - a.rev || b.leads - a.leads);
  const maxRev = Math.max(0, ...sources.map((s) => s.rev)), maxLeads = Math.max(0, ...sources.map((s) => s.leads));

  const techRows = d.staff.filter((s) => s.active).map((s) => {
    const jobs = done.filter((j) => j.tech_id === s.id);
    const ids = new Set(jobs.map((j) => j.id));
    const rev = paid.filter((i) => i.job_id && ids.has(i.job_id)).reduce((t, i) => t + invoiceTotal(i), 0);
    const t = d.time.filter((e) => e.staff_id === s.id && inP(e.start_at));
    return { s, jobs: jobs.length, rev, work: t.filter((e) => e.kind === 'work').reduce((m, e) => m + minutes(e), 0), drive: t.filter((e) => e.kind === 'travel').reduce((m, e) => m + minutes(e), 0) };
  }).filter((r) => r.jobs || r.work || r.drive || r.rev);
  const maxTech = Math.max(0, ...techRows.map((r) => r.rev));
  const activePlans = d.plans.filter((p) => p.status === 'active');
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  return (
    <section>
      <div className="bar">
        <h1>Reports</h1>
        <select aria-label="Period" value={period} onChange={(e) => setPeriod(e.target.value as Period)} className="period">
          {Object.entries(PERIODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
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
        <h2>Technicians ({PERIODS[period].toLowerCase()})</h2>
        <div className="table-wrap">
          <table className="lines report">
            <thead><tr><th>Technician</th><th className="num">Jobs finished</th><th className="num">Revenue</th><th className="barcol" aria-hidden /><th className="num">Work time</th><th className="num">Drive time</th></tr></thead>
            <tbody>
              {techRows.map((r) => (
                <tr key={r.s.id}><td>{r.s.full_name}</td><td className="num">{r.jobs}</td><td className="num">{money(r.rev)}</td><td className="barcol"><Bar v={r.rev} max={maxTech} label={`${r.s.full_name}: ${money(r.rev)}`} /></td><td className="num">{hhmm(r.work)}</td><td className="num">{hhmm(r.drive)}</td></tr>
              ))}
              {!techRows.length && <tr><td colSpan={6} className="empty">No finished jobs or clocked time in this period.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
