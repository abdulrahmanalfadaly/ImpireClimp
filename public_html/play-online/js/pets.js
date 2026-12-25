// Pets that follow you, fish you can catch, and the things you can wear.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { MORE } from './pets2.js';

const PI = Math.PI; const GOLD = '#ffc83d';
export function makePet(id) {
  const root = new THREE.Group(); const b = new Kit(); const h = new Kit(); let legC = '#c98a4e'; let legs = 4; let tail = null; let headAt = [0, 0.62, 0.36];
  const eyes = (y, z, s = 0.11, r = 0.045) => { for (const x of [-s, s]) { h.ball(r, '#1c1a24', x, y, z, { s: [0.9, 1.2, 0.6] }); h.ball(r * 0.35, '#ffffff', x + 0.012, y + 0.025, z + 0.03); } };
  const t = new Kit();
  if (id === 'pup') { const c = '#d99a5e'; const w = '#fff3e0'; b.box(0.36, 0.34, 0.62, c, 0, 0.24, 0, { round: 0.14, seg: 3 }); b.box(0.3, 0.14, 0.5, w, 0, 0.22, 0, { round: 0.06 }); b.torus(0.17, 0.035, '#ff5d47', 0, 0.52, 0.27, { r: [1.2, 0, 0] }); h.box(0.42, 0.38, 0.36, c, 0, -0.12, 0, { round: 0.15, seg: 3 }); h.box(0.22, 0.17, 0.18, w, 0, -0.12, 0.2, { round: 0.07 }); h.ball(0.045, '#1c1a24', 0, 0.02, 0.3); for (const s of [-1, 1]) h.box(0.12, 0.3, 0.16, '#8a5a33', s * 0.23, -0.1, -0.02, { round: 0.06, r: [0, 0, s * 0.25] }); eyes(0.09, 0.18); t.box(0.09, 0.3, 0.09, c, 0, 0, 0, { round: 0.04 }); tail = [0, 0.5, -0.3]; legC = w; }
  if (id === 'cat') { const c = '#5d6478'; b.box(0.3, 0.3, 0.6, c, 0, 0.24, 0, { round: 0.13, seg: 3 }); h.box(0.4, 0.34, 0.32, c, 0, -0.12, 0, { round: 0.14, seg: 3 }); for (const s of [-1, 1]) { h.add(new THREE.ConeGeometry(0.1, 0.2, 4), c, { p: [s * 0.13, 0.28, 0] }); h.add(new THREE.ConeGeometry(0.05, 0.11, 4), '#ff9ec2', { p: [s * 0.13, 0.27, 0.045] }); h.ball(0.05, '#9dff7a', s * 0.1, 0.06, 0.15, { s: [1, 1.1, 0.5] }); h.ball(0.026, '#1c1a24', s * 0.1, 0.06, 0.175, { s: [0.7, 1.4, 0.5] }); } h.ball(0.03, '#ff9ec2', 0, 0, 0.17); h.box(0.18, 0.1, 0.05, '#ffffff', 0, -0.1, 0.14, { round: 0.02 }); t.box(0.08, 0.5, 0.08, c, 0, 0, 0, { round: 0.04 }); t.box(0.085, 0.14, 0.085, '#ffffff', 0, 0.4, 0, { round: 0.04 }); tail = [0, 0.48, -0.28]; legC = '#ffffff'; headAt = [0, 0.6, 0.33]; }
  if (id === 'duck') { const c = '#ffd94a'; b.ball(0.3, c, 0, 0.36, -0.02, { s: [0.9, 0.85, 1.15] }); for (const s of [-1, 1]) b.ball(0.18, '#f5c21f', s * 0.24, 0.38, -0.05, { s: [0.4, 0.7, 1.1] }); b.add(new THREE.ConeGeometry(0.13, 0.26, 6), c, { p: [0, 0.48, -0.34], r: [-1.1, 0, 0] }); h.ball(0.21, c, 0, 0.02, 0); h.box(0.2, 0.06, 0.18, '#ff8a1f', 0, -0.04, 0.22, { round: 0.03 }); eyes(0.07, 0.17, 0.1, 0.035); h.box(0.32, 0.08, 0.3, '#ffffff', 0, 0.17, 0, { round: 0.03 }); h.box(0.26, 0.07, 0.24, '#1b2747', 0, 0.24, 0, { round: 0.03 }); legC = '#ff8a1f'; legs = 2; headAt = [0, 0.72, 0.16]; }
  if (id === 'fox') { const c = '#ff7a2e'; b.box(0.32, 0.32, 0.64, c, 0, 0.26, 0, { round: 0.14, seg: 3 }); b.box(0.2, 0.26, 0.12, '#ffffff', 0, 0.27, 0.27, { round: 0.05 }); h.box(0.44, 0.34, 0.32, c, 0, -0.12, 0, { round: 0.13, seg: 3 }); h.add(new THREE.ConeGeometry(0.13, 0.32, 8), '#ffffff', { p: [0, -0.04, 0.26], r: [PI / 2, 0, 0] }); h.ball(0.04, '#1c1a24', 0, -0.02, 0.42); for (const s of [-1, 1]) { h.add(new THREE.ConeGeometry(0.11, 0.26, 4), c, { p: [s * 0.15, 0.32, 0] }); h.add(new THREE.ConeGeometry(0.06, 0.14, 4), '#30202a', { p: [s * 0.15, 0.31, 0.05] }); } eyes(0.08, 0.16, 0.12); t.ball(0.17, c, 0, 0.24, 0, { s: [1, 1.7, 1] }); t.ball(0.12, '#ffffff', 0, 0.48, 0, { s: [1, 1.2, 1] }); tail = [0, 0.46, -0.32]; legC = '#30202a'; }
  if (id === 'robo') { const c = '#e4eaf5'; b.box(0.36, 0.32, 0.62, c, 0, 0.26, 0, { round: 0.07, g: 'shiny' }); b.box(0.38, 0.06, 0.64, '#38e8ff', 0, 0.38, 0, { g: 'neon' }); h.box(0.42, 0.34, 0.34, c, 0, -0.12, 0, { round: 0.08, g: 'shiny' }); h.box(0.34, 0.16, 0.05, '#10131f', 0, 0, 0.16, { round: 0.03 }); for (const s of [-1, 1]) { h.box(0.08, 0.08, 0.03, '#38e8ff', s * 0.08, 0.04, 0.18, { g: 'neon' }); h.box(0.07, 0.2, 0.1, '#8b98b5', s * 0.23, 0.05, 0, { round: 0.03 }); } h.cyl(0.015, 0.015, 0.2, '#8b98b5', 0, 0.2, 0); h.ball(0.05, '#ff5d47', 0, 0.43, 0, { g: 'neon' }); t.cyl(0.03, 0.03, 0.3, '#8b98b5', 0, 0, 0); t.ball(0.06, '#38e8ff', 0, 0.33, 0, { g: 'neon' }); tail = [0, 0.5, -0.3]; legC = '#8b98b5'; }
  if (MORE[id]) ({ legC = legC, legs = legs, tail = null, headAt = headAt } = MORE[id](b, h, t, eyes));
  const body = b.build(); const head = h.build(); head.position.set(...headAt); root.add(body, head);
  const L = []; for (let i = 0; i < legs; i++) { const k = new Kit(); k.box(0.11, 0.26, 0.11, legC, 0, -0.26, 0, { round: 0.04 }); if (legs === 2) k.box(0.18, 0.04, 0.22, legC, 0, -0.27, 0.05, { round: 0.02 }); const g = k.build(); g.position.set((i % 2 ? 1 : -1) * 0.12, 0.27, legs === 2 ? 0 : i < 2 ? 0.2 : -0.2); root.add(g); L.push(g); }
  let tl = null; if (tail) { tl = t.build(); tl.position.set(...tail); tl.rotation.x = -0.6; root.add(tl); }
  root.userData = { L, head, tail: tl, hy: headAt[1] }; return root;
}
export function posePet(pet, t, speed) {
  const { L, head, tail, hy } = pet.userData; const a = Math.min(1, speed / 3) * 0.8; const s = Math.sin(t * (9 + speed * 0.8));
  L.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3 ? s : -s) * a; }); head.position.y = hy + (speed > 0.3 ? Math.abs(s) * 0.05 : Math.sin(t * 2.4) * 0.012); head.rotation.z = speed > 0.3 ? 0 : Math.sin(t * 0.7) * 0.12;
  if (tail) tail.rotation.z = Math.sin(t * (speed > 0.3 ? 14 : 8)) * 0.4;
}

