// What the jumping courses are made of: the platforms over the water, the things that move, and the gate on the beach.
import * as THREE from 'three';
import { Kit, sign, bothSides, free } from '../kit.js';
import { jointed } from '../loft.js';
import { fmt } from '../state.js';
import { KINDS, COLORS, START, BAR, W, D, GATE, HIGH, SITE_COST, clockTime, spotOf, slip, barTurn } from './course-rules.js';

const PI = Math.PI; const BED = -1.7; const WHITE = '#ffffff'; const INK = '#1b2747'; const lite = (c, n) => `#${new THREE.Color(c).lerp(new THREE.Color(WHITE), n).getHexString()}`; const dark = (c, n) => `#${new THREE.Color(c).lerp(new THREE.Color(INK), n).getHexString()}`;
const MOVES = new Set(['slide', 'shaky']); // these are drawn apart, so they can go somewhere

// The part people stand on, with its top at y = 0 and its middle at x, z = 0. `a` and `b` are its width and depth.
function top(k, p, a, b) {
  const c = COLORS[p.c] || COLORS[0]; const slab = (col, lid) => { k.box(a - 0.04, 0.44, b - 0.04, col, 0, -0.5, 0, { round: 0.14, seg: 1 }); k.box(a - 0.26, 0.08, b - 0.26, lid, 0, -0.08, 0); };
  if (p.k === 'start') { slab(WHITE, '#dfe8f7'); for (const s of [-1, 1]) k.box(0.5, 0.03, b - 0.5, s < 0 ? COLORS[0] : COLORS[3], s * (a / 2 - 0.55), 0, 0); } else if (p.k === 'step') { k.cyl(0.5, 0.42, 0.44, c, 0, -0.5, 0, { seg: 14 }); k.cyl(0.4, 0.4, 0.07, lite(c, 0.45), 0, -0.07, 0, { seg: 14 }); } else if (p.k === 'bounce') {
    slab(c, dark(c, 0.35)); k.cyl(0.78, 0.78, 0.05, INK, 0, -0.01, 0, { seg: 20 }); k.torus(0.8, 0.09, WHITE, 0, 0.03, 0, { r: [PI / 2, 0, 0], rows: 6, seg: 20 }); k.torus(0.42, 0.045, c, 0, 0.045, 0, { r: [PI / 2, 0, 0], rows: 5, seg: 16, g: 'neon' });
  } else if (p.k === 'slide') { slab(c, lite(c, 0.5)); const turn = p.r % 2 ? PI / 2 : 0; for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.3, 0.42, 3), WHITE, { p: [turn ? 0 : s * 0.5, 0.02, turn ? s * 0.5 : 0], r: [PI / 2, 0, turn ? (s > 0 ? PI : 0) + 0 : -s * PI / 2], s: [1, 1, 0.12] }); } else if (p.k === 'shaky') { for (let i = -1; i <= 1; i++) k.box(0.58, 0.32, b - 0.1, i ? c : lite(c, 0.4), i * 0.65, -0.34 - Math.abs(i) * 0.015, 0, { round: 0.07, seg: 1 }); for (const s of [-1, 1]) k.box(a - 0.3, 0.12, 0.2, '#8a5a33', 0, -0.44, s * 0.6); } else if (p.k === 'spin') {
    k.cyl(a / 2, a / 2 - 0.2, 0.46, c, 0, -0.5, 0, { seg: 30 }); k.cyl(a / 2 - 0.2, a / 2 - 0.2, 0.06, lite(c, 0.55), 0, -0.06, 0, { seg: 30 }); k.torus(a / 2 - 0.9, 0.05, WHITE, 0, 0, 0, { r: [PI / 2, 0, 0], rows: 4, seg: 28 }); k.cyl(0.3, 0.38, 0.8, INK, 0, 0, 0, { seg: 12 });
  } else if (p.k === 'rest') { slab(WHITE, lite(c, 0.35)); k.cyl(0.05, 0.05, 2.1, WHITE, a / 2 - 0.35, 0, b / 2 - 0.35, { seg: 8 }); k.add(new THREE.ConeGeometry(0.4, 1.05, 3), c, { p: [a / 2 - 0.88, 1.75, b / 2 - 0.35], r: [0, 0, PI / 2], s: [1, 1, 0.12] }); k.ball(0.09, '#ffc83d', a / 2 - 0.35, 2.15, b / 2 - 0.35, { seg: 8, rows: 6 }); } else if (p.k === 'finish') {
    k.box(a - 0.04, 0.44, b - 0.04, INK, 0, -0.5, 0, { round: 0.14, seg: 1 }); const n = 6; const s = (a - 0.24) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) k.box(s, 0.08, s, (i + j) % 2 ? INK : WHITE, (i - (n - 1) / 2) * s, -0.08, (j - (n - 1) / 2) * s);
    for (const e of [-1, 1]) { k.cyl(0.08, 0.08, 2.9, '#ffc83d', e * (a / 2 - 0.2), 0, b / 2 - 0.25, { seg: 8 }); k.ball(0.16, COLORS[e < 0 ? 0 : 3], e * (a / 2 - 0.2), 2.98, b / 2 - 0.25, { seg: 10, rows: 7 }); } for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) k.box((a - 0.5) / 9, 0.32, 0.07, (i + j) % 2 ? INK : WHITE, (i - 4) * ((a - 0.5) / 9), 2.05 + j * 0.32, b / 2 - 0.25);
  } else slab(c, lite(c, 0.4));
}
function drawBar(k) { const n = 7; const l = (BAR.long * 2) / n; for (let i = 0; i < n; i++) k.add(new THREE.CylinderGeometry(0.17, 0.17, l, 10), i % 2 ? WHITE : '#ff3b4e', { p: [(i - 3) * l, (BAR.low + BAR.high) / 2, 0], r: [0, 0, PI / 2] }); return k; }
// One piece by itself, for its picture.
export function pieceModel(kind) { const k = new Kit(); const p = { k: kind, x: 0, z: 0, y: 0, r: 0, c: { block: 3, step: 1, beam: 2, bounce: 4, slide: 0, shaky: 1, spin: 2, rest: 2, finish: 0 }[kind] }; const s = spotOf(p); top(k, p, s.a, s.b); const g = k.build(); if (kind === 'spin') { const b = drawBar(new Kit()).build(); b.rotation.y = 0.6; g.add(b); } return g; }

