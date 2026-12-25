import * as THREE from 'three';
import { Kit, sign, bothSides, skins, skinDark } from './kit.js';
import { BIZ } from './data.js';
import { EMPTY, textOn, signText, dusty, nameBoard, tallSign, saleSign, unlit } from './signs.js';
import { mergeGeometries } from './../vendor/BufferGeometryUtils.js';

const PI = Math.PI;
const GOLD = '#ffc83d';
const NAVY = '#1b2747';

// ---------- people ----------
export const SKINS = ['#ffd9b8', '#f0b98d', '#c98d5e', '#9a6238', '#6b4226'];
export const SHIRTS = ['#ff5d47', '#ffc02e', '#22c58b', '#2e9bff', '#8b5cf6', '#ff7eb6'];
export const HAIRS = ['short', 'long', 'curly', 'cap', 'hijab'];
export const LOOKS = [
  { skin: 1, shirt: '#ff7eb6', hair: 'long', hairColor: '#3a2417' },
  { skin: 2, shirt: '#ffc02e', hair: 'hijab', hairColor: '#2aa3a0' },
  { skin: 0, shirt: '#2e9bff', hair: 'short', hairColor: '#e0a13a' },
  { skin: 3, shirt: '#f4f4f4', hair: 'curly', hairColor: '#20140e' },
  { skin: 4, shirt: '#22c58b', hair: 'short', hairColor: '#17100c' },
  { skin: 3, shirt: '#8b5cf6', hair: 'long', hairColor: '#20140e' },
  { skin: 0, shirt: '#30343f', hair: 'cap', hairColor: '#ff5d47' },
  { skin: 1, shirt: '#1f7a8c', hair: 'curly', hairColor: '#7a4a24' },
];

// What a person is made of, each part around the point where it turns.
function drawPerson(K, { skin = 1, shirt = '#ff5d47', hair = 'short', hairColor = '#3a2417', pants = '#34416b', shoes = '#ffffff' } = {}) {
  const sk = SKINS[skin] || skin; const body = new K(); const head = new K();
  body.box(0.56, 0.62, 0.36, shirt, 0, 0.5, 0, { round: 0.15, seg: 3 });
  body.box(0.5, 0.16, 0.34, pants, 0, 0.43, 0, { round: 0.07 });
  head.box(0.74, 0.68, 0.66, sk, 0, 0, 0, { round: 0.27, seg: 4 });
  for (const s of [-1, 1]) {
    head.ball(0.062, '#1c1a24', s * 0.165, 0.33, 0.325, { s: [0.85, 1.25, 0.5] });
    head.ball(0.02, '#ffffff', s * 0.165 + 0.018, 0.365, 0.352);
    head.ball(0.05, '#ff8f7a', s * 0.26, 0.21, 0.3, { s: [1, 0.6, 0.4] });
  }
  head.torus(0.075, 0.016, '#7c2d2a', 0, 0.225, 0.325, { arc: PI * 0.8, r: [0, 0, PI + PI * 0.1], seg: 10 });
  if (hair === 'hijab') {
    head.box(0.84, 0.76, 0.6, hairColor, 0, -0.01, -0.1, { round: 0.3, seg: 4 });
    head.torus(0.35, 0.075, hairColor, 0, 0.33, 0.2, { s: [1, 0.96, 1] });
    head.box(0.62, 0.22, 0.5, hairColor, 0, -0.14, 0, { round: 0.1 });
  } else {
    head.box(0.8, 0.3, 0.72, hairColor, 0, 0.45, -0.03, { round: 0.14, seg: 3 });
    head.box(0.8, 0.5, 0.24, hairColor, 0, 0.2, -0.25, { round: 0.11 });
    if (hair === 'short') head.box(0.5, 0.18, 0.2, hairColor, 0.1, 0.52, 0.27, { round: 0.08, r: [0, 0, -0.12] });
    if (hair === 'long') { head.box(0.82, 0.75, 0.26, hairColor, 0, -0.16, -0.24, { round: 0.12 }); for (const s of [-1, 1]) head.box(0.14, 0.6, 0.3, hairColor, s * 0.38, 0, -0.06, { round: 0.06 }); }
    if (hair === 'curly') for (let i = 0; i < 13; i++) { const a = (i / 13) * PI * 2; head.ball(0.19, hairColor, Math.cos(a) * 0.32, 0.62 - (i % 2) * 0.1, Math.sin(a) * 0.28 - 0.06, { seg: 8, rows: 6 }); }
    if (hair === 'cap') { head.box(0.84, 0.3, 0.76, hairColor, 0, 0.48, 0, { round: 0.14 }); head.box(0.56, 0.07, 0.4, hairColor, 0, 0.48, 0.45, { round: 0.03 }); }
  }
  const limb = (color, len, w, tip, tipD) => { const k = new K(); k.box(w, len, w, color, 0, -len, 0, { round: w * 0.4 }); k.box(w * 1.08, 0.13, tipD, tip, 0, -len - 0.04, (tipD - w) / 2, { round: 0.05 }); return k; };
  return { body, head, legL: limb(pants, 0.46, 0.2, shoes, 0.32), legR: limb(pants, 0.46, 0.2, shoes, 0.32), armL: limb(shirt, 0.42, 0.16, sk, 0.16), armR: limb(shirt, 0.42, 0.16, sk, 0.16) };
}
function join(root, parts) {
  parts.head.position.y = 1.12; parts.legL.position.set(-0.14, 0.5, 0); parts.legR.position.set(0.14, 0.5, 0); parts.armL.position.set(-0.35, 1.04, 0); parts.armR.position.set(0.35, 1.04, 0); parts.armL.rotation.z = -0.14; parts.armR.rotation.z = 0.14;
  Object.values(parts).forEach((p) => root.add(p)); root.userData = parts; return root;
}
export const makePerson = (look) => join(new THREE.Group(), Object.fromEntries(Object.entries(drawPerson(Kit, look)).map(([k, v]) => [k, v.build()])));

