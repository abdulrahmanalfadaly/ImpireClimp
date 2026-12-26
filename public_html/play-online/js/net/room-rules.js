// Being inside a home together: where you can sit, what you can use, and where you can walk. Used by the server and by the browser.
import { FURNITURE } from '../content.js';

const PI = Math.PI;
export const ROOM_MAX = 12; // people in one room at the same time
export const BELL_WAIT = 20e3; // the same guest rings the doorbell at most this often
export const BODY = 0.26; // how much room somebody needs around them, in metres
export const CHANNELS = 4; // what is on TV: the game, fish, the city news and a dance show
const around = (n, r, y, pose) => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + PI / 4; return [Math.sin(a) * r, y, Math.cos(a) * r, a + PI, pose]; });
// What things are for. `seats` are places for one person each: sideways, up and forward from the middle of the thing, which way they look, and what they do there.
// `many` is how many ways a thing can be switched, and everybody in the room sees the same. `once` just happens when somebody does it.
export const USES = {
  mattress: { say: 'Lie down', seats: [[0, 0.4, 0.92, 0, 'lie']] },
  bed: { say: 'Lie down', seats: [[-0.42, 0.84, 0.86, 0, 'lie'], [0.42, 0.84, 0.86, 0, 'lie']] },
  sofa: { say: 'Sit down', seats: [[-0.55, 0.2, 0.26, 0, 'sit'], [0.55, 0.2, 0.26, 0, 'sit']] },
  guests: { say: 'Sit down', seats: [[-0.86, 0.06, 0, PI / 2, 'sit'], [0.86, 0.06, 0, -PI / 2, 'sit']] },
  hay: { say: 'Sit down', seats: [[-0.45, 0.04, 0.12, 0, 'sit'], [0.45, 0.04, 0.12, 0, 'sit']] },
  beanbag: { say: 'Sit down', seats: [[0, 0.02, 0.12, 0, 'sit']] },
  desk: { say: 'Sit at the desk', seats: [[0, 0.1, 0.5, PI, 'type']] },
  setup: { say: 'Play a game', seats: [[0.1, 0.12, 0.56, PI, 'type']] },
  drums: { say: 'Play the drums', seats: [[0, 0.16, 0.74, PI, 'drum']], plays: 'drums' },
  piano: { say: 'Play the piano', seats: [[0, 0.13, 1.26, PI, 'keys']], plays: 'piano' },
  hottub: { say: 'Get in', seats: around(4, 0.78, 0, 'soak') },
  cabinet: { say: 'Play', seats: [[0, 0, 0.86, PI, 'game']] },
  pinball: { say: 'Play', seats: [[0, 0, 1.2, PI, 'game']] },
  scope: { say: 'Look at the stars', seats: [[0, 0, -0.72, 0, 'look']] },
  tv: { say: 'Change the channel', many: CHANNELS },
  jukebox: { say: 'Turn on the music', off: 'Turn off the music', many: 2 },
  robot: { say: 'Talk to the robot', once: true },
  tank: { say: 'Feed the fish', once: true },
  gumball: { say: 'Get a gumball', once: true },
  globe: { say: 'Shake it', once: true },
  musicbox: { say: 'Wind it up', once: true },
  cake: { say: 'Blow out the candles', once: true },
};
export const NOTES = { piano: 8, drums: 6 }; // keys to play on
const inside = (a, b) => a > b[0] && a < b[1];

// Where a thing stands: its middle, counted from the middle of the room, and how much floor it covers.
export const spotOf = (it, n, m = n) => { const [w, d] = FURNITURE[it.id].size; const [a, b] = it.r % 2 ? [d, w] : [w, d]; return { x: it.x + a / 2 - n / 2, z: it.z + b / 2 - m / 2, a, b }; };
// One seat in the room, turned along with the thing it belongs to.
export function seatAt(it, k, n) { const s = USES[it.id]?.seats?.[k]; if (!s) return null; const p = spotOf(it, n); const t = -it.r * (PI / 2); const c = Math.cos(t); const q = Math.sin(t); return { x: p.x + s[0] * c + s[2] * q, y: s[1], z: p.z - s[0] * q + s[2] * c, f: t + s[3], pose: s[4] }; }
export const seatsIn = (items) => items.flatMap((it, i) => (USES[it.id]?.seats || []).map((_, k) => [i, k]));
export const same = (a, b) => !!a && !!b && a.id === b.id && a.x === b.x && a.z === b.z && a.r === b.r;
export const keyOf = (it) => `${it.id}/${it.x}/${it.z}`; // what a switched thing is called, so it forgets when it is moved away

