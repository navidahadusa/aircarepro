// CHICAGO AIRCARE PRO CRM: leads from Yelp, Thumbtack and other lead sites (owner 2026-12-26).
// Supabase Edge Function (Deno), deployed with verify_jwt = false. Two ways in:
//
// 1. Email (no Zapier needed): Yelp and Thumbtack email every new lead to info@aircareprohvac.com, and the
//    owner's Gmail forwards the AI receptionist's (Reception.ai) call summaries there. A Hostinger
//    mailbox webhook ("message.received") calls this function with `Authorization: Bearer <webhook secret>`.
//    The function then reads the newest messages in the inbox through the Hostinger Mail API, picks the lead
//    emails from Yelp and Thumbtack, and turns each one into a lead. Function secrets: MAIL_API_TOKEN, MAIL_MAILBOX_ID.
//    The webhook secret is kept in public.lead_intake_config.webhook_secret (server-only).
//
// 2. Direct POST with the intake key (?key=... or header x-intake-key, also in public.lead_intake_config):
//
// POST JSON (field names are forgiving, so a Zapier step or an email-forwarding step can map whatever it has):
//   { source: "yelp" | "thumbtack" | ..., name, phone, email, city, zip, address, service, message,
//     external_id, subject, body }
// → creates a lead (status "new") and a "New lead" notification, which the existing trigger pushes to the
//   owner's and office's phones. The same external_id twice is ignored (Zapier retries, duplicate emails).

import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const SOURCES = ['google-ads', 'lsa', 'gbp', 'website', 'yelp', 'thumbtack', 'meta', 'referral', 'repeat', 'nextdoor', 'phone', 'other'];
const LABEL: Record<string, string> = { yelp: 'Yelp', thumbtack: 'Thumbtack', nextdoor: 'Nextdoor', 'google-ads': 'Google Ads', lsa: 'Local Services Ads', gbp: 'Google', meta: 'Facebook' };

function pick(o: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const v = o[k] ?? o[k.toLowerCase()] ?? o[k.replace(/_/g, '')];
    if (v !== undefined && v !== null && String(v).trim()) return String(v).trim();
  }
  return '';
}
const clip = (s: string, n: number) => s.replace(/\s+\n/g, '\n').slice(0, n);

// Pull a phone number or email out of free text (a forwarded lead email) when no field carried one.
const phoneIn = (t: string) => (t.match(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/) ?? [''])[0];
const emailIn = (t: string) => (t.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) ?? [''])[0];

// ---------- email leads (Hostinger Mail API) ----------
const MAIL = 'https://api.mail.hostinger.com/api/v1';
// The Mail API token and mailbox id: function secrets if set, otherwise the server-only lead_intake_config row
let MAIL_TOKEN = Deno.env.get('MAIL_API_TOKEN') ?? '';
let MAILBOX = Deno.env.get('MAIL_MAILBOX_ID') ?? '';
async function mail(path: string) {
  const r = await fetch(`${MAIL}/mailboxes/${MAILBOX}${path}`, { headers: { Authorization: `Bearer ${MAIL_TOKEN}` } });
  if (!r.ok) throw new Error(`Mail API ${r.status}`);
  return (await r.json()).data;
}
type Msg = { uid: number; subject?: string; from?: { address?: string; name?: string }; date?: string };

// Which emails are new leads (not reviews, tips or score updates)
function leadSource(m: Msg): 'yelp' | 'thumbtack' | 'phone' | '' {
  const from = (m.from?.address ?? '').toLowerCase(), sub = m.subject ?? '';
  // Reception.ai (the AI receptionist on the business line), forwarded from the owner's Gmail
  if (/^(Fwd?:\s*)?(Call summary:|New urgent message|New message from)/i.test(sub) && /Reception\.ai|elevenlabs/i.test(`${from} ${m.from?.name ?? ''} ${sub}`)) return 'phone';
  if (from.endsWith('yelp.com') && /^(New Lead:|You received a new lead|New request|New Message from)/i.test(sub)) return 'yelp';
  if (from.includes('thumbtack.com') && /(new lead|lead from|new request|wants|needs|quote|direct lead|message from)/i.test(sub)) return 'thumbtack';
  return '';
}

