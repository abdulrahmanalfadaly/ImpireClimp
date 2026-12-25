// The food truck. The front points to +z and the window is on the +x side. It is made of parts, so the window can open, and the roof can come off while somebody cooks in it.
import * as THREE from 'three';
import { Fine, coarse, twoWay, boned, whole, drawTwice, loft, tube, shade, S, N } from './loft.js';
import { sign } from './kit.js';
import { wheel } from './rides.js';
import { COLORS, FOODS } from './net/truck-rules.js';

const PI = Math.PI; const CREAM = '#fff6e6'; const DARK = '#23262f'; const STEEL = '#c8d0de'; const GOLD = '#ffc83d'; const FRONT = [PI / 2, 0, 0]; const SIDE = [0, 0, PI / 2];
const MID = -0.68; const LEN = 3.66; // the kitchen, from the back to the cab
const BAR = 1.34; // how high the counter is
const HOLE = [-0.45, 2.96, 2.52]; // the window: its middle, how long it is and where it ends at the top

// The food on the roof, so everybody sees from far away what there is to eat.
const TOP = {
  arcade(k) { k.cyl(0.46, 0.4, 0.17, '#e0a050', 0, 0, 0, { seg: 22, keep: true }); k.cyl(0.5, 0.5, 0.1, '#6cc24a', 0, 0.17, 0, { seg: 12 }); k.cyl(0.47, 0.47, 0.14, '#6e3b22', 0, 0.27, 0, { seg: 22, keep: true }); k.box(0.76, 0.05, 0.76, '#ffc02e', 0, 0.41, 0, { r: [0, 0.6, 0] }); k.ball(0.49, '#e0a050', 0, 0.45, 0, { s: [1, 0.68, 1], keep: true }); for (let i = 0; i < 9; i++) k.ball(0.035, '#fff3d6', Math.cos(i * 2.4) * 0.26, 0.74 - (i % 2) * 0.02, Math.sin(i * 2.4) * 0.26, { s: [1.4, 0.7, 1] }); },
  lemon(k) { k.ball(0.42, '#ffe04d', 0, 0.42, 0, { s: [1.18, 0.95, 0.95], keep: true }); k.ball(0.11, '#ffd21f', 0.46, 0.42, 0); k.ball(0.09, '#ffd21f', -0.48, 0.42, 0); k.box(0.34, 0.05, 0.18, '#3fa35b', -0.14, 0.8, 0, { r: [0, 0.4, 0.3] }); },
  coffee(k) { k.cyl(0.4, 0.3, 0.78, '#ffffff', 0, 0, 0, { seg: 22, keep: true }); k.cyl(0.39, 0.345, 0.3, '#b97a45', 0, 0.24, 0, { seg: 22 }); k.cyl(0.43, 0.43, 0.09, '#5b3420', 0, 0.78, 0, { seg: 22 }); k.cyl(0.34, 0.38, 0.07, '#5b3420', 0, 0.87, 0, { seg: 22 }); },
};
// What stands in the kitchen, along the wall behind the cook.
const KITCHEN = {
  arcade(k) { k.box(0.5, 0.05, 1.3, DARK, -0.68, BAR, -0.9); for (const [z, c] of [[-1.3, '#6e3b22'], [-0.95, '#d99a4a'], [-0.6, '#6e3b22']]) k.cyl(0.13, 0.13, 0.05, c, -0.68, BAR + 0.05, z, { seg: 14 }); for (const [z, c] of [[0.15, '#ff3b30'], [0.32, '#ffc02e']]) { k.cyl(0.06, 0.07, 0.22, c, -0.7, BAR, z, { seg: 10 }); k.cyl(0.012, 0.03, 0.08, c, -0.7, BAR + 0.22, z, { seg: 8 }); } },
  lemon(k) { for (const [z, c] of [[-1.35, '#ffe04d'], [-0.8, '#ff8fb1'], [-0.25, '#a6e052']]) { k.cyl(0.2, 0.18, 0.42, c, -0.68, BAR + 0.06, z, { seg: 18, ...S }); k.cyl(0.215, 0.215, 0.05, STEEL, -0.68, BAR + 0.48, z, { seg: 18 }); k.cyl(0.19, 0.2, 0.06, STEEL, -0.68, BAR, z, { seg: 18 }); } for (let i = 0; i < 4; i++) k.ball(0.09, '#ffe04d', -0.72 + (i % 2) * 0.14, BAR + 0.08, 0.2 + Math.floor(i / 2) * 0.17, { s: [1.2, 1, 1] }); },
  coffee(k) { k.box(0.46, 0.5, 0.86, '#ff5d47', -0.68, BAR, -1, { round: 0.06, ...S }); k.box(0.3, 0.05, 0.7, STEEL, -0.5, BAR + 0.06, -1); for (const z of [-1.2, -0.8]) { k.cyl(0.05, 0.05, 0.1, DARK, -0.42, BAR + 0.28, z, { seg: 10 }); k.cyl(0.07, 0.05, 0.1, '#ffffff', -0.42, BAR + 0.1, z, { seg: 12 }); } for (let i = 0; i < 4; i++) k.cyl(0.075, 0.055, 0.12, '#ffffff', -0.7, BAR + i * 0.05, 0.1, { seg: 12 }); k.cyl(0.13, 0.13, 0.34, '#8a5a33', -0.7, BAR, 0.45, { seg: 14 }); },
};

