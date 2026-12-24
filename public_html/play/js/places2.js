// The newer places on the park side: job sites, the style shop, the pier and the city projects.
// They stay low, because the camera looks over them at the street.
import * as THREE from 'three';
import { Kit, sign } from './kit.js';

const PI = Math.PI; const GOLD = '#ffc83d'; const NAVY = '#1b2747';
const stripes = (k, w, y, z, a, b = '#ffffff', depth = 1.2) => { const n = Math.max(3, Math.round(w / 0.8)); for (let i = 0; i < n; i++) k.box(w / n, 0.12, depth, i % 2 ? b : a, -w / 2 + (i + 0.5) * (w / n), y, z + depth / 2 - 0.1, { r: [0.38, 0, 0] }); };
const parcel = (k, x, y, z, s, ry = 0) => { k.box(s, s * 0.8, s, '#d9a56c', x, y, z, { r: [0, ry, 0], round: 0.03 }); k.box(s * 0.22, s * 0.82, s * 1.02, '#fff1c9', x, y, z, { r: [0, ry, 0] }); };

export const SIZE2 = { depot: [7.4, 4], wash: [7.6, 4], auction: [9, 4], site: [7.6, 5], style: [7.4, 4], pier: [4.6, 1] };
export const PLACES2 = {
  depot(k, add) {
    k.box(7.4, 0.2, 4.2, '#d9d3c7'); k.box(6.8, 2.7, 3.4, '#ffb52e', 0, 0.2, -0.2); k.box(7.2, 0.3, 3.9, NAVY, 0, 2.9, -0.2, { round: 0.1 });
    k.box(2.6, 2.1, 0.12, '#30343f', -1.6, 0.2, 1.52); k.box(2.8, 0.3, 0.3, '#c8d0de', -1.6, 2.2, 1.55); k.window(1.5, 1.1, 1.7, 1.2, 1.5, { g: 'winA' }); k.box(2, 0.12, 0.6, '#ffffff', 1.7, 1.0, 1.8, { round: 0.04 });
    parcel(k, -2.2, 0.2, 1.7, 0.8, 0.2); parcel(k, -1.3, 0.2, 1.8, 0.65, -0.3); parcel(k, -1.9, 0.85, 1.65, 0.55, 0.5); parcel(k, 3, 0.2, 2.1, 0.7, 0.4); parcel(k, 3.05, 0.76, 2.1, 0.5, 0.1);
    add(sign('DELIVERY DEPOT', { w: 5, h: 0.8, fg: NAVY }), 0, 3.6, 0.6, 5.4, 0.95, '#ffffff', k);
  },
  wash(k, add) {
    k.box(7.6, 0.2, 4.2, '#c9e6ee'); k.box(7, 2.6, 0.4, '#8fd3e8', 0, 0.2, -1.5); for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) k.box(0.98, 0.82, 0.05, '#b8e6f3', -2.95 + i * 0.98, 0.25 + j * 0.86, -1.28);
    for (const x of [-3.3, 3.3]) k.box(0.4, 2.9, 3.2, '#2e7bff', x, 0.2, -0.1, { round: 0.1 }); k.box(7.2, 0.35, 3.4, '#ffffff', 0, 3.0, -0.1, { round: 0.1 });
    for (const [x, c] of [[-1.5, '#ff5d47'], [0, GOLD], [1.5, '#22c58b']]) { k.cyl(0.42, 0.42, 1.8, c, x, 0.4, -0.9, { seg: 16 }); for (let i = 0; i < 5; i++) k.torus(0.44, 0.06, '#ffffff', x, 0.65 + i * 0.34, -0.9, { r: [PI / 2, 0, 0], seg: 14, rows: 6 }); }
    for (const [x, y, z, r] of [[-2.4, 0.5, 1.5, 0.35], [-1.9, 0.35, 1.9, 0.2], [2.5, 0.55, 1.6, 0.4], [2.0, 0.35, 2, 0.18], [2.9, 0.3, 2.1, 0.16]]) k.ball(r, '#e8fbff', x, y, z, { g: 'shiny' });
    add(sign('BUBBLE WASH', { w: 4.8, h: 0.8, fg: '#ffffff' }), 0, 3.75, 0.9, 5.2, 0.95, '#2e7bff', k);
  },
  auction(k, add) {
    k.box(9.2, 0.2, 4.2, '#d9d3c7'); k.box(8.8, 2.8, 3.2, '#e9e4da', 0, 0.2, -0.4); k.box(9.1, 0.3, 3.6, '#c94f4f', 0, 3, -0.4, { round: 0.08 });
    ['#ff5d47', '#2e9bff', '#22c58b'].forEach((c, i) => { const x = -2.9 + i * 2.9; k.box(2.4, 2.3, 0.1, c, x, 0.2, 1.22); for (let j = 0; j < 6; j++) k.box(2.4, 0.06, 0.05, '#ffffff', x, 0.45 + j * 0.36, 1.29); k.box(0.3, 0.3, 0.12, GOLD, x, 0.35, 1.32, { round: 0.05 }); });
    k.box(0.9, 1.1, 0.6, '#8a5a33', 0, 0.2, 2, { round: 0.05 }); k.box(1.1, 0.1, 0.8, '#b97a45', 0, 1.3, 2); k.cyl(0.1, 0.1, 0.3, '#5b3a29', 0.1, 1.44, 2, { r: [0, 0, PI / 2] }); k.cyl(0.03, 0.03, 0.4, '#5b3a29', -0.15, 1.42, 2, { r: [0, 0, 1.2] });
    add(sign('LOCKER AUCTION', { w: 5.4, h: 0.8, fg: '#ffffff' }), 0, 3.8, 0.9, 5.8, 0.95, '#c94f4f', k);
  },
  site(k, add) {
    k.box(7.8, 0.15, 5.2, '#cdb48f'); k.box(3.4, 0.9, 2.6, '#7fb4d6', -1.6, 0.15, -0.8); k.box(3.5, 0.12, 2.7, '#ffffff', -1.6, 1.05, -0.8); k.box(3.2, 0.9, 2.4, '#ff8a4c', -1.6, 1.17, -0.8); k.box(3.3, 0.12, 2.5, '#ffffff', -1.6, 2.07, -0.8);
    for (let i = 0; i < 4; i++) for (const s of [-0.12, 0.12]) k.box(0.1, 2.05, 0.1, GOLD, 2.3 + s * 3, 0.15 + i * 2.05, -1 + (i % 2 ? s : -s) * 3); for (let i = 0; i < 9; i++) k.box(0.95, 0.09, 0.09, GOLD, 2.3, 0.6 + i * 0.95, -1, { r: [0, 0, i % 2 ? 0.7 : -0.7] });
    k.box(0.9, 0.9, 0.9, '#ff5d47', 2.3, 8.3, -1, { round: 0.1 }); k.box(7, 0.28, 0.28, GOLD, 0.2, 9.2, -1); k.box(0.9, 0.7, 0.7, '#7b859b', 3.6, 8.6, -1); k.box(0.05, 4, 0.05, '#30343f', -2, 5.2, -1); k.box(1.4, 0.4, 1, '#22c58b', -2, 4.8, -1, { round: 0.05 });
    for (const x of [-3.4, 0.6, 3.4]) { k.cyl(0.05, 0.28, 0.7, '#ff7a45', x, 0.15, 2.1, { seg: 12 }); k.cyl(0.14, 0.19, 0.16, '#ffffff', x, 0.4, 2.1, { seg: 12 }); }
    k.box(3.4, 0.24, 0.1, '#ffffff', -1.4, 0.8, 2.2); for (let i = 0; i < 4; i++) k.box(0.42, 0.25, 0.11, '#ff7a45', -2.7 + i * 0.86, 0.8, 2.2);
    add(sign('TOWER CRANE', { w: 4, h: 0.7, fg: NAVY }), -1.5, 2.9, 0.4, 4.3, 0.85, GOLD, k);
  },
  style(k, add) {
    k.box(7.4, 0.2, 4.2, '#d9d3c7'); k.box(6.8, 2.8, 3.4, '#ff9ec2', 0, 0.2, -0.2); k.box(7.2, 0.3, 3.8, '#ffffff', 0, 3, -0.2, { round: 0.1 }); k.window(2.5, 1.7, -1.9, 0.75, 1.5, { g: 'winA' }); k.window(1.6, 1.2, 2.3, 1.1, 1.5, { g: 'winA' });
    k.box(1.2, 2.2, 0.14, '#7a4f9a', 0.5, 0.2, 1.52); k.ball(0.07, GOLD, 0.9, 1.3, 1.65); stripes(k, 6.8, 2.7, 1.45, '#8b5cf6');
    for (const [x, c] of [[-2.5, '#2e9bff'], [-1.5, GOLD]]) { k.box(0.5, 0.6, 0.24, c, x, 1.0, 1.75, { round: 0.1 }); k.cyl(0.04, 0.04, 0.6, '#c8d0de', x, 0.4, 1.75); }
    k.box(0.9, 0.6, 0.7, '#8a5a33', 3, 0.2, 2.2, { round: 0.05 }); k.add(new THREE.ConeGeometry(0.75, 0.45, 4), '#ff5d47', { p: [3, 1.02, 2.2], r: [0, PI / 4, 0] }); k.ball(0.17, '#2b1d16', 3, 0.45, 2.52, { s: [1, 1.2, 0.3] });
    add(sign('THREADS & PAWS', { w: 5, h: 0.8, fg: '#ffffff' }), 0, 3.75, 0.9, 5.4, 0.95, '#8b5cf6', k);
  },
  pier(k, add) {
    for (let i = 0; i < 26; i++) k.box(4, 0.16, 0.62, i % 2 ? '#c98a4e' : '#b97a45', 0, -0.16, i * 0.68);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { k.cyl(0.15, 0.17, 3.4, '#7a4f2e', s * 2, -2.2, 0.4 + i * 3.3, { seg: 8 }); k.ball(0.19, '#ffffff', s * 2, 1.2, 0.4 + i * 3.3, { seg: 8, rows: 6 }); }
    for (const s of [-1, 1]) k.box(0.08, 0.1, 16.6, '#ffffff', s * 2, 0.75, 8.6);
    k.box(0.8, 0.5, 0.6, '#2e9bff', 1.3, 0, 15.6, { round: 0.05 }); k.box(0.86, 0.12, 0.66, '#ffffff', 1.3, 0.5, 15.6, { round: 0.03 }); k.cyl(0.24, 0.2, 0.45, '#c8d0de', -1.4, 0, 15.8);
    add(sign('PIER FISHING', { w: 3.4, h: 0.6, fg: '#ffffff' }), 0, 3.1, 0.2, 3.7, 0.75, '#1f9e8f', k); for (const s of [-1, 1]) k.box(0.16, 3.4, 0.16, '#7a4f2e', s * 1.95, 0, 0.1);
  },
};

