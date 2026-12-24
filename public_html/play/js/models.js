import * as THREE from 'three';
import { Kit, sign, mats, cards } from './kit.js';
import { buildPerson, animate } from './people.js';
import { wear } from './pets.js';

const PI = Math.PI;
const GOLD = '#d9a93a';
const NAVY = '#1f2a3d';

// ---------- people ----------
export const SKINS = ['#efc5a6', '#d9a27c', '#b67c55', '#8a5a3c', '#5e3b29'];
export const SHIRTS = ['#a8332e', '#d0952f', '#35694d', '#2f5c91', '#4a3f6b', '#d8d4cb'];
export const HAIRS = ['short', 'long', 'curly', 'cap', 'hijab'];
export const LOOKS = [
  { skin: 1, shirt: '#b8687c', hair: 'long', hairColor: '#3a2417' },
  { skin: 2, shirt: '#c99a4a', hair: 'hijab', hairColor: '#2f6f70', long: true },
  { skin: 0, shirt: '#3f6ea3', hair: 'short', hairColor: '#a87a3c' },
  { skin: 3, shirt: '#dcd8cf', hair: 'curly', hairColor: '#20140e' },
  { skin: 4, shirt: '#3c7257', hair: 'short', hairColor: '#17100c', long: true },
  { skin: 3, shirt: '#5a4a80', hair: 'long', hairColor: '#20140e' },
  { skin: 0, shirt: '#3a3f4a', hair: 'cap', hairColor: '#8e2f2a' },
  { skin: 1, shirt: '#2f6472', hair: 'curly', hairColor: '#6a4123', build: 'f', long: true },
];
const TROUSERS = ['#2c3850', '#3b3a3c', '#6f6656', '#40526e', '#4a4238'];

// `look` is what the player chose: skin, hair, hair colour and shirt. Everything else has a sensible default.
export function makePerson({ skin = 1, shirt = '#a8332e', hair = 'short', hairColor = '#3a2417', pants, shoes = '#d9d6cf', extras = [], build, long, lod = 'hi' } = {}) {
  const hat = extras.some((e) => ['beanie', 'helmet', 'crown', 'phones', 'flower'].includes(e)); const covered = hat && ['short', 'curly', 'cap'].includes(hair) && !(hair !== 'cap' && (extras.includes('phones') || extras.includes('flower') || extras.includes('crown')));
  const light = new THREE.Color(hairColor).getHSL({}).l > 0.3 && !['cap', 'hijab'].includes(hair); const n = (skin * 3 + hair.length + parseInt(String(shirt).slice(1, 3), 16)) % TROUSERS.length;
  const person = buildPerson({ build: build || (hair === 'long' || hair === 'hijab' ? 'f' : 'm'), lod, skin: SKINS[skin] || skin, shirt, hair: covered ? 'under' : hair, hairColor: covered && hair === 'cap' ? '#2a1a12' : hairColor, under: '#21150e', pants: pants || TROUSERS[n], shoes, sole: '#e6e3dc', long: long ?? hair === 'hijab', denim: n === 0 || n === 3, iris: light ? '#46708c' : skin < 2 ? '#5a3d24' : '#3a2415' });
  if (extras.length) wear(person, extras, hair === 'hijab' || hair === 'long' ? 1.1 : covered ? 1 : 1.07);
  return person;
}
export const posePerson = animate;
// Head and shoulders, for the small pictures in the menus.
export function bust(look) { const p = makePerson(look); animate(p, 1, 0); p.userData.frame = new THREE.Box3(new THREE.Vector3(-0.19, 1.40, -0.16), new THREE.Vector3(0.19, 1.80, 0.16)); return p; }

// ---------- rides ----------
const wheel = (k, x, y, z, r, w, spokes = 5, rim = '#c9ccd1') => {
  const s = Math.sign(x) || 1; k.torus(r - w * 0.3, w * 0.36, '#22242e', x, y, z, { r: [0, PI / 2, 0], seg: 26, rows: 10, s: [1, 1, 1.35], shade: false }); k.cyl(r * 0.74, r * 0.74, w * 0.5, '#26282d', x, y - w * 0.25, z, { r: [0, 0, PI / 2], seg: 22, shade: false });
  k.torus(r * 0.70, r * 0.055, rim, x + s * w * 0.32, y, z, { r: [0, PI / 2, 0], seg: 24, rows: 6, g: 'chrome', shade: false }); for (let i = 0; i < spokes; i++) k.box(w * 0.18, r * 0.72, r * 0.15, rim, x + s * w * 0.28 , y - r * 0.36 + Math.cos((i / spokes) * PI * 2) * r * 0.36, z + Math.sin((i / spokes) * PI * 2) * r * 0.36, { r: [(i / spokes) * PI * 2, 0, 0], g: 'chrome', shade: false }); k.cyl(r * 0.15, r * 0.15, w * 0.3, rim, x + s * w * 0.28, y - w * 0.15, z, { r: [0, 0, PI / 2], seg: 12, g: 'chrome', shade: false });
};
export function makeRide(id) {
  const k = new Kit();
  if (id === 'board') {
    const g = new THREE.BoxGeometry(0.22, 0.014, 0.82, 6, 1, 18); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); const e = Math.max(0, Math.abs(z) - 0.27); const w = Math.sqrt(Math.max(0.02, 1 - (e / 0.142) ** 2)); p.setX(i, p.getX(i) * (e > 0 ? w : 1)); p.setY(i, p.getY(i) + e * e * 3.4 + (p.getX(i) / 0.11) ** 2 * 0.008); } g.computeVertexNormals();
    k.add(g, '#2a2b2f', { p: [0, 0.125, 0], g: 'asphalt', scale: 0.2 }); k.add(g, '#b5803c', { p: [0, 0.112, 0], g: 'wood', s: [0.99, 1, 0.995] });
    for (const z of [-0.24, 0.24]) { k.box(0.09, 0.05, 0.06, '#b9bcc2', 0, 0.06, z, { g: 'chrome' }); k.cyl(0.008, 0.008, 0.2, '#b9bcc2', 0, -0.06, z, { r: [0, 0, PI / 2], g: 'chrome' }); for (const x of [-0.088, 0.088]) k.cyl(0.03, 0.03, 0.035, '#e8e0cc', x, 0.0125, z, { r: [0, 0, PI / 2] }); }
  } else if (id === 'scooter') {
    k.box(0.15, 0.05, 0.66, '#2b2f36', 0, 0.11, -0.02, { round: 0.02, g: 'metal' }); k.box(0.13, 0.006, 0.56, '#1c1d20', 0, 0.16, -0.02, { g: 'rubber' }); k.cyl(0.019, 0.022, 0.98, '#2b2f36', 0, 0.16, 0.45, { r: [-0.13, 0, 0], g: 'shiny' }); k.box(0.05, 0.05, 0.2, '#2b2f36', 0, 0.12, 0.38, { r: [-0.3, 0, 0] });
    k.cyl(0.014, 0.014, 0.46, '#2b2f36', 0, 0.90, 0.385, { r: [0, 0, PI / 2] }); for (const s of [-1, 1]) k.cyl(0.02, 0.02, 0.12, '#22242e', s * 0.2, 1.07, 0.385, { r: [0, 0, PI / 2] }); k.box(0.06, 0.035, 0.05, '#15171b', 0, 1.13, 0.39, { round: 0.01 }); k.ball(0.022, '#fff6dc', 0, 1.04, 0.43, { g: 'neon', s: [1, 1, 0.6] }); k.box(0.05, 0.02, 0.01, '#ff3a2c', 0, 0.2, -0.42, { g: 'neon' });
    for (const z of [-0.42, 0.5]) { k.torus(0.082, 0.024, '#22242e', 0, 0.106, z, { r: [0, PI / 2, 0], seg: 24 }); k.cyl(0.066, 0.066, 0.04, '#c9ccd1', 0, 0.086, z, { r: [0, 0, PI / 2], g: 'chrome' }); } k.box(0.08, 0.02, 0.2, '#2b2f36', 0, 0.21, -0.4, { round: 0.008, r: [0.2, 0, 0] });
  } else car(k, '#a3201c', true);
  return k.build();
}

