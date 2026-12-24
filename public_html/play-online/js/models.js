import * as THREE from 'three';
import { Kit, sign, mats } from './kit.js';
import { wear } from './pets.js';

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

export function makePerson({ skin = 1, shirt = '#ff5d47', hair = 'short', hairColor = '#3a2417', pants = '#34416b', shoes = '#ffffff', extras = [] } = {}) {
  const sk = SKINS[skin] || skin;
  const root = new THREE.Group();
  const body = new Kit();
  body.box(0.56, 0.62, 0.36, shirt, 0, 0.5, 0, { round: 0.15, seg: 3 });
  body.box(0.5, 0.16, 0.34, pants, 0, 0.43, 0, { round: 0.07 });
  const head = new Kit();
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
  if (extras.length) wear(head, body, extras);
  const limb = (color, len, w, tip, tipD) => {
    const k = new Kit();
    k.box(w, len, w, color, 0, -len, 0, { round: w * 0.4 });
    k.box(w * 1.08, 0.13, tipD, tip, 0, -len - 0.04, (tipD - w) / 2, { round: 0.05 });
    return k.build();
  };
  const b = body.build(); const h = head.build();
  h.position.y = 1.12;
  const parts = { body: b, head: h, legL: limb(pants, 0.46, 0.2, shoes, 0.32), legR: limb(pants, 0.46, 0.2, shoes, 0.32), armL: limb(shirt, 0.42, 0.16, sk, 0.16), armR: limb(shirt, 0.42, 0.16, sk, 0.16) };
  parts.legL.position.set(-0.14, 0.5, 0); parts.legR.position.set(0.14, 0.5, 0);
  parts.armL.position.set(-0.35, 1.04, 0); parts.armR.position.set(0.35, 1.04, 0);
  parts.armL.rotation.z = -0.14; parts.armR.rotation.z = 0.14;
  Object.values(parts).forEach((p) => root.add(p));
  root.userData = parts;
  return root;
}

export function posePerson(person, t, speed, mode = 'walk') {
  const { legL, legR, armL, armR, body, head } = person.userData;
  if (mode === 'ride') {
    legL.rotation.x = 0.25; legR.rotation.x = -0.25;
    armL.rotation.x = -0.5; armR.rotation.x = 0.3 + Math.sin(t * 3) * 0.08;
    body.rotation.x = 0.06; head.position.y = 1.12;
    return;
  }
  if (mode === 'sit') { legL.rotation.x = legR.rotation.x = -1.4; armL.rotation.x = armR.rotation.x = -1.1; return; }
  if (mode === 'work') {
    legL.rotation.x = legR.rotation.x = 0; armL.rotation.x = -1.3 + Math.sin(t * 16) * 0.4; armR.rotation.x = -1.3 - Math.sin(t * 16) * 0.4;
    head.position.y = 1.12 + Math.abs(Math.sin(t * 16)) * 0.02;
    return;
  }
  const a = Math.min(1, speed / 4) * 0.85;
  const s = Math.sin(t * (6 + speed * 0.75));
  legL.rotation.x = s * a; legR.rotation.x = -s * a;
  armL.rotation.x = -s * a * 0.9; armR.rotation.x = s * a * 0.9;
  head.position.y = 1.12 + (speed > 0.2 ? Math.abs(s) * 0.045 : Math.sin(t * 2) * 0.012);
  body.rotation.x = Math.min(0.12, speed * 0.01);
}

