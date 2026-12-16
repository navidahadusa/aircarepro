/* Follow-up rules ("automations"): who needs a call, text or email today, and the message ready to send.
   Like GoHighLevel / Jobber automations, but the message goes out from your own phone or email with one tap,
   so there is no monthly texting service to pay for. Every send is logged on the customer's timeline. */
import {
  bookingLink, customerName, fill, invoiceLink, invoiceTotal, list, money, paidByInvoice, portalLink, publicLink,
  type Activity, type Customer, type Estimate, type Invoice, type InvoicePayment, type Job, type Lead, type ServicePlan, type Settings, type Staff,
} from './db';

export type Rule = 'lead_new' | 'reminder' | 'estimate_followup' | 'invoice_reminder' | 'review' | 'review_reminder' | 'plan_due';
export const RULES: Record<Rule, { label: string; why: string }> = {
  lead_new: { label: 'New lead: reply', why: 'New request that nobody has answered yet. The first company to reply usually gets the job.' },
  reminder: { label: 'Appointment tomorrow', why: 'A reminder the day before cuts no-shows.' },
  estimate_followup: { label: 'Estimate follow-up', why: 'Sent, but not approved yet.' },
  invoice_reminder: { label: 'Payment reminder', why: 'Invoice sent, not paid yet.' },
  review: { label: 'Ask for a review', why: 'Job finished. Happy customers rarely review unless you ask.' },
  review_reminder: { label: 'Review reminder', why: 'Asked 3 days ago. One friendly reminder, never more (no gifts or discounts: Google removes incentivized reviews).' },
  plan_due: { label: 'Plan visit due', why: 'Comfort Club visit coming up and nothing scheduled.' },
};

export interface FollowUp {
  key: string; rule: Rule; title: string; detail: string; message: string; subject: string;
  phone: string; email: string; customer_id: string | null; lead_id?: string; job_id?: string; estimate_id?: string; invoice_id?: string; plan_id?: string;
  href: string; dueSince: string;
}

const DAY = 86400000;
const days = (iso: string | null | undefined) => (iso ? (Date.now() - new Date(iso).getTime()) / DAY : Infinity);
const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) : '');
const fmtTime = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');
/** Owner rule 2026-12-16: one reminder 3 days after the review request. Google forbids any gift or discount for a review. */
export const REVIEW_REMINDER_DAYS = 3;
export const DEFAULT_REVIEW_REMINDER = 'Hi {customer}, it\'s {company} again. If you have 30 seconds, an honest Google review of the work {tech} did helps other homeowners find a crew they can trust: {link} Thank you!';
export const DEFAULT_REVIEW_URL = 'https://g.page/r/CclD2bGyjAf7EBE/review';  // owner's Google "Ask for reviews" link

export interface FollowUpData { payments?: InvoicePayment[]; leads: Lead[]; jobs: Job[]; estimates: Estimate[]; invoices: Invoice[]; plans: ServicePlan[]; activities: Activity[]; customers: Customer[]; staff: Staff[] }

export async function loadFollowUpData(): Promise<FollowUpData> {
  const [leads, jobs, estimates, invoices, plans, activities, customers, staff, payments] = await Promise.all([
    list<Lead>('leads'), list<Job>('jobs'), list<Estimate>('estimates'), list<Invoice>('invoices').catch(() => []),
    list<ServicePlan>('service_plans').catch(() => []), list<Activity>('activities', { order: 'created_at' }).catch(() => []),
    list<Customer>('customers'), list<Staff>('staff'), list<InvoicePayment>('invoice_payments').catch(() => [] as InvoicePayment[]),
  ]);
  return { leads, jobs, estimates, invoices, plans, activities, customers, staff, payments };
}