function base(k, c) {
  const dark = shade(c, -0.28); const add = (x, y, z, w, h, d, col, o) => k.box(w, h, d, col, x, y, z, o);
  add(0, 0.3, 0, 1.9, 0.13, 4.9, DARK, { round: 0.03 }); add(0, 0.41, MID, 2.04, 0.04, LEN, '#d9cbb2'); for (let i = 0; i < 6; i++) add(0, 0.445, MID - 1.5 + i * 0.6, 1.9, 0.008, 0.02, '#b9a88a');
  // The walls up to the counter, with a stripe around them.
  for (const s of [-1, 1]) { add(s * 1.03, 0.36, MID, 0.08, BAR - 0.36, LEN, c, { round: 0.03, keep: true, ...S }); add(s * 1.075, 0.62, MID, 0.012, 0.16, LEN - 0.1, CREAM); add(s * 1.078, 0.56, MID, 0.01, 0.03, LEN - 0.1, GOLD); }
  add(0, 0.36, MID - LEN / 2, 2.08, BAR - 0.36, 0.08, c, { round: 0.03, keep: true, ...S }); add(0, 0.62, MID - LEN / 2 - 0.045, 1.9, 0.16, 0.012, CREAM); add(0.3, 0.42, MID - LEN / 2 - 0.05, 0.02, 0.86, 0.01, dark); add(-0.5, 0.42, MID - LEN / 2 - 0.05, 0.02, 0.86, 0.01, dark); add(0.2, 1, MID - LEN / 2 - 0.06, 0.04, 0.16, 0.04, STEEL);
  for (const s of [-1, 1]) { k.box(0.16, 0.14, 0.03, '#ff3b30', s * 0.85, 0.8, MID - LEN / 2 - 0.05, N); add(s * 0.85, 0.96, MID - LEN / 2 - 0.05, 0.16, 0.06, 0.03, '#ffb347'); } add(0, 0.24, MID - LEN / 2 - 0.1, 1.9, 0.13, 0.14, STEEL, { round: 0.04, keep: true, ...S });
  // The counter: a shelf outside for the people, a board inside for the cook, and one behind them.
  add(1.24, BAR, HOLE[0], 0.52, 0.055, HOLE[1] + 0.1, '#e8b877', { round: 0.02, keep: true }); for (const z of [-1.7, -0.45, 0.8]) k.add(tube([[1.06, BAR - 0.3, z], [1.42, BAR - 0.01, z]], 0.02, { seg: 1, sides: 5 }), STEEL); add(0.78, BAR - 0.02, HOLE[0], 0.44, 0.05, HOLE[1] + 0.1, STEEL, S); add(0.8, 0.45, HOLE[0], 0.38, BAR - 0.47, HOLE[1], '#e8e2d4'); add(-0.72, 0.45, MID, 0.56, BAR - 0.45, LEN - 0.12, '#e8e2d4'); add(-0.72, BAR - 0.04, MID, 0.6, 0.05, LEN - 0.12, STEEL, S); for (let i = 0; i < 4; i++) { add(-0.435, 0.55, MID - 1.3 + i * 0.86, 0.015, 0.62, 0.76, '#f6f1e6'); add(-0.42, 1, MID - 1.3 + i * 0.86, 0.02, 0.03, 0.2, DARK); }
  // Napkins, straws and a small flower for the people outside.
  add(1.36, BAR + 0.055, 0.86, 0.13, 0.1, 0.13, '#ffffff', { round: 0.02 }); k.cyl(0.05, 0.04, 0.13, GOLD, 1.36, BAR + 0.055, -1.84, { seg: 10 }); k.ball(0.055, '#ff7eb6', 1.36, BAR + 0.25, -1.84); k.cyl(0.01, 0.01, 0.08, '#3aaf5c', 1.36, BAR + 0.17, -1.84, { seg: 5 });
  // The cab: nose, doors, pillars, roof, and the seats inside.
  k.add(loft([[1.13, 1.0, 0.47], [1.25, 1.03, 0.5], [2.15, 1.02, 0.5], [2.38, 0.98, 0.44], [2.47, 0.86, 0.3]], { seg: 28, steps: 1, n: 5, foot: true }), c, { p: [0, 0.82, 0], r: FRONT, keep: true, ...S }); add(0, 0.42, 1.55, 1.6, 0.42, 0.9, DARK);
  for (const s of [-1, 1]) {
    add(s * 0.99, 1.24, 1.21, 0.1, 1.1, 0.12, c, { round: 0.02, keep: true, ...S }); k.add(tube([[s * 0.98, 1.24, 2.3], [s * 0.94, 2.3, 1.98]], 0.055, { seg: 1, sides: 6 }), c, { keep: true, ...S }); add(s * 1.035, 0.62, 1.7, 0.012, 0.16, 1.1, CREAM); add(s * 1.045, 1.1, 1.36, 0.03, 0.04, 0.16, STEEL, S); add(s * 1.04, 0.42, 1.22, 0.01, 0.82, 0.02, dark); add(s * 1.04, 0.42, 2.12, 0.01, 0.82, 0.02, dark);
    k.add(tube([[s * 1, 1.35, 2.16], [s * 1.2, 1.45, 2.2]], 0.02, { seg: 1, sides: 5 }), DARK); add(s * 1.23, 1.36, 2.2, 0.05, 0.3, 0.17, c, { round: 0.02, ...S }); add(s * 0.42, 0.72, 1.48, 0.56, 0.14, 0.5, '#6b3f2a', { round: 0.05 }); add(s * 0.42, 0.8, 1.23, 0.54, 0.62, 0.12, '#6b3f2a', { round: 0.05 });
    k.cyl(0.16, 0.16, 0.06, STEEL, s * 0.68, 0.79, 2.46, { r: FRONT, seg: 18, ...S }); k.cyl(0.125, 0.125, 0.07, '#fff6c9', s * 0.68, 0.79, 2.465, { r: FRONT, seg: 18, keep: true, ...N }); add(s * 0.86, 0.52, 2.44, 0.16, 0.08, 0.05, '#ffb347', N);
  }
  add(0, 2.3, 1.58, 2.04, 0.11, 0.98, c, { round: 0.05, keep: true, ...S }); add(0, 1.24, 2.27, 1.86, 0.06, 0.12, dark); add(0, 1.2, 2.02, 1.7, 0.1, 0.3, DARK, { round: 0.03 }); k.torus(0.2, 0.024, DARK, -0.42, 1.4, 1.88, { r: [-0.5, 0, 0], seg: 20 }); k.cyl(0.05, 0.05, 0.03, GOLD, -0.42, 1.39, 1.88, { r: [PI / 2 - 0.5, 0, 0], seg: 10 });
  for (let i = 0; i < 5; i++) add(0, 0.62 + i * 0.075, 2.5, 0.8, 0.035, 0.02, STEEL, S); add(0, 0.25, 2.5, 1.98, 0.17, 0.16, STEEL, { round: 0.05, keep: true, ...S }); add(0, 0.28, 2.59, 0.42, 0.12, 0.012, '#ffffff');
  for (const x of [-0.92, 0.92]) for (const z of [-1.55, 1.62]) { wheel(k, x, 0.36, z, 0.36, 0.24, STEEL, 5); k.torus(0.42, 0.04, dark, x * 1.1, 0.37, z, { r: [0, PI / 2, 0], arc: PI, seg: 16, rows: 5 }); }
}
// The window when it is closed: a shutter.
function shutter(k, c) { const h = HOLE[2] - BAR; k.box(0.06, h, HOLE[1], shade(c, -0.1), 1.03, BAR, HOLE[0], { keep: true }); for (let i = 0; i < 6; i++) k.box(0.02, 0.02, HOLE[1] - 0.1, shade(c, -0.3), 1.065, BAR + 0.12 + i * 0.155, HOLE[0]); k.box(0.05, 0.05, 0.4, STEEL, 1.08, BAR + 0.08, HOLE[0]); }
// Everything above the counter that is in the way of seeing the cook: walls, roof, sign and awning.
function upper(k, c, food) {
  const end = MID - LEN / 2; const h = 2.72 - BAR; k.box(0.08, h, LEN, c, -1.03, BAR, MID, { round: 0.03, keep: true, ...S }); k.box(2.08, h, 0.08, c, 0, BAR, end, { round: 0.03, keep: true, ...S }); k.box(2.08, 2.72 - 2.3, 0.08, c, 0, 2.3, MID + LEN / 2, { keep: true, ...S }); k.box(0.7, 0.62, 0.02, '#8cc6e4', 0, 1.62, end - 0.045, S);
  k.box(0.08, 2.72 - HOLE[2], LEN, c, 1.03, HOLE[2], MID, { round: 0.03, keep: true, ...S }); for (const [z, w] of [[-2.23, 0.6], [1.1, 0.14]]) k.box(0.08, h, w, c, 1.03, BAR, z, { round: 0.02, keep: true, ...S });
  k.box(2.24, 0.12, LEN + 0.16, CREAM, 0, 2.7, MID, { round: 0.05, keep: true }); k.box(0.5, 0.2, 0.5, STEEL, -0.5, 2.82, -1.9, { round: 0.04 }); k.cyl(0.13, 0.13, 0.26, STEEL, -0.55, 2.82, -1, { seg: 14 }); k.cyl(0.2, 0.2, 0.06, STEEL, -0.55, 3.08, -1, { seg: 14 });
  k.box(0.1, 0.8, 3.16, CREAM, 0.86, 2.82, HOLE[0] - 0.2, { round: 0.04, keep: true }); for (let i = 0; i < 9; i++) k.ball(0.055, '#ffe9a8', 0.93, 3.62, HOLE[0] - 1.72 + i * 0.38, { seg: 8, rows: 6, ...N }); k.put([0, 2.4, 1.6], (q) => TOP[food](q), { s: 0.92 });
}
// The awning that is out while the window is open, and a board with the price.
function awning(k, c) { const n = 9; const w = HOLE[1] / n + 0.02; for (let i = 0; i < n; i++) { const z = HOLE[0] - HOLE[1] / 2 + (i + 0.5) * (HOLE[1] / n); const q = i % 2 ? CREAM : c; k.box(1.05, 0.05, w, q, 1.53, 2.4, z, { r: [0, 0, -0.2], keep: true }); k.cyl(w / 2, w / 2, 0.045, q, 2.02, 2.28, z, { r: SIDE, seg: 12 }); } for (const z of [HOLE[0] - 1.4, HOLE[0] + 1.4]) k.add(tube([[1.06, 1.95, z], [1.95, 2.3, z]], 0.018, { seg: 1, sides: 5 }), STEEL); }

