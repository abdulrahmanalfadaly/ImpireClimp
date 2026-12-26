// The picture maker against a pretend Google on this computer. Nothing here uses the internet, a real key or money.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { run } from '../make.js';
import { askHidden, readKey, wrongKey } from '../key.js';
import * as google from '../makers/google.js';
import * as realPlan from '../plan.js';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const KEY = 'AQ.pretend_key-0123456789abcdefghij';
const plan = { ...realPlan, LIMIT_USD: 5, ITEMS: { cafe: realPlan.ITEMS.cafe, star: { kind: 'icon', ask: 'A golden star.' } } };
// A red house on see-through ground, a little different every time.
let count = 0;
const house = (clear = true) => sharp({ create: { width: 1024, height: 1024, channels: 4, background: clear ? { r: 0, g: 0, b: 0, alpha: 0 } : '#ffffff' } }).composite([{ input: { create: { width: 500 + ++count, height: 400, channels: 4, background: '#d33333' } }, left: 200, top: 300 }]).png().toBuffer();
const answer = (png) => ({ id: 'v1_x', status: 'completed', model: google.MODEL, usage: { total_input_tokens: 1300, total_output_tokens: 1120, total_thought_tokens: 200, output_tokens_by_modality: [{ modality: 'image', tokens: 1120 }] }, steps: [{ type: 'thought', summary: [] }, { type: 'model_output', content: [{ type: 'image', mime_type: 'image/png', data: png.toString('base64') }] }] });

async function world(t, { key = true, reply, ...more } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pictures-')); const dir = path.join(root, 'pictures'); fs.mkdirSync(dir); fs.writeFileSync(path.join(root, '.gitignore'), '*.local.php\n'); spawnSync('git', ['init', '-q', root]);
  const tex = path.join(root, 'public_html/play-online/tex'); fs.mkdirSync(path.join(tex, 't'), { recursive: true }); fs.copyFileSync(path.join(REPO, 'public_html/play-online/tex/t/place-coffee-1.webp'), path.join(tex, 't/place-coffee-1.webp'));
  const asked = []; const said = [];
  const server = http.createServer(async (req, res) => {
    let text = ''; for await (const c of req) text += c; asked.push({ method: req.method, url: req.url, key: req.headers['x-goog-api-key'], body: text && JSON.parse(text) });
    const r = (await reply?.(asked.length, req)) || (req.method === 'GET' ? [200, { name: `models/${google.MODEL}` }] : [200, answer(await house())]);
    if (r === 'drop') return req.socket.destroy(); res.writeHead(r[0], { 'content-type': 'application/json', ...r[2] }).end(JSON.stringify(r[1]));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done)); t.after(() => { server.closeAllConnections(); server.close(); fs.rmSync(root, { recursive: true, force: true }); });
  const go = (...argv) => run(argv, { root, dir, plan, say: (s) => said.push(s), ask: async () => KEY, net: { base: `http://127.0.0.1:${server.address().port}/v1beta`, pause: 5 }, ...more });
  if (key) { await go('key'); asked.length = 0; said.length = 0; }
  const state = () => JSON.parse(fs.readFileSync(path.join(dir, 'work/state.json'))); return { root, dir, tex, asked, said, go, state };
}