export function computeFollowUps(d: FollowUpData, s: Settings | null): FollowUp[] {
  const cust = Object.fromEntries(d.customers.map((c) => [c.id, c]));
  const staff = Object.fromEntries(d.staff.map((x) => [x.id, x]));
  const acts = (rule: Rule, field: keyof Activity, id: string) => d.activities.filter((a) => a.rule === rule && a[field] === id);
  const last = (a: Activity[]) => a.reduce<string | null>((m, x) => (!m || x.created_at > m ? x.created_at : m), null);
  const company = s?.company_name ?? '';
  const out: FollowUp[] = [];
  const base = (c: Customer | undefined) => ({ customer: c?.first_name || customerName(c) || 'there', company });

  // 1. New leads nobody has answered
  for (const l of d.leads) {
    if (l.status !== 'new' || acts('lead_new', 'lead_id', l.id).length) continue;
    out.push({
      key: `lead_new:${l.id}`, rule: 'lead_new', title: l.name || 'New lead', detail: `${l.service || 'Service request'}${l.city ? ' · ' + l.city : ''}${l.urgency === 'emergency' ? ' · EMERGENCY' : ''}`,
      message: fill(s?.msg_lead_reply ?? '', { customer: (l.name || '').split(' ')[0] || 'there', company, service: (l.service || 'your heating and cooling').toLowerCase(), link: bookingLink() }),
      subject: `Your request with ${company}`, phone: l.phone, email: l.email, customer_id: l.customer_id, lead_id: l.id, href: '#/leads', dueSince: l.created_at,
    });
  }
  // 2. Appointment reminders for tomorrow
  const tmr = new Date(); tmr.setDate(tmr.getDate() + 1); const tk = tmr.toDateString();
  for (const j of d.jobs) {
    if (!j.scheduled_start || new Date(j.scheduled_start).toDateString() !== tk || j.status !== 'scheduled' || acts('reminder', 'job_id', j.id).length) continue;
    const c = cust[j.customer_id];
    out.push({
      key: `reminder:${j.id}`, rule: 'reminder', title: customerName(c), detail: `${j.title} · ${fmtDate(j.scheduled_start)} ${fmtTime(j.scheduled_start)}`,
      message: fill(s?.msg_reminder ?? '', { ...base(c), date: fmtDate(j.scheduled_start), window: `${fmtTime(j.scheduled_start)}${j.scheduled_end ? ' and ' + fmtTime(j.scheduled_end) : ''}`, tech: staff[j.tech_id ?? '']?.full_name ?? '' }),
      subject: `Your appointment tomorrow with ${company}`, phone: c?.phone ?? '', email: c?.email ?? '', customer_id: j.customer_id, job_id: j.id, href: `#/job/${j.id}`, dueSince: j.scheduled_start,
    });
  }
  // 3. Estimates sent and not answered (up to 2 follow-ups)
  const eDays = Number(s?.estimate_followup_days ?? 2);
  for (const e of d.estimates) {
    if (e.status !== 'sent') continue;
    const done = acts('estimate_followup', 'estimate_id', e.id);
    const since = last(done) ?? e.sent_at ?? e.created_at;
    if (done.length >= 2 || days(since) < eDays) continue;
    const c = cust[e.customer_id];
    out.push({
      key: `estimate_followup:${e.id}`, rule: 'estimate_followup', title: customerName(c), detail: `Estimate #${e.number ?? ''} ${e.title ? '· ' + e.title : ''} · ${done.length ? 'follow-up ' + (done.length + 1) : 'first follow-up'}`,
      message: fill(s?.msg_estimate_followup ?? '', { ...base(c), number: String(e.number ?? ''), link: publicLink(e.public_token) }),
      subject: `Your estimate #${e.number ?? ''} from ${company}`, phone: c?.phone ?? '', email: c?.email ?? '', customer_id: e.customer_id, estimate_id: e.id, href: `#/estimate/${e.id}`, dueSince: since,
    });
  }
  // 4. Unpaid invoices (up to 3 reminders)
  const iDays = Number(s?.invoice_reminder_days ?? 3);
  const paidMap = paidByInvoice(d.invoices, d.payments ?? []);
  for (const i of d.invoices) {
    if (i.status !== 'sent' && i.status !== 'partial') continue;
    const due = Math.max(0, invoiceTotal(i) - (paidMap[i.id] ?? 0));
    if (due <= 0) continue;
    const done = acts('invoice_reminder', 'invoice_id', i.id);
    const since = last(done) ?? (i.due_date && new Date(i.due_date) > new Date(i.sent_at ?? i.created_at) ? i.due_date + 'T00:00:00' : i.sent_at ?? i.created_at);
    if (done.length >= 3 || days(since) < iDays) continue;
    const c = cust[i.customer_id];
    out.push({
      key: `invoice_reminder:${i.id}`, rule: 'invoice_reminder', title: customerName(c), detail: `Invoice #${i.number ?? ''} · ${money(due)} due${i.status === 'partial' ? ' (partly paid)' : ''} · reminder ${done.length + 1} of 3`,
      message: fill(s?.msg_invoice_reminder ?? '', { ...base(c), number: String(i.number ?? ''), total: money(due), link: invoiceLink(i.public_token) }),
      subject: `Invoice #${i.number ?? ''} from ${company}`, phone: c?.phone ?? '', email: c?.email ?? '', customer_id: i.customer_id, invoice_id: i.id, href: `#/invoice/${i.id}`, dueSince: since,
    });
  }
  // 5. Review requests after finished jobs (once per customer every 6 months)
  const rDelay = Number(s?.review_delay_days ?? 0);
  for (const j of d.jobs) {
    if (j.status !== 'completed' || !j.completed_at || days(j.completed_at) < rDelay || days(j.completed_at) > 30) continue;
    if (acts('review', 'job_id', j.id).length || d.activities.some((a) => a.rule === 'review' && a.customer_id === j.customer_id && days(a.created_at) < 180)) continue;
    const c = cust[j.customer_id];
    out.push({
      key: `review:${j.id}`, rule: 'review', title: customerName(c), detail: `${j.title} · finished ${new Date(j.completed_at).toLocaleDateString()}`,
      message: fill(s?.msg_review ?? '', { ...base(c), tech: staff[j.tech_id ?? '']?.full_name?.split(' ')[0] ?? 'our technician', link: s?.review_url || DEFAULT_REVIEW_URL }),
      subject: `Thank you from ${company}`, phone: c?.phone ?? '', email: c?.email ?? '', customer_id: j.customer_id, job_id: j.id, href: `#/job/${j.id}`, dueSince: j.completed_at,
    });
  }
  // 5b. One review reminder, 3 days after the request (only if the request was sent)
  for (const j of d.jobs) {
    if (j.status !== 'completed' || !j.completed_at || days(j.completed_at) > 30) continue;
    const asked = acts('review', 'job_id', j.id);
    if (!asked.length || acts('review_reminder', 'job_id', j.id).length) continue;
    const first = asked.map((a) => a.created_at).sort()[0];
    if (days(first) < REVIEW_REMINDER_DAYS) continue;
    const c = cust[j.customer_id];
    out.push({
      key: `review_reminder:${j.id}`, rule: 'review_reminder', title: customerName(c), detail: `${j.title} · review asked ${new Date(first).toLocaleDateString()}`,
      message: fill(DEFAULT_REVIEW_REMINDER, { ...base(c), tech: staff[j.tech_id ?? '']?.full_name?.split(' ')[0] ?? 'our technician', link: s?.review_url || DEFAULT_REVIEW_URL }),
      subject: `A quick favor from ${company}`, phone: c?.phone ?? '', email: c?.email ?? '', customer_id: j.customer_id, job_id: j.id, href: `#/job/${j.id}`, dueSince: first,
    });
  }
  // 6. Service plan visits coming due with nothing scheduled
  const pDays = Number(s?.plan_notice_days ?? 30);
  for (const p of d.plans) {
    if (p.status !== 'active' || !p.next_due) continue;
    const until = (new Date(p.next_due + 'T12:00:00').getTime() - Date.now()) / DAY;
    if (until > pDays) continue;
    if (d.jobs.some((j) => j.plan_id === p.id && !['completed', 'canceled'].includes(j.status))) continue;
    if (d.activities.some((a) => a.rule === 'plan_due' && a.plan_id === p.id && days(a.created_at) < 14)) continue;
    const c = cust[p.customer_id];
    out.push({
      key: `plan_due:${p.id}`, rule: 'plan_due', title: customerName(c), detail: `${p.name}${p.covers ? ' (' + p.covers + ')' : ''} · due ${new Date(p.next_due + 'T12:00:00').toLocaleDateString()}`,
      message: fill(s?.msg_plan_due ?? '', { ...base(c), plan: p.name, link: c?.portal_token ? portalLink(c.portal_token) : bookingLink() }),
      subject: `Time for your ${p.name} visit`, phone: c?.phone ?? '', email: c?.email ?? '', customer_id: p.customer_id, plan_id: p.id, href: `#/customer/${p.customer_id}`, dueSince: p.next_due,
    });
  }
  const order: Rule[] = ['lead_new', 'reminder', 'invoice_reminder', 'estimate_followup', 'plan_due', 'review', 'review_reminder'];
  return out.sort((a, b) => order.indexOf(a.rule) - order.indexOf(b.rule) || a.dueSince.localeCompare(b.dueSince));
}