// A car body is stretched over a row of outlines, from the back bumper to the front one.
export function loft(rows) { const n = rows.length; const m = rows[0].length; const pos = []; const idx = []; for (const r of rows) for (const v of r) pos.push(...v); for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; const b = a + 1; const c = a + m; const d = c + 1; idx.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const curve = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 0; i < pts.length - 1; i++) if (x <= pts[i + 1][0]) { const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); const s = t * t * (3 - 2 * t); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * s; } return pts[pts.length - 1][1]; };
export function car(k, color, sport = false, { taxi = false } = {}) {
  const L = sport ? 2.18 : 2.12; const wz = [-1.30, 1.32]; const R = sport ? 0.345 : 0.33; const arch = R + 0.055; const o = { shade: false };
  const deck = sport ? curve([[-L, 0.72], [-2.0, 0.86], [-1.2, 0.88], [0.5, 0.80], [1.5, 0.70], [2.05, 0.56], [L, 0.44]]) : curve([[-L, 0.76], [-2.0, 0.95], [-1.3, 0.98], [0.7, 0.95], [1.6, 0.86], [2.0, 0.74], [L, 0.52]]);
  const wide = sport ? curve([[-L, 0.72], [-1.9, 0.90], [-1.2, 0.95], [0, 0.88], [1.25, 0.92], [1.9, 0.82], [L, 0.60]]) : curve([[-L, 0.72], [-1.95, 0.85], [-1.2, 0.89], [1.2, 0.89], [1.85, 0.82], [L, 0.62]]);
  const zs = []; for (let i = 0; i <= 78; i++) zs.push(-L + (i / 78) * 2 * L); const floor = (z) => { let y = 0.19 + 0.10 * Math.max(0, (Math.abs(z) - 1.85) / 0.3); for (const w of wz) { const d = Math.abs(z - w); if (d < arch) y = Math.max(y, R + Math.sqrt(arch * arch - d * d)); } return y; };
  const half = (z) => { const w = wide(z); const t = deck(z); const b = Math.min(floor(z), t - 0.10); const h = t - b; const mid = b + (t - b) * 0.55; return [[w - 0.07, b], [w - 0.015, b + Math.min(0.05, h * 0.2)], [w, b + h * 0.35], [w + 0.004, mid], [w - 0.018, t - Math.min(0.13, h * 0.3)], [w - 0.055, t - 0.045], [w - 0.13, t - 0.006], [w * 0.55, t + 0.022], [0, t + 0.034]]; };
  k.add(loft(zs.map((z) => { const h = half(z); return [...h.map(([x, y]) => [x, y, z]), ...h.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])]; })), color, { g: 'shiny', ...o });
  for (const e of [-1, 1]) { const h = half(e * L); const pts = [...h, ...h.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; const c = pts.map(([x, y]) => [x, y, e * L]); const low = pts.map(([x]) => [x, h[0][1], e * L]); k.add(loft(e > 0 ? [c, low] : [low, c]), color, { g: 'shiny', ...o }); }
  k.box(1.42, 0.36, 3.9, '#17181b', 0, 0.18, 0, o); 
  // Glass cabin, then the painted roof and pillars just over it.
  const top = sport ? 1.17 : 1.45; const [z0, z1, z2, z3] = sport ? [-1.55, -0.62, 0.02, 0.98] : [-1.62, -1.02, 0.28, 1.12]; const roof = curve([[z0, 0], [z1, 0.95], [(z1 + z2) / 2, 1], [z2, 0.94], [z3, 0]]);
  const cab = (z, f0 = 0, f1 = 1, out = 0) => { const base = deck(z) - 0.02; const h = (top - base) * roof(z); const wb = wide(z) - 0.13 - (sport ? 0.04 : 0); const p = []; for (let i = 0; i <= 8; i++) { const f = f0 + (f1 - f0) * (i / 8); const u = Math.min(1, f / 0.72); const a = Math.max(0, (f - 0.72) / 0.28); const x = (wb - 0.20 * u * (h / 0.5) - out * -1) * (a ? Math.cos(a * PI / 2) ** 0.5 : 1); const y = base + h * (u * 0.90 + 0.10 * Math.sin(a * PI / 2)); p.push([x, y + out * a, z]); } return p; };
  const both = (a) => [...a, ...a.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])]; const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  k.add(loft(span(z0, z3, 30).map((z) => both(cab(z)))), '#10161c', { g: 'glass', ...o }); k.add(loft(span(z1 - 0.12, z2 + 0.1, 16).map((z) => both(cab(z, 0.70, 1, 0.012)))), color, { g: 'shiny', ...o });
  for (const [a, b] of sport ? [[-0.72, -0.60]] : [[-1.28, -1.1], [-0.36, -0.27]]) for (const s of [-1, 1]) k.add(loft((s > 0 ? span(a, b, 2) : span(a, b, 2).reverse()).map((z) => cab(z, 0, 0.74, 0.012).map(([x, y, q]) => [s * x, y, q]))), sport ? color : '#15171a', { g: 'shiny', ...o });
  for (const x of [-1, 1]) for (const z of wz) wheel(k, x * (wide(z) - 0.105), R, z, R, 0.21, sport ? 7 : 5, sport ? '#8f949c' : '#c9ccd1');
  // Lights, grille, plates, mirrors, handles and door gaps.
  for (const s of [-1, 1]) {
    k.ball(0.1, '#f2f5f8', s * (sport ? 0.62 : 0.63), sport ? 0.565 : 0.68, L - 0.115, { s: [1.7, 0.62, 0.75], g: 'glass', ...o }); k.ball(0.055, '#fff7e0', s * (sport ? 0.62 : 0.63), sport ? 0.565 : 0.68, L - 0.058, { s: [2.0, 0.55, 0.42], g: 'neon', ...o }); k.box(0.34, 0.10, 0.07, '#b81c14', s * 0.60, sport ? 0.70 : 0.74, -L + 0.0, { round: 0.03, g: 'shiny', ...o }); k.box(0.26, 0.035, 0.075, '#ff3a28', s * 0.60, sport ? 0.73 : 0.77, -L - 0.004, { g: 'neon', ...o });
    k.ball(0.09, color, s * (wide(0.7) + 0.075), deck(0.7) + 0.09, sport ? 0.62 : 0.78, { s: [1, 0.72, 0.6], g: 'shiny', ...o }); k.box(0.12, 0.02, 0.04, '#17181b', s * (wide(0.7) + 0.0), deck(0.7) + 0.045, sport ? 0.62 : 0.78, o);
    for (const z of sport ? [0.72, -0.62] : [0.80, -0.30, -1.02 + 0.02]) k.box(0.01, 0.44, 0.012, '#0d0e10', s * (wide(z) + 0.0005), 0.36, z, o); for (const z of sport ? [-0.45] : [-0.13, -0.86]) k.box(0.02, 0.022, 0.15, '#c4c7cc', s * (wide(z) + 0.004), 0.72, z, { g: 'chrome', ...o }); k.box(0.03, 0.06, 1.85, '#17181b', s * (wide(0) - 0.012), 0.19, 0, o);
  }
  k.box(sport ? 1.0 : 0.86, sport ? 0.12 : 0.15, 0.05, '#0f1012', 0, sport ? 0.31 : 0.44, L - 0.02, { round: 0.02, ...o }); k.box(0.46, 0.1, 0.02, '#e9e6d8', 0, sport ? 0.45 : 0.335, L + 0.012, o); k.box(0.46, 0.1, 0.02, '#e9e6d8', 0, 0.55, -L - 0.012, o); k.box(1.3, 0.12, 0.1, '#17181b', 0, 0.27, -L + 0.02, { round: 0.03, ...o });
  if (!sport) for (let i = 0; i < 3; i++) k.box(0.8, 0.012, 0.03, '#c4c7cc', 0, 0.47 + i * 0.04, L + 0.0, { g: 'chrome', ...o });
  if (sport) { k.box(1.5, 0.03, 0.26, '#15171a', 0, 1.06, -L + 0.25, { round: 0.012, ...o }); for (const s of [-0.55, 0.55]) k.box(0.03, 0.2, 0.14, '#15171a', s, 0.87, -L + 0.27, o); for (const s of [-0.5, 0.5]) k.cyl(0.045, 0.045, 0.08, '#c4c7cc', s, 0.27, -L - 0.01, { r: [PI / 2, 0, 0], g: 'chrome', ...o }); }
  if (taxi) { k.box(0.5, 0.15, 0.2, '#f4e9c8', 0, top + 0.03, -0.35, { round: 0.05, g: 'neon' }); for (const s of [-1, 1]) for (let i = 0; i < 16; i++) k.box(0.01, 0.055, 0.075, '#15171a', s * (wide(-1.05 + i * 0.14) + 0.002), 0.60 + (i % 2) * 0.055, -1.05 + i * 0.14, o); }
  return k;
}

// ---------- things to fix ----------
// Each returns a group with `paint` (the recolourable mesh) and `part` (the missing piece).
export function makePart(id) {
  const k = new Kit();
  if (id === 'wheels') for (const x of [-0.24, 0.24]) { k.cyl(0.17, 0.17, 0.16, '#fff3d6', x, -0.08, 0, { r: [0, 0, PI / 2] }); k.cyl(0.07, 0.07, 0.18, '#9aa3b5', x, -0.09, 0, { r: [0, 0, PI / 2] }); k.cyl(0.04, 0.04, 0.5, '#9aa3b5', 0, -0.25, 0, { r: [0, 0, PI / 2] }); }
  if (id === 'speaker') { k.cyl(0.36, 0.36, 0.16, '#30343f', 0, -0.08, 0, { r: [PI / 2, 0, 0], seg: 28 }); k.cyl(0.27, 0.18, 0.1, '#5b6274', 0, -0.05, 0.08, { r: [PI / 2, 0, 0], seg: 28 }); k.ball(0.1, GOLD, 0, 0, 0.12); }
  if (id === 'bikewheel') { k.torus(0.55, 0.07, '#22242e', 0, 0, 0, { seg: 32 }); k.torus(0.47, 0.025, '#d8dde6', 0, 0, 0, { seg: 32 }); for (let i = 0; i < 6; i++) k.box(0.95, 0.018, 0.018, '#d8dde6', 0, -0.009, 0, { r: [0, 0, (i * PI) / 6] }); k.cyl(0.07, 0.07, 0.16, '#9aa3b5', 0, -0.08, 0, { r: [PI / 2, 0, 0] }); }
  if (id === 'stick') { k.cyl(0.24, 0.27, 0.1, '#30343f', 0, -0.05, 0, { r: [PI / 2, 0, 0], seg: 24 }); k.cyl(0.06, 0.06, 0.24, '#9aa3b5', 0, -0.12, 0.14, { r: [PI / 2, 0, 0] }); k.ball(0.17, '#ff4a3d', 0, 0, 0.32); }
  if (id === 'propeller') { k.box(1.05, 0.04, 0.13, '#30343f', 0, 0, 0, { round: 0.02, r: [0.12, 0, 0] }); k.cyl(0.08, 0.08, 0.14, GOLD, 0, -0.05, 0); }
  if (id === 'battery') { k.box(0.5, 0.42, 0.34, '#22c58b', 0, -0.21, 0, { round: 0.05 }); k.box(0.52, 0.1, 0.36, '#20222b', 0, 0.12, 0, { round: 0.03 }); for (const x of [-0.13, 0.13]) k.cyl(0.05, 0.05, 0.08, GOLD, x, 0.2, 0); k.box(0.08, 0.2, 0.02, '#ffffff', 0, -0.12, 0.17); k.box(0.2, 0.08, 0.02, '#ffffff', 0, -0.06, 0.17); }
  return k.build();
}

