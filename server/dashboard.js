// Signing in to the dashboard, and the few things there that are about files on this computer.
// Passwords are never kept. Only a salted scrypt hash is, in dashboard.json next to the city, and Git ignores that folder.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { has, no, code, hash, tidyCode } from './tools.js';
import { roleOf, control, view } from './control.js';
import { PERMS } from '../public_html/play-online/js/net/control-rules.js';

const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }; const derive = promisify(scrypt);
const DAY = 864e5; const STAY = DAY * 90; // signed in until 90 days without opening the dashboard
const SHORT = 8;
async function lock(password) { const salt = randomBytes(16).toString('hex'); return { salt, hash: (await derive(password.normalize('NFKC'), salt, 32, COST)).toString('hex'), v: randomBytes(6).toString('hex') }; }
async function fits(password, login) { const a = await derive(password.normalize('NFKC'), login?.salt || 'nobody', 32, COST); return !!login?.hash && timingSafeEqual(a, Buffer.from(login.hash, 'hex')); }
const goodPassword = (p) => typeof p === 'string' && p.length >= SHORT && p.length <= 200;
const weak = no(`Choose a password with at least ${SHORT} letters or numbers.`);
const hostOf = (req) => { try { return new URL(`http://${req.headers.host}`).hostname; } catch { return ''; } };
const plain = (ip) => String(ip || '').replace(/^::ffff:/, '');
// True when the browser runs on the same computer as the city. A page that only pretends to be this address does not count.
export function atHome(req) {
  if (req.headers['x-forwarded-for'] || req.headers.forwarded) return false; const from = plain(req.socket.remoteAddress); const to = plain(req.socket.localAddress); const loop = /^(127\.|::1$)/.test(from); if (!loop && from !== to) return false;
  return ['localhost', '127.0.0.1', '[::1]', to].includes(hostOf(req)) || hostOf(req).endsWith('.localhost');
}

