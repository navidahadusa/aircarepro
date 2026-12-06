import { useState } from 'react';
import { publicBook, type BookingRequest } from '../lib/db';
import { COMPANY_LICENSE, COMPANY_NAME, PHONE_DISPLAY, PHONE_E164 } from '../config';

const SERVICES = [
  'No heat / furnace repair', 'Boiler or radiator repair', 'AC not cooling / AC repair', 'Heat pump repair',
  'Furnace tune-up', 'AC tune-up', 'Boiler tune-up', 'New furnace, AC or boiler (free estimate)',
  'Thermostat', 'Humidifier / air quality', 'Ductless mini-split', 'Other',
];
const TIMES = ['As soon as possible', 'Morning (8–12)', 'Afternoon (12–4)', 'Evening (4–8)'];

/**
 * Public online booking page (no login). Link it from the website and the Google Business Profile:
 *   /crm/#/book            → source "website"
 *   /crm/#/book?src=gbp    → source "gbp" (any lead source id works)
 * Each request lands in the CRM Pipeline as a new online lead. The office confirms the time by phone or text.
 */
export default function Book() {
  const src = new URLSearchParams(location.hash.split('?')[1] ?? '').get('src') ?? 'website';
  const [b, setB] = useState<BookingRequest>({ name: '', phone: '', email: '', address: '', city: '', service: SERVICES[0], urgency: 'normal', date: '', time: TIMES[0], notes: '', source: src });
  const [hp, setHp] = useState(''); // honeypot: real people leave it empty
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const set = (k: keyof BookingRequest) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setB({ ...b, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (hp) { setDone(true); return; }
    setBusy(true); setErr('');
    const urgency = /no heat|not cooling|repair/i.test(b.service) && b.time === TIMES[0] ? 'emergency' : b.service.includes('estimate') ? 'planned' : 'normal';
    try { await publicBook({ ...b, urgency }); setDone(true); window.scrollTo(0, 0); } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  return (
    <div className="public book">
      <header className="public-head">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width="48" height="48" />
        <div><strong>{COMPANY_NAME}</strong><span>Heating and cooling · Chicago and nearby suburbs · {COMPANY_LICENSE}</span></div>
      </header>
      {done ? (
        <div className="card approved-box">
          <h1>Request received</h1>
          <p>Thank you, {b.name.split(' ')[0] || 'and thanks'}. We'll call or text you at {b.phone} to confirm a time. If your heat is out or you smell gas, call us now at <a href={`tel:${PHONE_E164}`}>{PHONE_DISPLAY}</a>. For a gas smell, leave the house first and call 911 or your gas utility.</p>
        </div>
      ) : (
        <>
          <h1>Book a service visit</h1>
          <p className="lead">Tell us what's going on and when works for you. We'll call or text to confirm. For a no-heat emergency, calling is fastest: <a href={`tel:${PHONE_E164}`}>{PHONE_DISPLAY}</a></p>
          <form className="card grid" onSubmit={submit}>
            <label className="wide">What do you need?<select value={b.service} onChange={set('service')}>{SERVICES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label>Your name<input required value={b.name} onChange={set('name')} autoComplete="name" /></label>
            <label>Mobile phone<input required type="tel" value={b.phone} onChange={set('phone')} autoComplete="tel" /></label>
            <label>Email (optional)<input type="email" value={b.email} onChange={set('email')} autoComplete="email" /></label>
            <label className="wide">Street address<input value={b.address} onChange={set('address')} autoComplete="street-address" /></label>
            <label>City or neighborhood<input value={b.city} onChange={set('city')} autoComplete="address-level2" /></label>
            <label>Preferred day<input type="date" value={b.date} min={new Date().toISOString().slice(0, 10)} onChange={set('date')} /></label>
            <label>Preferred time<select value={b.time} onChange={set('time')}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="wide">Anything else? (what the system is doing, equipment age, gate code)<textarea rows={3} value={b.notes} onChange={set('notes')} /></label>
            <label className="hp" aria-hidden="true">Leave empty<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
            {err && <p className="err wide" role="alert">{err}</p>}
            <div className="wide actions"><button disabled={busy}>{busy ? 'Sending…' : 'Request my visit'}</button></div>
            <p className="hint wide">We use your information only to schedule and service your visit.</p>
          </form>
        </>
      )}
    </div>
  );
}