export function makeItem(type, color = '#a9a294') {
  const root = new THREE.Group();
  const p = new Kit(); // painted
  const k = new Kit(); // everything else
  let part; let at = [0, 0, 0]; let rot = [0, 0, 0]; let scale = 1;
  if (type === 'skateboard') {
    p.box(0.9, 0.12, 2.5, '#ffffff', 0, 0, 0, { round: 0.055 });
    for (const s of [-1, 1]) p.box(0.9, 0.12, 0.55, '#ffffff', 0, 0.09, s * 1.4, { round: 0.055, r: [s * -0.42, 0, 0] });
    k.box(0.82, 0.02, 2.4, '#2b2f3d', 0, 0.12, 0);
    k.box(0.3, 0.025, 0.3, GOLD, 0, 0.125, 0.2, { r: [0, PI / 4, 0] });
    for (const z of [-0.85, 0.85]) k.box(0.3, 0.14, 0.26, '#9aa3b5', 0, -0.13, z);
    for (const x of [-0.34, 0.34]) k.cyl(0.17, 0.17, 0.16, '#fff3d6', x, -0.3, -0.85, { r: [0, 0, PI / 2] });
    part = 'wheels'; at = [0, -0.22, 0.85]; scale = 1.35;
  }
  if (type === 'boombox') {
    p.box(2.6, 1.35, 0.7, '#ffffff', 0, -0.68, 0, { round: 0.14, seg: 3 });
    k.box(0.75, 0.5, 0.06, '#2b2f3d', 0, 0, 0.35, { round: 0.03 }); k.box(0.6, 0.12, 0.05, '#8fe3ff', 0, 0.26, 0.39, { g: 'neon' });
    for (let i = 0; i < 4; i++) k.box(0.14, 0.09, 0.08, i ? '#e8ebf2' : '#ff4a3d', -0.27 + i * 0.18, -0.25, 0.36, { round: 0.02 });
    k.cyl(0.42, 0.42, 0.14, '#30343f', -0.85, -0.12, 0.34, { r: [PI / 2, 0, 0], seg: 28 }); k.cyl(0.32, 0.2, 0.1, '#5b6274', -0.85, -0.1, 0.42, { r: [PI / 2, 0, 0], seg: 28 }); k.ball(0.11, GOLD, -0.85, -0.05, 0.45);
    k.box(1.9, 0.12, 0.16, '#30343f', 0, 1.0, 0, { round: 0.05 }); for (const x of [-0.9, 0.9]) k.box(0.12, 0.42, 0.14, '#30343f', x, 0.65, 0);
    k.cyl(0.02, 0.02, 1.1, '#d8dde6', 1.05, 0.65, -0.2, { r: [0, 0, -0.5] });
    part = 'speaker'; at = [0.85, -0.05, 0.38]; scale = 1.18;
  }
  if (type === 'bike') {
    const tube = (x1, y1, x2, y2, kit = p, t = 0.06, c = '#ffffff') => { const l = Math.hypot(x2 - x1, y2 - y1); kit.cyl(t, t, l, c, (x1 + x2) / 2, (y1 + y2) / 2 - l / 2, 0, { r: [0, 0, Math.atan2(y2 - y1, x2 - x1) - PI / 2], seg: 10 }); };
    tube(-0.35, -0.3, -0.5, 0.55); tube(-0.35, -0.3, 0.62, 0.5); tube(-0.47, 0.42, 0.6, 0.55); tube(-1.05, -0.25, -0.35, -0.3); tube(-1.05, -0.25, -0.48, 0.42); tube(0.58, 0.72, 0.98, -0.25);
    k.box(0.5, 0.12, 0.24, '#20222b', -0.52, 0.55, 0, { round: 0.05 }); k.box(0.1, 0.1, 0.95, '#20222b', 0.55, 0.78, 0, { round: 0.04 }); tube(0.58, 0.65, 0.54, 0.82, k, 0.045, '#d8dde6');
    k.torus(0.55, 0.07, '#22242e', -1.05, -0.25, 0, { seg: 32 }); k.torus(0.47, 0.025, '#d8dde6', -1.05, -0.25, 0, { seg: 32 }); for (let i = 0; i < 6; i++) k.box(0.95, 0.018, 0.018, '#d8dde6', -1.05, -0.259, 0, { r: [0, 0, (i * PI) / 6] });
    k.cyl(0.17, 0.17, 0.06, '#9aa3b5', -0.35, -0.33, 0.1, { r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) k.box(0.24, 0.06, 0.14, '#20222b', -0.35 + s * 0.2, -0.33 + s * 0.2, s * 0.2);
    part = 'bikewheel'; at = [0.98, -0.25, 0];
  }
  if (type === 'console') {
    p.box(2.3, 0.4, 1.5, '#ffffff', 0, -0.35, 0.2, { round: 0.14, seg: 3 }); p.box(2.3, 1.5, 0.35, '#ffffff', 0, -0.1, -0.5, { round: 0.13, seg: 3, r: [-0.2, 0, 0] });
    k.box(1.9, 1.08, 0.08, '#10131f', 0, 0.12, -0.32, { round: 0.03, r: [-0.2, 0, 0] });
    const px = ['#8fe3ff', '#ffc83d', '#22c58b', '#ff5d47']; for (let i = 0; i < 9; i++) k.box(0.13, 0.13, 0.03, px[i % 4], -0.7 + (i % 5) * 0.35, 0.36 + (i % 3) * 0.24, -0.29 - (i % 3) * 0.045, { g: 'neon' });
    for (let i = 0; i < 4; i++) k.cyl(0.11, 0.11, 0.1, px[i], 0.42 + (i % 2) * 0.32, 0.03, 0.2 + Math.floor(i / 2) * 0.34);
    part = 'stick'; at = [-0.55, 0.08, 0.4]; rot = [-PI / 2, 0, 0]; scale = 1.1;
  }
  if (type === 'drone') {
    p.box(1.1, 0.42, 1.3, '#ffffff', 0, -0.2, 0, { round: 0.18, seg: 3 });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      p.box(0.16, 0.12, 1.05, '#ffffff', x * 0.62, -0.02, z * 0.62, { round: 0.05, r: [0, x * z * (PI / 4), 0] }); k.cyl(0.13, 0.15, 0.26, '#30343f', x * 1.0, -0.06, z * 1.0);
      if (!(x === 1 && z === 1)) { k.box(1.05, 0.04, 0.13, '#30343f', x, 0.22, z, { round: 0.02, r: [0, x + z, 0] }); k.cyl(0.08, 0.08, 0.12, GOLD, x, 0.2, z); }
    }
    k.ball(0.22, '#20222b', 0, -0.2, 0.62); k.ball(0.11, '#8fe3ff', 0, -0.2, 0.8, { g: 'neon' });
    for (const x of [-0.5, 0.5]) { k.box(0.06, 0.4, 0.06, '#30343f', x, -0.55, 0); k.box(0.08, 0.06, 1.3, '#30343f', x, -0.6, 0, { round: 0.02 }); }
    part = 'propeller'; at = [1, 0.25, 1];
  }
  if (type === 'moped') {
    p.box(0.55, 0.62, 1.15, '#ffffff', 0, 0.02, -0.65, { round: 0.2, seg: 3 }); p.box(0.55, 0.16, 0.8, '#ffffff', 0, -0.1, 0.2, { round: 0.07 }); p.box(0.62, 1.0, 0.18, '#ffffff', 0, -0.05, 0.68, { round: 0.08, r: [-0.22, 0, 0] }); p.box(0.36, 0.16, 0.7, '#ffffff', 0, -0.06, 1.05, { round: 0.07, r: [0.15, 0, 0] });
    k.box(0.48, 0.14, 1.05, '#4a2c20', 0, 0.62, -0.62, { round: 0.06 }); k.box(1.1, 0.09, 0.09, '#30343f', 0, 1.0, 0.52, { round: 0.04 }); k.box(0.4, 0.28, 0.26, '#e8ebf2', 0, 0.84, 0.56, { round: 0.1 }); k.ball(0.12, '#fff6c9', 0, 0.98, 0.68, { g: 'neon' });
    for (const z of [-0.95, 1.1]) { k.torus(0.3, 0.12, '#22242e', 0, -0.4, z, { r: [0, PI / 2, 0] }); k.cyl(0.18, 0.18, 0.12, '#d8dde6', 0, -0.46, z, { r: [0, 0, PI / 2] }); }
    part = 'battery'; at = [0, 0.22, 0.2]; scale = 0.9;
  }
  const paint = p.build({ materials: { solid: new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.08 }) } }).children[0];
  paint.userData.ownMaterial = true;
  root.add(paint, k.build());
  const partObj = makePart(part);
  partObj.position.set(...at); partObj.rotation.set(...rot); partObj.scale.setScalar(scale);
  root.add(partObj);
  root.userData = { paint, part: partObj };
  return root;
}

