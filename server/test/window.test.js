// The server window: its buttons, who may press them, and that the city stays open unless somebody really closes it.
// Like the restart test, it uses its own small GitHub in a second folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { qr } from '../window/qr.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); const PORT = 8396; const WINDOW_PORT = 8397; const at = `http://127.0.0.1:${WINDOW_PORT}`; const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'window-')); const hub = path.join(tmp, 'hub'); const mine = path.join(tmp, 'mine'); const data = path.join(tmp, 'data'); const env = { ...process.env, PORT, WINDOW_PORT, CITY_DATA: data, HOST: '127.0.0.1', WINDOW_QUIET: '1' }; // HOST: the test city is only for this computer
const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd, stdio: 'pipe' });
const publish = (file, text, what) => { fs.writeFileSync(path.join(hub, file), text); git(hub, 'add', '-A'); git(hub, 'commit', '-qm', what); };
const until = async (what, fn) => { for (let i = 0; i < 130; i++) { const v = await fn(); if (v) return v; await wait(150); } throw new Error(`Waited too long for ${what}`); };
const run = (file, ...args) => new Promise((ok) => { let said = ''; const p = spawn(process.execPath, [path.join(mine, 'server', file), ...args], { env, cwd: tmp }); p.stdout.on('data', (x) => { said += x; }); p.stderr.on('data', (x) => { said += x; }); p.on('exit', (code) => ok({ code, said })); });
const player = (hello) => new Promise((r) => { const ws = new WebSocket(`ws://127.0.0.1:${PORT}/city`); const c = { ws }; ws.onopen = () => ws.send(JSON.stringify({ t: 'join', ...hello })); ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'restart') c.plan = m.plan; if (m.t === 'welcome' || m.t === 'nope') { c.hello = m; r(c); } }; ws.onclose = (e) => { c.closed = e.reason; r(c); }; });
const raw = (method, where, headers, body) => new Promise((ok, bad) => { const q = http.request({ host: '127.0.0.1', port: WINDOW_PORT, method, path: where, headers }, (r) => { r.resume(); ok(r.statusCode); }); q.on('error', bad); q.end(body); });

test('the code for phones has the right shape', () => {
  const m = qr('http://192.168.1.20:8090/?city=ABC234'); assert.equal(m.length, 33); assert.ok(m.every((r) => r.length === 33 && r.every((x) => typeof x === 'boolean'))); assert.equal(qr('x'.repeat(79)), null);
});

