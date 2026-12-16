#!/usr/bin/env node
/**
 * Google Business Profile manager (Hannah Carter, with Rachel Morgan). Runs in GitHub Actions (gbp-manage.yml).
 * Owner decision 2026-11-28 / 2026-12-02: the team posts every 3 days, adds one real job photo a day when the
 * owner has sent one, replies to reviews (and rewrites old replies), and keeps the description and services current.
 *
 * HARD LIMITS (never changed by this script, whatever a queue file says):
 *   name, phone, address, categories, hours, service area, website, opening date. Nothing is ever deleted.
 *
 * MODE (env):
 *   audit   read everything (profile, attributes, services, reviews with replies, posts) → OUT_DIR/audit.{json,md}
 *   auto    audit + today's post from marketing/content/gbp-post-drafts.md + today's photo from
 *           marketing/gbp/queue/photos.json + queued replies from marketing/gbp/queue/replies.json
 *   profile apply marketing/gbp/profile.json (description + free-form services only), then audit
 *   DRY_RUN=1 prints what would be sent without writing.
 *
 * Done markers: DONE_DIR (a checkout of seo-data:gbp/done) prevents posting/uploading/replying twice.
 * Env: GBP_OAUTH_CLIENT_ID, GBP_OAUTH_CLIENT_SECRET, GBP_REFRESH_TOKEN, optional GBP_LOCATION, OUT_DIR, DONE_DIR, SITE.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const MODE = process.env.MODE || 'audit';
const DRY = process.env.DRY_RUN === '1';
const OUT = process.env.OUT_DIR || 'gbp';
const DONE = process.env.DONE_DIR || `${OUT}/done`;
const SITE = (process.env.SITE || 'https://aircareprohvac.com').replace(/\/$/, '');
const { GBP_OAUTH_CLIENT_ID: id, GBP_OAUTH_CLIENT_SECRET: secret, GBP_REFRESH_TOKEN: refresh } = process.env;
if (!id || !secret || !refresh) { console.error('GBP secrets missing.'); process.exit(1); }
mkdirSync(OUT, { recursive: true }); mkdirSync(DONE, { recursive: true });

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date()); // YYYY-MM-DD
const log = []; const say = (s) => { log.push(s); console.log(s); };

const tok = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ grant_type: 'refresh_token', client_id: id, client_secret: secret, refresh_token: refresh }) });
if (!tok.ok) { console.error(`GBP token failed (${tok.status}): ${(await tok.text()).slice(0, 200)}`); process.exit(1); }
const T = (await tok.json()).access_token;
const call = async (method, url, body) => {
  const r = await fetch(url, { method, headers: { authorization: `Bearer ${T}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${url.replace(/\?.*/, '')}: ${r.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
};
const get = (u) => call('GET', u);

// --- locate the profile -----------------------------------------------------------------------------------
const BI = 'https://mybusinessbusinessinformation.googleapis.com/v1';
const V4 = 'https://mybusiness.googleapis.com/v4';
const accounts = (await get('https://mybusinessaccountmanagement.googleapis.com/v1/accounts')).accounts ?? [];
let account, location;
for (const a of accounts) {
  const locs = (await get(`${BI}/${a.name}/locations?pageSize=100&readMask=name,title`)).locations ?? [];
  const pick = locs.find((l) => l.name === process.env.GBP_LOCATION) ?? locs.find((l) => /aircare/i.test(l.title ?? '')) ?? locs[0];
  if (pick) { account = a; location = pick; break; }
}
if (!location) { console.error('No Business Profile location found on this account.'); process.exit(1); }
const v4loc = `${V4}/${account.name}/${location.name}`;
const READ = 'name,title,categories,profile,serviceArea,regularHours,specialHours,serviceItems,openInfo,metadata,labels,phoneNumbers,websiteUri';
const loadProfile = () => get(`${BI}/${location.name}?readMask=${READ}`);

const done = (key) => existsSync(`${DONE}/${key}`);
const mark = (key, note) => { if (!DRY) writeFileSync(`${DONE}/${key}`, `${new Date().toISOString()} ${note}\n`); };

