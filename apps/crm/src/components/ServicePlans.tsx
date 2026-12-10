import { useState } from 'react';
import { get, money, save, type Customer, type Job, type ServicePlan } from '../lib/db';
import { go } from '../App';

/** Months between plan visits (2 visits a year → every 6 months). */
export const planInterval = (p: Pick<ServicePlan, 'visits_per_year'>) => Math.max(1, Math.round(12 / Math.max(1, p.visits_per_year || 1)));
export function addMonths(dateIso: string, months: number) { const d = new Date(dateIso + 'T12:00:00'); d.setMonth(d.getMonth() + months); return d.toISOString().slice(0, 10); }
/** After a plan visit is finished, move the plan's next due date forward. */
export async function advancePlan(planId: string, doneOn = new Date().toISOString().slice(0, 10)) {
  const p = await get<ServicePlan>('service_plans', planId);
  if (!p) return;
  const from = p.next_due && p.next_due > doneOn ? p.next_due : doneOn;
  await save('service_plans', { id: p.id, next_due: addMonths(from, planInterval(p)) });
}

const blank = (customerId: string): Partial<ServicePlan> => {
  const today = new Date().toISOString().slice(0, 10);
  return { customer_id: customerId, name: 'Comfort Club', visits_per_year: 2, price: null, billing: 'yearly', start_date: today, next_due: today, status: 'active', covers: 'Furnace + AC', notes: '' };
};

/** Comfort Club / maintenance plans on a customer: add, pause, schedule the next visit. */
export default function ServicePlans({ customerId, plans, reload }: { customerId: string; plans: ServicePlan[]; reload: () => void }) {
  const [draft, setDraft] = useState<Partial<ServicePlan> | null>(null);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await save('service_plans', { ...draft!, price: draft!.price === null || draft!.price === undefined || String(draft!.price) === '' ? null : Number(draft!.price) }); setDraft(null); reload(); }
    catch (x) { setErr((x as Error).message); }
  }
  async function scheduleVisit(p: ServicePlan) {
    try {
      const c = await get<Customer>('customers', customerId);
      const address = c ? [c.street, c.unit, c.city, c.zip].filter(Boolean).join(', ') : '';
      const j = await save<Partial<Job>>('jobs', { customer_id: customerId, title: `${p.name} visit${p.covers ? ': ' + p.covers : ''}`, job_type: 'maintenance', status: 'unscheduled', address, payment_status: 'unpaid', payment_link: '', plan_id: p.id, description: `Plan maintenance visit (${p.name}).` });
      go({ page: 'job', id: j.id });
    } catch (x) { setErr((x as Error).message); }
  }
  const setD = (k: keyof ServicePlan) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setDraft({ ...draft!, [k]: e.target.value });

  return (
    <div>
      {err && <p className="err" role="alert">{err}</p>}
      <ul className="list">
        {plans.map((p) => {
          const overdue = p.status === 'active' && p.next_due && p.next_due < new Date().toISOString().slice(0, 10);
          return (
            <li key={p.id} className="plan">
              <div>
                <strong>{p.name}</strong> <span className={`pill pl-${p.status}`}>{p.status}</span>
                <span className="hint"> {p.covers} · {p.visits_per_year} visit{p.visits_per_year === 1 ? '' : 's'}/year{p.price != null ? ` · ${money(Number(p.price))} ${p.billing}` : ''}</span>
                <br /><small className={overdue ? 'err' : 'hint'}>Next visit due: {p.next_due ? new Date(p.next_due + 'T12:00:00').toLocaleDateString() : '—'}{overdue ? ' (overdue)' : ''}</small>
              </div>
              <div className="row">
                {p.status === 'active' && <button className="small" onClick={() => scheduleVisit(p)}>Schedule visit</button>}
                <button className="ghost small" onClick={() => setDraft(p)}>Edit</button>
              </div>
            </li>
          );
        })}
        {!plans.length && <li className="empty">No plan yet. Members get regular tune-ups, and the Follow-ups page reminds you when a visit is due.</li>}
      </ul>
      {!draft && <button className="ghost" onClick={() => setDraft(blank(customerId))}>+ Add Comfort Club plan</button>}
      {draft && (
        <form className="grid plan-form" onSubmit={submit}>
          <label>Plan name<input value={draft.name ?? ''} onChange={setD('name')} /></label>
          <label>Covers<input value={draft.covers ?? ''} onChange={setD('covers')} placeholder="Furnace + AC, boiler…" /></label>
          <label>Visits per year<input type="number" min={1} max={12} value={draft.visits_per_year ?? 2} onChange={(e) => setDraft({ ...draft, visits_per_year: Number(e.target.value) || 1 })} /></label>
          <label>Price (optional)<input inputMode="decimal" value={draft.price ?? ''} onChange={setD('price')} placeholder="Set by the owner" /></label>
          <label>Billing<select value={draft.billing} onChange={setD('billing')}><option value="yearly">yearly</option><option value="monthly">monthly</option><option value="per-visit">per visit</option></select></label>
          <label>Start date<input type="date" value={draft.start_date ?? ''} onChange={setD('start_date')} /></label>
          <label>Next visit due<input type="date" value={draft.next_due ?? ''} onChange={setD('next_due')} /></label>
          <label>Status<select value={draft.status} onChange={setD('status')}><option>active</option><option>paused</option><option>canceled</option></select></label>
          <label className="wide">Notes<textarea rows={2} value={draft.notes ?? ''} onChange={setD('notes')} /></label>
          <div className="wide actions"><button>Save plan</button><button type="button" className="ghost" onClick={() => setDraft(null)}>Cancel</button></div>
        </form>
      )}
    </div>
  );
}
