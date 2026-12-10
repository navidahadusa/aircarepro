import { useEffect, useState } from 'react';
import { DEMO, qbo, type QboStatus } from '../lib/db';
import { useMe } from '../App';

/** Settings → QuickBooks: connect once, then invoices, customers and payments stay in step. */
export default function QuickBooksCard() {
  const me = useMe();
  const [st, setSt] = useState<QboStatus | null>(null);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const back = new URLSearchParams(location.hash.split('?')[1] ?? '').get('qbo');

  const load = () => qbo<QboStatus>('status').then((s) => { setSt(s); setErr(''); }).catch((x) => { setErr(x.message); setSt({ connected: false }); });
  useEffect(() => { if (!DEMO) load(); }, []);

  async function run(action: string, label: string, done: (r: Record<string, unknown>) => string) {
    setBusy(label); setMsg(''); setErr('');
    try { const r = await qbo(action); setMsg(done(r)); load(); } catch (x) { setErr((x as Error).message); }
    setBusy('');
  }
  async function connect() { setBusy('connect'); try { const r = await qbo<{ url: string }>('connect'); location.href = r.url; } catch (x) { setErr((x as Error).message); setBusy(''); } }

  if (DEMO) return <div className="card"><h2>QuickBooks</h2><p className="hint">Available in the live CRM.</p></div>;
  const notDeployed = /not set up|not deployed|keys are not set/i.test(err);

  return (
    <div className="card qb">
      <h2>QuickBooks {st?.connected && <span className="pill pl-active">connected</span>}</h2>
      {back && <p className={back === 'connected' ? 'ok' : 'err'} role="status">{back === 'connected' ? 'QuickBooks is connected.' : `QuickBooks: ${back}`}</p>}
      {st?.connected ? (
        <>
          <p className="hint">Company: <b>{st.company_name || st.realm_id}</b>{st.sandbox ? ' (sandbox)' : ''}. Connected {st.connected_at ? new Date(st.connected_at).toLocaleDateString() : ''}. Payments last checked {st.last_sync_at ? new Date(st.last_sync_at).toLocaleString() : 'never'}.</p>
          <p className="hint">Each CRM invoice is created in QuickBooks with your customer's details, and its <b>Pay now</b> link (card or bank) goes on the invoice the customer sees. When the customer pays, QuickBooks records it and the CRM marks the invoice and job paid.</p>
          <div className="row">
            <button className="ghost" disabled={!!busy} onClick={() => run('sync_payments', 'sync', (r) => `Checked ${r.checked} open invoices; ${r.paid} newly paid.`)}>{busy === 'sync' ? 'Checking…' : 'Check payments now'}</button>
            <button className="ghost" disabled={!!busy} onClick={() => run('push_customers', 'push', (r) => `${r.pushed} customers added or matched in QuickBooks.${(r.errors as string[])?.length ? ' Problems: ' + (r.errors as string[]).join('; ') : ''}`)}>{busy === 'push' ? 'Sending…' : 'Send CRM customers to QuickBooks'}</button>
            <button className="ghost" disabled={!!busy} onClick={() => run('import_customers', 'import', (r) => `${r.added} customers added from QuickBooks, ${r.linked} matched to existing CRM customers.`)}>{busy === 'import' ? 'Importing…' : 'Bring QuickBooks customers into the CRM'}</button>
            {me?.role === 'admin' && <button className="ghost" disabled={!!busy} onClick={() => { if (confirm('Disconnect QuickBooks? Invoices already created stay in QuickBooks.')) run('disconnect', 'disc', () => 'Disconnected.'); }}>Disconnect</button>}
          </div>
        </>
      ) : notDeployed ? (
        <div className="notice">
          <p><b>One-time setup (owner):</b></p>
          <ol className="steps-list">
            <li>At <b>developer.intuit.com</b>, sign in with your QuickBooks login and create an app (QuickBooks Online and Payments, scope Accounting).</li>
            <li>In the app's <b>Production</b> settings, add this Redirect URI: <code>https://psancmlklgssvbhbtkeu.supabase.co/functions/v1/qbo/callback</code></li>
            <li>In GitHub → Settings → Secrets and variables → Actions, add <code>QBO_CLIENT_ID</code>, <code>QBO_CLIENT_SECRET</code> (Production keys) and <code>SUPABASE_ACCESS_TOKEN</code> (supabase.com → Account → Access Tokens). Never paste them in a chat.</li>
            <li>Run <code>migration-v6.sql</code> in Supabase, then come back here and tap Connect.</li>
          </ol>
        </div>
      ) : (
        <>
          <p className="hint">Connect once. Invoices you send from the CRM are created in QuickBooks with a Pay now link, and payments come back to the CRM automatically.</p>
          <button onClick={connect} disabled={!!busy || me?.role !== 'admin'}>{busy === 'connect' ? 'Opening QuickBooks…' : 'Connect QuickBooks'}</button>
          {me?.role !== 'admin' && <p className="hint">Only the owner (admin) can connect.</p>}
        </>
      )}
      {msg && <p className="ok" role="status">{msg}</p>}
      {err && !notDeployed && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
