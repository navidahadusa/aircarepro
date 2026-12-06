import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config';

export type LeadSource = 'google-ads' | 'lsa' | 'gbp' | 'website' | 'yelp' | 'meta' | 'referral' | 'repeat' | 'nextdoor' | 'phone' | 'other';
export type LeadStatus = 'new' | 'contacted' | 'booked' | 'won' | 'lost';
export type JobStatus = 'unscheduled' | 'scheduled' | 'on-the-way' | 'in-progress' | 'completed' | 'canceled';

export interface Customer {
  id: string; first_name: string; last_name: string; company: string; phone: string; email: string;
  street: string; unit: string; city: string; zip: string; property_type: string; equipment: string;
  notes: string; source: string; created_at: string;
}
export interface Lead {
  id: string; customer_id: string | null; name: string; phone: string; email: string; city: string; service: string;
  urgency: 'emergency' | 'soon' | 'normal' | 'planned'; source: LeadSource; status: LeadStatus; lost_reason: string;
  value_estimate: number | null; notes: string; created_at: string;
}
export interface Job {
  id: string; customer_id: string; lead_id: string | null; title: string;
  job_type: 'repair' | 'maintenance' | 'install' | 'estimate' | 'warranty' | 'other'; status: JobStatus;
  scheduled_start: string | null; scheduled_end: string | null; tech_id: string | null; address: string;
  description: string; work_notes: string; created_at: string;
}
export interface Staff { id: string; full_name: string; role: 'owner' | 'office' | 'tech'; color: string; active: boolean }
export interface JobPhoto { id: string; job_id: string; storage_path: string; kind: 'before' | 'after' | 'other'; caption: string; ok_for_marketing: boolean; created_at: string; url?: string }

type Table = 'customers' | 'leads' | 'jobs' | 'staff' | 'job_photos';
type Row = { id: string; created_at?: string };

export const LEAD_SOURCES: Record<LeadSource, string> = {
  'google-ads': 'Google Ads', lsa: 'Local Services Ads', gbp: 'Google Business Profile', website: 'Website',
  yelp: 'Yelp', meta: 'Facebook / Instagram', referral: 'Referral', repeat: 'Repeat customer', nextdoor: 'Nextdoor', phone: 'Phone (unknown)', other: 'Other',
};
export const LEAD_STATUSES: LeadStatus[] = ['new', 'contacted', 'booked', 'won', 'lost'];
export const JOB_STATUSES: JobStatus[] = ['unscheduled', 'scheduled', 'on-the-way', 'in-progress', 'completed', 'canceled'];

const env = import.meta.env;
const url = (env.VITE_SUPABASE_URL ?? SUPABASE_URL) as string;
const key = (env.VITE_SUPABASE_ANON_KEY ?? SUPABASE_PUBLISHABLE_KEY) as string;
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;
export const DEMO = !supabase;

/* ---------- Demo mode: everything stays in this browser (localStorage). For trying the app before Supabase exists. ---------- */
const LS = 'aircare-crm-demo-v1';
function demoLoad(): Record<Table, Row[]> {
  try { const raw = localStorage.getItem(LS); if (raw) return JSON.parse(raw); } catch { /* empty */ }
  return { customers: [], leads: [], jobs: [], staff: [{ id: 'demo-owner', full_name: 'Owner (demo)', role: 'owner', color: '#1d4373', active: true } as unknown as Row], job_photos: [] };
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
  const created = { ...row, id: uid(), created_at: new Date().toISOString() } as T & Row;
  rows.push(created);
  demoSave(d);
  return created;
}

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
    const path = `${jobId}/${uid()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const up = await supabase.storage.from('job-photos').upload(path, file, { contentType: file.type });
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
