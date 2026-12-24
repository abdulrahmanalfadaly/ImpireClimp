// Buildings and street things used by the newer areas. Everything has its front facing +z and stands on the ground.
import * as THREE from 'three';
import { Kit, sign } from './kit.js';

const PI = Math.PI;
// A building with an awning, a door, windows and its name on the front.
export function shopFront(name, { w = 14, d = 10, h = 6, c = '#ffb067', roof = '#1b2747', sg = '#1b2747', fg = '#ffffff', aw = '#ff5d47', floors = 1, more } = {}) {
  const k = new Kit(); k.box(w + 1, 0.16, d + 1.6, '#e3d6c0', 0, 0, 0.3); k.box(w, h, d, c, 0, 0, 0, { round: 0.12 }); k.box(w + 0.6, 0.6, d + 0.6, roof, 0, h, 0, { round: 0.1 }); k.box(w - 1.4, 0.35, d - 1.4, c, 0, h + 0.45, 0);
  k.box(3, 3, 0.14, '#ffffff', 0, 0, d / 2); for (const s of [-1, 1]) { k.box(1.16, 2.62, 0.12, '#2c3a5e', s * 0.62, 0.12, d / 2 + 0.06); k.window(0.74, 1.5, s * 0.62, 0.85, d / 2 + 0.1, { frame: false, g: 'winA' }); k.box(0.08, 0.44, 0.1, '#ffc83d', s * 0.18, 1.2, d / 2 + 0.16, { g: 'shiny' }); k.window(w * 0.22, 1.7, s * w * 0.32, 0.9, d / 2, { g: 'winA' }); k.box(w * 0.24, 0.34, 0.5, '#8a5a33', s * w * 0.32, 0.22, d / 2 + 0.34); for (let i = 0; i < 5; i++) k.ball(0.2, ['#ff5d47', '#ffc83d', '#ff7eb6'][i % 3], s * w * 0.32 + (i - 2) * w * 0.045, 0.66, d / 2 + 0.36, { seg: 8, rows: 6 }); }
  for (let f = 1; f < floors; f++) for (const s of [-1, 0, 1]) k.window(w * 0.17, 1.6, s * w * 0.31, 1.2 + f * 3.1, d / 2); for (const s of [-1, 1]) for (let f = 0; f < floors; f++) for (const z of [-0.25, 0.22]) k.box(0.1, 1.6, d * 0.2, '#7fb4d6', s * (w / 2 + 0.02), 1.1 + f * 3.1, z * d);
  const n = Math.round(w / 1.2); for (let i = 0; i < n; i++) k.box(w / n, 0.12, 1.9, i % 2 ? '#ffffff' : aw, -w / 2 + (i + 0.5) * (w / n), 3.35, d / 2 + 0.85, { r: [0.3, 0, 0] });
  more?.(k); const o = k.build(); const b = sign(name, { w: Math.min(w * 0.86, name.length * 0.85 + 1.6), h: 1.4, bg: sg, fg }); b.position.set(0, h - 0.95, d / 2 + 0.12); o.add(b); return o;
}
export function lamp(k, x, z) { k.cyl(0.24, 0.3, 0.3, '#1b2747', x, 0, z, { seg: 10 }); k.cyl(0.08, 0.1, 3.6, '#1b2747', x, 0.2, z, { seg: 8 }); k.ball(0.34, '#ffedb8', x, 4, z, { g: 'neon', seg: 12, rows: 9 }); k.cyl(0.02, 0.4, 0.26, '#1b2747', x, 4.2, z, { seg: 10 }); }
export function planter(k, x, z, c = '#ff7eb6') { k.box(2.2, 0.7, 1.1, '#ffffff', x, 0, z, { round: 0.08 }); k.box(1.9, 0.1, 0.8, '#5b3a29', x, 0.64, z); for (let i = 0; i < 6; i++) { k.ball(0.32, i % 2 ? '#3fa35b' : '#55bd72', x - 0.75 + i * 0.3, 0.9, z + (i % 2 ? 0.14 : -0.14), { seg: 8, rows: 6 }); k.ball(0.12, i % 3 ? c : '#ffc83d', x - 0.75 + i * 0.3, 1.2, z + (i % 2 ? 0.2 : -0.05), { seg: 7, rows: 5 }); } }
export function bench(k, x, z, turn = 0) { k.at(x, 0, z, turn); k.box(2.2, 0.12, 0.6, '#c98a4e', 0, 0.45, 0, { round: 0.04 }); k.box(2.2, 0.5, 0.1, '#c98a4e', 0, 0.68, -0.28, { r: [-0.15, 0, 0], round: 0.04 }); for (const s of [-1, 1]) k.box(0.12, 0.45, 0.55, '#1b2747', s * 0.85, 0, 0); k.at(); }
// Little flags on a line between two poles.
export function bunting(k, x0, x1, y, z) { const n = Math.round(Math.abs(x1 - x0) / 0.8); for (let i = 0; i <= n; i++) { const t = i / n; k.box(0.34, 0.34, 0.03, ['#ff5d47', '#ffc83d', '#2e9bff', '#22c58b', '#8b5cf6'][i % 5], x0 + (x1 - x0) * t, y - Math.sin(t * PI) * 0.7, z, { r: [0, 0, PI / 4] }); } }
// Shrinks or grows a model to a size and stands it on y = 0, in the middle.
export function fitted(o, size) { const b = new THREE.Box3().setFromObject(o); const s = b.getSize(new THREE.Vector3()); const c = b.getCenter(new THREE.Vector3()); const f = size / Math.max(s.x, s.y, s.z); const g = new THREE.Group(); o.position.set(o.position.x - c.x, o.position.y - b.min.y, o.position.z - c.z); g.add(o); g.scale.setScalar(f); g.userData.h = s.y * f; return g; }
