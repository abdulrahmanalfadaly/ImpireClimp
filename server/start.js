// Starts the city and stays in the background, so the city can restart by itself for an update.
// Everything typed after start.js goes on to server.js. When the city closes with the code AGAIN, this gets the newest version
// from GitHub and opens the city again in the same window. Any other way of closing ends this too.
// The server window (window.js) runs this without a black window. What the window and the city tell each other passes through here.
import { spawn, execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AGAIN = 75; const here = path.dirname(fileURLToPath(import.meta.url)); const root = path.dirname(here);
const quiet = { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }; // never stops to ask for a password
const git = (...a) => new Promise((ok) => { execFile('git', a, { cwd: root, timeout: 60000, windowsHide: true, env: quiet }, (e, out, err) => ok({ ok: !e, out: String(out).trim(), why: String(err || e?.message || '').trim() })); });

// Only moves forward to what is on GitHub. If this folder has changes that do not fit with that, git refuses and nothing is touched.
// `was` is the version that ran until now, because something else may have brought in the new one meanwhile.
async function update(was) {
  let got; for (let n = 0; n < 4; n++) { got = await git('pull', '--ff-only'); if (got.ok || !/\.lock|cannot lock/i.test(got.why)) break; await new Promise((ok) => { setTimeout(ok, 2000); }); } // somebody else is using git here right now
  const now = await version(); if (!got.ok) console.error(`The newest version could not be fetched:\n${got.why}\n`); return now !== was ? 'new' : got.ok ? 'same' : 'failed';
}
const version = async () => (await git('rev-parse', 'HEAD')).out;

let child = null; let over = false; const tell = (m) => { if (process.connected) process.send(m, () => {}); };
// If the server window stops, the city stays open, and nothing may break because nobody reads its words any more.
if (process.send) { process.on('message', (m) => { if (m?.t === 'close') over = true; if (child?.connected) child.send(m, () => {}); }); for (const o of [process.stdout, process.stderr]) o.on('error', () => {}); }
// Closing the window or pressing Ctrl+C reaches the city as well. It saves and closes, and then this ends.
for (const s of ['SIGINT', 'SIGBREAK', 'SIGHUP']) process.on(s, () => {}); process.on('SIGTERM', () => child?.kill('SIGTERM'));
const run = (how) => new Promise((ok) => { const at = Date.now(); child = spawn(process.execPath, [path.join(here, 'server.js'), ...process.argv.slice(2)], { stdio: process.send ? ['inherit', 'inherit', 'inherit', 'ipc'] : 'inherit', windowsHide: !!process.send, env: { ...process.env, CITY_STARTER: '1', CITY_UPDATE: how } }); child.on('message', tell); child.on('exit', (code, sig) => ok({ code: code ?? (sig ? 1 : 0), ran: Date.now() - at })); });

let was = await version(); let end = process.env.CITY_FIRST ? { code: AGAIN } : await run(''); // the window can ask for the newest version before the city opens
while (end.code === AGAIN && !over) {
  tell({ t: 'updating' });
  console.log('\nGetting the newest version...'); const how = await update(was); console.log({ new: 'Got it. Opening the city again.\n', same: 'There is nothing newer. Opening the city again.\n', failed: 'Opening the city again with the version it had.\n' }[how]); const old = was; was = await version(); if (over) break; tell({ t: 'opening' }); end = await run(how);
  // A new version that cannot even start goes back to the one before it, so nobody is left waiting.
  if (how === 'new' && old && end.code && end.code !== AGAIN && end.ran < 15000) { const back = await git('reset', '--keep', old); if (!back.ok) { console.error(back.why); break; } was = old; console.log('\nThe new version did not start, so the city goes back to the one before it.\n'); end = await run('back'); }
}
process.exit(over ? 0 : end.code);
