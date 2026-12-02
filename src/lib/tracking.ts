/**
 * Conversion tracking hooks (client-side). Pushes to window.dataLayer so GTM can
 * fan events out to GA4, Google Ads, Meta, call tracking, etc.
 * Event names and parameters are documented in marketing/lead-gen/tracking-plan.md.
 */

declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
    gtag?: (...args: unknown[]) => void;
  }
}

export type TrackEvent =
  | 'lead_emergency'
  | 'lead_quote'
  | 'lead_maintenance'
  | 'lead_quick'
  | 'click_to_call'
  | 'click_to_sms'
  | 'click_book_online'
  | 'click_form_link'
  | 'click_review_link'
  | 'form_start'
  | 'form_error';

const ADS_CONVERSION = 'AW-17854617709/i8luCNykmeUcEO2w38FC';
const ADS_CONVERSION_EVENTS = new Set<TrackEvent>(['click_book_online', 'click_to_call', 'click_to_sms']);

export function track(event: TrackEvent, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params, page_path: location.pathname });
  // Google Ads conversion (owner 2026-12-02, AW-17854617709). Leads go to Housecall Pro booking, phone and text,
  // so those clicks are the conversions. window.gtag only exists on production (loaded with GTM).
  if (ADS_CONVERSION_EVENTS.has(event) && typeof window.gtag === 'function') {
    window.gtag('event', 'conversion', { send_to: ADS_CONVERSION });
  }
  if (import.meta.env.DEV) console.info('[track]', event, params);
}

/** Captures UTM / gclid / fbclid on landing so lead forms can attribute source. */
export function captureAttribution(): Record<string, string> {
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid'];
  const stored: Record<string, string> = JSON.parse(sessionStorageSafe('get', 'acp_attr') || '{}');
  const params = new URLSearchParams(location.search);
  for (const k of keys) {
    const v = params.get(k);
    if (v) stored[k] = v;
  }
  if (!stored.landing_page) stored.landing_page = location.pathname;
  if (!stored.referrer && document.referrer) stored.referrer = document.referrer;
  sessionStorageSafe('set', 'acp_attr', JSON.stringify(stored));
  return stored;
}

function sessionStorageSafe(op: 'get' | 'set', key: string, value?: string): string | null {
  try {
    if (op === 'get') return sessionStorage.getItem(key);
    sessionStorage.setItem(key, value ?? '');
  } catch {
    /* storage blocked — attribution degrades gracefully */
  }
  return null;
}

/** Wires every [data-track] element (e.g. tel:/sms: links) to the dataLayer. */
export function bindClickTracking(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-track]').forEach((el) => {
    if (el.dataset.trackBound) return;
    el.dataset.trackBound = '1';
    el.addEventListener('click', () => {
      track(el.dataset.track as TrackEvent, { placement: el.dataset.placement ?? 'unknown' });
    });
  });
}