// Everything of one course. It is drawn again when the pieces change, and moved along every frame.
export class CourseView {
  constructor(site) { this.site = site; this.root = new THREE.Group(); this.root.position.set(site.x - W / 2, 0, 36); this.over = new THREE.Group(); this.root.add(this.over); this.moving = []; this.bars = []; }
  draw(pieces, empty) {
    [...this.over.children].forEach(free); this.moving = []; this.bars = []; this.pieces = pieces; const k = new Kit(); const still = new THREE.Group(); const list = [[still, k]]; const add = (kit, s, p) => { const o = new THREE.Group(); o.position.set(s.x, p.y, s.z); this.over.add(o); list.push([o, kit]); return o; }; const pole = (x, z, y, r = 0.13) => { let low = BED; for (const q of pieces) { const s = spotOf(q); if (q.y < y - 0.6 && q.y > low && !MOVES.has(q.k) && Math.abs(x - s.x) < s.a / 2 && Math.abs(z - s.z) < s.b / 2) low = q.y; } k.cyl(r, r, y - low, WHITE, x, low, z, { seg: 8 }); if (low === BED) k.torus(r + 0.1, 0.05, '#d5f3ff', x, -0.55, z, { r: [PI / 2, 0, 0], rows: 4, seg: 12, g: 'neon' }); };
    if (empty) { for (const [x, z] of [[1, 3], [W - 1, 3], [1, D - 8], [W - 1, D - 8], [W / 2, 6]]) { k.ball(0.42, x === W / 2 ? '#ffc83d' : '#ff5d47', x, -0.5, z, { seg: 12, rows: 8 }); k.cyl(0.05, 0.05, 1.3, WHITE, x, -0.3, z, { seg: 6 }); k.box(0.62, 0.36, 0.04, x === W / 2 ? '#ffc83d' : '#ff5d47', x + 0.32, 0.66, z); } this.over.add(k.build()); return; }
    const all = [START, ...pieces]; for (const p of all) {
      const s = spotOf(p); if (p.k === 'slide') { const l = KINDS.slide.far * 2 + 1; const t = p.r % 2; k.box(t ? 0.22 : l, 0.16, t ? l : 0.22, '#c3cfe4', s.x, p.y - 0.72, s.z); for (const e of [-1, 1]) pole(s.x + (t ? 0 : e * 3), s.z + (t ? e * 3 : 0), p.y - 0.6); } else if (p.k === 'beam') { for (const e of [-1, 1]) pole(s.x + (p.r % 2 ? e * 1.4 : 0), s.z + (p.r % 2 ? 0 : e * 1.4), p.y - 0.4); } else if (s.a > 2.5 && p.k !== 'spin') { for (const e of [-1, 1]) for (const f of [-1, 1]) pole(s.x + e * (s.a / 2 - 0.4), s.z + f * (s.b / 2 - 0.4), p.y - 0.4, 0.1); } else pole(s.x, s.z, p.y - (p.k === 'shaky' ? 0.9 : 0.4), p.k === 'spin' ? 0.34 : 0.13);
      if (p.k === 'shaky') { k.torus(0.3, 0.05, '#c3cfe4', s.x, p.y - 0.8, s.z, { r: [PI / 2, 0, 0], rows: 4, seg: 12 }); k.cyl(0.09, 0.09, 0.4, '#59617c', s.x, p.y - 0.9, s.z, { seg: 8 }); }
      if (MOVES.has(p.k)) { const q = new Kit(); top(q, p, s.a, s.b); const o = add(q, s, p); this.moving.push({ o, p, s, i: pieces.indexOf(p) }); continue; }
      k.at(s.x, p.y, s.z); top(k, p, s.a, s.b); k.at(); if (p.k === 'spin') this.bars.push(add(drawBar(new Kit()), s, p));
    }
    // the way up from the sand
    for (const [i, y] of [[0, 0.28], [1, 0.62]]) k.box(2.4, 0.2, 0.8, i ? WHITE : '#dfe8f7', W / 2, y, -1.7 + i * 0.85, { round: 0.06, seg: 1 }); for (const e of [-1, 1]) k.box(0.14, 1.1, 1.8, '#c3cfe4', W / 2 + e * 1, -0.6, -1.1);
    // Everything of a course is drawn in one go, also what moves.
    this.over.add(still); jointed(this.over, list, new THREE.Sphere(new THREE.Vector3(W / 2, HIGH / 2, D / 2), Math.hypot(W / 2 + 3, D / 2 + 3, HIGH / 2 + 4)));
  }
  // `fall(i)` says how far down a shaky piece is: under 0 it trembles.
  move(t, fall) {
    for (const m of this.moving) { const [u, v] = slip(m.p, t); m.o.position.x = m.s.x + u; m.o.position.z = m.s.z + v; if (m.p.k !== 'shaky') continue; const f = fall?.(m.i) || 0; m.o.position.y = m.p.y - Math.max(0, f); m.o.scale.setScalar(f < m.p.y + 1.5 ? 1 : 0); m.o.rotation.z = f < 0 ? Math.sin(t * 0.06) * 0.05 : f * 0.12; }
    const a = barTurn(t); for (const b of this.bars) b.rotation.y = a;
  }
  // The gate: whose course it is, what it costs, and the time to beat.
  gate(co) {
    const name = co ? (co.by ? `${co.name || 'Somebody'}'s course` : 'City course').toUpperCase() : 'BUILD A COURSE'; const line = !co ? `${fmt(SITE_COST)}, and it is yours` : co.build ? 'Being built' : !co.open ? 'Not open yet' : !co.price ? 'Free to try' : `${fmt(co.price)} to try`; const top = co?.best[0] ? `Best: ${co.best[0][1]}, ${clockTime(co.best[0][2])}` : ''; const key = [name, line, top].join('|'); if (key === this.key) return; this.key = key; if (this.front) free(this.front);
    const g = this.front = new THREE.Group(); g.position.set(W / 2, 0, GATE + 1.5 - 36); const k = new Kit(); const c = co ? (co.by ? '#ff5d47' : '#2e7bff') : '#22c58b'; for (const e of [-1, 1]) { k.box(0.26, 4.1, 0.26, WHITE, e * 1.95, -0.1, 0); k.ball(0.24, '#ffc83d', e * 1.95, 4.15, 0, { seg: 12, rows: 8 }); for (let i = 0; i < 3; i++) k.box(0.28, 0.4, 0.28, c, e * 1.95, 0.5 + i * 0.95, 0); } k.box(4.3, 1.06, 0.14, c, 0, 2.86, 0, { round: 0.06, seg: 1 }); k.box(3.5, 0.5, 0.1, WHITE, 0, 2.3, 0); if (top) k.box(3.5, 0.42, 0.1, INK, 0, 1.84, 0); g.add(k.build());
    const put = (text, w, h, y, o) => { const s = sign(text, { w, h, ...o }); s.geometry.translate(0, y, 0.085); g.add(bothSides(s)); }; put(name, 3.62, 0.86, 3.39, { bg: c }); put(line, 3.4, 0.44, 2.55, { bg: WHITE, fg: INK }); if (top) put(top, 3.4, 0.36, 2.05, { bg: INK }); this.root.add(g);
  }
}
