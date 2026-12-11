import { useEffect, useState } from 'react';
import { invoiceSubtotal, invoiceTotal, markViewed, money, publicInvoice, type PublicInvoice } from '../lib/db';

/** What the customer sees from the invoice link: the invoice and a Pay button (QuickBooks). No login. */
export default function PublicInvoicePage({ token }: { token: string }) {
  const [inv, setInv] = useState<PublicInvoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  useEffect(() => { markViewed('invoice', token); publicInvoice(token).then((x) => { setInv(x); setLoading(false); }).catch((x) => { setErr(x.message); setLoading(false); }); }, [token]);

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
      {inv.status === 'paid' ? (
        <div className="card approved-box"><h2>✓ Paid</h2><p>Paid {inv.paid_at ? new Date(inv.paid_at).toLocaleDateString() : ''}. Thank you!</p></div>
      ) : inv.status === 'void' ? (
        <div className="card"><p>This invoice was canceled. Nothing is owed on it.</p></div>
      ) : inv.payment_link ? (
        <>
          <a className="btn paybtn noprint" href={inv.payment_link} target="_blank" rel="noopener">Pay {money(balance)} securely</a>
          <p className="hint noprint">Want to split it? On the payment page you can enter part of the amount, pay with one card, then open this link again and pay the rest with another card. You can also pay part in cash or check to our technician.</p>
        </>
      ) : (
        <p className="card">To pay, call or text {inv.company.phone}.</p>
      )}
      <p className="hint">Questions? Call or text {inv.company.phone} · {inv.company.email}. Financing is available through Optimus for qualified buyers.</p>
    </div>
  );
}
