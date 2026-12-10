import { useEffect, useState } from 'react';
import {
  copyText, customerName, DEMO, fill, get, qbo, type QboStatus, getSettings, invoiceLink, invoiceSubtotal, invoiceTotal, logActivity, mailLink, money, save, smsLink,
  type Customer, type Invoice, type InvoiceLine, type Job, type Settings,
} from '../lib/db';
import { useMe } from '../App';
import { Help } from '../components/Help';
import { INV_LABEL } from './Invoices';

const METHODS = ['card', 'check', 'cash', 'financing', 'other'];

export default function InvoiceDetail({ id }: { id: string }) {
  const me = useMe();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [cust, setCust] = useState<Customer | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [method, setMethod] = useState('card');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [qb, setQb] = useState<QboStatus | null>(null);
  const [qbBusy, setQbBusy] = useState(false);

  useEffect(() => {
    get<Invoice>('invoices', id).then((i) => {
      setInv(i);
      if (i) { get<Customer>('customers', i.customer_id).then(setCust); if (i.job_id) get<Job>('jobs', i.job_id).then(setJob); }
    }).catch((x) => setErr(x.message));
    getSettings().then(setSettings);
    if (!DEMO) qbo<QboStatus>('status').then(setQb).catch(() => setQb(null));
  }, [id]);
  if (!inv) return <p>{err || 'Loading…'}</p>;

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2000); };
  const editable = inv.status === 'draft' || inv.status === 'sent';
  const link = invoiceLink(inv.public_token);
  const total = invoiceTotal(inv);
  const vars = { customer: cust?.first_name || customerName(cust), company: settings?.company_name ?? '', number: String(inv.number ?? ''), total: money(total), link };
  const text = fill(settings?.msg_invoice ?? '', vars);

  async function persist(patch: Partial<Invoice>, note?: string) {
    if (patch.items) patch = { ...patch, items: patch.items.map((l) => ({ ...l, qty: Number(l.qty) || 0, unit_price: Number(l.unit_price) || 0 })) };
    if (patch.tax_rate !== undefined) patch = { ...patch, tax_rate: Number(patch.tax_rate) || 0 };
    try { const out = await save<Partial<Invoice>>('invoices', { id: inv!.id, ...patch }) as Invoice; setInv({ ...inv!, ...out }); if (note) flash(note); return out; }
    catch (x) { setErr((x as Error).message); }
  }
  const setLine = (k: number, patch: Partial<InvoiceLine>) => setInv({ ...inv, items: inv.items.map((l, i) => (i === k ? { ...l, ...patch } : l)) });
  async function markSent(kind: 'text' | 'email' | 'copy') {
    const fields = { items: inv!.items, due_date: inv!.due_date, tax_rate: inv!.tax_rate, payment_link: inv!.payment_link, notes: inv!.notes };
    await persist(inv!.status === 'draft' ? { ...fields, status: 'sent', sent_at: new Date().toISOString() } : fields);
    await logActivity({ kind: kind === 'email' ? 'email' : 'text', customer_id: inv!.customer_id, invoice_id: inv!.id, job_id: inv!.job_id, rule: 'invoice_sent', body: `Invoice #${inv!.number} sent (${money(total)})` }, me?.id);
    if (job && job.payment_status === 'unpaid') await save('jobs', { id: job.id, payment_status: 'invoiced' });
  }
  async function markPaid() {
    const now = new Date().toISOString();
    await persist({ status: 'paid', paid_at: now, paid_method: method }, 'Marked paid');
    if (job) await save('jobs', { id: job.id, payment_status: 'paid', paid_at: now });
    await logActivity({ kind: 'system', customer_id: inv!.customer_id, invoice_id: inv!.id, job_id: inv!.job_id, body: `Invoice #${inv!.number} paid (${method}, ${money(total)})` }, me?.id);
  }
  async function toQuickBooks() {
    setQbBusy(true); setErr('');
    try {
      await persist({ items: inv!.items, due_date: inv!.due_date, tax_rate: inv!.tax_rate, notes: inv!.notes });
      const r = await qbo<{ link: string; doc_number: string; note: string }>('push_invoice', { invoice_id: inv!.id });
      const fresh = await get<Invoice>('invoices', inv!.id); if (fresh) setInv(fresh);
      flash(r.link ? `In QuickBooks as #${r.doc_number}; Pay link added` : `In QuickBooks as #${r.doc_number}`);
      if (r.note) setErr(r.note);
    } catch (x) { setErr((x as Error).message); }
    setQbBusy(false);
  }
  async function voidIt() {
    if (!confirm('Void this invoice? It stays on record but no longer counts as owed.')) return;
    await persist({ status: 'void' }, 'Voided');
  }

  return (
    <section className="doc-page">
      <div className="bar">
        <h1>Invoice #{inv.number ?? '—'} <span className={`pill i-${inv.status}`}>{INV_LABEL[inv.status]}</span></h1>
        <div className="row noprint">
          {cust && <a className="btn ghost" href={`#/customer/${cust.id}`}>{customerName(cust)}</a>}
          {job && <a className="btn ghost" href={`#/job/${job.id}`}>Job {job.number ? '#' + job.number : ''}</a>}
          <button className="ghost" onClick={() => window.print()}>Print / PDF</button>
        </div>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <span className="ok toast" aria-live="polite">{msg}</span>
      <p className="print-only">{settings?.company_name} · {settings?.company_phone} · {settings?.license}<br />Bill to: {customerName(cust)} · {[cust?.street, cust?.unit, cust?.city, cust?.zip].filter(Boolean).join(', ')}</p>

      <div className="card">
        <h2>Items</h2>
        <Help>Copied from the job. Change anything before you send it.</Help>
        <table className="lines">
          <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Amount</th>{editable && <th className="noprint" />}</tr></thead>
          <tbody>
            {inv.items.map((l, k) => (
              <tr key={k}>
                <td>{editable ? <input aria-label="Item" value={l.name} onChange={(e) => setLine(k, { name: e.target.value })} /> : <><b>{l.name}</b>{l.description && <small className="desc">{l.description}</small>}</>}</td>
                <td className="num">{editable ? <input aria-label="Quantity" inputMode="decimal" value={l.qty} onChange={(e) => setLine(k, { qty: e.target.value.replace(/[^\d.]/g, '') as unknown as number })} /> : Number(l.qty)}</td>
                <td className="num">{editable ? <input aria-label="Price" inputMode="decimal" value={l.unit_price} onChange={(e) => setLine(k, { unit_price: e.target.value.replace(/[^\d.-]/g, '') as unknown as number })} /> : money(Number(l.unit_price))}</td>
                <td className="num">{money(Number(l.qty) * Number(l.unit_price))}</td>
                {editable && <td className="noprint"><button className="link" onClick={() => setInv({ ...inv, items: inv.items.filter((_, i) => i !== k) })} aria-label="Remove line">✕</button></td>}
              </tr>
            ))}
          </tbody>
        </table>
        {editable && <button className="ghost small noprint" onClick={() => setInv({ ...inv, items: [...inv.items, { name: '', description: '', qty: 1, unit_price: 0 }] })}>+ Add line</button>}
        <div className="totals">
          <span>Subtotal</span><b>{money(invoiceSubtotal(inv))}</b>
          {Number(inv.tax_rate) > 0 && <><span>Tax {Number(inv.tax_rate)}%</span><b>{money(total - invoiceSubtotal(inv))}</b></>}
          <span>Total</span><b className="grand">{money(total)}</b>
        </div>
      </div>

      <div className="card grid noprint">
        <h2 className="wide">Details</h2>
        <label>Due date<input type="date" value={inv.due_date ?? ''} disabled={!editable} onChange={(e) => setInv({ ...inv, due_date: e.target.value || null })} /></label>
        <label>Tax %<input inputMode="decimal" value={inv.tax_rate} disabled={!editable} onChange={(e) => setInv({ ...inv, tax_rate: e.target.value.replace(/[^\d.]/g, '') as unknown as number })} /></label>
        <label className="wide">QuickBooks payment link
          <input type="url" placeholder="Paste the link from QuickBooks (Invoice → Share link, or Payment links)" value={inv.payment_link} disabled={!editable} onChange={(e) => setInv({ ...inv, payment_link: e.target.value })} />
        </label>
        <label className="wide">Note to the customer<textarea rows={2} value={inv.notes} disabled={!editable} onChange={(e) => setInv({ ...inv, notes: e.target.value })} /></label>
        {editable && <div className="wide actions"><button onClick={() => persist({ items: inv.items, due_date: inv.due_date, tax_rate: inv.tax_rate, payment_link: inv.payment_link, notes: inv.notes }, 'Saved')}>Save invoice</button></div>}
      </div>

      {qb?.connected && inv.status !== 'void' && inv.status !== 'paid' && (
        <div className="card noprint qb">
          <h2>QuickBooks {inv.qbo_id && <span className="pill pl-active">#{inv.qbo_doc_number || inv.qbo_id}</span>}</h2>
          <Help>{inv.qbo_id ? 'This invoice is in QuickBooks. If you changed lines or the due date, update it before sending.' : 'Step 1: create this invoice in QuickBooks. Its Pay now link (card or bank) is added here automatically. Step 2: send it below.'}</Help>
          <button onClick={toQuickBooks} disabled={qbBusy}>{qbBusy ? 'Working…' : inv.qbo_id ? 'Update in QuickBooks' : 'Create in QuickBooks + get Pay link'}</button>
        </div>
      )}
      {inv.status !== 'void' && (
        <div className="card noprint">
          <h2>Send</h2>
          <Help>The link opens the invoice for the customer, with a Pay button that goes to your QuickBooks payment page. Sending marks the invoice "Sent".</Help>
          {!inv.payment_link && inv.status !== 'paid' && <p className="notice">No QuickBooks payment link yet. The customer can still see the invoice; add the link so they can pay online.</p>}
          <div className="row">
            {cust?.phone && <a className="btn" href={smsLink(cust.phone, text)} onClick={() => markSent('text')}>Text invoice</a>}
            {cust?.email && <a className="btn ghost" href={mailLink(cust.email, `Invoice #${inv.number} from ${settings?.company_name ?? ''}`, text)} onClick={() => markSent('email')}>Email invoice</a>}
            <button className="ghost" onClick={async () => { copyText(link); await markSent('copy'); flash('Link copied'); }}>Copy link</button>
            <a className="btn ghost" href={link} target="_blank" rel="noopener" onClick={() => { if (inv.status === 'draft') persist({ status: 'sent', sent_at: new Date().toISOString() }); }}>Preview customer view</a>
          </div>
          <p className="hint">Message preview: {text}</p>
        </div>
      )}

      {(inv.status === 'sent' || inv.status === 'draft') && (
        <div className="card noprint">
          <h2>Payment received?</h2>
          <div className="row">
            <label>Paid by<select value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></label>
            <button onClick={markPaid}>Mark paid</button>
            <button className="ghost" onClick={voidIt}>Void</button>
          </div>
        </div>
      )}
      {inv.status === 'paid' && <p className="card approved-box">✓ Paid {inv.paid_at ? new Date(inv.paid_at).toLocaleDateString() : ''}{inv.paid_method ? ` by ${inv.paid_method}` : ''}.</p>}
    </section>
  );
}
