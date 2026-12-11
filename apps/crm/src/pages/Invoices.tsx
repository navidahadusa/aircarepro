import { useEffect, useState } from 'react';
import { customerName, DEMO, invoiceTotal, list, money, paidByInvoice, qbo, type Customer, type Invoice, type InvoicePayment } from '../lib/db';
import { Help } from '../components/Help';

export const INV_LABEL: Record<Invoice['status'], string> = { draft: 'Draft', sent: 'Sent', partial: 'Partly paid', paid: 'Paid', void: 'Void' };
const isOpen = (i: Invoice) => i.status === 'sent' || i.status === 'partial';
const overdue = (i: Invoice) => isOpen(i) && !!i.due_date && new Date(i.due_date + 'T23:59:59') < new Date();

/** All invoices: what's open, what's overdue, what's been paid. */
export default function Invoices() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [cust, setCust] = useState<Record<string, Customer>>({});
  const [filter, setFilter] = useState<'open' | 'overdue' | 'paid' | 'all'>('open');
  const [err, setErr] = useState('');
  const [qbNote, setQbNote] = useState('');
  const [pays, setPays] = useState<InvoicePayment[]>([]);

  const load = () => Promise.all([list<Invoice>('invoices', { order: 'created_at' }), list<Customer>('customers'), list<InvoicePayment>('invoice_payments').catch(() => [] as InvoicePayment[])])
    .then(([i, c, p]) => { setRows(i); setCust(Object.fromEntries(c.map((x) => [x.id, x]))); setPays(p); })
    .catch((x) => setErr(x.message));
  useEffect(() => {
    load();
    // QuickBooks: pick up payments made through the Pay now links (silently skipped when not connected)
    if (!DEMO) qbo<{ checked: number; paid: number }>('sync_payments').then((r) => { if (r.paid) { setQbNote(`${r.paid} invoice${r.paid === 1 ? '' : 's'} marked paid from QuickBooks.`); load(); } }).catch(() => {});
  }, []);

  const paidMap = paidByInvoice(rows, pays);
  const bal = (i: Invoice) => (i.status === 'void' ? 0 : Math.max(0, invoiceTotal(i) - (paidMap[i.id] ?? 0)));
  const open = rows.filter((r) => isOpen(r) || r.status === 'draft');
  const shown = filter === 'open' ? open : filter === 'overdue' ? rows.filter(overdue) : filter === 'paid' ? rows.filter((r) => r.status === 'paid') : rows;
  const sum = (a: Invoice[]) => a.reduce((t, i) => t + bal(i), 0);
  const month = new Date().toISOString().slice(0, 7);
  // collected this month = payments received this month (cash, card, split, QuickBooks), plus older invoices marked paid without payment rows
  const monthPays = pays.filter((p) => p.paid_at.startsWith(month));
  const legacy = rows.filter((r) => r.status === 'paid' && !pays.some((p) => p.invoice_id === r.id) && (r.paid_at ?? '').startsWith(month));
  const collected = monthPays.reduce((t, p) => t + Number(p.amount), 0) + legacy.reduce((t, i) => t + invoiceTotal(i), 0);

  return (
    <section>
      <div className="bar"><h1>Invoices</h1></div>
      <Help>Create an invoice from a finished job. Send the link by text or email; the customer sees the invoice and pays through your QuickBooks payment link.</Help>
      {err && <p className="err" role="alert">{err}</p>}
      {qbNote && <p className="ok" role="status">{qbNote}</p>}
      <div className="stats">
        <div className="stat"><span>Balance due</span><b>{money(sum(open))}</b><small>{open.length} invoices</small></div>
        <div className="stat warn"><span>Overdue</span><b>{money(sum(rows.filter(overdue)))}</b><small>{rows.filter(overdue).length} invoices</small></div>
        <div className="stat good"><span>Collected this month</span><b>{money(collected)}</b><small>{monthPays.length + legacy.length} payments</small></div>
      </div>
      <div className="row filters">
        {(['open', 'overdue', 'paid', 'all'] as const).map((s) => (
          <button key={s} className={filter === s ? 'small' : 'ghost small'} onClick={() => setFilter(s)}>{s[0].toUpperCase() + s.slice(1)}</button>
        ))}
      </div>
      <ul className="list">
        {shown.map((i) => (
          <li key={i.id}><a href={`#/invoice/${i.id}`}>
            <strong>#{i.number ?? '—'} · {customerName(cust[i.customer_id])}</strong>
            <span>{new Date(i.created_at).toLocaleDateString()} · {money(invoiceTotal(i))}{i.status === 'partial' ? ` · balance ${money(bal(i))}` : ''}{i.due_date ? ` · due ${new Date(i.due_date + 'T12:00:00').toLocaleDateString()}` : ''}</span>
            <small className={`pill i-${overdue(i) ? 'overdue' : i.status}`}>{overdue(i) ? 'Overdue' : INV_LABEL[i.status]}</small>
          </a></li>
        ))}
        {!shown.length && <li className="empty">No invoices here.</li>}
      </ul>
    </section>
  );
}
