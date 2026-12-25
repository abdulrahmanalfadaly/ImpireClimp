// The server window: a small window with buttons that opens, restarts and closes the city.
//   node server/window.js            starts it in the background, or shows the one that is already there
//   node server/window.js --hidden   only starts it in the background, for terminal.js
// It is a page in a browser window without tabs. The city does not run in that window, so closing it closes nothing.
// Only this computer can reach the page, and only the page itself knows the key its buttons need.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const me = fileURLToPath(import.meta.url); const here = path.dirname(me); const root = path.dirname(here);
const DATA = path.resolve(process.env.CITY_DATA || path.join(here, 'data')); const CITY = Number(process.env.PORT) || 8090; const PORT = Number(process.env.WINDOW_PORT) || 8099; const HOST = `127.0.0.1:${PORT}`;
const win = process.platform === 'win32'; const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const ask = (port, where) => fetch(`http://127.0.0.1:${port}/${where}`, { signal: AbortSignal.timeout(2000) }).then((r) => r.json()).catch(() => null);

// ---- showing things on the screen ----
const start = (exe, args, more) => new Promise((ok) => { const p = spawn(exe, args, { detached: true, stdio: 'ignore', ...more }); p.on('error', () => ok(false)); p.on('spawn', () => { p.unref(); ok(true); }); });
const openLink = (url) => (process.env.WINDOW_QUIET ? true : win ? start('rundll32', ['url.dll,FileProtocolHandler', url]) : start(process.platform === 'darwin' ? 'open' : 'xdg-open', [url]));
async function show() {
  if (process.env.WINDOW_QUIET) return; const url = `http://${HOST}/`; const { ProgramFiles: a, 'ProgramFiles(x86)': b, LOCALAPPDATA: c } = process.env;
  for (const [dir, exe] of [[a, 'Google/Chrome/Application/chrome.exe'], [b, 'Google/Chrome/Application/chrome.exe'], [c, 'Google/Chrome/Application/chrome.exe'], [b, 'Microsoft/Edge/Application/msedge.exe'], [a, 'Microsoft/Edge/Application/msedge.exe']]) if (win && dir && fs.existsSync(path.join(dir, exe)) && await start(path.join(dir, exe), [`--app=${url}`, '--window-size=1060,900'])) return;
  await openLink(url);
}

// ---- double-clicking the start file: put the window in the background, show it, and be done ----
if (!process.argv.includes('--stay')) {
  if ((await ask(PORT, 'hello'))?.window !== 'empire-climb') {
    fs.mkdirSync(DATA, { recursive: true }); const log = path.join(DATA, 'window.log'); const out = fs.openSync(log, 'w'); let ended = false;
    const p = spawn(process.execPath, [me, '--stay'], { cwd: root, detached: true, windowsHide: true, stdio: ['ignore', out, out] }); p.on('exit', () => { ended = true; }); p.unref();
    let up = false; for (let i = 0; i < 60 && !up && !ended; i++) { await wait(200); up = (await ask(PORT, 'hello'))?.window === 'empire-climb'; }
    if (!up) { console.error(`The server window could not start.\n\n${fs.readFileSync(log, 'utf8')}`); process.exit(1); }
  }
  if (!process.argv.includes('--hidden')) await show(); process.exit(0);
}

// ---- what is going on ----
// closed, elsewhere (open, but in the old black window), opening, open, updating or closing
let phase = 'closed'; let since = Date.now(); let problem = null; let city = null; let child = null; let wanted = false; const falls = [];
const go = (p) => { if (phase !== p) { phase = p; since = Date.now(); } };
const lines = []; let count = 0; const note = (text, kind = '') => { for (const t of String(text).split(/\r?\n/)) if (t.trim()) lines.push({ n: ++count, at: Date.now(), text: t.slice(0, 500), kind }); lines.splice(0, lines.length - 300); };

const SETTINGS = { auto: true, again: true, copies: false }; const FILE = path.join(DATA, 'window.json'); const set = { ...SETTINGS };
try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); for (const k in SETTINGS) if (typeof d[k] === 'boolean') set[k] = d[k]; } catch { /* nothing chosen yet */ }

