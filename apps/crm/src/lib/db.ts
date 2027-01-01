import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config';

export type LeadSource = 'google-ads' | 'lsa' | 'gbp' | 'website' | 'yelp' | 'meta' | 'referral' | 'repeat' | 'nextdoor' | 'phone' | 'other';
export type LeadStatus = 'new' | 'contacted' | 'estimate-sent' | 'booked' | 'won' | 'lost';
export type Role = 'admin' | 'office' | 'tech';
export type JobStatus = 'unscheduled' | 'scheduled' | 'on-the-way' | 'in-progress' | 'completed' | 'canceled';

export interface Customer {
  id: string; first_name: string; last_name: string; company: string; phone: string; email: string;
  street: string; unit: string; city: string; state: string; zip: string; property_type: string; equipment: string;
  notes: string; source: string; created_at: string; tags?: string[]; portal_token?: string; qbo_id?: string; created_by?: string | null;
}
export interface Lead {
  id: string; customer_id: string | null; name: string; phone: string; email: string; city: string; service: string;
  urgency: 'emergency' | 'soon' | 'normal' | 'planned'; source: LeadSource; status: LeadStatus; lost_reason: string;
  value_estimate: number | null; notes: string; created_at: string;
  address?: string; preferred_date?: string | null; preferred_time?: string; online?: boolean; tags?: string[];
}
export interface Job {
  id: string; number?: number; customer_id: string; lead_id: string | null; title: string;
  job_type: 'repair' | 'maintenance' | 'install' | 'estimate' | 'warranty' | 'other'; status: JobStatus;
  scheduled_start: string | null; scheduled_end: string | null; tech_id: string | null; address: string;
  description: string; work_notes: string; source: string; created_at: string;
  payment_status: 'unpaid' | 'invoiced' | 'paid' | 'void'; payment_link: string; equipment_id?: string | null; paid_at: string | null; started_at: string | null; completed_at: string | null;
  checklist?: CheckItem[]; plan_id?: string | null;
}
export interface CheckItem { label: string; done: boolean; note?: string }
export interface Staff { id: string; full_name: string; email: string; phone: string; role: Role; color: string; active: boolean }
export interface PriceItem { id: string; kind: 'service' | 'part' | 'material' | 'equipment'; category: string; name: string; sku: string; description: string; unit: string; price: number | null; cost: number | null; taxable: boolean; active: boolean; image_path?: string }
export interface JobItem { id: string; job_id: string; price_item_id: string | null; kind: string; name: string; description: string; qty: number; unit_price: number; taxable: boolean; position: number }
export interface Equipment { id: string; customer_id: string; kind: string; brand: string; model: string; serial: string; install_year: string; location: string; notes: string; created_at: string }
export type Opt = 'good' | 'better' | 'best';
export const OPTS: Opt[] = ['good', 'better', 'best'];
export interface Estimate { view_count?: number; first_viewed_at?: string | null; last_viewed_at?: string | null; id: string; number?: number; customer_id: string; job_id: string | null; title: string; status: 'draft' | 'sent' | 'approved' | 'declined'; message: string; valid_until: string | null; created_by: string | null; sent_at: string | null; approved_at: string | null; created_at: string; options?: Record<Opt, { title: string; description: string }> | null; selected_option?: Opt | null; public_token?: string }
export interface TemplateItem { option: Opt | null; name: string; description: string; kind: string; qty: number; unit_price: number; taxable: boolean; price_item_id: string | null }
export interface EstimateTemplate { id: string; name: string; description: string; options: Estimate['options']; items: TemplateItem[]; created_at: string }
export interface EstimateItem extends Omit<JobItem, 'job_id'> { estimate_id: string; option?: Opt | null }
export interface Signature { id: string; doc_type: 'estimate' | 'work_authorization' | 'completion' | 'consumer_rights' | 'invoice'; doc_id: string; signer_name: string; signature_png: string; terms_text: string; amount: number | null; items_snapshot: unknown; collected_by: string | null; lat: number | null; lng: number | null; user_agent: string; signed_at: string }
export interface Settings { id: number; company_name: string; company_phone: string; company_email: string; license: string; terms_estimate: string; terms_authorization: string; terms_completion: string; msg_scheduled: string; msg_on_the_way: string; msg_estimate: string; msg_invoice: string;
  review_url?: string; tax_rate?: number; invoice_due_days?: number; estimate_followup_days?: number; invoice_reminder_days?: number; review_delay_days?: number; plan_notice_days?: number;
  msg_lead_reply?: string; msg_reminder?: string; msg_estimate_followup?: string; msg_invoice_reminder?: string; msg_review?: string; msg_plan_due?: string; financing_url?: string; financing_min?: number; zelle_handle?: string }