export function makeFish(f) {
  const k = new Kit(); const s = f.size; const [a, b] = f.c;
  if (f.shoe) { k.box(0.4, 0.3, 1, a, 0, 0, 0, { round: 0.1 }); k.box(0.42, 0.12, 1.06, b, 0, -0.06, 0, { round: 0.05 }); k.box(0.4, 0.3, 0.4, a, 0, 0.26, -0.28, { round: 0.08 }); for (let i = 0; i < 3; i++) k.box(0.3, 0.03, 0.05, b, 0, 0.3, 0.02 + i * 0.13); } else {
    k.ball(0.5, a, 0, 0, 0, { s: f.round ? [0.85, 0.95, 1] : [0.36, 0.52, 1.1] }); k.ball(0.47, b, 0, -0.07, 0.03, { s: f.round ? [0.84, 0.86, 1] : [0.37, 0.4, 1.04] }); k.add(new THREE.ConeGeometry(0.36, 0.5, 3), a, { p: [0, 0, -0.66], r: [PI / 2, 0, 0], s: [0.22, 1, 1] }); k.add(new THREE.ConeGeometry(0.2, 0.36, 3), a, { p: [0, 0.3, -0.02], r: [-0.5, 0, 0], s: [0.2, 1, 1.2] });
    for (const x of [-1, 1]) { const ex = f.round ? 0.32 : 0.14; k.ball(0.09, '#ffffff', x * ex, 0.09, 0.36); k.ball(0.055, '#14121c', x * (ex + 0.05), 0.09, 0.39); } if (f.round) for (let i = 0; i < 16; i++) { const u = i * 2.4; const y = -0.35 + (i % 5) * 0.18; const r = Math.sqrt(Math.max(0, 0.2 - y * y)); k.add(new THREE.ConeGeometry(0.03, 0.14, 4), '#c98a1f', { p: [Math.cos(u) * r, y, Math.sin(u) * r] }); }
    if (f.night) { k.cyl(0.02, 0.02, 0.4, a, 0, 0.25, 0.4, { r: [0.8, 0, 0] }); k.ball(0.1, '#fff6a8', 0, 0.55, 0.62, { g: 'neon' }); }
    if (f === undefined || f.c[1] === '#ffffff') for (const z of [0.12, -0.2]) k.box(0.38, 0.46, 0.09, '#ffffff', 0, -0.23, z, { round: 0.03 });
  }
  const g = k.build(); g.scale.setScalar(s); return g;
}