const quiet = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' };
const git = (...a) => new Promise((ok) => { execFile('git', a, { cwd: root, timeout: 60000, windowsHide: true, env: quiet }, (e, out) => ok(e ? null : String(out).trim())); });
// What is on GitHub and not in the running city yet.
let ran = null; const news = { list: [], at: 0, busy: false, failed: false };
async function look() {
  if (news.busy || phase === 'updating') return; news.busy = true;
  try { const got = await git('fetch', '--quiet'); const list = await git('log', '--no-merges', '--format=%s', '-50', `${(phase === 'open' && ran) || 'HEAD'}..@{u}`); news.failed = got === null || list === null; if (list !== null) news.list = list.split('\n').filter(Boolean); news.at = Date.now(); } finally { news.busy = false; }
}

// This file may be newer on disk than what is running. Then a new one takes over when the city is closed, or right after the update that brought it.
const stamp = () => { try { return ['window.js', ...Object.values(PAGES).map((p) => p[0])].map((f) => createHash('sha256').update(fs.readFileSync(path.resolve(here, f))).digest('hex')).join(); } catch { return null; } };
const isOld = () => { const now = stamp(); return !!now && now !== first; };
function renew(then) { if (!isOld()) return; server.close(); server.closeAllConnections(); start(process.execPath, [me, '--stay', then]).then(() => process.exit(0)); }
let handing = false; function hand() { handing = true; wanted = false; go('updating'); note('The server window has an update too, so it starts again.', 'did'); child.send({ t: 'close', again: true }, () => {}); }

// ---- opening and closing ----
function open(update) {
  if (child) return; problem = null; wanted = true; city = null; go(update ? 'updating' : 'opening'); note(update ? 'Getting the newest version, then opening the city.' : 'Opening the city.', 'did'); const env = { ...process.env }; delete env.CITY_FIRST; if (update) env.CITY_FIRST = '1'; let bad = ''; const at = Date.now();
  const p = child = spawn(process.execPath, [path.join(here, 'start.js'), '--lan', ...(set.copies ? ['--backups'] : [])], { cwd: root, detached: true, windowsHide: true, env, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] }); // detached: Windows would end the city together with this program
  p.stdout.setEncoding('utf8').on('data', (t) => note(t)); p.stderr.setEncoding('utf8').on('data', (t) => { bad = (bad + t).slice(-1500); note(t, 'bad'); });
  p.on('error', (e) => { bad = e.message; end(1); }); p.on('exit', (code) => end(code ?? 1));
  p.on('message', (m) => {
    if (m?.t === 'updating' || m?.t === 'opening') { if (m.t === 'updating') problem = null; city = null; if (wanted) go(m.t); return; } if (m?.t !== 'city') return;
    const fresh = m.run !== city?.run; if (fresh) { bad = ''; git('rev-parse', 'HEAD').then((v) => { ran = v; look(); }); }
    const was = new Set(city?.people); const now = new Set(m.people); for (const n of now) if (!was.has(n)) note(`${n} came in.`, 'who'); if (city) for (const n of was) if (!now.has(n)) note(`${n} left.`, 'who'); city = m; if (!wanted) return; go('open'); if (fresh && m.how === 'new' && isOld()) hand();
  });
  function end(code) {
    if (child !== p) return; child = null; city = null; ran = null; go('closed'); if (!wanted || code === 0) { wanted = false; if (handing) { handing = false; renew('--open'); return; } note('The city is closed. Everything is saved.', 'did'); renew('--again'); return; }
    problem = bad.trim().split(/\r?\n/).filter((l) => !/^\s+at /.test(l)).slice(-12).join('\n') || 'It did not say why.'; note('The city stopped by itself, because something went wrong.', 'bad'); wanted = false; const t = Date.now(); while (falls[0] < t - 6e5) falls.shift(); falls.push(t);
    // Only a city that was really open is opened again, and not over and over.
    if (set.again && t - at > 20000 && falls.length < 4) { note('Opening it again.', 'did'); const why = problem; setTimeout(() => { if (!child && phase === 'closed') { open(); problem = why; } }, 1500); }
  }
}
async function close() {
  if (!child) return; const p = child; wanted = false; go('closing'); note('Saving and closing the city.', 'did'); p.send({ t: 'close' }, () => {});
  for (let i = 0; i < 50 && child === p; i++) await wait(200); if (child !== p) return;
  note('It did not answer, so it was stopped. The last few seconds may not be saved.', 'bad'); if (win) execFile('taskkill', ['/PID', String(p.pid), '/T', '/F'], { windowsHide: true }, () => {}); else p.kill('SIGTERM');
}
// The city may be open in the old black window. It is asked to close with a file, like restart.js does, and then it opens here.
let moving = false; async function move() {
  if (moving) return; moving = true; const file = path.join(here, `.restart-${CITY}`);
  try {
    note('Moving the city into this window.', 'did'); fs.writeFileSync(`${file}.new`, JSON.stringify({ secs: 0, close: true, at: Date.now() })); fs.renameSync(`${file}.new`, file); go('opening'); for (let i = 0; i < 40 && await ask(CITY, 'here'); i++) await wait(250);
    if (await ask(CITY, 'here')) { fs.rmSync(file, { force: true }); go('elsewhere'); problem = 'The other window did not answer. Click it, press Enter to close the city there, and then open it here.'; return; } await wait(500); open();
  } finally { moving = false; }
}
async function elsewhere() { if (child || moving || !['closed', 'elsewhere'].includes(phase)) return; const on = !!await ask(CITY, 'here'); if (child || moving) return; if (on) go('elsewhere'); else if (phase === 'elsewhere') { problem = null; go('closed'); } }