export interface InvoiceLine { name: string; description: string; qty: number; unit_price: number }
export interface Invoice { view_count?: number; first_viewed_at?: string | null; last_viewed_at?: string | null; id: string; number?: number; customer_id: string; job_id: string | null; status: 'draft' | 'sent' | 'partial' | 'paid' | 'void'; items: InvoiceLine[]; tax_rate: number; notes: string; due_date: string | null; payment_link: string; paid_at: string | null; paid_method: string; sent_at: string | null; public_token?: string; created_by: string | null; created_at: string; qbo_id?: string; qbo_doc_number?: string; qbo_synced_at?: string | null; signed_at?: string | null; signer_name?: string | null }
export type PayMethod = 'cash' | 'check' | 'card' | 'zelle' | 'financing' | 'quickbooks' | 'other';
export interface InvoicePayment { id: string; invoice_id: string; amount: number; method: PayMethod; reference: string; paid_at: string; qbo_payment_id?: string; created_by: string | null; created_at: string }
export type ActivityKind = 'note' | 'call' | 'text' | 'email' | 'followup' | 'system';
export interface Activity { id: string; customer_id: string | null; lead_id: string | null; job_id: string | null; estimate_id: string | null; invoice_id: string | null; plan_id: string | null; kind: ActivityKind; rule: string; body: string; created_by: string | null; created_at: string }
export interface ServicePlan { id: string; customer_id: string; name: string; visits_per_year: number; price: number | null; billing: 'yearly' | 'monthly' | 'per-visit'; start_date: string; next_due: string | null; status: 'active' | 'paused' | 'canceled'; covers: string; notes: string; created_at: string }
export interface TimeEntry { id: string; job_id: string | null; staff_id: string; kind: 'travel' | 'work'; start_at: string; end_at: string | null; created_at: string }
export interface TechLocation { staff_id: string; lat: number; lng: number; accuracy: number | null; job_id: string | null; recorded_at: string }
export interface JobPhoto { id: string; job_id: string; storage_path: string; kind: 'before' | 'after' | 'other'; caption: string; ok_for_marketing: boolean; created_at: string; url?: string }

type Table = 'customers' | 'leads' | 'jobs' | 'staff' | 'job_photos' | 'price_items' | 'job_items' | 'tech_locations' | 'equipment' | 'estimates' | 'estimate_items' | 'signatures' | 'settings'
  | 'invoices' | 'activities' | 'service_plans' | 'time_entries' | 'invoice_payments' | 'notifications' | 'estimate_templates';
type Row = { id: string; created_at?: string };

export const LEAD_SOURCES: Record<LeadSource, string> = {
  'google-ads': 'Google Ads', lsa: 'Local Services Ads', gbp: 'Google Business Profile', website: 'Website',
  yelp: 'Yelp', meta: 'Facebook / Instagram', referral: 'Referral', repeat: 'Repeat customer', nextdoor: 'Nextdoor', phone: 'Phone (unknown)', other: 'Other',
};
export const LEAD_STATUSES: LeadStatus[] = ['new', 'contacted', 'estimate-sent', 'booked', 'won', 'lost'];
export const JOB_STATUSES: JobStatus[] = ['unscheduled', 'scheduled', 'on-the-way', 'in-progress', 'completed', 'canceled'];

const env = import.meta.env;
const url = (env.VITE_SUPABASE_URL ?? SUPABASE_URL) as string;
const key = (env.VITE_SUPABASE_ANON_KEY ?? SUPABASE_PUBLISHABLE_KEY) as string;
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const DEMO = !supabase;