// ---------- places ----------
// All face +z with the front centre of the lot at z = d / 2. The view turns all the way round, so every side is finished.
export function ac(k, x, y, z, turn = 0) {
  const a = turn * (PI / 2); const s = Math.sin(a); const c = Math.cos(a);
  k.box(0.9, 0.62, 0.36, '#d5d6d3', x, y, z, { r: [0, a, 0], g: 'metal', shade: false });
  k.add(new THREE.CircleGeometry(0.24, 22), '#2a2c30', { p: [x + s * 0.185, y + 0.31, z + c * 0.185], r: [0, a, 0] });
  k.torus(0.24, 0.015, '#8b8e92', x + s * 0.19, y + 0.31, z + c * 0.19, { r: [0, a, 0], rows: 5, seg: 20 });
}
const pipe = (k, x, z, h, c = '#8d8f8e') => { k.cyl(0.055, 0.055, h, c, x, 0.1, z, { seg: 10, g: 'metal' }); for (let y = 1; y < h; y += 2.2) k.cyl(0.075, 0.075, 0.05, c, x, y, z, { seg: 10, g: 'metal' }); };
export const vents = (k, y, spots) => spots.forEach(([x, z, t], i) => {
  if (t === 'ac') { k.box(1.5, 0.85, 1.1, '#c9cbc8', x, y, z, { g: 'metal' }); k.cyl(0.4, 0.4, 0.06, '#2a2c30', x, y + 0.85, z, { seg: 20 }); k.torus(0.4, 0.03, '#8b8e92', x, y + 0.92, z, { r: [PI / 2, 0, 0], rows: 5, seg: 20 }); return; }
  if (t === 'hut') { k.box(2.2, 2.1, 2, '#b9b4aa', x, y, z, { g: 'stucco' }); k.box(2.4, 0.12, 2.2, '#6d6f70', x, y + 2.1, z, { g: 'concrete' }); k.box(0.8, 1.7, 0.06, '#5d6469', x, y, z + 1.01, { g: 'metal' }); return; }
  k.cyl(0.13, 0.13, 0.7 + (i % 3) * 0.2, '#a9aba8', x, y, z, { seg: 12, g: 'metal' }); k.cyl(0.2, 0.14, 0.12, '#a9aba8', x, y + 0.72 + (i % 3) * 0.2, z, { seg: 12, g: 'metal' });
});
// The walls, plinth, cornice and flat roof with its low wall, for a building w wide, h high and d deep. Returns the height of the roof.
export function block(k, { w, h, d, wall = '#d8d2c4', g = 'stucco', trim = '#e8e4da', tg = 'stucco', x = 0, z = 0, y = 0.12, plinth = '#8f8c86', cornice = true, roof = '#6f6d69' }) {
  k.box(w, h, d, wall, x, y, z, { g }); if (plinth) k.box(w + 0.12, 0.55, d + 0.12, plinth, x, y, z, { g: 'stone', shade: false }); const t = y + h;
  if (cornice) { k.box(w + 0.22, 0.16, d + 0.22, trim, x, t - 0.75, z, { g: tg, shade: false }); k.box(w + 0.5, 0.2, d + 0.5, trim, x, t - 0.12, z, { g: tg, shade: false }); }
  for (const s of [-1, 1]) { k.box(w + 0.24, 0.62, 0.24, trim, x, t, z + (s * d) / 2, { g: tg, shade: false }); k.box(0.24, 0.62, d + 0.24, trim, x + (s * w) / 2, t, z, { g: tg, shade: false }); }
  k.box(w, 0.08, d, roof, x, t, z, { g: 'gravel', shade: false }); return t + 0.08;
}
const path = (k, w, d, c = null) => k.box(w, 0.12, d, c, 0, 0, 0, { g: 'pave', shade: false });
// A cloth canopy on a metal frame.
export function awning(k, w, y, z, a, b = '#ece6d8', depth = 1.25, x = 0) {
  const n = Math.max(3, Math.round(w / 0.36)); const sl = 0.42;
  for (let i = 0; i < n; i++) { const px = x - w / 2 + (i + 0.5) * (w / n); const c = i % 2 ? b : a; k.box(w / n, 0.03, depth, c, px, y, z + depth / 2 - 0.04, { r: [sl, 0, 0], g: 'fabric' }); k.box(w / n, 0.2, 0.02, c, px, y - 0.204 * depth - 0.185, z + depth * 0.955 - 0.04, { g: 'fabric' }); }
  for (const s of [-1, 1]) k.box(0.04, 0.04, depth, '#3a3d42', x + s * (w / 2 - 0.02), y - 0.05, z + depth / 2 - 0.04, { r: [sl, 0, 0], g: 'metal' });
}
export function door(k, x, z, c = '#4a3425', w = 1.05, h = 2.25, { glass = true, y = 0.12, wood = true } = {}) {
  const g = wood ? 'wood' : 'metal'; k.box(w + 0.26, h + 0.14, 0.12, '#ddd8cc', x, y, z, { shade: false }); k.box(w, h, 0.1, c, x, y, z + 0.03, { g, shade: false });
  if (glass) k.box(w * 0.66, h * 0.52, 0.04, '#ffffff', x, y + h * 0.4, z + 0.065, { g: 'winA' }); else for (const v of [0.14, 0.56]) k.box(w * 0.66, h * 0.3, 0.03, c, x, y + h * v, z + 0.075, { g, shade: false });
  k.cyl(0.018, 0.018, 0.2, '#c9a45a', x + w * 0.4, y + h * 0.42, z + 0.13, { g: 'chrome', seg: 8 }); k.box(w + 0.5, 0.06, 0.5, '#9c9992', x, y - 0.02, z + 0.25, { g: 'concrete', shade: false });
}
// A shop front: big panes in a dark frame, low panels below.
export function shopfront(k, w, h, x, z, frame = '#24282d', y = 0.12) { k.box(w + 0.2, 0.5, 0.16, frame, x, y, z, { shade: false }); k.window(w, h - 0.6, x, y + 0.6, z, { g: 'winA', frame, cross: false, bar: 0.1, panes: Math.max(1, Math.round(w / 1.5)) }); k.box(w + 0.3, 0.14, 0.26, frame, x, y + h + 0.06, z + 0.02, { shade: false }); }
export function bulbs(k, w, y, z, n = 12, x0 = 0) {
  const f = (v) => y - Math.sin(v * PI) * 0.4;
  for (let i = 0; i < n; i++) { const u = i / (n - 1); k.ball(0.05, '#ffdf9a', x0 - w / 2 + u * w, f(u) - 0.08, z, { g: 'neon', seg: 8, rows: 6 }); if (i === n - 1) break; const v = (i + 1) / (n - 1); const dy = f(v) - f(u); const dx = w / (n - 1); k.box(Math.hypot(dx, dy), 0.012, 0.012, '#1c1d20', x0 - w / 2 + ((u + v) / 2) * w, (f(u) + f(v)) / 2, z, { r: [0, 0, Math.atan2(dy, dx)] }); }
}
export const lampArm = (k, x, y, z) => { k.cyl(0.018, 0.018, 0.5, '#24282d', x, y, z + 0.1, { r: [1.1, 0, 0], seg: 8 }); k.cyl(0.03, 0.11, 0.1, '#24282d', x, y + 0.30, z + 0.36, { seg: 14 }); k.ball(0.045, '#ffe6b0', x, y + 0.31, z + 0.36, { g: 'neon', seg: 8, rows: 6 }); };
export function crate(k, x, y, z, s = 0.6, ry = 0) {
  const g = { g: 'wood', r: [0, ry, 0], shade: false }; k.box(s * 0.94, s * 0.94, s * 0.94, '#8a6a45', x, y, z, g); const c = Math.cos(ry); const n = Math.sin(ry);
  for (const u of [-1, 1]) for (const v of [-1, 1]) { const px = u * s * 0.46; const pz = v * s * 0.46; k.box(s * 0.1, s, s * 0.1, '#a5845a', x + px * c + pz * n, y, z - px * n + pz * c, g); }
  for (const h of [0, 0.9]) k.box(s, s * 0.1, s, '#a5845a', x, y + s * h, z, g);
}
export const tyres = (k, x, y, z, n) => { for (let i = 0; i < n; i++) k.torus(0.26, 0.1, '#22242e', x + (i % 2) * 0.04, y + 0.1 + i * 0.19, z, { r: [PI / 2, 0, 0], seg: 22 }); };
export const planter = (k, x, z, w = 1, y = 0.1) => { k.box(w, 0.42, 0.42, '#6a5a4a', x, y, z, { g: 'planks', shade: false }); cards(k, x, y + 0.55, z, 0.34, Math.round(14 * w), '#5f8040', [w * 1.35, 0.7, 0.8], 0.9); };
export function bike(k, x, bz, c, s = 1, y = 0.1, ry = 0) {
  const cr = Math.cos(ry); const sr = Math.sin(ry);
  const T = (x1, y1, x2, y2, t = 0.018) => { const l = Math.hypot(x2 - x1, y2 - y1) * s; const mx = ((x1 + x2) / 2) * s; const g = new THREE.CylinderGeometry(t * s, t * s, l, 8); g.rotateZ(Math.atan2(y2 - y1, x2 - x1) - PI / 2); k.add(g, c, { p: [x + mx * cr, y + ((y1 + y2) / 2) * s, bz - mx * sr], r: [0, ry, 0], g: 'shiny', shade: false }); };
  for (const u of [-0.52, 0.52]) { const px = x + u * s * cr; const pz = bz - u * s * sr; k.torus(0.33 * s, 0.022 * s, '#22242e', px, y + 0.35 * s, pz, { r: [0, ry, 0], seg: 28, rows: 6 }); for (let i = 0; i < 6; i++) k.box(0.62 * s, 0.006 * s, 0.006 * s, '#c9ccd1', px, y + 0.35 * s, pz, { r: [0, ry, (i * PI) / 6], g: 'chrome' }); }
  T(-0.52, 0.35, -0.05, 0.32); T(-0.52, 0.35, -0.2, 0.78); T(-0.05, 0.32, -0.22, 0.88); T(-0.2, 0.78, 0.36, 0.84); T(-0.05, 0.32, 0.38, 0.76); T(0.52, 0.35, 0.34, 0.98);
  k.box(0.24 * s, 0.05 * s, 0.13 * s, '#22242e', x - 0.23 * s * cr, y + 0.88 * s, bz + 0.23 * s * sr, { r: [0, ry, 0], round: 0.02 }); k.box(0.026 * s, 0.026 * s, 0.5 * s, '#c9ccd1', x + 0.35 * s * cr, y + 0.98 * s, bz - 0.35 * s * sr, { r: [0, ry, 0], g: 'chrome' }); k.torus(0.075 * s, 0.01 * s, '#8b8e92', x - 0.05 * s * cr, y + 0.32 * s, bz + 0.05 * s * sr, { r: [0, ry, 0], g: 'chrome', seg: 16, rows: 5 });
}