const no = (err) => ({ err }); const line = (m) => child?.send(m, () => {});
const BUTTONS = {
  open: () => (child || phase !== 'closed' ? no('The city is already open or on its way.') : open()),
  update: () => (child || phase !== 'closed' ? no('The city is already open or on its way.') : open(true)),
  move: () => (phase === 'elsewhere' ? void move() : no('The city is not open in another window any more.')),
  close: () => (child ? void close() : no('The city is already closed.')),
  restart: (secs, words) => { if (phase !== 'open') return no('The city is not open.'); if (!Number.isInteger(secs) || secs < 0 || secs > 3600) return no('Choose when to restart.'); note(secs && city.people.length ? 'Restarting after a countdown.' : 'Restarting now.', 'did'); return line({ t: 'restart', secs, words: String(words ?? '').slice(0, 200) }); },
  restartOff: () => { if (!city?.plan) return no('There is no restart to call off.'); note('The restart is called off.', 'did'); return line({ t: 'restartOff' }); },
  play: async () => (city ? await openLink(city.link) || no('The browser did not open.') : no('Open the city first.')),
  board: async () => (city ? await openLink(city.board) || no('The browser did not open.') : no('Open the city first.')),
  // A real terminal on the screen. `start` gives it a window of its own, although this program has none.
  terminal: async () => (!win ? no('Run this in a terminal: node server/terminal.js') : process.env.WINDOW_QUIET || await start('cmd.exe', ['/d', '/s', '/c', `"start "Empire Climb" "${process.execPath}" "${path.join(here, 'terminal.js')}""`], { windowsVerbatimArguments: true }) ? null : no('The terminal did not open.')),
  look: async () => { await look(); return news.failed ? no('GitHub could not be reached. Check your internet and try again.') : null; },
  set: (k, on) => { if (!Object.hasOwn(SETTINGS, k) || typeof on !== 'boolean') return no('There is no such setting.'); set[k] = on; fs.writeFileSync(`${FILE}.new`, JSON.stringify(set)); fs.renameSync(`${FILE}.new`, FILE); return null; },
  password: () => new Promise((ok) => { execFile(process.execPath, [path.join(here, 'reset-password.js')], { windowsHide: true }, (e) => { if (e) note(e.message, 'bad'); else note('The old dashboard password does not work any more.', 'did'); ok(e ? no('That did not work. Look at what happened below.') : null); }); }),
};
const view = (from) => ({ pid: process.pid, tty: Date.now() - tty < 3000, phase, for: Date.now() - since, problem, city, set, news: { list: news.list, busy: news.busy, failed: news.failed, ago: news.at ? Date.now() - news.at : null }, lines: lines.filter((l) => l.n > from), last: count });

