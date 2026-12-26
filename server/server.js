// Starts the shared city: serves the game's files and keeps everyone connected.
// start.js runs this and can start it again for an update. It takes the same options.
//   node server/start.js             only this computer can join
//   node server/start.js --lan       everyone on the same home network can join too
//   node server/start.js --calm      without coin rain, street races and busy hours
//   node server/start.js --admin NAME   gives that player the Owner role, which has the Admin button in the game
//   node server/start.js --backups   also keeps a copy of the city from each of the last 14 days
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import dgram from 'node:dgram';
import zlib from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { City } from './city.js';
import { PLAN } from './migrate.js';
import { accept } from './ws.js';
import { Dashboard, atHome } from './dashboard.js';
import { roleOf } from './control.js';
import { Fresh } from './fresh.js';
import rooms from './parts/rooms.js';
import { saneText } from '../public_html/play-online/js/net/rules.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(here, '../public_html/play-online');
const DATA = path.resolve(process.env.CITY_DATA || path.join(here, 'data'));
const PORT = Number(process.env.PORT) || 8090;
const lan = process.argv.includes('--lan');
const HOST = process.env.HOST || (lan ? '0.0.0.0' : '127.0.0.1');
const FILE = path.join(DATA, 'city.json');

// ---- keeping the city safe on disk ----
fs.mkdirSync(DATA, { recursive: true });
function read() {
  if (!fs.existsSync(FILE)) return null;
  // A damaged save stops the server instead of quietly starting an empty city over it.
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { console.error(`The city file could not be read: ${FILE}\nNothing was changed. If you ran it with --backups, copy the newest good one from ${path.join(DATA, 'backups')} over it, then start again.\n${e.message}`); process.exit(1); }
}
function save() {
  const text = JSON.stringify(city.pack()); const tmp = `${FILE}.new`; const fd = fs.openSync(tmp, 'w'); fs.writeSync(fd, text); fs.fsyncSync(fd); fs.closeSync(fd); fs.renameSync(tmp, FILE); city.dirty = false;
  if (!process.argv.includes('--backups')) return; const dir = path.join(DATA, 'backups'); const day = path.join(dir, `city-${new Date().toISOString().slice(0, 10)}.json`); if (!fs.existsSync(day)) { fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(FILE, day); for (const f of fs.readdirSync(dir).sort().slice(0, -14)) fs.unlinkSync(path.join(dir, f)); }
}

const peers = new Map(); // person id -> connection
const send = (id, msg) => peers.get(id)?.send(JSON.stringify(msg));
const open = (data) => new City(data, { send, drop: (id) => { const p = peers.get(id); peers.delete(id); p?.close(4003, 'removed'); }, events: !process.argv.includes('--calm') });
// A city from an older version is changed for good when it opens, so it is copied first, as it was. The dashboard shows that copy under Settings.
function older(data) { if (!data?.city || data.city.plan === PLAN) return data; const dir = path.join(DATA, 'copies'); fs.mkdirSync(dir, { recursive: true }); fs.copyFileSync(FILE, path.join(dir, `city ${new Date().toISOString().slice(0, 19).replace('T', ' ').replaceAll(':', '-')} before companies.json`)); return data; }
let city = open(older(read()));
const wanted = process.argv.indexOf('--admin') + 1; if (wanted) { const r = city.byName(process.argv[wanted] || ''); if (r) { r.role = 'owner'; r.out = null; } console.log(r ? `${process.argv[wanted]} has the Owner role now.\n` : 'Nobody here has that name, so no role was given.\n'); }
save();
// Going back to an older copy: everyone is sent out for a moment, and their game joins again by itself.
const swap = (data) => { const next = open(data); const all = [...peers.values()]; peers.clear(); city = next; save(); for (const p of all) p.close(1001, 'restart'); };