// Yelp: "New Lead: Reply to Noritaka M.'s HVAC system repair" + the questions and answers in the body
function parseYelp(sub: string, text: string) {
  const t = text.replace(/[\u034f\u200b-\u200d\ufeff]/g, '').replace(/[ \t]+/g, ' ');
  let name = '', service = '';
  const m = sub.match(/Reply to (.+?)['’]s (.+)$/i);
  if (m) { name = m[1].trim(); service = m[2].trim(); }
  if (!name) name = (t.match(/new (?:request|lead|message) from ([^\n(]+)/i)?.[1] ?? '').trim();
  const qa: string[] = [];
  const re = /\n\s*([^\n?]{6,120}\?)\s*\n+\s*([^\n]{1,500})/g;
  let x: RegExpExecArray | null;
  while ((x = re.exec(t))) if (!/^what'?s a lead/i.test(x[1].trim())) qa.push(`${x[1].trim()} ${x[2].trim()}`);
  const zip = (t.match(/location do you need the service\?\s*\n+\s*(\d{5})/i)?.[1]) ?? '';
  // Yelp's email links log you in without a password: keep only the page they lead to, never the login token
  const raw = (t.match(/https:\/\/biz\.yelp\.com\/[^\s)]+leads[^\s)]*/i)?.[0]) ?? '';
  const ret = raw.match(/return_url=([^&\s]+)/)?.[1];
  const link = ret ? `https://biz.yelp.com${decodeURIComponent(ret)}` : raw.includes('/login/') ? 'https://biz.yelp.com/leads_center' : raw;
  const urgent = /as soon as possible|urgent|emergency|asap/i.test(t);
  return { name, service, zip, notes: [qa.join('\n'), link ? `Reply in Yelp: ${link}` : ''].filter(Boolean).join('\n\n'), urgent };
}

// Reception.ai: "Call summary: Edward Moses (+1 773-914-1284) · Dec 25, 2026, 11:09 AM · Chicago Aircare Pro"
// A call where nothing was asked for (a transfer, a hang-up) has no "Messages" or "New bookings" part: skip it.
function parseReception(sub: string, text: string) {
  const t = text.replace(/&apos;/g, "'").replace(/[ \t]+/g, ' ');
  const s2 = sub.replace(/^Fwd?:\s*/i, '');
  const phone = (s2.match(/\+?1?[\s(.-]*\d{3}[\s).-]*\d{3}[\s.-]*\d{4}/)?.[0] ?? (t.match(/\+1\d{10}/)?.[0]) ?? '').trim();
  let name = (s2.match(/^Call summary:\s*([^(·]+?)\s*\(/i)?.[1] ?? '').trim();
  if (!name) name = (t.match(/Caller name:\s*([^.\n]+)/i)?.[1] ?? '').trim();
  if (/unknown caller/i.test(name)) name = '';
  const summary = (t.match(/Call summary\s*\n+([\s\S]*?)\n\s*\n(?:New client|Existing client|New bookings|Messages|\s*View in dashboard)/i)?.[1] ?? '').trim();
  const messages = (t.match(/\n\s*Messages\s*\n+([\s\S]*?)\n\s*View in dashboard/i)?.[1] ?? (t.match(/\n\s*Message\s*\n+([\s\S]*?)\n\s*(?:View in dashboard|—)/i)?.[1]) ?? '').trim();
  const booking = (t.match(/New bookings\s*\n+\s*Appointment\s*\n+\s*([^\n]+)/i)?.[1] ?? '').trim();
  const urgentMsg = /^(Fwd?:\s*)?New urgent message/i.test(sub);
  const useful = !!(messages || booking || urgentMsg);
  const zip = (t.match(/ZIP code:\s*(\d{5})/i)?.[1]) ?? '';
  const address = (t.match(/Service address:\s*([^.\n]+(?:\.[^\n]*?Illinois)?)/i)?.[1] ?? '').replace(/\.\s*No gas.*$/i, '').trim();
  const link = (t.match(/https:\/\/app\.reception\.ai\/inbox\?item=[^\s)]+/)?.[0]) ?? '';
  const service = /no heat|furnace|heating|boiler/i.test(messages + summary) ? 'Heating repair' : /\bac\b|cooling|air condition/i.test(messages + summary) ? 'AC repair' : '';
  const notes = [booking ? `Booked by the receptionist: ${booking}` : '', summary, messages, link ? `Call in Reception.ai: ${link}` : ''].filter(Boolean).join('\n\n');
  const urgent = urgentMsg || /emergency|no heat|urgent/i.test(messages + summary);
  return { name, phone, zip, address, service, notes, urgent, useful };
}

// Thumbtack: keep the subject and the readable text; the customer details are in the Thumbtack app.
function parseOther(sub: string, text: string) {
  const t = text.replace(/[\u034f\u200b-\u200d\ufeff]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const name = (sub.match(/(?:from|:)\s*([A-Z][a-z]+(?: [A-Z]\.?)?)/)?.[1]) ?? '';
  return { name, service: '', zip: (t.match(/\b(6\d{4})\b/)?.[1]) ?? '', notes: clip(`${sub}\n\n${t}`, 3500), urgent: /as soon as possible|urgent|emergency|asap/i.test(t) };
}

// Emails looked at but not turned into a lead (a transferred call, a hang-up), so they are not read again
async function markSeen(tag: string) { await db.from('lead_intake_seen').upsert({ tag }); }
async function seen(tag: string) { const { data } = await db.from('lead_intake_seen').select('tag').eq('tag', tag).maybeSingle(); return !!data; }

async function importMailLeads(cfg?: { mail_token?: string; mailbox_id?: string } | null) {
  if (!MAIL_TOKEN && cfg?.mail_token) MAIL_TOKEN = cfg.mail_token;
  if (!MAILBOX && cfg?.mailbox_id) MAILBOX = cfg.mailbox_id;
  if (!MAIL_TOKEN || !MAILBOX) return { error: 'Mail API token / mailbox not set' };
  const list = (await mail('/folders/INBOX/messages?perPage=15')) as Msg[];
  const made: string[] = [];
  for (const m of list) {
    const source = leadSource(m);
    if (!source) continue;
    const tag = `ext:mail:${m.uid}`;
    const { data: dup } = await db.from('leads').select('id').contains('tags', [tag]).limit(1);
    if (dup?.length || await seen(tag)) continue;
    const body = await mail(`/folders/INBOX/messages/${m.uid}/text`) as { text?: string };
    if (source === 'phone') {
      const p = parseReception(m.subject ?? '', body.text ?? '');
      // Owner 2026-12-26: every caller is saved (for follow-ups and group emails later), even with no booking.
      // A call with no request gets no phone alert, and no lead at all when there is no number to reach.
      if (!p.useful && !p.phone) { await markSeen(tag); continue; }
      // The summary and the urgent message for the same call: one lead, the second email is added to its notes
      const digits = p.phone.replace(/\D/g, '').slice(-10);
      if (digits) {
        const since = new Date(Date.now() - 12 * 3600e3).toISOString();
        const { data: same } = await db.from('leads').select('id, notes, tags, name, address').ilike('phone', `%${digits.slice(-4)}`).gte('created_at', since).limit(5);
        const hit = (same ?? []).find((l) => String(l.tags ?? '').includes('reception-ai'));
        if (hit) {
          await db.from('leads').update({ notes: clip(`${hit.notes}\n\n---\n${p.notes}`, 4000), tags: [...(hit.tags as string[]), tag], name: hit.name || p.name, address: hit.address || p.address, ...(p.urgent ? { urgency: 'emergency' } : {}) }).eq('id', hit.id);
          continue;
        }
      }
      const r = await addLead({ source: 'phone', name: p.name, phone: p.phone, address: p.address, service: p.service, zip: p.zip, text: p.notes, tags: ['reception-ai', tag, ...(p.useful ? [] : ['call-no-request'])], urgency: p.urgent ? 'emergency' : 'normal', label: 'phone call (AI receptionist)', notify: p.useful });
      if (r.lead_id) made.push(r.lead_id);
      continue;
    }
    const p = source === 'yelp' ? parseYelp(m.subject ?? '', body.text ?? '') : parseOther(m.subject ?? '', body.text ?? '');
    const r = await addLead({ source, name: p.name, service: p.service, zip: p.zip, text: p.notes, tags: [source, tag], urgency: p.urgent ? 'soon' : 'normal' });
    if (r.lead_id) made.push(r.lead_id);
  }
  return { ok: true, created: made.length };
}

type NewLead = { notify?: boolean; label?: string; source: string; name?: string; phone?: string; email?: string; city?: string; address?: string; service?: string; zip?: string; text?: string; tags: string[]; urgency?: string };
async function addLead(l: NewLead): Promise<{ lead_id?: string; error?: string }> {
  const notes = clip([`From ${l.label ?? LABEL[l.source] ?? l.source}${l.zip ? ` · ZIP ${l.zip}` : ''}`, l.text ?? ''].filter(Boolean).join('\n\n'), 4000);
  const { data: lead, error } = await db.from('leads').insert({
    name: clip(l.name ?? '', 200), phone: clip(l.phone ?? '', 40), email: clip(l.email ?? '', 200), city: clip(l.city ?? '', 100),
    address: clip(l.address ?? '', 300), service: clip(l.service ?? '', 200), source: l.source, status: 'new', urgency: l.urgency ?? 'normal', notes, tags: l.tags,
  }).select('id').single();
  if (error) return { error: error.message };
  if (l.notify === false) return { lead_id: lead.id };
  const who = l.name || l.phone || l.email || 'Someone';
  await db.from('notifications').insert({
    kind: 'lead', lead_id: lead.id,
    title: l.source === 'phone' ? `New call lead${l.urgency === 'emergency' ? ' (urgent)' : ''}` : `New ${LABEL[l.source] ?? 'lead site'} lead`,
    body: clip(`${who}${l.service ? ': ' + l.service : ''}${l.city ? ' (' + l.city + ')' : l.zip ? ' (' + l.zip + ')' : ''}. Reply fast.`, 300),
  });
  return { lead_id: lead.id };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const url = new URL(req.url);
  const { data: cfg } = await db.from('lead_intake_config').select('intake_key, webhook_secret, mail_token, mailbox_id').eq('id', 1).single();

  // Hostinger mailbox webhook: a new email arrived in info@
  const bearer = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (bearer && cfg?.webhook_secret && bearer === cfg.webhook_secret) {
    try { return json(await importMailLeads(cfg)); } catch (e) { return json({ error: String((e as Error).message ?? e) }, 500); }
  }

  const key = url.searchParams.get('key') ?? req.headers.get('x-intake-key') ?? '';
  if (!cfg?.intake_key || key !== cfg.intake_key) return json({ error: 'Not allowed' }, 401);
  if (url.searchParams.get('action') === 'check_mail') {
    try { return json(await importMailLeads(cfg)); } catch (e) { return json({ error: String((e as Error).message ?? e) }, 500); }
  }
  // Store the Mail API token server-side (sent from the agency's machine, never shown anywhere); checked against the API first
  if (url.searchParams.get('action') === 'set_mail_token') {
    const { token } = await req.json().catch(() => ({ token: '' }));
    const r = await fetch(`${MAIL}/me`, { headers: { Authorization: `Bearer ${token}` } });
    if (!token || !r.ok) return json({ error: 'That token does not work with the Mail API' }, 400);
    await db.from('lead_intake_config').update({ mail_token: token, updated_at: new Date().toISOString() }).eq('id', 1);
    return json({ ok: true });
  }

  let b: Record<string, unknown> = {};
  const ct = req.headers.get('content-type') ?? '';
  try {
    if (ct.includes('application/json')) b = await req.json();
    else b = Object.fromEntries((await req.formData()).entries()) as Record<string, unknown>;
  } catch { return json({ error: 'Send JSON or form data' }, 400); }

  let source = (pick(b, 'source') || url.searchParams.get('source') || 'other').toLowerCase();
  if (!SOURCES.includes(source)) source = 'other';
  const subject = pick(b, 'subject', 'title');
  const body = pick(b, 'body', 'message', 'details', 'description', 'text', 'body_plain');
  const text = [subject, body].filter(Boolean).join('\n');

  const name = pick(b, 'name', 'customer_name', 'full_name', 'consumer_name', 'first_name') || '';
  const phone = pick(b, 'phone', 'phone_number', 'customer_phone') || phoneIn(text);
  const email = pick(b, 'email', 'customer_email') || emailIn(text);
  const city = pick(b, 'city', 'location');
  const zip = pick(b, 'zip', 'zip_code', 'postal_code');
  const address = pick(b, 'address', 'street');
  const service = pick(b, 'service', 'category', 'job_type', 'request_type');
  const ext = pick(b, 'external_id', 'lead_id', 'id', 'message_id');

  if (!name && !phone && !email && !text) return json({ error: 'Empty lead' }, 400);

  const tags = [source];
  if (ext) {
    const tag = `ext:${source}:${ext}`.slice(0, 120);
    const { data: dup } = await db.from('leads').select('id').contains('tags', [tag]).limit(1);
    if (dup?.length) return json({ ok: true, duplicate: true, lead_id: dup[0].id });
    tags.push(tag);
  }

  const r = await addLead({ source, name, phone, email, city, address, service, zip, text, tags });
  if (r.error) return json({ error: r.error }, 500);
  return json({ ok: true, lead_id: r.lead_id });
});
