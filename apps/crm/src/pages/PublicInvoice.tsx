import { useEffect, useState } from 'react';
import { invoiceSubtotal, invoiceTotal, markViewed, money, publicFinancing, publicInvoice, publicSignInvoice, type PublicInvoice } from '../lib/db';
import { SignaturePad } from '../components/Sign';

/** What the customer sees from the invoice link: the invoice and a Pay button (QuickBooks). No login. */
export default function PublicInvoicePage({ token }: { token: string }) {
  const [inv, setInv] = useState<PublicInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const [sig, setSig] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fin, setFin] = useState<{ url: string; min: number; zelle: string }>({ url: '', min: 2000, zelle: '' });
  const load = () => publicInvoice(token).then((x) => { setInv(x); setLoading(false); }).catch((x) => { setErr(x.message); setLoading(false); });
  useEffect(() => { markViewed('invoice', token); load(); publicFinancing().then(setFin).catch(() => {}); }, [token]);
  async function sign() {
    setErr(''); setBusy(true);
    try { await publicSignInvoice(token, name, sig!); await load(); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }

  if (loading) return <div className="public"><p>Loading…</p></div>;
  if (!inv) return <div className="public"><div className="card"><h1>Invoice not found</h1><p>This link may be wrong or no longer active. Please call us.</p>{err && <p className="err">{err}</p>}</div></div>;

  const total = invoiceTotal(inv), sub = invoiceSubtotal(inv);
  const paidSoFar = Math.round((inv.payments ?? []).reduce((t, p) => t + Number(p.amount), 0) * 100) / 100;
  const balance = inv.status === 'paid' ? 0 : Math.max(0, Math.round((total - paidSoFar) * 100) / 100);
  const addr = [inv.customer.street, inv.customer.unit, inv.customer.city, inv.customer.zip].filter(Boolean).join(', ');
  return (
    <div className="public">
      <header className="public-head">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width="48" height="48" />
        <div><strong>{inv.company.name}</strong><span>{inv.company.license}</span></div>
      </header>
      <div className="bar"><h1>Invoice #{inv.number}</h1><button className="ghost noprint" onClick={() => window.print()}>Print / PDF</button></div>
      <p className="lead">Hi {inv.customer.first_name}, thank you for choosing us. Here is your invoice.</p>
      <div className="card">
        <p className="hint">Bill to: {inv.customer.first_name} {inv.customer.last_name}{addr ? ` · ${addr}` : ''}<br />Date: {new Date(inv.created_at).toLocaleDateString()}{inv.due_date ? ` · Due: ${new Date(inv.due_date + 'T12:00:00').toLocaleDateString()}` : ''}</p>
        <table className="lines">
          <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Amount</th></tr></thead>
          <tbody>{inv.items.map((l, k) => (
            <tr key={k}><td><b>{l.name}</b>{l.description && <small className="desc">{l.description}</small>}</td><td className="num">{Number(l.qty)}</td><td className="num">{money(Number(l.unit_price))}</td><td className="num">{money(Number(l.qty) * Number(l.unit_price))}</td></tr>
          ))}</tbody>
        </table>
        <div className="totals">
          <span>Subtotal</span><b>{money(sub)}</b>
          {Number(inv.tax_rate) > 0 && <><span>Tax {Number(inv.tax_rate)}%</span><b>{money(total - sub)}</b></>}
          <span>Total</span><b className="grand">{money(total)}</b>
          {paidSoFar > 0 && <><span>Paid</span><b>−{money(paidSoFar)}</b><span>Balance due</span><b className="grand">{money(balance)}</b></>}
        </div>
        {!!inv.payments?.length && (
          <ul className="paid-list">{inv.payments.map((p, k) => <li key={k}>{new Date(p.paid_at).toLocaleDateString()} · {p.method === 'quickbooks' ? 'online' : p.method} · {money(Number(p.amount))}</li>)}</ul>
        )}
        {inv.notes && <p>{inv.notes}</p>}
      </div>
      {inv.status !== 'paid' && inv.status !== 'void' && !inv.signed_at ? (
        <div className="card noprint sign-box">
          <h2>Step 1: sign to confirm the work</h2>
          <p>Please review the invoice above, then sign below. After you sign, the Pay button appears.</p>
          {inv.terms && <p className="terms-print">{inv.terms}</p>}
          <label>Your full name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder={`${inv.customer.first_name} ${inv.customer.last_name}`.trim()} /></label>
          <SignaturePad onChange={setSig} />
          <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I confirm the work on this invoice was done and I agree to the terms above.</label>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="paybtn" disabled={busy || !sig || !agree || name.trim().length < 2} onClick={sign}>{busy ? 'Saving…' : 'Sign invoice'}</button>
        </div>
      ) : inv.status === 'paid' ? (
        <div className="card approved-box"><h2>✓ Paid</h2><p>Paid {inv.paid_at ? new Date(inv.paid_at).toLocaleDateString() : ''}. Thank you!</p></div>
      ) : inv.status === 'void' ? (
        <div className="card"><p>This invoice was canceled. Nothing is owed on it.</p></div>
      ) : inv.payment_link ? (
        <>
          <p className="ok">✓ Signed by {inv.signer_name ?? 'you'}{inv.signed_at ? ` on ${new Date(inv.signed_at).toLocaleDateString()}` : ''}. Thank you.</p>
          <a className="btn paybtn noprint" href={inv.payment_link} target="_blank" rel="noopener">Step 2: Pay {money(balance)} securely</a>
          <p className="hint noprint">Want to split it? On the payment page you can enter part of the amount, pay with one card, then open this link again and pay the rest with another card. You can also pay part in cash or check to our technician.</p>
        </>
      ) : (
        <><p className="ok">✓ Signed by {inv.signer_name ?? 'you'}. Thank you.</p><p className="card">To pay, call or text {inv.company.phone}.</p></>
      )}
      {fin.zelle && inv.signed_at && balance > 0 && inv.status !== 'paid' && inv.status !== 'void' && (
        <div className="card noprint">
          <h2>Prefer Zelle?</h2>
          <p>Send {money(balance)} with Zelle to <b>{fin.zelle}</b> and write <b>Invoice #{inv.number}</b> in the memo. We'll mark this invoice paid once it arrives.</p>
          <p className="hint">Please use this email, not a phone number, so the payment goes to the right account.</p>
        </div>
      )}
      {fin.url && balance >= fin.min && inv.status !== 'paid' && inv.status !== 'void' && (
        <div className="card finance noprint">
          <h2>Prefer monthly payments?</h2>
          <p>For invoices of {money(fin.min)} or more you can pay over time with Wisetack. Checking your options takes a few minutes and won't affect your credit score. Financing is subject to approval.</p>
          <a className="btn ghost" href={fin.url} target="_blank" rel="noopener">See monthly payment options</a>
          <p className="hint">Use {money(balance)} as the amount. If you're approved, we'll take care of the rest with you.</p>
        </div>
      )}
      <p className="hint">Questions? Call or text {inv.company.phone} · {inv.company.email}.</p>
    </div>
  );
}
