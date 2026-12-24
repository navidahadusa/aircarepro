// CHICAGO AIRCARE PRO CRM ↔ QuickBooks Online.
// Supabase Edge Function (Deno). Deployed by .github/workflows/crm-functions.yml with --no-verify-jwt,
// because Intuit's OAuth redirect carries no Supabase login; every other route checks the caller's login itself.
//
// Secrets (Supabase → Edge Functions → Secrets, set by the workflow from GitHub secrets):
//   QBO_CLIENT_ID, QBO_CLIENT_SECRET   from the owner's app at developer.intuit.com (Keys & credentials)
//   QBO_ENV                            "production" (default) or "sandbox"
//   CRM_URL                            where to send the owner back after connecting (default https://aircareprohvac.com/crm/)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
//
// Routes: GET  /qbo/callback  (Intuit redirect)
//         POST /qbo  {action: status | connect | disconnect | push_invoice | sync_payments | record_payment | push_customers | import_customers}
//         POST /qbo  x-push-secret header (database trigger): {action: push_customer, customer_id}  → new CRM customer into QuickBooks

import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const CID = Deno.env.get('QBO_CLIENT_ID') ?? '';
const SECRET = Deno.env.get('QBO_CLIENT_SECRET') ?? '';
const SANDBOX = (Deno.env.get('QBO_ENV') ?? 'production') === 'sandbox';
const API = SANDBOX ? 'https://sandbox-quickbooks.api.intuit.com' : 'https://quickbooks.api.intuit.com';
const SB_URL = Deno.env.get('SUPABASE_URL')!;
const REDIRECT = `${SB_URL}/functions/v1/qbo/callback`;
const CRM_URL = Deno.env.get('CRM_URL') ?? 'https://aircareprohvac.com/crm/';
const MINOR = 'minorversion=75';
const db = createClient(SB_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class Fail extends Error { constructor(msg: string, public status = 400) { super(msg); } }

// ---------- signed OAuth state (no table needed) ----------
const enc = new TextEncoder();
async function hmac(data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data))))).replace(/[+/=]/g, '');
}
async function makeState(uid: string) { const p = `${uid}.${Date.now()}`; return `${p}.${await hmac(p)}`; }
async function readState(s: string) {
  const [uid, ts, sig] = s.split('.');
  if (!uid || !ts || sig !== (await hmac(`${uid}.${ts}`)) || Date.now() - Number(ts) > 15 * 60 * 1000) throw new Fail('Connection link expired. Start again from CRM Settings.');
  return uid;
}

// ---------- caller must be an active admin or office user ----------
async function requireManager(req: Request) {
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data } = await db.auth.getUser(jwt);
  if (!data.user) throw new Fail('Please sign in again.', 401);
  const { data: s } = await db.from('staff').select('id, role, active').eq('id', data.user.id).maybeSingle();
  if (!s?.active || !['admin', 'office'].includes(s.role)) throw new Fail('Only the owner or office can use QuickBooks.', 403);
  return s as { id: string; role: string };
}