// --- profile update (description + free-form services only) ----------------------------------------------
async function applyProfile() {
  const f = 'marketing/gbp/profile.json';
  if (!existsSync(f)) { say('profile: no profile.json, nothing to apply'); return; }
  const want = JSON.parse(readFileSync(f, 'utf8'));
  const cur = await loadProfile();
  const masks = []; const body = {};
  if (want.description) {
    if (want.description.length > 750) throw new Error('description is over 750 characters');
    if (/\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}|https?:\/\//.test(want.description)) throw new Error('description must not contain phone numbers or links');
    if ((cur.profile?.description ?? '') !== want.description) { masks.push('profile.description'); body.profile = { description: want.description }; }
  }
  if (Array.isArray(want.services) && want.services.length) {
    const cat = cur.categories?.primaryCategory?.name; // e.g. categories/gcid:hvac_contractor
    const structured = (cur.serviceItems ?? []).filter((s) => s.structuredServiceItem); // keep Google's predefined ones
    const allowed = new Set([cat, ...(cur.categories?.additionalCategories ?? []).map((c) => c.name)]);
    const free = want.services.map((s) => ({ freeFormServiceItem: { category: allowed.has(s.category) ? s.category : cat, label: { displayName: s.name, description: s.description, languageCode: 'en' } } }));
    for (const s of want.services) if (s.name.length > 140 || (s.description ?? '').length > 250) throw new Error(`service too long: ${s.name}`);
    masks.push('serviceItems'); body.serviceItems = [...structured, ...free];
  }
  if (!masks.length) { say('profile: already up to date'); return; }
  if (DRY) { say(`profile (dry run): would update ${masks.join(', ')}`); return; }
  await call('PATCH', `${BI}/${location.name}?updateMask=${masks.join(',')}`, body);
  say(`profile: updated ${masks.join(', ')}`);
}

// --- service area: owner-approved removals only (adding needs Google place IDs; the owner adds in the app) ----
async function serviceArea() {
  const f = 'marketing/gbp/service-area.json';
  if (!existsSync(f)) { say('service area: no change file'); return; }
  const want = JSON.parse(readFileSync(f, 'utf8'));
  if (!/^owner \d{4}-\d{2}-\d{2}/.test(want.approved ?? '')) throw new Error('service-area.json needs "approved": "owner YYYY-MM-DD ..."');
  const cur = await loadProfile();
  const places = cur.serviceArea?.places?.placeInfos ?? [];
  const rm = new Set((want.remove ?? []).map((x) => x.toLowerCase()));
  const keep = places.filter((p) => !rm.has(p.placeName.toLowerCase()));
  if (keep.length === places.length) { say('service area: nothing to remove'); return; }
  if (!keep.some((p) => /^Chicago, IL/.test(p.placeName))) throw new Error('refusing: Chicago must stay in the service area');
  const body = { serviceArea: { ...cur.serviceArea, places: { placeInfos: keep } } };
  if (DRY) { say(`service area (dry run): remove ${places.length - keep.length}`); return; }
  await call('PATCH', `${BI}/${location.name}?updateMask=serviceArea`, body);
  say(`service area: removed ${places.filter((p) => rm.has(p.placeName.toLowerCase())).map((p) => p.placeName).join('; ')}`);
}

