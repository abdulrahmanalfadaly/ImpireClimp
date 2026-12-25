// What a fire in the city is made of: flames, hydrants, buckets, helmets, the fire engine, the helicopter and the fire station.
import * as THREE from 'three';
import { Kit, mats } from '../kit.js';
import { shopFront, bench } from '../town.js';

const PI = Math.PI; const RED = '#ff3b30'; const GOLD = '#ffc83d'; const INK = '#1b2747'; const WHITE = '#ffffff'; const STEEL = '#8b93a8';

// One tongue of a flame, thick below and with a point on top. Its colours run from the foot to the tip.
export function tongue(colors, seg = 7) {
  const shape = [[0.02, 0], [0.3, 0.1], [0.4, 0.34], [0.33, 0.68], [0.18, 1.05], [0.07, 1.36], [0.001, 1.6]]; const g = new THREE.LatheGeometry(shape.map(([x, y]) => new THREE.Vector2(x, y)), seg); g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const p = g.attributes.position; const col = new Float32Array(p.count * 3); const l = colors.map((c) => new THREE.Color(c)); const c = new THREE.Color(); for (let i = 0; i < p.count; i++) { const u = (p.getY(i) / 1.6) * (l.length - 1); const n = Math.min(l.length - 2, Math.floor(u)); c.copy(l[n]).lerp(l[n + 1], u - n); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}
export const OUTER = ['#ffb21f', '#ff8a1c', '#ff5a1a', '#f0321c']; export const CORE = ['#fff6c9', '#ffe45c', '#ffc02e'];

export function hydrant(k, x, z) {
  k.cyl(0.36, 0.42, 0.14, '#b9271f', x, 0.12, z, { seg: 12 }); k.cyl(0.25, 0.28, 0.72, RED, x, 0.24, z, { seg: 12 }); k.cyl(0.31, 0.31, 0.09, '#b9271f', x, 0.9, z, { seg: 12 }); k.ball(0.25, RED, x, 0.98, z, { seg: 12, rows: 8, s: [1, 0.85, 1] }); k.cyl(0.07, 0.09, 0.13, GOLD, x, 1.17, z, { seg: 6 });
  k.cyl(0.11, 0.11, 0.84, GOLD, x, 0.62 - 0.42 + 0.02, z, { r: [0, 0, PI / 2], seg: 10 }); k.cyl(0.15, 0.15, 0.32, GOLD, x, 0.5, z + 0.24, { r: [PI / 2, 0, 0], seg: 10 });
}
export function makeBucket(full) {
  const k = new Kit(); k.cyl(0.24, 0.17, 0.32, RED, 0, 0, 0, { seg: 14 }); k.cyl(0.25, 0.25, 0.04, WHITE, 0, 0.3, 0, { seg: 14 }); k.torus(0.24, 0.016, STEEL, 0, 0.33, 0, { arc: PI, seg: 12, rows: 5 }); if (full) k.cyl(0.21, 0.21, 0.03, '#38b6ff', 0, 0.325, 0, { seg: 14 }); return k.build({ shadow: false });
}
// It sits on somebody's head, measured from their neck.
export function makeHelmet() {
  const k = new Kit(); k.add(new THREE.SphereGeometry(0.255, 16, 8, 0, PI * 2, 0, PI / 2), RED, { p: [0, 0.27, -0.01], s: [1, 0.95, 1.06] }); k.cyl(0.33, 0.35, 0.03, '#b9271f', 0, 0.255, -0.03, { seg: 18 }); k.box(0.05, 0.07, 0.44, GOLD, 0, 0.485, -0.01, { round: 0.02 }); k.box(0.15, 0.16, 0.035, GOLD, 0, 0.32, 0.262, { round: 0.015, r: [-0.16, 0, 0] }); k.box(0.07, 0.07, 0.02, RED, 0, 0.365, 0.28, { r: [-0.16, 0, 0] }); return k.build({ shadow: false });
}

const wheel = (k, x, z, r = 0.5) => { k.cyl(r, r, 0.36, '#20222b', x, r - 0.18, z, { r: [0, 0, PI / 2], seg: 16 }); k.cyl(r * 0.5, r * 0.5, 0.39, '#cfd6e4', x, r - 0.195, z, { r: [0, 0, PI / 2], seg: 12 }); };
export function fireEngine(k) {
  k.box(2.3, 0.35, 6.4, '#3b4260', 0, 0.45, 0, { round: 0.08 }); k.box(2.4, 1.75, 4.1, RED, 0, 0.75, -1.1, { round: 0.1 }); k.box(2.4, 2.05, 1.9, RED, 0, 0.75, 2.1, { round: 0.18 }); k.box(2.46, 0.22, 6.1, WHITE, 0, 1.32, 0, { round: 0.04 });
  k.box(2.06, 0.86, 0.1, '#7fb4d6', 0, 1.72, 3.04, { r: [-0.06, 0, 0] }); for (const s of [-1, 1]) { k.box(0.06, 0.74, 0.95, '#7fb4d6', s * 1.2, 1.76, 2.2); for (const z of [-2.5, -1.45, -0.4]) { k.box(0.06, 1.02, 0.9, '#dfe5ee', s * 1.2, 1.36 + 0.02, z, { round: 0.02 }); for (const y of [1.62, 1.86, 2.1]) k.box(0.02, 0.04, 0.8, STEEL, s * 1.24, y, z); } k.ball(0.17, '#fff6cf', s * 0.8, 1.02, 3.06, { g: 'neon', seg: 10, rows: 8 }); for (const z of [-2.2, 1.95]) wheel(k, s * 1.05, z); }
  k.box(2.4, 0.34, 0.24, '#dfe5ee', 0, 0.5, 3.18, { round: 0.06 }); k.box(1.5, 0.2, 0.5, INK, 0, 2.8, 2.05, { round: 0.06 }); for (const s of [-1, 1]) k.box(0.5, 0.24, 0.4, '#3aa0ff', s * 0.42, 2.84, 2.05, { g: 'neon', round: 0.08 });
  k.at(0, 2.66, -0.7, 0); for (const s of [-1, 1]) k.box(0.1, 0.14, 5.2, '#e8edf6', s * 0.42, 0.05, 0); for (let i = 0; i < 11; i++) k.box(0.8, 0.07, 0.08, '#e8edf6', 0, 0.08, -2.4 + i * 0.48); k.at(); k.cyl(0.36, 0.36, 0.5, '#e3b52f', -0.78, 2.4, -1.4, { r: [0, 0, PI / 2], seg: 14 });
}
// The helicopter: { root, spin(t) }. Its nose points to +z.
export function makeHeli() {
  const root = new THREE.Group(); const k = new Kit(); k.ball(1.05, RED, 0, 1.55, 0.2, { s: [1, 0.95, 1.5], seg: 18, rows: 12 }); k.ball(0.94, '#8fd0f2', 0, 1.62, 0.78, { s: [0.92, 0.84, 1.1], seg: 16, rows: 10 }); k.box(2.13, 0.2, 1.5, WHITE, 0, 1.36, -0.1, { round: 0.08 }); k.cyl(0.16, 0.36, 3.1, RED, 0, 1.75 - 1.55, -2.6, { r: [-PI / 2, 0, 0], seg: 10 }); k.box(0.12, 1.15, 0.7, WHITE, 0, 1.7, -4.1, { r: [-0.35, 0, 0], round: 0.04 }); k.box(1.3, 0.1, 0.42, RED, 0, 1.82, -3.7, { round: 0.04 }); k.cyl(0.15, 0.24, 0.5, INK, 0, 2.42, 0, { seg: 10 }); k.ball(0.13, '#3aa0ff', 0, 0.58, 0.6, { g: 'neon', seg: 8, rows: 6 });
  for (const s of [-1, 1]) { k.cyl(0.06, 0.06, 3, INK, s * 0.82, 0.12 - 1.44, 0.15, { r: [PI / 2, 0, 0], seg: 8 }); for (const z of [-0.6, 0.8]) k.cyl(0.05, 0.05, 0.75, INK, s * 0.68, 0.1, z, { r: [0, 0, s * 0.32], seg: 6 }); } root.add(k.build());
  const r = new Kit(); for (let i = 0; i < 2; i++) r.box(7.4, 0.05, 0.3, INK, 0, 0, 0, { r: [0, (i * PI) / 2, 0] }); for (let i = 0; i < 4; i++) r.box(0.5, 0.055, 0.31, GOLD, Math.cos((i * PI) / 2) * 3.5, 0, -Math.sin((i * PI) / 2) * 3.5, { r: [0, (i * PI) / 2, 0] }); const rotor = r.build({ shadow: false }); rotor.position.y = 2.94; root.add(rotor);
  const q = new Kit(); q.cyl(0.02, 0.02, 1.3, INK, 0, 0.5, 0, { seg: 5 }); q.cyl(0.75, 0.5, 0.9, GOLD, 0, -0.4, 0, { seg: 14 }); q.cyl(0.68, 0.68, 0.04, '#38b6ff', 0, 0.5, 0, { seg: 14 }); const tank = q.build({ shadow: false }); tank.position.y = -1.1; tank.visible = false; root.add(tank); return { root, rotor, tank };
}
// The station with its yard. `block` and `round` get what is solid.
export function station(g, { x, z }, block, round) {
  const k = new Kit(); k.box(20, 0.06, 18, '#d9dde6', x, 0.09, z); for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) k.box(2, 0.02, 2, '#cbd1dd', x - 9 + i * 2, 0.145, z - 8 + j * 2);
  const b = shopFront('FIRE STATION', { w: 18, d: 10, h: 7.6, c: '#ff5d47', aw: GOLD, roof: WHITE, floors: 2, more: (q) => { for (const s of [-1, 1]) { q.box(5.2, 3.15, 0.8, WHITE, s * 5.76, 0.05, 5.3, { round: 0.04 }); for (let i = 0; i < 4; i++) q.box(4.7, 0.05, 0.06, '#b9c2d0', s * 5.76, 0.55 + i * 0.62, 5.72); for (let i = 0; i < 4; i++) q.box(0.95, 0.42, 0.06, '#7fb4d6', s * 5.76 - 1.8 + i * 1.2, 1.86, 5.72); } q.box(3, 5, 3, '#ff5d47', -6, 7.6, -1.4, { round: 0.08 }); q.box(3.5, 0.5, 3.5, WHITE, -6, 12.6, -1.4); for (const s of [-1, 1]) q.window(0.7, 1.5, -6 + s * 0.62, 10.2, 0.12, { g: 'winA' }); q.ball(0.4, GOLD, -6, 13.5, -1.4, { g: 'shiny' }); } }); b.position.set(x, 0.1, z - 16); g.add(b); block(x, z - 16, 18, 10);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.box(0.34, 0.03, 1.1, i % 2 ? WHITE : RED, x - 5 + s * 2, 0.15, z - 7.6 + i * 1.6); k.at(x - 5, 0.12, z - 1.2, 0); fireEngine(k); k.at(); block(x - 5, z - 1.2, 2.7, 6.7);
  k.cyl(3.7, 3.7, 0.05, '#59617c', x + 5, 0.13, z - 1.6, { seg: 36 }); k.torus(3.2, 0.1, WHITE, x + 5, 0.17, z - 1.6, { r: [PI / 2, 0, 0], seg: 36, rows: 5 }); for (const [w, d, u] of [[0.42, 2.6, -0.75], [0.42, 2.6, 0.75], [1.3, 0.42, 0]]) k.box(w, 0.04, d, WHITE, x + 5 + u, 0.16, z - 1.6); round(x + 5, z - 1.6, 1.9);
  bench(k, x - 7.6, z + 7.2, PI); block(x - 7.6, z + 7.2, 2.3, 0.8); for (const [u, v] of [[8.8, 6.4], [8.8, -7.6], [-9, -7.6]]) { k.cyl(0.2, 0.3, 1.9, '#8a5a33', x + u, 0, z + v, { seg: 8 }); k.rock(1.35, '#4fb56a', x + u, 2.6, z + v, { detail: 1 }); round(x + u, z + v, 0.5); }
  for (const s of [-1, 1]) k.box(0.16, 2.5, 0.16, INK, x + 3.2 + s * 1.4, 0, z + 7.3); block(x + 3.2, z + 7.3, 3, 0.4); g.add(k.build());
}
// The picture on buttons: a flame with a full bucket next to it.
export function firePicture() {
  const g = new THREE.Group(); const put = (o, x, y, z, s, sy = s) => { o.position.set(x, y, z); o.scale.set(s, sy, s); g.add(o); }; const a = tongue(OUTER, 12); const b = tongue(CORE, 12); for (const [x, z, s, t] of [[0, 0, 1.15, 0], [-0.36, 0.05, 0.75, 0.16], [0.36, 0.02, 0.8, -0.16], [0.1, 0.3, 0.6, 0]]) { const m = new THREE.Mesh(a, mats.neon); m.rotation.z = t; put(m, x, 0, z, s); } put(new THREE.Mesh(b, mats.neon), -0.02, 0.02, 0.46, 0.62); const k = makeBucket(true); put(k, 0.62, 0, 0.72, 1.7); return g;
}
