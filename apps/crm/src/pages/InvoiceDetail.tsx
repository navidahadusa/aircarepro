import { ViewedLine } from '../components/NotificationBell';
import { useEffect, useState } from 'react';
import {
  copyText, customerName, DEMO, invoiceBalance, list, paidAmount, PAY_METHODS, recordPayment, remove, type InvoicePayment, type PayMethod, fill, get, qbo, type QboStatus, getSettings, invoiceLink, invoiceSubtotal, invoiceTotal, logActivity, mailLink, money, save, smsLink,
  type Customer, type Invoice, type InvoiceLine, type Job, type Settings, type Signature,
} from '../lib/db';
import { SignatureView } from '../components/Sign';
import { useMe } from '../App';
import { Help } from '../components/Help';
import { INV_LABEL } from './Invoices';


export default function InvoiceDetail({ id }: { id: string }) {
  const me = useMe();
  const [inv, setInv] = useState<Invoice | null>(null);
  const [sig, setSig] = useState<Signature | null>(null);
  const [cust, setCust] = useState<Customer | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [method, setMethod] = useState<PayMethod>('card');
  const [pays, setPays] = useState<InvoicePayment[]>([]);
  const [amount, setAmount] = useState('');
  const [ref, setRef] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [qb, setQb] = useState<QboStatus | null>(null);
  const [qbBusy, setQbBusy] = useState(false);

  // The customer's drawn signature (saved when they sign the invoice online)
  useEffect(() => {
    if (!id) return;
    list<Signature>('signatures', { eq: ['doc_id', id], order: 'signed_at' }).then((r) => setSig(r.find((x) => x.doc_type === 'invoice') ?? null)).catch(() => {});
  }, [id, inv?.signed_at]);
  useEffect(() => {
    get<Invoice>('invoices', id).then((i) => {
      setInv(i);
      if (i) { get<Customer>('customers', i.customer_id).then(setCust); if (i.job_id) get<Job>('jobs', i.job_id).then(setJob); }
    }).catch((x) => setErr(x.message));
    getSettings().then(setSettings);
    list<InvoicePayment>('invoice_payments', { eq: ['invoice_id', id], order: 'paid_at', ascending: true }).then(setPays).catch(() => {});
    if (!DEMO) qbo<QboStatus>('status').then(setQb).catch(() => setQb(null));
  }, [id]);
  if (!inv) return <p>{err || 'Loading…'}</p>;

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(''), 2000); };
  const editable = (inv.status === 'draft' || inv.status === 'sent') && !pays.length;
  const balance = invoiceBalance(inv, pays);
  const paid = paidAmount(pays);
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
  const needsLink = !inv?.payment_link && inv?.status !== 'paid';
  const noEmail = !!cust && !(cust.email ?? '').trim();
  /** Warn before sending an invoice the customer can't pay online yet. */
  const okToSend = (e?: { preventDefault: () => void }) => {
    if (!needsLink) return true;
    const why = noEmail ? 'This customer has no email, so QuickBooks has not made a Pay link.' : 'This invoice has no Pay link yet.';
    if (confirm(`${why} The customer will see the invoice but can't pay online. Send anyway?`)) return true;
    e?.preventDefault(); return false;
  };
  async function addPayment(full = false) {
    const amt = full ? balance : Number(amount);
    if (!(amt > 0)) { setErr('Enter the amount received.'); return; }
    if (amt > balance + 0.009 && !confirm(`That's more than the balance (${money(balance)}). Record it anyway?`)) return;
    setPayBusy(true); setErr('');
    try {
      if (inv!.status === 'draft') await persist({ status: 'sent', sent_at: new Date().toISOString() });
      const r = await recordPayment({ ...inv!, status: inv!.status === 'draft' ? 'sent' : inv!.status }, amt, method, ref, me?.id ?? null);
      setInv(r.invoice); setPays(r.payments); setAmount(''); setRef('');
      // keep QuickBooks' balance right: record the same payment on the QuickBooks invoice
      if (qb?.connected && inv!.qbo_id) await qbo('record_payment', { payment_id: r.payment.id }).catch((x) => setErr(`Saved in the CRM, but QuickBooks didn't record it: ${(x as Error).message}`));
      flash(r.invoice.status === 'paid' ? 'Paid in full' : `Payment recorded. Balance ${money(invoiceBalance(r.invoice, r.payments))}`);
    } catch (x) { setErr((x as Error).message); }
    setPayBusy(false);
  }
  async function deletePayment(p: InvoicePayment) {
    if (!confirm(`Remove the ${money(Number(p.amount))} ${PAY_METHODS[p.method].toLowerCase()} payment? Use this only for a mistake.`)) return;
    try {
      await remove('invoice_payments', p.id);
      const rest = pays.filter((x) => x.id !== p.id);
      const st: Invoice['status'] = paidAmount(rest) <= 0 ? 'sent' : invoiceBalance(inv!, rest) > 0 ? 'partial' : 'paid';
      await persist({ status: st, ...(st !== 'paid' ? { paid_at: null } : {}) }, 'Payment removed');
      if (inv!.job_id) await save('jobs', { id: inv!.job_id, payment_status: st === 'paid' ? 'paid' : 'invoiced' });
      setPays(rest);
    } catch (x) { setErr((x as Error).message); }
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
      <ViewedLine doc={inv} />
      {inv.signed_at
        ? <><p className="ok">✓ Signed online by {inv.signer_name} on {new Date(inv.signed_at).toLocaleString()}</p>{sig && <SignatureView s={sig} />}</>
        : inv.status !== 'draft' && inv.status !== 'void' && inv.status !== 'paid' && <p className="hint">Waiting for the customer to sign. The Pay button on their link shows after they sign.</p>}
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
          {noEmail && !inv.payment_link && (
            <div className="notice"><p><b>No email for this customer.</b> QuickBooks only makes a Pay link (card or bank) for invoices with an email. Add the email in <a href={`#/customer/${cust!.id}`}>{customerName(cust!)}</a>'s profile, then click {inv.qbo_id ? 'Update in QuickBooks' : 'Create in QuickBooks'} here.</p></div>
          )}
          <button onClick={toQuickBooks} disabled={qbBusy}>{qbBusy ? 'Working…' : inv.qbo_id ? 'Update in QuickBooks' : 'Create in QuickBooks + get Pay link'}</button>
        </div>
      )}
      {inv.status !== 'void' && (
        <div className="card noprint">
          <h2>Send</h2>
          <Help>The link opens the invoice for the customer, with a Pay button that goes to your QuickBooks payment page. Sending marks the invoice "Sent".</Help>
          {!inv.payment_link && inv.status !== 'paid' && (qb?.connected
            ? <div className="notice"><p><b>No Pay link yet.</b> {noEmail ? 'This customer has no email, and QuickBooks only makes a Pay link for invoices with one. Add the email in the customer’s profile, then create or update the invoice in QuickBooks.' : 'Create the invoice in QuickBooks first, then send it, so the customer gets a Pay button (card or bank).'}</p>
                <button onClick={toQuickBooks} disabled={qbBusy}>{qbBusy ? 'Working…' : inv.qbo_id ? 'Update in QuickBooks + get Pay link' : 'Create in QuickBooks + get Pay link'}</button></div>
            : <p className="notice">No QuickBooks payment link yet. The customer can still see the invoice; add the link so they can pay online.{noEmail ? ' This customer has no email: QuickBooks only makes an invoice Pay link when the invoice has one.' : ''}</p>)}
          <div className="row">
            {cust?.phone && <a className="btn" href={smsLink(cust.phone, text)} onClick={(e) => { if (okToSend(e)) markSent('text'); }}>Text invoice</a>}
            {cust?.email && <a className="btn ghost" href={mailLink(cust.email, `Invoice #${inv.number} from ${settings?.company_name ?? ''}`, text)} onClick={(e) => { if (okToSend(e)) markSent('email'); }}>Email invoice</a>}
            <button className="ghost" onClick={async () => { if (!okToSend()) return; copyText(link); await markSent('copy'); flash('Link copied'); }}>Copy link</button>
            <a className="btn ghost" href={link} target="_blank" rel="noopener" onClick={() => { if (inv.status === 'draft') persist({ status: 'sent', sent_at: new Date().toISOString() }); }}>Preview customer view</a>
          </div>
          <p className="hint">Message preview: {text}</p>
        </div>
      )}
      {inv.status !== 'void' && inv.status !== 'paid' && (
        <div className="card noprint">
          <h2>Take payment at the customer’s home</h2>
          <Help>Card payments go through QuickBooks, so card numbers never touch the CRM. When the payment goes through, this invoice is marked paid within a few minutes.</Help>
          {inv.payment_link ? (
            <>
              <p><b>Type in the card:</b> open the payment page on your phone and let the customer enter their card (or Apple Pay / Google Pay) themselves.</p>
              <div className="row"><a className="btn" href={inv.payment_link} target="_blank" rel="noopener">Open card payment page</a></div>
            </>
          ) : (
            <p className="notice">No QuickBooks payment page yet: create the invoice in QuickBooks above first (the customer needs an email on file).</p>
          )}
          <p><b>Tap to Pay:</b> in the QuickBooks app on your iPhone, open Menu → Sales → <b>Invoice payment</b>, pick {inv.qbo_doc_number || inv.qbo_id ? `invoice ${inv.qbo_doc_number || inv.qbo_id}` : 'this invoice'} for {cust ? customerName(cust) : 'the customer'}, and let the customer tap their card or phone. (One-time setup: QuickBooks app → Menu → gear → Tap to Pay on iPhone → Enable.)</p>
          <p className="hint">Cash, check or Zelle: record it under Payments on this page.</p>
        </div>
      )}

      <div className="card pay-card">
        <h2>Payments {inv.status === 'partial' && <span className="pill i-sent">partly paid</span>}</h2>
        <div className="totals">
          <span>Invoice total</span><b>{money(total)}</b>
          <span>Paid</span><b>{money(paid)}</b>
          <span>Balance due</span><b className="grand">{money(balance)}</b>
        </div>
        {!!pays.length && (
          <table className="lines small-table">
            <thead><tr><th>Date</th><th>Method</th><th className="num">Amount</th><th className="noprint" /></tr></thead>
            <tbody>{pays.map((p) => (
              <tr key={p.id}>
                <td>{new Date(p.paid_at).toLocaleDateString()}</td>
                <td>{PAY_METHODS[p.method] ?? p.method}{p.reference ? ` · ${p.reference}` : ''}</td>
                <td className="num">{money(Number(p.amount))}</td>
                <td className="noprint">{me?.role === 'admin' && <button className="link" onClick={() => deletePayment(p)} aria-label="Remove payment">✕</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {inv.status !== 'void' && balance > 0 && (
          <div className="noprint">
            <Help>Split it any way the customer wants: part cash and part card, two different cards, or a deposit now and the rest later. Record each payment as it comes in; the invoice shows the balance until it reaches zero. Payments made through the QuickBooks Pay link come in by themselves.</Help>
            <div className="pay-form">
              <label>Amount<input inputMode="decimal" placeholder={balance.toFixed(2)} value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /></label>
              <label>Method<select value={method} onChange={(e) => setMethod(e.target.value as PayMethod)}>{(Object.keys(PAY_METHODS) as PayMethod[]).filter((m) => m !== 'quickbooks').map((m) => <option key={m} value={m}>{PAY_METHODS[m]}</option>)}</select></label>
              <label>Reference (optional)<input placeholder={method === 'card' ? 'Last 4 digits' : method === 'check' ? 'Check number' : 'Note'} value={ref} onChange={(e) => setRef(e.target.value)} /></label>
            </div>
            <div className="row">
              <button onClick={() => addPayment(false)} disabled={payBusy || !amount}>Record payment</button>
              <button className="ghost" onClick={() => addPayment(true)} disabled={payBusy}>Paid in full ({money(balance)})</button>
              <button className="ghost small" onClick={() => setAmount((Math.round(balance * 50) / 100).toFixed(2))}>Half</button>
              {!pays.length && <button className="ghost" onClick={voidIt}>Void invoice</button>}
            </div>
          </div>
        )}
        {inv.status === 'paid' && <p className="approved-box">✓ Paid in full{inv.paid_at ? ` ${new Date(inv.paid_at).toLocaleDateString()}` : ''}.</p>}
      </div>
    </section>
  );
}