/* ---------- Demo mode: everything stays in this browser (localStorage). For trying the app before Supabase exists. ---------- */
const LS = 'aircare-crm-demo-v4';  // same key: v5 tables are added empty to existing demo data
const DEMO_PRICE = ([
  ['service', 'Diagnostic: heating system', 'Full check of the furnace or heating system to find the cause of the problem.'],
  ['service', 'Furnace tune-up', 'Seasonal furnace maintenance and safety checks.'],
  ['part', 'Flame sensor', 'New flame sensor.'],
  ['part', 'Run capacitor', 'New run capacitor.'],
  ['equipment', 'Gas furnace 80% AFUE: installed', '80% efficiency gas furnace, installed.'],
  ['equipment', 'Gas furnace 96% AFUE single-stage: installed', 'High-efficiency gas furnace, installed.'],
  ['equipment', 'Gas furnace 96%+ AFUE two-stage / variable-speed: installed', 'High-efficiency two-stage or modulating furnace, installed.'],
  ['service', 'Permit', 'City or village permit and inspection, where required.'],
  ['equipment', 'Comfortmaker N80ESN0701712A 80% furnace, 66,000 BTU input, 17-1/2" wide', 'Comfortmaker 80% AFUE single-stage gas furnace.'],
  ['equipment', 'Comfortmaker N96MSN 96% single-stage furnace (size per load calculation)', 'Comfortmaker 96% AFUE single-stage condensing gas furnace.'],
  ['equipment', 'Comfortmaker G96VTN 96% two-stage variable-speed furnace (size per load calculation)', 'Comfortmaker 96% two-stage furnace with variable-speed blower.'],
  ['equipment', 'Comfortmaker N5A5S36AKAWA AC condenser, 3 ton, 14.3 SEER2, R-454B', 'Comfortmaker single-stage AC, 3 ton.'],
  ['equipment', 'Comfortmaker R5H5S36AKAAA heat pump, 3 ton, 14.3 SEER2, R-454B', 'Comfortmaker single-stage heat pump, 3 ton.'],
  ['equipment', 'Comfortmaker C5H8T36AKAAA Ion two-stage heat pump, 3 ton, 18 SEER2, R-454B', 'Comfortmaker Ion two-stage heat pump, 3 ton.'],
  ['equipment', 'Matching cased evaporator coil, R-454B (size per system)', 'Indoor coil matched to the new outdoor unit.'],
  ['service', 'Furnace installation labor', 'Install the new furnace.'],
  ['service', 'AC installation labor (condenser, coil, line set)', 'Install the outdoor unit and coil.'],
  ['service', 'Heat pump installation labor', 'Install the heat pump.'],
  ['service', 'Removal and disposal of old equipment', 'Remove and haul away the old equipment.'],
  ['service', 'Thermostat setup and system walkthrough', 'Thermostat setup and walkthrough.'],
  ['material', 'PVC venting kit for high-efficiency furnace', 'PVC venting and condensate drain.'],
  ['material', 'Condenser pad and disconnect', 'Outdoor pad and disconnect.'],
  ['equipment', 'Weil-McLain EG-35 steam boiler, 100 MBH input, 258 sq ft steam', 'Weil-McLain EG Series 7 cast iron steam boiler.'],
  ['equipment', 'Weil-McLain CGa-4 hot-water boiler, 100 MBH input', 'Weil-McLain CGa Series 4 cast iron boiler.'],
  ['equipment', 'Weil-McLain Ultra 105 high-efficiency boiler, 105 MBH input', 'Weil-McLain Ultra Series 4 condensing boiler.'],
  ['equipment', 'Weil-McLain Evergreen Pro 110 high-efficiency boiler, 110 MBH input', 'Weil-McLain Evergreen Pro Series 2 condensing boiler.'],
  ['service', 'Boiler installation labor', 'Install the new boiler.'],
  ['part', 'Expansion tank', 'New expansion tank.'],
] as const).map(([kind, name, description], i) => ({ id: 'p' + i, kind, category: '', name, sku: '', description, unit: 'each', price: null, cost: null, taxable: false, active: true,
  image_path: name.startsWith('Comfortmaker N80') ? './products/cm-80-furnace.webp' : name.startsWith('Weil-McLain EG') ? './products/wm-eg.webp' : name.startsWith('Weil-McLain Ultra') ? './products/wm-ultra.webp' : name.startsWith('Comfortmaker N5A5S') ? './products/cm-n5a5s.webp' : '' }));
export const SETTINGS_DEFAULTS = {
  review_url: '', tax_rate: 0, invoice_due_days: 0, estimate_followup_days: 2, invoice_reminder_days: 3, review_delay_days: 0, plan_notice_days: 30,
  msg_lead_reply: 'Hi {customer}, this is {company}. Thanks for reaching out about {service}. When is a good time for us to come out? You can also book online: {link}',
  msg_reminder: 'Hi {customer}, a reminder from {company}: your appointment is tomorrow, {date}, between {window}. Reply to this text if you need to change it.',
  msg_estimate_followup: 'Hi {customer}, this is {company} checking in on estimate #{number}. Any questions about the options? You can view and approve it here: {link}',
  msg_invoice_reminder: 'Hi {customer}, a friendly reminder from {company}: invoice #{number} for {total} is still open. You can view and pay it here: {link}',
  msg_review: 'Hi {customer}, thank you for choosing {company}. If {tech} took good care of you, a quick Google review helps our small team a lot: {link}',
  msg_plan_due: "Hi {customer}, it's time for your {plan} visit with {company}. Reply with a day that works, or book online: {link}",
};
function demoLoad(): Record<Table, Row[]> {
  const empty: Record<Table, Row[]> = {
    customers: [], leads: [], jobs: [], job_photos: [], job_items: [], tech_locations: [],
    staff: [{ id: 'demo-admin', full_name: 'Owner (demo)', email: '', phone: '', role: 'admin', color: '#1d4373', active: true }, { id: 'demo-tech', full_name: 'Scott (demo)', email: '', phone: '', role: 'tech', color: '#d7261e', active: true }] as unknown as Row[],
    price_items: DEMO_PRICE as unknown as Row[],
    equipment: [], estimates: [], estimate_items: [], signatures: [], invoices: [], activities: [], service_plans: [], time_entries: [], invoice_payments: [], notifications: [], estimate_templates: [],
    settings: [{ id: 1, company_name: 'CHICAGO AIRCARE PRO', company_phone: '(773) 644-8227', company_email: 'info@aircareprohvac.com', license: 'City of Chicago License #3065598',
      terms_estimate: '', terms_authorization: '', terms_completion: '',
      msg_scheduled: 'Hi {customer}, this is {company}. Your appointment is set for {date} between {window}. Your technician will be {tech}. Reply to this text with any questions.',
      msg_on_the_way: 'Hi {customer}, {tech} from {company} is on the way to your home now.',
      msg_estimate: 'Hi {customer}, here is your estimate #{number} from {company}: {items}. Total {total}. Reply to approve, or call us with any questions.',
      msg_invoice: 'Hi {customer}, thank you for choosing {company}. Your invoice #{number} for {total} is ready. Please sign and pay securely here: {link}',
      ...SETTINGS_DEFAULTS }] as unknown as Row[],
  };
  try {
    const raw = localStorage.getItem(LS);
    if (raw) { const d = { ...empty, ...JSON.parse(raw) }; d.settings = [{ ...SETTINGS_DEFAULTS, ...(d.settings[0] ?? {}) }]; return d; }
  } catch { /* empty */ }
  return empty;
}
function demoSave(d: Record<Table, Row[]>) { try { localStorage.setItem(LS, JSON.stringify(d)); } catch { /* storage full or blocked */ } }
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));

