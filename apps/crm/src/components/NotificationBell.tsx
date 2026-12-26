import { useEffect, useRef, useState } from 'react';
import { listNotifications, markNotificationsRead, supabase, type Notif } from '../lib/db';
import { currentSubscription, disablePush, enablePush, needsHomeScreen, pushSupported, testPush } from '../lib/push';

const POLL_MS = 30000;

function ago(iso: string) {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function target(n: Notif) {
  if (n.job_id) return `#/job/${n.job_id}`;
  if (n.estimate_id) return `#/estimate/${n.estimate_id}`;
  if (n.invoice_id) return `#/invoice/${n.invoice_id}`;
  if (n.kind === 'booking' || n.kind === 'lead') return '#/leads';
  if (n.customer_id) return `#/customer/${n.customer_id}`;
  return '#/today';
}

/** Bell in the header. Owner/office: customers opening estimates, invoices and the portal, approvals, online payments, bookings.
 *  Technicians: their own jobs (assigned, time changed, taken off their schedule, canceled). */
export default function NotificationBell({ tech = false }: { tech?: boolean }) {
  const [items, setItems] = useState<Notif[]>([]);
  const [open, setOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [push, setPush] = useState<'on' | 'off' | 'busy'>('off');
  const [pushMsg, setPushMsg] = useState('');
  const box = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      setItems(await listNotifications(50));
    } catch { /* offline or not allowed: try again next round */ }
  }
  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    const vis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', vis);
    // a tapped phone alert can ask an open CRM window to go to the right page
    const msg = (e: MessageEvent) => { const u = (e.data as { open?: string })?.open; if (u) location.href = u; };
    navigator.serviceWorker?.addEventListener('message', msg);
    currentSubscription().then((sub) => setPush(sub && Notification.permission === 'granted' ? 'on' : 'off')).catch(() => {});
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); navigator.serviceWorker?.removeEventListener('message', msg); };
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  const unread = items.filter((n) => !n.read_at);
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, '');
    document.title = unread.length ? `(${unread.length}) ${base}` : base;
  }, [unread.length]);

  async function read(ids: string[]) {
    const now = new Date().toISOString();
    setItems((xs) => xs.map((n) => (ids.includes(n.id) ? { ...n, read_at: now } : n)));
    try { await markNotificationsRead(ids); } catch { load(); }
  }
  async function togglePush() {
    setPushMsg(''); const was = push; setPush('busy');
    try {
      if (was === 'on') { await disablePush(); setPush('off'); setPushMsg('Alerts are off on this device.'); }
      else { await enablePush(); setPush('on'); const r = await testPush(); setPushMsg(r.sent ? 'Alerts are on. A test alert was sent to this device.' : 'Alerts are on.'); }
    } catch (x) { setPush(was === 'busy' ? 'off' : was); setPushMsg((x as Error).message); }
  }
  async function sendTest() {
    setPushMsg('');
    try { const r = await testPush(); setPushMsg(r.sent ? 'Test alert sent. It should appear in a few seconds.' : 'No device got it. Turn alerts off and on again.'); }
    catch (x) { setPushMsg((x as Error).message); }
  }

  const shown = unreadOnly ? unread : items;
  return (
    <div className="bell" ref={box}>
      <button className="ghost bell-btn" aria-label={`Notifications${unread.length ? `, ${unread.length} unread` : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {unread.length > 0 && <span className="bell-count">{unread.length > 99 ? '99+' : unread.length}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <strong>Notifications</strong>
            <button className="link" disabled={!unread.length} onClick={() => read(unread.map((n) => n.id))}>Mark all as read</button>
          </div>
          <div className="bell-tabs" role="tablist">
            <button role="tab" aria-selected={!unreadOnly} className={!unreadOnly ? 'on' : ''} onClick={() => setUnreadOnly(false)}>All</button>
            <button role="tab" aria-selected={unreadOnly} className={unreadOnly ? 'on' : ''} onClick={() => setUnreadOnly(true)}>Unread{unread.length ? ` (${unread.length})` : ''}</button>
          </div>
          {shown.length === 0 ? (
            <p className="empty bell-empty">{unreadOnly ? 'Nothing unread.' : tech ? 'You’ll see it here when a job is assigned to you, its time changes, or it is canceled.' : 'You’ll see it here when a customer opens an estimate, invoice or portal link, approves, pays online or books online.'}</p>
          ) : (
            <ul className="bell-list">
              {shown.map((n) => (
                <li key={n.id} className={n.read_at ? '' : 'unread'}>
                  <a href={target(n)} onClick={() => { if (!n.read_at) read([n.id]); setOpen(false); }}>
                    <strong>{n.title}</strong>
                    <span>{n.body}</span>
                    <small>{ago(n.created_at)}</small>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {supabase && (
            <div className="bell-foot">
              {needsHomeScreen() ? (
                <p className="hint">Alerts on this iPhone: tap Share, then <b>Add to Home Screen</b>. Open Aircare CRM from the Home Screen, then turn on alerts here.</p>
              ) : pushSupported() ? (
                <div className="row">
                  <button className="small" disabled={push === 'busy'} onClick={togglePush}>{push === 'on' ? 'Turn off alerts on this device' : push === 'busy' ? 'Working…' : 'Turn on phone and computer alerts'}</button>
                  {push === 'on' && <button className="small ghost" onClick={sendTest}>Send a test</button>}
                </div>
              ) : <p className="hint">This browser can’t show alerts. Use Safari on iPhone (Home Screen app) or Chrome.</p>}
              {pushMsg && <p className="hint" role="status">{pushMsg}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** "Viewed by the customer 3 times, last Dec 10, 9:42 PM" under an estimate or invoice title. */
export function ViewedLine({ doc }: { doc: { status: string; view_count?: number; last_viewed_at?: string | null } }) {
  if (doc.status === 'draft') return null;
  const n = doc.view_count ?? 0;
  if (!n || !doc.last_viewed_at) return <p className="viewed noprint">Not opened by the customer yet.</p>;
  const when = new Date(doc.last_viewed_at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  return <p className="viewed noprint"><b>Viewed by the customer</b> {n === 1 ? 'once' : `${n} times`}, last {when}.</p>;
}