// ---- walking. `solid` are squares of the building itself, as [x, z, wide, deep]. `floor` knows which spots are free, and finds the way around the furniture. ----
export class Floor {
  constructor(items, n, solid = []) { this.n = n; this.boxes = items.filter((it) => !FURNITURE[it.id].flat).map((it) => { const p = spotOf(it, n); const a = p.a / 2 - 0.06; const b = p.b / 2 - 0.06; return [[p.x - a, p.x + a], [p.z - b, p.z + b]]; }); for (const [x, z, w, d] of solid) this.boxes.push([[x - n / 2, x + w - n / 2], [z - n / 2, z + d - n / 2]]); }
  free(x, z, r = BODY) { const h = this.n / 2 - r; return Math.abs(x) <= h && Math.abs(z) <= h && !this.boxes.some(([bx, bz]) => inside(x, [bx[0] - r, bx[1] + r]) && inside(z, [bz[0] - r, bz[1] + r])); }
  // Whether you can walk straight from one spot to the other.
  clear(x0, z0, x1, z1) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.12)); for (let i = 1; i <= n; i++) if (!this.free(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false; return true; }
  // The free spots of a fine grid, once.
  get grid() { if (this.g) return this.g; const w = this.n * 4 + 1; const at = (i) => i / 4 - this.n / 2; const ok = new Uint8Array(w * w); for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) ok[i * w + j] = this.free(at(i), at(j)) ? 1 : 0; return (this.g = { w, at, ok }); }
  // The free spot that is closest to a place, or null when the room is full.
  nearest(x, z, seen = null) { const { w, at, ok } = this.grid; let best = null; let bd = 1e9; for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) { const q = i * w + j; if (!ok[q] || (seen && seen[q] < 0)) continue; const d = Math.hypot(at(i) - x, at(j) - z); if (d < bd) { bd = d; best = { x: at(i), z: at(j), q, d }; } } return best; }
  // The way to the reachable spot that is closest to where you want to be.
  route(x0, z0, x1, z1) {
    if (this.free(x1, z1) && this.clear(x0, z0, x1, z1)) return [[x1, z1]]; const a = this.nearest(x0, z0); if (!a) return []; const { w, at, ok } = this.grid; const from = new Int32Array(w * w).fill(-1); from[a.q] = a.q; let list = [a.q];
    while (list.length) { const next = []; for (const q of list) { const i = Math.floor(q / w); const j = q % w; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + di; const v = j + dj; if (u < 0 || v < 0 || u >= w || v >= w) continue; const p = u * w + v; if (!ok[p] || from[p] >= 0 || (di && dj && !(ok[i * w + v] && ok[u * w + j]))) continue; from[p] = q; next.push(p); } } list = next; }
    const end = this.nearest(x1, z1, from); const back = []; for (let q = end.q; q !== a.q; q = from[q]) back.unshift([at(Math.floor(q / w)), at(q % w)]); if (this.free(x1, z1) && this.clear(end.x, end.z, x1, z1)) back.push([x1, z1]);
    // Corners that are not needed are left out, so nobody walks in little steps.
    const out = []; let [px, pz] = [x0, z0]; for (let i = 0; i < back.length;) { let k = back.length - 1; while (k > i && !this.clear(px, pz, ...back[k])) k--; [px, pz] = back[k]; out.push(back[k]); i = k + 1; } return out;
  }
  // One step, sliding along whatever is in the way.
  step(x, z, dx, dz) { if (!this.free(x, z)) { const q = this.nearest(x, z); return q ? [x + (q.x - x) * 0.3, z + (q.z - z) * 0.3] : [x, z]; } if (this.free(x + dx, z + dz)) return [x + dx, z + dz]; if (this.free(x + dx, z)) return [x + dx, z]; if (this.free(x, z + dz)) return [x, z + dz]; return [x, z]; }
}
// Where you stand when you come in: the free spot nearest to the front corner, not on top of somebody else.
export function entry(items, n, people = [], solid = []) { const f = new Floor(items, n, solid); const h = n / 2 - 1.4; for (let i = 0; i < 8; i++) { const q = f.nearest(h - i * 0.8, h - ((i * 3) % 4) * 0.7); if (q && !people.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 0.6)) return [q.x, q.z]; } const q = f.nearest(h, h); return q ? [q.x, q.z] : [h, h]; }
