import { useEffect, useState } from 'react';
import QuickBooksCard from '../components/QuickBooksCard';
import { bookingLink, getSettings, saveSettings, type Settings, copyText } from '../lib/db';

/* DRAFT starting text only. Not legal advice: the owner's attorney must review before use.
   Illinois: the Home Repair and Remodeling Act requires a written contract and the Attorney General's
   "Home Repair: Know Your Consumer Rights" pamphlet for many home repair jobs over $1,000 (attorney to confirm). */
const DRAFT = {
  terms_estimate:
    'This estimate is based on the conditions found at the time of the visit and is valid until the date shown. Prices include the parts and labor listed. If hidden conditions are found during the work (for example damaged venting, wiring, ductwork or code issues), we will explain them and give you a price before doing any extra work. Equipment carries the manufacturer\'s warranty; registration may be required. Permit fees, if required, are listed separately.',
  terms_authorization:
    'I am the owner of this property, or I am authorized by the owner, and I authorize CHICAGO AIRCARE PRO to perform the work listed above at the prices shown. No additional work will be done without my approval. I agree to pay the total when the work is completed unless other terms are written above. I understand that CHICAGO AIRCARE PRO is not responsible for pre-existing conditions in the property or its systems that were not caused by this work, and that older equipment and components may fail during normal testing and repair. I have been given the opportunity to ask questions about this work.',
  terms_completion:
    'I confirm that the work listed above was completed, the equipment was operating when the technician left, and the work area was left clean. I have received an explanation of the work performed. Any concern about this work should be reported to CHICAGO AIRCARE PRO promptly so we can inspect it.',
};