// ---------- rides ----------
export function makeRide(id) {
  const k = new Kit();
  if (id === 'board') {
    k.box(0.42, 0.07, 1.25, GOLD, 0, 0.14, 0, { round: 0.03 });
    for (const x of [-0.16, 0.16]) for (const z of [-0.42, 0.42]) k.cyl(0.08, 0.08, 0.08, '#ffffff', x, 0.04, z, { r: [0, 0, PI / 2] });
  } else if (id === 'scooter') {
    k.box(0.36, 0.1, 1.2, '#2e9bff', 0, 0.16, 0, { round: 0.04 });
    k.box(0.09, 1.1, 0.09, NAVY, 0, 0.2, 0.56, { r: [-0.12, 0, 0] });
    k.box(0.72, 0.08, 0.08, NAVY, 0, 1.24, 0.48, { round: 0.03 });
    k.ball(0.07, '#fff6c9', 0, 1.12, 0.58, { g: 'neon' });
    for (const z of [-0.5, 0.58]) k.cyl(0.15, 0.15, 0.1, '#20222b', 0, 0.1, z, { r: [0, 0, PI / 2] });
  } else if (id === 'hover') {
    k.box(0.5, 0.09, 1.4, '#8b5cf6', 0, 0.3, 0, { round: 0.04, seg: 3 }); k.box(0.4, 0.05, 1.2, '#38e8ff', 0, 0.23, 0, { g: 'neon' }); for (const z of [-0.45, 0.45]) k.cyl(0.17, 0.12, 0.08, '#30343f', 0, 0.2, z);
  } else if (id === 'row' || id === 'sail' || id === 'fisher' || id === 'speeder' || id === 'pirate') {
    const [w, l, h, c, in_] = { row: [1.5, 3.6, 0.55, '#c98a4e', '#8a5a33'], sail: [1.8, 4.8, 0.7, '#ffffff', '#c98a4e'], fisher: [2.4, 6.2, 1, '#2e7bff', '#c98a4e'], speeder: [2, 5.6, 0.75, '#ff3b30', '#ffffff'], pirate: [3.2, 8.4, 1.4, '#7a4a2c', '#c98a4e'] }[id];
    const hull = (s, color, y, hh) => { const p = new THREE.Shape(); const a = (w / 2) * s; const b = (l / 2) * s; p.moveTo(-a * 0.8, -b); p.lineTo(a * 0.8, -b); p.quadraticCurveTo(a * 1.05, 0, a * 0.95, b * 0.35); p.quadraticCurveTo(a * 0.6, b * 0.8, 0, b); p.quadraticCurveTo(-a * 0.6, b * 0.8, -a * 0.95, b * 0.35); p.quadraticCurveTo(-a * 1.05, 0, -a * 0.8, -b); k.add(new THREE.ExtrudeGeometry(p, { depth: hh, bevelEnabled: false, curveSegments: 8 }), color, { p: [0, y + hh, 0], r: [PI / 2, 0, 0], g: id === 'speeder' ? 'shiny' : 'solid' }); };
    const f = h * 0.45; hull(1, c, -0.3, h + 0.3); hull(1.05, id === 'pirate' ? NAVY : '#ffffff', h - 0.1, 0.14); hull(0.86, in_, h - 0.02, 0.09); void f;
    if (id === 'row') { for (const z of [-0.55, 0.75]) k.box(1.2, 0.08, 0.36, '#e0b070', 0, h + 0.05, z - 0.1); for (const s of [-1, 1]) { k.cyl(0.04, 0.04, 1.7, '#8a5a33', s * 1.15, h - 0.65, 0.1, { r: [0, 0, s * -0.95], seg: 6 }); } }
    if (id === 'sail') { k.cyl(0.07, 0.09, 5, '#8a5a33', 0, h, 0.7, { seg: 8 }); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(-2.6, 0); s.lineTo(0, 4); k.add(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), '#ff5d47', { p: [0, h + 0.9, 0.62], r: [0, -PI / 2, 0] }); const j = new THREE.Shape(); j.moveTo(0, 0); j.lineTo(1.4, 0); j.lineTo(0, 3); k.add(new THREE.ExtrudeGeometry(j, { depth: 0.05, bevelEnabled: false }), '#ffffff', { p: [0, h + 0.7, 0.86], r: [0, -PI / 2, 0] }); }
    if (id === 'fisher') { k.box(1.5, 1.7, 0.2, '#ffffff', 0, h, -0.75, { round: 0.06 }); for (const s of [-1, 1]) k.box(0.14, 1.7, 1.6, '#ffffff', s * 0.75, h, -1.5); k.box(2, 0.18, 2.5, '#ffc83d', 0, h + 1.7, -1.5, { round: 0.06 }); k.box(1.1, 0.55, 0.06, '#7fb4d6', 0, h + 0.95, -0.63); k.cyl(0.06, 0.06, 1.7, '#59617c', 0, h + 1.8, -1.5, { seg: 6 }); for (const s of [-1, 1]) k.cyl(0.03, 0.05, 2.6, '#8a5a33', s * 1.05, h, 0.4, { r: [0, 0, -s * 0.5], seg: 6 }); }
    if (id === 'speeder') { k.box(1.5, 0.5, 0.08, '#7fd4ff', 0, h + 0.05, 1.05, { r: [-0.5, 0, 0], g: 'shiny' }); k.box(1.2, 0.5, 0.2, NAVY, 0, h, -0.5, { round: 0.06 }); k.box(1.5, 0.45, 0.24, NAVY, 0, h, -2.3, { round: 0.06 }); k.box(0.6, 0.9, 0.5, '#30343f', 0, h - 0.5, -2.95, { round: 0.1 }); k.box(0.3, 0.03, 1.4, '#ffffff', 0, h + 0.06, 1.8); }
    if (id === 'pirate') { k.box(2.5, 0.75, 1.9, '#8a5a33', 0, h, -3, { round: 0.06 }); k.box(2.7, 0.1, 2, '#ffc83d', 0, h + 0.7, -3); for (const [z, hh] of [[1.7, 5.4], [-0.9, 6.6]]) { k.cyl(0.11, 0.15, hh, '#5b3a29', 0, h, z, { seg: 8 }); k.box(3, hh * 0.44, 0.1, NAVY, 0, h + hh * 0.36, z + 0.14, { round: 0.04 }); k.box(3.3, 0.12, 0.12, '#5b3a29', 0, h + hh * 0.8, z + 0.1); k.box(3.3, 0.12, 0.12, '#5b3a29', 0, h + hh * 0.35, z + 0.1); } k.ball(0.36, '#ffffff', 0, h + 4, -0.68, { s: [1, 1, 0.35] }); for (const s of [-1, 1]) { k.box(1.2, 0.13, 0.1, '#ffffff', 0, h + 3.45, -0.68, { r: [0, 0, s * 0.45] }); k.ball(0.09, NAVY, s * 0.13, h + 4.05, -0.53); for (const z of [-1.8, 0, 1.6]) { k.cyl(0.14, 0.14, 0.5, '#30343f', s * 1.6, h * 0.5, z, { r: [0, 0, PI / 2], seg: 10 }); } } k.cyl(0.05, 0.12, 2, '#ffc83d', 0, h, 3.9, { r: [1.15, 0, 0], seg: 8 }); k.box(0.8, 0.45, 0.04, '#e8344e', 0.42, h + 6.5, -0.9); }
  } else if (id === 'kart') {
    k.box(1.1, 0.16, 2.1, '#2e7bff', 0, 0.16, 0, { round: 0.06, g: 'shiny' }); k.box(0.9, 0.24, 0.62, '#2e7bff', 0, 0.26, 0.86, { round: 0.12, seg: 3, g: 'shiny' }); k.box(0.3, 0.02, 0.6, '#ffffff', 0, 0.5, 0.86); for (const s of [-1, 1]) k.box(0.24, 0.24, 1, '#ffc83d', s * 0.6, 0.18, -0.05, { round: 0.1, seg: 3 }); k.box(0.66, 0.6, 0.14, NAVY, 0, 0.3, -0.62, { r: [-0.2, 0, 0], round: 0.06 }); k.box(0.6, 0.12, 0.5, NAVY, 0, 0.3, -0.36, { round: 0.04 }); k.box(0.7, 0.34, 0.34, '#59617c', 0, 0.3, -0.94, { round: 0.05 }); k.cyl(0.03, 0.03, 0.5, NAVY, 0, 0.45, 0.42, { r: [-0.9, 0, 0], seg: 6 }); k.torus(0.17, 0.035, NAVY, 0, 0.84, 0.24, { r: [-0.7, 0, 0] });
    for (const x of [-0.66, 0.66]) for (const z of [-0.78, 0.8]) { k.cyl(0.25, 0.25, 0.26, '#20222b', x, 0.12, z, { r: [0, 0, PI / 2], seg: 16 }); k.cyl(0.12, 0.12, 0.28, GOLD, x, 0.11, z, { r: [0, 0, PI / 2], seg: 10 }); }
  } else {
    car(k, '#ff3b30', true);
  }
  return k.build();
}