// ---- restarting for an update ----
const AGAIN = 75; const RUN = randomBytes(6).toString('hex'); const starter = !!process.env.CITY_STARTER; let plan = null;
const coming = () => plan && { in: Math.max(0, plan.at - Date.now()), words: plan.words };
const tellPlan = () => { const text = JSON.stringify({ t: 'restart', plan: coming() }); for (const p of peers.values()) p.send(text); };
const restart = {
  view: () => ({ run: RUN, can: starter, how: process.env.CITY_UPDATE || null, plan: coming() }),
  // With nobody in the city there is nobody to warn. The short wait lets the answer reach the dashboard first.
  plan(secs, words) { clearTimeout(plan?.timer); const ms = peers.size && secs ? secs * 1000 : 400; plan = { at: Date.now() + ms, words: saneText(words, 80), timer: setTimeout(() => bye('update'), ms) }; tellPlan(); return peers.size; },
  cancel() { if (!plan) return false; clearTimeout(plan.timer); plan = null; tellPlan(); return true; },
};
// Open pages hear about new files of the game, and load them by themselves.
const fresh = await new Fresh({ web: WEB, main: fileURLToPath(import.meta.url), tell: (build) => { const text = JSON.stringify({ t: 'fresh', build }); for (const p of peers.values()) p.send(text); } }).start();
const dash = new Dashboard({ build: () => `${RUN} ${fresh.build}`, dir: DATA, port: PORT, city: () => city, save: () => save(), swap, restart, close: () => bye(), link: () => `http://${(lan && address) || 'localhost'}:${PORT}/?city=${city.code}` });
// restart.js asks for the same thing with a file, so only somebody on this computer can. One that was left lying around is thrown away.
const ASK = path.join(here, `.restart-${PORT}`); if (starter) { fs.rmSync(ASK, { force: true }); setInterval(() => {
  let ask; try { ask = JSON.parse(fs.readFileSync(ASK, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return; } try { fs.rmSync(ASK, { force: true }); } catch { return; }
  const secs = Math.round(Number(ask?.secs)); if (!(secs >= 0 && secs <= 3600) || !(Math.abs(Date.now() - ask.at) < 60000)) return;
  const by = { id: null, name: 'This computer' }; if (ask.close) { dash.note(by, 'moved the city into the server window'); bye('update', 0); return; } if (ask.off) { if (restart.cancel()) dash.note(by, 'called off the restart'); return; } dash.note(by, 'restarted the city for an update'); restart.plan(secs, ask.words);
}, 1000).unref(); }

// ---- the game's files ----
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };
const packed = new Map();
const server = http.createServer((req, res) => {
  const stop = (n, t) => { res.writeHead(n, { 'Content-Type': 'text/plain' }); res.end(t); };
  if (req.url === '/dashboard/api') { dash.handle(req, res).catch((e) => { console.error(e); res.destroy(); }); return undefined; }
  if (req.method !== 'GET' && req.method !== 'HEAD') return stop(405, 'No');
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return stop(400, 'Bad address'); }
  // The game asks this to find out whether it is on the same computer as the city.
  if (p === '/here') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ here: atHome(req), port: PORT, run: RUN, build: fresh.build, how: process.env.CITY_UPDATE || null })); }
  if (p === '/dashboard/') { res.writeHead(302, { Location: '/dashboard' }); return res.end(); } if (p === '/dashboard') p = '/dashboard.html'; if (p.endsWith('/')) p += 'index.html';
  const file = path.resolve(WEB, `.${p}`); const type = TYPES[path.extname(file)];
  if (!file.startsWith(WEB + path.sep) || !type || p.includes('\0') || /(^|\/)\./.test(p)) return stop(404, 'Not found');
  return fs.stat(file, (e, st) => {
    if (e || !st.isFile()) return stop(404, 'Not found'); const tag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`; const head = { 'Content-Type': type, 'Cache-Control': 'no-cache', ETag: tag, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', ...(p === '/dashboard.html' ? { 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'" } : {}) };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    return fs.readFile(file, (err, body) => {
      if (err) return stop(404, 'Not found');
      if (/text|json/.test(type) && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { let g = packed.get(file); if (g?.tag !== tag) { g = { tag, body: zlib.gzipSync(body) }; packed.set(file, g); } body = g.body; head['Content-Encoding'] = 'gzip'; head.Vary = 'Accept-Encoding'; }
      res.writeHead(200, { ...head, 'Content-Length': body.length }); return res.end(req.method === 'HEAD' ? undefined : body);
    });
  });
});

// ---- players ----
const wrong = new Map(); // address -> recent wrong codes
const tooMany = (ip) => { const t = Date.now(); const l = (wrong.get(ip) || []).filter((x) => t - x < 6e4); wrong.set(ip, l); return l.length >= 8; };
const homes = () => Object.values(os.networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal).map((n) => n.address);
// The one address other devices at home can use. Opening this kind of socket sends nothing. It only shows which network the computer would use.
let address = null; const findAddress = () => new Promise((ok) => { const s = dgram.createSocket('udp4'); const end = (a) => { address = homes().includes(a) ? a : homes()[0] || null; try { s.close(); } catch { /* already closed */ } ok(); }; s.once('error', () => end(null)); s.connect(9, '192.0.2.1', (e) => end(e ? null : s.address().address)); });
const live = new Set();
server.on('upgrade', (req, socket) => {
  socket.on('error', () => {}); if (req.url !== '/city' || live.size >= 300) { socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n'); return; } const peer = accept(req, socket); if (!peer) return; live.add(peer); let me = null; let budget = 60; let last = Date.now(); const reply = (m) => peer.send(JSON.stringify(m));
  const late = setTimeout(() => { if (!me) peer.close(1008, 'no hello'); }, 15 * 60e3); late.unref();
  // One player's trouble must never close the city for everybody else, so it is written down and only that player hears about it.
  const quit = () => { if (!me || peers.get(me.id) !== peer) return; peers.delete(me.id); try { city.leave(me.id); } catch (e) { console.error('Leaving failed', e); } };
  peer.onclose = () => { clearTimeout(late); live.delete(peer); quit(); };
  peer.onmessage = (text) => {
    const t = Date.now(); budget = Math.min(60, budget + (t - last) * 0.04); last = t; if (--budget < 0) { peer.close(1008, 'too fast'); return; }
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return;
    try { heard(m, t); } catch (e) { console.error(`Message ${String(m.t).slice(0, 30)} failed`, e); if (m.t === 'join') { quit(); me = null; reply({ t: 'nope', err: 'Something went wrong while you came in. Please try again.' }); } }
  };
  const heard = (m, t) => {
    if (m.t === 'join' && !me) {
      if (tooMany(peer.ip)) { reply({ t: 'nope', err: 'Too many tries. Wait a minute and try again.' }); return; }
      const got = city.enter(m); if (got.err) { if (got.need !== 'name' && (m.code || m.move)) wrong.get(peer.ip).push(t); reply({ t: 'nope', ...got, had: !!m.key }); return; }
      me = got.r; const old = peers.get(me.id); if (old) { peers.delete(me.id); city.leave(me.id); old.send(JSON.stringify({ t: 'moved' })); old.close(4001, 'moved'); }
      peers.set(me.id, peer); const back = city.connect(me);
      reply({ t: 'welcome', run: RUN, build: fresh.build, restart: coming(), id: me.id, key: got.key, isNew: !!got.isNew, back, invite: city.code, values: city.values, tune: city.tune, role: roleOf(city, me), lan: lan && address ? [`http://${address}:${PORT}`] : [], city: city.view(), people: city.folk().map((r) => city.profile(r)), parts: city.feeds(), chat: city.chat, live: city.liveView(), at: [...city.on].map(([id, o]) => city.where(id, o)) });
      city.push(me); if (city.rules.hello) send(me.id, { t: 'fx', type: 'notice', data: { title: `Welcome to ${city.name}`, text: city.rules.hello } }); return;
    }
    if (!me || peers.get(me.id) !== peer) return;
    if (m.t === 'at') city.move(me.id, m.p);
    else if (m.t === 'in') rooms.walk(city, me.id, m.p);
    else if (m.t === 'act') { let r; try { r = city.act(me.id, m.do, m.a); } catch (e) { console.error(`Action ${String(m.do).slice(0, 30)} failed`, e); r = { err: 'Something went wrong. Nothing was changed on purpose, please try again.' }; } reply({ t: 'done', n: m.n, r }); }
  };
});

