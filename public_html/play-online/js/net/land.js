// The ground plan of the whole city: streets, pavements, areas, and the way from one place to another. There are no graphics in here.
// Every rectangle is [x0, z0, x1, z1]. North is towards smaller z.
export const ROADS = [
  [-163, -5, 163, 5], [-4, -37.5, 4, -5], [-116, -100, -108, 23], [108, -112, 116, 23], [-163, -68, 163, -60], [-163, -35.5, -116, -28.5], [-108, -35.5, -80, -28.5],
];
export const onRoad = (x, z) => ROADS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
// Leaves out the parts of rectangle `r` that lie under any of `holes`.
export function cut(r, holes) {
  let out = [r]; for (const [a, b, c, d] of holes) out = out.flatMap(([x0, z0, x1, z1]) => { if (a >= x1 || c <= x0 || b >= z1 || d <= z0) return [[x0, z0, x1, z1]]; const m0 = Math.max(z0, b); const m1 = Math.min(z1, d); return [[x0, z0, x1, b], [x0, d, x1, z1], [x0, m0, a, m1], [c, m0, x1, m1]].filter((q) => q[2] - q[0] > 0.01 && q[3] - q[1] > 0.01); }); return out;
}
const W = 2.6; const PLAZA = [-37, -112, 37, -70.6];
// Pavements run along both sides of the streets outside the old centre, which has its own.
export const WALKS = [...[[-163, -5, -79, 5], [79, -5, 163, 5], ...ROADS.slice(2)].map(([a, b, c, d]) => [a - W, b - W, c + W, d + W]), [-163, 23, -79, 27], [79, 23, 163, 27], [-14, -58, -8, -36], [8, -58, 14, -36], [-14, -59, 14, -51]].flatMap((r) => cut(r, ROADS));
const solid = [...ROADS, ...WALKS, PLAZA];
// Lawns and floors of the new areas, with the colour each one has.
export const GROUND = [[[-163, -125, -79, 23], '#93d877'], [[79, -125, 163, 23], '#93d877'], [[-79, -125, 79, -57.4], '#93d877']].flatMap(([r, c]) => cut(r, solid).map((q) => [q, c]));
export const SQUARE = PLAZA;
export const BOUNDS = { x0: -162, x1: 160.5, z0: -124, z1: 33 };
// How the phone's map cuts the city up. Each one is what the map shows: x, z, width, height.
export const VIEWS = { city: ['Downtown', [-78, -56, 154, 108]], square: ['Market Square', [-42, -124, 84, 62]], homes: ['Homes', [-163, -97, 90, 130]], park: ['Fun Park', [105, -60, 60, 96]], work: ['Work Town', [42, -112, 122, 54]], sea: ['Harbor', [-125, 20, 270, 130]] };