// ---------- tokens ----------
async function tokenRequest(body: Record<string, string>) {
  const r = await fetch('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer', {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(`${CID}:${SECRET}`)}`, 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams(body),
  });
  const t = await r.json();
  if (!r.ok) throw new Fail(`QuickBooks sign-in failed: ${t.error_description ?? t.error ?? r.status}`);
  return t as { access_token: string; refresh_token: string; expires_in: number; x_refresh_token_expires_in: number };
}
const later = (s: number) => new Date(Date.now() + s * 1000).toISOString();

async function conn() {
  const { data } = await db.from('qbo_connection').select('*').eq('id', 1).maybeSingle();
  if (!data) throw new Fail('QuickBooks is not connected. Connect it in CRM Settings.');
  if (new Date(data.access_expires_at).getTime() - Date.now() < 120000) {
    const t = await tokenRequest({ grant_type: 'refresh_token', refresh_token: data.refresh_token });
    const patch = { access_token: t.access_token, refresh_token: t.refresh_token, access_expires_at: later(t.expires_in), refresh_expires_at: later(t.x_refresh_token_expires_in) };
    await db.from('qbo_connection').update(patch).eq('id', 1);
    Object.assign(data, patch);
  }
  return data as { realm_id: string; access_token: string; company_name: string; last_sync_at: string | null };
}

async function qbo(path: string, init: RequestInit = {}) {
  const c = await conn();
  const url = `${API}/v3/company/${c.realm_id}/${path}${path.includes('?') ? '&' : '?'}${MINOR}`;
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${c.access_token}`, Accept: 'application/json', 'Content-Type': 'application/json', ...(init.headers ?? {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = body?.Fault?.Error?.[0];
    throw new Fail(`QuickBooks: ${e?.Message ?? r.statusText}${e?.Detail ? ' (' + e.Detail + ')' : ''}`, r.status === 401 ? 401 : 400);
  }
  return body;
}
const query = async (sql: string) => (await qbo(`query?query=${encodeURIComponent(sql)}`)).QueryResponse ?? {};
const q = (s: string) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const digits = (p = '') => p.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');

// ---------- customers ----------
type Cust = { id: string; first_name: string; last_name: string; company: string; phone: string; email: string; street: string; unit: string; city: string; state: string; zip: string; qbo_id: string };
const displayName = (c: Cust) => ([c.first_name, c.last_name].filter(Boolean).join(' ') || c.company || 'Customer').trim().slice(0, 100);

async function ensureQboCustomer(c: Cust): Promise<string> {
  if (c.qbo_id) return c.qbo_id;
  let name = displayName(c);
  // reuse a QuickBooks customer with the same email or name, so nothing is duplicated
  if (c.email) {
    const r = await query(`select Id from Customer where PrimaryEmailAddr = '${q(c.email)}'`).catch(() => ({}));
    const hit = (r as { Customer?: { Id: string }[] }).Customer?.[0];
    if (hit) { await db.from('customers').update({ qbo_id: hit.Id }).eq('id', c.id); return hit.Id; }
  }
  const byName = (await query(`select Id, PrimaryPhone, PrimaryEmailAddr from Customer where DisplayName = '${q(name)}'`)).Customer?.[0];
  if (byName) {
    const samePerson = (!c.phone || digits(byName.PrimaryPhone?.FreeFormNumber) === digits(c.phone) || !byName.PrimaryPhone) && (!c.email || !byName.PrimaryEmailAddr || byName.PrimaryEmailAddr.Address?.toLowerCase() === c.email.toLowerCase());
    if (samePerson) { await db.from('customers').update({ qbo_id: byName.Id }).eq('id', c.id); return byName.Id; }
    name = `${name} (${digits(c.phone).slice(-4) || c.id.slice(0, 4)})`; // QuickBooks display names must be unique
  }
  const body: Record<string, unknown> = { DisplayName: name, GivenName: c.first_name || undefined, FamilyName: c.last_name || undefined, CompanyName: c.company || undefined };
  if (c.phone) body.PrimaryPhone = { FreeFormNumber: c.phone };
  if (c.email) body.PrimaryEmailAddr = { Address: c.email };
  if (c.street || c.city) body.BillAddr = { Line1: [c.street, c.unit].filter(Boolean).join(' '), City: c.city, CountrySubDivisionCode: c.state || 'IL', PostalCode: c.zip, Country: 'USA' };
  const created = (await qbo('customer', { method: 'POST', body: JSON.stringify(body) })).Customer;
  await db.from('customers').update({ qbo_id: created.Id }).eq('id', c.id);
  return created.Id as string;
}

let serviceItem = '';
async function itemId() {
  if (serviceItem) return serviceItem;
  const r = await query(`select Id from Item where Name = 'Services'`);
  serviceItem = r.Item?.[0]?.Id ?? (await query(`select Id from Item where Type = 'Service' maxresults 1`)).Item?.[0]?.Id;
  if (!serviceItem) throw new Fail('QuickBooks has no Service item. Add one called "Services" in QuickBooks (Products and services).');
  return serviceItem;
}

// ---------- invoices ----------
// The company has a second A/R account ("Allowance for doubtful accounts", a sub-account), and QuickBooks
// picked it as the default for new invoices. Always post invoices to the main, top-level A/R account.
let arAccount: string | undefined;
async function arAccountId() {
  if (arAccount) return arAccount;
  const r = await query(`select Id, Name, SubAccount from Account where AccountType = 'Accounts Receivable' and Active = true`);
  const all = (r.Account ?? []) as { Id: string; Name: string; SubAccount?: boolean }[];
  const main = all.find((a) => !a.SubAccount && /^accounts receivable/i.test(a.Name)) ?? all.find((a) => !a.SubAccount);
  arAccount = main?.Id;
  return arAccount;
}

async function pushInvoice(invoiceId: string) {
  const { data: inv } = await db.from('invoices').select('*').eq('id', invoiceId).maybeSingle();
  if (!inv) throw new Fail('Invoice not found.');
  if (inv.status === 'void') throw new Fail('This invoice is void.');
  const { data: c } = await db.from('customers').select('*').eq('id', inv.customer_id).maybeSingle();
  if (!c) throw new Fail('Customer not found.');
  const custId = await ensureQboCustomer(c as Cust);
  const item = await itemId();
  const lines = (inv.items as { name: string; description: string; qty: number; unit_price: number }[]).filter((l) => Number(l.qty) && Number(l.unit_price) >= 0).map((l) => ({
    DetailType: 'SalesItemLineDetail', Amount: Math.round(Number(l.qty) * Number(l.unit_price) * 100) / 100,
    Description: [l.name, l.description].filter(Boolean).join(': ').slice(0, 4000),
    SalesItemLineDetail: { ItemRef: { value: item }, Qty: Number(l.qty), UnitPrice: Number(l.unit_price) },
  }));
  if (!lines.length) throw new Fail('The invoice has no lines.');
  const body: Record<string, unknown> = {
    CustomerRef: { value: custId }, Line: lines, TxnDate: (inv.sent_at ?? inv.created_at).slice(0, 10),
    PrivateNote: `CRM invoice #${inv.number}`, AllowOnlineCreditCardPayment: true, AllowOnlineACHPayment: true,
  };
  const ar = await arAccountId();
  if (ar) body.ARAccountRef = { value: ar };
  if (inv.due_date) body.DueDate = inv.due_date;
  if (c.email) body.BillEmail = { Address: c.email };
  if (inv.notes) body.CustomerMemo = { value: String(inv.notes).slice(0, 1000) };

  let saved;
  if (inv.qbo_id) {
    const cur = (await qbo(`invoice/${inv.qbo_id}`)).Invoice;
    if (Number(cur.Balance) < Number(cur.TotalAmt)) throw new Fail('A payment is already recorded on this invoice in QuickBooks, so it can no longer be changed from the CRM.');
    saved = (await qbo('invoice', { method: 'POST', body: JSON.stringify({ ...body, Id: cur.Id, SyncToken: cur.SyncToken, sparse: true }) })).Invoice;
  } else {
    saved = (await qbo('invoice', { method: 'POST', body: JSON.stringify(body) })).Invoice;
  }
  // QuickBooks gives a customer "Pay now" link when online payments are on and the invoice has an email
  const withLink = (await qbo(`invoice/${saved.Id}?include=invoiceLink`)).Invoice;
  const link: string = withLink.InvoiceLink ?? '';
  const patch: Record<string, unknown> = { qbo_id: saved.Id, qbo_doc_number: saved.DocNumber ?? '', qbo_synced_at: new Date().toISOString() };
  if (link) patch.payment_link = link;
  await db.from('invoices').update(patch).eq('id', inv.id);
  return { qbo_id: saved.Id, doc_number: saved.DocNumber, link, total: saved.TotalAmt, note: link ? '' : (c.email ? 'QuickBooks did not return a Pay link. Check that QuickBooks Payments (card/bank) is turned on.' : 'Add the customer\'s email in the CRM and send again: QuickBooks only makes a Pay link for invoices with an email.') };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

// Payments the customer made online (full, partial, or split across cards) come back as CRM payment rows.
// Payments recorded in the CRM are also recorded in QuickBooks (record_payment), so QuickBooks' paid amount
// minus everything the CRM already has = what is new.
async function syncPayments(userId: string | null) {
  const { data: open } = await db.from('invoices').select('id, number, qbo_id, job_id, customer_id').in('status', ['sent', 'draft', 'partial']).neq('qbo_id', '');
  let paid = 0, partial = 0;
  const rows = open ?? [];
  for (let i = 0; i < rows.length; i += 50) {
    const chunk = rows.slice(i, i + 50);
    const r = await query(`select Id, Balance, TotalAmt from Invoice where Id in (${chunk.map((x) => `'${q(x.qbo_id)}'`).join(',')})`);
    for (const qi of (r.Invoice ?? []) as { Id: string; Balance: number; TotalAmt: number }[]) {
      const inv = chunk.find((x) => x.qbo_id === qi.Id)!;
      const qboPaid = r2(Number(qi.TotalAmt) - Number(qi.Balance));
      if (qboPaid <= 0) continue;
      const { data: pays } = await db.from('invoice_payments').select('amount').eq('invoice_id', inv.id);
      const crmPaid = r2((pays ?? []).reduce((t, p) => t + Number(p.amount), 0));
      const fresh = r2(qboPaid - crmPaid);
      const now = new Date().toISOString();
      if (fresh > 0.009) {
        await db.from('invoice_payments').insert({ invoice_id: inv.id, amount: fresh, method: 'quickbooks', reference: 'QuickBooks online', paid_at: now, created_by: userId });
        await db.from('activities').insert({ kind: 'system', customer_id: inv.customer_id, invoice_id: inv.id, job_id: inv.job_id, body: `Online payment $${fresh.toFixed(2)} on invoice #${inv.number} (QuickBooks). ${Number(qi.Balance) > 0 ? `Balance $${Number(qi.Balance).toFixed(2)}.` : 'Paid in full.'}`, created_by: userId });
      }
      if (Number(qi.Balance) === 0 && Number(qi.TotalAmt) > 0) {
        await db.from('invoices').update({ status: 'paid', paid_at: now }).eq('id', inv.id);
        if (inv.job_id) await db.from('jobs').update({ payment_status: 'paid', paid_at: now }).eq('id', inv.job_id);
        paid++;
      } else {
        await db.from('invoices').update({ status: 'partial' }).eq('id', inv.id);
        partial++;
      }
    }
  }
  await db.from('qbo_connection').update({ last_sync_at: new Date().toISOString() }).eq('id', 1);
  return { checked: rows.length, paid, partial };
}

const QBO_METHOD: Record<string, string> = { cash: 'Cash', check: 'Check', card: 'Credit Card', zelle: 'Zelle', financing: 'Financing', other: 'Other' };
async function recordPayment(paymentId: string) {
  const { data: p } = await db.from('invoice_payments').select('*').eq('id', paymentId).maybeSingle();
  if (!p) throw new Fail('Payment not found.');
  if (p.method === 'quickbooks' || p.qbo_payment_id) return { skipped: true };
  const { data: inv } = await db.from('invoices').select('id, number, qbo_id').eq('id', p.invoice_id).maybeSingle();
  if (!inv?.qbo_id) return { skipped: true };
  const qi = (await qbo(`invoice/${inv.qbo_id}`)).Invoice;
  const body: Record<string, unknown> = {
    CustomerRef: { value: qi.CustomerRef.value }, TotalAmt: Number(p.amount), TxnDate: String(p.paid_at).slice(0, 10),
    PrivateNote: `CRM payment on invoice #${inv.number} (${p.method}${p.reference ? ', ' + p.reference : ''})`,
    Line: [{ Amount: Number(p.amount), LinkedTxn: [{ TxnId: inv.qbo_id, TxnType: 'Invoice' }] }],
  };
  // The payment must use the same A/R account as the invoice it pays
  if (qi.ARAccountRef?.value) body.ARAccountRef = { value: qi.ARAccountRef.value };
  if (p.reference) body.PaymentRefNum = String(p.reference).slice(0, 21);
  const name = QBO_METHOD[p.method];
  if (name) { const m = (await query(`select Id from PaymentMethod where Name = '${q(name)}'`).catch(() => ({}))) as { PaymentMethod?: { Id: string }[] }; if (m.PaymentMethod?.[0]) body.PaymentMethodRef = { value: m.PaymentMethod[0].Id }; }
  const saved = (await qbo('payment', { method: 'POST', body: JSON.stringify(body) })).Payment;
  await db.from('invoice_payments').update({ qbo_payment_id: saved.Id }).eq('id', p.id);
  return { qbo_payment_id: saved.Id };
}

async function pushCustomers() {
  const { data } = await db.from('customers').select('*').eq('qbo_id', '').limit(200);
  let n = 0; const errors: string[] = [];
  for (const c of (data ?? []) as Cust[]) {
    if (!displayName(c) || (!c.first_name && !c.last_name && !c.company)) continue;
    try { await ensureQboCustomer(c); n++; } catch (e) { errors.push(`${displayName(c)}: ${(e as Error).message}`); }
  }
  return { pushed: n, remaining: Math.max(0, (data?.length ?? 0) - n - errors.length), errors: errors.slice(0, 5) };
}

async function importCustomers() {
  const r = await query(`select * from Customer where Active = true maxresults 1000`);
  const { data: existing } = await db.from('customers').select('id, first_name, last_name, company, phone, email, qbo_id, tags');
  const list = existing ?? [];
  let added = 0, linked = 0;
  for (const qc of (r.Customer ?? []) as Record<string, any>[]) {
    if (/^sample customer$/i.test(qc.DisplayName ?? '')) continue;
    if (list.some((x) => x.qbo_id === qc.Id)) continue;
    const phone = qc.PrimaryPhone?.FreeFormNumber ?? qc.Mobile?.FreeFormNumber ?? '';
    const email = qc.PrimaryEmailAddr?.Address ?? '';
    const name = `${qc.GivenName ?? ''} ${qc.FamilyName ?? ''}`.trim() || qc.DisplayName;
    const match = list.find((x) => (phone && digits(x.phone) && digits(x.phone) === digits(phone)) || (email && x.email?.toLowerCase() === email.toLowerCase()) || `${x.first_name} ${x.last_name}`.trim().toLowerCase() === String(name).toLowerCase());
    if (match) {
      await db.from('customers').update({ qbo_id: qc.Id, tags: [...new Set([...(match.tags ?? []), 'QuickBooks'])] }).eq('id', match.id);
      match.qbo_id = qc.Id; linked++;
    } else {
      const a = qc.BillAddr ?? {};
      const { data: row } = await db.from('customers').insert({
        first_name: qc.GivenName ?? (qc.FamilyName ? '' : qc.DisplayName), last_name: qc.FamilyName ?? '', company: qc.CompanyName ?? '', phone, email,
        street: a.Line1 ?? '', city: a.City ?? '', state: a.CountrySubDivisionCode ?? 'IL', zip: a.PostalCode ?? '', qbo_id: qc.Id, tags: ['QuickBooks'],
      }).select('id, first_name, last_name, company, phone, email, qbo_id, tags').single();
      if (row) list.push(row);
      added++;
    }
  }
  return { added, linked };
}

// ---------- server ----------
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  try {
    if (!CID || !SECRET) throw new Fail('QuickBooks keys are not set up yet (QBO_CLIENT_ID / QBO_CLIENT_SECRET).');

    if (req.method === 'GET' && url.pathname.endsWith('/callback')) {
      const back = (msg: string) => Response.redirect(`${CRM_URL}#/settings?qbo=${encodeURIComponent(msg)}`, 302);
      if (url.searchParams.get('error')) return back(`not connected: ${url.searchParams.get('error')}`);
      const uid = await readState(url.searchParams.get('state') ?? '');
      const realm = url.searchParams.get('realmId') ?? '';
      const t = await tokenRequest({ grant_type: 'authorization_code', code: url.searchParams.get('code') ?? '', redirect_uri: REDIRECT });
      await db.from('qbo_connection').upsert({ id: 1, realm_id: realm, access_token: t.access_token, refresh_token: t.refresh_token, access_expires_at: later(t.expires_in), refresh_expires_at: later(t.x_refresh_token_expires_in), connected_by: uid, connected_at: new Date().toISOString() });
      const info = await qbo(`companyinfo/${realm}`).catch(() => null);
      if (info?.CompanyInfo?.CompanyName) await db.from('qbo_connection').update({ company_name: info.CompanyInfo.CompanyName }).eq('id', 1);
      return back('connected');
    }

    const body = await req.json().catch(() => ({}));

    // From the database (header x-push-secret): a customer was just added in the CRM → create it in QuickBooks too;
    // or the 5-minute schedule asking for online payments (sync_payments).
    const hook = req.headers.get('x-push-secret');
    if (hook) {
      const { data: pc } = await db.from('push_config').select('hook_secret').eq('id', 1).single();
      if (!pc?.hook_secret || hook !== pc.hook_secret) throw new Fail('Forbidden', 403);
      if (body.action !== 'push_customer' && body.action !== 'sync_payments') throw new Fail('Unknown action.');
      const { data: qc } = await db.from('qbo_connection').select('id').eq('id', 1).maybeSingle();
      if (!qc) return json({ skipped: 'QuickBooks not connected' });
      // From the database schedule (every 5 minutes): bring online payments in, which fires the "Payment received" notification.
      if (body.action === 'sync_payments') return json(await syncPayments(null));
      const { data: c } = await db.from('customers').select('*').eq('id', String(body.customer_id ?? '')).maybeSingle();
      if (!c || c.qbo_id || (!c.first_name && !c.last_name && !c.company)) return json({ skipped: true });
      return json({ qbo_id: await ensureQboCustomer(c as Cust) });
    }

    const me = await requireManager(req);
    const { action, invoice_id, payment_id } = body;
    switch (action) {
      case 'status': {
        const { data } = await db.from('qbo_connection').select('realm_id, company_name, connected_at, last_sync_at, refresh_expires_at').eq('id', 1).maybeSingle();
        return json({ connected: !!data, sandbox: SANDBOX, ...(data ?? {}) });
      }
      case 'connect': {
        const scope = encodeURIComponent('com.intuit.quickbooks.accounting');
        return json({ url: `https://appcenter.intuit.com/connect/oauth2?client_id=${CID}&response_type=code&scope=${scope}&redirect_uri=${encodeURIComponent(REDIRECT)}&state=${encodeURIComponent(await makeState(me.id))}` });
      }
      case 'disconnect': {
        if (me.role !== 'admin') throw new Fail('Only the owner can disconnect QuickBooks.', 403);
        const { data } = await db.from('qbo_connection').select('refresh_token').eq('id', 1).maybeSingle();
        if (data) await fetch('https://developer.api.intuit.com/v2/oauth2/tokens/revoke', { method: 'POST', headers: { Authorization: `Basic ${btoa(`${CID}:${SECRET}`)}`, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ token: data.refresh_token }) }).catch(() => {});
        await db.from('qbo_connection').delete().eq('id', 1);
        return json({ connected: false });
      }
      case 'push_invoice': return json(await pushInvoice(String(invoice_id ?? '')));
      case 'sync_payments': return json(await syncPayments(me.id));
      case 'record_payment': return json(await recordPayment(String(payment_id ?? '')));
      case 'push_customers': return json(await pushCustomers());
      case 'import_customers': return json(await importCustomers());
      default: throw new Fail('Unknown action.');
    }
  } catch (e) {
    const f = e instanceof Fail ? e : new Fail((e as Error).message ?? 'Error', 500);
    if (req.method === 'GET') return Response.redirect(`${CRM_URL}#/settings?qbo=${encodeURIComponent('error: ' + f.message)}`, 302);
    return json({ error: f.message }, f.status);
  }
});