// A request that is too big is read to its end without keeping it, so the answer still gets through. One that never stops is cut off.
const BODY_MAX = 200000;
export class Dashboard {
  // city() gives the city that is running. The other functions save it, swap it for a copy, restart it and close it.
  constructor({ dir, port, build = () => null, city, save, swap, restart, close, link, now = Date.now }) { Object.assign(this, { file: path.join(dir, 'dashboard.json'), copies: path.join(dir, 'copies'), cookie: `dash${port}`, build, city, save, swap, restart, close, link, now, signed: path.join(dir, 'signed-in.json'), sessions: new Map(), wrong: new Map() });
    try { for (const [k, x] of Object.entries(JSON.parse(fs.readFileSync(this.signed, 'utf8')))) if (x.until > now()) this.sessions.set(k, x); } catch { /* nobody is signed in yet */ }
  }
  // Read every time, so a reset works while the city is running.
  read() { try { const d = JSON.parse(fs.readFileSync(this.file, 'utf8')); return { owner: d.owner || null, logins: d.logins || {}, codes: d.codes || [] }; } catch (e) { if (e.code === 'ENOENT') return { owner: null, logins: {}, codes: [] }; throw e; } }
  write(d) { const tmp = `${this.file}.new`; fs.writeFileSync(tmp, JSON.stringify(d), { mode: 0o600 }); fs.renameSync(tmp, this.file); }
  // Who is signed in, so a restart does not sign anybody out. The browser has the token, and here is only a hash of it.
  keep() { for (const [k, s] of this.sessions) if (s.until < this.now()) this.sessions.delete(k); try { const tmp = `${this.signed}.new`; fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(this.sessions)), { mode: 0o600 }); fs.renameSync(tmp, this.signed); } catch (e) { console.error('Could not remember who is signed in', e); } }
  give(res, key) { res.setHeader('Set-Cookie', `${this.cookie}=${key}; HttpOnly; SameSite=Strict; Path=/dashboard; Max-Age=${key ? STAY / 1000 : 0}`); }
  tries(ip) { const t = this.now(); const l = (this.wrong.get(ip) || []).filter((x) => t - x < 3e5); this.wrong.set(ip, l); return l; }

  // Who is behind this request, with what they may do right now. A changed role or password counts at once.
  who(req, res, d) {
    const raw = (req.headers.cookie || '').split(/;\s*/).find((x) => x.startsWith(`${this.cookie}=`))?.slice(this.cookie.length + 1); const key = raw && hash(raw); const s = key && this.sessions.get(key); if (!s) return null;
    const login = s.id === 'owner' ? d.owner : has(d.logins, s.id) && d.logins[s.id]; if (s.until < this.now() || login?.v !== s.v) { this.sessions.delete(key); this.keep(); return null; } if (s.until < this.now() + STAY - DAY) { s.until = this.now() + STAY; this.keep(); this.give(res, raw); } const by = this.person(s.id, d); return by && { ...by, key };
  }
  person(id, d) { const c = this.city(); if (id === 'owner') return { id, name: d.owner.name, owner: true, dash: true, can: Object.keys(PERMS) }; const r = has(c.people, id) && c.people[id]; const by = r && !r.out && roleOf(c, r); return by && !by.owner && by.can.includes('dash') ? { ...by, dash: true } : null; }
  open(res, id, v) { const key = randomBytes(32).toString('hex'); this.sessions.set(hash(key), { id, v, until: this.now() + STAY }); this.keep(); this.give(res, key); }

  async handle(req, res) {
    const say = (r, status = 200) => { const t = JSON.stringify(r); res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Length': Buffer.byteLength(t) }); res.end(t); };
    // Only the dashboard's own page may ask. Other websites cannot use somebody's sign-in.
    let from; try { from = new URL(req.headers.origin).host; } catch { /* no origin */ } if (req.method !== 'POST' || from !== req.headers.host || !/^application\/json/.test(req.headers['content-type'] || '')) return say(no('Not allowed.'), 403);
    let m; try { let size = 0; const parts = []; for await (const p of req) { size += p.length; if (size <= BODY_MAX) parts.push(p); else if (size > BODY_MAX * 25) break; } if (size > BODY_MAX) return say(no('Too much.'), 413); m = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { return say(no('Bad request.'), 400); }
    const a = Array.isArray(m?.a) ? m.a : []; const what = String(m?.do);
    try { return say(await this.answer(req, res, what, a)); } catch (e) { console.error(`Dashboard: ${what.slice(0, 30)} failed`, e); return say(no('Something went wrong. Please try again.'), 500); }
  }
  async answer(req, res, what, a) {
    const d = this.read(); const home = atHome(req); const ip = plain(req.socket.remoteAddress); const by = this.who(req, res, d); const tries = this.tries(ip);
    const me = (b) => ({ need: null, name: b.name, owner: b.owner, can: b.can }); const slow = no('Too many wrong tries. Wait five minutes and try again.');
    if (what === 'state') return by ? me(by) : d.owner?.hash ? { need: 'signin' } : { need: home ? 'setup' : 'wait', name: d.owner?.name || '' };
    if (what === 'setup') {
      if (d.owner?.hash) return no('There is already a password. Sign in with it.'); if (!home) return no('Choose the first password on the computer that runs the city.'); const name = String(a[0] ?? '').trim().slice(0, 24); if (name.length < 2) return no('Type your name.'); if (!goodPassword(a[1])) return weak;
      const made = await lock(a[1]); const now = this.read(); if (now.owner?.hash) return no('There is already a password. Sign in with it.'); now.owner = { name, ...made }; this.write(now); this.open(res, 'owner', made.v); return me(this.person('owner', now));
    }
    if (what === 'signin') {
      if (tries.length >= 8) return slow; const name = String(a[0] ?? '').trim().toLowerCase(); const pass = String(a[1] ?? '').slice(0, 200); tries.push(this.now()); // counted first, so many tries at the same moment do not slip through
      const c = this.city(); const id = d.owner?.hash && d.owner.name.toLowerCase() === name ? 'owner' : Object.keys(d.logins).find((k) => c.people[k]?.s.player.name.toLowerCase() === name); const login = id === 'owner' ? d.owner : d.logins[id]; let ok = await fits(pass, login); let as = id;
      // Somebody in the game may have the same name as the owner.
      if (!ok && id === 'owner') { const k = Object.keys(d.logins).find((q) => c.people[q]?.s.player.name.toLowerCase() === name); if (k) { ok = await fits(pass, d.logins[k]); as = k; } }
      if (!ok) return no('That name and password do not fit together.'); this.wrong.delete(ip); const b = this.person(as, d); if (!b) return no('Your role does not open the dashboard any more.'); this.open(res, as, (as === 'owner' ? d.owner : d.logins[as]).v); return me(b);
    }
    // Somebody with a role types the code they got from the owner and chooses their own password.
    if (what === 'code') {
      if (tries.length >= 8) return slow; const h = hash(tidyCode(a[0])); const x = d.codes.find((q) => q.h === h && q.until > this.now()); const b = x && this.person(x.id, d); if (!b) { tries.push(this.now()); return no('That code does not work. Ask for a new one.'); } if (!goodPassword(a[1])) return weak;
      const made = await lock(a[1]); const now = this.read(); if (!now.codes.some((q) => q.h === h)) return no('That code does not work. Ask for a new one.'); now.codes = now.codes.filter((q) => q.h !== h); now.logins[x.id] = made; this.write(now); this.open(res, x.id, made.v); return me(b);
    }
    if (!by) return { ...no('Please sign in again.'), need: 'signin' };
    if (what === 'signout') { this.sessions.delete(by.key); this.keep(); this.give(res, ''); return { ok: true }; }
    if (what === 'password') {
      if (tries.length >= 8) return slow; const login = by.id === 'owner' ? d.owner : d.logins[by.id]; if (!await fits(String(a[0] ?? '').slice(0, 200), login)) { tries.push(this.now()); return no('Your old password is not right.'); } if (!goodPassword(a[1])) return weak;
      const made = await lock(a[1]); const now = this.read(); if (by.id === 'owner') now.owner = { ...now.owner, ...made }; else now.logins[by.id] = made; this.write(now); this.open(res, by.id, made.v); this.note(by, 'changed their dashboard password'); return { ok: true, did: 'changed your password. Other devices have to sign in again' };
    }
    if (what === 'view') return this.more(view(this.city(), by, a[0], a[1]), by, d);
    if (what === 'control') { const r = control(this.city(), by, a[0], a.slice(1)); if (r.ok && a[0] === 'accountDrop' && has(d.logins, a[1])) { delete d.logins[a[1]]; this.write(d); } return r; }
    if (what === 'server') return by.owner ? this.files(by, String(a[0]), a[1], d) : no('Only the owner can do that.');
    return no('Unknown request.');
  }
  note(by, text) { const c = this.city(); c.note({ kind: 'control', by: by.id, who: by.name, text }); c.dirty = true; }
  // The accounts page also shows who has a dashboard password, and the settings page shows the copies.
  more(r, by, d) { r.build = this.build(); if (r.page === 'accounts') for (const p of r.list) p.dash = has(d.logins, p.id) ? 'yes' : d.codes.some((q) => q.id === p.id && q.until > this.now()) ? 'code' : null; if (r.page === 'city') r.link = this.link(); if (r.page === 'settings') { r.copies = this.list(); r.owner = d.owner.name; r.restart = this.restart.view(); } return r; }

  // ---- copies of the city, made only when the owner asks ----
  list() { try { return fs.readdirSync(this.copies).filter((f) => /^city [\w .-]+\.json$/.test(f)).sort().reverse().map((f) => ({ id: f, at: fs.statSync(path.join(this.copies, f)).mtimeMs })); } catch { return []; } }
  copy(why = '') { this.save(); fs.mkdirSync(this.copies, { recursive: true }); const f = `city ${new Date(this.now()).toISOString().slice(0, 19).replace('T', ' ').replaceAll(':', '-')}${why}.json`; fs.writeFileSync(path.join(this.copies, f), JSON.stringify(this.city().pack())); return f; }
  files(by, what, arg, d) {
    const c = this.city(); const done = (text, rest) => { this.note(by, text); return { ok: true, did: text, ...rest }; };
    if (what === 'save') { this.save(); return { ok: true, did: 'saved the city' }; }
    if (what === 'copy') { if (this.list().length >= 20) return no('You have 20 copies. Delete an old one first.'); this.copy(); return done('made a copy of the city'); }
    if (what === 'copyBack' || what === 'copyDrop') {
      const f = this.list().find((x) => x.id === arg); if (!f) return no('That copy is gone.'); const file = path.join(this.copies, f.id); if (what === 'copyDrop') { fs.unlinkSync(file); return done('deleted a copy of the city'); }
      let old; try { old = JSON.parse(fs.readFileSync(file, 'utf8')); if (!old?.city || !old.people) throw new Error('not a city'); } catch { return no('That copy is damaged, so nothing was changed.'); } this.copy(' before going back'); this.swap(old); return done('went back to an older copy of the city');
    }
    if (what === 'dashCode') { const r = has(c.people, arg) && c.people[arg]; const role = r && roleOf(c, r); if (!r || role?.owner || !role?.can.includes('dash')) return no('First give them a role that can open the dashboard.'); const k = code(8); d.codes = [...d.codes.filter((q) => q.id !== arg && q.until > this.now()), { h: hash(k), id: arg, until: this.now() + 7 * DAY }]; delete d.logins[arg]; this.write(d); return done(`made a dashboard code for ${role.name}`, { code: k, dash: true, person: arg }); }
    if (what === 'dashOff') { if (!has(d.logins, arg) && !d.codes.some((q) => q.id === arg)) return no('They have no dashboard password.'); delete d.logins[arg]; d.codes = d.codes.filter((q) => q.id !== arg); this.write(d); return done(`took the dashboard password of ${c.people[arg]?.s.player.name || 'somebody'} away`); }
    if (what === 'restart') {
      if (!this.restart.view().can) return no('The city was not opened with the start file, so it cannot open itself again. Close it and double-click the start file.'); const [s, words] = Array.isArray(arg) ? arg : []; const secs = Math.round(Number(s)); if (!(secs >= 0 && secs <= 3600)) return no('Choose how long before the restart players are warned.');
      this.note(by, 'restarted the city for an update'); return this.restart.plan(secs, words) && secs ? { ok: true, did: 'started the countdown' } : { ok: true, did: 'restarted the city', now: true };
    }
    if (what === 'restartStop') return this.restart.cancel() ? done('called off the restart') : no('There is no restart to call off.');
    if (what === 'close') { this.note(by, 'closed the city'); setTimeout(this.close, 400); return { ok: true, did: 'closed the city. Double-click the start file to open it again' }; }
    return no('Unknown request.');
  }
}
