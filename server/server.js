// Starts the shared city: serves the game's files and keeps everyone connected.
//   node server/server.js            only this computer can join
//   node server/server.js --lan      everyone on the same home network can join too
//   node server/server.js --events   also turns on coin rain, street races and live auctions
//   node server/server.js --admin NAME  makes that player the admin, who can change how the city looks
//   node server/server.js --backups  also keeps a copy of the city from each of the last 14 days
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { City } from './city.js';
import { accept } from './ws.js';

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
const city = new City(read(), { send, events: process.argv.includes('--events') });
const wanted = process.argv.indexOf('--admin') + 1; if (wanted) console.log(city.adminByName(process.argv[wanted] || '') ? `${process.argv[wanted]} is the admin now.` : 'Nobody here has that name, so the admin stays the same.');
save();

// ---- the game's files ----
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.bin': 'application/octet-stream' };
const packed = new Map();
const server = http.createServer((req, res) => {
  const stop = (n, t) => { res.writeHead(n, { 'Content-Type': 'text/plain' }); res.end(t); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return stop(405, 'No');
  let p; try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { return stop(400, 'Bad address'); }
  if (p.endsWith('/')) p += 'index.html';
  // The page asks for the look before it draws anything.
  if (p === '/look.json') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ look: city.look })); }
  const file = path.resolve(WEB, `.${p}`); const type = TYPES[path.extname(file)];
  if (!file.startsWith(WEB + path.sep) || !type || p.includes('\0') || /(^|\/)\./.test(p)) return stop(404, 'Not found');
  return fs.stat(file, (e, st) => {
    if (e || !st.isFile()) return stop(404, 'Not found'); const tag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`; const head = { 'Content-Type': type, 'Cache-Control': 'no-cache', ETag: tag, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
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
const live = new Set();
server.on('upgrade', (req, socket) => {
  socket.on('error', () => {}); if (req.url !== '/city' || live.size >= 300) { socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n'); return; } const peer = accept(req, socket); if (!peer) return; live.add(peer); const atHome = /^(::1|(::ffff:)?127\.)/.test(req.socket.remoteAddress || '') && !req.headers['x-forwarded-for'] && !req.headers.forwarded; let me = null; let budget = 60; let last = Date.now(); const reply = (m) => peer.send(JSON.stringify(m));
  const late = setTimeout(() => { if (!me) peer.close(1008, 'no hello'); }, 15 * 60e3); late.unref();
  peer.onclose = () => { clearTimeout(late); live.delete(peer); if (me && peers.get(me.id) === peer) { peers.delete(me.id); city.leave(me.id); } };
  peer.onmessage = (text) => {
    const t = Date.now(); budget = Math.min(60, budget + (t - last) * 0.04); last = t; if (--budget < 0) { peer.close(1008, 'too fast'); return; }
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'join' && !me) {
      if (tooMany(peer.ip)) { reply({ t: 'nope', err: 'Too many tries. Wait a minute and try again.' }); return; }
      const got = city.enter(m); if (got.err) { if (got.need !== 'name' && (m.code || m.move)) wrong.get(peer.ip).push(t); reply({ t: 'nope', ...got, had: !!m.key }); return; }
      if (!city.admin && atHome) city.setAdmin(got.r);
      me = got.r; const old = peers.get(me.id); if (old) { peers.delete(me.id); city.leave(me.id); old.send(JSON.stringify({ t: 'moved' })); old.close(4001, 'moved'); }
      peers.set(me.id, peer); const back = city.connect(me);
      reply({ t: 'welcome', id: me.id, key: got.key, isNew: !!got.isNew, back, invite: city.code, look: city.look, admin: city.admin === me.id, lan: lan ? homes().map((a) => `http://${a}:${PORT}`) : [], city: city.view(), people: Object.values(city.people).map((r) => city.profile(r)), chat: city.chat, live: city.liveView(), at: [...city.on].map(([id, o]) => [id, o.pos.x, o.pos.z, o.pos.f, o.pos.v, o.pos.m]) });
      city.push(me); return;
    }
    if (!me || peers.get(me.id) !== peer) return;
    if (m.t === 'at') city.move(me.id, m.p);
    else if (m.t === 'act') { let r; try { r = city.act(me.id, m.do, m.a); } catch (e) { console.error(`Action ${String(m.do).slice(0, 30)} failed`, e); r = { err: 'Something went wrong. Nothing was changed on purpose, please try again.' }; } reply({ t: 'done', n: m.n, r }); }
  };
});

let then = Date.now();
setInterval(() => { const t = Date.now(); const dt = Math.min(3, (t - then) / 1000); then = t; try { city.tick(dt); } catch (e) { console.error('The city skipped a beat', e); } }, 500);
setInterval(() => { const list = city.positions(); if (list.length) { const text = JSON.stringify({ t: 'at', p: list }); for (const p of peers.values()) p.send(text); } }, 100);
setInterval(() => { for (const p of live) p.ping(); }, 20000);
setInterval(() => { if (city.dirty) try { save(); } catch (e) { console.error('Could not save the city', e); } }, 10000);
let closing = false; const bye = () => { if (closing) return; closing = true; try { save(); } catch (e) { console.error(e); } for (const p of live) p.close(1001, 'restart'); setTimeout(() => process.exit(0), 300); };
process.on('SIGINT', bye); process.on('SIGTERM', bye); process.on('SIGBREAK', bye); process.on('SIGHUP', bye); // the last one is closing the window
if (process.stdin.isTTY || process.argv.includes('--enter')) { process.stdin.once('data', () => { console.log('Saving and closing the city...'); bye(); }); process.stdin.unref?.(); }

server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Is the city already running?` : e); process.exit(1); });
server.listen(PORT, HOST, () => {
  console.log(`The city is open.\n\nYour link, on this computer:\n  http://localhost:${PORT}/?city=${city.code}`);
  if (lan) console.log(`\nLink for people on your home Wi-Fi:\n${homes().map((a) => `  http://${a}:${PORT}/?city=${city.code}`).join('\n') || '  This computer is not on a home network right now.'}`); else console.log('\nOnly this computer can join. Start it with --lan to let people on your home network in.');
  console.log('\nTo stop it, press Enter in this window. Everything is saved.');
});