// ---- the page ----
const PAGES = { '/': ['window/index.html', 'text/html; charset=utf-8'], '/look.css': ['window/look.css', 'text/css; charset=utf-8'], '/page.js': ['window/page.js', 'text/javascript; charset=utf-8'], '/qr.js': ['window/qr.js', 'text/javascript; charset=utf-8'], '/art.js': ['window/art.js', 'text/javascript; charset=utf-8'], '/city.ico': ['city.ico', 'image/x-icon'] };
const first = stamp(); const KEY = randomBytes(24).toString('hex'); let seen = 0; let shown = null; let tty = 0; // when a terminal last asked
// Read once, so the page always fits this program, also when an update changes the files.
const files = new Map(Object.entries(PAGES).map(([u, [f, type]]) => { const body = fs.readFileSync(path.resolve(here, f)); return [u, { type, body: u === '/' ? body.toString('utf8').replace('{{KEY}}', KEY) : body }]; }));
const HEAD = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };
const server = http.createServer(async (req, res) => {
  const say = (o, status = 200) => { res.writeHead(status, { ...HEAD, 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  // Another website cannot pretend to be this address, and cannot press a button without the key.
  if (req.headers.host !== HOST) return say(no('Not allowed.'), 403);
  if (req.method === 'GET') { if (req.url === '/hello') return say({ window: 'empire-climb' }); const f = files.get(req.url); if (!f) return say(no('Not found.'), 404); res.writeHead(200, { ...HEAD, 'Content-Type': f.type }); return res.end(f.body); }
  const key = Buffer.from(String(req.headers['x-key'] || '')); if (req.method !== 'POST' || req.url !== '/do' || (req.headers.origin && req.headers.origin !== `http://${HOST}`) || key.length !== KEY.length || !timingSafeEqual(key, Buffer.from(KEY))) return say(no('Not allowed.'), 403);
  try {
    let text = ''; for await (const p of req.setEncoding('utf8')) { text += p; if (text.length > 5000) return say(no('Too much.'), 413); } const m = JSON.parse(text); seen = 0; if (m.tty) tty = Date.now(); if (typeof m.id === 'string' && m.hi) shown = m.id;
    const r = m.do ? Object.hasOwn(BUTTONS, m.do) ? await BUTTONS[m.do](...(Array.isArray(m.a) ? m.a : [])) : no('There is no such button.') : null; return say({ ...view(Number(m.from) || 0), err: r?.err, old: shown !== m.id });
  } catch (e) { note(e.stack, 'bad'); return say(no('Something went wrong. Please try again.'), 500); }
});
const again = process.argv.includes('--again'); const reopen = process.argv.includes('--open'); let tries = again || reopen ? 40 : 0;
server.on('error', (e) => { if (e.code === 'EADDRINUSE' && tries-- > 0) { setTimeout(() => server.listen(PORT, '127.0.0.1'), 250); return; } console.error(e.code === 'EADDRINUSE' ? `Another program on this computer already uses port ${PORT}.` : e); process.exit(1); });
server.listen(PORT, '127.0.0.1', async () => { await elsewhere(); if (phase === 'closed' && (reopen || (set.auto && !again))) open(); look(); });

setInterval(elsewhere, 3000); setInterval(() => { if (seen < 12) look(); }, 180000);
// With the city closed and nobody looking at the window for a few minutes, there is no reason to stay.
setInterval(() => { if (++seen > 36 && !child && !moving) process.exit(0); }, 5000);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(s, async () => { await close(); process.exit(0); });