export const makeFood = (food) => drawTwice(0.02, TOP[food]);
const title = (t) => (t.name || FOODS[t.food][0]).toUpperCase();
// `street` is for the ones in the city, which are drawn in one go.
export const makeTruck = (look, street = false) => whole(truckSteps(look, street));
export function* truckSteps(look, street = true) {
  const t = { color: 'teal', food: 'arcade', name: '', ...look }; const c = (COLORS[t.color] || COLORS.teal)[1]; const o = new THREE.Group(); const draw = { base: (k) => { base(k, c); KITCHEN[t.food](k); }, shut: (k) => shutter(k, c), top: (k) => upper(k, c, t.food), awning: (k) => awning(k, c) }; const parts = {}; const near = {}; const far = {};
  for (const q in draw) { draw[q](near[q] = new Fine()); yield; coarse(0.05, () => draw[q](far[q] = new Fine())); yield; o.add(parts[q] = street ? new THREE.Group() : twoWay(near[q], far[q])); } if (street) { boned(o, parts, near, far, [1.7, 4.2]); yield; }
  for (const [x, y, w, h, bg, turn] of [[0.916, 3.22, 3.0, 0.64, null, PI / 2], [-1.078, 1.95, 3.1, 0.62, null, -PI / 2]]) { const s = sign(title(t), { w, h, bg, fg: x > 0 ? (t.color === 'yellow' ? '#c9731f' : shade(c, -0.15)) : '#ffffff' }); s.position.set(x, y, HOLE[0] - (x > 0 ? 0.2 : 0.23)); s.rotation.y = turn; parts.top.add(s); }
  o.userData.parts = parts; showTruck(o, {}); return o;
}
// Opens or closes the window, and takes the top off for the one who cooks.
export function showTruck(o, { open = false, cut = false }) { const p = o?.userData.parts; if (!p) return; const on = (g, v) => { g.visible = v; g.scale.setScalar(v ? 1 : 0); }; on(p.shut, !open); on(p.awning, open && !cut); on(p.top, !cut); }