// --- booking button (Place Actions API): owner-approved appointment link -----------------------------------
// marketing/gbp/place-actions.json {approved: "owner YYYY-MM-DD ...", appointment: "https://..."}.
// Updates editable APPOINTMENT links that point elsewhere (e.g. the old Housecall Pro page), or adds one. Never deletes.
const PA = 'https://mybusinessplaceactions.googleapis.com/v1';
const listPlaceActions = async () => (await get(`${PA}/${location.name}/placeActionLinks`)).placeActionLinks ?? [];
async function placeActions() {
  const f = 'marketing/gbp/place-actions.json';
  if (!existsSync(f)) { say('place actions: no change file'); return; }
  const want = JSON.parse(readFileSync(f, 'utf8'));
  if (!/^owner \d{4}-\d{2}-\d{2}/.test(want.approved ?? '')) throw new Error('place-actions.json needs "approved": "owner YYYY-MM-DD ..."');
  if (!/^https:\/\/aircareprohvac\.com\//.test(want.appointment ?? '')) throw new Error('appointment link must be on aircareprohvac.com');
  const links = await listPlaceActions();
  say(`place actions now: ${links.map((l) => `${l.placeActionType} ${l.uri} (${l.isEditable ? 'editable' : 'not editable'})`).join(' | ') || 'none'}`);
  const mine = links.filter((l) => l.placeActionType === 'APPOINTMENT' && l.isEditable);
  if (mine.some((l) => l.uri === want.appointment)) { say('place actions: appointment link already set'); return; }
  if (mine.length) {
    for (const l of mine) {
      if (DRY) { say(`place actions (dry run): would change ${l.uri} → ${want.appointment}`); continue; }
      await call('PATCH', `${PA}/${l.name}?updateMask=uri`, { uri: want.appointment });
      say(`place actions: changed ${l.uri} → ${want.appointment}`);
    }
  } else {
    if (DRY) { say(`place actions (dry run): would add APPOINTMENT ${want.appointment}`); return; }
    await call('POST', `${PA}/${location.name}/placeActionLinks`, { uri: want.appointment, placeActionType: 'APPOINTMENT', isPreferred: true });
    say(`place actions: added APPOINTMENT ${want.appointment}`);
  }
}

// --- today's post from the drafts file --------------------------------------------------------------------
function draftPosts() {
  const md = readFileSync('marketing/content/gbp-post-drafts.md', 'utf8');
  return md.split(/\n(?=## Post · )/).filter((s) => s.startsWith('## Post · ')).map((s) => {
    const head = s.split('\n')[0];
    // Image name = date + optional letter (2026-12-28b.jpg) so a date whose post went out early can get a new one.
    const img = s.match(/Image: `marketing\/gbp\/posts\/((\d{4}-\d{2}-\d{2})[a-z]?)\.jpg`/);
    const url = head.match(/Button: Learn more → (\S+)/)?.[1];
    const text = s.split('\n').slice(1).filter((l) => !/^Image: /.test(l) && !/^Owner posts/i.test(l) && !/^✅/.test(l)).join('\n').trim();
    return { date: img?.[2], file: img?.[1], key: `post-${img?.[1]}`, url, text, ownerPosts: /Owner posts|✅ Posted/i.test(s) };
  }).filter((p) => p.date);
}
async function postDraft(date, { early = false } = {}) {
  const all = draftPosts().filter((d) => d.date === date);
  if (!all.length) { say(`post: none scheduled for ${date}`); return; }
  const p = all.find((d) => !d.ownerPosts && !done(d.key));
  if (!p) { say(`post: ${date} already published or marked for the owner`); return; }
  if (p.text.length > 1500) throw new Error('post text is over 1,500 characters');
  if (/\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}/.test(p.text)) throw new Error('post text must not contain a phone number');
  const body = { languageCode: 'en-US', topicType: 'STANDARD', summary: p.text,
    callToAction: p.url ? { actionType: 'LEARN_MORE', url: p.url } : undefined,
    media: [{ mediaFormat: 'PHOTO', sourceUrl: `${SITE}/gbp/posts/${p.file}.jpg` }] };
  if (DRY) { say(`post (dry run): ${date}${early ? ' (early)' : ''} → ${p.url}`); return; }
  const r = await call('POST', `${v4loc}/localPosts`, body);
  mark(p.key, `${r.name ?? ''}${early ? ` (posted early on ${today})` : ''}`); say(`post: published ${date}${early ? ` early on ${today}` : ''} (${r.state ?? 'submitted'})`);
}
const postToday = () => postDraft(today);
/** Owner-requested early posting of specific drafts (POST_DATES=YYYY-MM-DD,YYYY-MM-DD). The done marker keeps the daily run from posting them again. */
async function postDates() {
  const dates = (process.env.POST_DATES ?? '').split(/[ ,]+/).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
  if (!dates.length) throw new Error('post-dates mode needs POST_DATES (YYYY-MM-DD, comma separated)');
  for (const d of dates) { try { await postDraft(d, { early: true }); } catch (e) { say(`post ${d}: ERROR ${e.message}`); } }
}

// --- today's photo --------------------------------------------------------------------------------------
async function photoToday() {
  const f = 'marketing/gbp/queue/photos.json';
  if (!existsSync(f)) return;
  const q = JSON.parse(readFileSync(f, 'utf8')).filter((x) => x.date <= today && !done(`photo-${x.file.replace(/\W+/g, '_')}`));
  const x = q[0];
  if (!x) { say('photo: nothing queued'); return; }
  const key = `photo-${x.file.replace(/\W+/g, '_')}`;
  const body = { mediaFormat: 'PHOTO', locationAssociation: { category: x.category || 'AT_WORK' }, sourceUrl: `${SITE}/${x.file.replace(/^public\//, '')}`, description: x.description };
  if (DRY) { say(`photo (dry run): ${x.file}`); return; }
  await call('POST', `${v4loc}/media`, body);
  mark(key, x.file); say(`photo: uploaded ${x.file}`);
}

// --- queued review replies ------------------------------------------------------------------------------
async function replies() {
  const f = 'marketing/gbp/queue/replies.json';
  if (!existsSync(f)) return;
  for (const x of JSON.parse(readFileSync(f, 'utf8'))) {
    const key = `reply-${x.reviewId}-${x.version ?? 1}`;
    if (done(key)) continue;
    if (/\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}|\$\s?\d/.test(x.comment)) throw new Error(`reply ${x.reviewId}: no phone numbers or prices`);
    if (DRY) { say(`reply (dry run): ${x.reviewId}`); continue; }
    await call('PUT', `${v4loc}/reviews/${x.reviewId}/reply`, { comment: x.comment });
    mark(key, 'replied'); say(`reply: posted for ${x.reviewId}`);
  }
}

