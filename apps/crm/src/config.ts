// Supabase project (owner, 2026-12-06). Both values are public by design: access is controlled by
// row-level security in supabase/schema.sql, public sign-ups are off, and new logins start inactive.
// VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in a local .env override these (empty values = demo mode).
export const SUPABASE_URL = 'https://psancmlklgssvbhbtkeu.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_BlfCPRKVkjTSC4GheDcjrQ_jRW57DC6';

// Company details for public CRM pages. The phone number comes from the website's single source (src/data/contact.ts).
export { PHONE_DISPLAY, PHONE_E164 } from '../../../src/data/contact';
export const COMPANY_NAME = 'CHICAGO AIRCARE PRO';
export const COMPANY_LICENSE = 'City of Chicago License #3065598';