test('the server window', async (t) => {
  for (const d of ['server', 'public_html/play-online']) fs.cpSync(path.join(root, d), path.join(hub, d), { recursive: true, filter: (f) => ![path.join(root, 'server', 'data'), path.join(root, 'server', 'test')].includes(f) && !/\.(jpg|png|webp)$/.test(f) });
  git(hub, 'init', '-q'); git(hub, 'add', '-A'); git(hub, 'commit', '-qm', 'first'); git(tmp, 'clone', '-q', hub, mine);
  let key; let pid; const load = async () => { key = /name="key" content="(\w+)"/.exec(await (await fetch(at)).text())[1]; };
  const press = async (what, ...a) => { const r = await fetch(`${at}/do`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Key': key }, body: JSON.stringify({ do: what, a, id: 'test', hi: true, from: 0 }) }); const v = await r.json(); pid = v.pid || pid; return v; };
  const phase = (p) => until(`the city to be ${p}`, async () => { const v = await press().catch(() => null); return v?.phase === p && v; }); const lives = () => fetch(`http://127.0.0.1:${PORT}/here`).then((r) => r.json()).then((m) => m.run, () => null);
  t.after(async () => { if (key) { await press('close').catch(() => {}); await until('the end', async () => !await lives()).catch(() => {}); try { process.kill(pid); } catch { /* already gone */ } } await wait(300); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 }); });

  // Starting it comes back right away, and the city opens in the background. A second start finds the first one.
  let r = await run('window.js'); assert.equal(r.code, 0, r.said); await load(); let v = await phase('open'); const first = pid; assert.match(v.city.link, /\?city=\w+$/); const code = v.city.link.split('=')[1]; const id = v.city.run;
  r = await run('window.js'); assert.equal(r.code, 0, r.said); assert.equal((await press()).pid, first); assert.equal(await lives(), id);

  // Only the page itself can press a button, and only this computer's own address works.
  const host = `127.0.0.1:${WINDOW_PORT}`; const good = { Host: host, 'X-Key': key }; const body = '{"do":"close"}'; for (const [h, m = 'POST', w = '/do'] of [[{ Host: host }], [{ Host: host, 'X-Key': 'x'.repeat(48) }], [{ ...good, Origin: 'http://example.com' }], [{ ...good, Host: `example.com:${WINDOW_PORT}` }], [{ Host: `example.com:${WINDOW_PORT}` }, 'GET', '/']]) assert.equal(await raw(m, w, h, m === 'POST' ? body : undefined), 403);
  assert.equal(await raw('GET', '/../server.js', { Host: host }), 404); assert.ok((await press('nothing')).err); assert.ok((await press('constructor')).err); assert.ok((await press('open')).err); assert.ok((await press('restart', -1)).err); assert.ok((await press('restartOff')).err); assert.equal(await lives(), id);

  // Who is playing, the countdown, and calling it off.
  const a = await player({ code, name: 'Omar' }); await until('Omar', async () => (await press()).city.people.includes('Omar')); await press('restart', 200, 'Boats'); await until('the countdown', () => a.plan); assert.equal(a.plan.words, 'Boats'); assert.ok((await press()).city.plan.in > 150000); await press('restartOff'); await until('calling it off', () => a.plan === null); assert.equal(await lives(), id);
  // What is new on GitHub shows, and a restart brings it in. Omar's things are still there.
  publish('public_html/play-online/new.txt', 'new', 'Bigger boats'); v = await press('look'); assert.deepEqual(v.news.list, ['Bigger boats']); await press('restart', 0, ''); await until('the new version', async () => { const x = await press(); return x.phase === 'open' && x.city.run !== id; }); assert.equal(a.closed, 'update'); assert.equal((await fetch(`http://127.0.0.1:${PORT}/new.txt`)).status, 200); await until('the list to be empty', async () => !(await press()).news.list.length); assert.equal((await press()).city.how, 'new'); assert.equal((await player({ key: a.hello.key })).hello.id, a.hello.id);
  // restart.js keeps working next to the window.
  r = await run('restart.js', '0'); assert.equal(r.code, 0, r.said); await phase('open');

  // Settings are remembered. Closing saves, tells the players, and stays closed.
  assert.ok((await press('set', 'nothing', true)).err); assert.ok((await press('set', 'auto', 'yes')).err); await press('set', 'auto', false); assert.equal(JSON.parse(fs.readFileSync(path.join(data, 'window.json'), 'utf8')).auto, false);
  const b = await player({ key: a.hello.key }); await press('close'); await phase('closed'); assert.equal(b.closed, 'closed'); assert.equal(await lives(), null); assert.equal((await press()).problem, null);

  // The look is remembered too, and the page opens with it.
  assert.match(await (await fetch(at)).text(), /<body class="term">/); await press('set', 'terminal', false); assert.match(await (await fetch(at)).text(), /<body class="">/);

  // An update can come in before opening. When it changes the window itself, a new one takes over and opens the city again, and players only wait.
  const other = (old, p) => until('the new window', async () => { await load().catch(() => {}); const x = await press().catch(() => null); return x && x.pid !== old && x.phase === p && x; }); let was = pid; publish('server/window/look.css', '/* new look */', 'A new look'); await press('update'); await other(was, 'open'); assert.match(await (await fetch(`${at}/look.css`)).text(), /new look/);
  was = pid; const d = await player({ key: a.hello.key }); publish('server/window/look.css', '/* newer look */', 'A newer look'); r = await run('restart.js', '0'); assert.equal(r.code, 0, r.said); await other(was, 'open'); assert.equal(d.closed, 'update'); assert.match(await (await fetch(`${at}/look.css`)).text(), /newer look/);
  was = pid; publish('public_html/play-online/newest.txt', 'newest', 'Not about the window'); await press('restart', 0, ''); await until('the restart', async () => (await fetch(`http://127.0.0.1:${PORT}/newest.txt`).catch(() => null))?.status === 200); await wait(1500); assert.equal((await press()).pid, was); await press('close'); await phase('closed');

  // A city that cannot start says why and does not try over and over.
  const ok = fs.readFileSync(path.join(mine, 'server/city.js')); fs.writeFileSync(path.join(mine, 'server/city.js'), 'this is not a city'); await press('open'); v = await until('the problem', async () => { const x = await press(); return x.problem && x; }); assert.match(v.problem, /SyntaxError/); await wait(2000); assert.equal((await press()).phase, 'closed'); fs.writeFileSync(path.join(mine, 'server/city.js'), ok);

  // A city in the old black window is found, and moves over without anybody being sent away for good.
  const p = spawn(process.execPath, [path.join(mine, 'server/start.js'), '--lan', '--enter'], { env, stdio: ['pipe', 'ignore', 'ignore'] }); const ended = new Promise((q) => { p.on('exit', q); }); await phase('elsewhere'); assert.ok((await press('open')).err); const c = await player({ key: a.hello.key }); await press('move'); assert.equal(await ended, 0); await phase('open'); assert.equal(c.closed, 'update'); assert.equal((await player({ key: a.hello.key })).hello.id, a.hello.id);

  // Without its window the city stays open. A new window finds it.
  process.kill(pid, 'SIGKILL'); await wait(500); assert.ok(await lives()); r = await run('window.js'); assert.equal(r.code, 0, r.said); await load(); await phase('elsewhere'); await press('move'); await phase('open');
  assert.equal(git(mine, 'status', '--porcelain').toString(), '');
});
