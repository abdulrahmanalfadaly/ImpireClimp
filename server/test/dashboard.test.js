// Signing in to the dashboard: passwords, codes, wrong tries, other websites, the reset file, and copies of the city.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url)); const PORT = 8389; const data = fs.mkdtempSync(path.join(os.tmpdir(), 'dash-')); const file = path.join(data, 'dashboard.json'); const env = { ...process.env, PORT, CITY_DATA: data, HOST: '127.0.0.1' };
const start = () => new Promise((ok, bad) => { let out = ''; const p = spawn(process.execPath, [path.join(dir, '../server.js'), '--enter'], { env }); p.stdout.on('data', (d) => { out += d; if (out.includes('press Enter')) ok({ p, out }); }); p.stderr.on('data', (d) => bad(new Error(String(d)))); });
function browser(headers = {}) {
  const b = { cookie: '' }; b.ask = (what, ...a) => b.raw({ do: what, a }).then((r) => r.body);
  b.raw = (body, more = {}, method = 'POST') => new Promise((ok, bad) => { const text = typeof body === 'string' ? body : JSON.stringify(body); const q = http.request({ host: '127.0.0.1', port: PORT, path: '/dashboard/api', method, headers: { 'Content-Type': 'application/json', Host: `localhost:${PORT}`, Origin: `http://localhost:${PORT}`, Cookie: b.cookie, ...headers, ...more } }, (r) => { let t = ''; r.on('data', (d) => { t += d; }); r.on('end', () => { const c = r.headers['set-cookie']?.[0]; if (c) { b.set = c; b.cookie = c.split(';')[0]; } let j = null; try { j = JSON.parse(t); } catch { /* not json */ } ok({ status: r.statusCode, body: j }); }); }); q.on('error', bad); q.end(method === 'POST' ? text : undefined); }); return b;
}
const PASS = 'a long test phrase'; const NEXT = 'another test phrase';