// --- audit -----------------------------------------------------------------------------------------------
async function audit() {
  const out = { generatedAt: new Date().toISOString(), today, errors: [] };
  const safe = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out.errors.push(`${k}: ${e.message}`); } };
  await safe('profile', loadProfile);
  await safe('attributes', () => get(`${BI}/${location.name}/attributes`));
  await safe('reviews', async () => {
    const all = []; let page = '';
    do { const r = await get(`${v4loc}/reviews?pageSize=50${page ? `&pageToken=${page}` : ''}`); all.push(...(r.reviews ?? [])); page = r.nextPageToken; } while (page && all.length < 500);
    return all.map((r) => ({ reviewId: r.reviewId, stars: r.starRating, date: r.createTime?.slice(0, 10), text: r.comment ?? '', reply: r.reviewReply?.comment ?? null, replyDate: r.reviewReply?.updateTime?.slice(0, 10) ?? null }));
  });
  await safe('posts', async () => (await get(`${v4loc}/localPosts?pageSize=20`)).localPosts?.map((p) => ({ date: p.createTime?.slice(0, 10), state: p.state, summary: (p.summary ?? '').slice(0, 120), cta: p.callToAction?.url ?? null })) ?? []);
  await safe('mediaCount', async () => (await get(`${v4loc}/media?pageSize=1`)).totalMediaItemCount ?? null);
  writeFileSync(`${OUT}/audit.json`, JSON.stringify(out, null, 2));
  const p = out.profile ?? {};
  const md = [`# GBP audit (${today})`, '',
    `**Name:** ${p.title} · **Primary category:** ${p.categories?.primaryCategory?.displayName} · **Additional:** ${(p.categories?.additionalCategories ?? []).map((c) => c.displayName).join(', ') || 'none'}`,
    `**Phone:** ${p.phoneNumbers?.primaryPhone} · **Website:** ${p.websiteUri} · **Open since:** ${JSON.stringify(p.openInfo?.openingDate ?? 'not set')}`,
    `**Service area:** ${(p.serviceArea?.places?.placeInfos ?? []).map((x) => x.placeName).join(', ') || 'not set'}`,
    `**Hours:** ${(p.regularHours?.periods ?? []).length} periods · **Photos/videos:** ${out.mediaCount ?? '?'}`, '',
    `## Description (${(p.profile?.description ?? '').length}/750)`, '', p.profile?.description ?? '(empty)', '',
    `## Services (${(p.serviceItems ?? []).length})`, '', ...(p.serviceItems ?? []).map((s) => `- ${s.freeFormServiceItem?.label?.displayName ?? s.structuredServiceItem?.serviceTypeId}${s.freeFormServiceItem?.label?.description ? `: ${s.freeFormServiceItem.label.description}` : ''}`), '',
    `## Attributes`, '', ...((out.attributes?.attributes ?? []).map((a) => `- ${a.name.replace(/.*\/attributes\//, '')}: ${JSON.stringify(a.values ?? a.repeatedEnumValue ?? a.uriValues)}`)), '',
    `## Posts (last ${(out.posts ?? []).length})`, '', ...(out.posts ?? []).map((x) => `- ${x.date} ${x.state}: ${x.summary}`), '',
    `## Reviews (${(out.reviews ?? []).length}) · without reply: ${(out.reviews ?? []).filter((r) => !r.reply).length}`, '',
    ...(out.reviews ?? []).map((r) => `- \`${r.reviewId}\` ${r.stars} ${r.date}: ${r.text.replace(/\s+/g, ' ').slice(0, 200) || '(no text)'}\n  - Reply (${r.replyDate ?? '-'}): ${r.reply ? r.reply.replace(/\s+/g, ' ') : '**none**'}`),
    '', out.errors.length ? `## Errors\n${out.errors.map((e) => `- ${e}`).join('\n')}` : '', '', `## Actions this run`, ...log.map((l) => `- ${l}`)].join('\n');
  writeFileSync(`${OUT}/audit.md`, md);
  console.log(`audit: ${(out.reviews ?? []).length} reviews, ${(out.posts ?? []).length} posts, errors ${out.errors.length}`);
}

if (MODE === 'profile') await applyProfile();
if (MODE === 'service-area') await serviceArea();
if (MODE === 'booking-link') await placeActions();
if (MODE === 'post-dates') await postDates();
if (MODE === 'auto') {
  for (const [k, fn] of [['post', postToday], ['photo', photoToday], ['replies', replies]]) {
    try { await fn(); } catch (e) { say(`${k}: ERROR ${e.message}`); }
  }
}
await audit();
