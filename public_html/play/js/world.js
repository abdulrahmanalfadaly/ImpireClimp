// The 3D city: streets, light, weather, people, cars, and the lots the player can own.
import * as THREE from 'three';
import { near, detailed } from './people.js';
import { Kit, mats, free, lean, detail, tree, palm, hedge, meadow } from './kit.js';
import { makeSky, Air, noiseMap } from './sky.js';
import { makePerson, posePerson, makePlace, makeTower, makeRide, car, loft, block, vents, ac, LOOKS, SIZE, SHIRTS } from './models.js';
import { BIZ_ORDER, RIDES } from './data.js';
import { makePlace2, makeProject, makePlot, SIZE2, PROJECT_SIZE } from './places2.js';
import { makePet, posePet } from './pets.js';
import { PROJECTS } from './content.js';

const PI = Math.PI;
const FRONT = -10.5;
const north = (id, x) => ({ x, z: FRONT - SIZE[id][1] / 2, w: SIZE[id][0], d: SIZE[id][1] });
const south = (id, x) => ({ x, z: 14.5, w: SIZE2[id][0], d: SIZE2[id][1] });
const plot = (id, x, z) => ({ x, z, w: PROJECT_SIZE[id][0], d: PROJECT_SIZE[id][1] });
export const LOTS = {
  garage: north('garage', -47), scrap: north('scrap', -31), bank: north('bank', -14.8),
  bikes: north('bikes', 14.8), arcade: north('arcade', 30.4), flats: north('flats', 46.4), studio: north('studio', 62.4),
  lemon: { x: -13, z: 14.5, w: 4, d: 2.4 }, coffee: { x: 14, z: 14.5, w: 8.4, d: 3 },
  tower: { x: 0, z: -45, w: 13, d: 11 },
  style: south('style', -62), auction: south('auction', -47), depot: south('depot', -31), wash: south('wash', 31), site: south('site', 48), pier: { x: 0, z: 33, w: 4.6, d: 1 },
  skate: plot('skate', -40, 27.5), stage: plot('stage', 20, 28), garden: plot('garden', 38, 27.5), light: plot('light', 65, 28.5),
};
const BOUNDS = { x0: -70, x1: 72, z0: -37, z1: 33 };
// Where you stand to use a place.
export const STAND = {
  garage: [-48.8, -7.6], scrap: [-31, -8.6], bank: [-14.8, -8], bikes: [14.8, -8], arcade: [30.4, -8], flats: [46.4, -8], studio: [62.4, -7],
  lemon: [-13, 18], coffee: [13.3, 18.3], tower: [0, -34],
  style: [-62, 18.4], auction: [-47, 18.4], depot: [-31, 18.4], wash: [31, 18.4], site: [48, 18.9], pier: [0, 34.5],
  skate: [-40, 23.6], stage: [20, 24.2], garden: [38, 23.6], light: [61.6, 24.6],
};
export const JOB_PLACES = ['depot', 'wash', 'pier', 'auction', 'site'];
const PLACES_2 = [...JOB_PLACES, 'style'];
const PLOTS = Object.keys(PROJECTS);
// Openings between the park buildings, used to find a way round them.
const GAPS = [-68, -56.5, -38.5, -22, -7.6, 7, 22.5, 39.4, 56];