export function car(k, color, sport = false) {
  const h = sport ? 0.42 : 0.55;
  k.box(1.7, h, 3.9, color, 0, 0.32, 0, { round: 0.2, seg: 3, g: 'shiny' });
  if (sport) {
    k.box(1.3, 0.16, 0.9, NAVY, 0, 0.72, 0.35, { round: 0.07, r: [-0.35, 0, 0], g: 'shiny' });
    k.box(1.6, 0.08, 0.4, color, 0, 1.0, -1.72, { round: 0.03 });
    for (const s of [-0.6, 0.6]) k.box(0.1, 0.26, 0.2, NAVY, s, 0.76, -1.7);
    k.box(0.3, 0.02, 3.7, '#ffffff', 0, 0.735, 0);
  } else {
    k.box(1.45, 0.62, 2, '#2b3a55', 0, 0.8, -0.15, { round: 0.2, seg: 3, g: 'shiny' });
    k.box(1.48, 0.1, 1.5, color, 0, 1.38, -0.15, { round: 0.05, g: 'shiny' });
  }
  for (const x of [-0.8, 0.8]) for (const z of [-1.2, 1.2]) {
    k.cyl(0.36, 0.36, 0.26, '#20222b', x, 0.23, z, { r: [0, 0, PI / 2], seg: 18 });
    k.cyl(0.18, 0.18, 0.28, '#d8dde6', x, 0.22, z, { r: [0, 0, PI / 2], seg: 10 });
  }
  for (const x of [-0.55, 0.55]) { k.box(0.34, 0.14, 0.06, '#fff6c9', x, 0.58, 1.94, { g: 'neon' }); k.box(0.34, 0.12, 0.06, '#ff4a3d', x, 0.58, -1.94, { g: 'neon' }); }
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
  lemon(k, g, add, level) {
    k.box(3.4, 1.05, 1.7, '#ffd84d', 0, 0.45, 0, { round: 0.1 }); k.box(3.7, 0.16, 2, '#ffffff', 0, 1.5, 0, { round: 0.06 });
    for (let i = 0; i < 5; i++) k.box(0.34, 1.0, 0.06, '#ffffff', -1.36 + i * 0.68, 0.48, 0.86);
    for (const x of [-1.2, 1.2]) for (const s of [-1, 1]) { k.torus(0.4, 0.08, '#7a4f2e', x, 0.45, s * 0.98); k.box(0.76, 0.05, 0.05, '#7a4f2e', x, 0.42, s * 0.98); k.box(0.05, 0.76, 0.05, '#7a4f2e', x, 0.07, s * 0.98); }
    k.cyl(0.06, 0.06, 3, '#ffffff', 0, 1.5, -0.3); const n = 10;
    for (let i = 0; i < n; i++) k.add(new THREE.ConeGeometry(2.6, 1, 1, 1, false, (i / n) * PI * 2, (PI * 2) / n), i % 2 ? '#ffffff' : '#ffc02e', { p: [0, 4.2, -0.3] });
    k.ball(0.16, '#ff5d47', 0, 4.75, -0.3);
    k.cyl(0.26, 0.22, 0.62, '#fff1a8', -0.9, 1.66, 0.1, { g: 'shiny' }); k.cyl(0.2, 0.18, 0.4, '#ffd021', -0.9, 1.7, 0.1); for (let i = 0; i < 5; i++) k.ball(0.15, '#ffd021', 0.5 + (i % 3) * 0.28, 1.8 + (i > 2 ? 0.2 : 0), 0.1 + (i > 2 ? 0.1 : 0), { s: [1.25, 1, 1] }); for (let i = 0; i < 3; i++) k.cyl(0.1, 0.08, 0.24, '#ffffff', -0.3 + i * 0.24, 1.66, 0.55);
    if (level > 1) { k.box(1.3, 1.1, 1.4, '#ff9d3d', 2.6, 0.1, 0, { round: 0.1 }); k.cyl(0.4, 0.36, 0.9, '#fff1a8', 2.6, 1.2, 0, { g: 'shiny' }); k.cyl(0.36, 0.33, 0.6, '#ffb52e', 2.6, 1.22, 0); }
    if (level > 2) { bulbs(k, 5, 3.6, 1.6, 12); for (const x of [-2.5, 2.5]) k.cyl(0.05, 0.05, 3.6, '#ffffff', x, 0, 1.6); }
    add(sign('LEMONADE', { w: 2.4, h: 0.6, fg: '#e2542f', bg: '#ffffff' }), 0, 1.0, 0.93);
  },
  coffee(k, g, add, level) {
    k.box(6, 2.7, 2.7, '#1f9e8f', 0, 0.55, 0, { round: 0.3, seg: 3 }); k.box(6.02, 0.5, 2.74, '#fff6e6', 0, 0.8, 0, { round: 0.1 });
    k.box(1.7, 1.8, 2.5, '#1f9e8f', 3.4, 0.55, 0, { round: 0.3, seg: 3 }); k.window(0.2, 0.9, 4.2, 1.35, -0.1, { frame: false }); k.box(0.1, 0.85, 1.9, '#9fd4ee', 4.22, 1.35, 0, { g: 'shiny' });
    k.box(3.6, 1.2, 0.12, '#2b1d16', -0.7, 1.6, 1.36); k.box(3.9, 0.14, 0.7, '#ffffff', -0.7, 1.5, 1.6, { round: 0.05 }); awning(k, 4, 2.9, 1.35, '#ff7a45');
    for (const x of [-2, 2.7]) for (const z of [-1.15, 1.15]) { k.cyl(0.52, 0.52, 0.34, '#22242e', x, 0.35, z, { r: [PI / 2, 0, 0], seg: 20 }); k.cyl(0.24, 0.24, 0.38, '#fff6e6', x, 0.33, z, { r: [PI / 2, 0, 0] }); }
    k.cyl(0.75, 0.55, 1.5, '#ffffff', -1.6, 3.25, 0); k.cyl(0.79, 0.72, 0.6, '#b9743d', -1.6, 3.65, 0); k.cyl(0.85, 0.85, 0.16, '#7a4527', -1.6, 4.75, 0); k.cyl(0.65, 0.75, 0.2, '#7a4527', -1.6, 4.9, 0);
    for (let i = 0; i < 3; i++) k.cyl(0.12, 0.09, 0.26, '#ffffff', -1.9 + i * 0.4, 1.64, 1.65);
    if (level > 1) { k.box(1.2, 0.5, 0.5, '#ffe2b8', 0.6, 1.64, 1.55, { round: 0.05 }); for (const x of [-4.2, -5.6]) { k.cyl(0.55, 0.55, 0.08, '#ffffff', x, 0.95, 2.2); k.cyl(0.06, 0.06, 0.95, '#30343f', x, 0, 2.2); } }
    if (level > 2) { bulbs(k, 6.4, 3.9, 1.8, 14); }
    add(sign('COFFEE', { w: 2.6, h: 0.75, fg: '#fff6e6' }), 1.2, 3.4, 0.1, 3, 0.95, '#7a4527', k);
  },
  bikes(k, g, add, level) {
    shell(k, 11.6, 5, 8, '#ff8a4c', '#ffffff'); k.window(5.2, 2.6, -2.3, 0.9, 4.02, { g: 'winA' }); door(k, 3.4, 4.02, '#1b2747'); awning(k, 11, 3.9, 4, '#1b2747');
    k.torus(1.7, 0.2, '#22242e', 3.6, 7.4, 2.6, { seg: 36 }); k.torus(1.48, 0.07, '#ffffff', 3.6, 7.4, 2.6, { seg: 36 }); for (let i = 0; i < 8; i++) k.box(3, 0.05, 0.05, '#ffffff', 3.6, 7.38, 2.6, { r: [0, 0, (i * PI) / 8] }); k.ball(0.25, GOLD, 3.6, 7.4, 2.7);
    ['#2e9bff', '#22c58b', '#ffc02e'].slice(0, level + 1).forEach((c, i) => { const x = -4.8 + i * 1.9; k.torus(0.42, 0.06, '#22242e', x - 0.45, 0.45, 5.6); k.torus(0.42, 0.06, '#22242e', x + 0.5, 0.45, 5.6); k.box(0.9, 0.08, 0.08, c, x, 0.8, 5.6); k.box(0.07, 0.7, 0.07, c, x - 0.25, 0.45, 5.6, { r: [0, 0, 0.35] }); k.box(0.07, 0.8, 0.07, c, x + 0.4, 0.45, 5.6, { r: [0, 0, 0.25] }); k.box(0.3, 0.08, 0.16, '#20222b', x - 0.3, 1.15, 5.6); k.box(0.07, 0.07, 0.5, '#20222b', x + 0.32, 1.2, 5.6); });
    if (level > 1) k.box(5, 0.5, 2, '#c8d0de', 2.8, 5.75, -2);
    if (level > 2) bulbs(k, 11.4, 5.2, 4.7, 18);
    add(sign('WHEEL HOUSE', { w: 6, h: 1.2, fg: '#d9480f' }), -2.2, 6.45, 4.36, 6.4, 1.4, '#ffffff', k);
  },
  arcade(k, g, add, level) {
    shell(k, 12.6, 6.6, 9, '#3a2a78', '#241a52'); const n = k.grime > 0.4 ? 'solid' : 'neon';
    for (const [y, c] of [[2.95, '#ff4fa3'], [6.2, '#38e8ff']]) k.box(12.7, 0.16, 0.2, c, 0, y, 4.5, { g: n });
    for (const x of [-6.2, 6.2]) k.box(0.16, 6.2, 0.2, '#ffc83d', x, 0.4, 4.5, { g: n });
    for (const x of [-4.1, 4.1]) k.window(3, 1.9, x, 0.8, 4.5, { g: 'winA', frame: '#ff4fa3' }); k.box(3, 2.6, 0.1, '#120c30', 0, 0.3, 4.52); for (const x of [-0.75, 0.75]) k.box(1.35, 2.4, 0.06, '#5fd4ff', x, 0.35, 4.6, { g: 'shiny' });
    const inv = ['0010000100', '0001001000', '0011111100', '0110110110', '1111111111', '1011111101', '1010000101', '0001101100']; inv.forEach((row, r) => [...row].forEach((b, c) => b === '1' && k.box(0.3, 0.3, 0.25, '#8dff6a', 3.4 + (c - 5) * 0.3, 10 - r * 0.3, 3, { g: n })));
    k.cyl(1.5, 1.7, 0.6, '#20222b', -3.4, 7.3, 1.5, { seg: 24 }); k.cyl(0.22, 0.22, 2, '#c8d0de', -3.4, 7.8, 1.5); k.ball(0.85, '#ff4a3d', -3.4, 10.1, 1.5, { g: 'shiny' });
    if (level > 1) { k.box(5, 2.2, 4, '#2c2060', 2.5, 7.3, -2); k.box(5.1, 0.14, 4.1, '#8dff6a', 2.5, 8.4, -2, { g: n }); }
    if (level > 2) bulbs(k, 12, 7.1, 4.9, 20);
    add(sign('NEON ARCADE', { w: 7.4, h: 1.7, fg: '#ffffff', glow: k.grime < 0.4 }), 0, 4.7, 4.62);
  },
  flats(k, g, add, level) {
    const fl = 5; const h = 2.5; k.box(12.4, 0.3, 9.4, '#d9d3c7'); k.box(11.4, 3, 8.4, '#c94f4f', 0, 0.3, 0);
    for (let f = 0; f < fl; f++) { const y = 3.3 + f * h; k.box(11.4, h, 8.4, f % 2 ? '#f0a07c' : '#f4b08d', 0, y, 0); k.box(11.7, 0.18, 8.7, '#ffffff', 0, y, 0); for (let i = 0; i < 4; i++) { const x = -4.2 + i * 2.8; k.window(1.3, 1.45, x, y + 0.6, 4.2); if ((i + f) % 2 || level > 2) { k.box(2, 0.12, 1, '#ffffff', x, y + 0.18, 4.7); k.box(2, 0.6, 0.08, level > 2 ? '#22c58b' : '#4a5a86', x, y + 0.3, 5.18); k.ball(0.2, '#3fa35b', x + 0.7, y + 0.75, 4.95, { seg: 7, rows: 5 }); } } for (const s of [-1, 1]) for (const z of [-2.2, 1.6]) k.box(0.1, 1.4, 1.3, '#ffffff', s * 5.7, y + 0.6, z, { g: Math.random() < 0.6 ? 'winA' : 'winB' }); }
    const top = 3.3 + fl * h; k.box(11.9, 0.5, 8.9, '#ffffff', 0, top, 0, { round: 0.1 });
    k.cyl(1.2, 1.2, 1.7, '#9a6238', 3.4, top + 1.3, -1.6, { seg: 14 }); k.cyl(0.05, 1.35, 0.9, '#5b3a29', 3.4, top + 3, -1.6, { seg: 14 }); for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) k.box(0.14, 1, 0.14, '#4a4f60', 3.4 + x, top + 0.4, -1.6 + z);
    if (level > 1) for (let i = 0; i < 7; i++) k.ball(0.55 + (i % 3) * 0.15, i % 2 ? '#4fb56a' : '#3fa35b', -4.6 + i * 0.95, top + 0.9, 2.4 - (i % 2) * 1.2, { seg: 8, rows: 6 });
    door(k, 0, 4.2, '#1b2747', 2, 2.3); for (const x of [-3.7, 3.7]) k.window(2.2, 1.5, x, 0.9, 4.2, { g: 'winA' }); awning(k, 3, 2.95, 4.2, '#ffc02e');
    add(sign('SUNSET FLATS', { w: 5.4, h: 0.9, fg: '#1b2747' }), 0, top + 1.0, 4.2, 5.8, 1.1, '#ffc83d', k);
  },
  studio(k, g, add, level) {
    const n = k.grime > 0.4 ? 'solid' : 'neon'; k.box(13.4, 0.3, 10, '#c8d0de'); k.box(12.4, 7, 9, '#22315c', 0, 0.3, 0);
    for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) if (!(y === 0 && (i === 2 || i === 3))) k.window(1.7, 1.75, -5 + i * 2, 0.8 + y * 2.2, 4.5, { frame: '#3b4f8c' });
    k.box(9, 8, 7, '#2b3f78', 0, 7.3, -0.4); k.box(12.8, 0.4, 9.4, GOLD, 0, 7.2, 0, { g: 'shiny' }); k.box(9.4, 0.4, 7.4, GOLD, 0, 15.2, -0.4, { g: 'shiny' });
    k.box(7.6, 4.8, 0.3, '#0c1020', 0, 9, 3.2); const c = ['#ff4fa3', '#38e8ff', '#ffc83d', '#8dff6a', '#a78bfa']; for (let i = 0; i < 15; i++) { const hh = 0.6 + Math.abs(Math.sin(i * 1.7)) * 3.2; k.box(0.34, hh, 0.1, c[i % 5], -3.3 + i * 0.47, 9.3, 3.4, { g: n }); }
    k.cyl(0.08, 0.14, 5, '#c8d0de', 2.6, 15.4, -1); k.ball(0.22, '#ff4a3d', 2.6, 20.5, -1, { g: 'neon' }); k.cyl(1.9, 0.5, 0.8, '#ffffff', -2.4, 16.6, -1, { r: [0.7, 0, 0.4], seg: 24 }); k.box(0.3, 1.3, 0.3, '#c8d0de', -2.4, 15.5, -1);
    k.box(3.6, 0.3, 2.4, GOLD, 0, 3, 5.4, { g: 'shiny' }); k.box(3.4, 2.5, 0.12, '#9fd4ee', 0, 0.35, 4.52, { g: 'shiny' }); k.box(1.8, 0.04, 3, '#d63b4f', 0, 0.3, 6);
    if (level > 1) for (const x of [-5.4, 5.4]) { k.box(1, 9, 1, '#1a2648', x, 7.3, 3.4); k.box(1.04, 0.3, 1.04, '#38e8ff', x, 15.6, 3.4, { g: n }); }
    if (level > 2) bulbs(k, 12, 8.4, 4.8, 22);
    add(sign('SKYLINE', { w: 4.6, h: 1, fg: '#ffffff', glow: k.grime < 0.4 }), 0, 14, 3.4);
  },
};
export const SIZE = { garage: [11.6, 9], scrap: [14, 9], bank: [12.6, 10], lemon: [4, 2.4], coffee: [8.4, 3], bikes: [11.8, 8.4], arcade: [12.8, 9.2], flats: [12, 9], studio: [13, 9.6] };

