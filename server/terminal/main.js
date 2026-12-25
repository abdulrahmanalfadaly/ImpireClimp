// Puts the terminal on the real screen and keeps it in touch with window.js. Started by ../terminal.js.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Terminal } from './ui.js';
import { paint } from './text.js';

const AGAIN = 75; const here = path.dirname(fileURLToPath(import.meta.url)); const server = path.dirname(here); const at = `http://127.0.0.1:${Number(process.env.WINDOW_PORT) || 8099}`; const win = process.platform === 'win32'; const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const stamp = () => { try { return ['terminal/main.js', 'terminal/ui.js', 'terminal/text.js', 'window/art.js', 'window/qr.js'].map((f) => createHash('sha256').update(fs.readFileSync(path.join(server, f))).digest('hex')).join(); } catch { return null; } }; const first = stamp();
// window.js starts in the background if it is not there yet. With --hidden it does not open its own window.
const helper = (...args) => new Promise((ok) => { let said = ''; const p = spawn(process.execPath, [path.join(server, 'window.js'), ...args], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }); for (const o of [p.stdout, p.stderr]) o.on('data', (d) => { said += d; }); p.on('error', (e) => ok(e.message)); p.on('exit', (code) => ok(code ? said.trim() || 'It did not say why.' : null)); });

const out = process.stdout; let shown = []; let spot = ''; let on = false; let ended = false;
const leave = (code = 0) => { if (ended) return; ended = true; if (on) { out.write('\x1b[?1003l\x1b[?1006l\x1b[?2004l\x1b[0m\x1b[?25h\x1b[?1049l'); process.stdin.setRawMode(false); process.stdin.pause(); } out.write('', () => process.exit(code)); };
const copy = (t) => { const p = win ? spawn('clip', { windowsHide: true }) : process.platform === 'darwin' ? spawn('pbcopy') : null; if (p) { p.on('error', () => {}); p.stdin.end(t); } else out.write(`\x1b]52;c;${Buffer.from(t).toString('base64')}\x07`); };

// ---- talking to window.js ----
let key = null; let last = 0;
async function post(what, a = []) {
  if (!key) { key = /name="key" content="(\w+)"/.exec(await (await fetch(at, { signal: AbortSignal.timeout(3000) })).text())?.[1]; last = 0; }
  const r = await fetch(`${at}/do`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Key': key }, body: JSON.stringify({ do: what, a, from: last, tty: true }), signal: AbortSignal.timeout(what === 'look' ? 70000 : 8000) }); if (r.status === 403) { key = null; throw new Error('new key'); }
  const v = await r.json(); if (v.phase) { v.lines = v.lines.filter((l) => l.n > last); last = Math.max(last, v.last); ui.state(v); } return v;
}
const ui = new Terminal({
  cols: out.columns, rows: out.rows, square: win && Number(os.release().split('.')[2]) < 22000, copy, leave: () => leave(), press: async (...[what, ...a]) => { try { return await post(what, a); } catch { return { err: 'That did not get through. Please try again.' }; } finally { draw(); } },
  window: async () => { ui.say('Opening the window.'); draw(); const bad = await helper(); if (bad) { ui.say(bad, true); draw(); } else leave(); },
});

function draw() {
  if (!on || ended) return; const { lines, cursor } = ui.frame(); const now = lines.map(paint); let t = ''; if (ui.fresh) { shown = []; ui.fresh = false; t = '\x1b[2J'; }
  for (let y = 0; y < Math.max(now.length, shown.length); y++) if (now[y] !== shown[y]) t += `\x1b[${y + 1};1H\x1b[0m\x1b[2K${now[y] || ''}`; shown = now;
  const to = cursor ? `\x1b[${cursor.y + 1};${cursor.x + 1}H\x1b[?25h` : ''; if (!t && to === spot) return; spot = to; out.write(`\x1b[?2026h\x1b[?25l${t}${to}\x1b[?2026l`); // writing nothing when nothing changed keeps the cursor blinking calmly
}

const bad = await helper('--hidden'); if (bad) { console.error(bad); process.exit(1); }
on = true; process.stdin.setRawMode(true); process.stdin.setEncoding('utf8'); out.write('\x1b[?1049h\x1b[2J\x1b]0;Empire Climb\x07\x1b[?1003h\x1b[?1006h\x1b[?2004h');
let soon; process.stdin.on('data', (d) => { clearTimeout(soon); ui.feed(d); if (ui.buf) soon = setTimeout(() => { ui.flush(); draw(); }, 60); draw(); }); process.stdin.on('end', () => leave());
out.on('resize', () => { ui.cols = out.columns; ui.rows = out.rows; ui.fresh = true; draw(); }); out.on('error', () => process.exit(0)); for (const s of ['SIGHUP', 'SIGTERM', 'SIGINT', 'SIGBREAK']) process.on(s, () => leave());
process.on('uncaughtException', (e) => { leave(1); console.error(e); });

// Once a second: the news. If window.js went away without coming back, it is started again. The city itself does not notice.
let misses = 0; let run = null; draw(); setInterval(draw, 250);
for (;;) {
  try { const v = await post(null); misses = 0; if (v.phase === 'open' && v.city.run !== run) { const now = stamp(); if (run && now && now !== first) { leave(AGAIN); break; } run = v.city.run; } } catch { if (++misses > 3) ui.lost = true; if (misses % 15 === 4) await helper('--hidden'); }
  draw(); await wait(1000);
}