export async function list<T>(table: Table, opts: { order?: string; ascending?: boolean; eq?: [string, string] } = {}): Promise<T[]> {
  if (supabase) {
    let q = supabase.from(table).select('*');
    if (opts.eq) q = q.eq(opts.eq[0], opts.eq[1]);
    if (opts.order) q = q.order(opts.order, { ascending: opts.ascending ?? false, nullsFirst: false });
    const { data, error } = await q;
    if (error) throw error;
    return data as T[];
  }
  let rows = demoLoad()[table] as unknown as Record<string, unknown>[];
  if (opts.eq) rows = rows.filter((r) => r[opts.eq![0]] === opts.eq![1]);
  if (opts.order) {
    const k = opts.order, asc = opts.ascending ?? false;
    rows = [...rows].sort((a, b) => String(a[k] ?? '').localeCompare(String(b[k] ?? '')) * (asc ? 1 : -1));
  }
  return rows as T[];
}

export async function get<T>(table: Table, id: string): Promise<T | null> {
  if (supabase) {
    const { data, error } = await supabase.from(table).select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return data as T | null;
  }
  return (demoLoad()[table].find((r) => r.id === id) as T) ?? null;
}

export async function save<T extends { id?: string }>(table: Table, row: T): Promise<T & Row> {
  if (supabase) {
    const q = row.id ? supabase.from(table).update(row).eq('id', row.id) : supabase.from(table).insert(row);
    const { data, error } = await q.select().single();
    if (error) throw error;
    return data as T & Row;
  }
  const d = demoLoad();
  const rows = d[table];
  if (row.id) {
    const i = rows.findIndex((r) => r.id === row.id);
    rows[i] = { ...rows[i], ...row } as unknown as Row;
    demoSave(d);
    return rows[i] as T & Row;
  }
  const created = { ...(table === 'customers' ? { portal_token: uid(), tags: [], created_by: (demoLoad().staff[0] as unknown as Staff)?.id ?? null } : {}), ...row, id: uid(), created_at: new Date().toISOString() } as T & Row;
  rows.push(created);
  demoSave(d);
  return created;
}

/** Current signed-in staff member (demo: the admin). */
export async function me(): Promise<Staff | null> {
  if (!supabase) return demoLoad().staff[0] as unknown as Staff;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return get<Staff>('staff', data.user.id);
}

/** Upsert the technician's last known position (one row per person). */
export async function saveLocation(loc: TechLocation): Promise<void> {
  if (supabase) { const { error } = await supabase.from('tech_locations').upsert(loc); if (error) throw error; return; }
  const d = demoLoad();
  d.tech_locations = [...d.tech_locations.filter((r) => (r as unknown as TechLocation).staff_id !== loc.staff_id), { ...loc, id: loc.staff_id } as unknown as Row];
  demoSave(d);
}

export async function getSettings(): Promise<Settings | null> {
  if (supabase) { const { data } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle(); return data ? { ...SETTINGS_DEFAULTS, ...data } as Settings : null; }
  return (demoLoad().settings[0] as unknown as Settings) ?? null;
}
export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  if (supabase) { const { error } = await supabase.from('settings').update(patch).eq('id', 1); if (error) throw error; return; }
  const d = demoLoad(); d.settings[0] = { ...d.settings[0], ...patch } as unknown as Row; demoSave(d);
}

