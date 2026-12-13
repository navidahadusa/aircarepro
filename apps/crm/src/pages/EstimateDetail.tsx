import { ViewedLine } from '../components/NotificationBell';
import { useEffect, useState } from 'react';
import {
  customerName, fill, get, getSettings, jobTotal, list, mailLink, money, OPTS, publicLink, remove, save, smsLink,
  type Customer, type Estimate, type EstimateItem, type EstimateTemplate, type Job, type JobItem, type Opt, type PriceItem, type Settings, type Signature,
} from '../lib/db';
import ItemPicker from '../components/ItemPicker';
import { SignatureView, SignDialog } from '../components/Sign';
import { Help } from '../components/Help';
import { go, isManager, useMe } from '../App';
import { AC_TONS, buildTemplate, FURNACE_LABEL, FURNACE_SIZES, STEAM_SIZES, TEMPLATE_LABEL, templateLines, WATER_SIZES, type TemplateKind } from '../lib/templates';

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
  const [tpl, setTpl] = useState<{ kind: TemplateKind; furnace: string; tons: string; steam: string; water: string }>({ kind: 'ac-furnace', furnace: '070', tons: '36', steam: '35', water: '100' });
  const [scope, setScope] = useState(true);
  const [saved_tpls, setSavedTpls] = useState<EstimateTemplate[]>([]);
  const [tplId, setTplId] = useState('');
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');

  const loadTpls = () => list<EstimateTemplate>('estimate_templates', { order: 'name', ascending: true }).then((t) => { setSavedTpls(t); setTplId((cur) => cur || t[0]?.id || ''); }).catch(() => setSavedTpls([]));
  const loadSigs = () => list<Signature>('signatures', { eq: ['doc_id', id], order: 'signed_at' }).then((s) => setSigs(s.filter((x) => x.doc_type === 'estimate')));
  useEffect(() => {
    get<Estimate>('estimates', id).then((e) => {
      setEst(e);
      if (e) get<Customer>('customers', e.customer_id).then(setCust);
      if (e && !e.public_token) setErr('This estimate has no customer link code. Make sure the v4 database update ran in Supabase, then reload the page.');
    });
    list<PriceItem>('price_items', { order: 'name', ascending: true }).then((p) => setPrices(p.filter((x) => x.active)));
    list<EstimateItem>('estimate_items', { eq: ['estimate_id', id], order: 'position', ascending: true }).then(setLines);
    getSettings().then(setSettings);
    loadTpls();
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
  function applyTemplate() {
    if (lines.length && !confirm('Replace the current items with this template?')) return;
    for (const l of lines) if (l.id) setRemoved((r) => [...r, l.id!]);
    const spec = buildTemplate(tpl.kind, tpl.furnace, tpl.tons, tpl.kind === 'boiler-steam' ? tpl.steam : tpl.water);
    const next: Line[] = [];
    const scopeCats = [...(tpl.kind === 'furnace' || tpl.kind === 'ac-furnace' ? ['Install scope - Furnace / AH'] : []), ...(tpl.kind === 'ac' || tpl.kind === 'ac-furnace' ? ['Install scope - A/C'] : [])];
    const scopeItems = scope ? prices.filter((p) => scopeCats.includes(p.category)) : [];
    for (const o of OPTS) {
      const ls = templateLines(spec[o], prices, o);
      for (const p of scopeItems) if (!ls.some((l) => l.price_item_id === p.id)) ls.push({ price_item_id: p.id, kind: p.kind, name: p.name, description: p.description, qty: 1, unit_price: p.price ?? 0, taxable: p.taxable, position: ls.length, option: o });
      next.push(...ls);
    }
    setLines(next);
    setEst({ ...est!, title: est!.title || TEMPLATE_LABEL[tpl.kind], options: { good: { title: spec.good.title, description: spec.good.description }, better: { title: spec.better.title, description: spec.better.description }, best: { title: spec.best.title, description: spec.best.description } } });
    flash('Template added: check sizes and prices, then Save');
  }
  function applySaved() {
    const t = saved_tpls.find((x) => x.id === tplId); if (!t) return;
    if (lines.length && !confirm(`Replace the current items with "${t.name}"?`)) return;
    for (const l of lines) if (l.id) setRemoved((r) => [...r, l.id!]);
    const opts = t.options ?? null;
    setLines(t.items.map((i, n) => ({ price_item_id: i.price_item_id, kind: i.kind, name: i.name, description: i.description, qty: Number(i.qty) || 1, unit_price: Number(i.unit_price) || 0, taxable: !!i.taxable, position: n, option: opts ? (i.option ?? 'good') : null })));
    setEst({ ...est!, title: est!.title || t.name.replace(/\s*\(\d options?\)$/, ''), options: opts });
    flash('Template added: add the equipment and prices, then Save');
  }
  async function saveAsTemplate() {
    const name = prompt('Template name', est!.title || 'My proposal');
    if (!name) return;
    try {
      const items = lines.map((l) => ({ option: proposal ? (l.option ?? 'good') : null, name: l.name, description: l.description, kind: l.kind, qty: Number(l.qty), unit_price: Number(l.unit_price), taxable: l.taxable, price_item_id: l.price_item_id }));
      const ex = saved_tpls.find((x) => x.name.toLowerCase() === name.toLowerCase());
      if (ex && !confirm(`Replace the template "${ex.name}"?`)) return;
      await save('estimate_templates', { ...(ex ? { id: ex.id } : {}), name, description: est!.message || '', options: est!.options ?? null, items, updated_at: new Date().toISOString() });
      await loadTpls(); flash('Saved as a template');
    } catch (x) { setErr((x as Error).message); }
  }
  async function deleteTemplate() {
    const t = saved_tpls.find((x) => x.id === tplId); if (!t || !confirm(`Delete the template "${t.name}"? Estimates already made from it stay as they are.`)) return;
    try { await remove('estimate_templates', t.id); setTplId(''); await loadTpls(); flash('Template deleted'); } catch (x) { setErr((x as Error).message); }
  }
  async function copyLink() {
    await persist();
    try { await navigator.clipboard.writeText(publicLink(est!.public_token)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { prompt('Copy this link:', publicLink(est!.public_token)); }
  }

  const setOpt = (o: Opt, k: 'title' | 'description', v: string) => setEst({ ...est!, options: { ...(est!.options ?? DEFAULT_OPTIONS), [o]: { ...(est!.options ?? DEFAULT_OPTIONS)[o], [k]: v } } });

  const message = () => {
    const items = proposal
      ? OPTS.filter((o) => optLines(o).length).map((o) => `${est.options![o].title} ${money(jobTotal(optLines(o)))}`).join(' / ')
      : lines.map((l) => l.name).join(', ');
    const link = publicLink(est.public_token);
    const tplText = settings?.msg_estimate ?? '';
    const text = fill(tplText, {
      customer: cust?.first_name || customerName(cust), company: settings?.company_name ?? '', number: String(est.number ?? ''),
      items, total: proposal ? 'see options' : money(total), link,
    });
    return link && !tplText.includes('{link}') ? `${text} View and approve online: ${link}` : text;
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
        await save<Partial<JobItem>>('job_items', {
          job_id: j.id, price_item_id: l.price_item_id, kind: l.kind, name: l.name, description: l.description,
          qty: l.qty, unit_price: l.unit_price, taxable: l.taxable, position: i,
        });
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
      <ViewedLine doc={est} />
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

        {!locked && (
          <div className="card noprint tplbox">
            <h2>Start from a ready proposal</h2>
            <Help>Pick the job type and size. Good / Better / Best fill in with Comfortmaker (furnaces, AC, heat pumps) or Weil-McLain (boilers) equipment, labor, permit and removal from your price book. Then adjust anything.</Help>
            <div className="grid">
              <label>Job type<select value={tpl.kind} onChange={(e) => setTpl({ ...tpl, kind: e.target.value as TemplateKind })}>{Object.entries(TEMPLATE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              {(tpl.kind === 'furnace' || tpl.kind === 'ac-furnace') && <label>Furnace size (input)<select value={tpl.furnace} onChange={(e) => setTpl({ ...tpl, furnace: e.target.value })}>{FURNACE_SIZES.map((f) => <option key={f} value={f}>{FURNACE_LABEL[f]}</option>)}</select></label>}
              {(tpl.kind === 'ac' || tpl.kind === 'ac-furnace') && <label>AC / heat pump size<select value={tpl.tons} onChange={(e) => setTpl({ ...tpl, tons: e.target.value })}>{Object.entries(AC_TONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
              {tpl.kind === 'boiler-steam' && <label>Steam radiation (EDR)<select value={tpl.steam} onChange={(e) => setTpl({ ...tpl, steam: e.target.value })}>{Object.entries(STEAM_SIZES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
              {tpl.kind === 'boiler-water' && <label>Boiler size needed<select value={tpl.water} onChange={(e) => setTpl({ ...tpl, water: e.target.value })}>{Object.entries(WATER_SIZES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
              {(tpl.kind !== 'boiler-steam' && tpl.kind !== 'boiler-water') && <label className="check"><input type="checkbox" checked={scope} onChange={(e) => setScope(e.target.checked)} /> Add the install scope checklist ($0 included items)</label>}
              <div className="actions"><button type="button" onClick={applyTemplate}>Use this template</button></div>
            </div>
            <h2 style={{ marginTop: '1.5rem' }}>Your saved templates</h2>
            <Help>Proposals you saved, like your Housecall Pro templates. Pick one, tap Use, then add the equipment and prices. To make your own, build a proposal and tap “Save as template” below.</Help>
            {saved_tpls.length ? (
              <div className="grid">
                <label className="wide">Template<select value={tplId} onChange={(e) => setTplId(e.target.value)}>{saved_tpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
                {saved_tpls.find((t) => t.id === tplId)?.description && <p className="hint wide">{saved_tpls.find((t) => t.id === tplId)!.description}</p>}
                <div className="actions">
                  <button type="button" onClick={applySaved}>Use</button>
                  {isManager(me) && <button type="button" className="ghost" onClick={deleteTemplate}>Delete template</button>}
                </div>
              </div>
            ) : <p className="empty">No saved templates yet.</p>}
          </div>
        )}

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
        {!locked && <div className="actions noprint"><button>Save</button>{isManager(me) && !!lines.length && <button type="button" className="ghost" onClick={saveAsTemplate}>Save as template</button>}</div>}
      </form>

      {settings?.terms_estimate && <div className="card"><h2>Terms</h2><p className="terms-print">{settings.terms_estimate}</p></div>}

      <div className="card noprint">
        <h2>Send and approve</h2>
        <Help>The text and email include a private link. The customer opens it on their phone, compares the options, chooses one and signs. You'll see it here as Approved.</Help>
        {est.public_token ? (
          <div className="linkbox">
            <label>Customer link
              <input readOnly value={publicLink(est.public_token)} onFocus={(e) => e.target.select()} />
            </label>
            <label>Text message that will be sent
              <textarea readOnly rows={3} value={message()} />
            </label>
          </div>
        ) : <p className="notice">No customer link yet: run the v4 database update in Supabase, then reload this page.</p>}
        <div className="row">
          {proposal && !locked && <button onClick={async () => { await persist(); setPresenting(true); }}>Show options to customer</button>}
          {!proposal && !locked && <button onClick={async () => { await persist(); setSigning('single'); }} disabled={!lines.length}>Customer approves and signs</button>}
          {cust?.phone && <a className="btn ghost" href={smsLink(cust.phone, message())} onClick={() => est.status === 'draft' && markSent()}>Text link to customer</a>}
          {est.public_token && <button type="button" className="ghost" onClick={copyLink}>{copied ? 'Link copied' : 'Copy customer link'}</button>}
          {est.public_token && <a className="btn ghost" href={publicLink(est.public_token)} target="_blank" rel="noopener">Preview what the customer sees</a>}
          {cust?.email && <a className="btn ghost" href={mailLink(cust.email, `Your ${proposal ? 'proposal' : 'estimate'} from ${settings?.company_name ?? ''}`, message())} onClick={() => est.status === 'draft' && markSent()}>Email link to customer</a>}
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