const PLACES = {
  garage(k, g, add) {
    path(k, 11.6, 9); const metal = { g: 'metal', shade: false }; const top = block(k, { w: 11, h: 4.3, d: 7.6, wall: '#cfc8b8', g: 'brickw', trim: '#4f565e', tg: 'metal' }); const z = 3.8;
    for (let i = 0; i < 4; i++) k.box(4.6, 0.16, 0.1, '#c3c6c8', -2, 2.62 + i * 0.13, z + 0.12 - i * 0.02, metal); for (const s of [-1, 1]) k.box(0.22, 3.3, 0.26, '#4f565e', -2 + s * 2.45, 0.12, z + 0.02, metal); k.box(5.1, 0.32, 0.34, '#4f565e', -2, 3.14, z + 0.04, metal);
    // Inside: a back wall with shelves and tools.
    k.box(4.7, 3.0, 0.1, '#4a443c', -2, 0.12, z, { g: 'concrete' });
    for (let i = 0; i < 3; i++) { k.box(2.0, 0.05, 0.12, '#8a5a33', -3.1, 0.9 + i * 0.6, z + 0.1); for (let j = 0; j < 6; j++) k.box(0.2, 0.24 + ((i + j) % 3) * 0.07, 0.08, ['#7d2f2a', '#3f5d7a', '#7a7464', '#4b5b46'][(i + j * 2) % 4], -3.95 + j * 0.33, 0.95 + i * 0.6, z + 0.1); }
    for (let j = 0; j < 7; j++) k.box(0.05, 0.35 + (j % 3) * 0.12, 0.03, '#a9adb1', -1.5 + j * 0.24, 1.6, z + 0.08, { g: 'chrome' });
    k.box(2.7, 0.09, 0.95, '#8a5a33', -1.9, 0.92, 4.75); for (const x of [-3.1, -0.7]) for (const q of [4.4, 5.1]) k.box(0.1, 0.85, 0.1, '#7a4f2e', x, 0.1, q); k.box(2.4, 0.05, 0.75, '#7a4f2e', -1.9, 0.35, 4.75);
    k.box(0.55, 0.28, 0.28, '#a02c25', -2.8, 1.01, 4.75, { round: 0.02, g: 'metal' }); k.box(0.3, 0.03, 0.03, '#22242e', -2.8, 1.33, 4.75); k.box(0.16, 0.2, 0.22, '#40586b', -1.2, 1.01, 4.8, { g: 'metal' }); k.cyl(0.02, 0.02, 0.3, '#c9ccd1', -1.2, 1.0, 4.8, { r: [0, 0, PI / 2], g: 'chrome' });
    door(k, 1.6, z, '#48606e', 1, 2.15, { wood: false }); k.window(1.9, 1.3, 3.8, 1.35, z, { g: 'winA', frame: '#3d444b' }); tyres(k, 5.0, 0.1, 4.6, 4); tyres(k, 4.35, 0.1, 4.75, 2); k.cyl(0.29, 0.29, 0.86, '#2f5c7a', 5.1, 0.1, 5.3, { g: 'metal', seg: 22 });
    for (const s of [-1, 1]) for (const q of [-1.9, 1.3]) k.window(1.5, 1.2, s * 5.5, 1.5, q, { turn: s, frame: '#3d444b' }); for (const x of [-3, 0, 3]) k.window(1.4, 1.0, x, 1.9, -3.8, { turn: 2, frame: '#3d444b' });
    pipe(k, 5.35, 3.88, 4.2); pipe(k, -5.35, -3.88, 4.2); ac(k, 5.72, 3.0, -0.3, 1); vents(k, top, [[3, -1.5, 'ac'], [-3, -2], [-3.8, 1]]); for (const x of [-3.4, -0.6]) lampArm(k, x, 3.45, z + 0.1);
    add(sign('MY GARAGE', { w: 5.2, h: 0.95, fg: '#f2ead8' }), 0, 5.35, 4.12, 5.8, 1.15, '#27303a', k);
  },
  scrap(k, g, add) {
    k.box(14, 0.12, 9, null, 0, 0, 0, { g: 'dirt', shade: false }); k.box(14, 2.4, 0.08, null, 0, 0, -4.4, { g: 'corr' }); for (const x of [-6.95, 6.95]) k.box(0.08, 2.4, 8.2, x < 0 ? null : '#8b9298', x, 0, -0.3, { g: 'corr' }); for (let i = 0; i < 8; i++) k.box(0.1, 2.6, 0.1, '#5a5f63', -6.95 + i * 1.985, 0, -4.32, { g: 'metal' });
    const c = ['#8a3a30', '#3d5f80', '#a88a3a', '#4a6b52', '#9aa0a4', '#6b6d70']; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) {
      const a = rnd() * 6.3; const r = Math.sqrt(rnd()) * 2.5; const y = Math.max(0.08, (2.0 - r * 0.85) * rnd()); const q = [rnd() * 0.9, rnd() * 3, rnd() * 0.9]; const px = -3.7 + Math.cos(a) * r; const pz = -1.7 + Math.sin(a) * r * 0.85; const t = i % 7;
      if (t < 3) k.box(0.4 + rnd() * 0.8, 0.05 + rnd() * 0.1, 0.4 + rnd() * 0.7, i % 4 ? c[i % 6] : null, px, y, pz, { r: q, g: i % 4 ? 'metal' : 'corr' }); else if (t === 3) k.cyl(0.05, 0.05, 0.8 + rnd(), '#8a8d8f', px, y, pz, { r: q, g: 'metal', seg: 8 }); else if (t === 4) k.torus(0.25, 0.09, '#22242e', px, y + 0.1, pz, { r: q, seg: 18 }); else if (t === 5) k.box(0.5, 0.55, 0.5, '#cfd1cf', px, y, pz, { r: q, g: 'metal', round: 0.03 }); else k.cyl(0.26, 0.26, 0.7, c[i % 6], px, y, pz, { r: q, g: 'metal', seg: 16 });
    }
    // Old cars, stacked.
    ['#6d3a34', '#4d6472', '#8d8468'].forEach((q, i) => { const b = new Kit(k.grime); car(b, q); for (const n in b.parts) if (n !== 'neon') for (const geo of b.parts[n]) { geo.scale(1, i === 1 ? 0.62 : 0.8, 1); geo.rotateY(0.06 * i + (i === 1 ? PI : 0)); geo.translate(4.5, 0.12 + i * 1.02, -1.9); (k.parts[n] ||= []).push(geo); } });
    tyres(k, 1.7, 0.1, -3.4, 6); tyres(k, 1.05, 0.1, -3.5, 4); tyres(k, 1.5, 0.1, -2.7, 3);
    // Crane with its magnet.
    k.box(0.36, 5.6, 0.36, '#b8862c', 0.6, 0.1, -3.9, { g: 'metal' }); k.box(4.9, 0.26, 0.26, '#b8862c', -1.5, 5.5, -3.9, { g: 'metal' }); k.box(1.9, 0.12, 0.12, '#b8862c', -0.1, 4.75, -3.9, { r: [0, 0, -0.7], g: 'metal' }); k.cyl(0.02, 0.02, 1.9, '#22242e', -3.6, 3.7, -3.9, { seg: 6 }); k.cyl(0.42, 0.5, 0.3, '#3b3f44', -3.6, 3.45, -3.9, { g: 'metal', seg: 24 });
    // The counter and the gate.
    k.box(2.6, 0.95, 0.75, '#6a5a4a', 0, 0.12, 3, { g: 'planks', shade: false }); k.box(2.9, 0.07, 1.0, '#8a5a33', 0, 1.07, 3); k.box(0.36, 0.3, 0.3, '#4a5158', -0.9, 1.14, 3, { g: 'metal' }); k.box(0.5, 0.02, 0.35, '#e8e4d8', 0.2, 1.14, 3);
    for (const x of [-3.7, 3.7]) { k.box(0.2, 4.1, 0.2, '#4a4f54', x, 0, 4.2, { g: 'metal' }); k.box(3.0, 2.0, 0.06, null, x * 1.42, 0.1, 4.2, { g: 'corr' }); } k.box(7.6, 0.18, 0.18, '#4a4f54', 0, 4.05, 4.2, { g: 'metal' }); for (const x of [-1.6, 1.6]) lampArm(k, x, 4.1, 4.25);
    add(sign('SCRAPYARD', { w: 5.6, h: 0.95, fg: '#f2ead8' }), 0, 3.45, 4.36, 6, 1.1, '#7a2f22', k);
  },
  bank(k, g, add) {
    const st = { g: 'stone', shade: false }; path(k, 12.6, 10); for (let i = 0; i < 4; i++) k.box(11.8 - i * 0.36, 0.17, 9.4 - i * 0.36, '#cfcabd', 0, 0.12 + i * 0.17, 0, st);
    const y = 0.8; k.box(10.4, 5.0, 6.6, '#ddd6c6', 0, y, -0.7, { g: 'stone' }); k.box(10.7, 0.5, 6.9, '#b9b2a4', 0, y, -0.7, st);
    for (const x of [-4.6, -2.76, 2.76, 4.6]) {
      k.box(0.95, 0.2, 0.95, '#d5cfc1', x, y, 3.4, { g: 'marble', shade: false }); k.torus(0.37, 0.07, '#d5cfc1', x, y + 0.27, 3.4, { r: [PI / 2, 0, 0], g: 'marble' }); k.cyl(0.30, 0.36, 4.1, '#e2ddd1', x, y + 0.28, 3.4, { g: 'marble', seg: 28 });
      for (let q = 0; q < 14; q++) { const a = (q / 14) * PI * 2; k.box(0.035, 3.9, 0.035, '#b7b1a4', x + Math.cos(a) * 0.325, y + 0.36, 3.4 + Math.sin(a) * 0.325, { r: [0, -a, 0], shade: false }); }
      k.cyl(0.44, 0.31, 0.24, '#d5cfc1', x, y + 4.38, 3.4, { g: 'marble', seg: 24 }); k.box(0.98, 0.2, 0.98, '#d5cfc1', x, y + 4.62, 3.4, { g: 'marble', shade: false });
    }
    k.box(11.1, 0.72, 8.5, '#dcd6c8', 0, 5.62, 0, st); k.box(11.7, 0.22, 9.1, '#e6e1d5', 0, 6.34, 0, st); for (let i = 0; i < 26; i++) k.box(0.2, 0.16, 0.14, '#e6e1d5', -5.5 + i * 0.44, 6.18, 4.36, { shade: false });
    // Pediment and copper roof.
    const tri = new THREE.Shape([new THREE.Vector2(-5.7, 0), new THREE.Vector2(5.7, 0), new THREE.Vector2(0, 1.75)]); k.add(new THREE.ExtrudeGeometry(tri, { depth: 8.6, bevelEnabled: false }), '#dcd6c8', { p: [0, 6.56, -4.3], g: 'stone', shade: false }); for (const s of [-1, 1]) k.box(6.15, 0.16, 9.3, '#5f8576', s * 2.92, 7.40, 0, { r: [0, 0, -s * 0.298], g: 'metal', shade: false }); k.cyl(0.5, 0.5, 0.08, '#c9a45a', 0, 7.0, 4.36, { r: [PI / 2, 0, 0], g: 'chrome', seg: 28 });
    k.box(2.5, 3.5, 0.24, '#c9c2b2', 0, y, 2.62, st); for (const s of [-1, 1]) { k.box(0.94, 2.95, 0.12, '#5b3a29', s * 0.49, y, 2.74); for (const v of [0.2, 1.15, 2.1]) k.box(0.62, 0.7, 0.05, '#4c3021', s * 0.49, y + v, 2.81, { g: 'wood' }); k.torus(0.08, 0.016, '#c9a45a', s * 0.14, y + 1.3, 2.85, { g: 'chrome' }); }
    const f = '#c9c2b2'; for (const x of [-3.7, 3.7]) k.window(1.2, 2.3, x, 2.2, 2.6, { g: 'winA', frame: f }); for (const s of [-1, 1]) for (const q of [-2.8, -0.7, 1.4]) k.window(1.1, 2.3, s * 5.2, 2.2, q, { turn: s, frame: f }); for (const x of [-3.4, 0, 3.4]) k.window(1.1, 2.3, x, 2.2, -4.0, { turn: 2, frame: f });
    for (const x of [-5.4, 5.4]) { k.cyl(0.42, 0.32, 0.6, '#b9b2a4', x, 0.12, 4.65, { g: 'stone', seg: 20 }); cards(k, x, 1.2, 4.65, 0.55, 34, '#4f7038', [1, 1.15, 1]); }
    add(sign('CLIMB BANK', { w: 4.6, h: 0.5, fg: '#4a4336' }), 0, 5.96, 4.27);
  },
  lemon(k, g, add, level) {
    // A wooden market stall under a striped canopy.
    k.box(2.5, 0.92, 1.0, '#8a6a45', 0, 0.1, 0.1, { g: 'planks', shade: false }); k.box(2.8, 0.07, 1.25, '#a7794c', 0, 1.02, 0.12); k.box(2.3, 0.6, 0.03, '#d6b23f', 0, 0.28, 0.62, { shade: false }); for (const x of [-1.32, 1.32]) for (const z of [-0.75, 0.62]) k.box(0.08, z < 0 ? 2.75 : 2.45, 0.08, '#8a5a33', x, 0, z);
    for (let i = 0; i < 12; i++) { const c = i % 2 ? '#efe9da' : '#cf9f2e'; const x = -1.5 + (i + 0.5) * 0.25; k.box(0.25, 0.03, 1.85, c, x, 2.58, -0.02, { r: [0.2, 0, 0], g: 'fabric' }); k.box(0.25, 0.2, 0.02, c, x, 2.22, 0.88, { g: 'fabric' }); }
    const glass = (x, z, r, h, fill, y = 1.09) => { k.cyl(r * 0.94, r * 0.9, h * fill, '#e3c14c', x, y + 0.01, z, { g: 'shiny', seg: 18 }); k.torus(r, 0.006, '#e9f0f0', x, y + h, z, { r: [PI / 2, 0, 0], g: 'shiny', seg: 18, rows: 5 }); for (let i = 0; i < 6; i++) k.box(0.008, h, 0.008, '#f4fafa', x + Math.cos(i * 1.05) * r, y, z + Math.sin(i * 1.05) * r, { g: 'shiny', shade: false }); };
    glass(-0.85, 0.15, 0.15, 0.36, 0.8); k.cyl(0.03, 0.03, 0.1, '#c9ccd1', -0.85, 1.12, 0.33, { r: [PI / 2, 0, 0], g: 'chrome', seg: 8 }); for (let i = 0; i < 4; i++) glass(-0.4 + i * 0.15, 0.4, 0.04, 0.13, 0.85);
    crate(k, 0.75, 1.09, 0.1, 0.4); for (let i = 0; i < 9; i++) k.ball(0.065, '#e2bf3a', 0.62 + (i % 3) * 0.13, 1.52 + (i > 5 ? 0.05 : 0), -0.02 + Math.floor(i / 3) * 0.12, { s: [1.25, 1, 1], seg: 12, rows: 8 }); crate(k, -1.75, 0.08, 0.2, 0.5, 0.3); crate(k, -1.72, 0.58, 0.22, 0.42, -0.2); planter(k, 1.95, 0.2, 0.7);
    if (level > 1) { k.box(1.0, 1.05, 0.85, '#d5d6d3', 2.2, 0.1, -0.7, { g: 'metal', round: 0.03 }); glass(2.0, -0.7, 0.15, 0.42, 0.75, 1.15); glass(2.4, -0.7, 0.15, 0.42, 0.6, 1.15); }
    if (level > 2) { bulbs(k, 4.4, 2.95, 1.25, 14); for (const x of [-2.2, 2.2]) k.cyl(0.03, 0.035, 2.95, '#3a3d42', x, 0, 1.25, { seg: 8 }); }
    add(sign('LEMONADE', { w: 1.9, h: 0.42, fg: '#5a3a12' }), 0, 0.58, 0.645);
  },
  coffee(k, g, add, level) {
    // A camper style coffee van.
    const side = []; const N = 26;
    for (let i = 0; i <= N; i++) { const x = -3 + (i / N) * 7.1; const nose = Math.max(0, (x - 2.7) / 1.4); const w = 1.12 * (1 - 0.14 * nose ** 3); const tail = Math.max(0, (-x - 2.75) / 0.25); const t = 2.72 - 0.86 * nose ** 1.6 - tail * tail * 0.15; const r = [[0.94, 0], [1, 0.08], [1, 0.42], [0.985, 0.62], [0.93, 0.84], [0.80, 0.94], [0.5, 0.99], [0, 1]].map(([a, b]) => [x, 0.42 + (t - 0.42) * b, w * a]); side.push([...r, ...r.slice(0, -1).reverse().map(([p, q, z]) => [p, q, -z])].reverse()); }
    const paint = { g: 'shiny', shade: false }; k.add(loft(side), '#2f6b62', paint); for (const e of [0, N]) { const c = side[e]; const f = c.map(([x, , z]) => [x, 0.42, z]); k.add(loft(e ? [c, f] : [f, c]), '#2f6b62', paint); } k.box(5.6, 0.36, 2.262, '#e6dfcf', -0.1, 0.66, 0, paint); k.box(5.7, 0.03, 2.28, '#c9ccd1', -0.1, 1.03, 0, { g: 'chrome', shade: false }); k.box(6.4, 0.24, 1.9, '#17181b', 0.3, 0.22, 0);
    k.box(0.06, 0.62, 1.7, '#10161c', 3.52, 1.5, 0, { g: 'glass', r: [0, 0, 0.62], shade: false });
    for (const s of [-1, 1]) { k.box(0.9, 0.62, 0.03, '#10161c', 2.35, 1.45, s * 1.105, { g: 'glass', shade: false }); k.cyl(0.11, 0.11, 0.05, '#fff4d8', 4.08, 0.86, s * 0.66, { g: 'neon', r: [0, 0, PI / 2] }); k.torus(0.12, 0.02, '#c9ccd1', 4.09, 0.885, s * 0.66, { r: [0, PI / 2, 0], g: 'chrome' }); } k.box(0.12, 0.12, 2.1, '#c9ccd1', 4.06, 0.42, 0, { g: 'chrome', round: 0.04 });
    for (const x of [-1.9, 2.6]) for (const z of [-1.02, 1.02]) { k.torus(0.31, 0.1, '#22242e', x, 0.42, z, { seg: 24 }); k.cyl(0.25, 0.25, 0.16, '#e6dfcf', x, 0.34, z, { r: [PI / 2, 0, 0], seg: 22, g: 'shiny' }); k.ball(0.09, '#c9ccd1', x, 0.42, z + Math.sign(z) * 0.09, { g: 'chrome', s: [1, 1, 0.5] }); }
    // Serving hatch.
    k.box(3.0, 1.05, 0.06, '#1c1713', -0.75, 1.32, 1.09, { shade: false }); k.box(2.8, 0.05, 0.05, '#7a4f2e', -0.75, 1.85, 1.12); for (let i = 0; i < 9; i++) k.cyl(0.045, 0.036, 0.11, ['#efe9da', '#9a5a34'][i % 2], -1.95 + i * 0.3, 1.9, 1.14, { seg: 10 }); k.box(0.7, 0.42, 0.06, '#c9ccd1', -1.5, 1.36, 1.13, { g: 'metal' }); for (const x of [-1.66, -1.34]) k.cyl(0.03, 0.03, 0.12, '#22242e', x, 1.36, 1.18, { seg: 8 });
    k.box(3.2, 0.06, 0.5, '#a7794c', -0.75, 1.25, 1.36); awning(k, 3.3, 2.5, 1.08, '#8a4a34', '#ece6d8', 1.1, -0.75); for (let i = 0; i < 3; i++) k.cyl(0.05, 0.04, 0.13, '#efe9da', -0.2 + i * 0.16, 1.31, 1.45, { seg: 12 });
    k.window(1.5, 0.6, -1.6, 1.45, -1.09, { turn: 2, frame: '#c9ccd1' }); k.window(1.5, 0.6, 0.6, 1.45, -1.09, { turn: 2, frame: '#c9ccd1' }); k.box(1.2, 0.2, 0.9, '#d5d6d3', -2, 2.7, 0, { g: 'metal' });
    if (level > 1) for (const x of [-4.1, -5.5]) {
      k.cyl(0.42, 0.42, 0.04, '#8a5a33', x, 0.82, 1.7, { seg: 26 }); k.cyl(0.03, 0.03, 0.78, '#24282d', x, 0.06, 1.7, { seg: 10 }); k.cyl(0.24, 0.27, 0.04, '#24282d', x, 0.02, 1.7, { seg: 20 });
      for (const s of [-1, 1]) { k.box(0.4, 0.04, 0.4, '#8a5a33', x + s * 0.02, 0.48, 1.7 + s * 0.78); k.box(0.4, 0.42, 0.03, '#8a5a33', x + s * 0.02, 0.56, 1.7 + s * 0.97); for (const u of [-0.17, 0.17]) for (const v of [-0.17, 0.17]) k.cyl(0.014, 0.014, 0.48, '#24282d', x + u, 0, 1.7 + s * 0.78 + v, { seg: 6 }); }
    }
    if (level > 2) { bulbs(k, 7, 3.2, 2.2, 18, -1.5); for (const x of [-5, 2]) k.cyl(0.03, 0.035, 3.2, '#3a3d42', x, 0, 2.2, { seg: 8 }); }
    add(sign('COFFEE', { w: 1.9, h: 0.42, fg: '#f2ead8' }), -0.75, 3.02, 0.72, 2.2, 0.55, '#3a2a20', k); for (const x of [-1.4, -0.1]) k.box(0.05, 0.25, 0.05, '#24282d', x, 2.6, 0.6);
  },
  bikes(k, g, add, level) {
    path(k, 11.8, 8.4); const top = block(k, { w: 11.2, h: 5.4, d: 7.6, wall: null, g: 'brick', trim: '#3c4248', tg: 'metal' }); const z = 3.8; const f = '#d9d3c4';
    shopfront(k, 5.6, 2.7, -2.4, z, '#22303a'); door(k, 2.2, z, '#22303a', 1.1, 2.3, { wood: false }); k.window(1.9, 1.5, 4.3, 1.1, z, { g: 'winA', frame: '#22303a' }); awning(k, 6.0, 3.45, z, '#2f4a5c', '#e9e2d2', 1.2, -2.4);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) k.window(1.2, 0.8, x, 3.75, z, { frame: f }); for (const s of [-1, 1]) for (const q of [-2.2, 0.4]) k.window(1.3, 1.6, s * 5.6, 1.7, q, { turn: s, frame: f }); for (const x of [-3.2, 0, 3.2]) k.window(1.3, 1.6, x, 1.7, -3.8, { turn: 2, frame: f });
    pipe(k, 5.5, 3.9, 5.2); pipe(k, -5.5, -3.9, 5.2); ac(k, -5.82, 3.6, -0.9, -1); vents(k, top, [[-3.4, -1.8, 'hut'], [1, -2], [2, 0.6]]);
    ['#8a2f2a', '#2f5c7a', '#b8862c', '#3c5f48'].slice(0, level + 1).forEach((c, i) => bike(k, -4.7 + i * 1.05, 5.1, c, 1.05, 0.1, 1.15)); k.box(4.4, 0.04, 0.05, '#8b8e92', -3.1, 0.55, 4.9, { g: 'metal' }); for (const x of [-5.2, -1]) k.box(0.05, 0.5, 0.05, '#8b8e92', x, 0.1, 4.9, { g: 'metal' });
    bike(k, 3.3, 2.6, '#8a2f2a', 2.0, top + 0.5); k.box(3.6, 0.5, 0.2, '#3c4248', 3.3, top, 2.6, { g: 'metal' }); planter(k, 4.4, 4.4, 1.4);
    if (level > 1) for (let i = 0; i < 3; i++) k.box(1.5, 0.06, 2.4, '#1c2c44', -0.6 + i * 1.7, top + 0.5, -1.2, { r: [0.4, 0, 0], g: 'glass' }); if (level > 2) bulbs(k, 11, 3.9, 5.0, 24); for (const x of [-4, -1]) lampArm(k, x, 6.25, z + 0.2);
    add(sign('WHEEL HOUSE', { w: 4.6, h: 0.8, fg: '#f2ead8' }), -2.4, 5.75, z + 0.3, 5, 0.95, '#22303a', k);
  },
  arcade(k, g, add, level) {
    const n = k.grime > 0.4 ? 'solid' : 'neon'; path(k, 12.8, 9.2); const top = block(k, { w: 12.2, h: 7, d: 8.6, wall: '#4a4458', g: 'brickw', trim: '#26222f', tg: 'metal', plinth: '#3a3742' }); const z = 4.3; const f = '#26222f';
    k.box(12.3, 0.95, 0.5, '#1d1a25', 0, 2.95, z + 0.1, { g: 'metal', shade: false }); for (const [y, c] of [[2.92, '#ff4f8f'], [3.9, '#4fd8ff']]) k.box(12.3, 0.05, 0.06, c, 0, y, z + 0.37, { g: n }); for (const x of [-6.05, 6.05]) k.box(0.05, 3.9, 0.06, '#ff4f8f', x, 3.0, z + 0.05, { g: n });
    for (const x of [-4.1, 4.1]) { shopfront(k, 3.2, 2.5, x, z, '#1d1a25'); for (let i = 0; i < 3; i++) { k.box(0.5, 1.3, 0.05, '#22202c', x - 1 + i, 0.8, z + 0.05, { shade: false }); k.box(0.36, 0.3, 0.02, ['#4fd8ff', '#ff4f8f', '#9dff7a'][i], x - 1 + i, 1.55, z + 0.085, { g: n }); } }
    for (const x of [-0.78, 0.78]) { k.box(1.4, 2.5, 0.06, '#10161c', x, 0.12, z + 0.04, { g: 'glass', shade: false }); k.box(0.03, 0.9, 0.05, '#c9ccd1', x - Math.sign(x) * 0.55, 0.9, z + 0.1, { g: 'chrome' }); } k.box(3.2, 0.1, 0.16, '#c9ccd1', 0, 2.62, z + 0.06, { g: 'metal' });
    for (const x of [-4.4, 4.4]) k.window(2, 1.2, x, 4.6, z, { frame: f }); for (const s of [-1, 1]) for (const q of [-2.6, 0, 2.4]) for (const y of [1.4, 4.5]) k.window(1.3, 1.5, s * 6.1, y, q, { turn: s, frame: f }); for (const x of [-4, 0, 4]) for (const y of [1.4, 4.5]) k.window(1.3, 1.5, x, y, -4.3, { turn: 2, frame: f }); pipe(k, -6.0, -4.4, 6.8); ac(k, 6.32, 3.4, -1.3, 1); ac(k, 6.32, 3.4, 1.2, 1);
    const inv = ['0010000100', '0001001000', '0011111100', '0110110110', '1111111111', '1011111101', '1010000101', '0001101100']; inv.forEach((row, r) => [...row].forEach((b, c) => b === '1' && k.box(0.2, 0.2, 0.08, '#9dff7a', 4.0 + (c - 4.5) * 0.23, top + 2.3 - r * 0.23, 2.6, { g: n }))); for (const x of [3.2, 4.8]) k.box(0.06, 2.4, 0.06, '#3a3d42', x, top, 2.5, { g: 'metal' });
    vents(k, top, [[-3.6, -1.6, 'ac'], [-1.4, -1.8, 'ac'], [3, -2, 'hut'], [-4.5, 1.5]]);
    if (level > 1) { k.box(3.4, 1.5, 2.6, '#38344a', -3.2, top, 1.6, { g: 'stucco' }); k.window(2.6, 0.9, -3.2, top + 0.3, 2.9, { g: 'winA', frame: f }); k.box(3.5, 0.05, 2.7, '#4fd8ff', -3.2, top + 1.5, 1.6, { g: n }); } if (level > 2) bulbs(k, 12, 4.25, 5.1, 26);
    add(sign('NEON ARCADE', { w: 5.6, h: 1.1, fg: '#ffd9ea', glow: k.grime < 0.4 }), 0, 5.25, z + 0.2, 6, 1.35, '#15121c', k); for (const y of [4.53, 5.93]) k.box(6, 0.04, 0.05, '#ff4f8f', 0, y, z + 0.22, { g: n });
  },
  flats(k, g, add, level) {
    const fl = 5; const h = 2.65; const st = { g: 'stone', shade: false }; const f = '#e6e1d5'; path(k, 12.4, 9.4); k.box(11.2, 3.1, 8.2, '#b9ad98', 0, 0.12, 0, { g: 'stone' }); k.box(11.5, 0.22, 8.5, '#d8d0bf', 0, 3.2, 0, st); const top0 = 3.4 + fl * h; k.box(11.1, fl * h, 8.1, '#a8674c', 0, 3.4, 0, { g: 'brick', shade: false });
    for (const x of [-5.4, 5.4]) for (const z of [-3.9, 3.9]) for (let i = 0; i < fl * 3; i++) k.box(0.4, 0.5, 0.4, '#d8d0bf', x, 3.5 + i * (h / 3), z, st);
    for (let q = 0; q < fl; q++) {
      const y = 3.4 + q * h; if (q) k.box(11.24, 0.12, 8.24, '#d8d0bf', 0, y - 0.05, 0, st);
      for (let i = 0; i < 4; i++) {
        const x = -4.05 + i * 2.7;
        if (!((i + q) % 2 || level > 2)) { k.window(1.25, 1.5, x, y + 0.72, 4.05, { frame: f }); k.box(1.7, 0.14, 0.2, '#d8d0bf', x, y + 2.32, 4.08, st); continue; }
        k.window(1.35, 2.0, x, y + 0.22, 4.05, { frame: f, cross: false }); k.box(2.05, 0.12, 0.95, '#cfc7b6', x, y + 0.02, 4.55, { g: 'concrete', shade: false }); k.box(2.05, 0.04, 0.04, '#24282d', x, y + 1.02, 5.0); for (const s of [-1, 1]) k.box(0.04, 0.04, 0.9, '#24282d', x + s, y + 1.02, 4.56);
        for (let j = 0; j < 14; j++) k.box(0.018, 0.9, 0.018, '#24282d', x - 1 + j * 0.154, y + 0.13, 5.0, { shade: false }); for (const s of [-1, 1]) for (let j = 0; j < 5; j++) k.box(0.018, 0.9, 0.018, '#24282d', x + s, y + 0.13, 4.2 + j * 0.18, { shade: false }); if ((i * 2 + q) % 3 === 0 || level > 2) cards(k, x + 0.6, y + 0.5, 4.75, 0.3, 12, '#5f8040', [1.3, 1, 0.7]);
      }
      for (const s of [-1, 1]) for (const z of [-2.6, 0, 2.6]) k.window(1.15, 1.45, s * 5.55, y + 0.72, z, { turn: s, frame: f }); for (const x of [-4, -1.35, 1.35, 4]) k.window(1.15, 1.45, x, y + 0.72, -4.05, { turn: 2, frame: f }); if (q % 2) ac(k, 5.75, y + 0.2, -1.3, 1); if (q === 2) ac(k, -5.75, y + 0.2, 1.3, -1);
    }
    k.box(11.6, 0.3, 8.6, '#d8d0bf', 0, top0, 0, st); k.box(11.9, 0.16, 8.9, '#e2dbcb', 0, top0 + 0.3, 0, st); for (const s of [-1, 1]) { k.box(11.3, 0.7, 0.24, '#a8674c', 0, top0 + 0.46, s * 4.0, { g: 'brick', shade: false }); k.box(0.24, 0.7, 8.0, '#a8674c', s * 5.5, top0 + 0.46, 0, { g: 'brick', shade: false }); } const top = top0 + 0.5; k.box(11, 0.06, 8, '#77746f', 0, top - 0.05, 0, { g: 'gravel', shade: false });
    k.cyl(1.05, 1.05, 1.7, '#8a6a4a', 3.3, top + 1.3, -1.6, { seg: 24, g: 'planks' }); k.cyl(0.05, 1.2, 0.7, '#6b5a4c', 3.3, top + 3, -1.6, { seg: 24, g: 'roof' }); for (const y of [1.5, 2.1, 2.7]) k.torus(1.06, 0.02, '#3a3d42', 3.3, top + y, -1.6, { r: [PI / 2, 0, 0], rows: 5 }); for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) k.box(0.12, 1.3, 0.12, '#4a4f54', 3.3 + x, top, -1.6 + z, { g: 'metal' });
    vents(k, top, [[-3, -2, 'hut'], [0, -2.4, 'ac'], [-0.6, 0.6]]); if (level > 1) for (let i = 0; i < 5; i++) { k.box(1.3, 0.5, 0.7, '#6a5a4a', -4.4 + i * 1.6, top, 2.9, { g: 'planks' }); cards(k, -4.4 + i * 1.6, top + 0.8, 2.9, 0.55, 22, i % 2 ? '#5f8040' : '#6f8f45', [1.1, 0.9, 0.7]); }
    door(k, 0, 4.1, '#2c3a34', 1.7, 2.4); for (const x of [-3.7, 3.7]) shopfront(k, 2.6, 2.3, x, 4.1, '#2c3a34'); awning(k, 2.6, 3.0, 4.15, '#2f4a3c', '#2f4a3c', 1.2); for (const x of [-1.8, 1.8]) lampArm(k, x, 2.3, 4.2); for (const x of [-5.2, 5.2]) planter(k, x, 4.75, 0.7); pipe(k, -5.62, -4.15, top0);
    add(sign('SUNSET FLATS', { w: 4.0, h: 0.62, fg: '#f2ead8' }), 0, top + 1.05, 4.2, 4.4, 0.8, '#2c3a34', k);
  },
  studio(k, g, add, level) {
    const n = k.grime > 0.4 ? 'solid' : 'neon'; const me = { g: 'metal', shade: false }; const cu = { g: 'curtain', shade: false, scale: 0.69 }; path(k, 13.4, 10); k.box(12.4, 7, 9, '#5d7488', 0, 0.12, 0, cu); k.box(12.7, 0.35, 9.3, '#3a434c', 0, 7.1, 0, me); k.box(9, 8, 7, '#5d7488', 0, 7.45, -0.4, cu); k.box(9.3, 0.35, 7.3, '#3a434c', 0, 15.45, -0.4, me);
    for (let i = 0; i < 7; i++) k.box(0.1, 7, 0.22, '#aeb4b9', -6.15 + i * 2.05, 0.12, 4.55, me); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.box(0.22, 7, 0.1, '#aeb4b9', s * 6.25, 0.12, -4.4 + i * 2.2, me); for (let i = 0; i < 4; i++) k.box(0.22, 8, 0.1, '#aeb4b9', s * 4.55, 7.45, -3.8 + i * 2.25, me); }
    // The big screen.
    k.box(7.0, 4.3, 0.3, '#15171b', 0, 9.2, 3.2, { shade: false }); const c = ['#ff5a8c', '#46c8f0', '#ffc04a', '#8ae07a', '#a58cf0']; k.box(6.6, 3.9, 0.02, k.grime > 0.4 ? '#22252b' : '#101a30', 0, 9.4, 3.36, { g: n }); for (let i = 0; i < 27; i++) { const hh = 0.4 + Math.abs(Math.sin(i * 1.3) * Math.cos(i * 0.37)) * 2.6; k.box(0.17, hh, 0.02, c[Math.floor(i / 6) % 5], -3.05 + i * 0.235, 9.6, 3.38, { g: n }); }
    k.cyl(0.05, 0.1, 5, '#b9bcc0', 2.6, 15.7, -1, { g: 'metal' }); for (let i = 0; i < 4; i++) k.box(0.7 - i * 0.12, 0.03, 0.03, '#b9bcc0', 2.6, 17 + i * 0.8, -1, { g: 'metal' }); k.ball(0.1, '#ff3a2c', 2.6, 20.8, -1, { g: 'neon' }); k.add(new THREE.SphereGeometry(1.7, 28, 10, 0, PI * 2, 0, 0.75), '#dfe1e0', { p: [-2.4, 17.9, -0.9], r: [2.3, 0, 0.3], g: 'shell', shade: false }); k.box(0.16, 1.4, 0.16, '#6d7276', -2.4, 15.8, -1.4, { g: 'metal' }); vents(k, 15.8, [[0.4, -2.4, 'ac'], [3, -2.6, 'ac']]); vents(k, 7.45, [[5.4, -2, 'ac'], [-5.4, -2.4, 'ac']]);
    k.box(3.8, 0.16, 2.2, '#3a434c', 0, 3.0, 5.4, me); for (const x of [-1.7, 1.7]) k.cyl(0.05, 0.05, 2.9, '#aeb4b9', x, 0.12, 6.3, { g: 'metal' }); for (const x of [-0.8, 0.8]) { k.box(1.5, 2.7, 0.06, '#10161c', x, 0.14, 4.62, { g: 'glass', shade: false }); k.box(0.03, 1.1, 0.05, '#c9ccd1', x - Math.sign(x) * 0.6, 0.9, 4.7, { g: 'chrome' }); } k.box(1.8, 0.015, 2.6, '#7a2430', 0, 0.12, 6, { g: 'fabric', shade: false }); for (const x of [-4.4, 4.4]) planter(k, x, 5.2, 2.2);
    if (level > 1) for (const x of [-5.6, 5.6]) { k.box(0.7, 8.6, 0.7, '#4a555f', x, 7.45, 3.6, { g: 'metal' }); k.box(0.74, 0.08, 0.74, '#46c8f0', x, 16.0, 3.6, { g: n }); k.box(0.05, 8.4, 0.05, '#46c8f0', x, 7.5, 3.97, { g: n }); } if (level > 2) bulbs(k, 12, 7.9, 4.8, 28);
    add(sign('SKYLINE', { w: 4.2, h: 0.85, fg: '#ffffff', glow: k.grime < 0.4 }), 0, 14.6, 3.35, 4.6, 1.05, '#15171b', k);
  },
};
export const SIZE = { garage: [11.6, 9], scrap: [14, 9], bank: [12.6, 10], lemon: [4, 2.4], coffee: [8.4, 3], bikes: [11.8, 8.4], arcade: [12.8, 9.2], flats: [12, 9], studio: [13, 9.6] };