test('the dashboard sign-in', async (t) => {
  let s = await start(); t.after(() => { s.p.kill('SIGKILL'); fs.rmSync(data, { recursive: true, force: true }); });
  assert.equal((s.out.match(/http:/g) || []).length, 2, 'two links: the city and the dashboard'); assert.match(s.out, /\/dashboard\n/); const page = await fetch(`http://127.0.0.1:${PORT}/dashboard`); assert.equal(page.headers.get('x-frame-options'), 'DENY');
  // Only this computer may choose the first password: not somebody behind a proxy, and not a website that pretends to be this address.
  const far = browser({ 'X-Forwarded-For': '192.168.1.9' }); assert.equal((await far.ask('state')).need, 'wait'); assert.ok((await far.ask('setup', 'Eve', PASS)).err); const fake = browser({ Host: 'evil.example', Origin: 'http://evil.example' }); assert.ok((await fake.ask('setup', 'Eve', PASS)).err); assert.ok(!fs.existsSync(file));
  const o = browser(); for (const bad of [{ Origin: 'http://evil.example' }, { Origin: '' }, { 'Content-Type': 'text/plain' }]) assert.equal((await o.raw({ do: 'setup', a: ['Eve', PASS] }, bad)).status, 403); assert.equal((await o.raw('', {}, 'GET')).status, 403); assert.equal((await o.raw('{')).status, 400); assert.equal((await o.raw('x'.repeat(3e5))).status, 413);
  assert.equal((await o.ask('state')).need, 'setup'); assert.ok((await o.ask('setup', 'Sami', 'short')).err); assert.ok((await o.ask('view', 'city')).err); const [x, y] = await Promise.all([o.ask('setup', 'Sami', PASS), browser().ask('setup', 'Eve', NEXT)]); assert.equal([x, y].filter((r) => r.err).length, 1, 'only one first password'); if (x.err) { fs.unlinkSync(file); assert.ok(!(await o.ask('setup', 'Sami', PASS)).err); }
  assert.match(o.set, /HttpOnly; SameSite=Strict; Path=\/dashboard;/); const saved = fs.readFileSync(file, 'utf8'); assert.ok(!saved.includes(PASS)); assert.equal(JSON.parse(saved).owner.hash.length, 64); assert.ok(!fs.readFileSync(path.join(data, 'city.json'), 'utf8').includes('hash":'));
  assert.ok((await o.ask('setup', 'Eve', NEXT)).err); assert.ok((await o.ask('view', 'accounts')).list); const b = browser(); assert.equal((await b.ask('state')).need, 'signin'); for (const [n, p] of [['Sami', 'wrong password'], ['Nobody', PASS], ['', ''], [null, {}]]) assert.ok((await b.ask('signin', n, p)).err); assert.ok(!b.cookie); assert.equal((await b.ask('signin', ' sami ', PASS)).owner, true); await b.ask('signout'); assert.ok((await b.ask('view', 'city')).err);

  // Somebody with a role: a code from the owner, a password of their own, and only the pages their role opens.
  const z = await o.ask('control', 'accountNew', 'Zoe', 'admin'); assert.ok((await o.ask('server', 'dashCode', z.person)).err, 'the role cannot open the dashboard yet'); await o.ask('control', 'roleSet', 'admin', { can: ['events', 'dash'] }); const code = (await o.ask('server', 'dashCode', z.person)).code; assert.ok(!fs.readFileSync(file, 'utf8').includes(code)); const w = browser();
  assert.ok((await w.ask('code', code, 'short')).err); assert.equal((await w.ask('code', code.toLowerCase(), NEXT)).owner, false); assert.ok((await browser().ask('code', code, NEXT)).err, 'only once'); assert.ok(!(await w.ask('view', 'events')).err); for (const p of ['accounts', 'settings', 'money']) assert.ok((await w.ask('view', p)).err, p); assert.ok((await w.ask('server', 'copy')).err); assert.ok((await w.ask('server', 'close')).err); assert.ok((await w.ask('control', 'role', z.person, 'owner')).err);
  const w2 = browser(); assert.equal((await w2.ask('signin', 'Zoe', NEXT)).name, 'Zoe'); await o.ask('control', 'roleSet', 'admin', { can: ['events'] }); assert.ok((await w2.ask('view', 'events')).err, 'a changed role counts at once'); await o.ask('control', 'roleSet', 'admin', { can: ['events', 'dash'] }); assert.ok(!(await w2.ask('view', 'events')).err); await o.ask('server', 'dashOff', z.person); assert.ok((await w2.ask('view', 'events')).err);

  // A new password signs out everybody who used the old one.
  const o2 = browser(); await o2.ask('signin', 'Sami', PASS); assert.ok((await o.ask('password', 'wrong password', NEXT)).err); assert.ok((await o.ask('password', PASS, NEXT)).ok); assert.ok(!(await o.ask('view', 'city')).err); assert.ok((await o2.ask('view', 'city')).err); assert.ok((await o2.ask('signin', 'Sami', PASS)).err);

  // Copies are only made when asked, and going back keeps what was there before.
  assert.deepEqual((await o.ask('view', 'settings')).copies, []); await o.ask('server', 'copy'); await o.ask('control', 'cityName', 'Later Town'); const [c1] = (await o.ask('view', 'settings')).copies; assert.ok((await o.ask('server', 'copyBack', '../city.json')).err); assert.ok((await o.ask('server', 'copyBack', c1.id)).ok); const back = await o.ask('view', 'settings'); assert.equal(back.name, 'Climb City'); assert.equal(back.copies.length, 2); for (const c of back.copies) assert.ok((await o.ask('server', 'copyDrop', c.id)).ok); assert.ok(!fs.readdirSync(path.join(data, 'copies')).length);

  // The reset file works while the city is running, and the old password and open pages stop.
  execFileSync(process.execPath, [path.join(dir, '../reset-password.js')], { env }); assert.ok((await o.ask('view', 'city')).err); assert.equal((await browser().ask('state')).need, 'setup'); assert.equal((await far.ask('state')).need, 'wait'); assert.ok((await browser().ask('signin', 'Sami', NEXT)).err); assert.ok(!(await o.ask('setup', 'Sami', PASS)).err);
  // Guessing: after eight wrong tries even the right password has to wait.
  const g = browser(); const many = await Promise.all(Array.from({ length: 14 }, (_, i) => g.ask('signin', 'Sami', `guess number ${i}`))); assert.ok(many.filter((r) => /Too many/.test(r.err)).length >= 5); assert.match((await g.ask('signin', 'Sami', PASS)).err, /Too many/); assert.ok(!(await o.ask('view', 'city')).err, 'somebody who is signed in can go on');
  await o.ask('server', 'close'); await new Promise((r) => { s.p.on('exit', r); }); s = await start(); assert.equal((await browser().ask('state')).need, 'signin'); assert.doesNotMatch(s.out, /choose your password/);

  // Signing in once is enough: a restart keeps everybody signed in, and only a hash of the token is on the disk.
  const list = path.join(data, 'signed-in.json'); const again = async () => { const e = new Promise((r) => { s.p.on('exit', r); }); s.p.stdin.write('\n'); await e; s = await start(); }; const token = o.cookie.split('=')[1];
  assert.equal((await o.ask('state')).owner, true); assert.match(o.set, /Max-Age=7776000/); assert.ok(token.length === 64 && !fs.readFileSync(list, 'utf8').includes(token));
  // A sign-in that is used stays, one that was not used for too long ends, and signing out or a reset counts after a restart too.
  const o3 = browser(); await o3.ask('signin', 'Sami', PASS); const o4 = browser(); await o4.ask('signin', 'Sami', PASS); await o4.ask('signout'); const old = o4.cookie; const age = (days) => { const l = JSON.parse(fs.readFileSync(list, 'utf8')); for (const x of Object.values(l)) x.until = Date.now() + days * 864e5; return JSON.stringify(l); };
  const nearly = age(1); s.p.kill('SIGKILL'); await new Promise((r) => { s.p.on('exit', r); }); fs.writeFileSync(list, nearly); s = await start(); o.set = ''; assert.equal((await o.ask('state')).owner, true); assert.match(o.set, new RegExp(`=${token};.*Max-Age=7776000`)); assert.ok(Object.values(JSON.parse(fs.readFileSync(list, 'utf8'))).some((x) => x.until > Date.now() + 89 * 864e5)); o4.cookie = old; assert.equal((await o4.ask('state')).need, 'signin');
  const late = age(-1); s.p.kill('SIGKILL'); await new Promise((r) => { s.p.on('exit', r); }); fs.writeFileSync(list, late); s = await start(); assert.equal((await o3.ask('state')).need, 'signin'); await o3.ask('signin', 'Sami', PASS); execFileSync(process.execPath, [path.join(dir, '../reset-password.js')], { env }); await again(); assert.equal((await o3.ask('state')).need, 'setup');
  fs.writeFileSync(list, 'not json'); await again(); assert.equal((await o3.ask('state')).need, 'setup');
});
