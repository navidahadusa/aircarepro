import { useEffect, useRef, useState } from 'react';
import { listNotifications, markNotificationsRead, type Notif } from '../lib/db';

const POLL_MS = 30000;
const ALERTS_KEY = 'aircare-desktop-alerts';
const canAlert = () => typeof Notification !== 'undefined';

function ago(iso: string) {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function target(n: Notif) {
  if (n.estimate_id) return `#/estimate/${n.estimate_id}`;
  if (n.invoice_id) return `#/invoice/${n.invoice_id}`;
  if (n.kind === 'booking') return '#/leads';
  if (n.customer_id) return `#/customer/${n.customer_id}`;
  return '#/today';
}

/** Bell in the header: customers opening estimates, invoices and the portal, approvals, online payments and bookings. */
export default function NotificationBell() {
  const [items, setItems] = useState<Notif[]>([]);
  const [open, setOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [alerts, setAlerts] = useState(() => { try { return localStorage.getItem(ALERTS_KEY) === 'on' && canAlert() && Notification.permission === 'granted'; } catch { return false; } });
  const seen = useRef<Set<string> | null>(null);
  const box = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const rows = await listNotifications(50);
      if (seen.current && alerts && canAlert() && Notification.permission === 'granted') {
        for (const n of rows) if (!n.read_at && !seen.current.has(n.id)) {
          const pop = new Notification(n.title, { body: n.body, tag: n.id, icon: `${import.meta.env.BASE_URL}logo.png` });
          pop.onclick = () => { window.focus(); location.hash = target(n); pop.close(); };
        }
      }
      seen.current = new Set(rows.map((n) => n.id));
      setItems(rows);
    } catch { /* offline or not allowed: try again next round */ }
  }
  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    const vis = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis); };
  }, [alerts]);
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
  async function toggleAlerts() {
    if (!canAlert()) return;
    if (alerts) { setAlerts(false); try { localStorage.setItem(ALERTS_KEY, 'off'); } catch { /* blocked */ } return; }
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    const on = p === 'granted';
    setAlerts(on);
    try { localStorage.setItem(ALERTS_KEY, on ? 'on' : 'off'); } catch { /* blocked */ }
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
            <p className="empty bell-empty">{unreadOnly ? 'Nothing unread.' : 'You’ll see it here when a customer opens an estimate, invoice or portal link, approves, pays online or books online.'}</p>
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
          {canAlert() && (
            <div className="bell-foot">
              <button className="link" onClick={toggleAlerts}>{alerts ? 'Desktop alerts: on (turn off)' : 'Turn on desktop alerts'}</button>
              {!alerts && typeof Notification !== 'undefined' && Notification.permission === 'denied' && <span className="hint">Alerts are blocked in this browser’s settings.</span>}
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