// Hour, sky above, sky at the horizon, sunlight, its strength, clouds in light and in shade.
const KEYS = [
  [8, '#3a70ae', '#c3d3db', '#ffe0b4', 3.3, '#fff3e2', '#9aa9ba'], [12, '#2b68ae', '#b4cbdc', '#fff3e0', 3.9, '#ffffff', '#a9b8c8'], [17, '#3c6ea6', '#dccfb4', '#ffd49c', 3.4, '#fff0d8', '#a39ea8'],
  [19, '#37497c', '#e09a66', '#ff9c58', 2.3, '#ffc79a', '#7d6780'], [20.3, '#121a34', '#3f3f5c', '#9fb4e0', 0.6, '#4d4f68', '#23273c'], [22, '#060a16', '#161d32', '#9fb4e0', 0.55, '#262c40', '#0e1322'],
].map(([h, a, b, c, i, d, e]) => ({ h, a: new THREE.Color(a), b: new THREE.Color(b), c: new THREE.Color(c), i, d: new THREE.Color(d), e: new THREE.Color(e) }));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export class World {
  constructor(game, quality) {
    this.g = game;
    this.t = 0;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#cfeaff', 80, 340);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.3, 700);
    this.yaw = 0; this.pitch = 0.21; this.dist = 11.5; this.focus = V3(-40, 1, -4);
    this.blocks = []; this.rounds = []; this.towers = []; this.walls = [];
    this.lots = {}; this.labels = [];
    this.lights();
    this.sky();
    this.city();
    this.sea();
    this.effects();
    this.traffic();
    this.markers();
    this.refresh(true);
    this.setQuality(quality);
  }

  lights() {
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; const s = this.sun.shadow;
    Object.assign(s.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 190 }); s.bias = -0.0003; s.normalBias = 0.04; this.hemi = new THREE.HemisphereLight('#dfeaf4', '#8a8272', 0.3); this.scene.add(this.sun, this.sun.target, this.hemi);
  }
  sky() { const { dome, U } = makeSky(); this.skyU = U; this.dome = dome; this.scene.add(dome); }
  // Low, medium and high. Everything here can change while playing.
  setQuality(q, renderer) {
    this.quality = q; const size = { low: 1024, medium: 2048, high: 3072 }[q]; const s = this.sun.shadow; const span = q === 'low' ? 24 : 34; Object.assign(s.camera, { left: -span, right: span, top: span, bottom: -span }); s.camera.updateProjectionMatrix(); this.span = span; if (s.mapSize.x !== size) { s.mapSize.set(size, size); s.map?.dispose(); s.map = null; }
    this.grass.visible = q !== 'low'; this.grass.count = q === 'high' ? 9000 : 4000; this.cars.forEach((c, i) => { c.m.visible = i < { low: 5, medium: 7, high: 9 }[q]; });
    detail(q); const n = { low: 8, medium: 14, high: 18 }[q]; if (this.people?.length !== n) { this.people?.forEach((p) => free(p.m)); this.crowd(n); } this.reach = { low: 9, medium: 16, high: 34 }[q]; if (this.player) detailed(this.player.person, q === 'high' ? 'hi' : 'lo');
    if (renderer) { this.air ||= new Air(renderer); this.airAt = null; }
  }

  city() {
    const k = new Kit(); const flat = (g, o = {}) => ({ g, shade: false, ...o }); const C2 = '#d9d6cd';
    // Ground, from the back lots to the beach. It carries on past both ends of the street, because you can look that way too.
    for (const [x, w] of [[-104, 192], [104, 192]]) k.box(w, 1, 26, '#8d8a82', x, -0.88, -23.5, flat('concrete')); k.box(400, 1, 90, null, 0, -0.9, -81, flat('grass'));
    k.box(400, 1, 25, null, 0, -0.87, 18.5, flat('grass')); k.box(400, 1, 9, null, 0, -0.88, 35.5, flat('sand')); k.box(400, 0.6, 30, null, 0, -2.42, 54, flat('sand', { r: [0.142, 0, 0] }));
    k.box(400, 1, 10, null, 0, -1.0, 0, flat('asphalt')); k.box(8, 1, 32, null, 0, -1.0, -21, flat('asphalt'));
    for (const s of [-1, 1]) { k.box(192, 1, 5.6, null, s * 104, -0.86, -7.8, flat('pave')); k.box(4, 1, 32.4, null, s * 6, -0.862, -21.3, flat('pave')); k.box(196, 0.3, 0.2, C2, s * 102.1, -0.14, -5, flat('concrete')); k.box(0.2, 0.3, 32, C2, s * 4, -0.14, -21, flat('concrete')); }
    k.box(400, 1, 4, null, 0, -0.86, 7, flat('pave')); k.box(400, 0.3, 0.2, C2, 0, -0.14, 5, flat('concrete')); k.box(400, 0.12, 0.14, C2, 0, 0.05, 9, flat('concrete')); k.box(17, 1, 11, null, 0, -0.865, -42.5, flat('pave'));
    // The square around the fountain.
    k.cyl(11, 11, 0.12, null, 0, 0.03, 18, flat('cobble', { seg: 64 })); k.torus(11, 0.12, C2, 0, 0.07, 18, flat('concrete', { r: [PI / 2, 0, 0], seg: 64, rows: 6 })); k.torus(8.4, 0.09, C2, 0, 0.09, 18, flat('concrete', { r: [PI / 2, 0, 0], seg: 64, rows: 6 })); for (const s of [-1, 1]) k.box(11.2, 0.12, 4, null, s * 16.4, 0.02, 18.6, flat('cobble')); k.box(4.4, 0.12, 6, null, 0, 0.02, 30.5, flat('planks'));
    const line = flat('stucco'); const white = '#d8d6cf';
    for (let i = 0; i < 80; i++) { const x = -198 + i * 5; if (Math.abs(x) > 6 && Math.abs(Math.abs(x) - 8.4) > 2) k.box(2.4, 0.012, 0.14, '#cfae5a', x, 0, 0, line); } for (const z of [-4.55, 4.55]) for (const s of [-1, 1]) k.box(188, 0.012, 0.1, white, s * 104, 0, z, line); for (let i = 0; i < 6; i++) k.box(0.14, 0.012, 2, '#cfae5a', 0, 0, -12 - i * 4.4, line);
    for (const x of [-8.4, 8.4]) for (let i = 0; i < 8; i++) k.box(2.6, 0.012, 0.55, white, x, 0.001, -4.2 + i * 1.2, line); for (let i = 0; i < 6; i++) k.box(0.55, 0.012, 2.4, white, -3 + i * 1.2, 0.001, -7.8, line);
    for (const [x, z] of [[-26, 1.6], [19, -1.9], [44, 2.2], [-58, -2], [1.6, -18]]) { k.cyl(0.36, 0.36, 0.014, '#4b4e52', x, 0, z, { g: 'metal', seg: 28 }); k.torus(0.36, 0.02, '#2c2e31', x, 0.008, z, { r: [PI / 2, 0, 0], rows: 5, s: [1, 1, 0.4] }); } for (let i = 0; i < 12; i++) k.box(0.7, 0.016, 0.3, '#33363a', -66 + i * 12, 0, i % 2 ? 4.7 : -4.7, { g: 'metal' });
    // Fountain.
    const st = flat('stone'); k.cyl(3.2, 3.35, 0.55, null, 0, 0.1, 18, { g: 'stone', seg: 48, shade: false }); k.torus(3.1, 0.17, '#d8d0bf', 0, 0.68, 18, { ...st, r: [PI / 2, 0, 0], seg: 56 }); k.cyl(2.95, 2.95, 0.03, '#2c5560', 0, 0.63, 18, { seg: 48, g: 'glass' }); k.cyl(0.32, 0.5, 1.5, '#d8d0bf', 0, 0.6, 18, { ...st, seg: 28 }); for (const [r, y] of [[1.35, 2.0], [0.7, 2.9]]) { k.add(new THREE.SphereGeometry(r, 36, 10, 0, PI * 2, PI * 0.6, PI * 0.4), '#d8d0bf', { ...st, p: [0, y + r * 0.35, 18], s: [1, 0.7, 1] }); k.torus(r * 0.95, 0.06, '#d8d0bf', 0, y + r * 0.13, 18, { ...st, r: [PI / 2, 0, 0], seg: 40 }); k.cyl(r * 0.92, r * 0.92, 0.02, '#3c6a74', 0, y + r * 0.10, 18, { seg: 36, g: 'glass' }); } k.cyl(0.12, 0.2, 0.9, '#d8d0bf', 0, 2.0, 18, st); k.ball(0.16, '#d8d0bf', 0, 3.1, 18, st); this.rounds.push([0, 18, 3.6]);
    // Trees, lamps, benches.
    [[-54, 12], [-40.6, 12], [-24.6, 12], [-22.5, 24], [25.5, 21.5], [24.6, 12], [43, 21.5], [42, 12], [55, 21], [66, 12], [-54.5, 23], [-70, 23], [60, 13]].forEach(([x, z], i) => { tree(k, x, z, { h: 5.2 + (i % 4) * 0.6, r: 1.75 + (i % 3) * 0.25, tint: ['#6f8f45', '#5f8040', '#7d9148'][i % 3], y: 0.1 }); this.rounds.push([x, z, 0.5]); });
    [[-54, 30], [-23, 31], [27.5, 31.5], [55, 30], [-69, 30]].forEach(([x, z], i) => { palm(k, x, z, { h: 5.6 + (i % 3) * 0.7 }); this.rounds.push([x, z, 0.5]); });
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; const x = s * (80 + Math.floor(i / 2) * 9); tree(k, x, 13 + ((i * 7) % 12), { h: 6 + (i % 3), r: 2.1, n: 40 }); if (i < 14) tree(k, s * (78 + Math.floor(i / 2) * 11), -13, { h: 5.5, r: 1.8, n: 34, tint: '#5f8040' }); } for (const s of [-1, 1]) for (const z of [-20, -27.5, -35]) { tree(k, s * 9.6, z, { h: 5, r: 1.5, n: 46, tint: '#7d9148' }); this.rounds.push([s * 9.6, z, 0.4]); }
    this.lamps = []; const iron = '#23282c';
    for (const [x, z] of [[-54, 8.4], [-38, 8.4], [-22, 8.4], [22, 8.4], [38, 8.4], [54, 8.4], [68, 8.4], [-39.7, -9.6], [-22.8, -9.6], [22.4, -9.6], [38.4, -9.6], [54.2, -9.6], [-7.4, -16], [7.4, -16], [-7.4, -30], [7.4, -30], [-9, 24], [9, 24]]) {
      k.cyl(0.13, 0.17, 0.5, iron, x, 0.1, z, { seg: 14 }); k.cyl(0.05, 0.085, 3.7, iron, x, 0.6, z, { seg: 12 }); for (const y of [0.62, 1.5, 4.1]) k.torus(0.085, 0.02, iron, x, y, z, { r: [PI / 2, 0, 0], rows: 6, seg: 16 }); k.cyl(0.2, 0.11, 0.42, '#ffeec8', x, 4.3, z, { g: 'neon', seg: 6 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + PI / 6; k.box(0.018, 0.46, 0.018, iron, x + Math.sin(a) * 0.16, 4.28, z + Math.cos(a) * 0.16, { r: [Math.cos(a) * 0.21, 0, -Math.sin(a) * 0.21] }); } k.cyl(0.05, 0.27, 0.2, iron, x, 4.73, z, { seg: 6 }); k.ball(0.05, iron, x, 4.97, z, { seg: 10, rows: 8 }); k.cyl(0.13, 0.08, 0.06, iron, x, 4.24, z, { seg: 6 }); this.lamps.push([x, z]); this.rounds.push([x, z, 0.3]);
    }
    for (const [x, z] of [[-6, 24.5], [6, 24.5], [-32, 10.2], [32, 10.2], [50, 10.2]]) { for (let i = 0; i < 4; i++) k.box(1.9, 0.035, 0.1, '#8a5a33', x, 0.55, z - 0.2 + i * 0.12); for (let i = 0; i < 3; i++) k.box(1.9, 0.1, 0.035, '#8a5a33', x, 0.68 + i * 0.14, z + 0.26 + i * 0.03, { r: [0.2, 0, 0] }); for (const s of [-0.8, 0.8]) { k.box(0.05, 0.46, 0.05, iron, x + s, 0.1, z - 0.2); k.box(0.05, 0.98, 0.05, iron, x + s, 0.1, z + 0.27, { r: [0.12, 0, 0] }); k.box(0.05, 0.05, 0.5, iron, x + s, 0.5, z); k.box(0.05, 0.04, 0.42, iron, x + s, 0.78, z - 0.02); } }
    // Bins, hydrants, signs, traffic lights.
    for (const [x, z] of [[-29, 8.5], [29, 8.5], [-44.5, -9.7], [9.7, -9.7], [58, -9.6]]) { k.cyl(0.24, 0.2, 0.78, '#2f4238', x, 0.14, z, { g: 'metal', seg: 20 }); k.torus(0.24, 0.025, iron, x, 0.92, z, { r: [PI / 2, 0, 0], seg: 20, rows: 6 }); k.cyl(0.21, 0.21, 0.02, '#15171a', x, 0.9, z, { seg: 18 }); } for (const [x, z] of [[-36, 5.6], [27, -5.6], [62, 5.6]]) { const r = '#9c2f26'; k.cyl(0.1, 0.12, 0.52, r, x, 0.14, z, { seg: 14 }); k.ball(0.105, r, x, 0.68, z, { seg: 14, rows: 8 }); k.cyl(0.05, 0.05, 0.34, r, x, 0.3, z, { r: [0, 0, PI / 2], seg: 10 }); k.cyl(0.14, 0.14, 0.04, r, x, 0.14, z, { seg: 14 }); }
    for (const [x, z, a] of [[-10.2, 5.6, 1], [10.2, -5.6, -1], [-4.7, -9.8, 1], [4.7, 5.6, -1]]) { k.cyl(0.055, 0.07, 3.5, '#3a3f44', x, 0.14, z, { g: 'metal', seg: 12 }); k.box(0.26, 0.76, 0.22, '#1d2023', x, 2.85, z, { round: 0.03 }); for (let i = 0; i < 3; i++) { const on = i === 2; for (const f of [-1, 1]) { k.cyl(0.075, 0.075, 0.02, ['#5a1a16', '#5a4a1a', '#63e08a'][i], x + f * 0.135, 3.42 - i * 0.23, z, { r: [0, 0, PI / 2], g: on ? 'neon' : 'solid', seg: 16 }); k.box(0.1, 0.015, 0.18, '#1d2023', x + f * 0.17, 3.52 - i * 0.23, z); } } void a; }
    for (const [x, z, t] of [[-18.5, 5.7, 1], [36.5, -5.7, -1]]) { k.cyl(0.03, 0.03, 2.5, '#9a9d9f', x, 0.14, z, { g: 'metal', seg: 10 }); k.cyl(0.3, 0.3, 0.02, '#e6e4dd', x, 2.55, z, { r: [0, 0, PI / 2], seg: 30 }); k.torus(0.28, 0.035, '#a8231c', x + t * 0.012, 2.56, z, { r: [0, PI / 2, 0], seg: 30, rows: 6, s: [1, 1, 0.4] }); }
    // Beach umbrellas and loungers.
    for (const [x, c] of [[-20, '#a8443a'], [-12, '#3f6ea3'], [10, '#cf9f2e'], [49, '#3c7257']]) { k.cyl(0.03, 0.03, 2.5, '#d8d4c8', x, 0, 32, { seg: 10 }); for (let i = 0; i < 12; i++) k.add(new THREE.ConeGeometry(1.7, 0.55, 2, 3, true, (i / 12) * PI * 2, PI / 6), i % 2 ? '#ece6d8' : c, { p: [x, 2.45, 32], g: 'shell', shade: false }); for (const s of [1.5, -1.5]) { const w = x + s; for (let i = 0; i < 9; i++) k.box(0.62, 0.03, 0.12, '#a7794c', w, 0.36 + (i > 5 ? (i - 5) * 0.11 : 0), 32.7 - i * 0.16, { r: [i > 5 ? 0.6 : 0, 0, 0] }); for (const u of [-0.3, 0.3]) { k.box(0.05, 0.05, 1.0, '#8a5a33', w + u, 0.31, 32.25); for (const q of [32.65, 31.85]) k.box(0.05, 0.28, 0.05, '#8a5a33', w + u, 0.1, q); } k.box(0.56, 0.02, 0.85, s > 0 ? c : '#ece6d8', w, 0.392, 32.3, { g: 'fabric' }); } }
    for (const [x, w] of [[-39.6, 2.2], [-22.6, 2.2], [22.3, 2.4], [38.6, 2.4], [54, 2.2], [-56, 5], [71, 4]]) hedge(k, w, 1.5, 1.2, x, -11.6);
    // The blocks behind the shops, and along the street past both ends.
    const cols = ['#b88f74', '#c9bda5', '#8f9aa6', '#a56a55', '#b3b09c', '#c2c0ba', '#7d8894', '#d0b48c']; const surf = ['brick', 'stucco', 'panel', 'brick', 'stone', 'stucco', 'panel', 'stucco']; let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const near = (x, z, w, h, d, i) => { const g = surf[i % 8]; const n = Math.max(2, Math.round(w / 2.7)); const m = Math.max(2, Math.round(d / 3)); const top = block(k, { w, h, d, x, z, wall: g === 'brick' ? ['#a8674c', '#8f5a48', '#b0806a'][i % 3] : cols[i % 8], g, trim: ['#d8d0bf', '#8f8c86', '#4f565e'][i % 3] }); this.towers.push([x - w / 2, h, z - d / 2, x + w / 2, z + d / 2]); const f = ['#e6e1d5', '#4f565e'][i % 2]; for (let y = 1.3; y < h - 2; y += 2.7) { for (let j = 0; j < n; j++) for (const t of [0, 2]) k.window(1.15, 1.5, x - w / 2 + ((j + 0.5) * w) / n, y, z + (t ? -d / 2 : d / 2), { turn: t, frame: f }); for (let j = 0; j < m; j++) for (const t of [-1, 1]) k.window(1.1, 1.5, x + (t * w) / 2, y, z - d / 2 + ((j + 0.5) * d) / m, { turn: t, frame: f }); if (rnd() < 0.5) ac(k, x + w / 2 + 0.2, y + 0.2, z + d * 0.02 + 0.2, 1); } vents(k, top, [[x - w * 0.2, z - 1, 'hut'], [x + w * 0.25, z + 1, 'ac'], [x + w * 0.1, z + 2.4]]); };
    for (let i = 0; i < 17; i++) { const x = -76 + i * 10.2; if (Math.abs(x) < 13) { rnd(); rnd(); rnd(); continue; } near(x, -36 - rnd() * 6, 8 + rnd() * 1.6, 7 + rnd() * 9, 9, i); }
    for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { const x = sd * (15 + i * 3); const z = -51 - i * 12; const h = 16 + i * 8; k.box(10, h, 9, cols[(i + 3 + sd) % 8], x, 0, z, { g: 'fac' }); this.towers.push([x - 5, h, z - 4.5, x + 5, z + 4.5]); k.box(10.4, 0.5, 9.4, '#c9c4b8', x, h, z, flat('concrete')); }
    for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) { const x = sd * (i < 1 && sd > 0 ? 87 : 85) + sd * i * 12.5; const h = 9 + rnd() * 14; k.box(10.5, h, 9, cols[(i * 3 + 2 + sd) % 8], x, 0.1, -16.5, { g: 'fac' }); k.box(10.9, 0.5, 9.4, '#c9c4b8', x, h, -16.5, flat('concrete')); this.towers.push([x - 5.3, h, -21, x + 5.3, -12]); }
    for (let i = 0; i < 64; i++) { const x = -250 + i * 8 + rnd() * 5; const h = 20 + rnd() * 34 + (Math.abs(x) < 70 ? 16 : 0); const z = -76 - rnd() * 62; const w = 9 + rnd() * 7; const glass = rnd() < 0.45; k.box(w, h, w * (0.8 + rnd() * 0.4), glass ? ['#5d7488', '#4f6474', '#6a7f86'][i % 3] : cols[i % 8], x, 0, z, { g: glass ? 'curtain' : 'fac', shade: false, scale: 1.1 }); k.box(w * 0.6, 1.6, w * 0.5, '#8d8f90', x, h, z, flat('concrete')); if (i % 5 === 0) k.cyl(0.08, 0.25, 10, '#8d8f90', x, h, z, { seg: 6 }); }
    for (let i = 0; i < 40; i++) tree(k, -160 + i * 8.2 + rnd() * 3, -48 - rnd() * 20, { h: 6 + rnd() * 3, r: 2.4, n: 22, tint: i % 2 ? '#5f8040' : '#6f8f45' });
    // Cars parked behind the shops.
    [['#c9ccd1', -40, -26], ['#3a4149', -25, -26.5], ['#7a2a24', 24, -26], ['#d8d4c8', 41, -26.4], ['#34506a', 57, -26]].forEach(([c, x, z]) => { const b = new Kit(); car(b, c); for (const n in b.parts) for (const g of b.parts[n]) { g.translate(x, 0.12, z); (k.parts[n] ||= []).push(g); } });
    this.static = lean(k.build()); this.scene.add(this.static);
    // Grass blades, everywhere the lawn is not covered by something.
    const taken = Object.entries(LOTS).filter(([, l]) => l.z > 5).map(([, l]) => l); const W = 800; const D = 90; const area = [-200, 9.1, 400, 21.8]; const data = new Uint8Array(W * D * 4);
    for (let i = 0; i < D; i++) for (let j = 0; j < W; j++) { const x = area[0] + ((j + 0.5) / W) * area[2]; const z = area[1] + ((i + 0.5) / D) * area[3]; const no = Math.hypot(x, z - 18) < 11.4 || (Math.abs(x) < 22.3 && Math.abs(z - 18.6) < 2.4) || (Math.abs(x) < 2.6 && z > 26) || z < 9.3 || z > 30.8 || taken.some((l) => Math.abs(x - l.x) < l.w / 2 + 0.35 && Math.abs(z - l.z) < l.d / 2 + 0.35); data[(i * W + j) * 4] = no ? 0 : 255; }
    const mask = new THREE.DataTexture(data, W, D); mask.needsUpdate = true; this.grass = meadow(9000, mask, area); this.scene.add(this.grass);

    // Lamp glow, only seen at night.
    const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'); const gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(0.35, 'rgba(255,196,120,.38)'); gr.addColorStop(1, 'rgba(255,180,90,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    this.glowMat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false }); this.haloMat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
    const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(10, 10).rotateX(-PI / 2), this.glowMat, this.lamps.length);
    this.lamps.forEach(([x, z], i) => { pools.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.19, z)); const sp = new THREE.Sprite(this.haloMat); sp.position.set(x, 4.5, z); sp.scale.setScalar(2.4); this.scene.add(sp); }); pools.frustumCulled = false; this.scene.add(pools);

    // Solid ground the player cannot walk through.
    this.blocks.push([-80, FRONT, -8.2, -80], [8.2, FRONT, 90, -80]);
    for (const id of ['lemon', 'coffee', 'tower', ...PLACES_2.filter((x) => x !== 'pier')]) { const l = LOTS[id]; this.blocks.push([l.x - l.w / 2 - 0.3, l.z + l.d / 2 + 0.2, l.x + l.w / 2 + 0.3, l.z - l.d / 2 - 0.2]); }
  }

  sea() {
    this.seaU = { t: { value: 0 }, nm: { value: noiseMap() } }; const mat = new THREE.MeshStandardMaterial({ color: '#1f4f5c', roughness: 0.09, metalness: 0.05 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uT: this.seaU.t, uN: this.seaU.nm }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT; uniform sampler2D uN; float wv(vec2 p){ return texture2D(uN,p*.021+vec2(uT*.006,uT*.011)).r*1.5+texture2D(uN,p*.083+vec2(-uT*.017,uT*.021)).g*.42; }')
        .replace('#include <normal_fragment_maps>', 'float dd=length(vViewPosition); float hs=wv(vW.xz); float ee=.35+dd*.004; vec2 gg=vec2(wv(vW.xz+vec2(ee,0.))-hs,wv(vW.xz+vec2(0.,ee))-hs)/ee; gg*=1.25/(1.+dd*.012); normal=normalize((viewMatrix*vec4(-gg.x,1.,-gg.y,0.)).xyz);')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat shore=smoothstep(62.,44.,vW.z); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.40,.38),shore*.75); float edge=43.2+sin(uT*.55)*1.0+texture2D(uN,vec2(vW.x*.03,uT*.01)).r*2.6; float fo=smoothstep(1.5,.0,abs(vW.z-edge))*smoothstep(.36,.62,texture2D(uN,vW.xz*.16+uT*.01).g+.12); fo+=smoothstep(.55,.0,abs(vW.z-edge-4.6))*smoothstep(.5,.66,texture2D(uN,vW.xz*.11-uT*.012).g)*.7; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.9),clamp(fo,0.,.9));');
    };
    this.seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(1400, 700).rotateX(-PI / 2), mat); this.seaMesh.position.set(0, -0.75, 390); this.seaMesh.receiveShadow = true; this.scene.add(this.seaMesh);
    // A sailing boat.
    const b = new Kit(); const rows = []; for (let i = 0; i <= 20; i++) { const z = -2.6 + i * 0.26; const f = Math.max(0, (z + 0.4) / 3); const w = 0.85 * Math.sqrt(Math.max(0.0004, 1 - f * f)) * (z < -2 ? 0.9 : 1); const l = f * f * 0.28; rows.push([[w, 0.62 + l, z], [w * 0.96, 0.35 + l, z], [w * 0.7, 0.0 + l * 1.4, z], [0, -0.2 + l * 2, z], [-w * 0.7, 0.0 + l * 1.4, z], [-w * 0.96, 0.35 + l, z], [-w, 0.62 + l, z]].reverse()); }
    b.add(loft(rows), '#e9e6dc', { g: 'shell', shade: false }); b.box(1.3, 0.05, 3.6, '#a7794c', 0, 0.5, -0.6); b.box(0.9, 0.36, 1.2, '#e9e6dc', 0, 0.55, 0.1, { round: 0.08 }); b.cyl(0.035, 0.045, 6.2, '#c9ccd1', 0, 0.5, 0.5, { g: 'metal' }); b.cyl(0.025, 0.025, 2.7, '#c9ccd1', 0, 0.0, -0.85, { r: [PI / 2, 0, 0], g: 'metal' });
    const sail = (pts) => { const g = new THREE.BufferGeometry(); const n = 10; const pos = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = (u, v) => { const a = pts[0].map((p, c) => p + (pts[1][c] - p) * u); const m = a.map((p, c) => p + (pts[2][c] - p) * v); m[0] += Math.sin(u * PI) * Math.sin((1 - v) * PI * 0.8) * 0.42 * (1 - v); return m; }; const [u, v, U, W] = [i / n, j / n, (i + 1) / n, (j + 1) / n]; pos.push(...q(u, v), ...q(U, v), ...q(U, W), ...q(u, v), ...q(U, W), ...q(u, W)); } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
    b.add(sail([[0, 1.45, 0.42], [0, 1.45, -2.1], [0, 6.5, 0.44]]), '#efece2', { g: 'shell', shade: false }); b.add(sail([[0, 1.1, 2.4], [0, 1.3, 0.62], [0, 5.9, 0.56]]), '#efece2', { g: 'shell', shade: false }); this.boat = b.build({ shadow: false }); this.boat.scale.setScalar(1.3); this.boat.position.set(-60, -0.7, 74); this.boat.rotation.y = PI / 2; this.scene.add(this.boat);
  }

  effects() {
    const N = 420;
    this.fx = { n: N, i: 0, p: [], mesh: new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshBasicMaterial(), N) };
    this.fx.mesh.frustumCulled = false;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < N; i++) { this.fx.p.push({ life: 0 }); this.fx.mesh.setMatrixAt(i, zero); this.fx.mesh.setColorAt(i, new THREE.Color('#fff')); }
    this.scene.add(this.fx.mesh);
    const drops = 700; const pos = new Float32Array(drops * 6);
    this.rainSeeds = Array.from({ length: drops }, () => [Math.random() * 50 - 25, Math.random() * 24, Math.random() * 46 - 28]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#d4e8ff', transparent: true, opacity: 0.5 }));
    this.rain.frustumCulled = false; this.rain.visible = false;
    this.scene.add(this.rain);
  }
  burst(pos, colors, n = 16, { speed = 5, size = 0.16, life = 1, up = 5, gravity = 13, to = null } = {}) {
    const f = this.fx;
    for (let j = 0; j < n; j++) {
      const i = f.i = (f.i + 1) % f.n; const a = Math.random() * PI * 2; const r = Math.random() * speed;
      f.p[i] = { x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * r, vy: up * (0.5 + Math.random() * 0.7), vz: Math.sin(a) * r, life: life * (0.7 + Math.random() * 0.5), max: life, size: size * (0.7 + Math.random() * 0.7), g: gravity, to, rx: Math.random() * 6, d: j * 0.02 };
      f.mesh.setColorAt(i, new THREE.Color(colors[j % colors.length]));
    }
    f.mesh.instanceColor.needsUpdate = true;
  }
  confetti(pos) { this.burst(pos, ['#ff5d47', '#ffc83d', '#22c58b', '#2e9bff', '#ff7eb6', '#ffffff'], 90, { speed: 8, up: 12, life: 2.2, gravity: 9, size: 0.24 }); }

  traffic() {
    this.cars = [];
    [['#d09a2c', 1, true], ['#34506a', -1], ['#d8d6d0', 1], ['#7a2a24', -1], ['#3a4149', 1], ['#9aa0a4', -1], ['#4a5c4a', 1], ['#e4e1d8', -1], ['#22262b', 1]].forEach(([c, dir, taxi], i) => {
      const k = new Kit(); car(k, c, false, { taxi }); const m = lean(k.build()); m.position.set(-150 + ((i * 97) % 300), 0, dir * 2.5); m.rotation.y = dir * (PI / 2); this.scene.add(m); this.cars.push({ m, dir, v: 8 + (i % 5) * 0.7, s: 0 });
    });
  }

  crowd(n) {
    this.people = [];
    for (let i = 0; i < n; i++) {
      const look = i < 8 ? LOOKS[i] : { ...LOOKS[(i * 3) % 8], shirt: SHIRTS[i % 6], skin: (i * 2) % 5, long: i % 3 === 0 };
      const m = makePerson({ ...look, lod: 'lo' }); near(m, false); m.scale.setScalar(0.94 + (i % 4) * 0.05);
      const p = { m, path: [], wait: Math.random() * 3, t: Math.random() * 9, v: 2 + Math.random() * 0.8, shop: null };
      m.position.set(-50 + Math.random() * 110, 0.14, Math.random() < 0.5 ? -8 : 7);
      this.scene.add(m); this.people.push(p);
    }
  }
  sendPerson(p) {
    const open = BIZ_ORDER.filter((id) => this.g.s.biz[id]?.open);
    const wet = this.g.s.weather === 'rain';
    let to;
    p.shop = null;
    if (open.length && Math.random() < 0.62) { p.shop = open[Math.floor(Math.random() * open.length)]; const [x, z] = STAND[p.shop]; to = [x + (Math.random() - 0.5) * 5, z - 0.8]; if (z < 0) to[1] = -9; } else {
      const r = Math.random(); const done = this.g.s.projects; if (done.length && r < 0.3 && !wet) { const [x, z] = STAND[done[Math.floor(Math.random() * done.length)]]; const g = GAPS.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)); const px = p.m.position; if (px.z > 10) { p.wait = 0.5; const back = GAPS.reduce((a, b) => (Math.abs(b - px.x) < Math.abs(a - px.x) ? b : a)); p.path = [[back, Math.max(19.6, px.z)], [back, 7]]; return; } p.path = [[px.x, px.z < 0 ? -6.8 : 7], [g, px.z < 0 ? -6.8 : 7], [g, 19.6], [x + (Math.random() - 0.5) * 4, z]]; return; } to = r < 0.3 && !wet ? [(Math.random() < 0.5 ? -1 : 1) * (5.2 + Math.random() * 3), 20 + Math.random() * 3] : r < 0.65 ? [-52 + Math.random() * 118, -8.6 + Math.random() * 2] : [-52 + Math.random() * 118, 6.4 + Math.random()];
    }
    const { x, z } = p.m.position; const side = (v) => (v < 0 ? -1 : 1); p.path = [];
    const lane = (s) => (s < 0 ? -6.8 : 7);
    if (side(z) !== side(to[1])) { const cx = Math.abs(x + 8.4) < Math.abs(x - 8.4) ? -8.4 : 8.4; p.path.push([x, lane(z)], [cx, lane(z)], [cx, lane(to[1])]); } else if (Math.abs(z - lane(z)) > 1.5 || Math.abs(to[0] - x) > 8) p.path.push([x, lane(z)]);
    p.path.push([to[0], lane(to[1])], to);
  }

  markers() {
    const k = new Kit();
    for (const s of [-1, 1]) k.box(0.95, 0.34, 0.34, '#ffc83d', s * 0.36, 0, 0, { r: [0, 0, s * 0.72], round: 0.08 });
    this.beacon = k.build({ shadow: false }); this.beacon.scale.setScalar(1.35); this.scene.add(this.beacon);
    this.beacon.children[0].material = new THREE.MeshBasicMaterial({ vertexColors: true });
    const a = new Kit(); for (const s of [-1, 1]) a.box(0.17, 0.05, 0.62, '#ffc83d', s * 0.19, 0, 0, { r: [0, s * -0.72, 0] });
    this.arrow = a.build({ shadow: false }); this.arrow.children[0].material = this.beacon.children[0].material; this.scene.add(this.arrow);
    this.ringMat = new THREE.MeshBasicMaterial({ color: '#ffc83d', transparent: true, opacity: 0.9, depthWrite: false });
    this.rings = Array.from({ length: 10 }, () => {
      const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 28).rotateX(-PI / 2), this.ringMat); r.position.y = 0.2;
      const w = new Kit(); w.box(0.16, 0.8, 0.12, '#ffffff', 0, 0, 0, { round: 0.04 }); w.torus(0.2, 0.08, '#ffffff', 0, 0.95, 0, { arc: PI * 1.5, r: [0, 0, -PI * 0.25], seg: 14 });
      const tool = w.build({ shadow: false }); tool.position.y = 1.1; tool.rotation.z = 0.5; tool.children[0].material = this.beacon.children[0].material;
      g.add(r, tool); g.userData.tool = tool; g.visible = false; this.scene.add(g); return g;
    });
    this.dest = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); this.dest.position.y = 0.2; this.dest.visible = false; this.scene.add(this.dest);
  }

  setPlayer(look, keep = false) {
    const at = keep && this.player ? this.player.root.position.clone() : null;
    if (this.player) { this.pet = this.pet || null; free(this.player.person); this.scene.remove(this.player.root); }
    const root = new THREE.Group(); const person = makePerson({ ...look, lod: this.quality === 'high' ? 'hi' : 'lo', shoes: this.g.s.gold ? '#d9a93a' : undefined, extras: Object.values(this.g.s.wear) });
    root.add(person); this.scene.add(root);
    root.position.set(-42, 0.14, -5.6);
    if (at) root.position.copy(at);
    this.player = { root, person, v: V3(0, 0, 0), face: 0, target: null, path: [], work: 0, ride: null, rideId: null };
    this.setRide();
    this.setPet();
  }
  setPet() {
    const id = this.g.s.pet;
    if (this.pet?.id === id) return;
    if (this.pet) free(this.pet.m);
    this.pet = null;
    if (!id || !this.player) return;
    const m = makePet(id); const p = this.player.root.position; m.position.set(p.x - 1.2, 0.14, p.z + 0.8); this.scene.add(m); this.pet = { id, m, v: 0 };
  }
  updatePet(dt) {
    const q = this.pet; if (!q || !this.player) return; const p = this.player.root.position; const m = q.m.position; const f = this.player.face;
    const gx = p.x - Math.sin(f) * 1.5 + Math.cos(f) * 0.7; const gz = p.z - Math.cos(f) * 1.5 - Math.sin(f) * 0.7; const dx = gx - m.x; const dz = gz - m.z; const d = Math.hypot(dx, dz); if (d > 26) { m.set(gx, p.y, gz); return; }
    const go = d > (q.v > 0.5 ? 0.25 : 1.1) ? Math.min(20, d * 4.2) : 0; q.v += (go - q.v) * Math.min(1, dt * 9); if (d > 0.05) { m.x += (dx / d) * Math.min(d, q.v * dt); m.z += (dz / d) * Math.min(d, q.v * dt); }
    m.y += (p.y - m.y) * Math.min(1, dt * 12); const want = q.v > 0.5 ? Math.atan2(dx, dz) : Math.atan2(p.x - m.x, p.z - m.z); let a = want - q.m.rotation.y; while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; q.m.rotation.y += a * Math.min(1, dt * 8); posePet(q.m, this.t, q.v);
  }
  // Corner points for walking somewhere without bumping into the shops.
  route(x, z, from = this.player.root.position) {
    const out = []; const go = (a, b) => out.push(V3(a, 0, b)); const lane = (s) => (s < 0 ? -6.8 : 7.2); const deep = (zz) => zz > 11; const up = (zz) => zz < -10; const gap = (to) => GAPS.reduce((a, g) => (Math.abs(g - to) < Math.abs(a - to) ? g : a)); let { x: cx, z: cz } = from;
    if (cz > 33 || z > 33) { if (cz > 33 && z > 33) { go(x, z); return out; } if (cz > 33) { go(0, 31); cx = 0; cz = 31; } }
    const same = deep(cz) && deep(z) && Math.abs(cx - x) < 34;
    if (same) { if (Math.abs(cx - x) > 3) { const y = Math.max(cz, z, 19.4); const dodge = cx * x < 0 || Math.abs(cx) < 5 || Math.abs(x) < 5; const lineZ = dodge && z < 30 ? 23.4 : Math.min(y, 23); go(cx, lineZ); go(x, lineZ); } if (z > 33) go(0, 32); go(x, z); return out; }
    if (deep(cz)) { const g = gap(cx); go(cx, Math.max(cz, 19.4)); go(g, 19.4); go(g, 7.2); cx = g; cz = 7.2; }
    if (up(cz)) { go(Math.sign(cx || 1) * 6, cz); go(Math.sign(cx || 1) * 6, -7.4); cx = Math.sign(cx || 1) * 6; cz = -7.4; }
    if (deep(z)) { const g = gap(x); go(cx, lane(cz)); go(g, lane(cz)); go(g, 19.4); go(z > 33 ? 0 : x, z > 33 ? 24 : 19.4); if (z > 33) go(0, 32); } else if (up(z)) { const s = Math.abs(x) > 3 ? Math.sign(x) : 1; go(cx, lane(cz)); go(s * 6, lane(cz)); go(s * 6, -7.4); if (Math.abs(x) > 3) go(s * 6, z); else go(0, -12); } else { go(cx, lane(cz)); go(x, lane(cz)); }
    go(x, z); return out.filter((p, i) => i === out.length - 1 || Math.hypot(p.x - (i ? out[i - 1].x : from.x), p.z - (i ? out[i - 1].z : from.z)) > 0.6);
  }
  walkTo(x, z) { const p = this.player; p.path = this.route(x, z); p.target = p.path.shift() || null; }
  pace() { const s = this.g.s; const own = s.ride ? RIDES[s.ride].speed : 1; return (this.loan ? Math.max(RIDES.board.speed, own) : own) * (this.g.has('legs') ? 1.15 : 1) * (this.boostT > 0 ? 1.55 : 1); }
  setRide() {
    const p = this.player; const id = this.g.s.ride || (this.loan ? 'board' : null);
    if (!p || p.rideId === id) return;
    if (p.ride) free(p.ride);
    p.rideId = id; p.ride = id ? makeRide(id) : null; p.person.position.set(0, 0, 0);
    if (p.ride) { p.root.add(p.ride); if (id === 'board') p.person.position.y = 0.132; if (id === 'scooter') p.person.position.set(0, 0.166, -0.06); if (id === 'car') p.person.position.set(-0.36, 0.0, -0.45); }
  }

  // Rebuilds only the places whose look has changed.
  refresh(first) {
    const s = this.g.s;
    const want = { garage: '1', scrap: '1', bank: '1', tower: `${s.floors}` };
    for (const id of PLACES_2) want[id] = '1';
    for (const id of PLOTS) want[id] = s.projects.includes(id) ? 'built' : this.g.projectsOpen() ? 'plot' : 'none';
    for (const id of BIZ_ORDER) { const b = s.biz[id]; want[id] = b ? `${b.level}/${b.open ? 4 : b.fixed}` : 'x'; }
    for (const id in want) {
      const old = this.lots[id];
      if (old?.sig === want[id]) continue;
      if (old) { free(old.obj); delete this.lots[id]; }
      const b = s.biz[id];
      const grime = BIZ_ORDER.includes(id) ? (b ? (b.open ? 0 : 1 - b.fixed * 0.2) : 1) : 0;
      if (want[id] === 'none') continue;
      const obj = id === 'tower' ? makeTower(s.floors) : PLOTS.includes(id) ? (want[id] === 'built' ? makeProject(id) : makePlot(PROJECTS[id].name)) : PLACES_2.includes(id) ? makePlace2(id) : makePlace(id, { level: b?.level || 1, grime });
      obj.position.set(LOTS[id].x, 0.14, LOTS[id].z);
      this.scene.add(lean(obj));
      this.lots[id] = { sig: want[id], obj, pop: first ? 0 : 1 };
    }
    this.blocks = this.blocks.filter((b) => !b.plot); for (const id of s.projects) { const l = LOTS[id]; this.blocks.push(Object.assign([l.x - l.w / 2, l.z + l.d / 2, l.x + l.w / 2, l.z - l.d / 2], { plot: true })); }
    this.walls = [...this.towers]; const H = { garage: 5, scrap: 2.4, bank: 8, lemon: 1.6, coffee: 3.4, bikes: 6, arcade: 7.6, flats: 17, studio: 16, tower: 1 + s.floors * 2.7, depot: 3.2, wash: 3.3, auction: 3.3, site: 2.2, style: 3.3 };
    for (const id in H) { const l = LOTS[id]; this.walls.push([l.x - l.w / 2, H[id], l.z - l.d / 2, l.x + l.w / 2, l.z + l.d / 2]); }
  }

  fixSpots() {
    const out = [];
    for (const id of BIZ_ORDER) {
      const b = this.g.s.biz[id]; if (!b) continue; const l = LOTS[id]; const z = l.z + l.d / 2 + (l.w > 9 ? 2.2 : 1.5);
      if (!b.open) for (let i = b.fixed; i < 4; i++) out.push({ id, x: l.x + (i - 1.5) * Math.max(1.9, l.w * 0.22), z, kind: 'build' });
      else if (b.broken) out.push({ id, x: l.x + l.w * 0.28, z, kind: 'broken' });
    }
    return out;
  }

  collide(p, r = 0.45) {
    for (const [x0, z0, x1, z1] of this.blocks) {
      if (p.x > x0 - r && p.x < x1 + r && p.z < z0 + r && p.z > z1 - r) {
        const d = [p.x - (x0 - r), x1 + r - p.x, z0 + r - p.z, p.z - (z1 - r)]; const m = Math.min(...d);
        if (m === d[0]) p.x = x0 - r; else if (m === d[1]) p.x = x1 + r; else if (m === d[2]) p.z = z0 + r; else p.z = z1 - r;
      }
    }
    for (const [x, z, rr] of this.rounds) { const dx = p.x - x; const dz = p.z - z; const d = Math.hypot(dx, dz); if (d < rr + r && d > 0.001) { p.x = x + (dx / d) * (rr + r); p.z = z + (dz / d) * (rr + r); } }
    p.x = Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, p.x)); p.z = Math.max(BOUNDS.z0, p.z);
    // The pier is the only way past the beach.
    if (p.z > BOUNDS.z1) { if (p.z > 33.6 || Math.abs(p.x) < 1.6) { p.x = Math.max(-1.6, Math.min(1.6, p.x)); p.z = Math.min(48.8, p.z); } else p.z = BOUNDS.z1; }
  }

  light(hour, dt) {
    let i = 0; while (i < KEYS.length - 2 && hour > KEYS[i + 1].h) i++;
    const a = KEYS[i]; const b = KEYS[i + 1]; const u = Math.min(1, Math.max(0, (hour - a.h) / (b.h - a.h)));
    const w = this.g.s.weather; const goal = w === 'rain' ? 1 : w === 'cloudy' ? 0.5 : 0;
    this.grey = this.grey === undefined ? goal : this.grey + (goal - this.grey) * Math.min(1, dt); const U = this.skyU; const g = this.grey;
    const night = smooth(18.3, 20.2, hour); this.night = night; const dim = 1 - night * 0.9;
    const grey = new THREE.Color('#8d98a5').multiplyScalar(dim); const mix = (n) => a[n].clone().lerp(b[n], u);
    U.top.value.copy(mix('a')).lerp(grey, g * 0.75); U.low.value.copy(mix('b')).lerp(grey, g * 0.6); U.cloud.value.copy(mix('d')).lerp(grey, g * 0.55); U.shade.value.copy(mix('e')).lerp(new THREE.Color('#5d6672').multiplyScalar(dim), g * 0.7); U.night.value = night * (1 - g); U.cover.value = 0.44 + g * 0.42; U.time.value = this.t;
    this.scene.fog.color.copy(U.low.value).lerp(U.top.value, 0.18); this.scene.fog.near = 80 - g * 45; this.scene.fog.far = 340 - g * 90;
    this.sun.color.copy(a.c).lerp(b.c, u); this.sun.intensity = (a.i + (b.i - a.i) * u) * (1 - g * 0.72); U.glow.value.copy(this.sun.color).multiplyScalar((1 - g * 0.9) * (1 - night * 0.85));
    this.hemi.intensity = 0.32 + night * 0.6; this.hemi.color.copy(U.low.value).lerp(new THREE.Color('#ffffff'), 0.35);
    // The sun swings from east to west and stays in front of the shops, so they are always lit.
    const ang = ((hour - 6) / 14) * PI; const dir = V3(Math.cos(ang) * 0.95, 0.42 + Math.sin(ang) * 0.55, 0.62).normalize(); const step = ((this.span || 34) * 2) / this.sun.shadow.mapSize.x; const f = this.focus; const snap = (v) => Math.round(v / (step * 8)) * step * 8;
    this.grass.userData.U.uFocus.value.set(f.x, f.z);
    this.sun.target.position.set(snap(f.x), 0, snap(f.z)); this.sun.position.copy(this.sun.target.position).addScaledVector(dir, 90); U.sun.value.copy(dir);
    mats.winA.emissiveIntensity = night * 1.25; mats.winB.emissiveIntensity = night * 0.05; mats.fac.emissiveIntensity = night * 0.9; mats.curtain.emissiveIntensity = night * 0.8; this.glowMat.opacity = night * 0.42; this.haloMat.opacity = night * 0.7; this.seaU.t.value = this.t;
    // Refresh the reflections once the light has really changed.
    if (this.air) { const now = [hour, g]; const every = this.quality === 'low' ? 1.2 : 0.4; if (!this.airAt || Math.abs(now[0] - this.airAt[0]) > every || Math.abs(now[1] - this.airAt[1]) > 0.12) { this.airAt = now; this.scene.environment = this.air.bake(U); } this.scene.environmentIntensity = 0.92 + night * 0.5; }
  }

  update(dt, move, frozen, target) {
    this.t += dt;
    const t = this.t; const s = this.g.s;
    this.light(s.minute / 60, dt);
    this.movePlayer(dt, move, frozen);
    this.boat.position.x += dt * 1.6; if (this.boat.position.x > 150) this.boat.position.x = -150; this.boat.position.y = -0.7 + Math.sin(t * 1.4) * 0.15; this.boat.rotation.z = Math.sin(t * 1.1) * 0.06;
    if (Math.random() < dt * 60) this.burst(V3(0, 3.3, 18), ['#cfe0e4', '#e9f0f0'], 1, { speed: 1.5, up: 2.8, size: 0.045, life: 0.9, gravity: 9 });
    this.updateCars(dt); this.updatePeople(dt); this.updatePet(dt); this.updateFx(dt);
    for (const id in this.lots) { const l = this.lots[id]; if (l.pop > 0) { l.pop = Math.max(0, l.pop - dt * 2); const e = l.pop; const q = Math.sin(e * PI * 3) * e * 0.09; l.obj.scale.set(1 - q, 1 + q * 1.4, 1 - q); } }

    const spots = this.fixSpots();
    this.rings.forEach((r, i) => { const f = spots[i]; r.visible = !!f; if (f) { r.position.set(f.x, 0, f.z); r.scale.setScalar(1 + Math.sin(t * 4 + i) * 0.06); r.userData.tool.rotation.y = t * 2; } });
    this.ringMat.color.set(spots.some((f) => f.kind === 'broken') && Math.sin(t * 6) > 0 ? '#ff5d47' : '#ffc83d');
    const pp = this.player?.root.position;
    this.beacon.visible = !!target; this.arrow.visible = false;
    if (target && pp) {
      this.beacon.position.set(target.x, (target.h || 3.4) + Math.sin(t * 3) * 0.25, target.z); this.beacon.rotation.set(PI, t * 1.6, 0);
      const d = Math.hypot(target.x - pp.x, target.z - pp.z);
      if (d > 6) { const a = Math.atan2(target.x - pp.x, target.z - pp.z); this.arrow.visible = true; this.arrow.position.set(pp.x + Math.sin(a) * 1.35, 0.24, pp.z + Math.cos(a) * 1.35); this.arrow.rotation.y = a; this.arrow.scale.setScalar(1 + Math.sin(t * 5) * 0.08); }
    }
    this.updateCamera(dt);
  }

  movePlayer(dt, move, frozen) {
    const p = this.player; if (!p) return;
    const pos = p.root.position; const max = 6.6 * this.pace(); this.boostT = Math.max(0, (this.boostT || 0) - dt);
    let dx = 0; let dz = 0;
    if (!frozen && (move.x || move.y)) {
      const c = Math.cos(this.yaw); const s = Math.sin(this.yaw);
      // yaw 0 looks north (-z): pushing up (y = 1) walks away from the camera
      dx = move.x * c - move.y * s; dz = -move.x * s - move.y * c; p.target = null; p.path = [];
    } else if (!frozen && p.target) {
      dx = p.target.x - pos.x; dz = p.target.z - pos.z; const d = Math.hypot(dx, dz);
      if (d < (p.path.length ? 1 : 0.35)) { p.target = p.path.shift() || null; if (!p.target) dx = dz = 0; } else { const q = p.path.length ? 1 : Math.min(1, d / 1.2); dx = (dx / d) * q; dz = (dz / d) * q; }
    }
    const len = Math.hypot(dx, dz); if (len > 1) { dx /= len; dz /= len; }
    const acc = Math.min(1, dt * (this.g.s.ride === 'car' && !p.target ? 4 : 11));
    p.v.x += (dx * max - p.v.x) * acc; p.v.z += (dz * max - p.v.z) * acc;
    const bx = pos.x; const bz = pos.z;
    pos.x += p.v.x * dt; pos.z += p.v.z * dt; this.collide(pos, this.g.s.ride === 'car' ? 1.1 : 0.45);
    const moved = Math.hypot(pos.x - bx, pos.z - bz) / Math.max(dt, 0.001);
    if (p.target && !frozen && moved < 0.4) { p.stuck = (p.stuck || 0) + dt; if (p.stuck > 0.35) { p.target = p.path.shift() || null; p.stuck = 0; } } else p.stuck = 0;
    const speed = Math.hypot(p.v.x, p.v.z);
    if (speed > 0.4) { const want = Math.atan2(p.v.x, p.v.z); let d = want - p.face; while (d > PI) d -= PI * 2; while (d < -PI) d += PI * 2; p.face += d * Math.min(1, dt * 12); }
    p.root.rotation.y = p.face; p.speed = speed;
    const road = Math.abs(pos.z) < 5 || (Math.abs(pos.x) < 4 && pos.z < -5); pos.y += ((road ? 0.0 : 0.14) - pos.y) * Math.min(1, dt * 14);
    posePerson(p.person, this.t, speed, p.work > 0 ? 'work' : p.rideId === 'car' ? 'sit' : p.rideId || 'walk');
    p.work = Math.max(0, p.work - dt);
    this.dest.visible = !!p.target; if (p.target) this.dest.position.set(p.target.x, 0.2, p.target.z);
  }

  updateCamera(dt) {
    const p = this.player; const c = this.camera;
    if (this.cine) { this.cine(dt); return; }
    if (p) { const g = V3(p.root.position.x + p.v.x * 0.16, 1.45, p.root.position.z + p.v.z * 0.12); this.focus.lerp(g, Math.min(1, dt * 6)); }
    // You can look all the way round. When a building is in the way the camera moves closer, and climbs to see over it when that would be too close.
    const spot = (pitch) => { const r = Math.cos(pitch) * this.dist; return V3(this.focus.x + Math.sin(this.yaw) * r, this.focus.y + Math.sin(pitch) * this.dist, this.focus.z + Math.cos(this.yaw) * r); };
    let want = this.pitch; let open = this.clearView(spot(want)); while (open < 0.42 && want < 1.2) { want = Math.min(1.2, want + 0.08); open = this.clearView(spot(want)); }
    const ease = (from, to, k) => (from === undefined || this.snap ? to : from + (to - from) * Math.min(1, dt * k)); this.tilt = ease(this.tilt, want, 7); this.near = ease(this.near, open, 5);
    const goal = spot(this.tilt); const reach = Math.min(this.near, this.tilt > want - 0.04 ? this.clearView(goal) : 1); goal.sub(this.focus).multiplyScalar(reach).add(this.focus);
    c.position.lerp(goal, this.snap ? 1 : Math.min(1, dt * 9)); this.snap = false; const lift = 0.5 * reach * Math.max(0.2, Math.min(1, 1.6 - this.tilt)); c.lookAt(this.focus.x, this.focus.y + lift, this.focus.z);
  }

  // How far towards `goal` the view stays open, from 0.16 to 1.
  clearView(goal) {
    const f = this.focus; const d = goal.clone().sub(f); let best = 1; const pad = 0.5;
    for (const [x0, y1, z0, x1, z1] of this.walls) {
      if (f.x > x0 - pad && f.x < x1 + pad && f.z > z0 - pad && f.z < z1 + pad) continue;
      let a = 0; let b = 1; const cut = (o, v, lo, hi) => { if (Math.abs(v) < 1e-6) { if (o < lo || o > hi) b = -1; return; } let p = (lo - o) / v; let q = (hi - o) / v; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); };
      cut(f.x, d.x, x0 - pad, x1 + pad); cut(f.y, d.y, -1, y1 + pad); cut(f.z, d.z, z0 - pad, z1 + pad); if (a <= b && a < best) best = a;
    }
    return Math.max(0.2, best);
  }

  updateCars(dt) {
    const pp = this.player?.root.position;
    for (const c of this.cars) {
      const m = c.m.position; let go = c.v;
      const block = (x, z, r = 1.9) => Math.abs(z - m.z) < r && (x - m.x) * c.dir > 0 && (x - m.x) * c.dir < 7;
      if (pp && block(pp.x, pp.z)) go = 0;
      for (const o of this.cars) if (o !== c && block(o.m.position.x, o.m.position.z)) go = (o.m.position.x - m.x) * c.dir < 5.6 ? 0 : Math.min(go, o.s);
      for (const q of this.people) if (block(q.m.position.x, q.m.position.z, 1.7)) go = 0;
      c.s += (go - c.s) * Math.min(1, dt * 4); m.x += c.s * c.dir * dt;
      if (m.x * c.dir > 165 && !this.cars.some((o) => o !== c && o.dir === c.dir && o.m.position.x * c.dir < -148)) m.x = -160 * c.dir;
    }
  }

  updatePeople(dt) {
    for (const p of this.people) { near(p.m, this.camera.position.distanceTo(p.m.position) < this.reach + (p.m.userData.close ? 2 : 0));
      p.t += dt; let v = 0; const m = p.m.position;
      if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) this.sendPerson(p); } else if (p.path.length) {
        const [x, z] = p.path[0]; const dx = x - m.x; const dz = z - m.z; const d = Math.hypot(dx, dz);
        if (d < 0.25) { p.path.shift(); if (!p.path.length) { p.wait = 1.6 + Math.random() * 3; if (p.shop) { p.m.rotation.y = PI; this.onVisit?.(p.shop, m); } } } else {
          v = p.v; m.x += (dx / d) * v * dt; m.z += (dz / d) * v * dt;
          const a = Math.atan2(dx, dz); let q = a - p.m.rotation.y; while (q > PI) q -= PI * 2; while (q < -PI) q += PI * 2; p.m.rotation.y += q * Math.min(1, dt * 8);
        }
      } else p.wait = 0.1;
      const road = Math.abs(m.z) < 5; m.y += ((road ? 0 : 0.14) - m.y) * Math.min(1, dt * 12);
      posePerson(p.m, p.t, v);
    }
  }

  updateFx(dt) {
    const f = this.fx; const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const s = V3(1, 1, 1); const pos = V3(0, 0, 0); let any = false;
    for (let i = 0; i < f.n; i++) {
      const p = f.p[i]; if (p.life <= 0) { if (!p.dead) { f.mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); p.dead = any = true; } continue; }
      any = true; p.life -= dt; p.vy -= p.g * dt;
      if (p.to && p.life < p.max * 0.75) { const t = p.to(); const k = Math.min(1, dt * 9); p.x += (t.x - p.x) * k; p.y += (t.y + 1 - p.y) * k; p.z += (t.z - p.z) * k; } else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.2) { p.y = 0.2; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; } }
      p.rx += dt * 7; const c = this.camera.position; const z = Math.max(0, p.size * Math.min(1, p.life * 3) * Math.min(1, Math.max(0, Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) - 2) / 8)); f.mesh.setMatrixAt(i, m.compose(pos.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.rx, p.rx * 0.7, 0)), s.set(z, z, z * 0.4)));
    }
    if (any) f.mesh.instanceMatrix.needsUpdate = true;
    const wet = this.g.s.weather === 'rain'; this.rain.visible = wet;
    if (wet) { const a = this.rain.geometry.attributes.position; const c = this.focus; this.rainSeeds.forEach((r, i) => { r[1] -= dt * 26; if (r[1] < 0) r[1] += 24; const x = c.x + r[0]; const z = c.z + r[2] + 6; a.setXYZ(i * 2, x, r[1], z); a.setXYZ(i * 2 + 1, x + 0.05, r[1] + 0.7, z); }); a.needsUpdate = true; }
  }
}
