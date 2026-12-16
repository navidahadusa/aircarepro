// CHICAGO AIRCARE PRO CRM: Web Push to the owner's and office's phones and computers.
// Supabase Edge Function (Deno), deployed with verify_jwt = false because the database trigger calls it with a secret header.
//
// POST from the database trigger (header x-push-secret):   { notification_id }  → push it to the owner's and office's devices,
//                                                           or, when the notification has a staff_id (a tech's job alert), to that person only
// POST from the CRM (Authorization: Bearer <user login>):   { action: "vapid" }  → public key for subscribing
//                                                           { action: "test" }   → test push to the caller's devices
// VAPID keys are created on first use and kept in public.push_config (no client access). Nothing secret lives in the app.

import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import webpush from 'npm:web-push@3.6.7';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const db = createClient(SB_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CRM = 'https://aircareprohvac.com/crm/';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Cfg = { vapid_public: string; vapid_private: string; hook_secret: string };
async function config(): Promise<Cfg> {
  const { data } = await db.from('push_config').select('vapid_public, vapid_private, hook_secret').eq('id', 1).single();
  const cfg = data as Cfg;
  if (!cfg.vapid_public || !cfg.vapid_private) {
    const k = webpush.generateVAPIDKeys();
    await db.from('push_config').update({ vapid_public: k.publicKey, vapid_private: k.privateKey, updated_at: new Date().toISOString() }).eq('id', 1).eq('vapid_public', '');
    const again = (await db.from('push_config').select('vapid_public, vapid_private, hook_secret').eq('id', 1).single()).data as Cfg;
    return again;
  }
  return cfg;
}

type Sub = { id: string; endpoint: string; p256dh: string; auth: string };
async function send(cfg: Cfg, subs: Sub[], payload: Record<string, unknown>) {
  webpush.setVapidDetails('mailto:info@aircareprohvac.com', cfg.vapid_public, cfg.vapid_private);
  let ok = 0, gone = 0, failed = 0;
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 24, urgency: 'high' });
      ok++;
      await db.from('push_subscriptions').update({ last_ok_at: new Date().toISOString() }).eq('id', s.id);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { gone++; await db.from('push_subscriptions').delete().eq('id', s.id); }
      else { failed++; console.error('push failed', code, (e as Error).message); }
    }
  }));
  return { sent: ok, removed: gone, failed };
}

function link(n: { estimate_id: string | null; invoice_id: string | null; customer_id: string | null; job_id?: string | null; kind: string }) {
  if (n.job_id) return `${CRM}#/job/${n.job_id}`;
  if (n.estimate_id) return `${CRM}#/estimate/${n.estimate_id}`;
  if (n.invoice_id) return `${CRM}#/invoice/${n.invoice_id}`;
  if (n.kind === 'booking') return `${CRM}#/leads`;
  if (n.customer_id) return `${CRM}#/customer/${n.customer_id}`;
  return `${CRM}#/today`;
}

async function managerSubs(onlyStaff?: string): Promise<Sub[]> {
  const { data: staff } = await db.from('staff').select('id, role, active');
  const ids = (staff ?? []).filter((s) => s.active && ['admin', 'office'].includes(s.role) && (!onlyStaff || s.id === onlyStaff)).map((s) => s.id);
  if (!ids.length) return [];
  const { data } = await db.from('push_subscriptions').select('id, endpoint, p256dh, auth').in('staff_id', ids);
  return (data ?? []) as Sub[];
}

/** Devices of one active staff member, whatever the role (technician alerts). */
async function staffSubs(staffId: string): Promise<Sub[]> {
  const { data: s } = await db.from('staff').select('active').eq('id', staffId).maybeSingle();
  if (!s?.active) return [];
  const { data } = await db.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('staff_id', staffId);
  return (data ?? []) as Sub[];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Not found' }, 404);
  try {
    const body = await req.json().catch(() => ({}));
    const cfg = await config();

    // From the database trigger
    const secret = req.headers.get('x-push-secret');
    if (secret) {
      if (secret !== cfg.hook_secret) return json({ error: 'Forbidden' }, 403);
      const { data: n } = await db.from('notifications').select('id, kind, title, body, estimate_id, invoice_id, customer_id, job_id, staff_id').eq('id', String(body.notification_id ?? '')).maybeSingle();
      if (!n) return json({ error: 'Not found' }, 404);
      const subs = n.staff_id ? await staffSubs(n.staff_id) : await managerSubs();
      return json(await send(cfg, subs, { title: n.title, body: n.body, url: link(n), tag: n.id }));
    }

    // From the CRM: caller must be an active staff member (owner and office get customer alerts, techs get their job alerts)
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: u } = await db.auth.getUser(jwt);
    if (!u.user) return json({ error: 'Please sign in again.' }, 401);
    const { data: me } = await db.from('staff').select('id, role, active').eq('id', u.user.id).maybeSingle();
    if (!me?.active) return json({ error: 'This login is not active.' }, 403);
    const mgr = ['admin', 'office'].includes(me.role);
    if (body.action === 'vapid') return json({ publicKey: cfg.vapid_public });
    if (body.action === 'test') {
      const subs = await staffSubs(me.id);
      if (!subs.length) return json({ error: 'This login has no device with alerts turned on yet.' }, 400);
      return json(await send(cfg, subs, { title: 'Aircare CRM alerts are on', body: mgr ? 'You will get an alert here when a customer opens an estimate or invoice, approves, pays or books online.' : 'You will get an alert here when a job is assigned to you, its time changes, or it is canceled.', url: `${CRM}#/today`, tag: 'test' }));
    }
    return json({ error: 'Unknown action.' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: (e as Error).message ?? 'Error' }, 500);
  }
});