test('the key goes into one file that Git ignores, is checked for free, and is never shown', async (t) => {
  const w = await world(t, { key: false }); await w.go('key');
  assert.equal(readKey(path.join(w.dir, 'key.local.php'), 'GEMINI_API_KEY'), KEY); assert.match(fs.readFileSync(path.join(w.dir, 'key.local.php'), 'utf8'), /^<\?php exit;/);
  assert.deepEqual(w.asked.map((a) => [a.method, a.url, a.key]), [['GET', `/v1beta/models/${google.MODEL}`, KEY]]); assert.ok(!w.said.join().includes(KEY));
  assert.equal(spawnSync('git', ['status', '--short', '-uall'], { cwd: w.root, encoding: 'utf8' }).stdout.includes('key'), false);
});
test('the real project ignores the key file and the working folder', () => {
  for (const f of ['pictures/key.local.php', 'pictures/key.new.local.php', 'pictures/work/state.json']) assert.equal(spawnSync('git', ['check-ignore', '-q', f], { cwd: REPO }).status, 0, f);
});
test('the key is not saved when Git would not ignore it', async (t) => {
  const w = await world(t, { key: false }); fs.writeFileSync(path.join(w.root, '.gitignore'), ''); await assert.rejects(w.go('key'), /not saved/); assert.equal(fs.existsSync(path.join(w.dir, 'key.local.php')), false);
});
test('typing the key shows stars only, and pasted wrong things are noticed', async () => {
  const input = new PassThrough(); const output = new PassThrough(); let shown = ''; output.on('data', (d) => { shown += d; }); const got = askHidden('Key: ', input, output);
  input.write(`\x1b[200~${KEY}x\x1b[201~`); input.write('\x7f\r'); assert.equal(await got, KEY); assert.ok(!shown.includes(KEY.slice(0, 5))); assert.match(shown, /\*{20}/);
  assert.match(wrongKey('sk-proj-abcdefghijklmnopqrstuvwxyz'), /OpenAI/); assert.ok(wrongKey('hello there')); assert.equal(wrongKey(KEY), null);
});
test('it asks for a see-through picture and shows how the building looks today', async (t) => {
  const w = await world(t); await w.go('make', 'cafe', '--count', '1'); const { url, key, body } = w.asked[0];
  assert.equal(url, '/v1beta/interactions'); assert.equal(key, KEY); assert.equal(body.model, 'gemini-nano-banana-3'); assert.equal(body.store, false);
  assert.deepEqual(body.response_format, { type: 'image', mime_type: 'image/png', aspect_ratio: '1:1', image_size: '1K', background: 'transparent' });
  assert.deepEqual(body.input.map((i) => i.type), ['text', 'image']); assert.match(body.input[0].text, /CORNER CAFE/); assert.ok(!JSON.stringify(body).includes(KEY));
});
test('the same picture is never paid for twice, and only what is missing is made', async (t) => {
  const w = await world(t); await w.go('make', 'cafe', '--count', '2'); await w.go('make', 'cafe', '--count', '2'); assert.equal(w.asked.length, 2); await w.go('make', 'cafe', '--count', '3'); assert.equal(w.asked.length, 3);
  assert.deepEqual(w.state().made.cafe.map((v) => v.n), [1, 2, 3]); assert.equal(w.state().spent.length, 3); assert.ok(Math.abs(w.state().spent[0].usd - 0.03705) < 1e-9);
  await w.go('make', 'all', '--dry'); assert.equal(w.asked.length, 3);
});
test('it stops before the limit', async (t) => {
  const w = await world(t, { plan: { ...plan, LIMIT_USD: 0.1 } }); await assert.rejects(w.go('make', 'cafe', '--count', '5'), /Stopped/); assert.equal(w.asked.length, 2);
});
test('from choosing to the game: pick, change, copy the style, and put a small file in', async (t) => {
  const w = await world(t); await w.go('make', 'cafe', '--count', '2'); await assert.rejects(w.go('put', 'cafe'), /picked/); await w.go('pick', 'cafe', '2'); await w.go('change', 'cafe', 'a blue roof');
  assert.match(w.asked[2].body.input[0].text, /Change only this: a blue roof/); assert.equal(w.state().made.cafe.length, 3); await w.go('pick', 'cafe', '3');
  await w.go('style', 'cafe'); await w.go('make', 'all', '--count', '1'); assert.equal(w.asked.length, 4, 'only the star is made: the cafe is picked'); assert.equal(w.asked[3].body.input.length, 2); assert.match(w.asked[3].body.input[0].text, /only an example of the art style/);
  await w.go('sheet'); const s = await sharp(path.join(w.dir, 'work/sheet.jpg')).metadata(); assert.equal(s.width, 4 * 340);
  await w.go('put', 'cafe'); const file = path.join(w.tex, 'art/cafe.webp'); const m = await sharp(file).metadata(); assert.deepEqual([m.format, m.width, m.height, m.hasAlpha], ['webp', 440, 440, true]); assert.ok(fs.statSync(file).size <= 40 * 1024); assert.deepEqual(JSON.parse(fs.readFileSync(path.join(w.tex, 'art/list.json'))), ['cafe']);
});
test('a picture with a filled background cannot be picked', async (t) => {
  const w = await world(t, { reply: async (n, req) => req.method === 'POST' && [200, answer(await house(false))] }); await w.go('make', 'cafe', '--count', '1'); assert.match(w.said.join(), /NOT see-through/); await assert.rejects(w.go('pick', 'cafe', '1'), /does not fit/);
});
test('a busy Google is asked again, but no credit, a bad key and a missing plan are not', async (t) => {
  let left = 2; const busy = await world(t, { reply: (n, req) => req.method === 'POST' && left-- > 0 && [503, { error: { message: 'overloaded' } }] }); await busy.go('make', 'cafe', '--count', '1'); assert.equal(busy.asked.length, 3); assert.equal(busy.state().spent.length, 1);
  for (const [status, message, wanted] of [[402, 'Your prepayment credits are depleted', /no credit/], [400, 'API key not valid. Please pass a valid API key.', /does not accept the key/], [429, 'Quota exceeded for free_tier_requests, limit: 0', /no paid plan/], [403, `denied for ${KEY}`, /billing/]]) {
    const w = await world(t, { reply: (n, req) => req.method === 'POST' && [status, { error: { message } }] }); await assert.rejects(w.go('make', 'cafe'), (e) => wanted.test(e.message) && !e.message.includes(KEY)); assert.equal(w.asked.length, 1, message);
  }
});
test('a broken connection is not tried again by itself, and counts as spent', async (t) => {
  const w = await world(t, { reply: (n, req) => req.method === 'POST' && 'drop' }); await assert.rejects(w.go('make', 'cafe'), /may have cost/); assert.equal(w.asked.length, 1); assert.equal(w.state().spent[0].usd, google.GUESS_USD);
});
test('words that Google makes no picture for do not stop the other pictures', async (t) => {
  const w = await world(t, { reply: (n, req) => req.method === 'POST' && n === 1 && [200, { status: 'completed', steps: [] }] }); await w.go('make', 'all', '--count', '1'); assert.equal(w.asked.length, 2); assert.equal(w.state().made.star.length, 1);
});
test('everything in the plan fits together', () => {
  for (const [id, it] of Object.entries(realPlan.ITEMS)) { assert.match(id, /^[a-z0-9-]+$/); assert.ok(realPlan.KINDS[it.kind], id); if (it.like) assert.ok(fs.existsSync(path.join(REPO, 'public_html/play-online/tex/t', `${it.like}.webp`)), it.like); }
});
