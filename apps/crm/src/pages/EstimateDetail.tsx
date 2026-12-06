import { useEffect, useState } from 'react';
import {
  customerName, fill, get, getSettings, jobTotal, list, mailLink, money, OPTS, remove, save, smsLink,
  type Customer, type Estimate, type EstimateItem, type Job, type JobItem, type Opt, type PriceItem, type Settings, type Signature,
} from '../lib/db';
import ItemPicker from '../components/ItemPicker';
import { SignatureView, SignDialog } from '../components/Sign';
import { Help } from '../components/Help';
import { go, isManager, useMe } from '../App';

type Line = Omit<EstimateItem, 'id' | 'estimate_id'> & { id?: string };
const OPT_LABEL: Record<Opt, string> = { good: 'Good', better: 'Better', best: 'Best' };
const DEFAULT_OPTIONS: Record<Opt, { title: string; description: string }> = {
  good: { title: 'Good', description: '' }, better: { title: 'Better', description: '' }, best: { title: 'Best', description: '' },
};

export default function EstimateDetail({ id }: { id: string }) {
  const me = useMe();
  const [est, setEst] = useState<Estimate | null>(null);
  const [cust, setCust] = useState<Customer | null>(null);
  const [prices, setPrices] = useState<PriceItem[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [sigs, setSigs] = useState<Signature[]>([]);
  const [signing, setSigning] = useState<Opt | 'single' | null>(null);
  const [presenting, setPresenting] = useState(false);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  const loadSigs = () => list<Signature>('signatures', { eq: ['doc_id', id], order: 'signed_at' }).then((s) => setSigs(s.filter((x) => x.doc_type === 'estimate')));
  useEffect(() => {
    get<Estimate>('estimates', id).then((e) => { setEst(e); if (e) get<Customer>('customers', e.customer_id).then(setCust); });
    list<PriceItem>('price_items', { order: 'name', ascending: true }).then((p) => setPrices(p.filter((x) => x.active)));
    list<EstimateItem>('estimate_items', { eq: ['estimate_id', id], order: 'position', ascending: true }).then(setLines);
    getSettings().then(setSettings);
    loadSigs();
  }, [id]);
  if (!est) return <p>Loading…</p>;

  const proposal = !!est.options;
  const locked = est.status === 'approved';
  const optLines = (o: Opt) => lines.filter((l) => l.option === o);
  const setOptLines = (o: Opt) => (next: Omit<JobItem, 'id' | 'job_id'>[]) =>
    setLines([...lines.filter((l) => l.option !== o), ...next.map((l) => ({ ...l, option: o }))]);
  const chosenLines = proposal ? (est.selected_option ? optLines(est.selected_option) : []) : lines;
  const total = jobTotal(proposal ? chosenLines : lines);
  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(''), 1800); };

  async function persist(patch: Partial<Estimate> = {}) {
    const out = await save('estimates', { ...est!, ...patch });
    for (const rid of removed) await remove('estimate_items', rid);
    setRemoved([]);
    const fresh: Line[] = [];
    for (const [i, l] of lines.entries()) fresh.push(await save<Partial<EstimateItem>>('estimate_items', { ...l, estimate_id: id, position: i }) as Line);
    setLines(fresh); setEst(out);
    return out;
  }
  async function onSave(e: React.FormEvent) { e.preventDefault(); try { await persist(); flash('Saved'); } catch (x) { setErr((x as Error).message); } }

  async function makeProposal() {
    setLines(lines.map((l) => ({ ...l, option: 'good' })));
    setEst({ ...est!, options: { ...DEFAULT_OPTIONS } });
  }
  const setOpt = (o: Opt, k: 'title' | 'description', v: string) => setEst({ ...est!, options: { ...(est!.options ?? DEFAULT_OPTIONS), [o]: { ...(est!.options ?? DEFAULT_OPTIONS)[o], [k]: v } } });

  const message = () => {
    const items = proposal
      ? OPTS.filter((o) => optLines(o).length).map((o) => `${est.options![o].title} ${money(jobTotal(optLines(o)))}`).join(' / ')
      : lines.map((l) => l.name).join(', ');
    return fill(settings?.msg_estimate ?? '', {
      customer: cust?.first_name || customerName(cust), company: settings?.company_name ?? '', number: String(est.number ?? ''),
      items, total: proposal ? 'see options' : money(total),
    });
  };
  async function markSent() { try { await persist({ status: 'sent', sent_at: new Date().toISOString() }); } catch (x) { setErr((x as Error).message); } }

  async function approved(s: Signature) {
    const opt = signing; setSigning(null); setPresenting(false);
    try { await persist({ status: 'approved', approved_at: s.signed_at, selected_option: opt === 'single' ? null : (opt as Opt) }); await loadSigs(); flash('Approved and signed'); } catch (x) { setErr((x as Error).message); }
  }
  async function toJob() {
    try {
      if (est!.job_id) { go({ page: 'job', id: est!.job_id }); return; }
      const addr = cust ? [cust.street, cust.unit, cust.city, cust.state, cust.zip].filter(Boolean).join(', ') : '';
      const optTitle = est!.selected_option && est!.options ? ` (${est!.options[est!.selected_option].title})` : '';
      const j = await save<Partial<Job>>('jobs', {
        customer_id: est!.customer_id, title: (est!.title || 'Approved estimate') + optTitle, job_type: 'install', status: 'unscheduled', address: addr,
        description: `From estimate #${est!.number ?? ''}${optTitle}`, payment_status: 'unpaid', payment_link: '',
      });
      for (const [i, l] of chosenLines.entries()) {
        const { option: _o, id: _id, ...rest } = l;
        await save<Partial<JobItem>>('job_items', { ...rest, job_id: j.id, position: i });
      }
      await persist({ job_id: j.id });
      go({ page: 'job', id: j.id });
    } catch (x) { setErr((x as Error).message); }
  }

  const docTable = (ls: Line[]) => (
    <table className="table doc"><tbody>{ls.map((l, i) => (
      <tr key={i}><td>{l.name}{l.description && <small className="desc">{l.description}</small>}</td><td className="num">{Number(l.qty)} × {money(Number(l.unit_price))}</td><td className="num">{money(Number(l.qty) * Number(l.unit_price))}</td></tr>
    ))}</tbody></table>
  );

  return (
    <section className="doc-page">
      <div className="bar">
        <h1>{proposal ? 'Proposal' : 'Estimate'} {est.number ? `#${est.number}` : ''} <span className={`pill e-${est.status}`}>{est.status}</span></h1>
        <div className="row noprint">
          {cust && isManager(me) && <a className="btn ghost" href={`#/customer/${cust.id}`}>{customerName(cust)}</a>}
          <button className="ghost" onClick={() => window.print()}>Print / PDF</button>
        </div>
      </div>
      <Help>{proposal
        ? 'Build up to three options (Good, Better, Best) with different equipment. Then tap “Show options to customer”: they compare side by side, choose one and sign.'
        : 'List the work and prices, then text or email it, or have the customer approve and sign right here. For a replacement, turn it into a Good / Better / Best proposal.'}</Help>
      {err && <p className="err" role="alert">{err}</p>}
      <span className="ok toast" aria-live="polite">{saved}</span>
      <p className="print-only">{settings?.company_name} · {settings?.company_phone} · {settings?.license}<br />Customer: {customerName(cust)}, {[cust?.street, cust?.city].filter(Boolean).join(', ')}</p>

      <form onSubmit={onSave}>
        <div className="card grid">
          <label className="wide">Title<input value={est.title} disabled={locked} onChange={(e) => setEst({ ...est, title: e.target.value })} placeholder="Furnace and AC replacement" /></label>
          <label>Valid until<input type="date" value={est.valid_until ?? ''} disabled={locked} onChange={(e) => setEst({ ...est, valid_until: e.target.value || null })} /></label>
          <label className="wide">Note to the customer<textarea rows={2} value={est.message} disabled={locked} onChange={(e) => setEst({ ...est, message: e.target.value })} /></label>
        </div>

        {!proposal && (
          <div className="card">
            <h2>Services and parts</h2>
            {locked ? docTable(lines) : <ItemPicker prices={prices} lines={lines} setLines={setLines} onRemove={(l) => l.id && setRemoved([...removed, l.id])} />}
            <p className="total">Total <b>{money(total)}</b></p>
            {!locked && <button type="button" className="ghost noprint" onClick={makeProposal}>Turn into a Good / Better / Best proposal</button>}
          </div>
        )}

        {proposal && (
          <div className="options">
            {OPTS.map((o) => {
              const ol = optLines(o);
              const chosen = est.selected_option === o;
              if (locked && !chosen) return null;
              return (
                <div key={o} className={`card option opt-${o} ${chosen ? 'chosen' : ''}`}>
                  <span className="tier">{OPT_LABEL[o]}{chosen ? ' · chosen' : ''}</span>
                  {locked ? <h2>{est.options![o].title}</h2> : <label>Option name<input value={est.options![o].title} onChange={(e) => setOpt(o, 'title', e.target.value)} placeholder="96% furnace + 16 SEER2 AC" /></label>}
                  {locked ? <p>{est.options![o].description}</p> : <label>What's included / why choose it<textarea rows={3} value={est.options![o].description} onChange={(e) => setOpt(o, 'description', e.target.value)} placeholder="Brand and model, efficiency, warranty, comfort features" /></label>}
                  {locked ? docTable(ol) : <ItemPicker prices={prices} lines={ol} setLines={setOptLines(o)} onRemove={(l) => l.id && setRemoved([...removed, l.id])} />}
                  <p className="total">{OPT_LABEL[o]} total <b>{money(jobTotal(ol))}</b></p>
                </div>
              );
            })}
          </div>
        )}
        {!locked && <div className="actions noprint"><button>Save</button></div>}
      </form>

      {settings?.terms_estimate && <div className="card"><h2>Terms</h2><p className="terms-print">{settings.terms_estimate}</p></div>}

      <div className="card noprint">
        <h2>Send and approve</h2>
        <Help>Save first. Texts and emails open your phone's app with the message ready to send.</Help>
        <div className="row">
          {proposal && !locked && <button onClick={async () => { await persist(); setPresenting(true); }}>Show options to customer</button>}
          {!proposal && !locked && <button onClick={async () => { await persist(); setSigning('single'); }} disabled={!lines.length}>Customer approves and signs</button>}
          {cust?.phone && <a className="btn ghost" href={smsLink(cust.phone, message())} onClick={() => est.status === 'draft' && markSent()}>Text it</a>}
          {cust?.email && <a className="btn ghost" href={mailLink(cust.email, `Your ${proposal ? 'proposal' : 'estimate'} from ${settings?.company_name ?? ''}`, message())} onClick={() => est.status === 'draft' && markSent()}>Email it</a>}
          {locked && <button onClick={toJob}>{est.job_id ? 'Open job' : 'Turn into a job'}</button>}
          {!locked && est.status !== 'declined' && <button className="ghost" onClick={() => persist({ status: 'declined' })}>Mark declined</button>}
        </div>
      </div>

      {!!sigs.length && <div className="card"><h2>Customer approval</h2>{sigs.map((s) => <SignatureView key={s.id} s={s} />)}</div>}

      {presenting && proposal && (
        <div className="sheet present" role="dialog" aria-modal="true" aria-label="Choose an option">
          <div className="sheet-body wide-sheet">
            <div className="bar"><h1>{est.title || 'Your options'}</h1><button className="ghost" onClick={() => setPresenting(false)}>Close</button></div>
            {est.message && <p>{est.message}</p>}
            <div className="compare">
              {OPTS.filter((o) => optLines(o).length).map((o) => (
                <div key={o} className={`card option opt-${o}`}>
                  <span className="tier">{OPT_LABEL[o]}</span>
                  <h2>{est.options![o].title}</h2>
                  {est.options![o].description && <p className="desc-block">{est.options![o].description}</p>}
                  <ul className="incl">{optLines(o).map((l, i) => <li key={i}>{l.name}{Number(l.qty) !== 1 ? ` × ${Number(l.qty)}` : ''}</li>)}</ul>
                  <p className="price">{money(jobTotal(optLines(o)))}</p>
                  <button onClick={() => setSigning(o)}>Choose {est.options![o].title}</button>
                </div>
              ))}
            </div>
            <p className="hint">Financing is available through Optimus for qualified buyers.</p>
          </div>
        </div>
      )}

      {signing && (
        <SignDialog docType="estimate" docId={id} items={signing === 'single' ? lines : optLines(signing)}
          terms={settings?.terms_estimate ?? ''} defaultName={customerName(cust)} onDone={approved} onCancel={() => setSigning(null)} />
      )}
    </section>
  );
}