/* ---------- Customer link (no login): read and approve an estimate by its secret token ---------- */
export interface PublicEstimate {
  number: number; title: string; status: Estimate['status']; message: string; valid_until: string | null;
  options: Estimate['options']; selected_option: Opt | null;
  customer: { first_name: string; last_name: string; city: string };
  company: { name: string; phone: string; email: string; license: string; terms: string };
  items: { name: string; description: string; qty: number; unit_price: number; option: Opt | null; image?: string }[];
  signed: { name: string; at: string } | null;
}
export async function publicEstimate(t: string): Promise<PublicEstimate | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('public_estimate', { t });
  if (error) throw error;
  return data as PublicEstimate | null;
}
export async function publicApprove(t: string, opt: Opt | null, signer: string, sig: string): Promise<void> {
  if (!supabase) throw new Error('Not connected');
  const { error } = await supabase.rpc('public_approve', { t, opt, signer, sig, ua: navigator.userAgent });
  if (error) throw error;
}
/** Public URL of a price-book photo (storage path in the public "price-photos" bucket, or a full URL). */
export const imageUrl = (path?: string) => (!path ? '' : /^https?:|^data:|^\.\//.test(path) ? path : `${url}/storage/v1/object/public/price-photos/${path}`);
export async function uploadPriceImage(file: File): Promise<string> {
  if (!supabase) return shrink(file);
  const path = `${uid()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const { error } = await supabase.storage.from('price-photos').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return path;
}

/** Online booking from the public page: creates a new lead in the Pipeline. */
export interface BookingRequest { name: string; phone: string; email: string; address: string; city: string; service: string; urgency: string; date: string; time: string; notes: string; source: string }
export async function publicBook(b: BookingRequest): Promise<void> {
  if (!supabase) {
    await save<Partial<Lead>>('leads', { name: b.name, phone: b.phone, email: b.email, city: b.city, address: b.address, service: b.service, urgency: b.urgency as Lead['urgency'], source: b.source as LeadSource, status: 'new', notes: b.notes, preferred_date: b.date || null, preferred_time: b.time, online: true, lost_reason: '', value_estimate: null, customer_id: null });
    return;
  }
  const { error } = await supabase.rpc('public_book', {
    p_name: b.name, p_phone: b.phone, p_email: b.email, p_address: b.address, p_city: b.city, p_service: b.service,
    p_urgency: b.urgency, p_date: b.date || null, p_time: b.time, p_notes: b.notes, p_source: b.source,
  });
  if (error) throw error;
}
export const bookingLink = (source = 'website') => `${location.origin}${import.meta.env.BASE_URL}#/book${source !== 'website' ? `?src=${source}` : ''}`;

export const publicLink = (token?: string) => (token ? `${location.origin}${import.meta.env.BASE_URL}#/p/${token}` : '');
export const invoiceLink = (token?: string) => (token ? `${location.origin}${import.meta.env.BASE_URL}#/i/${token}` : '');
export const portalLink = (token?: string) => (token ? `${location.origin}${import.meta.env.BASE_URL}#/c/${token}` : '');

/* ---------- Invoices ---------- */
export const invoiceSubtotal = (inv: Pick<Invoice, 'items'>) => (inv.items ?? []).reduce((t, i) => t + Number(i.qty) * Number(i.unit_price), 0);
export const invoiceTotal = (inv: Pick<Invoice, 'items' | 'tax_rate'>) => Math.round(invoiceSubtotal(inv) * (1 + Number(inv.tax_rate || 0) / 100) * 100) / 100;
export interface PublicInvoice {
  payments?: { amount: number; method: string; paid_at: string }[];
  number: number; status: Invoice['status']; items: InvoiceLine[]; tax_rate: number; notes: string; due_date: string | null; payment_link: string; paid_at: string | null; created_at: string;
  signed_at?: string | null; signer_name?: string | null; terms?: string;
  customer: { first_name: string; last_name: string; street: string; unit: string; city: string; zip: string };
  company: { name: string; phone: string; email: string; license: string };
}
export async function publicInvoice(t: string): Promise<PublicInvoice | null> {
  if (!supabase) {
    const d = demoLoad(); const inv = (d.invoices as unknown as Invoice[]).find((x) => x.public_token === t); if (!inv || inv.status === 'draft') return null;
    const c = (d.customers as unknown as Customer[]).find((x) => x.id === inv.customer_id); const s = d.settings[0] as unknown as Settings;
    const payments = (d.invoice_payments as unknown as InvoicePayment[]).filter((p) => p.invoice_id === inv.id).map((p) => ({ amount: p.amount, method: p.method, paid_at: p.paid_at }));
    return { ...inv, payments, number: inv.number ?? 0, customer: { first_name: c?.first_name ?? '', last_name: c?.last_name ?? '', street: c?.street ?? '', unit: c?.unit ?? '', city: c?.city ?? '', zip: c?.zip ?? '' }, company: { name: s.company_name, phone: s.company_phone, email: s.company_email, license: s.license } };
  }
  const { data, error } = await supabase.rpc('public_invoice', { t });
  if (error) throw error;
  return data as PublicInvoice | null;
}
/** Financing link (Wisetack Prequal Link), its minimum invoice amount and the Zelle email/phone, for the customer pages. Empty = off. */
export async function publicFinancing(): Promise<{ url: string; min: number; zelle: string }> {
  if (!supabase) { const st = demoLoad().settings[0] as unknown as Settings; return { url: st?.financing_url ?? '', min: Number(st?.financing_min ?? 2000), zelle: st?.zelle_handle ?? '' }; }
  const { data, error } = await supabase.rpc('public_financing');
  if (error || !data) return { url: '', min: 2000, zelle: '' };
  const d = data as { url?: string; min?: number; zelle?: string };
  return { url: String(d.url ?? ''), min: Number(d.min ?? 2000), zelle: String(d.zelle ?? '').trim() };
}
/** Customer signs the invoice from the link (required before the Pay button shows). */
export async function publicSignInvoice(t: string, signer: string, sig: string): Promise<void> {
  if (!supabase) {
    const d = demoLoad(); const inv = (d.invoices as unknown as Invoice[]).find((x) => x.public_token === t); if (!inv) throw new Error('Not found');
    await save<Partial<Invoice>>('invoices', { id: inv.id, signed_at: new Date().toISOString(), signer_name: signer.trim() });
    await save<Partial<Signature>>('signatures', { doc_type: 'invoice', doc_id: inv.id, signer_name: signer.trim(), signature_png: sig, terms_text: '', amount: invoiceTotal(inv), items_snapshot: inv.items, user_agent: navigator.userAgent, signed_at: new Date().toISOString() });
    return;
  }
  const { error } = await supabase.rpc('public_sign_invoice', { t, signer, sig, ua: navigator.userAgent });
  if (error) throw error;
}
/** Next invoice number in demo mode (Supabase numbers them itself). */
export async function createInvoice(row: Partial<Invoice>): Promise<Invoice> {
  if (!supabase) {
    const n = (demoLoad().invoices as unknown as Invoice[]).reduce((m, x) => Math.max(m, x.number ?? 0), 1000) + 1;
    return save<Partial<Invoice>>('invoices', { ...row, number: n, public_token: uid() }) as Promise<Invoice>;
  }
  return save<Partial<Invoice>>('invoices', row) as Promise<Invoice>;
}

/* ---------- Payments: split and partial (cash + card, two cards, deposits) ---------- */
export const PAY_METHODS: Record<PayMethod, string> = { cash: 'Cash', check: 'Check', card: 'Card', zelle: 'Zelle', financing: 'Financing', quickbooks: 'QuickBooks online', other: 'Other' };
const cents = (n: number) => Math.round(n * 100) / 100;
export const paidAmount = (pays: Pick<InvoicePayment, 'amount'>[]) => cents(pays.reduce((t, p) => t + Number(p.amount), 0));
export const invoiceBalance = (inv: Pick<Invoice, 'items' | 'tax_rate' | 'status'>, pays: Pick<InvoicePayment, 'amount'>[]) =>
  inv.status === 'void' ? 0 : Math.max(0, cents(invoiceTotal(inv) - paidAmount(pays)));
/** Paid amount per invoice; invoices marked paid before payments were tracked count in full. */
export function paidByInvoice(invoices: Invoice[], pays: InvoicePayment[]) {
  const m: Record<string, number> = {};
  for (const p of pays) m[p.invoice_id] = cents((m[p.invoice_id] ?? 0) + Number(p.amount));
  for (const i of invoices) if (i.status === 'paid' && !m[i.id]) m[i.id] = invoiceTotal(i);
  return m;
}
/** Record one payment (any method), then set the invoice to partial or paid and the job to paid when nothing is left. */
export async function recordPayment(inv: Invoice, amount: number, method: PayMethod, reference: string, by: string | null, paidAt?: string): Promise<{ invoice: Invoice; payments: InvoicePayment[]; payment: InvoicePayment }> {
  if (!(amount > 0)) throw new Error('Enter an amount above zero.');
  const payment = await save<Partial<InvoicePayment>>('invoice_payments', { invoice_id: inv.id, amount: cents(amount), method, reference: reference.trim(), paid_at: paidAt ?? new Date().toISOString(), created_by: by });
  const pays = await list<InvoicePayment>('invoice_payments', { eq: ['invoice_id', inv.id], order: 'paid_at', ascending: true });
  const left = invoiceBalance(inv, pays);
  const now = new Date().toISOString();
  const patch: Partial<Invoice> = left <= 0 ? { status: 'paid', paid_at: now, paid_method: [...new Set(pays.map((p) => p.method))].join(' + ') } : { status: 'partial' };
  const invoice = { ...inv, ...(await save<Partial<Invoice>>('invoices', { id: inv.id, ...patch })) } as Invoice;
  if (inv.job_id) await save('jobs', { id: inv.job_id, payment_status: left <= 0 ? 'paid' : 'invoiced', ...(left <= 0 ? { paid_at: now } : {}) });
  await logActivity({ kind: 'system', customer_id: inv.customer_id, invoice_id: inv.id, job_id: inv.job_id,
    body: `Payment ${money(amount)} by ${PAY_METHODS[method].toLowerCase()}${reference ? ` (${reference})` : ''} on invoice #${inv.number}. ${left > 0 ? `Balance ${money(left)}.` : 'Paid in full.'}` }, by);
  return { invoice, payments: pays, payment: payment as InvoicePayment };
}

/* ---------- Customer portal ---------- */
export interface PublicPortal {
  customer: { first_name: string; last_name: string; city: string };
  company: { name: string; phone: string; email: string; license: string };
  estimates: { number: number; title: string; status: string; token: string; created_at: string }[];
  invoices: { number: number; status: string; token: string; created_at: string; total: number }[];
  visits: { title: string; start: string; end: string | null; status: string }[];
  plans: { name: string; next_due: string | null; status: string; covers: string }[];
  equipment: { kind: string; brand: string; model: string; install_year: string }[];
}
export async function publicPortal(t: string): Promise<PublicPortal | null> {
  if (!supabase) {
    const d = demoLoad(); const c = (d.customers as unknown as Customer[]).find((x) => x.portal_token === t); if (!c) return null;
    const s = d.settings[0] as unknown as Settings;
    return {
      customer: { first_name: c.first_name, last_name: c.last_name, city: c.city },
      company: { name: s.company_name, phone: s.company_phone, email: s.company_email, license: s.license },
      estimates: (d.estimates as unknown as Estimate[]).filter((e) => e.customer_id === c.id && e.status !== 'draft').map((e) => ({ number: e.number ?? 0, title: e.title, status: e.status, token: e.public_token ?? '', created_at: e.created_at })),
      invoices: (d.invoices as unknown as Invoice[]).filter((i) => i.customer_id === c.id && i.status !== 'draft').map((i) => ({ number: i.number ?? 0, status: i.status, token: i.public_token ?? '', created_at: i.created_at, total: invoiceTotal(i) })),
      visits: (d.jobs as unknown as Job[]).filter((j) => j.customer_id === c.id && j.scheduled_start && !['canceled', 'completed'].includes(j.status)).map((j) => ({ title: j.title, start: j.scheduled_start!, end: j.scheduled_end, status: j.status })),
      plans: (d.service_plans as unknown as ServicePlan[]).filter((p) => p.customer_id === c.id && p.status === 'active').map((p) => ({ name: p.name, next_due: p.next_due, status: p.status, covers: p.covers })),
      equipment: (d.equipment as unknown as Equipment[]).filter((q) => q.customer_id === c.id).map((q) => ({ kind: q.kind, brand: q.brand, model: q.model, install_year: q.install_year })),
    };
  }
  const { data, error } = await supabase.rpc('public_portal', { t });
  if (error) throw error;
  return data as PublicPortal | null;
}
/** Demo mode has no database defaults: give new customers a portal token. */
export const newToken = uid;

/* ---------- Activity log ---------- */
export async function logActivity(a: Partial<Activity>, by?: string | null): Promise<Activity> {
  return save<Partial<Activity>>('activities', { kind: 'note', rule: '', body: '', customer_id: null, lead_id: null, job_id: null, estimate_id: null, invoice_id: null, plan_id: null, ...a, created_by: by ?? null }) as Promise<Activity>;
}

/** Fill {placeholders} in a message template. */
export const fill = (tpl: string, v: Record<string, string>) => tpl.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
/** Phone number usable in sms:/tel: links. */
export const smsLink = (phone: string, body: string) => `sms:${phone.replace(/[^\d+]/g, '')}${/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(body)}`;
export const mailLink = (email: string, subject: string, body: string) => `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export const money = (n: number | null | undefined) => (n == null ? '—' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }));
export const jobTotal = (items: Pick<JobItem, 'qty' | 'unit_price'>[]) => items.reduce((t, i) => t + Number(i.qty) * Number(i.unit_price), 0);

export async function remove(table: Table, id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) throw error;
    return;
  }
  const d = demoLoad();
  d[table] = d[table].filter((r) => r.id !== id);
  demoSave(d);
}

/* ---------- Job photos (private Supabase bucket; data URLs in demo mode) ---------- */
export async function uploadPhoto(jobId: string, file: File, kind: JobPhoto['kind']): Promise<JobPhoto> {
  if (supabase) {
    const small = await shrinkForUpload(file);
    const path = `${jobId}/${uid()}-${file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_')}.jpg`;
    const up = await supabase.storage.from('job-photos').upload(path, small, { contentType: 'image/jpeg' });
    if (up.error) throw up.error;
    return save<Partial<JobPhoto>>('job_photos', { job_id: jobId, storage_path: path, kind }) as Promise<JobPhoto>;
  }
  const dataUrl = await shrink(file);
  return save<Partial<JobPhoto>>('job_photos', { job_id: jobId, storage_path: dataUrl, kind, caption: '', ok_for_marketing: false }) as Promise<JobPhoto>;
}

export async function photoUrl(p: JobPhoto): Promise<string> {
  if (!supabase) return p.storage_path;
  const { data } = await supabase.storage.from('job-photos').createSignedUrl(p.storage_path, 3600);
  return data?.signedUrl ?? '';
}

/** Phone photos are 3–6 MB. Resize to 1600 px on the long side at JPEG quality 0.82 (about 250–500 KB),
 *  still sharp enough to read a nameplate, so storage lasts much longer and uploads are quick on mobile data. */
async function shrinkForUpload(file: File): Promise<Blob> {
  try {
    const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const s = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.82));
    return blob && blob.size < file.size ? blob : file;
  } catch { return file; }  // e.g. a format the browser can't decode: upload the original
}

