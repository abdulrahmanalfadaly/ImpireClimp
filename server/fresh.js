// Notices when the game's files changed while the city is open, so open pages can load the new version by themselves.
// When a file that the city itself uses changed too, it stays quiet: a new page does not fit an old city. A restart loads both.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const stamp = async (file) => { try { const s = await fs.promises.stat(file); return `${s.size}-${s.mtimeMs}`; } catch { return 'gone'; } };
// Every file that one file loads, and what those load.
export function loads(first) {
  const all = new Set(); const look = (file) => { if (all.has(file)) return; let text; try { text = fs.readFileSync(file, 'utf8'); } catch { return; } all.add(file); for (const m of text.matchAll(/(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+)'/g)) look(path.resolve(path.dirname(file), m[1])); };
  look(first); return [...all];
}
export class Fresh {
  // web: the folder with the game's files. main: the file the city was started from. tell(build) is called when there is a new version to load.
  constructor({ web, main, tell }) { Object.assign(this, { web, tell, used: loads(main), build: null, last: null, busy: false }); }
  async start(every = 1500) { this.build = this.last = await this.scan(); this.first = await this.code(); this.timer = setInterval(() => this.look().catch((e) => console.error('Could not look for new files', e)), every); this.timer.unref(); return this; }
  code() { return Promise.all(this.used.map(stamp)).then((l) => l.join()); }
  async scan() { const files = (await fs.promises.readdir(this.web, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name)).sort(); const h = createHash('sha256'); (await Promise.all(files.map(stamp))).forEach((s, i) => h.update(`${files[i]} ${s}\n`)); return h.digest('hex').slice(0, 12); }
  // Files arrive one after the other, so a change only counts once two looks in a row saw the same.
  async look() { if (this.busy) return; this.busy = true; try { const now = await this.scan(); const calm = now === this.last; this.last = now; if (calm && now !== this.build && await this.code() === this.first) { this.build = now; this.tell(now); } } finally { this.busy = false; } }
}
