import { useEffect, useState } from 'react';
import { bookingLink, markViewed, money, publicPortal, type PublicPortal } from '../lib/db';

const base = `${location.origin}${import.meta.env.BASE_URL}`;
const fmt = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** The customer's own page (link only, no password): visits, estimates, invoices, plan, equipment, book again. */
export default function Portal({ token }: { token: string }) {
  const [p, setP] = useState<PublicPortal | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  useEffect(() => { markViewed('portal', token); publicPortal(token).then((x) => { setP(x); setLoading(false); }).catch((x) => { setErr(x.message); setLoading(false); }); }, [token]);

  if (loading) return <div className="public"><p>Loading…</p></div>;
  if (!p) return <div className="public"><div className="card"><h1>Page not found</h1><p>This link may be wrong or no longer active. Please call us.</p>{err && <p className="err">{err}</p>}</div></div>;

  const openInv = p.invoices.filter((i) => i.status === 'sent' || i.status === 'partial');
  const toApprove = p.estimates.filter((e) => e.status === 'sent');
  return (
    <div className="public">
      <header className="public-head">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width="48" height="48" />
        <div><strong>{p.company.name}</strong><span>{p.company.license}</span></div>
      </header>
      <h1>Hi {p.customer.first_name}</h1>
      <p className="lead">Your visits, estimates, invoices and equipment with us, in one place.</p>

      <div className="row portal-actions">
        <a className="btn" href={bookingLink('repeat')}>Book a visit</a>
        <a className="btn ghost" href={`tel:${p.company.phone.replace(/[^\d+]/g, '')}`}>Call {p.company.phone}</a>
        <a className="btn ghost" href={`sms:${p.company.phone.replace(/[^\d+]/g, '')}`}>Text us</a>
      </div>

      {(!!openInv.length || !!toApprove.length) && (
        <div className="card attention">
          <h2>Needs your attention</h2>
          <ul className="list">
            {toApprove.map((e) => <li key={e.token}><a href={`${base}#/p/${e.token}`}><strong>Estimate #{e.number}{e.title ? ` · ${e.title}` : ''}</strong><span>Review and approve</span><small className="pill e-sent">waiting</small></a></li>)}
            {openInv.map((i) => <li key={i.token}><a href={`${base}#/i/${i.token}`}><strong>Invoice #{i.number} · {money(Number(i.total))}</strong><span>View and pay</span><small className="pill i-sent">open</small></a></li>)}
          </ul>
        </div>
      )}

      <div className="card">
        <h2>Upcoming visits</h2>
        <ul className="list">
          {p.visits.map((v, k) => <li key={k} className="plain"><strong>{v.title}</strong><span>{fmt(v.start)}{v.end ? ` – ${new Date(v.end).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</span></li>)}
          {!p.visits.length && <li className="empty">No visits scheduled. <a href={bookingLink('repeat')}>Book one online</a>.</li>}
        </ul>
      </div>

      {!!p.plans.length && (
        <div className="card">
          <h2>Your plan</h2>
          {p.plans.map((pl, k) => <p key={k}><b>{pl.name}</b>{pl.covers ? ` · ${pl.covers}` : ''}<br /><span className="hint">Next visit due {pl.next_due ? new Date(pl.next_due + 'T12:00:00').toLocaleDateString() : 'to be scheduled'}</span></p>)}
        </div>
      )}

      <div className="card">
        <h2>Estimates</h2>
        <ul className="list">
          {p.estimates.map((e) => <li key={e.token}><a href={`${base}#/p/${e.token}`}><strong>#{e.number}{e.title ? ` · ${e.title}` : ''}</strong><span>{new Date(e.created_at).toLocaleDateString()}</span><small className={`pill e-${e.status}`}>{e.status}</small></a></li>)}
          {!p.estimates.length && <li className="empty">No estimates.</li>}
        </ul>
      </div>

      <div className="card">
        <h2>Invoices</h2>
        <ul className="list">
          {p.invoices.map((i) => <li key={i.token}><a href={`${base}#/i/${i.token}`}><strong>#{i.number} · {money(Number(i.total))}</strong><span>{new Date(i.created_at).toLocaleDateString()}</span><small className={`pill i-${i.status}`}>{i.status}</small></a></li>)}
          {!p.invoices.length && <li className="empty">No invoices.</li>}
        </ul>
      </div>

      {!!p.equipment.length && (
        <div className="card">
          <h2>Your equipment</h2>
          <ul className="list">{p.equipment.map((q, k) => <li key={k} className="plain"><strong>{q.kind}{q.brand ? ` · ${q.brand}` : ''}</strong><span>{q.model}{q.install_year ? ` · installed ${q.install_year}` : ''}</span></li>)}</ul>
        </div>
      )}
      <p className="hint">Questions? Call or text {p.company.phone} · {p.company.email}.</p>
    </div>
  );
}
