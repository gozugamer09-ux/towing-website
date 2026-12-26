// The site's only server code: a copy of each tow request, sent by email the moment the customer
// presses "Text my request". The text to the company phone does not depend on it: when this fails,
// the form carries on as if it wasn't there. Nothing is stored here.
//
// Needs (see docs/AGENT-WORKFLOW.md, "Copy of each request"): Email Routing on for the domain, the
// receiving address verified in Cloudflare, and that address in the Worker's secret REQUEST_EMAIL.
// The address is never written in this repository, which anyone can read.
const FROM = { email: 'requests@alejostowingfl.com', name: "Alejo's Towing website" };
const MAX_BYTES = 4000;
const LIMITS = { issue: 60, location: 200, name: 80, phone: 20, vehicle: 80, destination: 120, notes: 500 };

const answer = (status) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
// One line of plain text: no line breaks or control characters, so nobody can add lines of their own.
const clean = (value, max) => (typeof value === 'string' ? value.replace(/[\p{C}\p{Zl}\p{Zp}\s]+/gu, ' ').trim().slice(0, max) : '');

export function read(body) {
  if (!body || typeof body !== 'object' || body.website) return null; // "website" is a hidden field only robots fill in.
  const r = Object.fromEntries(Object.entries(LIMITS).map(([key, max]) => [key, clean(body[key], max)]));
  const digits = r.phone.replace(/\D/g, '');
  if (!r.issue || r.location.length < 3 || !r.name || !/^1?\d{10}$/.test(digits)) return null;
  const pin = /^-?\d{1,2}\.\d{1,6},-?\d{1,3}\.\d{1,6}$/.test(body.gps || '') ? body.gps : '';
  return { ...r, pin, lang: body.lang === 'es' ? 'Spanish' : 'English' };
}

export function write(r) {
  const lines = [['What happened', r.issue], ['Location', r.location], ['Map', r.pin && `https://maps.google.com/?q=${r.pin}`], ['Name', r.name],
    ['Callback', r.phone], ['Vehicle', r.vehicle], ['Take it to', r.destination], ['Notes', r.notes], ['Language', r.lang]];
  return {
    subject: `Tow request: ${r.issue}, ${r.location}`.slice(0, 120), // what and where, readable from a phone's lock screen
    text: `${lines.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join('\n')}\n\n`
      + 'Sent by the website when the customer pressed "Text my request". They may not have pressed Send in Messages yet.\n',
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/request') return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return answer(405);
    if (request.headers.get('Origin') !== url.origin) return answer(403); // only from this site's own pages
    if (!env.EMAIL || !env.REQUEST_EMAIL) return answer(503); // not set up (previews, for example)
    if (env.LIMIT && !(await env.LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'unknown' })).success) return answer(429);
    const raw = await request.text();
    let body = null;
    if (raw.length <= MAX_BYTES) try { body = JSON.parse(raw); } catch { /* answered below */ }
    const order = read(body);
    if (!order) return answer(400);
    try {
      await env.EMAIL.send({ to: env.REQUEST_EMAIL, from: FROM, ...write(order) });
    } catch (error) {
      console.error('request copy not sent:', error.code || error.name); // never the customer's details
      return answer(502);
    }
    return answer(204);
  },
};
