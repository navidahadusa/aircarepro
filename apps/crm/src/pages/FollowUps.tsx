import { useEffect, useState } from 'react';
import { getSettings, logActivity, mailLink, save, smsLink, type Settings } from '../lib/db';
import { computeFollowUps, loadFollowUpData, RULES, type FollowUp, type Rule } from '../lib/followups';
import { useMe } from '../App';
import { Help } from '../components/Help';

/** Follow-ups: the automation inbox. Each card has the message ready; one tap sends it from your phone and logs it. */
export default function FollowUps() {
  const me = useMe();
  const [items, setItems] = useState<FollowUp[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [filter, setFilter] = useState<Rule | ''>('');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [edits, setEdits] = useState<Record<string, string>>({});

  const load = async () => {
    try { const [d, s] = await Promise.all([loadFollowUpData(), getSettings()]); setSettings(s); setItems(computeFollowUps(d, s)); }
    catch (x) { setErr((x as Error).message); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  async function done(f: FollowUp, kind: 'text' | 'email' | 'call' | 'followup', body: string) {
    try {
      await logActivity({ kind, rule: f.rule, body, customer_id: f.customer_id, lead_id: f.lead_id ?? null, job_id: f.job_id ?? null, estimate_id: f.estimate_id ?? null, invoice_id: f.invoice_id ?? null, plan_id: f.plan_id ?? null }, me?.id);
      if (f.rule === 'lead_new' && f.lead_id && kind !== 'followup') await save('leads', { id: f.lead_id, status: 'contacted' });
      setItems((xs) => xs.filter((x) => x.key !== f.key));
    } catch (x) { setErr((x as Error).message); }
  }

  const counts = items.reduce<Record<string, number>>((m, f) => ({ ...m, [f.rule]: (m[f.rule] ?? 0) + 1 }), {});
  const shown = filter ? items.filter((f) => f.rule === filter) : items;

  return (
    <section>
      <div className="bar"><h1>Follow-ups</h1><button className="ghost small" onClick={() => { setLoading(true); load(); }}>Refresh</button></div>
      <Help>Your automations. The CRM watches leads, appointments, estimates, invoices, finished jobs and Comfort Club plans, and lists who to contact today with the message ready. Tap Text or Email: your phone opens with the message, you hit send, and it's logged on the customer's timeline.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="row filters">
        <button className={!filter ? 'small' : 'ghost small'} onClick={() => setFilter('')}>All ({items.length})</button>
        {(Object.keys(RULES) as Rule[]).map((r) => (
          <button key={r} className={filter === r ? 'small' : 'ghost small'} onClick={() => setFilter(r)} disabled={!counts[r]}>{RULES[r].label} ({counts[r] ?? 0})</button>
        ))}
      </div>
      {loading && <p>Loading…</p>}
      {!loading && !shown.length && <p className="card empty">All caught up. Nothing to follow up on right now.</p>}
      <ul className="fu-list">
        {shown.map((f) => {
          const text = edits[f.key] ?? f.message;
          return (
            <li key={f.key} className={`card fu fu-${f.rule}`}>
              <div className="fu-head">
                <span className={`pill r-${f.rule}`}>{RULES[f.rule].label}</span>
                <a href={f.href}><strong>{f.title}</strong></a>
                <span className="hint">{f.detail}</span>
              </div>
              <p className="hint">{RULES[f.rule].why}</p>
              <label>Message<textarea rows={3} value={text} onChange={(e) => setEdits({ ...edits, [f.key]: e.target.value })} /></label>
              <div className="row">
                {f.phone && <a className="btn" href={smsLink(f.phone, text)} onClick={() => done(f, 'text', text)}>Text</a>}
                {f.email && <a className="btn ghost" href={mailLink(f.email, f.subject, text)} onClick={() => done(f, 'email', text)}>Email</a>}
                {f.phone && <a className="btn ghost" href={`tel:${f.phone}`} onClick={() => done(f, 'call', `Called about: ${RULES[f.rule].label}`)}>Call</a>}
                <button className="ghost" onClick={() => done(f, 'followup', `Marked done without sending (${RULES[f.rule].label})`)}>Done / skip</button>
                {!f.phone && !f.email && <span className="hint">No phone or email on file.</span>}
              </div>
            </li>
          );
        })}
      </ul>
      {settings && !settings.review_url && <p className="hint">Review link: using the website's review page. To send people straight to Google, paste your Google review link in Settings.</p>}
    </section>
  );
}
