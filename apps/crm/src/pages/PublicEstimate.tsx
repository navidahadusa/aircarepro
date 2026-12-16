import { useEffect, useState } from 'react';
import { imageUrl, markViewed, money, OPTS, publicApprove, publicEstimate, publicFinancing, type Opt, type PublicEstimate } from '../lib/db';
import { SignaturePad } from '../components/Sign';

const OPT_LABEL: Record<Opt, string> = { good: 'Good', better: 'Better', best: 'Best' };

/** What the customer sees from the text/email link: the estimate or the Good/Better/Best options, then sign to approve. No login. */
export default function PublicEstimatePage({ token }: { token: string }) {
  const [e, setE] = useState<PublicEstimate | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [choice, setChoice] = useState<Opt | 'single' | null>(null);
  const [name, setName] = useState('');
  const [png, setPng] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [fin, setFin] = useState<{ url: string; min: number }>({ url: '', min: 2000 });

  const load = () => publicEstimate(token).then((x) => { setE(x); setLoading(false); }).catch((x) => { setErr(x.message); setLoading(false); });
  useEffect(() => { load(); markViewed('estimate', token); publicFinancing().then(setFin).catch(() => {}); }, [token]);

  if (loading) return <div className="public"><p>Loading…</p></div>;
  if (!e) return <div className="public"><div className="card"><h1>Estimate not found</h1><p>This link may be wrong or no longer active. Please call us.</p>{err && <p className="err">{err}</p>}</div></div>;

  const optItems = (o: Opt) => e.items.filter((i) => i.option === o);
  const sum = (items: PublicEstimate['items']) => items.reduce((t, i) => t + Number(i.qty) * Number(i.unit_price), 0);
  const proposal = !!e.options;
  const chosenItems = choice === 'single' ? e.items : choice ? optItems(choice) : [];
  const locked = e.status === 'approved' || e.status === 'declined' || done;
  const finOk = (amount: number) => !!fin.url && amount >= fin.min && e.status !== 'declined';
  const topTotal = proposal ? Math.max(0, ...OPTS.filter((o) => optItems(o).length).map((o) => sum(optItems(o)))) : sum(e.items);

  async function submit() {
    if (name.trim().length < 2) { setErr('Please type your full name.'); return; }
    if (!png) { setErr('Please sign in the box.'); return; }
    if (e!.company.terms && !agree) { setErr('Please read and accept the terms.'); return; }
    setBusy(true); setErr('');
    try { await publicApprove(token, choice === 'single' ? null : choice, name.trim(), png); setDone(true); setChoice(null); load(); }
    catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  const list = (items: PublicEstimate['items']) => (
    <ul className="incl">{items.map((i, k) => <li key={k}>{i.image && <img className="itemimg" src={imageUrl(i.image)} alt="" loading="lazy" />}<b>{i.name}</b>{Number(i.qty) !== 1 ? ` × ${Number(i.qty)}` : ''}{i.description && <small className="desc">{i.description}</small>}</li>)}</ul>
  );

  return (
    <div className="public">
      <header className="public-head">
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" width="48" height="48" />
        <div><strong>{e.company.name}</strong><span>{e.company.license}</span></div>
      </header>
      <h1>{e.title || (proposal ? 'Your options' : 'Your estimate')}{e.number ? ` · #${e.number}` : ''}</h1>
      <p className="lead">Hi {e.customer.first_name}, {proposal ? 'here are your options. Compare them, choose the one you want, and sign to approve.' : 'here is your estimate. Review it and sign to approve.'}</p>
      {e.message && <p className="card">{e.message}</p>}
      {e.valid_until && <p className="hint">Valid until {new Date(e.valid_until + 'T12:00:00').toLocaleDateString()}</p>}

      {(locked || e.signed) && (
        <div className="card approved-box">
          <h2>✓ Approved</h2>
          <p>{e.signed ? `Signed by ${e.signed.name} on ${new Date(e.signed.at).toLocaleString()}.` : 'Thank you.'} {e.selected_option && e.options ? `Option chosen: ${e.options[e.selected_option].title}.` : ''} We'll contact you to schedule the work.</p>
        </div>
      )}

      {proposal ? (
        <div className="compare">
          {OPTS.filter((o) => optItems(o).length).map((o) => (
            <div key={o} className={`card option opt-${o} ${e.selected_option === o ? 'chosen' : ''}`}>
              <span className="tier">{OPT_LABEL[o]}</span>
              <h2>{e.options![o].title}</h2>
              {e.options![o].description && <p className="desc-block">{e.options![o].description}</p>}
              {list(optItems(o))}
              <p className="price">{money(sum(optItems(o)))}</p>
              {finOk(sum(optItems(o))) && <p className="hint fin-note">Monthly payments available</p>}
              {!locked && !e.signed && <button onClick={() => setChoice(o)}>Choose {e.options![o].title}</button>}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          {list(e.items)}
          <p className="price">{money(sum(e.items))}</p>
          {!locked && !e.signed && <button onClick={() => setChoice('single')}>Approve this estimate</button>}
        </div>
      )}

      {finOk(topTotal) && (
        <div className="card finance noprint">
          <h2>Prefer monthly payments?</h2>
          <p>Projects of {money(fin.min)} or more can be paid over time with Wisetack. Checking your options takes a few minutes and won't affect your credit score. Financing is subject to approval.</p>
          <a className="btn ghost" href={fin.url} target="_blank" rel="noopener">See monthly payment options</a>
          <p className="hint">Use the total of the option you like as the amount. You can check before you decide, then choose and sign here.</p>
        </div>
      )}

      {e.company.terms && <details className="card"><summary>Terms</summary><p className="terms-print">{e.company.terms}</p></details>}
      <p className="hint">Questions? Call or text {e.company.phone} · {e.company.email}.</p>

      {choice && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label="Sign to approve">
          <div className="sheet-body">
            <h1>Sign to approve</h1>
            <p>{choice !== 'single' && e.options ? <b>{e.options[choice].title}</b> : 'Estimate'} · Total <b>{money(sum(chosenItems))}</b></p>
            {e.company.terms && <div className="terms" tabIndex={0}>{e.company.terms}</div>}
            {e.company.terms && <label className="check"><input type="checkbox" checked={agree} onChange={(x) => setAgree(x.target.checked)} /> I have read and agree to the terms above.</label>}
            <label>Your full name<input value={name} onChange={(x) => setName(x.target.value)} autoComplete="name" /></label>
            <SignaturePad onChange={setPng} />
            {err && <p className="err" role="alert">{err}</p>}
            <div className="actions"><button onClick={submit} disabled={busy}>{busy ? 'Saving…' : 'Sign and approve'}</button><button className="ghost" onClick={() => setChoice(null)}>Cancel</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