export const PROJECT_SIZE = { skate: [11, 5], garden: [10, 5], stage: [9, 5], light: [5, 5] };
const PROJECT = {
  skate(k, add) {
    k.box(11, 0.14, 5.4, '#c3cbdb'); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.box(0.42, 0.14 + (i * i) * 0.045, 4.6, i % 2 ? '#8fb7ff' : '#7aa7f5', s * (2.6 + i * 0.4), 0.14, 0);
    k.box(1.8, 0.5, 1.6, '#ff5d47', 0, 0.14, -1, { round: 0.05 }); k.cyl(0.06, 0.06, 2.6, GOLD, 0, 0.75, 1.2, { r: [0, 0, PI / 2] }); for (const x of [-1.1, 1.1]) k.box(0.1, 0.65, 0.1, GOLD, x, 0.14, 1.2);
    add(sign('SKATE PARK', { w: 3.6, h: 0.7, fg: NAVY }), 0, 2.4, -2.4, 3.9, 0.85, GOLD, k); for (const x of [-1.7, 1.7]) k.box(0.12, 2.1, 0.12, '#30343f', x, 0, -2.5);
  },
  garden(k) {
    k.box(10, 0.1, 5, '#8fd06a'); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = -3.6 + i * 2.4; const z = -1.1 + r * 2.2; k.box(1.9, 0.4, 1.3, '#a7794c', x, 0.1, z); k.box(1.7, 0.1, 1.1, '#5b3a29', x, 0.46, z); for (let j = 0; j < 6; j++) { const c = [['#ff5d47', '#4fb56a'], ['#ff9d3d', '#66c97c'], ['#8b5cf6', '#3fa35b'], [GOLD, '#4fb56a']][(i + r) % 4]; const px = x - 0.6 + (j % 3) * 0.6; const pz = z - 0.25 + Math.floor(j / 3) * 0.5; k.rock(0.22, c[1], px, 0.68, pz); k.ball(0.11, c[0], px + 0.08, 0.86, pz + 0.08, { seg: 8, rows: 6 }); } }
    for (let i = 0; i < 11; i++) k.box(0.14, 0.8, 0.1, '#ffffff', -4.9 + i * 0.98, 0, -2.4); k.box(10, 0.1, 0.08, '#ffffff', 0, 0.5, -2.4);
    k.cyl(0.05, 0.05, 1.7, '#8a5a33', 4.2, 0, 0); k.box(0.9, 0.09, 0.09, '#8a5a33', 4.2, 1.1, 0); k.box(0.5, 0.6, 0.3, '#ff5d47', 4.2, 0.75, 0, { round: 0.08 }); k.ball(0.26, '#ffe1b0', 4.2, 1.65, 0); k.cyl(0.42, 0.42, 0.05, '#e0b04a', 4.2, 1.8, 0); k.cyl(0.2, 0.26, 0.26, '#e0b04a', 4.2, 1.84, 0);
  },
  stage(k) {
    k.box(8.4, 0.8, 4.2, '#7a4f2e'); k.box(8.6, 0.12, 4.4, '#c98a4e', 0, 0.8, 0); for (const x of [-4, 4]) for (const z of [-1.8, 1.8]) k.cyl(0.1, 0.1, 4, '#30343f', x, 0.8, z); k.box(8.8, 0.3, 4.6, '#8b5cf6', 0, 4.7, 0, { round: 0.1 });
    for (const x of [-3.3, 3.3]) { k.box(0.9, 1.6, 0.7, '#20222b', x, 0.92, 1.3, { round: 0.06 }); k.cyl(0.3, 0.3, 0.1, '#5b6274', x, 1.3, 1.65, { r: [PI / 2, 0, 0] }); k.cyl(0.2, 0.2, 0.1, '#5b6274', x, 2, 1.65, { r: [PI / 2, 0, 0] }); }
    k.box(6.4, 2.8, 0.1, '#1b2747', 0, 1.1, -1.8); for (let i = 0; i < 11; i++) k.box(0.36, 0.4 + Math.abs(Math.sin(i * 1.9)) * 1.7, 0.08, ['#ff4fa3', '#38e8ff', GOLD][i % 3], -2.6 + i * 0.52, 1.4, -1.7, { g: 'neon' });
    for (let i = 0; i < 8; i++) k.ball(0.13, ['#ffe08a', '#ff9d7a', '#9fe8ff'][i % 3], -3.8 + i * 1.09, 4.55, 2.3, { g: 'neon', seg: 8, rows: 6 }); k.cyl(0.03, 0.03, 1.3, '#c8d0de', 0, 0.92, 0.9); k.ball(0.1, '#20222b', 0, 2.28, 0.9);
  },
  light(k) {
    for (let i = 0; i < 9; i++) k.rock(0.9 + (i % 3) * 0.3, i % 2 ? '#8b93a8' : '#a3abbe', Math.cos(i * 0.7) * 2, 0.2, Math.sin(i * 0.7) * 1.8); for (let i = 0; i < 6; i++) k.cyl(1.55 - i * 0.13, 1.68 - i * 0.13, 1.7, i % 2 ? '#ffffff' : '#ff5d47', 0, 0.3 + i * 1.7, 0, { seg: 20 });
    k.cyl(1.25, 1.25, 0.2, NAVY, 0, 10.5, 0, { seg: 20 }); k.cyl(0.7, 0.7, 1.2, '#fff3c4', 0, 10.7, 0, { seg: 16, g: 'neon' }); k.cyl(0.05, 1.05, 1, '#ff5d47', 0, 11.9, 0, { seg: 20 });
  },
};
const place = (fn) => { const k = new Kit(); const signs = []; const add = (mesh, x, y, z, w, h, bg, kit) => { if (bg) kit.box(w, h, 0.2, bg, x, y - h / 2, z - 0.12, { round: 0.08 }); mesh.position.set(x, y, z); signs.push(mesh); }; fn(k, add); const g = k.build(); signs.forEach((s) => g.add(s)); return g; };
export const makePlace2 = (id) => place(PLACES2[id]);
export const makeProject = (id) => place(PROJECT[id]);
// The board that stands where a project could be built.
export function makePlot(name) {
  return place((k, add) => { for (const x of [-1.5, 1.5]) k.box(0.14, 2, 0.14, '#8a5a33', x, 0, 0); add(sign('CITY PROJECT', { w: 3, h: 0.5, fg: '#ffffff' }), 0, 2.35, 0.14, 3.6, 0.6, '#12a871', k); add(sign(name, { w: 3.2, h: 0.75, fg: NAVY }), 0, 1.6, 0.14, 3.6, 0.95, '#ffffff', k); });
}