export default function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { getSettings().then(setS).catch((e) => setErr(e.message)); }, []);
  if (!s) return <p>{err || 'Loading…'}</p>;

  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setS({ ...s, [k]: e.target.value });
  const num = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: e.target.value.replace(/[^\d.]/g, '') });  // kept as typed, converted on save
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const NUMS = ['tax_rate', 'invoice_due_days', 'estimate_followup_days', 'invoice_reminder_days', 'review_delay_days', 'plan_notice_days', 'financing_min'] as const;
    const clean = { ...s! } as Settings; for (const k of NUMS) (clean as unknown as Record<string, number>)[k] = Number(s![k] ?? 0) || 0;
    if (s!.financing_min === undefined || String(s!.financing_min) === '') clean.financing_min = 2000;
    try { await saveSettings(clean); setSaved('Saved'); setTimeout(() => setSaved(''), 1500); } catch (x) { setErr((x as Error).message); }
  }
  const term = (k: keyof typeof DRAFT, label: string, help: string) => (
    <label className="wide">{label}<span className="hint">{help}</span>
      <textarea rows={5} value={s[k]} onChange={set(k)} />
      {!s[k] && <button type="button" className="ghost small" onClick={() => setS({ ...s, [k]: DRAFT[k] })}>Insert draft text</button>}
    </label>
  );

  return (
    <section>
      <div className="bar"><h1>Settings</h1><a className="btn ghost" href="#/import">Import from Housecall Pro</a></div>
      {err && <p className="err" role="alert">{err}</p>}
      <QuickBooksCard />
      <form onSubmit={submit}>
        <div className="card">
          <h2>Online booking links</h2>
          <p className="hint">Customers fill in a short form; each request appears in the Pipeline as a new online lead with its source. Put the website link on the site and the Google link in your Google Business Profile (Edit profile → Contact → Appointment link).</p>
          {[['website', 'Website'], ['gbp', 'Google Business Profile'], ['yelp', 'Yelp'], ['meta', 'Facebook / Instagram']].map(([src, label]) => (
            <div key={src} className="linkrow">
              <span>{label}</span>
              <input readOnly value={bookingLink(src)} onFocus={(e) => e.target.select()} aria-label={`${label} booking link`} />
              <button type="button" className="ghost small" onClick={() => copyText(bookingLink(src))}>Copy</button>
              <a className="btn ghost small" href={bookingLink(src)} target="_blank" rel="noopener">Open</a>
            </div>
          ))}
        </div>
        <div className="card grid">
          <h2 className="wide">Company (prints on estimates and signed documents)</h2>
          <label>Company name<input value={s.company_name} onChange={set('company_name')} /></label>
          <label>Phone<input value={s.company_phone} onChange={set('company_phone')} /></label>
          <label>Email<input value={s.company_email} onChange={set('company_email')} /></label>
          <label>License<input value={s.license} onChange={set('license')} /></label>
        </div>
        <div className="card grid">
          <h2 className="wide">Terms the customer signs</h2>
          <p className="notice wide">The draft text is a starting point, not legal advice. Have your attorney review it before you use it with customers. In Illinois, many home repair jobs over $1,000 also need a written contract and the Attorney General's "Home Repair: Know Your Consumer Rights" pamphlet; your attorney can confirm what applies.</p>
          {term('terms_estimate', 'Estimate terms', 'Shown on every estimate and when the customer approves it.')}
          {term('terms_authorization', 'Work authorization', 'The customer signs this before work starts.')}
          {term('terms_completion', 'Job completion', 'The customer signs this when the job is finished.')}
        </div>
        <div className="card grid">
          <h2 className="wide">Customer messages</h2>
          <p className="hint wide">Placeholders: {'{customer} {company} {tech} {date} {window} {number} {items} {total} {link}'}</p>
          <label className="wide">Appointment confirmation<textarea rows={2} value={s.msg_scheduled} onChange={set('msg_scheduled')} /></label>
          <label className="wide">On my way<textarea rows={2} value={s.msg_on_the_way} onChange={set('msg_on_the_way')} /></label>
          <label className="wide">Estimate<textarea rows={2} value={s.msg_estimate} onChange={set('msg_estimate')} /></label>
          <label className="wide">Invoice / payment<textarea rows={2} value={s.msg_invoice} onChange={set('msg_invoice')} /></label>
        </div>
        <div className="card grid">
          <h2 className="wide">Invoices</h2>
          <label>Sales tax % (0 if you don't charge it)<input inputMode="decimal" value={s.tax_rate ?? 0} onChange={num('tax_rate')} /></label>
          <label>Invoice due in (days, 0 = on receipt)<input inputMode="numeric" value={s.invoice_due_days ?? 0} onChange={num('invoice_due_days')} /></label>
        </div>
        <div className="card grid">
          <h2 className="wide">Zelle</h2>
          <p className="hint wide">Shown on the customer's invoice page after they sign, with the balance and the invoice number for the memo. Leave empty to hide it.</p>
          <label className="wide">Zelle email for the business account<span className="hint">The email that receives Zelle into the business checking account.</span><input type="email" value={s.zelle_handle ?? ''} onChange={set('zelle_handle')} placeholder="name@example.com" /></label>
        </div>
        <div className="card grid">
          <h2 className="wide">Financing (Wisetack)</h2>
          <p className="hint wide">Shown on the customer's invoice page when the balance is at or above the minimum. Leave the link empty to hide financing everywhere.</p>
          <label className="wide">Wisetack Prequal Link<span className="hint">Wisetack merchant portal → Account settings → Merchant information → copy the Prequal Link.</span><input type="url" value={s.financing_url ?? ''} onChange={set('financing_url')} placeholder="https://…" /></label>
          <label>Show on invoices from ($)<input inputMode="decimal" value={s.financing_min ?? 2000} onChange={num('financing_min')} /></label>
        </div>
        <div className="card grid">
          <h2 className="wide">Follow-ups (automations)</h2>
          <p className="hint wide">The Follow-ups page uses these to decide who to contact and what to say. Extra placeholders: {'{service} {plan}'}; {'{link}'} is the booking, estimate, invoice, review or portal link for that follow-up.</p>
          <label className="wide">Google review link<span className="hint">Google Business Profile → Ask for reviews → copy the link. Empty = your Google review link (g.page/r/CclD2bGyjAf7EBE).</span><input type="url" value={s.review_url ?? ''} onChange={set('review_url')} placeholder="https://g.page/r/…/review" /></label>
          <label>Estimate follow-up after (days)<input inputMode="numeric" value={s.estimate_followup_days ?? 2} onChange={num('estimate_followup_days')} /></label>
          <label>Payment reminder every (days)<input inputMode="numeric" value={s.invoice_reminder_days ?? 3} onChange={num('invoice_reminder_days')} /></label>
          <label>Ask for a review after (days)<input inputMode="numeric" value={s.review_delay_days ?? 0} onChange={num('review_delay_days')} /></label>
          <label>Plan visit reminder (days before due)<input inputMode="numeric" value={s.plan_notice_days ?? 30} onChange={num('plan_notice_days')} /></label>
          <label className="wide">Reply to a new lead<textarea rows={2} value={s.msg_lead_reply ?? ''} onChange={set('msg_lead_reply')} /></label>
          <label className="wide">Appointment reminder (day before)<textarea rows={2} value={s.msg_reminder ?? ''} onChange={set('msg_reminder')} /></label>
          <label className="wide">Estimate follow-up<textarea rows={2} value={s.msg_estimate_followup ?? ''} onChange={set('msg_estimate_followup')} /></label>
          <label className="wide">Payment reminder<textarea rows={2} value={s.msg_invoice_reminder ?? ''} onChange={set('msg_invoice_reminder')} /></label>
          <label className="wide">Review request<textarea rows={2} value={s.msg_review ?? ''} onChange={set('msg_review')} /></label>
          <label className="wide">Plan visit due<textarea rows={2} value={s.msg_plan_due ?? ''} onChange={set('msg_plan_due')} /></label>
        </div>
        <div className="actions sticky"><button>Save settings</button><span className="ok" aria-live="polite">{saved}</span></div>
      </form>
    </section>
  );
}
