// Restarts the open city for an update, from the computer it runs on. It does the same as "Update and restart" on the dashboard.
//   node server/restart.js              players are warned for 30 seconds
//   node server/restart.js 60 "Words"   another countdown, with words for the players
//   node server/restart.js off          calls the restart off
// It leaves a small file next to server.js, which the city picks up. Nothing on the network can do that.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 8090; const file = path.join(path.dirname(fileURLToPath(import.meta.url)), `.restart-${PORT}`);
const [first = '30', words = ''] = process.argv.slice(2); const off = first === 'off'; const secs = off ? 0 : Math.round(Number(first)); const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const here = () => fetch(`http://127.0.0.1:${PORT}/here`, { signal: AbortSignal.timeout(2000) }).then((r) => r.json()).catch(() => null);
const stop = (text) => { console.log(text); process.exit(1); };

if (!(secs >= 0 && secs <= 3600)) stop('Give the seconds before the restart, from 0 to 3600.');
const was = await here(); if (!was) stop('The city is closed, so there is nothing to restart.');
fs.writeFileSync(`${file}.new`, JSON.stringify({ secs, words, off, at: Date.now() })); fs.renameSync(`${file}.new`, file);
for (let i = 0; i < 40 && fs.existsSync(file); i++) await wait(250);
if (fs.existsSync(file)) { fs.rmSync(file, { force: true }); stop('The city did not pick it up. It was opened with an older version, or without the start file.'); }
if (off) { console.log('The restart is called off, if there was one.'); process.exit(0); }
console.log('The city picked it up.');
for (const end = Date.now() + secs * 1000 + 120000; Date.now() < end; await wait(500)) {
  const now = await here(); if (!now || now.run === was.run) continue;
  console.log({ new: 'The city is open again with the newest version.', same: 'The city is open again. There was nothing newer.', failed: 'The city is open again, but the newest version could not be fetched.', back: 'The newest version did not start, so the city went back to the one before it.' }[now.how] || 'The city is open again.'); process.exit(now.how === 'failed' || now.how === 'back' ? 1 : 0);
}
stop('The city did not come back in time. Look at its window. If the restart was called off, this is normal.');