export function makePlace(id, { level = 1, grime = 0 } = {}) {
  const k = new Kit(grime);
  const signs = [];
  const add = (mesh, x, y, z, w, h, bg, kit) => { if (bg) kit.box(w, h, 0.2, bg, x, y - h / 2, z - 0.12, { round: 0.08 }); mesh.position.set(x, y, z); signs.push(mesh); };
  PLACES[id](k, null, add, level);
  if (grime > 0.3) {
    // Boarded up, with weeds and rubbish, so fixing it feels like a real change.
    const [w, d] = SIZE[id]; const z = d / 2 + 0.12; const big = w > 9;
    const n = Math.round((big ? 7 : 3) * grime);
    for (let i = 0; i < n; i++) { const x = -w * 0.38 + ((i * 0.37) % 0.8) * w; const y = big ? 1 + (i % 3) * 0.95 : 0.7 + (i % 2) * 0.5; k.box(big ? 3 : 1.5, 0.32, 0.12, i % 2 ? '#a7794c' : '#8f6239', x, y, z + (i % 2) * 0.1, { r: [0, 0, ((i % 3) - 1) * 0.2 + 0.07], clean: true }); }
    for (let i = 0; i < 9; i++) k.rock(0.22 + (i % 3) * 0.12, i % 2 ? '#7d9a4a' : '#6b7f45', -w / 2 + (i / 8) * w, 0.14, z + 0.5 + (i % 2) * 0.5, { clean: true });
  }
  const group = k.build();
  signs.forEach((s) => { if (grime > 0.3 && s.material.color) s.material.color.set('#9b958a'); group.add(s); });
  return group;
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
