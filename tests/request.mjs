// The copy of each tow request (worker/index.js), without Cloudflare: what is sent, to whom, and what is refused.
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const SITE = 'https://alejostowingfl.com';
const GOOD = { issue: 'Flat tire', location: 'Del Prado Blvd and Veterans', gps: '26.56290,-81.94950', name: 'Test Driver', phone: '(239) 555-0199', vehicle: '2016 Honda Civic', destination: '', notes: 'Keys are with me', lang: 'en', website: '' };
let sent;
const env = (more = {}) => ({ ASSETS: { fetch: () => new Response('a page') }, EMAIL: { send: async (m) => { sent.push(m); return { messageId: '1' }; } }, REQUEST_EMAIL: 'owner@example.com', LIMIT: { limit: async () => ({ success: true }) }, ...more });
const post = async (body, { headers = {}, on = env(), method = 'POST', path = '/api/request' } = {}) => {
  sent = [];
  return worker.fetch(new Request(SITE + path, { method, headers: { Origin: SITE, ...headers }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }), on);
};
const check = async (name, run) => { await run(); console.log('  ok  ', name); };

console.log('copy of each request');
await check('a request is sent once, to the one address in the settings', async () => {
  assert.equal((await post({ ...GOOD, to: 'someone@else.com', subject: 'x' })).status, 204);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, 'owner@example.com');
  assert.equal(sent[0].from.email, 'requests@alejostowingfl.com');
  assert.equal(sent[0].subject, 'Tow request: Flat tire, Del Prado Blvd and Veterans');
  for (const part of ['Del Prado', 'https://maps.google.com/?q=26.56290,-81.94950', '(239) 555-0199', '2016 Honda Civic', 'Keys are with me', 'Language: English']) assert.ok(sent[0].text.includes(part), part);
  assert.ok(!sent[0].text.includes('Take it to'), 'empty fields are left out');
});
await check('line breaks in a field cannot add lines or headers', async () => {
  await post({ ...GOOD, issue: 'Flat\r\nBcc: a@b.c', name: 'A\nCallback: 900\u2028x' });
  assert.equal(sent[0].subject, 'Tow request: Flat Bcc: a@b.c, Del Prado Blvd and Veterans');
  assert.equal(sent[0].text.split('\n').filter((l) => l.startsWith('Callback:')).length, 1);
});
await check('a made-up map pin is left out', async () => {
  await post({ ...GOOD, gps: '1.0,2.0&x=https://bad.example' });
  assert.ok(!sent[0].text.includes('Map:'));
});
await check('long answers are cut', async () => {
  await post({ ...GOOD, notes: 'x'.repeat(2000) });
  assert.ok(sent[0].text.length < 1200);
});
for (const [name, body, options, status] of [
  ['a robot that fills in the hidden field', { ...GOOD, website: 'http://spam.example' }, {}, 400],
  ['a request without a usable phone number', { ...GOOD, phone: '12' }, {}, 400],
  ['a request without a location', { ...GOOD, location: ' ' }, {}, 400],
  ['something that is not a form', 'hello', {}, 400],
  ['a list instead of a form', '[1]', {}, 400],
  ['a huge request', { ...GOOD, notes: 'x'.repeat(9000) }, {}, 400],
  ['another website', GOOD, { headers: { Origin: 'https://other.example' } }, 403],
  ['too many in a minute', GOOD, { on: env({ LIMIT: { limit: async () => ({ success: false }) } }) }, 429],
  ['opening the address in a browser', null, { method: 'GET' }, 405],
  ['a preview, where no address is set', GOOD, { on: env({ REQUEST_EMAIL: undefined }) }, 503],
]) await check(`refused: ${name} (${status})`, async () => { assert.equal((await post(body, options)).status, status); assert.equal(sent.length, 0); });
await check('a mail failure is answered, and the log holds no customer details', async () => {
  const logged = [], keep = console.error;
  console.error = (...a) => logged.push(a.join(' '));
  try { assert.equal((await post(GOOD, { on: env({ EMAIL: { send: async () => { throw Object.assign(new Error('Test Driver'), { code: 'E_X' }); } } }) })).status, 502); } finally { console.error = keep; }
  assert.deepEqual(logged, ['request copy not sent: E_X']);
});
await check('every other address is a normal page', async () => assert.equal(await (await post(null, { method: 'GET', path: '/services/' })).text(), 'a page'));
