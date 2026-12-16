import { useState } from 'react';
import { publicBook, type BookingRequest } from '../lib/db';
import { COMPANY_LICENSE, COMPANY_NAME, PHONE_DISPLAY, PHONE_E164 } from '../config';

const SERVICES = [
  'No heat / furnace repair', 'Boiler or radiator repair', 'AC not cooling / AC repair', 'Heat pump repair',
  'Furnace tune-up', 'AC tune-up', 'Boiler tune-up', 'New furnace, AC or boiler (free estimate)',
  'Thermostat', 'Humidifier / air quality', 'Ductless mini-split', 'Water heater', 'Other',
];
const TIMES = ['As soon as possible', 'Morning (8–12)', 'Afternoon (12–4)', 'Evening (4–8)'];
const URGENCY = [
  { v: 'emergency', label: 'Yes, it’s out right now' },
  { v: 'soon', label: 'It’s working badly, this week please' },
  { v: 'planned', label: 'No rush, I’m planning ahead' },
];
const EQUIPMENT = ['Gas furnace', 'Steam boiler (radiators)', 'Hot-water boiler (radiators or baseboard)', 'Central air conditioner', 'Heat pump', 'Ductless mini-split', 'Water heater', 'Not sure'];
const AGES = ['Not sure', 'Under 5 years', '5–10 years', '10–15 years', '15–20 years', 'Over 20 years'];
const HOMES = ['Single-family house', 'Two-flat or multi-unit building', 'Condo or apartment', 'Business'];
const OWNERSHIP = ['I own it', 'I rent it', 'I manage it / I’m the landlord'];
const CONTACT = ['Text', 'Call', 'Email'];
const HEARD = ['Google search', 'Google Maps', 'Yelp', 'Facebook or Instagram', 'Nextdoor', 'A friend or neighbor', 'I’m a past customer', 'Other'];

interface Extra { unit: string; zip: string; equipment: string; brand: string; age: string; home: string; ownership: string; contact: string; heard: string; access: string }

/**
 * Public online booking page (no login). Linked from the website and the Google Business Profile:
 *   /crm/#/book            → source "website"
 *   /crm/#/book?src=gbp    → source "gbp" (any lead source id works)
 * Each request lands in the CRM Pipeline as a new online lead and fires the "New online booking" alert (bell + phone push).
 * The extra details (equipment, home, contact preference, how they heard) are written into the lead's notes.
 */
