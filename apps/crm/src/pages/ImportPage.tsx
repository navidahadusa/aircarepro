import { useState } from 'react';
import { createInvoice, list, save, type Customer, type Job } from '../lib/db';
import { digits, guessColumn, money, parseCsv, parseDate } from '../lib/csv';
import { Help } from '../components/Help';
import { useMe } from '../App';

type Kind = 'customers' | 'jobs';
type Field = { key: string; label: string; guess: string[]; required?: boolean };

/* Header names seen in Housecall Pro, Jobber and spreadsheet exports. The owner can fix any guess before importing. */
const FIELDS: Record<Kind, Field[]> = {
  customers: [
    { key: 'first', label: 'First name', guess: ['first name', 'firstname', 'customer first name'] },
    { key: 'last', label: 'Last name', guess: ['last name', 'lastname', 'customer last name'] },
    { key: 'full', label: 'Full name (if no first/last)', guess: ['display name', 'customer name', 'full name', 'name'] },
    { key: 'company', label: 'Company', guess: ['company', 'company name', 'business'] },
    { key: 'phone', label: 'Phone', guess: ['mobile phone', 'mobile', 'cell', 'phone number', 'phone', 'home phone', 'work phone'] },
    { key: 'email', label: 'Email', guess: ['email', 'email address', 'e-mail'] },
    { key: 'street', label: 'Street', guess: ['street', 'address', 'address 1', 'street address', 'service address'] },
    { key: 'unit', label: 'Unit', guess: ['street line 2', 'address 2', 'unit', 'apt', 'suite'] },
    { key: 'city', label: 'City', guess: ['city'] },
    { key: 'state', label: 'State', guess: ['state', 'province'] },
    { key: 'zip', label: 'ZIP', guess: ['zip', 'zip code', 'postal code', 'postal'] },
    { key: 'notes', label: 'Notes', guess: ['notes', 'customer notes', 'note'] },
    { key: 'tags', label: 'Tags', guess: ['tags', 'tag'] },
    { key: 'source', label: 'Lead source', guess: ['lead source', 'source'] },
  ],
  jobs: [
    { key: 'customer', label: 'Customer name', guess: ['customer name', 'customer', 'display name', 'name', 'client'], required: true },
    { key: 'phone', label: 'Customer phone (helps matching)', guess: ['mobile phone', 'customer phone', 'phone'] },
    { key: 'email', label: 'Customer email (helps matching)', guess: ['customer email', 'email'] },
    { key: 'number', label: 'Job / invoice number', guess: ['job #', 'job number', 'job id', 'invoice #', 'invoice number', 'number'] },
    { key: 'title', label: 'Description / title', guess: ['description', 'job description', 'title', 'line items', 'service', 'job type'] },
    { key: 'date', label: 'Date', guess: ['completed at', 'completed date', 'finished at', 'scheduled start', 'scheduled date', 'job date', 'date', 'created at'] },
    { key: 'status', label: 'Status', guess: ['job status', 'work status', 'status'] },
    { key: 'total', label: 'Total amount', guess: ['total amount', 'job amount', 'total', 'amount', 'invoice total', 'revenue'] },
    { key: 'paid', label: 'Paid? / amount paid', guess: ['paid', 'amount paid', 'payment status', 'outstanding balance', 'balance'] },
    { key: 'tech', label: 'Technician (kept in notes)', guess: ['employee', 'assigned employees', 'technician', 'tech', 'pro'] },
    { key: 'street', label: 'Address', guess: ['service address', 'address', 'street'] },
    { key: 'city', label: 'City', guess: ['city'] },
    { key: 'notes', label: 'Notes', guess: ['notes', 'job notes', 'private notes'] },
  ],
};

/** Guess every field's column; a column already taken by an earlier field isn't reused (e.g. "First Name" for Full name). */
function autoMap(k: Kind, headers: string[]) {
  const used = new Set<number>(); const m: Record<string, number> = {};
  for (const f of FIELDS[k]) {
    let i = guessColumn(headers, f.guess);
    if (used.has(i)) i = guessColumn(headers.map((h, j) => (used.has(j) ? '' : h)), f.guess);
    m[f.key] = i; if (i >= 0) used.add(i);
  }
  return m;
}
const isPaid = (v: string) => /^(paid|yes|true|1|complete)/i.test(v.trim()) || (money(v) > 0 && !/balance|due|unpaid|open/i.test(v));

