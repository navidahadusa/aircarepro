#!/usr/bin/env node
// Weekly SEO audit of the LIVE site (technical + on-page), plus the off-page
// numbers the repo already tracks. Free: no API keys needed.
//
// Usage: node scripts/seo-audit.mjs [--site https://aircareprohvac.com] [--out marketing/seo/audits/YYYY-MM-DD-weekly.md] [--json]
// Owner: Elena Brooks (technical/on-page), Hannah Carter + Natalie Foster (off-page). Runs every Monday.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { dirname } from 'node:path';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SITE = arg('--site', 'https://aircareprohvac.com').replace(/\/$/, '');
const HOST = new URL(SITE).host;
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
const OUT = arg('--out', `marketing/seo/audits/${today}-weekly.md`);
const UA = 'Mozilla/5.0 (compatible; AircareSEOAudit/1.0)';
const NOINDEX_OK = [/^\/thank-you\//, /^\/crm\//, /^\/review\//, /^\/ac-repair-chicago\//];

async function get(url, opts = {}) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { redirect: opts.follow ? 'follow' : 'manual', headers: { 'user-agent': UA, 'accept-encoding': 'gzip, br' } });
    const body = opts.body === false ? '' : await r.text();
    return { status: r.status, headers: r.headers, body, ms: Date.now() - t0, location: r.headers.get('location') };
  } catch (e) {
    return { status: 0, error: e.message, headers: new Headers(), body: '', ms: Date.now() - t0 };
  }
}

async function pool(items, n, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i')); return m ? decode(m[2] ?? m[3] ?? '') : null; };
const metaContent = (html, key, val) => {
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) if ((attr(tag, key) || '').toLowerCase() === val) return attr(tag, 'content');
  return null;
};
const pathOf = (u) => { try { return new URL(u, SITE).pathname; } catch { return u; } };