export function makePlace(id, { level = 1, grime = 0 } = {}) {
  const k = new Kit(grime); const signs = [];
  const add = (mesh, x, y, z, w, h, bg, kit) => { if (bg) kit.box(w, h, 0.12, bg, x, y - h / 2, z - 0.07, { shade: false }); mesh.position.set(x, y, z); signs.push(mesh); };
  PLACES[id](k, null, add, level);
  if (grime > 0.3) {
    // Boarded up, with weeds and rubbish, so fixing it feels like a real change.
    const [w, d] = SIZE[id]; const small = w < 9; const z = { lemon: 0.72, coffee: 1.5, bikes: 4.05, arcade: 4.75, flats: 4.35, studio: 4.85 }[id] ?? d / 2;
    const n = Math.round((small ? 4 : 11) * grime); for (let i = 0; i < n; i++) { const x = -w * 0.38 + ((i * 0.37) % 0.8) * w * (small ? 0.7 : 1); const y = small ? 0.5 + (i % 3) * 0.45 : 0.7 + (i % 4) * 0.55; k.box(small ? 1.3 : 2.4, 0.2, 0.05, ['#8a7a62', '#7a6650', '#96886e'][i % 3], x, y, z + (i % 3) * 0.05, { r: [0, 0, ((i % 3) - 1) * 0.16 + 0.05], clean: true, g: 'wood' }); }
    for (let i = 0; i < 8; i++) cards(k, -w / 2 + (i / 7) * w, 0.22, z + 0.5 + (i % 2) * 0.4, 0.28 + (i % 3) * 0.1, 9, '#8a8a4a', [1, 0.9, 1]); for (let i = 0; i < 5; i++) k.box(0.3, 0.02, 0.22, '#cfc9b8', -w * 0.4 + i * w * 0.19, 0.13, z + 0.9 + (i % 3) * 0.3, { r: [0, i, 0.1], clean: true });
  }
  const group = k.build(); signs.forEach((s) => { if (grime > 0.3 && s.material.color) s.material.color.set('#8b857a'); group.add(s); }); return group;
}