// The same person as one single mesh with bones, for townspeople who walk around in numbers: the graphics card draws them in one go
// instead of six. Everybody with the same look shares one shape. Far away, and in the shadow, they are drawn simpler.
class Few extends Kit { box(w, h, d, c, x, y, z, o = {}) { return super.box(w, h, d, c, x, y, z, { ...o, seg: 1 }); } ball(r, c, x, y, z, o = {}) { return super.ball(r, c, x, y, z, { ...o, seg: 7, rows: 5 }); } torus(r, t, c, x, y, z, o = {}) { return super.torus(r, t, c, x, y, z, { ...o, seg: 8, rows: 4 }); } }
const FAR = 26; const looks = new Map(); const eye = new THREE.Vector3();
function skinOf(look) {
  const key = JSON.stringify(look || {}); if (looks.has(key)) return looks.get(key); const list = []; const count = [0, 0]; const bones = ['body', 'head', 'legL', 'legR', 'armL', 'armR'];
  const take = (parts, i) => bones.forEach((b, n) => { for (const g of Object.values(parts[b].parts).flat()) { const c = g.attributes.position.count; const at = new Uint8Array(c * 4); const w = new Uint8Array(c * 4); for (let v = 0; v < c; v++) { at[v * 4] = n; w[v * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(at, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); list.push(g); count[i] += g.index.count; } });
  take(drawPerson(Kit, look), 0); take(drawPerson(Few, look), 1); const geo = mergeGeometries(list); list.forEach((g) => g.dispose()); const o = { geo, near: [0, count[0]], far: count }; looks.set(key, o); return o;
}
export function makeWalker(look) {
  const { geo, near, far } = skinOf(look); const bone = () => new THREE.Bone(); const parts = { body: bone(), head: bone(), legL: bone(), legR: bone(), armL: bone(), armR: bone() }; const root = join(new THREE.Group(), parts); const list = Object.values(parts);
  const m = new THREE.SkinnedMesh(geo, skins.solid); m.customDepthMaterial = skinDark; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.3); m.castShadow = m.receiveShadow = true; root.add(m); m.bind(new THREE.Skeleton(list, list.map(() => new THREE.Matrix4())), new THREE.Matrix4());
  m.onBeforeRender = (r, s, cam) => geo.setDrawRange(...(eye.setFromMatrixPosition(m.matrixWorld).distanceTo(cam.position) > FAR ? far : near)); m.onBeforeShadow = () => geo.setDrawRange(...far); return root;
}
// Takes somebody away again. The shape stays for the next one who looks like that.
export const freeWalker = (o) => { o.removeFromParent(); o.traverse((q) => q.skeleton?.dispose()); };

export function posePerson(person, t, speed, mode = 'walk') {
  // Players have knees and elbows as well, and their heads are higher up.
  const { legL, legR, armL, armR, body, head, bend, headY: high = 1.12 } = person.userData;
  if (mode === 'ride') {
    legL.rotation.x = 0.25; legR.rotation.x = -0.25;
    armL.rotation.x = -0.5; armR.rotation.x = 0.3 + Math.sin(t * 3) * 0.08;
    body.rotation.x = 0.06; head.position.y = high; bend?.(person, t, speed, mode);
    return;
  }
  if (mode === 'sit') { legL.rotation.x = legR.rotation.x = -1.4; armL.rotation.x = armR.rotation.x = -1.1; head.position.y = high; body.rotation.x = 0; bend?.(person, t, speed, mode); return; }
  if (mode === 'work') {
    legL.rotation.x = legR.rotation.x = 0; armL.rotation.x = -1.3 + Math.sin(t * 16) * 0.4; armR.rotation.x = -1.3 - Math.sin(t * 16) * 0.4;
    head.position.y = high + Math.abs(Math.sin(t * 16)) * 0.02; bend?.(person, t, speed, mode);
    return;
  }
  const a = Math.min(1, speed / 4) * 0.85;
  const s = Math.sin(t * (6 + speed * 0.75));
  legL.rotation.x = s * a; legR.rotation.x = -s * a;
  armL.rotation.x = -s * a * 0.9; armR.rotation.x = s * a * 0.9;
  head.position.y = high + (speed > 0.2 ? Math.abs(s) * 0.045 : Math.sin(t * 2) * 0.012);
  body.rotation.x = Math.min(0.12, speed * 0.01); bend?.(person, t, speed, mode);
}

// ---------- cars on the road ----------
export function car(k, color) {
  k.box(1.7, 0.55, 3.9, color, 0, 0.32, 0, { round: 0.2, seg: 3, g: 'shiny' });
  k.box(1.45, 0.62, 2, '#2b3a55', 0, 0.8, -0.15, { round: 0.2, seg: 3, g: 'shiny' });
  k.box(1.48, 0.1, 1.5, color, 0, 1.38, -0.15, { round: 0.05, g: 'shiny' });
  for (const x of [-0.8, 0.8]) for (const z of [-1.2, 1.2]) {
    k.cyl(0.36, 0.36, 0.26, '#20222b', x, 0.23, z, { r: [0, 0, PI / 2], seg: 18 });
    k.cyl(0.18, 0.18, 0.28, '#d8dde6', x, 0.22, z, { r: [0, 0, PI / 2], seg: 10 });
  }
  for (const x of [-0.55, 0.55]) { k.box(0.34, 0.14, 0.06, '#fff6c9', x, 0.58, 1.94, { g: 'neon' }); k.box(0.34, 0.12, 0.06, '#ff4a3d', x, 0.58, -1.94, { g: 'neon' }); }
  return k;
}

// ---------- places ----------
// All face +z with the front centre of the lot at z = d / 2.
function shell(k, w, h, d, wall, trim, base = '#d9d3c7') {
  k.box(w + 0.4, 0.3, d + 0.4, base);
  k.box(w, h, d, wall, 0, 0.3, 0);
  k.box(w + 0.5, 0.45, d + 0.5, trim, 0, h + 0.3, 0, { round: 0.1 });
}
function awning(k, w, y, z, a, b = '#ffffff', depth = 1.5) {
  const n = Math.max(3, Math.round(w / 0.8));
  for (let i = 0; i < n; i++) k.box(w / n, 0.12, depth, i % 2 ? b : a, -w / 2 + (i + 0.5) * (w / n), y, z + depth / 2 - 0.1, { r: [0.38, 0, 0] });
}
const shift = (m, z) => { m.geometry.translate(0, 0, z); return m; };
const door = (k, x, z, c = '#5b3a29', w = 1.5, h = 2.5) => { k.box(w + 0.3, h + 0.18, 0.16, '#ffffff', x, 0.3, z); k.box(w, h, 0.2, c, x, 0.3, z + 0.02); k.box(w * 0.7, h * 0.5, 0.06, '#cfe8f5', x, 1.4, z + 0.12); k.ball(0.07, GOLD, x + w * 0.36, 1.45, z + 0.16); };
function bulbs(k, w, y, z, n = 10) { for (let i = 0; i < n; i++) { const u = i / (n - 1); k.ball(0.1, ['#ffe08a', '#ff9d7a', '#9fe8ff'][i % 3], -w / 2 + u * w, y - Math.sin(u * PI) * 0.5, z, { g: 'neon', seg: 8, rows: 6 }); } }

const PLACES = {
  garage(k, g, add) {
    shell(k, 11, 4.4, 8, '#f2efe6', '#2e9bff');
    k.box(5.6, 3.3, 0.2, '#232838', -1.8, 0.3, 4); k.box(6, 0.35, 0.4, '#ffffff', -1.8, 3.5, 4.05); k.box(5.6, 0.5, 0.3, '#c8d0de', -1.8, 3.1, 4.1);
    k.window(2, 1.4, 3.6, 1.5, 4.02, { g: 'winA' });
    k.box(3.2, 0.16, 1.3, '#b97a45', -1.8, 1.0, 5, { round: 0.05 }); for (const x of [-3.2, -0.4]) k.box(0.16, 1, 1, '#8a5a33', x, 0, 5);
    k.box(0.7, 0.45, 0.4, '#ff5d47', -2.8, 1.16, 4.9, { round: 0.06 }); k.box(0.35, 0.09, 0.09, '#30343f', -2.8, 1.62, 4.9);
    k.torus(0.42, 0.17, '#22242e', 4.9, 0.6, 4.7, { r: [0, 0.5, 0] }); k.torus(0.42, 0.17, '#22242e', 5, 0.2, 5.1, { r: [PI / 2, 0, 0] });
    add(sign('MY GARAGE', { w: 6, h: 1.3, fg: '#1b2747' }), 0, 5.6, 4.2, 6.6, 1.5, '#ffc83d', k);
  },
  scrap(k, g, add) {
    k.box(14, 0.12, 9, '#b7a58c'); for (let i = 0; i < 8; i++) for (const z of [-4.4]) k.box(1.68, 2.2, 0.14, i % 2 ? '#8fa3b0' : '#7b919f', -6.1 + i * 1.75, 0, z);
    for (const x of [-6.95, 6.95]) for (let i = 0; i < 4; i++) k.box(0.14, 2.2, 2, i % 2 ? '#8fa3b0' : '#7b919f', x, 0, -3.3 + i * 2.05);
    const c = ['#ff5d47', '#2e9bff', '#ffc02e', '#22c58b', '#c8d0de', '#8b5cf6'];
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 34; i++) { const a = rnd() * 6; const r = rnd() * 2.3; const y = Math.max(0.1, 2.1 - r * 0.95) * rnd(); k.box(0.5 + rnd(), 0.4 + rnd() * 0.6, 0.5 + rnd(), c[i % 6], -3.6 + Math.cos(a) * r, y, -1.6 + Math.sin(a) * r, { r: [rnd(), rnd() * 3, rnd()], round: 0.06, seg: 1 }); }
    const cube = new Kit(); car(cube, '#22c58b');
    for (let i = 0; i < 3; i++) { k.box(1.7, 0.7, 3.4, c[i], 4.4, 0.12 + i * 0.85, -1.9, { round: 0.2, r: [0, 0.1 * i, 0] }); k.box(1.4, 0.2, 1.6, '#30343f', 4.4, 0.78 + i * 0.85, -1.9); }
    for (let i = 0; i < 4; i++) k.torus(0.5, 0.2, '#22242e', 1.6, 0.3 + i * 0.38, -3, { r: [PI / 2, 0, 0] });
    k.box(0.5, 6, 0.5, '#ffc02e', 1.4, 0, -4); k.box(5.4, 0.4, 0.4, '#ffc02e', -0.9, 5.8, -4); k.box(0.06, 2, 0.06, '#30343f', -3.4, 3.8, -4); k.torus(0.42, 0.15, '#ff4a3d', -3.4, 3.5, -4, { arc: PI });
    k.box(3.4, 1, 1, '#b97a45', 0, 0.1, 3, { round: 0.06 }); k.box(3.7, 0.12, 1.3, '#d99a5e', 0, 1.1, 3);
    for (const x of [-3.6, 3.6]) k.box(0.3, 4, 0.3, '#5b6274', x, 0, 4.2);
    add(sign('SCRAPYARD', { w: 7, h: 1.3, fg: '#ffffff' }), 0, 4.1, 4.25, 7.6, 1.5, '#e2542f', k);
  },
  bank(k, g, add) {
    k.box(12.6, 0.4, 10, '#cfd6e2'); k.box(11.8, 0.4, 9.2, '#dfe5ee', 0, 0.4, 0);
    k.box(10.6, 5, 7, '#f4f6fa', 0, 0.8, -0.6);
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) { k.cyl(0.38, 0.42, 4.6, '#ffffff', -4.7 + i * 1.88, 1, 3.6); k.box(1.05, 0.25, 1.05, '#dfe5ee', -4.7 + i * 1.88, 0.8, 3.6); k.box(1.05, 0.25, 1.05, '#dfe5ee', -4.7 + i * 1.88, 5.55, 3.6); }
    k.box(11.6, 0.8, 8.6, '#e6ebf3', 0, 5.8, 0);
    k.add(new THREE.CylinderGeometry(0.01, 6.7, 2.3, 4, 1), '#2f6fd6', { p: [0, 7.75, 0], r: [0, PI / 4, 0], s: [1.22, 1, 0.92] });
    k.box(2, 3.2, 0.2, '#7a4f2e', 0, 0.8, 2.95); k.box(0.1, 3.2, 0.24, GOLD, 0, 0.8, 2.97);
    for (const x of [-3.8, 3.8]) k.window(1.3, 2.2, x, 2.2, 2.92, { g: 'winA' });
    // the piggy bank out front
    k.ball(0.95, '#ff9ec2', 4.6, 1.35, 5.4, { s: [1.2, 1, 1] }); k.cyl(0.32, 0.36, 0.3, '#ff7eae', 4.6 - 1.2, 1.2, 5.4, { r: [0, 0, PI / 2] }); for (const x of [-0.5, 0.5]) for (const z of [-0.4, 0.4]) k.cyl(0.2, 0.22, 0.6, '#ff7eae', 4.6 + x, 0.1, 5.4 + z); for (const z of [-0.45, 0.45]) { k.ball(0.09, '#30202a', 4.6 - 0.9, 1.65, 5.4 + z); k.box(0.3, 0.4, 0.12, '#ff7eae', 4.6 - 0.45, 2.1, 5.4 + z, { round: 0.05 }); } k.cyl(0.42, 0.42, 0.1, GOLD, 4.7, 2.3, 5.4, { r: [PI / 2, 0, 0], g: 'shiny', seg: 24 });
    add(sign('CLIMB BANK', { w: 6, h: 0.8, fg: '#1b2747' }), 0, 6.2, 4.36);
  },
  // The cafe has two good sides: the front with the door, and a window at the back for people who come from the park.
  coffee(k, g, add, level, { name, color, sale }) {
    const wood = '#b97a45'; const wall = '#fff0d9'; const dark = '#5b3420'; const X = -1.35; // the middle of the house; the terrace is next to it
    k.box(8.4, 0.16, 4, '#dcb98a'); for (let i = 0; i < 9; i++) k.box(0.03, 0.012, 3.96, '#b98f5e', -3.4 + i * 0.85, 0.16, 0);
    k.box(5.5, 2.75, 3.1, wall, X, 0.16, -0.35); k.box(5.62, 0.62, 3.22, color, X, 0.16, -0.35); k.box(5.66, 0.08, 3.26, '#ffffff', X, 0.78, -0.35); for (const x of [-2.75, 2.75]) for (const z of [-1.55, 1.55]) k.box(0.2, 2.75, 0.2, '#ffffff', X + x, 0.16, z - 0.35);
    k.box(5.95, 0.34, 3.5, color, X, 2.86, -0.35, { round: 0.08 }); k.box(5.4, 0.06, 2.95, '#e9dcc4', X, 3.18, -0.35);
    // the front: a door, a big window and a board with today's coffee
    const f = 1.22; door(k, X - 1.85, f, color, 1.05, 2.05); k.window(2.7, 1.25, X + 0.75, 1.05, f, { g: 'winA' }); k.box(3, 0.12, 0.34, '#ffffff', X + 0.75, 0.9, f + 0.14); k.at(X, 0, 0); awning(k, 5.5, 2.52, f + 0.02, color, '#ffffff', 1); k.at();
    // the back: a window with a counter, and the machine that everybody comes for
    k.at(X, 0, -1.93, PI); k.box(3.5, 1.24, 0.1, '#ffffff', 0, 1.02, 0); k.box(3.26, 1.06, 0.08, sale ? '#61707c' : dark, 0, 1.11, 0.05); k.box(3.7, 0.12, 0.62, wood, 0, 0.98, 0.26, { round: 0.04 }); awning(k, 5.5, 2.52, 0, color, '#ffffff', 1); if (!sale) { for (const x of level > 2 ? [-1.05, 0.15] : [-1.05]) { k.box(0.95, 0.58, 0.36, x < 0 ? '#ff5d47' : '#c8d0de', x, 1.12, 0.14, { round: 0.06, g: 'shiny' }); k.box(0.75, 0.1, 0.12, '#30343f', x, 1.34, 0.34); for (const u of [-0.2, 0.2]) k.cyl(0.07, 0.05, 0.13, '#ffffff', x + u, 1.12, 0.38, { seg: 10 }); } for (let i = 0; i < 3; i++) k.cyl(0.08, 0.06, 0.14, i % 2 ? '#ffffff' : color, 1 + i * 0.22, 1.1, 0.42, { seg: 10 }); } k.at();
    // the terrace
    if (!sale) {
      const table = (x, z) => { k.cyl(0.46, 0.46, 0.06, '#ffffff', x, 0.86, z, { seg: 18 }); k.cyl(0.05, 0.05, 0.7, '#30343f', x, 0.16, z, { seg: 8 }); k.cyl(0.25, 0.28, 0.05, '#30343f', x, 0.16, z, { seg: 12 }); k.cyl(0.08, 0.06, 0.14, '#ffffff', x + 0.14, 0.92, z + 0.1, { seg: 10 }); for (const u of [-1, 1]) { k.cyl(0.2, 0.2, 0.06, wood, x + u * 0.7, 0.58, z, { seg: 12 }); k.cyl(0.04, 0.14, 0.42, '#30343f', x + u * 0.7, 0.16, z, { seg: 8 }); } };
      table(2.8, -0.75); if (level > 1) table(2.8, 1.15); k.cyl(0.04, 0.04, 2.5, '#ffffff', 2.8, 0.16, -0.75, { seg: 8 }); for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(1.3, 0.55, 1, 1, false, (i / 8) * PI * 2, PI / 4), i % 2 ? '#ffffff' : color, { p: [2.8, 2.72, -0.75] }); k.ball(0.09, GOLD, 2.8, 3.04, -0.75, { seg: 8, rows: 6 });
      k.box(0.7, 1.05, 0.08, dark, X + 2.55, 0.16, 1.75, { r: [-0.16, 0, 0] }); for (let i = 0; i < 3; i++) k.box(0.44 - i * 0.08, 0.05, 0.02, '#fff0d9', X + 2.55, 0.92 - i * 0.2, 1.755 + i * 0.032, { r: [-0.16, 0, 0] });
    }
    for (const [x, z] of [[4, 0.9], [4, -1.6]]) { k.box(0.36, 0.5, 0.95, '#ffffff', x, 0.16, z, { round: 0.05 }); for (let i = 0; i < 3; i++) { k.ball(0.2, i % 2 ? '#3fa35b' : '#55bd72', x, 0.78, z - 0.3 + i * 0.3, { seg: 7, rows: 5 }); if (!sale) k.ball(0.08, i % 2 ? '#ff7eb6' : GOLD, x, 0.98, z - 0.3 + i * 0.3, { seg: 6, rows: 5 }); } }
    // a glass cabinet with cakes, and in the end lights over the terrace
    if (level > 1) { const x = X + 0.75; k.box(2.4, 0.08, 0.5, wood, x, 1.02, f + 0.3); for (let i = 0; i < 4; i++) { const u = x - 0.87 + i * 0.58; k.cyl(0.2, 0.2, 0.03, '#ffffff', u, 1.1, f + 0.32, { seg: 12 }); if (i % 2) { k.cyl(0.15, 0.17, 0.15, ['#ff9ec2', '#8a5a33'][i >> 1], u, 1.13, f + 0.32, { seg: 12 }); k.ball(0.05, '#ff3b30', u, 1.31, f + 0.32, { seg: 7, rows: 5 }); } else k.torus(0.11, 0.055, ['#e0a050', '#ffc02e'][i >> 1], u, 1.18, f + 0.32, { r: [PI / 2, 0, 0], seg: 12, rows: 6 }); } }
    if (level > 2) { k.at(2.75, 0, 0); for (const z of [-1.85, 1.85]) { bulbs(k, 2.6, 3.1, z, 7); k.cyl(0.04, 0.04, 3, '#ffffff', 1.3, 0.16, z, { seg: 8 }); } k.at(); }
    // on the roof: the name, readable from both sides, and a cup of coffee
    k.box(4.14, 0.86, 0.16, '#ffffff', X + 0.6, 3.22, -0.35, { round: 0.06 }); add(bothSides(shift(sign(signText('coffee', name), { w: 3.9, h: 0.64, bg: dusty(color, k.grime), fg: dusty(textOn(color), k.grime) }), 0.09)), X + 0.6, 3.65, -0.35);
    const cx = X - 2.1; k.cyl(0.44, 0.34, 0.74, '#ffffff', cx, 3.2, -0.35, { seg: 20 }); k.cyl(0.38, 0.38, 0.03, '#8a5a33', cx, 3.93, -0.35, { seg: 20 }); k.torus(0.2, 0.06, '#ffffff', cx - 0.46, 3.58, -0.35, { seg: 14 }); k.torus(0.13, 0.05, color, cx, 3.58, 0.03, { seg: 12, r: [0.1, 0, 0] });
    if (sale) saleSign(k, add, sale, { x: 2.72, z: -0.75, y: 0.95, w: 2.1, h: 1.3, both: true });
  },
  bikes(k, g, add, level, { name, color, sale }) {
    shell(k, 11.6, 5, 8, '#ffb27d', color); k.window(5.2, 2.6, -2.3, 0.9, 4.02, { g: 'winA' }); door(k, 3.4, 4.02, NAVY); awning(k, 11, 3.9, 4, color);
    k.torus(1.7, 0.2, '#22242e', 3.6, 7.4, 2.6, { seg: 36 }); k.torus(1.48, 0.07, '#ffffff', 3.6, 7.4, 2.6, { seg: 36 }); for (let i = 0; i < 8; i++) k.box(3, 0.05, 0.05, '#ffffff', 3.6, 7.38, 2.6, { r: [0, 0, (i * PI) / 8] }); k.ball(0.25, GOLD, 3.6, 7.4, 2.7);
    (sale ? [] : ['#ff5d47', '#22c58b', '#ffc02e']).slice(0, level + 1).forEach((c, i) => { const x = -4.8 + i * 1.9; k.torus(0.42, 0.06, '#22242e', x - 0.45, 0.45, 5.6); k.torus(0.42, 0.06, '#22242e', x + 0.5, 0.45, 5.6); k.box(0.9, 0.08, 0.08, c, x, 0.8, 5.6); k.box(0.07, 0.7, 0.07, c, x - 0.25, 0.45, 5.6, { r: [0, 0, 0.35] }); k.box(0.07, 0.8, 0.07, c, x + 0.4, 0.45, 5.6, { r: [0, 0, 0.25] }); k.box(0.3, 0.08, 0.16, '#20222b', x - 0.3, 1.15, 5.6); k.box(0.07, 0.07, 0.5, '#20222b', x + 0.32, 1.2, 5.6); });
    if (level > 1) k.box(5, 0.5, 2, '#c8d0de', 2.8, 5.75, -2);
    if (level > 2) bulbs(k, 11.4, 5.2, 4.7, 18);
    nameBoard(k, add, signText('bikes', name), { x: -2.2, y: 6.5, z: 4.4, w: 6.4, h: 1.2, color });
    if (sale) saleSign(k, add, sale, { x: -2.4, z: 4.75, y: 0.95 });
  },
  arcade(k, g, add, level, { name, color, sale }) {
    shell(k, 12.6, 6.6, 9, '#3a2a78', color); const n = k.grime ? 'solid' : 'neon';
    for (const [y, c] of [[2.95, '#ff4fa3'], [6.2, color]]) k.box(12.7, 0.16, 0.2, c, 0, y, 4.5, { g: n });
    for (const x of [-6.2, 6.2]) k.box(0.16, 6.2, 0.2, '#ffc83d', x, 0.4, 4.5, { g: n });
    for (const x of [-4.1, 4.1]) k.window(3, 1.9, x, 0.8, 4.5, { g: 'winA', frame: '#ff4fa3' }); k.box(3, 2.6, 0.1, '#120c30', 0, 0.3, 4.52); for (const x of [-0.75, 0.75]) k.box(1.35, 2.4, 0.06, '#5fd4ff', x, 0.35, 4.6, { g: 'shiny' });
    const inv = ['0010000100', '0001001000', '0011111100', '0110110110', '1111111111', '1011111101', '1010000101', '0001101100']; inv.forEach((row, r) => [...row].forEach((b, c) => b === '1' && k.box(0.3, 0.3, 0.25, '#8dff6a', 3.4 + (c - 5) * 0.3, 10 - r * 0.3, 3, { g: n })));
    k.cyl(1.5, 1.7, 0.6, '#20222b', -3.4, 7.3, 1.5, { seg: 24 }); k.cyl(0.22, 0.22, 2, '#c8d0de', -3.4, 7.8, 1.5); k.ball(0.85, '#ff4a3d', -3.4, 10.1, 1.5, { g: 'shiny' });
    if (level > 1) { k.box(5, 2.2, 4, '#2c2060', 2.5, 7.3, -2); k.box(5.1, 0.14, 4.1, '#8dff6a', 2.5, 8.4, -2, { g: n }); }
    if (level > 2) bulbs(k, 12, 7.1, 4.9, 20);
    nameBoard(k, add, signText('arcade', name), { y: 4.68, z: 4.72, w: 7.6, h: 1.5, color, frame: GOLD, glow: true });
    if (sale) saleSign(k, add, sale, { x: 4.1, z: 5.05, y: 0.95 });
  },
  hotel(k, g, add, level, { name, color, sale }) {
    const F = 3; const n = k.grime ? 'solid' : 'neon'; const floors = 4; const h = 2.5; const W = 11.4; const D = 7.3; const mid = F - D / 2; const wall = ['#ffe3bf', '#ffd6a8'];
    k.box(12.4, 0.3, 9.4, '#e3d6c0'); k.box(W, 3.1, D, '#f7efe2', 0, 0.3, mid); k.box(W + 0.1, 0.7, D + 0.1, color, 0, 0.3, mid);
    // the lobby: two wide windows and a glass door under a roof on golden posts
    for (const s of [-1, 1]) { k.window(2.7, 1.75, s * 3.85, 1.15, F, { g: 'winA' }); k.box(1.16, 2.35, 0.1, '#9fd4ee', s * 0.62, 0.32, F + 0.08, { g: 'shiny' }); k.box(0.08, 0.7, 0.1, GOLD, s * 0.14, 1.1, F + 0.17, { g: 'shiny' }); k.cyl(0.09, 0.09, 2.6, GOLD, s * 2, 0.3, F + 1.45, { g: 'shiny', seg: 12 }); k.cyl(0.18, 0.2, 0.14, GOLD, s * 2, 0.3, F + 1.45, { g: 'shiny', seg: 12 }); }
    k.box(2.9, 2.75, 0.14, '#ffffff', 0, 0.3, F); k.box(1.8, 0.03, 1.7, '#d63b4f', 0, 0.3, F + 0.9); k.box(4.6, 0.36, 1.85, color, 0, 2.88, F + 0.85, { round: 0.08 }); k.box(4.7, 0.08, 1.95, GOLD, 0, 2.84, F + 0.85, { g: 'shiny' });
    // rooms
    for (let f = 0; f < floors; f++) {
      const y = 3.4 + f * h; k.box(W, h, D, wall[f % 2], 0, y, mid); k.box(W + 0.3, 0.18, D + 0.3, '#ffffff', 0, y, mid);
      for (const x of [-4.35, -2.05, 2.05, 4.35]) {
        k.window(1.25, 1.45, x, y + 0.62, F); for (const s of [-1, 1]) k.box(0.3, 1.5, 0.08, color, x + s * 0.92, y + 0.6, F + 0.05);
        if (level > 2) { k.box(1.9, 0.12, 0.95, '#ffffff', x, y + 0.2, F + 0.45); k.box(1.9, 0.08, 0.06, GOLD, x, y + 0.92, F + 0.9, { g: 'shiny' }); for (let i = 0; i < 6; i++) k.box(0.05, 0.6, 0.05, '#ffffff', x - 0.88 + i * 0.352, y + 0.32, F + 0.9); if (!sale) k.ball(0.18, '#3fa35b', x + 0.66, y + 0.5, F + 0.66, { seg: 7, rows: 5 }); }
        else if (!sale) { k.box(1.4, 0.22, 0.28, '#ffffff', x, y + 0.3, F + 0.2); for (let i = 0; i < 4; i++) k.ball(0.14, ['#3fa35b', '#ff7eb6', '#55bd72', '#ffc83d'][(i + f) % 4], x - 0.48 + i * 0.32, y + 0.58, F + 0.22, { seg: 7, rows: 5 }); }
      }
      for (const s of [-1, 1]) for (const z of [-2.1, 1]) k.box(0.1, 1.4, 1.3, '#ffffff', s * (W / 2), y + 0.6, mid + z, { g: (f + z + s) % 2 > 0 ? 'winA' : 'winB' });
    }
    const top = 3.4 + floors * h; k.box(W + 0.7, 0.5, D + 0.7, color, 0, top, mid, { round: 0.1 }); k.box(W - 0.2, 0.06, D - 0.2, '#e9dcc4', 0, top + 0.48, mid);
    // HOTEL from top to bottom, between the windows
    k.box(1.5, 7.7, 0.4, color, 0, 5.25, F + 0.2, { round: 0.1 }); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.ball(0.075, '#ffe9a8', s * 0.63, 5.55 + i * 0.885, F + 0.43, { g: n, seg: 7, rows: 5 }); add(tallSign('HOTEL', { w: 1, h: 7.2, bg: dusty(color, k.grime), fg: dusty(textOn(color), k.grime), glow: !k.grime }), 0, 9.1, F + 0.42);
    nameBoard(k, add, signText('hotel', name), { y: 3.98, z: F + 1.5, w: 6.4, h: 1.05, color, frame: GOLD, glow: true }); for (const s of [-1, 1]) k.box(0.12, 0.3, 0.12, GOLD, s * 2, 3.2, F + 1.4);
    if (!sale) { for (const s of [-1, 1]) { k.cyl(0.34, 0.28, 0.6, '#ffffff', s * 2.75, 0.3, F + 1.1, { seg: 12 }); k.ball(0.42, '#3fa35b', s * 2.75, 1.25, F + 1.1, { seg: 9, rows: 7 }); k.ball(0.28, '#55bd72', s * 2.75, 1.85, F + 1.1, { seg: 9, rows: 7 }); }
      // a trolley with suitcases
      k.box(1.3, 0.1, 0.7, GOLD, 4.7, 0.5, F + 1, { g: 'shiny' }); for (const s of [-1, 1]) { k.box(0.06, 1.5, 0.06, GOLD, 4.7 + s * 0.6, 0.5, F + 1, { g: 'shiny' }); k.cyl(0.1, 0.1, 0.6, '#30343f', 4.7 + s * 0.45, 0.1, F + 1, { r: [PI / 2, 0, 0], seg: 10 }); } k.box(1.26, 0.06, 0.06, GOLD, 4.7, 2, F + 1, { g: 'shiny' }); k.box(0.8, 0.45, 0.5, '#2e9bff', 4.6, 0.6, F + 1, { round: 0.06 }); k.box(0.6, 0.35, 0.44, '#ff5d47', 4.75, 1.05, F + 1, { round: 0.06 }); }
    // the roof: first a small house for the stairs, then a garden to sit in
    k.box(2.6, 1.5, 2.2, wall[0], -3.6, top + 0.4, mid - 1.6); k.box(2.9, 0.2, 2.5, color, -3.6, top + 1.9, mid - 1.6);
    if (level > 1) {
      for (let i = 0; i < 8; i++) { const x = -5 + i * 1.43; k.box(1.2, 0.4, 0.5, '#ffffff', x, top + 0.5, F - 0.2, { round: 0.05 }); k.ball(0.42 + (i % 3) * 0.08, i % 2 ? '#4fb56a' : '#3fa35b', x, top + 1.15, F - 0.2, { seg: 8, rows: 6 }); if (!sale) k.ball(0.12, ['#ff7eb6', GOLD][i % 2], x + 0.2, top + 1.4, F + 0.12, { seg: 6, rows: 5 }); }
      for (const [x, z] of [[4.4, -1.8], [-0.6, -1.9]]) { k.cyl(0.14, 0.18, 1.5, '#8a5a33', x, top + 0.5, mid + z, { seg: 8 }); k.rock(1, '#4fb56a', x, top + 2.6, mid + z, { detail: 1 }); } k.cyl(0.05, 0.05, 2, '#ffffff', 2, top + 0.5, mid + 0.6, { seg: 8 }); for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(1.5, 0.6, 1, 1, false, (i / 8) * PI * 2, PI / 4), i % 2 ? '#ffffff' : color, { p: [2, top + 2.6, mid + 0.6] });
    }
    // glass lifts up both corners
    if (level > 2) for (const s of [-1, 1]) { const x = s * (W / 2 - 0.02); k.box(0.95, top - 0.2, 0.95, '#bfe6f6', x, 0.3, F - 0.1, { g: 'shiny' }); for (const u of [-1, 1]) k.box(0.1, top, 0.1, GOLD, x + u * 0.48, 0.3, F + 0.4, { g: 'shiny' }); for (let f = 0; f <= floors; f++) k.box(1.1, 0.12, 1.1, '#ffffff', x, 3.2 + f * h, F - 0.1); k.box(0.8, 1.5, 0.1, '#ffe9a8', x, s < 0 ? 6.4 : 11.3, F + 0.38, { g: n }); k.box(1.2, 0.3, 1.2, color, x, top + 0.2, F - 0.1, { round: 0.06 }); }
    if (sale) saleSign(k, add, sale, { x: 3.85, z: F + 1.1, y: 0.95 });
  },
  studio(k, g, add, level, { name, color, sale }) {
    const n = k.grime ? 'solid' : 'neon'; k.box(13.4, 0.3, 10, '#c8d0de'); k.box(12.4, 7, 9, '#22315c', 0, 0.3, 0);
    for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) if (!(y === 0 && (i === 2 || i === 3))) k.window(1.7, 1.75, -5 + i * 2, 0.8 + y * 2.2, 4.5, { frame: '#3b4f8c' });
    k.box(9, 8, 7, '#2b3f78', 0, 7.3, -0.4); k.box(12.8, 0.4, 9.4, color, 0, 7.2, 0, { g: 'shiny' }); k.box(9.4, 0.4, 7.4, color, 0, 15.2, -0.4, { g: 'shiny' });
    k.box(7.6, 4.8, 0.3, '#0c1020', 0, 9, 3.2); const c = ['#ff4fa3', '#38e8ff', '#ffc83d', '#8dff6a', '#a78bfa']; for (let i = 0; i < 15; i++) { const hh = 0.6 + Math.abs(Math.sin(i * 1.7)) * 3.2; k.box(0.34, hh, 0.1, c[i % 5], -3.3 + i * 0.47, 9.3, 3.4, { g: n }); }
    k.cyl(0.08, 0.14, 5, '#c8d0de', 2.6, 15.4, -1); k.ball(0.22, '#ff4a3d', 2.6, 20.5, -1, { g: 'neon' }); k.cyl(1.9, 0.5, 0.8, '#ffffff', -2.4, 16.6, -1, { r: [0.7, 0, 0.4], seg: 24 }); k.box(0.3, 1.3, 0.3, '#c8d0de', -2.4, 15.5, -1);
    k.box(3.6, 0.3, 2.4, color, 0, 3, 5.4, { g: 'shiny' }); k.box(3.7, 0.08, 2.5, GOLD, 0, 2.94, 5.4, { g: 'shiny' }); k.box(3.4, 2.5, 0.12, '#9fd4ee', 0, 0.35, 4.52, { g: 'shiny' }); k.box(1.8, 0.04, 3, '#d63b4f', 0, 0.3, 6);
    if (level > 1) for (const x of [-5.4, 5.4]) { k.box(1, 9, 1, '#1a2648', x, 7.3, 3.4); k.box(1.04, 0.3, 1.04, '#38e8ff', x, 15.6, 3.4, { g: n }); }
    if (level > 2) bulbs(k, 12, 8.4, 4.8, 22);
    nameBoard(k, add, signText('studio', name), { y: 14.05, z: 3.42, w: 7.2, h: 1.15, color, frame: GOLD, glow: true });
    if (sale) saleSign(k, add, sale, { x: 4.2, z: 5.05, y: 0.95 });
  },
};
export const SIZE = { garage: [11.6, 9], scrap: [14, 9], bank: [12.6, 10], coffee: [8.4, 4], bikes: [11.8, 8.4], arcade: [12.8, 9.2], hotel: [12, 9], studio: [13, 9.6] };