export default function Book() {
  const qs = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const src = qs.get('src') ?? 'website';
  // From the website's online price tool: ?service=…&note=… prefill the request (owner 2026-12-16)
  const preService = SERVICES.includes(qs.get('service') ?? '') ? qs.get('service')! : SERVICES[0];
  const preNote = (qs.get('note') ?? '').slice(0, 500);
  const [b, setB] = useState<BookingRequest>({ name: '', phone: '', email: '', address: '', city: '', service: preService, urgency: preService.includes('estimate') ? 'planned' : 'soon', date: '', time: TIMES[0], notes: preNote, source: src });
  const [x, setX] = useState<Extra>({ unit: '', zip: '', equipment: EQUIPMENT[0], brand: '', age: AGES[0], home: HOMES[0], ownership: OWNERSHIP[0], contact: CONTACT[0], heard: HEARD[0], access: '' });
  const [agree, setAgree] = useState(false);
  const [hp, setHp] = useState(''); // honeypot: real people leave it empty
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const set = (k: keyof BookingRequest) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setB({ ...b, [k]: e.target.value });
  const setE = (k: keyof Extra) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setX({ ...x, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (hp) { setDone(true); return; }
    if (!/^\d{5}$/.test(x.zip.trim())) { setErr('Please enter your 5-digit ZIP code.'); return; }
    if (x.contact === 'Email' && !b.email.trim()) { setErr('Please add your email, or pick Text or Call.'); return; }
    if (!agree) { setErr('Please check the box so we can contact you about this visit.'); return; }
    setBusy(true); setErr('');
    const urgency = b.service.includes('estimate') && b.urgency !== 'emergency' ? 'planned' : b.urgency;
    const notes = [
      `Heat/AC out right now: ${URGENCY.find((u) => u.v === b.urgency)?.label ?? b.urgency}`,
      `Equipment: ${x.equipment}${x.brand.trim() ? ` · ${x.brand.trim()}` : ''} · age ${x.age}`,
      `Home: ${x.home} · ${x.ownership}`,
      `Best way to reach: ${x.contact}`,
      `Found us: ${x.heard}`,
      x.access.trim() && `Access: ${x.access.trim()}`,
      b.notes.trim() && `Customer notes: ${b.notes.trim()}`,
    ].filter(Boolean).join('\n');
    const address = [b.address.trim(), x.unit.trim() && `Unit ${x.unit.trim()}`, x.zip.trim()].filter(Boolean).join(', ');
    try { await publicBook({ ...b, address, urgency, notes }); setDone(true); window.scrollTo(0, 0); } catch (y) { setErr((y as Error).message); }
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
          <p>Thank you, {b.name.split(' ')[0] || 'and thanks'}. We'll {x.contact === 'Call' ? 'call' : x.contact === 'Email' ? 'email' : 'text'} you{x.contact === 'Email' ? '' : ` at ${b.phone}`} to confirm a time. If your heat is out tonight, calling is fastest: <a href={`tel:${PHONE_E164}`}>{PHONE_DISPLAY}</a>. If you smell gas, leave the house first and call 911 or your gas utility from outside.</p>
        </div>
      ) : (
        <>
          <h1>Book a service visit</h1>
          <p className="lead">Tell us what's going on and when works for you. We'll confirm the time with you before anyone heads out. For a no-heat emergency, calling is fastest: <a href={`tel:${PHONE_E164}`}>{PHONE_DISPLAY}</a></p>
          <form className="card grid" onSubmit={submit} noValidate>
            <h2 className="wide">What's going on</h2>
            <label className="wide">What do you need?<select value={b.service} onChange={set('service')}>{SERVICES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <fieldset className="wide choice">
              <legend>Is your heat or air conditioning out right now?</legend>
              {URGENCY.map((u) => <label key={u.v} className="radio"><input type="radio" name="urgency" value={u.v} checked={b.urgency === u.v} onChange={set('urgency')} /> {u.label}</label>)}
            </fieldset>
            <label>What kind of system?<select value={x.equipment} onChange={setE('equipment')}>{EQUIPMENT.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label>About how old?<select value={x.age} onChange={setE('age')}>{AGES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="wide">Brand, if you know it (optional)<input value={x.brand} onChange={setE('brand')} placeholder="e.g. Carrier, Lennox, Weil-McLain" /></label>
            <label className="wide">What is it doing? (noises, error codes, when it started)<textarea rows={3} value={b.notes} onChange={set('notes')} /></label>

            <h2 className="wide">About you</h2>
            <label>Your full name<input required value={b.name} onChange={set('name')} autoComplete="name" /></label>
            <label>Mobile phone<input required type="tel" value={b.phone} onChange={set('phone')} autoComplete="tel" inputMode="tel" /></label>
            <label className="wide">Email<input type="email" value={b.email} onChange={set('email')} autoComplete="email" /><small>So we can send your estimate, invoice and payment link.</small></label>
            <label>Best way to reach you<select value={x.contact} onChange={setE('contact')}>{CONTACT.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label>How did you find us?<select value={x.heard} onChange={setE('heard')}>{HEARD.map((s) => <option key={s}>{s}</option>)}</select></label>

            <h2 className="wide">Where we're going</h2>
            <label className="wide">Street address<input required value={b.address} onChange={set('address')} autoComplete="address-line1" /></label>
            <label>Unit / apt (optional)<input value={x.unit} onChange={setE('unit')} autoComplete="address-line2" /></label>
            <label>City or neighborhood<input required value={b.city} onChange={set('city')} autoComplete="address-level2" /></label>
            <label>ZIP code<input required value={x.zip} onChange={setE('zip')} autoComplete="postal-code" inputMode="numeric" maxLength={5} /></label>
            <label>Type of home<select value={x.home} onChange={setE('home')}>{HOMES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="wide">Do you own or rent?<select value={x.ownership} onChange={setE('ownership')}>{OWNERSHIP.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="wide">Getting in (optional: gate code, parking, where the equipment is, pets)<input value={x.access} onChange={setE('access')} /></label>

            <h2 className="wide">When works for you</h2>
            <label>Preferred day<input type="date" value={b.date} min={new Date().toISOString().slice(0, 10)} onChange={set('date')} /></label>
            <label>Preferred time<select value={b.time} onChange={set('time')}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></label>

            <label className="wide check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> {COMPANY_NAME} may call, text or email me about this visit.</label>
            <label className="hp" aria-hidden="true">Leave empty<input tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} /></label>
            {err && <p className="err wide" role="alert">{err}</p>}
            <div className="wide actions"><button disabled={busy || b.name.trim().length < 2 || b.phone.replace(/\D/g, '').length < 10 || !b.address.trim() || !b.city.trim()}>{busy ? 'Sending…' : 'Request my visit'}</button></div>
            <p className="hint wide">We use your information only to schedule and service your visit. You'll see the diagnosis and the price before any work starts.</p>
          </form>
        </>
      )}
    </div>
  );
}