// Your tower: one floor for every net worth milestone, topped with the Empire Climb chevron.
export function makeTower(floors) {
  const k = new Kit(); path(k, 15, 13); k.box(13, 0.3, 11, '#b9b5ac', 0, 0.12, 0, { g: 'pave', shade: false }); let y = 0.42; const gold = '#c79a3c'; const me = { g: 'metal', shade: false };
  if (!floors) {
    k.box(11, 0.06, 9, null, 0, y, 0, { g: 'dirt', shade: false }); k.box(9, 0.35, 7, '#a9a69e', 0, y, 0, { g: 'concrete' });
    for (const x of [-4, 0, 4]) for (const z of [-3, 3]) { const hh = 1.5 + (x ? 0.9 : 0.3); k.box(0.45, hh, 0.45, '#a9a69e', x, y, z, { g: 'concrete' }); for (const u of [-0.13, 0.13]) for (const v of [-0.13, 0.13]) k.cyl(0.018, 0.018, 0.7, '#7a4a30', x + u, y + hh - 0.1, z + v, { seg: 6 }); }
    for (const x of [-6.2, 6.2]) for (let i = 0; i < 4; i++) { k.box(0.05, 1.3, 2.4, '#b07a34', x, 0.3, -3.8 + i * 2.5, { g: 'metal' }); k.box(0.08, 0.2, 2.4, '#e6e1d5', x, 0.9, -3.8 + i * 2.5); } for (let i = 0; i < 3; i++) k.box(1.6, 0.12, 0.9, '#8a5a33', 5, 0.42 + i * 0.13, 4.2); k.cyl(0.5, 0.35, 0.8, '#b8862c', -5, 0.9, 4, { r: [0.6, 0, 0], g: 'metal', seg: 20 }); k.box(0.8, 0.5, 0.9, '#6d7276', -5, 0.42, 4, { g: 'metal' });
  }
  for (let f = 0; f < floors; f++) {
    const step = Math.floor(f / 4); const w = 10 - step * 1.5; const d = 8 - step * 1.2; const h = 2.7; k.box(w - 0.3, h, d - 0.3, f % 2 ? '#64798c' : '#5c7184', 0, y, 0, { g: 'curtain', shade: false, scale: 0.844 }); k.box(w + 0.1, 0.26, d + 0.1, f % 4 === 3 ? gold : '#c5c2ba', 0, y + h - 0.26, 0, { g: f % 4 === 3 ? 'chrome' : 'concrete', shade: false });
    const n = Math.round(w / 1.4); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) k.box(0.08, h, 0.16, '#d3d0c8', -w / 2 + 0.1 + (i * (w - 0.2)) / n, y, s * (d / 2 - 0.1), me); const m = Math.round(d / 1.4); for (let i = 1; i < m; i++) for (const s of [-1, 1]) k.box(0.16, h, 0.08, '#d3d0c8', s * (w / 2 - 0.1), y, -d / 2 + (i * d) / m, me); y += h;
  }
  if (floors) {
    k.box(3.2, 0.4, 3.2, '#c5c2ba', 0, y, 0, { g: 'concrete' }); for (const s of [-1, 1]) k.box(2.3, 0.55, 0.7, gold, s * 0.93, y + 1.35, 0, { r: [0, 0, -s * 0.52], g: 'chrome', shade: false }); k.box(0.3, 1.2, 0.3, '#d3d0c8', 0, y + 0.4, 0, { g: 'metal' });
    for (const x of [-0.75, 0.75]) k.box(1.4, 2.2, 0.08, '#10161c', x, 0.42, 4.0, { g: 'glass', shade: false }); k.box(3.6, 0.12, 1.5, gold, 0, 2.75, 4.6, { g: 'chrome', shade: false }); for (const x of [-5.4, 5.4]) planter(k, x, 4.6, 1.6, 0.4);
  }
  const g = k.build(); g.userData.top = y + 2; return g;
}