// A company shows its owner's name and colour. With `sale`, a price such as "$3,000", nobody owns it: it stands empty behind a FOR SALE sign.
export function makePlace(id, { level = 1, sale = null, grime = sale ? EMPTY : 0, name = null, color = null } = {}) {
  const k = new Kit(grime); const signs = []; const firm = BIZ[id];
  const add = (mesh, x, y, z, w, h, bg, kit) => { if (bg) kit.box(w, h, 0.2, bg, x, y - h / 2, z - 0.12, { round: 0.08 }); mesh.position.set(x, y, z); signs.push(mesh); };
  PLACES[id](k, null, add, level, { name, color: color || firm?.color, sale }); if (sale) unlit(k);
  const group = k.build(); group.add(...signs); if (id !== 'coffee') return group;
  const o = new THREE.Group(); group.rotation.y = PI; o.add(group); return o; // the cafe stands on the other side of the street, so its front looks the other way
}

// Your tower: one floor for every net worth milestone, topped with the Empire Climb chevron.
export function makeTower(floors) {
  const k = new Kit();
  k.box(15, 0.4, 13, '#c8d0de'); k.box(13, 0.4, 11, '#dfe5ee', 0, 0.4, 0);
  let y = 0.8;
  if (!floors) {
    k.box(9, 0.3, 7, '#b7a58c', 0, y, 0);
    for (const x of [-4, 4]) for (const z of [-3, 3]) k.box(0.4, 2.2, 0.4, '#9aa3b5', x, y, z);
    for (const x of [-6.5, 6.5]) for (let i = 0; i < 3; i++) k.box(0.15, 1, 3, i % 2 ? '#ffffff' : '#ff7a45', x, 0.8, -3.4 + i * 3.2);
  }
  const cols = ['#f4f6fa', '#e4eaf5'];
  for (let f = 0; f < floors; f++) {
    const w = 10 - Math.floor(f / 4) * 1.5; const d = 8 - Math.floor(f / 4) * 1.2; const h = 2.7;
    k.box(w, h, d, cols[f % 2], 0, y, 0); k.box(w + 0.3, 0.22, d + 0.3, f % 4 === 3 ? GOLD : '#c3cde0', 0, y + h - 0.22, 0, { g: f % 4 === 3 ? 'shiny' : 'solid' });
    const n = 4; for (let i = 0; i < n; i++) { const x = -w / 2 + ((i + 0.5) * w) / n; k.window(w / n - 0.75, 1.5, x, y + 0.55, d / 2 + 0.01, { frame: false }); for (const s of [-1, 1]) if (i < 3) k.box(0.1, 1.5, d / 3 - 0.8, '#ffffff', s * (w / 2 + 0.02), y + 0.55, -d / 2 + ((i + 0.5) * d) / 3, { g: Math.random() < 0.6 ? 'winA' : 'winB' }); }
    y += h;
  }
  if (floors) {
    k.box(3, 0.5, 3, '#c3cde0', 0, y, 0);
    for (const s of [-1, 1]) k.box(2.5, 0.75, 1.1, GOLD, s * 1.0, y + 1.35, 0, { r: [0, 0, -s * 0.52], g: 'shiny' });
    k.box(0.7, 1, 0.7, '#ffffff', 0, y + 0.4, 0);
    if (floors > 0) { k.box(2.6, 2, 0.1, '#1b2747', 0, 0.8, 4.03); k.box(3.4, 0.2, 1.4, GOLD, 0, 2.95, 4.6, { g: 'shiny' }); }
  }
  const g = k.build();
  g.userData.top = y + 2;
  return g;
}

// Head and shoulders, for the small pictures.
export const bust = (look) => { const p = makePerson(look); const { legL, legR } = p.userData; legL.removeFromParent(); legR.removeFromParent(); return p; };