async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}

export const customerName = (c?: Pick<Customer, 'first_name' | 'last_name' | 'company'> | null) =>
  c ? [c.first_name, c.last_name].filter(Boolean).join(' ') || c.company || 'Unnamed' : '';

/** Copy to the clipboard; ignores browsers that block it (the link is also shown on screen to copy by hand). */
export const copyText = (t: string) => { try { navigator.clipboard?.writeText(t).catch(() => {}); } catch { /* blocked */ } };

/* ---------- QuickBooks (Supabase Edge Function "qbo"; keys live on the server, never in the app) ---------- */
export interface QboStatus { connected: boolean; sandbox?: boolean; realm_id?: string; company_name?: string; connected_at?: string; last_sync_at?: string | null; refresh_expires_at?: string | null }
export async function qbo<T = Record<string, unknown>>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  if (!supabase) throw new Error('QuickBooks works with the live CRM only (not in demo mode).');
  const { data, error } = await supabase.functions.invoke('qbo', { body: { action, ...body } });
  if (error) {
    let msg = error.message;
    try { const ctx = (error as { context?: Response }).context; if (ctx && typeof ctx.json === 'function') { const j = await ctx.json(); msg = j.error ?? msg; } } catch { /* keep message */ }
    if (/Failed to send|not found|404/i.test(msg)) msg = 'QuickBooks connection is not set up yet (the server function is not deployed).';
    throw new Error(msg);
  }
  return data as T;
}