let then = Date.now();
setInterval(() => { const t = Date.now(); const dt = Math.min(3, (t - then) / 1000); then = t; try { city.tick(dt); } catch (e) { console.error('The city skipped a beat', e); } }, 500);
setInterval(() => { const list = city.positions(); if (list.length) { const text = JSON.stringify({ t: 'at', p: list }); for (const p of peers.values()) p.send(text); } rooms.steps(city); }, 100);
setInterval(() => { for (const p of live) p.ping(); }, 20000);
setInterval(() => { if (city.dirty) try { save(); } catch (e) { console.error('Could not save the city', e); } }, 10000);
let closing = false; const bye = (why = 'closed', code = why === 'update' ? AGAIN : 0) => { if (closing) return; closing = true; try { save(); } catch (e) { console.error(e); } for (const p of live) p.close(1001, why); setTimeout(() => process.exit(code), 300); };
for (const s of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(s, () => bye()); // the last one is closing the window
if (process.stdin.isTTY || process.argv.includes('--enter')) { process.stdin.once('data', () => { console.log('Saving and closing the city...'); bye(); }); process.stdin.unref?.(); }

// ---- the server window ----
// window.js shows what goes on here, and its buttons end up here. This line exists only between these programs, so nobody else can use it.
const tellWindow = () => { if (process.connected) process.send({ t: 'city', run: RUN, how: process.env.CITY_UPDATE || null, name: city.name, link: dash.link(), board: `http://${(lan && address) || 'localhost'}:${PORT}/dashboard`, wifi: !!(lan && address), password: !!dash.read().owner?.hash, people: [...peers.keys()].map((id) => city.people[id]?.s.player.name).filter(Boolean), total: Object.keys(city.people).length, plan: coming() }, () => {}); };
if (process.send) {
  for (const o of [process.stdout, process.stderr]) o.on('error', () => {}); const by = { id: null, name: 'The server window' };
  process.on('message', (m) => {
    if (m?.t === 'restart' && m.secs >= 0 && m.secs <= 3600) { dash.note(by, 'restarted the city for an update'); restart.plan(m.secs, m.words); } else if (m?.t === 'restartOff') { if (restart.cancel()) dash.note(by, 'called off the restart'); } else if (m?.t === 'close') { if (!m.again) dash.note(by, 'closed the city'); bye(m.again ? 'update' : 'closed', 0); } else return; tellWindow();
  });
}

server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Is the city already running?` : e); process.exit(1); });
server.listen(PORT, HOST, async () => {
  if (lan) await findAddress(); const at = `http://${address || 'localhost'}:${PORT}`;
  if (process.send) console.log('The city is open.'); else console.log(`The city is open.\n\nLink for everyone to join:\n  ${at}/?city=${city.code}\n\nYour dashboard:\n  ${at}/dashboard`);
  if (!process.send && !dash.read().owner?.hash) console.log('  Open it on this computer the first time, to choose your password.');
  if (process.send) { /* the window shows this by itself */ } else if (lan && !address) console.log('\nThis computer is not on a home network right now, so only this computer can join.'); else if (!lan) console.log('\nOnly this computer can join. Start it with --lan to let people on your home network in.');
  if (process.send) { tellWindow(); setInterval(() => { try { tellWindow(); } catch (e) { console.error('Could not reach the server window', e); } }, 1000).unref(); } else console.log('\nTo close the city, press Enter in this window. Everything is saved.');
});