function analyze(url, html) {
  const p = pathOf(url);
  const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
  const desc = metaContent(html, 'name', 'description');
  const robots = (metaContent(html, 'name', 'robots') || '').toLowerCase();
  const canonTag = (html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [])[0];
  const canonical = canonTag ? attr(canonTag, 'href') : null;
  const h1s = (html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || []).map((h) => decode(h.replace(/<[^>]+>/g, '')));
  const imgs = html.match(/<img\b[^>]*>/gi) || [];
  const noAlt = imgs.filter((t) => attr(t, 'alt') === null).length;
  const noDims = imgs.filter((t) => !attr(t, 'width') || !attr(t, 'height')).length;
  const ld = []; let ldErrors = 0;
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1]);
      const walk = (o) => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (o['@type']) ld.push([].concat(o['@type']).join('+')); if (o['@graph']) walk(o['@graph']); } };
      walk(j);
    } catch { ldErrors++; }
  }
  const links = [...html.matchAll(/<a\b[^>]*href=["']([^"'#]+)[^"']*["'][^>]*>/gi)].map((m) => m[1]);
  const internal = new Set(); let external = 0;
  for (const h of links) {
    if (/^(tel:|sms:|mailto:|javascript:)/i.test(h)) continue;
    try { const u = new URL(h, SITE); if (u.host === HOST) internal.add(u.pathname); else external++; } catch {}
  }
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const words = (text.match(/\b[\w'’-]+\b/g) || []).length;
  return {
    path: p, title, desc, robots, canonical, h1s, imgs: imgs.length, noAlt, noDims, ld, ldErrors,
    internal: [...internal], external, words,
    lang: /<html[^>]*\slang=/i.test(html), viewport: /name=["']viewport["']/i.test(html),
    og: !!metaContent(html, 'property', 'og:title'), bytes: Buffer.byteLength(html),
  };
}

async function main() {
  const issues = { high: [], med: [], low: [] };
  const add = (lvl, area, msg) => issues[lvl].push(`**${area}:** ${msg}`);

  // ---------- Site-level technical checks ----------
  const site = {};
  const robots = await get(`${SITE}/robots.txt`, { follow: true });
  site.robots = robots.status;
  if (robots.status !== 200) add('high', 'robots.txt', `returns ${robots.status}`);
  else {
    if (!/sitemap:/i.test(robots.body)) add('med', 'robots.txt', 'no Sitemap line');
    if (/^disallow:\s*\/\s*$/im.test(robots.body)) add('high', 'robots.txt', 'blocks the whole site (Disallow: /)');
  }
  const sm = await get(`${SITE}/sitemap-index.xml`, { follow: true });
  let urls = [];
  if (sm.status !== 200) add('high', 'Sitemap', `sitemap-index.xml returns ${sm.status}`);
  else {
    for (const loc of [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])) {
      const s = await get(loc, { follow: true });
      urls.push(...[...s.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
    }
  }
  urls = [...new Set(urls)];
  site.sitemapUrls = urls.length;

  const variants = [
    [`http://${HOST}/`, 'HTTP → HTTPS'],
    [`https://www.${HOST}/`, 'www → non-www'],
    [`${SITE}/furnace-repair`, 'no trailing slash → slash'],
  ];
  site.redirects = [];
  for (const [u, label] of variants) {
    const r = await get(u, { body: false });
    const ok = [301, 308].includes(r.status);
    site.redirects.push(`${label}: ${r.status || r.error}${r.location ? ` → ${r.location}` : ''}`);
    if (!ok && r.status !== 0) add(r.status === 302 || r.status === 307 ? 'med' : 'high', 'Redirects', `${label} answers ${r.status} (expected 301)`);
  }
  const nf = await get(`${SITE}/this-page-should-not-exist-${Date.now()}/`, { follow: true });
  site.notFound = nf.status;
  if (nf.status !== 404) add('high', 'Errors', `a missing page returns ${nf.status} instead of 404 (soft 404)`);

  const home = await get(`${SITE}/`, { follow: true });
  const h = home.headers;
  site.homeMs = home.ms;
  site.headers = {
    hsts: !!h.get('strict-transport-security'),
    nosniff: (h.get('x-content-type-options') || '').includes('nosniff'),
    compression: h.get('content-encoding') || 'none',
    cache: h.get('cache-control') || 'none',
  };
  if (!site.headers.hsts) add('low', 'Security headers', 'no Strict-Transport-Security header');
  if (!site.headers.nosniff) add('low', 'Security headers', 'no X-Content-Type-Options: nosniff');
  if (site.headers.compression === 'none') add('med', 'Speed', 'HTML is not compressed (gzip/brotli)');

  // ---------- Per-page technical + on-page ----------
  const pages = await pool(urls, 6, async (u) => {
    const r = await get(u);
    const a = r.status === 200 ? analyze(u, r.body) : { path: pathOf(u) };
    return { url: u, status: r.status, ms: r.ms, location: r.location, ...a };
  });

  const titles = new Map(), descs = new Map();
  for (const p of pages) {
    if (p.status !== 200) { add('high', 'Sitemap', `${p.path} returns ${p.status}${p.location ? ` → ${p.location}` : ''} (sitemap must list only 200 pages)`); continue; }
    const noindexOk = NOINDEX_OK.some((re) => re.test(p.path));
    if (p.robots.includes('noindex') && !noindexOk) add('high', 'Indexing', `${p.path} is noindex but listed in the sitemap`);
    if (!p.canonical) add('med', 'Canonical', `${p.path} has no canonical`);
    else if (pathOf(p.canonical) !== p.path || !p.canonical.startsWith(SITE)) add('med', 'Canonical', `${p.path} canonical points to ${p.canonical}`);
    if (!p.title) add('high', 'Title', `${p.path} has no title`);
    else {
      if (p.title.length > 65) add('low', 'Title', `${p.path} title is ${p.title.length} chars (may be cut): "${p.title}"`);
      if (p.title.length < 25) add('low', 'Title', `${p.path} title is short (${p.title.length} chars)`);
      titles.set(p.title, [...(titles.get(p.title) || []), p.path]);
    }
    if (!p.desc) add('med', 'Meta description', `${p.path} has none`);
    else {
      if (p.desc.length > 160) add('low', 'Meta description', `${p.path} is ${p.desc.length} chars`);
      if (p.desc.length < 70) add('low', 'Meta description', `${p.path} is short (${p.desc.length} chars)`);
      descs.set(p.desc, [...(descs.get(p.desc) || []), p.path]);
    }
    if (p.h1s.length === 0) add('high', 'H1', `${p.path} has no H1`);
    if (p.h1s.length > 1) add('med', 'H1', `${p.path} has ${p.h1s.length} H1s`);
    if (p.ldErrors) add('high', 'Schema', `${p.path} has ${p.ldErrors} JSON-LD block(s) that don't parse`);
    if (!p.ld.length) add('med', 'Schema', `${p.path} has no JSON-LD`);
    if (p.noAlt) add('med', 'Images', `${p.path}: ${p.noAlt} image(s) without alt`);
    if (p.noDims) add('low', 'Images', `${p.path}: ${p.noDims} image(s) without width/height (layout shift)`);
    if (!p.lang || !p.viewport) add('med', 'HTML', `${p.path} missing ${!p.lang ? 'lang ' : ''}${!p.viewport ? 'viewport' : ''}`);
    if (!p.og) add('low', 'Social', `${p.path} has no og:title`);
    if (p.words < 300 && !noindexOk) add('low', 'Content', `${p.path} looks thin (${p.words} words incl. navigation)`);
    if (p.ms > 1500) add('low', 'Speed', `${p.path} took ${p.ms} ms to load the HTML`);
  }
  for (const [t, ps] of titles) if (ps.length > 1) add('med', 'Title', `duplicate "${t}" on ${ps.join(', ')}`);
  for (const [d, ps] of descs) if (ps.length > 1) add('med', 'Meta description', `duplicate on ${ps.join(', ')}`);

  // Internal links: broken targets + pages nothing links to
  const ok = pages.filter((p) => p.status === 200);
  const linkedTo = new Map();
  for (const p of ok) for (const l of p.internal) linkedTo.set(l, (linkedTo.get(l) || 0) + 1);
  const known = new Set(pages.map((p) => p.path));
  const unknown = [...linkedTo.keys()].filter((l) => !known.has(l) && !/\.(jpg|jpeg|png|webp|svg|pdf|xml|ico|css|js|woff2?)$/i.test(l) && !l.startsWith('/crm'));
  const checked = await pool(unknown, 6, async (l) => [l, (await get(SITE + l, { body: false })).status]);
  const broken = checked.filter(([, s]) => s >= 400 || s === 0);
  const redirected = checked.filter(([, s]) => s >= 300 && s < 400);
  for (const [l, s] of broken) add('high', 'Broken links', `${l} (${s}) is linked from ${ok.filter((p) => p.internal.includes(l)).slice(0, 3).map((p) => p.path).join(', ')}`);
  for (const [l, s] of redirected) add('low', 'Internal redirects', `${l} (${s}) is linked internally; link to the final URL`);
  const orphans = ok.filter((p) => p.path !== '/' && !linkedTo.get(p.path));
  for (const p of orphans) add('med', 'Orphans', `${p.path} is in the sitemap but no page links to it`);

  // ---------- Off-page (data already in the repo) ----------
  const off = {};
  const csv = (f) => existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')) : [];
  const cit = csv('marketing/citations/citation-tracker.csv');
  off.citations = cit.reduce((m, r) => (m[r[5]] = (m[r[5]] || 0) + 1, m), {});
  const bl = csv('marketing/backlinks/opportunities-tracker.csv');
  off.backlinks = bl.reduce((m, r) => (m[r[13]] = (m[r[13]] || 0) + 1, m), {});
  try {
    const gbp = execSync('git show origin/seo-data:gbp/latest.md', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    off.gbpDate = (gbp.match(/snapshot \((\d{4}-\d{2}-\d{2})\)/) || [])[1];
    off.gbpLines = gbp.split('\n').filter((l) => /^\| (Calls|Website clicks|Direction|Reviews|Average rating)/.test(l));
    off.gbpReviews = gbp.split('\n').filter((l) => /review/i.test(l) && /\d/.test(l) && !/writereview/.test(l)).slice(0, 4);
  } catch { off.gbpDate = null; }
  if ((off.backlinks.live || 0) === 0) add('med', 'Backlinks', 'no live backlinks recorded in the tracker yet');
  if ((off.citations['ready-owner-submits'] || 0) > 0) add('med', 'Citations', `${off.citations['ready-owner-submits']} listings are prepared and waiting for the owner to submit`);

  // ---------- Report ----------
  const result = { date: today, site: SITE, siteChecks: site, pages: pages.length, ok: ok.length, issues, off,
    avgMs: Math.round(ok.reduce((s, p) => s + p.ms, 0) / (ok.length || 1)), avgKb: Math.round(ok.reduce((s, p) => s + p.bytes, 0) / (ok.length || 1) / 1024) };
  if (args.includes('--json')) { console.log(JSON.stringify(result, null, 2)); return; }

  const total = issues.high.length + issues.med.length + issues.low.length;
  const score = Math.max(0, 100 - issues.high.length * 5 - issues.med.length * 2 - Math.min(20, issues.low.length * 0.5));
  const list = (a) => a.length ? a.map((x) => `- ${x}`).join('\n') : '- None';
  const md = `# Weekly SEO audit: ${today}

Site: ${SITE} · Run by \`node scripts/seo-audit.mjs\` (live site, ${pages.length} sitemap URLs).
Owners: Elena Brooks (technical + on-page), Hannah Carter (citations, GBP), Natalie Foster (backlinks). Approved by Sophia Reynolds.

## Summary
| Check | Result |
|---|---|
| Health score (100 minus 5 per high, 2 per medium, 0.5 per low issue, capped) | **${Math.round(score)}** |
| Issues | ${issues.high.length} high · ${issues.med.length} medium · ${issues.low.length} low (${total} total) |
| Sitemap URLs returning 200 | ${ok.length} / ${pages.length} |
| Broken internal links | ${broken.length} |
| Orphan pages | ${orphans.length} |
| Average HTML response | ${result.avgMs} ms · ${result.avgKb} KB |

## Technical (site level)
- robots.txt: ${site.robots} · sitemap: ${site.sitemapUrls} URLs · missing page returns ${site.notFound}
- ${site.redirects.join('\n- ')}
- Home page: ${site.homeMs} ms · compression ${site.headers.compression} · HSTS ${site.headers.hsts ? 'yes' : 'no'} · nosniff ${site.headers.nosniff ? 'yes' : 'no'} · cache-control \`${site.headers.cache}\`

## Issues to fix
### High
${list(issues.high)}

### Medium
${list(issues.med)}

### Low
${list(issues.low)}

## Off-page (from the trackers and the GBP API)
- **Citations** (\`marketing/citations/citation-tracker.csv\`): ${Object.entries(off.citations).map(([k, v]) => `${k} ${v}`).join(' · ')}
- **Backlink pipeline** (\`marketing/backlinks/opportunities-tracker.csv\`): ${Object.entries(off.backlinks).map(([k, v]) => `${k} ${v}`).join(' · ')}
- **GBP** (snapshot ${off.gbpDate || 'missing'}): ${(off.gbpLines || []).map((l) => l.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim()).join(' · ') || 'no data'}
- Domain authority, referring domains and reviews: the team adds these by hand from the connected tools (Ahrefs free DR, Semrush when available, GBP reviews). Never estimated.

## Not covered by this script (checked by hand each week)
- Core Web Vitals: PageSpeed Insights for the home page, one service page, one area page and one post (mobile).
- Search Console Pages report and Core Web Vitals report: excluded/not indexed reasons.
- Rendered check on a phone: CTAs, sticky Call/Text bar, no horizontal scroll.
`;
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, md);
  console.log(`Wrote ${OUT}: score ${Math.round(score)}, ${issues.high.length} high / ${issues.med.length} medium / ${issues.low.length} low, ${broken.length} broken links, ${orphans.length} orphans`);
}

main().catch((e) => { console.error(e); process.exit(1); });
