// The server window as a real terminal: buttons to click, and commands to type or pick.
//   node server/terminal.js
// The city does not run in here, so closing the terminal closes nothing. All it does is talk to window.js, like the window does.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { isatty } from 'node:tty';
import { fileURLToPath } from 'node:url';

const AGAIN = 75; const main = path.join(path.dirname(fileURLToPath(import.meta.url)), 'terminal/main.js'); let code;
if (!isatty(0) || !isatty(1)) { console.error('This only works in a terminal.'); process.exit(1); }
// When an update changes the terminal itself, it starts again in the same place.
do { const r = spawnSync(process.execPath, [main], { stdio: 'inherit' }); code = r.status ?? 1; } while (code === AGAIN);
process.exit(code);
