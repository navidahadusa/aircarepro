// CHICAGO AIRCARE PRO CRM: AI helpers (owner OK 2027-01-01: "use it, and let it tidy the sentences").
// Supabase Edge Function (Deno), deployed by .github/workflows/crm-functions.yml.
//
// Secrets (set by the workflow from GitHub secrets):
//   GEMINI_API_KEY   Google AI Studio API key (aistudio.google.com → Get API key), created by the owner
//   GEMINI_MODEL     optional model id (default below)
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
//
// POST /ai {action: 'nameplate', image: <base64 JPEG>, mime?: 'image/jpeg'} → {brand, model, serial, kind, install_year}
// POST /ai {action: 'tidy', text}                                        → {text}
// Rules: only signed-in active staff; nothing is saved here (the CRM shows the result and a person decides);
// no prices, promises or facts are added; never send card or payment data.

import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const KEY = Deno.env.get('GEMINI_API_KEY') ?? '';
const MODEL = Deno.env.get('GEMINI_MODEL') || 'gemini-helium';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function requireStaff(req: Request) {
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data } = await db.auth.getUser(jwt);
  if (!data.user) return null;
  const { data: s } = await db.from('staff').select('id, active').eq('id', data.user.id).maybeSingle();
  return s?.active ? s : null;
}

async function gemini(parts: unknown[], schema: Record<string, unknown>, system: string) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.2, maxOutputTokens: 1024 },
    }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d?.error?.message ?? `Gemini error ${r.status}`);
  const text = d?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  return JSON.parse(text || '{}');
}

const NAMEPLATE_SYSTEM = `You read the rating plate (nameplate) of residential HVAC equipment from a photo.
Return only what is printed and legible. Never guess: leave a field empty when it is not clearly readable.
kind: one of furnace, boiler, air conditioner, heat pump, mini-split, air handler, thermostat, other.
install_year: only a manufacture date printed on the plate (4-digit year), else empty.`;
const TIDY_SYSTEM = `You tidy a residential HVAC technician's job notes into a clear "work performed" note a homeowner can read.
Keep every fact, part name, model number and measurement the technician wrote. Do not add facts, causes, prices, warranties, promises or recommendations that are not in the notes.
Fix spelling and grammar, use short plain sentences in English, past tense, no filler, no exclamation marks. Keep it about as long as the original.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    if (!(await requireStaff(req))) return json({ error: 'Please sign in again.' }, 401);
    if (!KEY) return json({ error: 'AI is not set up yet: the owner needs to add the Gemini API key.' }, 503);
    const body = await req.json().catch(() => ({}));
    if (body.action === 'nameplate') {
      const image = String(body.image ?? '');
      if (!image || image.length > 6_000_000) return json({ error: 'Photo missing or too large.' }, 400);
      const out = await gemini(
        [{ inlineData: { mimeType: body.mime || 'image/jpeg', data: image } }, { text: 'Read this equipment nameplate.' }],
        { type: 'object', properties: { brand: { type: 'string' }, model: { type: 'string' }, serial: { type: 'string' }, kind: { type: 'string' }, install_year: { type: 'string' } }, required: ['brand', 'model', 'serial', 'kind', 'install_year'] },
        NAMEPLATE_SYSTEM,
      );
      return json(out);
    }
    if (body.action === 'tidy') {
      const text = String(body.text ?? '').trim();
      if (!text) return json({ error: 'Nothing to tidy.' }, 400);
      if (text.length > 6000) return json({ error: 'Notes are too long to tidy in one go.' }, 400);
      const out = await gemini([{ text }], { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] }, TIDY_SYSTEM);
      return json({ text: String(out.text ?? '') });
    }
    return json({ error: 'Unknown action.' }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
});