/* ---------- Notifications (customer opened an estimate/invoice/portal, approved, paid online, booked online) ---------- */
export type NotifKind = 'estimate_viewed' | 'invoice_viewed' | 'portal_viewed' | 'estimate_approved' | 'payment' | 'booking' | 'invoice_signed' | 'job_assigned' | 'job_changed' | 'job_removed' | 'job_canceled';
export interface Notif { id: string; kind: NotifKind; title: string; body: string; customer_id: string | null; estimate_id: string | null; invoice_id: string | null; lead_id: string | null; job_id?: string | null; staff_id?: string | null; created_at: string; read_at: string | null }
export async function listNotifications(limit = 50): Promise<Notif[]> {
  if (supabase) {
    const { data, error } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(limit);
    if (error) throw error;
    return data as Notif[];
  }
  return (await list<Notif>('notifications', { order: 'created_at' })).slice(0, limit);
}
export async function markNotificationsRead(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const now = new Date().toISOString();
  if (supabase) { const { error } = await supabase.from('notifications').update({ read_at: now }).in('id', ids); if (error) throw error; return; }
  const d = demoLoad();
  d.notifications = d.notifications.map((n) => (ids.includes(n.id) ? { ...n, read_at: now } : n)) as Row[];
  demoSave(d);
}
/** Called by the customer pages (no login). The server skips staff previews and repeats within 30 minutes. */
export async function markViewed(kind: 'estimate' | 'invoice' | 'portal', token: string): Promise<void> {
  try {
    if (supabase) { await supabase.rpc('public_viewed', { p_kind: kind, t: token }); return; }
    const d = demoLoad();
    const tbl = kind === 'estimate' ? d.estimates : kind === 'invoice' ? d.invoices : d.customers;
    const doc = (tbl as unknown as Record<string, unknown>[]).find((r) => r[kind === 'portal' ? 'portal_token' : 'public_token'] === token);
    if (!doc || doc.status === 'draft') return;
    const key = kind === 'estimate' ? 'estimate_id' : kind === 'invoice' ? 'invoice_id' : 'customer_id';
    if (kind !== 'portal') { doc.view_count = Number(doc.view_count ?? 0) + 1; doc.first_viewed_at ??= new Date().toISOString(); doc.last_viewed_at = new Date().toISOString(); }
    const recent = (d.notifications as unknown as Notif[]).some((n) => n.kind === `${kind}_viewed` && n[key as keyof Notif] === doc.id && Date.now() - Date.parse(n.created_at) < 30 * 60000);
    if (!recent) {
      const c = (d.customers as unknown as Customer[]).find((x) => x.id === (kind === 'portal' ? doc.id : doc.customer_id));
      const label = kind === 'estimate' ? 'Estimate' : 'Invoice';
      d.notifications.push({ id: uid(), created_at: new Date().toISOString(), read_at: null, kind: `${kind}_viewed`, estimate_id: kind === 'estimate' ? doc.id : null, invoice_id: kind === 'invoice' ? doc.id : null, lead_id: null,
        customer_id: c?.id ?? null, title: kind === 'portal' ? 'Portal opened' : `${label} #${doc.number} viewed`, body: kind === 'portal' ? `${customerName(c)} opened their customer portal.` : `${label} #${doc.number} for ${customerName(c)} was viewed.` } as unknown as Row);
    }
    demoSave(d);
  } catch { /* never block the customer page */ }
}

/* ---------- AI helpers (Supabase Edge Function "ai", Gemini; owner OK 2027-01-01). Results are suggestions: a person reviews before saving. ---------- */
export const AI_READY = !!supabase;
export async function ai<T = Record<string, unknown>>(action: 'nameplate' | 'tidy', body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('AI works with the live CRM only (not in demo mode).');
  const { data, error } = await supabase.functions.invoke('ai', { body: { action, ...body } });
  if (error) {
    let msg = error.message;
    try { const ctx = (error as { context?: Response }).context; if (ctx && typeof ctx.json === 'function') { const j = await ctx.json(); msg = j.error ?? msg; } } catch { /* keep message */ }
    if (/Failed to send|not found|404/i.test(msg)) msg = 'AI is not set up yet (the server function is not deployed).';
    throw new Error(msg);
  }
  return data as T;
}
/** Shrink a photo to a JPEG (max 1600 px) and return base64 without the data: prefix. */
export async function photoToBase64(file: File, max = 1600): Promise<string> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}
