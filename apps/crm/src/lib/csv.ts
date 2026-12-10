/** Small RFC 4180 CSV parser: quoted fields, escaped quotes, commas and newlines inside quotes, BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let f = ''; let q = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(f); f = ''; if (row.some((x) => x.trim())) rows.push(row); row = [];
    } else f += c;
  }
  row.push(f); if (row.some((x) => x.trim())) rows.push(row);
  return rows;
}

const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '');
/** Pick the column whose header matches one of the candidate names best (exact first, then contains). */
export function guessColumn(headers: string[], candidates: string[]): number {
  const H = headers.map(norm);
  for (const c of candidates) { const i = H.indexOf(norm(c)); if (i >= 0 && H[i]) return i; }
  for (const c of candidates) { const i = H.findIndex((h) => !!h && h.includes(norm(c))); if (i >= 0) return i; }
  return -1;
}
export const digits = (p: string) => p.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
export const money = (v: string) => { const n = Number(String(v).replace(/[^0-9.-]/g, '')); return Number.isFinite(n) ? n : 0; };
export function parseDate(v: string): string | null {
  if (!v?.trim()) return null;
  const t = Date.parse(v);
  if (!Number.isNaN(t)) return new Date(t).toISOString();
  const m = v.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) { const y = Number(m[3]) < 100 ? 2000 + Number(m[3]) : Number(m[3]); return new Date(y, Number(m[1]) - 1, Number(m[2]), 12).toISOString(); }
  return null;
}
