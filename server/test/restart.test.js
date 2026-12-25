// Restarting for an update: the countdown, calling it off, getting the newest version, and going back when a new version is broken.
// It uses its own small GitHub: a second folder on this computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'); const PORT = 8393; const at = `http://127.0.0.1:${PORT}`; const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'again-')); const hub = path.join(tmp, 'hub'); const mine = path.join(tmp, 'mine'); const data = path.join(tmp, 'data');
const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd, stdio: 'pipe' });
const publish = (file, text) => { fs.writeFileSync(path.join(hub, file), text); git(hub, 'add', '-A'); git(hub, 'commit', '-qm', 'update'); };
const until = async (what, fn) => { for (let i = 0; i < 100; i++) { const v = await fn(); if (v) return v; await wait(150); } throw new Error(`Waited too long for ${what}`); };
function player(hello) { const ws = new WebSocket(`ws://127.0.0.1:${PORT}/city`); const c = { ws, got: [] }; c.last = (t) => c.got.filter((m) => m.t === t).at(-1); return new Promise((r) => { ws.onopen = () => ws.send(JSON.stringify({ t: 'join', ...hello })); ws.onmessage = (e) => { const m = JSON.parse(e.data); c.got.push(m); if (m.t === 'welcome' || m.t === 'nope') { c.hello = m; r(c); } }; ws.onclose = (e) => { c.closed = e.reason; r(c); }; }); }

test('restarting for an update', async (t) => {
  for (const d of ['server', 'public_html/play-online']) fs.cpSync(path.join(root, d), path.join(hub, d), { recursive: true, filter: (f) => ![path.join(root, 'server', 'data'), path.join(root, 'server', 'test')].includes(f) && !/\.(jpg|png|webp)$/.test(f) });
  git(hub, 'init', '-q'); git(hub, 'add', '-A'); git(hub, 'commit', '-qm', 'first'); git(tmp, '-c', 'protocol.file.allow=always', 'clone', '-q', hub, mine);
  let out = ''; const p = spawn(process.execPath, [path.join(mine, 'server/start.js'), '--enter', '--calm'], { env: { ...process.env, PORT, CITY_DATA: data, HOST: '127.0.0.1' } }); const ended = new Promise((r) => { p.on('exit', r); }); p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  t.after(async () => { if (p.exitCode === null) { p.stdin.write('\n'); await Promise.race([ended, wait(3000)]); } fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 }); });
  const run = () => fetch(`${at}/here`).then((r) => r.json()).then((m) => m.run, () => null); let first = await until('the city', run); const code = /city=(\w+)/.exec(out)[1]; let cookie = '';
  const dash = async (what, ...a) => { const r = await fetch(`${at}/dashboard/api`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: at, cookie }, body: JSON.stringify({ do: what, a }) }); cookie = r.headers.get('set-cookie')?.split(';')[0] ?? cookie; return r.json(); };
  const next = async () => { const old = first; first = await until('the city to come back', async () => { const n = await run(); return n !== old && n; }); await dash('signin', 'Sami', 'a long test phrase'); return (await dash('view', 'settings')).restart; };
  await dash('setup', 'Sami', 'a long test phrase'); assert.ok((await dash('view', 'settings')).restart.can);

  // Everybody sees the countdown, also somebody who comes in later, and it can be called off.
  const a = await player({ code, name: 'Omar' }); assert.equal(a.hello.restart, null); for (const bad of [[-1], ['x'], [9999], 'x', null]) assert.ok((await dash('server', 'restart', bad)).err, String(bad)); assert.ok((await dash('server', 'restartStop')).err);
  assert.ok((await dash('server', 'restart', [300, '<b>Boats</b>'])).ok); await wait(50); const m = a.last('restart').plan; assert.ok(m.in > 298000 && m.in <= 300000); const b = await player({ code, name: 'Zaid' }); assert.equal(b.hello.restart.words, m.words); assert.ok((await dash('view', 'settings')).restart.plan.in > 0);
  assert.ok((await dash('server', 'restartStop')).ok); await wait(50); assert.equal(a.last('restart').plan, null); assert.equal(a.closed, undefined);

  // The restart gets the new version, and nothing anybody owns is lost.
  publish('public_html/play-online/new.txt', 'new'); assert.equal((await fetch(`${at}/new.txt`)).status, 404); assert.ok((await dash('server', 'restart', [1, ''])).ok); let r = await next(); assert.equal(r.how, 'new'); assert.equal(r.plan, null); assert.equal(a.closed, 'update'); assert.equal((await fetch(`${at}/new.txt`)).status, 200);
  const a2 = await player({ key: a.hello.key }); assert.equal(a2.hello.id, a.hello.id); assert.notEqual(a2.hello.run, a.hello.run); a2.ws.close(); await wait(100);
  // Nothing newer, and nobody playing: it restarts right away.
  assert.ok((await dash('server', 'restart', [300, ''])).now); r = await next(); assert.equal(r.how, 'same');
  // The same from this computer, without the dashboard: the countdown and the words, calling it off, and the newest version.
  const ask = (...args) => new Promise((ok) => { let said = ''; const q = spawn(process.execPath, [path.join(mine, 'server/restart.js'), ...args], { env: { ...process.env, PORT } }); q.stdout.on('data', (x) => { said += x; }); q.on('exit', (exit) => ok({ exit, said })); });
  assert.equal((await ask('soon')).exit, 1); const e = await player({ key: a.hello.key }); fs.writeFileSync(path.join(mine, `server/.restart-${PORT}`), JSON.stringify({ secs: 200, words: 'Boats', at: Date.now() })); const told = (await until('the countdown', () => e.last('restart'))).plan; assert.equal(told.words, 'Boats'); assert.ok(told.in > 190000);
  assert.equal((await ask('off')).exit, 0); assert.equal(e.last('restart').plan, null); fs.writeFileSync(path.join(mine, `server/.restart-${PORT}`), JSON.stringify({ secs: 0, at: Date.now() - 9e5 })); await wait(1500); assert.equal(e.closed, undefined); assert.equal(await run(), first);
  publish('public_html/play-online/newer.txt', 'newer'); const q = await ask('1', 'Boats'); assert.equal(q.exit, 0, q.said); assert.match(q.said, /newest version/); assert.equal(e.closed, 'update'); assert.equal((await fetch(`${at}/newer.txt`)).status, 200); assert.equal(git(mine, 'status', '--porcelain').toString(), ''); r = await next();
  // A version that cannot start is taken back out.
  const good = fs.readFileSync(path.join(hub, 'server/city.js'), 'utf8'); publish('server/city.js', 'this is not a city'); assert.ok((await dash('server', 'restart', [0, ''])).ok); r = await next(); assert.equal(r.how, 'back'); assert.equal((await player({ key: a.hello.key })).hello.id, a.hello.id);
  // Changes in this folder that do not fit with the new version are never lost.
  publish('server/city.js', `${good}\n// theirs\n`); fs.appendFileSync(path.join(mine, 'server/city.js'), '\n// mine\n'); await dash('server', 'restart', [0, '']); r = await next(); assert.equal(r.how, 'failed'); assert.match(fs.readFileSync(path.join(mine, 'server/city.js'), 'utf8'), /\/\/ mine/);

  // Enter closes it for real, and players hear that it is closed.
  const c = await player({ key: a.hello.key }); p.stdin.write('\n'); assert.equal(await ended, 0); await wait(50); assert.equal(c.closed, 'closed'); assert.equal(await run(), null); assert.equal((await ask('0')).exit, 1);
});