// Finds a way on foot. The city is cut into squares, and pavements are liked better than roads.
export class Paths {
  constructor(blocks, rounds, b = BOUNDS, s = 1.25) {
    Object.assign(this, { b, s, w: Math.ceil((b.x1 - b.x0) / s) + 1, h: Math.ceil((b.z1 - b.z0) / s) + 1 }); this.cost = new Uint8Array(this.w * this.h); const r = 0.62;
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.cost[j * this.w + i] = onRoad(b.x0 + i * s, b.z0 + j * s) ? 15 : 10;
    const mark = (x0, z0, x1, z1, hit) => { for (let j = Math.max(0, Math.ceil((z0 - b.z0) / s)); j <= Math.min(this.h - 1, Math.floor((z1 - b.z0) / s)); j++) for (let i = Math.max(0, Math.ceil((x0 - b.x0) / s)); i <= Math.min(this.w - 1, Math.floor((x1 - b.x0) / s)); i++) if (!hit || hit(b.x0 + i * s, b.z0 + j * s)) this.cost[j * this.w + i] = 0; };
    for (const [x0, z0, x1, z1] of blocks) mark(x0 - r, z1 - r, x1 + r, z0 + r); for (const [x, z, q] of rounds) mark(x - q - r, z - q - r, x + q + r, z + q + r, (a, c) => Math.hypot(a - x, c - z) < q + r);
  }
  cell(x, z) { return [Math.max(0, Math.min(this.w - 1, Math.round((x - this.b.x0) / this.s))), Math.max(0, Math.min(this.h - 1, Math.round((z - this.b.z0) / this.s)))]; }
  // The closest square you can stand on.
  free(x, z) { const [i, j] = this.cell(x, z); for (let r = 0; r < 14; r++) { let best = -1; let bd = 1e9; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r || i + a < 0 || i + a >= this.w || j + b < 0 || j + b >= this.h) continue; const k = (j + b) * this.w + i + a; const d = Math.hypot(this.b.x0 + (i + a) * this.s - x, this.b.z0 + (j + b) * this.s - z); if (this.cost[k] && d < bd) { bd = d; best = k; } } if (best >= 0) return best; } return -1; }
  at(k) { return [this.b.x0 + (k % this.w) * this.s, this.b.z0 + Math.floor(k / this.w) * this.s]; }
  // Whether you can walk in a straight line without bumping into something or stepping off the pavement you were on.
  clear(p, q) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); const n = Math.ceil(d / 0.6); let road = 0; for (let i = 0; i <= n; i++) { const [a, b] = this.cell(p[0] + ((q[0] - p[0]) * i) / n, p[1] + ((q[1] - p[1]) * i) / n); const c = this.cost[b * this.w + a]; if (!c) return false; if (c > 10) road++; } return road * 0.6 < 14; }
  find(x0, z0, x1, z1) {
    const from = this.free(x0, z0); const to = this.free(x1, z1); if (from < 0 || to < 0) return [[x1, z1]]; const { w, h } = this; const g = new Float64Array(w * h).fill(Infinity); const came = new Int32Array(w * h).fill(-1); const tx = to % w; const tz = Math.floor(to / w); const guess = (k) => { const dx = Math.abs((k % w) - tx); const dz = Math.abs(Math.floor(k / w) - tz); return 10 * (dx + dz) - 5.8 * Math.min(dx, dz); };
    const heap = []; const push = (k, f) => { let i = heap.push([f, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }; const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; const l = 2 * i + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (l + 1 < heap.length && heap[l + 1][0] < heap[m][0]) m = l + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    g[from] = 0; push(from, guess(from)); let near = from; let nd = guess(from); const done = new Uint8Array(w * h);
    while (heap.length) {
      const [, k] = pop(); if (done[k]) continue; done[k] = 1; if (k === to) { near = to; break; } const q = guess(k); if (q < nd) { nd = q; near = k; } const i = k % w; const j = (k - i) / w;
      for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if ((!a && !b) || i + a < 0 || i + a >= w || j + b < 0 || j + b >= h) continue; const m = (j + b) * w + i + a; const c = this.cost[m]; if (!c || done[m] || (a && b && (!this.cost[j * w + i + a] || !this.cost[(j + b) * w + i]))) continue; const n = g[k] + (a && b ? 1.42 : 1) * c; if (n < g[m]) { g[m] = n; came[m] = k; push(m, n + guess(m)); } }
    }
    const raw = []; for (let k = near; k >= 0; k = came[k]) raw.push(this.at(k)); raw.reverse(); raw[0] = [x0, z0]; const out = []; let i = 0; while (i < raw.length - 1) { let j = Math.min(raw.length - 1, i + 60); while (j > i + 1 && !this.clear(raw[i], raw[j])) j--; out.push(raw[j]); i = j; } if (near === to && Math.hypot(...[this.at(to)[0] - x1, this.at(to)[1] - z1]) < 3) { if (out.length) out.pop(); out.push([x1, z1]); } return out.length ? out : [[x1, z1]];
  }
}