/** Bring customers and job history over from Housecall Pro (or any CSV export). Admin only. */
export default function ImportPage() {
  const me = useMe();
  const [kind, setKind] = useState<Kind>('customers');
  const [rows, setRows] = useState<string[][]>([]);
  const [map, setMap] = useState<Record<string, number>>({});
  const [fileName, setFileName] = useState('');
  const [makeInvoices, setMakeInvoices] = useState(true);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [result, setResult] = useState('');
  const [err, setErr] = useState('');

  const headers = rows[0] ?? [];
  const data = rows.slice(1);
  const cell = (r: string[], key: string) => (map[key] >= 0 ? (r[map[key]] ?? '').trim() : '');

  function load(text: string, k = kind) {
    const parsed = parseCsv(text);
    setRows(parsed); setResult(''); setErr('');
    setMap(autoMap(k, parsed[0] ?? []));
  }
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    setFileName(f.name); load(await f.text());
  }

  async function run() {
    setBusy(true); setErr(''); setResult('');
    try {
      const existing = await list<Customer>('customers');
      const byPhone = new Map(existing.filter((c) => digits(c.phone).length >= 10).map((c) => [digits(c.phone), c]));
      const byEmail = new Map(existing.filter((c) => c.email).map((c) => [c.email.toLowerCase(), c]));
      const byName = new Map(existing.map((c) => [`${c.first_name} ${c.last_name}`.trim().toLowerCase(), c]));
      let added = 0, updated = 0, skipped = 0, jobs = 0, invs = 0;

      const splitName = (full: string) => { const p = full.trim().split(/\s+/); return { first: p.slice(0, -1).join(' ') || p[0] || '', last: p.length > 1 ? p[p.length - 1] : '' }; };
      const findCustomer = (name: string, phone: string, email: string) =>
        (digits(phone).length >= 10 && byPhone.get(digits(phone))) || (email && byEmail.get(email.toLowerCase())) || (name && byName.get(name.trim().toLowerCase())) || null;
      const remember = (c: Customer) => { if (digits(c.phone).length >= 10) byPhone.set(digits(c.phone), c); if (c.email) byEmail.set(c.email.toLowerCase(), c); byName.set(`${c.first_name} ${c.last_name}`.trim().toLowerCase(), c); };

      for (const [i, r] of data.entries()) {
        if (i % 10 === 0) setProgress(`${i} of ${data.length}…`);
        if (kind === 'customers') {
          let first = cell(r, 'first'), last = cell(r, 'last');
          if (!first && !last && cell(r, 'full')) ({ first, last } = splitName(cell(r, 'full')));
          const phone = cell(r, 'phone'), email = cell(r, 'email');
          if (!first && !last && !cell(r, 'company') && !phone && !email) { skipped++; continue; }
          const tags = [...new Set(['from Housecall Pro', ...cell(r, 'tags').split(/[,;|]/).map((t) => t.trim()).filter(Boolean)])];
          const found = findCustomer(`${first} ${last}`, phone, email);
          if (found) {
            // fill only empty fields; never overwrite what's already in the CRM
            const patch: Partial<Customer> = { id: found.id };
            const fill = (k: keyof Customer, v: string) => { if (v && !found[k]) (patch as Record<string, unknown>)[k] = v; };
            fill('phone', phone); fill('email', email); fill('street', cell(r, 'street')); fill('unit', cell(r, 'unit')); fill('city', cell(r, 'city')); fill('zip', cell(r, 'zip')); fill('company', cell(r, 'company'));
            patch.tags = [...new Set([...(found.tags ?? []), ...tags])];
            if (cell(r, 'notes') && !(found.notes ?? '').includes(cell(r, 'notes'))) patch.notes = [found.notes, cell(r, 'notes')].filter(Boolean).join('\n');
            await save('customers', patch); updated++;
          } else {
            const c = await save<Partial<Customer>>('customers', {
              first_name: first, last_name: last, company: cell(r, 'company'), phone, email, street: cell(r, 'street'), unit: cell(r, 'unit'),
              city: cell(r, 'city'), state: cell(r, 'state') || 'IL', zip: cell(r, 'zip'), notes: cell(r, 'notes'), tags, source: '', property_type: '', equipment: '',
            }) as Customer;
            remember(c); added++;
          }
        } else {
          const name = cell(r, 'customer');
          if (!name && !cell(r, 'phone')) { skipped++; continue; }
          let c = findCustomer(name, cell(r, 'phone'), cell(r, 'email'));
          if (!c) {
            const { first, last } = splitName(name);
            c = await save<Partial<Customer>>('customers', { first_name: first, last_name: last, phone: cell(r, 'phone'), email: cell(r, 'email'), street: cell(r, 'street'), city: cell(r, 'city'), state: 'IL', tags: ['from Housecall Pro'], notes: '', source: '', company: '', unit: '', zip: '', property_type: '', equipment: '' }) as Customer;
            remember(c); added++;
          }
          const when = parseDate(cell(r, 'date'));
          const st = cell(r, 'status').toLowerCase();
          const status: Job['status'] = /cancel/.test(st) ? 'canceled' : /(complete|finish|done|paid|invoiced)/.test(st) || !st ? 'completed' : /schedul/.test(st) ? 'scheduled' : 'unscheduled';
          const total = money(cell(r, 'total'));
          const paid = cell(r, 'paid') ? isPaid(cell(r, 'paid')) : status === 'completed';
          const notes = [cell(r, 'number') && `Housecall Pro #${cell(r, 'number')}`, cell(r, 'tech') && `Technician: ${cell(r, 'tech')}`, cell(r, 'notes')].filter(Boolean).join('\n');
          const j = await save<Partial<Job>>('jobs', {
            customer_id: c.id, title: cell(r, 'title') || 'Service (imported)', job_type: 'repair', status,
            scheduled_start: when, completed_at: status === 'completed' ? when : null, address: [cell(r, 'street'), cell(r, 'city')].filter(Boolean).join(', '),
            description: '', work_notes: notes, source: 'import', payment_status: total ? (paid ? 'paid' : 'invoiced') : 'unpaid', payment_link: '', paid_at: paid && total ? when : null,
          }) as Job;
          jobs++;
          if (makeInvoices && total > 0) {
            await createInvoice({
              customer_id: c.id, job_id: j.id, status: paid ? 'paid' : 'sent', items: [{ name: cell(r, 'title') || 'Service', description: 'Imported from Housecall Pro', qty: 1, unit_price: total }],
              tax_rate: 0, notes: cell(r, 'number') ? `Housecall Pro #${cell(r, 'number')}` : '', due_date: null, payment_link: '', paid_at: paid ? when : null, paid_method: paid ? 'other' : '', sent_at: when, created_by: me?.id ?? null,
            });
            invs++;
          }
        }
      }
      setResult(kind === 'customers'
        ? `Done: ${added} new customers, ${updated} existing customers updated (only empty fields filled), ${skipped} empty rows skipped.`
        : `Done: ${jobs} jobs imported${invs ? `, ${invs} invoices for revenue history` : ''}, ${added} new customers created for names not found, ${skipped} empty rows skipped.`);
    } catch (x) { setErr(`Stopped at an error: ${(x as Error).message}. Rows before it were imported; run the same file again and existing customers won't be duplicated.`); }
    setProgress(''); setBusy(false);
  }

  return (
    <section>
      <div className="bar"><h1>Import from Housecall Pro</h1></div>
      <Help>Bring your customers and past jobs over. Export a CSV from Housecall Pro, pick it here, check the columns, and import. Customers already in the CRM are matched by phone, email or name and are never duplicated or overwritten.</Help>
      {err && <p className="err" role="alert">{err}</p>}

      <div className="card">
        <h2>1 · Export from Housecall Pro</h2>
        <ol className="steps-list">
          <li><b>Customers:</b> in Housecall Pro open <b>Customers</b>, select all, and use <b>Export</b> (CSV). Import this file first.</li>
          <li><b>Job history (optional):</b> open <b>Reporting</b> (or the Jobs list), filter to the dates you want, and export the jobs or invoices report as CSV.</li>
          <li>Menu names change from time to time; if you can't find Export, ask Housecall Pro support for a "customer list and job history CSV export". Your data belongs to you.</li>
        </ol>
      </div>

      <div className="card">
        <h2>2 · Pick the file</h2>
        <div className="row">
          <div className="seg" role="group" aria-label="What is in the file">
            <button className={kind === 'customers' ? 'small' : 'ghost small'} onClick={() => { setKind('customers'); if (rows.length) setMap(autoMap('customers', headers)); }}>Customers</button>
            <button className={kind === 'jobs' ? 'small' : 'ghost small'} onClick={() => { setKind('jobs'); if (rows.length) setMap(autoMap('jobs', headers)); }}>Jobs / invoices</button>
          </div>
          <label className="btn ghost file">Choose CSV file<input type="file" accept=".csv,text/csv" onChange={onFile} /></label>
          {fileName && <span className="hint">{fileName}: {data.length} rows</span>}
        </div>
      </div>

      {!!rows.length && (
        <>
          <div className="card">
            <h2>3 · Check the columns</h2>
            <Help>We guessed which column is which. Fix anything that's wrong; pick "— not in file —" to skip a field.</Help>
            <div className="grid">
              {FIELDS[kind].map((f) => (
                <label key={f.key}>{f.label}{f.required ? ' *' : ''}
                  <select value={map[f.key] ?? -1} onChange={(e) => setMap({ ...map, [f.key]: Number(e.target.value) })}>
                    <option value={-1}>— not in file —</option>
                    {headers.map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}
                  </select>
                </label>
              ))}
            </div>
            {kind === 'jobs' && <label className="check"><input type="checkbox" checked={makeInvoices} onChange={(e) => setMakeInvoices(e.target.checked)} /> Also create invoices from the amounts (so Reports shows past revenue)</label>}
          </div>

          <div className="card">
            <h2>4 · Preview (first 5 rows)</h2>
            <div className="table-wrap">
              <table className="lines">
                <thead><tr>{FIELDS[kind].filter((f) => map[f.key] >= 0).map((f) => <th key={f.key}>{f.label}</th>)}</tr></thead>
                <tbody>{data.slice(0, 5).map((r, i) => <tr key={i}>{FIELDS[kind].filter((f) => map[f.key] >= 0).map((f) => <td key={f.key}>{cell(r, f.key)}</td>)}</tr>)}</tbody>
              </table>
            </div>
            <div className="actions">
              <button onClick={run} disabled={busy || (kind === 'jobs' && map.customer < 0)}>{busy ? `Importing ${progress}` : `Import ${data.length} ${kind}`}</button>
            </div>
            {result && <p className="card approved-box" role="status">{result}</p>}
          </div>
        </>
      )}
    </section>
  );
}
