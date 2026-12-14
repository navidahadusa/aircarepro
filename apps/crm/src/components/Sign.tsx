import { useEffect, useRef, useState } from 'react';
import { money, save, type JobItem, type Signature } from '../lib/db';
import { useMe } from '../App';

/** Finger/mouse signature pad. */
export function SignaturePad({ onChange }: { onChange: (png: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);

  useEffect(() => {
    const c = ref.current!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio; c.height = c.offsetHeight * ratio;
    const ctx = c.getContext('2d')!;
    ctx.scale(ratio, ratio); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0e2648';
  }, []);

  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const down = (e: React.PointerEvent) => { drawing.current = true; ref.current!.setPointerCapture(e.pointerId); const ctx = ref.current!.getContext('2d')!; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); };
  const move = (e: React.PointerEvent) => { if (!drawing.current) return; const ctx = ref.current!.getContext('2d')!; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); dirty.current = true; };
  const up = () => { if (!drawing.current) return; drawing.current = false; onChange(dirty.current ? ref.current!.toDataURL('image/png') : null); };
  const clear = () => { const c = ref.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); dirty.current = false; onChange(null); };

  return (
    <div className="sigpad">
      <canvas ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Sign here with your finger" />
      <div className="row"><span className="hint">Sign above with your finger</span><button type="button" className="link" onClick={clear}>Clear</button></div>
    </div>
  );
}

const TITLES: Record<Signature['doc_type'], string> = {
  estimate: 'Approve estimate',
  work_authorization: 'Authorize work',
  completion: 'Confirm work completed',
  consumer_rights: 'Illinois consumer rights',
  invoice: 'Invoice signed by the customer',
};

/** Illinois Attorney General pamphlet (Home Repair and Remodeling Act). */
export const IL_PAMPHLET_URL = 'https://illinoisattorneygeneral.gov/Page-Attachments/HomeRepairKnowYourConsumerRights.pdf';
export const IL_ACK_TEXT = 'I acknowledge that I received the Illinois Attorney General\'s pamphlet "Home Repair: Know Your Consumer Rights" (printed or by link) before signing a contract for this work.';

/** Full-screen signing step the technician hands to the customer. Saves a permanent signature record. */
export function SignDialog({ docType, docId, items, terms, defaultName, onDone, onCancel }: {
  docType: Signature['doc_type']; docId: string; items: Pick<JobItem, 'name' | 'qty' | 'unit_price'>[]; terms: string; defaultName: string;
  onDone: (s: Signature) => void; onCancel: () => void;
}) {
  const me = useMe();
  const [name, setName] = useState(defaultName);
  const [png, setPng] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const total = items.reduce((t, i) => t + Number(i.qty) * Number(i.unit_price), 0);

  async function submit() {
    if (!name.trim()) { setErr('Type your full name.'); return; }
    if (!png) { setErr('Please sign in the box.'); return; }
    if (terms && !agree) { setErr('Please read and accept the terms.'); return; }
    setBusy(true); setErr('');
    const geo = await new Promise<GeolocationPosition | null>((res) => {
      if (!('geolocation' in navigator)) return res(null);
      navigator.geolocation.getCurrentPosition(res, () => res(null), { timeout: 5000, maximumAge: 60000 });
    });
    try {
      const s = await save<Partial<Signature>>('signatures', {
        doc_type: docType, doc_id: docId, signer_name: name.trim(), signature_png: png, terms_text: terms, amount: total,
        items_snapshot: items.map((i) => ({ name: i.name, qty: i.qty, unit_price: i.unit_price })),
        collected_by: me?.id ?? null, lat: geo?.coords.latitude ?? null, lng: geo?.coords.longitude ?? null, user_agent: navigator.userAgent,
        signed_at: new Date().toISOString(),
      });
      onDone(s as Signature);
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  }

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={TITLES[docType]}>
      <div className="sheet-body">
        <h1>{TITLES[docType]}</h1>
        {!!items.length && docType !== 'consumer_rights' && (
          <table className="table doc">
            <tbody>{items.map((i, k) => <tr key={k}><td>{i.name}</td><td className="num">{Number(i.qty)} × {money(Number(i.unit_price))}</td><td className="num">{money(Number(i.qty) * Number(i.unit_price))}</td></tr>)}</tbody>
            <tfoot><tr><td colSpan={2}>Total</td><td className="num"><b>{money(total)}</b></td></tr></tfoot>
          </table>
        )}
        {docType === 'consumer_rights' && <p><a href={IL_PAMPHLET_URL} target="_blank" rel="noopener">Open the pamphlet: Home Repair: Know Your Consumer Rights (Illinois Attorney General, PDF)</a></p>}
        {terms && <div className="terms" tabIndex={0}>{terms}</div>}
        {terms && <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I have read and agree to the terms above.</label>}
        <label>Customer full name<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        <SignaturePad onChange={setPng} />
        {err && <p className="err" role="alert">{err}</p>}
        <div className="actions"><button onClick={submit} disabled={busy}>{busy ? 'Saving…' : 'Sign and save'}</button><button className="ghost" onClick={onCancel}>Cancel</button></div>
      </div>
    </div>
  );
}

export function SignatureView({ s }: { s: Signature }) {
  return (
    <div className="sigview">
      <img src={s.signature_png} alt={`Signature of ${s.signer_name}`} />
      <span>{s.signer_name} · {new Date(s.signed_at).toLocaleString()}{s.amount != null ? ` · ${money(s.amount)}` : ''}</span>
    </div>
  );
}