// Adds hats, glasses and back pieces to a person made by makePerson.
export function wear(kitHead, kitBody, items) {
  const h = kitHead; const b = kitBody; const on = (id) => items.includes(id);
  if (on('beanie')) { h.box(0.86, 0.34, 0.78, '#ff5d47', 0, 0.46, 0, { round: 0.16, seg: 3 }); h.box(0.9, 0.14, 0.82, '#ffffff', 0, 0.42, 0, { round: 0.06 }); h.ball(0.14, '#ffffff', 0, 0.9, 0); }
  if (on('flower')) for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; h.ball(0.11, ['#ff7eb6', GOLD, '#ffffff', '#8b5cf6'][i % 4], Math.cos(a) * 0.4, 0.66, Math.sin(a) * 0.36, { seg: 8, rows: 6 }); }
  if (on('phones')) { h.torus(0.42, 0.055, '#20222b', 0, 0.4, 0, { arc: PI, seg: 20 }); for (const s of [-1, 1]) { h.cyl(0.17, 0.17, 0.13, '#2e9bff', s * 0.43, 0.24, 0, { r: [0, 0, PI / 2] }); h.cyl(0.1, 0.1, 0.16, '#ffffff', s * 0.44, 0.22, 0, { r: [0, 0, PI / 2] }); } }
  if (on('helmet')) { h.torus(0.42, 0.09, '#e4eaf5', 0, -0.02, 0, { r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) h.box(0.12, 0.5, 0.4, '#e4eaf5', s * 0.46, 0.12, 0, { round: 0.05 }); h.box(0.9, 0.28, 0.84, '#e4eaf5', 0, 0.62, -0.02, { round: 0.13, seg: 3 }); h.box(0.94, 0.86, 0.3, '#e4eaf5', 0, 0, -0.34, { round: 0.13 }); h.box(0.2, 0.1, 0.05, '#ff5d47', 0, 0.74, 0.41); }
  if (on('crown')) { h.cyl(0.36, 0.32, 0.2, GOLD, 0, 0.72, 0, { g: 'shiny', seg: 20 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; h.add(new THREE.ConeGeometry(0.11, 0.24, 4), GOLD, { p: [Math.cos(a) * 0.29, 1.0, Math.sin(a) * 0.29], g: 'shiny' }); h.ball(0.05, ['#ff5d47', '#2e9bff', '#22c58b'][i % 3], Math.cos(a) * 0.35, 0.82, Math.sin(a) * 0.35); } }
  if (on('pirate')) { h.box(0.9, 0.2, 0.84, '#1b2747', 0, 0.44, 0, { round: 0.08 }); h.ball(0.5, '#1b2747', 0, 0.62, 0, { s: [1.25, 0.62, 0.62] }); h.box(1.22, 0.08, 0.1, GOLD, 0, 0.5, 0.36, { round: 0.03 }); h.ball(0.11, '#ffffff', 0, 0.72, 0.3, { s: [1, 1, 0.5] }); for (const s of [-1, 1]) h.box(0.34, 0.05, 0.04, '#ffffff', 0, 0.6, 0.34, { r: [0, 0, s * 0.5] }); }
  if (on('patch')) { h.box(0.24, 0.2, 0.05, '#14121c', 0.17, 0.22, 0.385, { round: 0.02 }); h.box(0.84, 0.05, 0.8, '#14121c', 0, 0.34, 0, { r: [0, 0, -0.08], round: 0.01 }); }
  if (on('party')) { h.add(new THREE.ConeGeometry(0.28, 0.62, 20), '#ff5d47', { p: [0, 0.98, 0] }); for (let i = 0; i < 9; i++) { const y = 0.76 + (i % 3) * 0.16; const r = 0.27 * (1 - (y - 0.67) / 0.62); h.ball(0.045, ['#ffffff', GOLD, '#38e8ff'][i % 3], Math.cos(i * 2.1) * r, y, Math.sin(i * 2.1) * r, { seg: 7, rows: 5 }); } h.ball(0.1, GOLD, 0, 1.3, 0); }
  if (on('spinner')) { h.box(0.88, 0.14, 0.8, '#ffc83d', 0, 0.44, 0, { round: 0.06 }); h.box(0.5, 0.06, 0.24, '#ff5d47', 0, 0.44, 0.48, { round: 0.03 }); for (const [x, z, c] of [[-1, -1, '#2e9bff'], [1, -1, '#ff5d47'], [-1, 1, '#ff5d47'], [1, 1, '#2e9bff']]) h.box(0.42, 0.28, 0.38, c, x * 0.2, 0.55, z * 0.18, { round: 0.12, seg: 3 }); h.cyl(0.03, 0.03, 0.2, '#30343f', 0, 0.8, 0, { seg: 6 }); for (const s of [-1, 1]) h.box(0.4, 0.03, 0.13, '#22c58b', s * 0.21, 0.98, 0, { r: [s * 0.35, 0, 0], round: 0.01 }); }
  if (on('stars')) for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2 + PI / 2; h.add(new THREE.ConeGeometry(0.055, 0.12, 4), GOLD, { p: [s * 0.17 + Math.cos(a) * 0.1, 0.33 + Math.sin(a) * 0.1, 0.38], r: [0, 0, a - PI / 2], g: 'shiny' }); } h.cyl(0.095, 0.095, 0.04, '#30343f', s * 0.17, 0.31, 0.385, { r: [PI / 2, 0, 0], seg: 16 }); }
  if (on('jet')) for (const s of [-1, 1]) { b.cyl(0.13, 0.13, 0.56, '#e4eaf5', s * 0.16, 0.5, -0.32, { g: 'shiny' }); b.ball(0.13, '#ff5d47', s * 0.16, 1.06, -0.32, { s: [1, 1.2, 1] }); b.cyl(0.07, 0.12, 0.12, '#30343f', s * 0.16, 0.4, -0.32); b.add(new THREE.ConeGeometry(0.09, 0.3, 10), '#ffb02e', { p: [s * 0.16, 0.24, -0.32], r: [PI, 0, 0], g: 'neon' }); }
  if (on('shades')) { h.box(0.62, 0.17, 0.06, '#14121c', 0, 0.26, 0.35, { round: 0.05 }); for (const s of [-1, 1]) h.box(0.04, 0.05, 0.4, '#14121c', s * 0.37, 0.33, 0.16); }
  if (on('round')) { for (const s of [-1, 1]) h.torus(0.12, 0.025, '#8a5a33', s * 0.165, 0.33, 0.37, { seg: 18 }); h.box(0.1, 0.03, 0.03, '#8a5a33', 0, 0.34, 0.38); }
  // A small bag on a belt, with a big zip.
  if (on('zip')) { b.box(0.6, 0.09, 0.4, '#20304f', 0, 0.58, 0, { round: 0.03 }); b.box(0.36, 0.24, 0.16, '#12a871', 0, 0.5, 0.23, { round: 0.06 }); b.box(0.28, 0.035, 0.03, GOLD, 0, 0.65, 0.31, { g: 'shiny' }); b.box(0.05, 0.09, 0.03, GOLD, 0.12, 0.58, 0.325, { g: 'shiny' }); }
  if (on('pack')) { b.box(0.48, 0.52, 0.24, '#2e9bff', 0, 0.55, -0.28, { round: 0.1 }); b.box(0.32, 0.22, 0.1, GOLD, 0, 0.6, -0.42, { round: 0.05 }); }
  if (on('cape')) { b.box(0.62, 0.86, 0.05, '#e8344e', 0, 0.26, -0.27, { r: [0.12, 0, 0] }); b.box(0.5, 0.1, 0.4, '#e8344e', 0, 1.04, -0.02, { round: 0.04 }); }
  if (on('wings')) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = 0.75 - i * 0.36; const l = 0.72 - i * 0.07; b.box(l, 0.15, 0.05, i % 2 ? '#ffe08a' : GOLD, s * (0.16 + Math.cos(a) * l * 0.5), 0.82 + Math.sin(a) * l * 0.5, -0.24 - i * 0.012, { round: 0.02, r: [0, 0, s * a], g: 'shiny' }); }
}
