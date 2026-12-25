// The real server with real connections: joining, moving, limits, bad input, and restarting without losing anything.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url)); const PORT = 8391; const data = fs.mkdtempSync(path.join(os.tmpdir(), 'city-')); const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const start = () => new Promise((ok, bad) => { const p = spawn(process.execPath, [path.join(dir, '../server.js'), '--enter'], { env: { ...process.env, PORT, CITY_DATA: data, HOST: '127.0.0.1' } }); p.stdout.on('data', (d) => { const m = /city=(\w+)/.exec(d); if (m) ok({ p, code: m[1] }); }); p.stderr.on('data', (d) => bad(new Error(String(d)))); });
function player(hello) {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/city`); const c = { ws, got: [], n: 0, waits: {} }; c.act = (name, ...a) => new Promise((r) => { c.waits[++c.n] = r; ws.send(JSON.stringify({ t: 'act', n: c.n, do: name, a })); }); c.last = (t) => c.got.filter((m) => m.t === t).at(-1);
  return new Promise((r) => { ws.onopen = () => ws.send(JSON.stringify({ t: 'join', ...hello })); ws.onmessage = (e) => { const m = JSON.parse(e.data); c.got.push(m); if (m.t === 'done') c.waits[m.n]?.(m.r); if (m.t === 'welcome' || m.t === 'nope') { c.hello = m; r(c); } }; ws.onclose = (e) => { c.closed = e.code; r(c); }; });
}

test('the whole server', async (t) => {
  let s = await start(); t.after(() => { s.p.kill('SIGKILL'); fs.rmSync(data, { recursive: true, force: true }); });
  const a = await player({ code: s.code, name: 'Omar', look: { skin: 2 } }); const b = await player({ code: s.code.toLowerCase(), name: 'Zaid' }); assert.equal(a.hello.t, 'welcome'); assert.equal((await player({ code: 'WRONG2', name: 'Eve' })).hello.need, 'code');
  b.ws.send(JSON.stringify({ t: 'at', p: [5, 7, 1, 3, 0] })); await wait(250); assert.deepEqual(a.last('at').p[0], [b.hello.id, 5, 7, 1, 3, 0]); await a.act('say', '<b>hi</b>\u202e there'); await wait(30); assert.equal(b.last('say').text, '<b>hi</b> there');
  for (const junk of ['', '{', 'null', '[]', '{"t":"act"}', '{"t":"act","do":"__proto__","a":{}}', '{"t":"at","p":["x"]}', '{"t":"join"}']) a.ws.send(junk); assert.ok((await a.act('scrap')) && a.ws.readyState === 1);
  assert.equal(a.hello.role, null, 'nobody has a role by themselves'); for (const [what, ...args] of [['values', { items: { boombox: 999 } }], ['remove', b.hello.id], ['give', a.hello.id, 'cash', [50]], ['role', a.hello.id, 'owner']]) assert.equal((await a.act('control', what, ...args)).err, 'Your role does not allow that.', what); assert.ok((await a.act('panel', 'players')).err);
  // The owner chooses a password and gives somebody a role, and the Admin button appears.
  let cookie = ''; const dash = async (what, ...x) => { const r = await fetch(`http://127.0.0.1:${PORT}/dashboard/api`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: `http://127.0.0.1:${PORT}`, cookie }, body: JSON.stringify({ do: what, a: x }) }); cookie = r.headers.get('set-cookie')?.split(';')[0] ?? cookie; return r.json(); }; assert.equal((await dash('state')).need, 'setup'); assert.equal((await dash('setup', 'Omar', 'a long test phrase')).need, null); assert.ok((await dash('control', 'role', a.hello.id, 'admin')).ok); await wait(30); assert.ok(a.last('role').role.can.includes('remove'));
  const c = await player({ code: s.code, name: 'Cara' }); await wait(30); assert.ok((await a.act('control', 'remove', c.hello.id)).ok); await wait(100); assert.equal(c.last('removed').t, 'removed'); assert.equal(c.closed, 4003); assert.notEqual(b.last('invite').code, s.code);
  const key = await player({ key: c.hello.key }); assert.equal(key.hello.need, 'out'); const other = await player({ code: s.code, name: 'Cara two' }); assert.equal(other.hello.need, 'code', 'the old invite no longer works'); s.code = b.last('invite').code; await a.act('control', 'letBack', c.hello.id); assert.equal((await player({ key: c.hello.key })).hello.id, c.hello.id);
  const page = await fetch(`http://127.0.0.1:${PORT}/`); assert.equal(page.status, 200); for (const bad of ['/..%2f..%2fserver/data/city.json', '/%2e%2e/%2e%2e/server/city.js', '/.htaccess', '/js/', '/js/net/%00.js']) assert.notEqual((await fetch(`http://127.0.0.1:${PORT}${bad}`)).status, 200, bad);
  const raw = (head) => new Promise((r) => { const q = net.connect(PORT, '127.0.0.1', () => q.write(`GET /city HTTP/1.1\r\nHost: 127.0.0.1:${PORT}\r\n${head}\r\n\r\n`)); q.once('data', (d) => { r(String(d).split('\r\n')[0]); q.destroy(); }); }); const up = 'Connection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ=='; assert.match(await raw(up), /101/); assert.match(await raw(`${up}\r\nOrigin: http://evil.example`), /400/, 'other websites cannot connect');
  const big = await player({ code: s.code, name: 'Big' }); big.ws.send('x'.repeat(70000)); await wait(150); assert.equal(big.closed, 1009); const fast = await player({ code: s.code, name: 'Fast' }); for (let i = 0; i < 400; i++) fast.ws.send('{"t":"at","p":[1,1,1,1,0]}'); await wait(200); assert.equal(fast.closed, 1008);
  const uid = a.last('me').s.offers[0].uid; assert.ok((await a.act('buyOffer', uid)).it); const { cash } = a.last('me').s; const again = await player({ key: a.hello.key }); await wait(50); assert.equal(a.last('moved')?.t, 'moved'); assert.equal(again.hello.id, a.hello.id);
  // Pressing Enter closes the city and saves it first.
  const quick = await player({ code: s.code, name: 'Late' }); assert.equal(quick.hello.t, 'welcome'); const ended = new Promise((r) => { s.p.once('exit', r); }); s.p.stdin.write('\n'); assert.equal(await ended, 0); assert.ok(fs.readFileSync(path.join(data, 'city.json'), 'utf8').includes('"Late"')); s = await start(); const back0 = await player({ key: a.hello.key }); assert.equal(back0.hello.id, a.hello.id);
  // Pull the plug without any warning after the regular save, then start again.
  await wait(10500); s.p.kill('SIGKILL'); await wait(200); s = await start(); const back = await player({ key: a.hello.key }); await wait(60); assert.equal(back.last('me').s.cash, cash); assert.equal(back.last('me').s.shelf.length, 1);
});
