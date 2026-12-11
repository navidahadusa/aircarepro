import { supabase } from './db';

/** Web Push on this device (iPhone: only from the Home Screen app, iOS 16.4+). */
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
/** iPhone/iPad Safari tab: push needs the Home Screen app first. */
export const needsHomeScreen = () => isIOS() && !isStandalone();

export async function registerSW(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try { return await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }); } catch { return null; }
}

async function fn<T>(action: string): Promise<T> {
  if (!supabase) throw new Error('Phone alerts work in the live CRM only (not in demo mode).');
  const { data, error } = await supabase.functions.invoke('push', { body: { action } });
  if (error) {
    let msg = error.message;
    try { const ctx = (error as { context?: Response }).context; if (ctx && typeof ctx.json === 'function') msg = (await ctx.json()).error ?? msg; } catch { /* keep */ }
    throw new Error(msg);
  }
  return data as T;
}
const b64ToBytes = (s: string) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };

export async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL);
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Ask permission, subscribe this device and save it for the signed-in user. */
export async function enablePush(): Promise<void> {
  if (!pushSupported()) throw new Error(needsHomeScreen() ? 'On iPhone, add Aircare CRM to the Home Screen first, open it from there, then turn on alerts.' : 'This browser does not support alerts.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Alerts were not allowed. Turn them on in the phone or browser settings for Aircare CRM.');
  const reg = (await registerSW()) ?? (await navigator.serviceWorker.ready);
  const { publicKey } = await fn<{ publicKey: string }>('vapid');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  const { data: u } = await supabase!.auth.getUser();
  const { error } = await supabase!.from('push_subscriptions').upsert({ staff_id: u.user!.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: navigator.userAgent.slice(0, 300) }, { onConflict: 'endpoint' });
  if (error) throw error;
}

export async function disablePush(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  if (supabase) await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  await sub.unsubscribe();
}

export const testPush = () => fn<{ sent: number; removed: number; failed: number }>('test');
