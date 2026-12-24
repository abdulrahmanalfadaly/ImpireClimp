// The model builder. Shapes are merged into one mesh per surface, so a whole street costs only a few draw calls.
// Surfaces are real looking pictures (brick, asphalt, wood...) laid over every shape in metres, so a brick is brick sized everywhere.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { noiseMap } from './sky.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler();
const V = (a) => new THREE.Vector3(...a);
const GRIME = new THREE.Color('#8b8478');

// avg: average colour of the picture, m: metres per repeat, r: roughness, k: metalness, n: how strong the bumps are
export const SURF = {
  asphalt: { avg: [0.147, 0.146, 0.148], m: 5, r: 0.93 }, bark: { avg: [0.294, 0.237, 0.188], m: 1.3, r: 0.95 }, brick: { avg: [0.560, 0.318, 0.244], m: 2.1, r: 0.9 },
  brickw: { avg: [0.715, 0.706, 0.701], m: 2.1, r: 0.8 }, cobble: { avg: [0.522, 0.445, 0.377], m: 2.4, r: 0.88 }, concrete: { avg: [0.593, 0.580, 0.563], m: 4, r: 0.9 },
  corr: { avg: [0.588, 0.572, 0.565], m: 2, r: 0.55, k: 0.35 }, dirt: { avg: [0.379, 0.296, 0.211], m: 4, r: 0.97 }, fabric: { avg: [0.773, 0.773, 0.773], m: 0.7, r: 0.95 },
  grass: { avg: [0.141, 0.186, 0.060], m: 4.5, r: 0.95 }, gravel: { avg: [0.391, 0.370, 0.335], m: 1.8, r: 0.95 }, marble: { avg: [0.816, 0.803, 0.791], m: 3, r: 0.32 },
  metal: { avg: [0.772, 0.772, 0.772], m: 1.6, r: 0.4, k: 0.75, n: 0.4 }, panel: { avg: [0.625, 0.612, 0.594], m: 3.2, r: 0.85 }, pave: { avg: [0.539, 0.518, 0.484], m: 2.4, r: 0.88 },
  planks: { avg: [0.419, 0.296, 0.182], m: 1.7, r: 0.75 }, fac: { avg: [0.52, 0.52, 0.52], m: 12.8, r: 0.8, own: 1 }, curtain: { avg: [0.30, 0.36, 0.42], m: 12.8, r: 0.12, k: 0.5, own: 1 }, roof: { avg: [0.274, 0.267, 0.276], m: 2.4, r: 0.92 }, sand: { avg: [0.732, 0.624, 0.453], m: 6, r: 0.97 },
  stone: { avg: [0.676, 0.629, 0.550], m: 2.8, r: 0.85 }, stucco: { avg: [0.818, 0.818, 0.818], m: 4, r: 0.9 }, tile: { avg: [0.807, 0.807, 0.807], m: 1.5, r: 0.25 }, wood: { avg: [0.648, 0.596, 0.547], m: 1.1, r: 0.62 },
};
const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
export const mats = {
  solid: std({ roughness: 0.62, metalness: 0 }), shiny: std({ roughness: 0.2, metalness: 0.3 }), chrome: std({ roughness: 0.12, metalness: 1 }), rubber: std({ roughness: 0.9 }),
  fish: std({ roughness: 0.28, metalness: 0.25, side: THREE.DoubleSide }), shell: std({ roughness: 0.55, side: THREE.DoubleSide }), glass: std({ roughness: 0.04, metalness: 0.55 }), neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
  winA: std({ roughness: 0.07, metalness: 0.38, emissive: '#ffffff', emissiveIntensity: 0 }), winB: std({ roughness: 0.07, metalness: 0.38, emissive: '#ffffff', emissiveIntensity: 0 }),
  leaf: std({ roughness: 0.75, alphaTest: 0.42, side: THREE.DoubleSide }), frond: std({ roughness: 0.6, alphaTest: 0.4, side: THREE.DoubleSide }),
};
const normals = {}; const BROAD = new Set(['grass', 'sand', 'asphalt', 'concrete', 'pave', 'dirt', 'stucco', 'brick', 'brickw', 'cobble', 'panel', 'stone']);
const vary = (s) => { s.uniforms.uNoise = { value: noiseMap() }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= .70 + .60*texture2D(uNoise, vMapUv*.077).r;'); };
for (const n in SURF) { const s = SURF[n]; mats[n] = std({ roughness: s.r, metalness: s.k || 0 }); if (BROAD.has(n)) mats[n].onBeforeCompile = vary; }

const bothSides = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
mats.leaf.onBeforeCompile = mats.frond.onBeforeCompile = bothSides;

export async function loadSurfaces() {
  const L = new THREE.TextureLoader(); const get = async (url, colour) => { const t = await L.loadAsync(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
  await Promise.all(Object.keys(SURF).filter((n) => !SURF[n].own).map(async (n) => { const [a, b] = await Promise.all([get(`tex/${n}.webp`, true), get(`tex/${n}_n.webp`)]); mats[n].map = a; normals[n] = b; mats[n].normalMap = b; mats[n].normalScale.setScalar(SURF[n].n || 1); mats[n].needsUpdate = true; }));
  const [day, night] = rooms(); for (const w of [mats.winA, mats.winB]) { w.map = day; w.emissiveMap = night; w.needsUpdate = true; }
  for (const n of ['fac', 'curtain']) { const [a, b] = facade(n === 'curtain'); mats[n].map = a; mats[n].emissiveMap = b; mats[n].emissive.set('#ffffff'); mats[n].emissiveIntensity = 0; mats[n].needsUpdate = true; }
  mats.leaf.map = leaves(); mats.frond.map = frond(); mats.leaf.needsUpdate = mats.frond.needsUpdate = true;
}
// Low graphics drops the bumps, which is the cheapest thing to lose.
export function detail(level) {
  for (const n in SURF) { const m = mats[n]; const want = level === 'low' ? null : normals[n] || null; if (m.normalMap !== want) { m.normalMap = want; m.needsUpdate = true; } if (m.map) for (const t of [m.map, normals[n]]) if (t) { const a = { low: 2, medium: 4, high: 8 }[level]; if (t.anisotropy !== a) { t.anisotropy = a; t.needsUpdate = true; } } }
  mats.leaf.alphaToCoverage = mats.frond.alphaToCoverage = level === 'high'; mats.leaf.needsUpdate = mats.frond.needsUpdate = true;
}

const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const picture = (c, repeat) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); const pick = (a) => a[Math.floor(rnd() * a.length)];
// Sixteen rooms seen through a window, by day and with the lights on.
function rooms() {
  const S = 256; const [a, x] = canvas(S * 4); const [b, y] = canvas(S * 4);
  for (let i = 0; i < 16; i++) {
    const ox = (i % 4) * S; const oy = Math.floor(i / 4) * S; const wall = pick(['#ffcf8a', '#ffd9a0', '#ffc27a', '#ffe2b8', '#e9d6ff', '#cfe6ff']); const cur = pick(['#c9bfae', '#8f9aa8', '#a98f7a', '#d8d2c6', '#7f8a78']); const kind = i % 4;
    for (const [c, lit] of [[x, false], [y, true]]) {
      c.save(); c.beginPath(); c.rect(ox, oy, S, S); c.clip(); c.translate(ox, oy);
      const g = c.createLinearGradient(0, 0, 0, S); if (lit) { g.addColorStop(0, wall); g.addColorStop(1, '#b9773a'); } else { g.addColorStop(0, '#39434f'); g.addColorStop(0.6, '#20262e'); g.addColorStop(1, '#14181d'); } c.fillStyle = g; c.fillRect(0, 0, S, S);
      c.fillStyle = lit ? 'rgba(90,50,20,.55)' : 'rgba(120,130,140,.16)'; if (kind === 0) { c.fillRect(30, 150, 90, 106); c.fillRect(150, 120, 60, 136); } if (kind === 1) { c.fillRect(20, 170, 210, 30); c.fillRect(60, 60, 80, 60); } if (kind === 2) { for (let r = 0; r < 4; r++) c.fillRect(120, 50 + r * 45, 120, 8); c.fillRect(20, 130, 60, 126); } if (kind === 3) { c.beginPath(); c.arc(70, 190, 46, 0, 7); c.fill(); c.fillRect(64, 200, 12, 60); }
      if (lit) { const l = c.createRadialGradient(150, 60, 4, 150, 60, 120); l.addColorStop(0, 'rgba(255,250,225,1)'); l.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = l; c.fillRect(0, 0, S, S); }
      const drape = (px, w) => { for (let s = 0; s < w; s += 8) { const k = 0.6 + 0.4 * Math.sin(s * 0.55); c.fillStyle = cur; c.globalAlpha = 1; c.fillRect(px + s, 0, 8, S); c.fillStyle = `rgba(${lit ? '70,35,10' : '10,14,20'},${(1 - k) * 0.6 + (lit ? 0.05 : 0.3)})`; c.fillRect(px + s, 0, 8, S); } };
      if (i % 3 === 0) { drape(0, 56); drape(S - 56, 56); } else if (i % 3 === 1) { const h = 60 + (i * 37) % 110; for (let s = 0; s < h; s += 9) { c.fillStyle = lit ? '#f0dcb8' : '#8d9298'; c.fillRect(0, s, S, 6); c.fillStyle = lit ? '#a8834e' : '#454b52'; c.fillRect(0, s + 6, S, 3); } } else if (i % 5 === 2) drape(0, 90);
      c.restore();
    }
  }
  return [picture(a), picture(b)];
}
// Whole walls of windows for the buildings further away. The second picture is what glows at night.
function facade(modern) {
  const N = 8; const S = 128; const [a, x] = canvas(N * S); const [b, y] = canvas(N * S); x.fillStyle = modern ? '#5d6b78' : '#d2d0cb'; x.fillRect(0, 0, N * S, N * S); y.fillStyle = '#000'; y.fillRect(0, 0, N * S, N * S);
  if (!modern) for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${rnd() < 0.5 ? '60,55,50' : '255,255,250'},.035)`; x.fillRect(rnd() * N * S, rnd() * N * S, 20 + rnd() * 60, 60 + rnd() * 240); }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const [ox, oy, w, h] = modern ? [c * S + 4, r * S + 6, S - 8, S - 26] : [c * S + 32, r * S + 26, S - 64, S - 48]; const g = x.createLinearGradient(0, oy, 0, oy + h); const k = 0.75 + rnd() * 0.5; const q = (v) => Math.min(255, Math.round(v * k)); g.addColorStop(0, `rgb(${q(96)},${q(122)},${q(146)})`); g.addColorStop(1, `rgb(${q(40)},${q(52)},${q(64)})`);
    if (!modern) { x.fillStyle = '#9c9890'; x.fillRect(ox - 7, oy - 7, w + 14, h + 14); x.fillStyle = '#efece5'; x.fillRect(ox - 10, oy + h + 5, w + 20, 8); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(ox - 10, oy + h + 13, w + 20, 5); } x.fillStyle = g; x.fillRect(ox, oy, w, h); if (rnd() < 0.4) { x.fillStyle = 'rgba(225,220,205,.55)'; x.fillRect(ox, oy, w, h * (0.2 + rnd() * 0.5)); }
    x.fillStyle = modern ? '#3c4650' : '#e9e6de'; x.fillRect(ox + w / 2 - 2, oy, 4, h); if (!modern) x.fillRect(ox, oy + h * 0.4, w, 4);
    if (rnd() < 0.42) { y.fillStyle = pick(['#ffcf8a', '#ffdca8', '#ffe9c9', '#dfeaff', '#ffc070']); y.globalAlpha = 0.45 + rnd() * 0.55; y.fillRect(ox, oy, w, h); y.globalAlpha = 1; y.fillStyle = '#000'; y.fillRect(ox + w / 2 - 2, oy, 4, h); }
  }
  return [picture(a, true), picture(b, true)];
}
// A spray of leaves on a clear background. Trees are made of many of these.
function leaves() {
  const [c, x] = canvas(512); x.lineCap = 'round';
  for (let i = 0; i < 900; i++) { const a = rnd() * 6.283; const r = Math.sqrt(rnd()) * 215; const px = 256 + Math.cos(a) * r; const py = 256 + Math.sin(a) * r; const l = 11 + rnd() * 10; const k = i / 900; const g = 80 + k * 120 + rnd() * 30; x.save(); x.translate(px, py); x.rotate(rnd() * 6.283); x.fillStyle = `rgb(${g * (0.80 + rnd() * 0.16)},${g},${g * 0.5})`; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(-l * 0.1, -l * 0.62, l, 0); x.quadraticCurveTo(-l * 0.1, l * 0.62, -l, 0); x.fill(); x.strokeStyle = 'rgba(235,245,190,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-l * 0.8, 0); x.lineTo(l * 0.85, 0); x.stroke(); x.restore(); }
  return bleed(c, x, '#6d8a3c');
}
function frond() {
  const [c, x] = canvas(256, 512); x.lineCap = 'round';
  for (let i = 0; i < 46; i++) { const t = i / 46; const y = 500 - t * 480; const l = 118 * Math.sin(Math.min(1, t * 1.6 + 0.25) * 1.57) * (1 - t * t * 0.75); for (const s of [-1, 1]) { const g = 120 + rnd() * 80; x.fillStyle = `rgb(${g * 0.72},${g},${g * 0.42})`; x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 + s * l * 0.5, y - 26, 128 + s * l, y - 34 - rnd() * 14); x.quadraticCurveTo(128 + s * l * 0.45, y - 6, 128, y + 11); x.fill(); } }
  x.strokeStyle = '#a8a860'; x.lineWidth = 6; x.beginPath(); x.moveTo(128, 510); x.lineTo(128, 24); x.stroke(); return bleed(c, x, '#6f8c40');
}
// Leaf colour under the clear parts, so no dark edges show from far away.
function bleed(c, x, colour) { const w = c.width; const h = c.height; const im = x.getImageData(0, 0, w, h); const d = im.data; const k = new THREE.Color(colour); const q = [k.r, k.g, k.b].map((v) => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255)); const data = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const s = (y * w + i) * 4; const o = ((h - 1 - y) * w + i) * 4; const a = d[s + 3] / 255; for (let j = 0; j < 3; j++) data[o + j] = d[s + j] * a + q[j] * (1 - a); data[o + 3] = d[s + 3]; } const t = new THREE.DataTexture(data, w, h); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }

// Paint colours are pulled a little towards what real paint looks like in daylight.
const HSL = {};
export function natural(color) { const c = new THREE.Color(color); c.getHSL(HSL); return c.setHSL(HSL.h, HSL.s * (HSL.l > 0.72 ? 0.62 : 0.74), Math.min(0.9, HSL.l * 0.95)); }
const WOODS = new Set(['#c98a4e', '#b97a45', '#8a5a33', '#a7794c', '#9a6238', '#7a4f2e', '#d99a5e', '#8f6239', '#966a3d', '#a87a4a', '#5b3a29']);
const RUBBER = new Set(['#22242e', '#20222b']);

export class Kit {
  constructor(grime = 0) { this.parts = {}; this.grime = grime; }
  add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], g, clean = false, uv = null, raw = false, shade = true, scale = 1 } = {}) {
    g ||= WOODS.has(color) ? 'wood' : RUBBER.has(color) ? 'rubber' : 'solid';
    const geom = geo.index ? geo.toNonIndexed() : geo.clone(); const pos = geom.attributes.position; const n = pos.count; const nor = geom.attributes.normal;
    const surf = SURF[g]; const win = g === 'winA' || g === 'winB'; const leafy = g === 'leaf' || g === 'frond';
    geom.computeBoundingBox(); const bb = geom.boundingBox; const size = [(bb.max.x - bb.min.x) * s[0], (bb.max.y - bb.min.y) * s[1], (bb.max.z - bb.min.z) * s[2]];
    if ((surf || win) && uv !== 'keep') {
      const out = new Float32Array(n * 2); const m = surf ? surf.m * scale : 1; const cell = Math.floor(rnd() * 16); const grain = g === 'wood' || g === 'planks'; const jig = grain && g === 'wood' ? [rnd(), rnd()] : [0, 0];
      for (let i = 0; i < n; i += 3) {
        const a = [0, 0, 0]; for (let j = 0; j < 3; j++) { a[0] += nor.getX(i + j) / s[0]; a[1] += nor.getY(i + j) / s[1]; a[2] += nor.getZ(i + j) / s[2]; } const b = a.map(Math.abs); const ax = b[1] > b[0] && b[1] > b[2] ? 1 : b[0] > b[2] ? 0 : 2; const [ua, va] = ax === 0 ? [2, 1] : ax === 1 ? [0, 2] : [0, 1]; const swap = grain && (uv === 'swap') !== (size[ua] > size[va]);
        for (let j = i; j < i + 3; j++) {
          const q = [pos.getX(j) * s[0], pos.getY(j) * s[1], pos.getZ(j) * s[2]];
          if (win) { const mn = [bb.min.x * s[0], bb.min.y * s[1], bb.min.z * s[2]]; const u = size[ua] ? (q[ua] - mn[ua]) / size[ua] : 0; const v = size[va] ? (q[va] - mn[va]) / size[va] : 0; out[j * 2] = ((cell % 4) + 0.02 + u * 0.96) / 4; out[j * 2 + 1] = 1 - (Math.floor(cell / 4) + 0.98 - v * 0.96) / 4; } else { const u = (q[ua] + p[ua]) / m + jig[0]; const v = (q[va] + p[va]) / m + jig[1]; out[j * 2] = swap ? v : u; out[j * 2 + 1] = swap ? u : v; }
        }
      }
      geom.setAttribute('uv', new THREE.BufferAttribute(out, 2));
    } else if (!surf && !win && !leafy) geom.deleteAttribute('uv');
    const low = bb.min.y; const tall = bb.max.y - bb.min.y;
    const grad = shade && !win && g !== 'neon' && size[1] > 0.9 && !r[0] && !r[2] ? new Float32Array(n).map((_, i) => 0.8 + 0.2 * Math.min(1, ((pos.getY(i) - low) / tall) * 1.2)) : null;
    geom.applyMatrix4(M.compose(V(p), Q.setFromEuler(E.set(...r)), V(s)));
    const c = color === null ? new THREE.Color(1, 1, 1) : raw || g === 'neon' || win ? new THREE.Color(color) : natural(color);
    if (this.grime && !clean && !leafy) { const l = c.getHSL({}).l; c.lerp(GRIME.clone().multiplyScalar(0.45 + l * 0.8), this.grime * 0.72); }
    if (surf && color !== null) { c.r = Math.min(2.4, c.r / surf.avg[0]); c.g = Math.min(2.4, c.g / surf.avg[1]); c.b = Math.min(2.4, c.b / surf.avg[2]); }
    const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = grad ? grad[i] : 1; col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3)); (this.parts[g] ||= []).push(geom); return this;
  }
  // Boxes are placed by the centre of their base, which makes stacking things easy.
  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
    if (o.g === 'winA' || o.g === 'winB') { const long = Math.max(w, d); if (long > h * 1.7) { const n = Math.round(long / h); for (let i = 0; i < n; i++) { const at = -long / 2 + ((i + 0.5) * long) / n; this.add(new THREE.BoxGeometry(w > d ? w / n - 0.05 : w, h, w > d ? d : d / n - 0.05), color, { ...o, p: [w > d ? x + at : x, y + h / 2, w > d ? z : z + at] }); } return this; } }
    const geo = o.round ? new RoundedBoxGeometry(w, h, d, o.seg || 2, Math.min(o.round, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    return this.add(geo, color, { ...o, p: [x, y + h / 2, z] });
  }
  cyl(rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 20), color, { ...o, p: [x, y + h / 2, z] }); }
  ball(r, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 20, o.rows || 14), color, { ...o, p: [x, y, z] }); }
  rock(r, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.detail || 0), color, { ...o, p: [x, y, z] }); }
  torus(r, t, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.rows || 10, o.seg || 28, o.arc || Math.PI * 2), color, { ...o, p: [x, y, z] }); }
  // A window set into the wall: glass at the back, frame and bars around it, a sill below. `turn` faces it sideways (x), 1 or -1, or 2 for the back.
  window(w, h, x, y, z, o = {}) {
    const g = o.g || (rnd() < 0.62 ? 'winA' : 'winB'); const f = o.frame === false ? '#5d6470' : o.frame || '#f1efe9'; const t = o.turn || 0; const a = t === 2 ? Math.PI : t * (Math.PI / 2);
    const put = (bw, bh, bd, c, u, v, out, q = {}) => { const px = x + Math.cos(a) * u + Math.sin(a) * out; const pz = z - Math.sin(a) * u + Math.cos(a) * out; const side = t === 1 || t === -1; this.box(side ? bd : bw, bh, side ? bw : bd, c, px, y + v, pz, { shade: false, ...q }); };
    put(w, h, 0.04, '#ffffff', 0, 0, 0.01, { g }); const b = o.bar || 0.08; const s = o.fg;
    put(w + b * 2, b, 0.13, f, 0, h, 0.04, { g: s }); for (const u of [-1, 1]) put(b, h, 0.13, f, u * (w / 2 + b / 2), 0, 0.04, { g: s }); put(w + b * 2 + 0.1, b, 0.24, f, 0, -b, 0.08, { g: s });
    const n = o.panes ?? (w > 1.1 ? Math.round(w / 1.15) : 1); for (let i = 1; i < n; i++) put(b * 0.6, h, 0.09, f, -w / 2 + (i * w) / n, 0, 0.03, { g: s }); if (h > 1.7 && o.cross !== false) put(w, b * 0.6, 0.09, f, 0, h * 0.68, 0.03, { g: s }); return this;
  }
  build({ shadow = true, materials = {} } = {}) {
    const group = new THREE.Group();
    for (const g in this.parts) { const mesh = new THREE.Mesh(mergeGeometries(this.parts[g]), materials[g] || mats[g]); this.parts[g].forEach((x) => x.dispose()); mesh.castShadow = shadow && !FLAT.has(g); mesh.receiveShadow = shadow && g !== 'neon'; group.add(mesh); }
    return group;
  }
}

// Ground, panes and lights never cast a shadow anyone would notice.
const FLAT = new Set(['neon', 'glass', 'winA', 'winB', 'grass', 'asphalt', 'pave', 'sand', 'dirt', 'gravel', 'cobble', 'tile']);
// Small metal trim and tyres sit inside the shadow of whatever carries them, so on the street they can be left out.
export function lean(obj) { obj.traverse((o) => { if (o.material === mats.chrome || o.material === mats.rubber) o.castShadow = false; }); return obj; }
export function free(obj) {
  obj.traverse((o) => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.userData.ownMaterial) { o.material.map?.dispose(); o.material.dispose(); } if (o.isSkinnedMesh) o.skeleton.dispose(); });
  obj.removeFromParent();
}

// Painted lettering on a flat board.
export function sign(text, { w = 6, h = 1.4, bg = null, fg = '#ffffff', font = 'Rubik', weight = 800, glow = false } = {}) {
  const px = 128; const [c, x] = canvas(Math.round(w * px), Math.round(h * px));
  if (bg) { x.fillStyle = natural(bg).getStyle(); x.fillRect(0, 0, c.width, c.height); }
  let size = c.height * 0.66; const set = () => { x.font = `${weight} ${size}px "${font}"`; x.letterSpacing = `${size * 0.05}px`; }; set(); const tw = x.measureText(text).width; if (tw > c.width * 0.9) { size *= (c.width * 0.9) / tw; set(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = glow ? fg : natural(fg).getStyle(); x.fillText(text, c.width / 2, c.height / 2 + size * 0.05);
  const map = picture(c); map.anisotropy = 8; const Mat = glow ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new Mat({ map, transparent: !bg, ...(glow ? {} : { roughness: 0.5 }) })); mesh.userData.ownMaterial = true; return mesh;
}

// ---------- plants ----------
// Leaf cards sit all around the crown and are lit as if the crown were one soft shape.
export function tree(k, x, z, { h = 5, r = 1.7, tint = '#6f8f45', y = 0, n = 62, bark = null } = {}) {
  const lean = (rnd() - 0.5) * 0.12; const top = h - r * 0.9; k.cyl(0.10 * (r / 1.7), 0.22 * (r / 1.7), top, bark, x + lean * top * 0.5, y, z, { seg: 9, g: 'bark', r: [0, 0, -lean] });
  const cx = x + lean * top; const cy = y + h - r * 0.75; for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd(); k.cyl(0.03, 0.08, r * 1.1, bark, cx + Math.cos(a) * r * 0.32, cy - r * 0.75, z + Math.sin(a) * r * 0.32, { seg: 6, g: 'bark', r: [Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62] }); }
  cards(k, cx, cy, z, r, n, tint, [1, 0.82, 1]);
}
export function cards(k, x, y, z, r, n, tint, sq = [1, 1, 1], size = 1.0) {
  const base = natural(tint);
  for (let i = 0; i < n; i++) {
    const u = 1 - (2 * (i + 0.5)) / n; const a = i * 2.39996; const q = Math.sqrt(1 - u * u); const deep = 0.55 + 0.45 * Math.cbrt(rnd()); const d = new THREE.Vector3(Math.cos(a) * q, u, Math.sin(a) * q); const lump = 0.84 + 0.2 * Math.sin(d.x * 3.1 + x) * Math.cos(d.z * 2.7 + z) + rnd() * 0.12;
    const s = r * (0.80 + rnd() * 0.4) * size; const g = new THREE.PlaneGeometry(s, s); g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6))); const at = d.clone().multiplyScalar(r * deep * lump); g.translate(x + at.x * sq[0], y + at.y * sq[1], z + at.z * sq[2]);
    const p = g.attributes.position; const nn = g.attributes.normal; const v = new THREE.Vector3(); for (let j = 0; j < 4; j++) { v.set((p.getX(j) - x) / sq[0], (p.getY(j) - y) / sq[1] + r * 0.25, (p.getZ(j) - z) / sq[2]).normalize(); nn.setXYZ(j, v.x, v.y, v.z); }
    const l = (0.55 + 0.75 * (0.5 + 0.5 * d.y) * deep) * (0.9 + rnd() * 0.25); k.add(g, base.clone().multiplyScalar(l * 1.75), { g: 'leaf', uv: 'keep', raw: true, shade: false });
  }
}
export function palm(k, x, z, { h = 6, y = 0 } = {}) {
  const bend = 0.9 + rnd() * 0.5; const a0 = rnd() * 6; const seg = 9; const at = (t) => [x + Math.cos(a0) * bend * t * t, y + h * t, z + Math.sin(a0) * bend * t * t];
  for (let i = 0; i < seg; i++) { const p = at(i / seg); const q = at((i + 1) / seg); const dx = q[0] - p[0]; const dz = q[2] - p[2]; const l = h / seg; k.cyl(0.13 - i * 0.004, 0.17 - i * 0.006, l * 1.04, '#8d7a62', (p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2, { seg: 9, g: 'bark', r: [dz / l, 0, -dx / l] }); }
  const c = at(1); k.ball(0.24, '#6f6a3c', c[0], c[1], c[2], { seg: 8, rows: 6 });
  for (let i = 0; i < 17; i++) {
    const a = i * 2.39996; const up = 0.95 - (i / 17) * 1.25; const len = 2.5 + rnd() * 0.5; const g = new THREE.PlaneGeometry(1.05, len, 2, 6); const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const t = p.getY(j) / len + 0.5; const w = p.getX(j); const out = Math.cos(up) * len * t * (1 - 0.12 * t); const rise = Math.sin(up) * len * t - 1.15 * t * t * len * 0.55; const px = Math.cos(a) * out - Math.sin(a) * w; const pz = Math.sin(a) * out + Math.cos(a) * w; p.setXYZ(j, c[0] + px, c[1] + 0.12 + rise - Math.abs(w) * 0.35, c[2] + pz); }
    g.computeVertexNormals(); const nn = g.attributes.normal; for (let j = 0; j < nn.count; j++) if (nn.getY(j) < 0) nn.setXYZ(j, -nn.getX(j), -nn.getY(j), -nn.getZ(j)); k.add(g, natural('#7d9a4c').multiplyScalar(1.2 + rnd() * 0.4), { g: 'frond', uv: 'keep', raw: true, shade: false });
  }
}
export function hedge(k, w, h, d, x, z, tint = '#5f8040') { k.box(w * 0.92, h * 0.9, d * 0.8, '#35491f', x, 0, z, { round: 0.2, shade: false }); const n = Math.ceil(w * (h + d) * 3.2); const base = natural(tint); for (let i = 0; i < n; i++) { const s = 0.62 + rnd() * 0.35; const u = rnd(); const top = rnd() < d / (d + 2 * h) + 0.12; const f = rnd() < 0.5 ? -1 : 1; const px = x + (rnd() - 0.5) * w; const py = top ? h * 0.94 : h * u * 0.95; const pz = top ? z + (rnd() - 0.5) * d : z + f * d * 0.45; const g = new THREE.PlaneGeometry(s, s); g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(top ? -1.57 + rnd() - 0.5 : rnd() - 0.5, f < 0 ? 3.14 + rnd() - 0.5 : rnd() - 0.5, rnd() * 6))); g.translate(px, py, pz); const nn = g.attributes.normal; const v = new THREE.Vector3((rnd() - 0.5) * 0.5, top ? 1 : 0.45, top ? 0.2 * f : f).normalize(); for (let j = 0; j < 4; j++) nn.setXYZ(j, v.x, v.y, v.z); k.add(g, base.clone().multiplyScalar((0.7 + 0.6 * (py / h)) * (1.1 + rnd() * 0.5)), { g: 'leaf', uv: 'keep', raw: true, shade: false }); } }

// A field of grass around the player. The same few thousand tufts are reused wherever you are; `mask` says where grass grows.
export function meadow(count, mask, area) {
  const [c, x] = canvas(256, 128); for (let i = 0; i < 70; i++) { const px = 14 + rnd() * 228; const h = 46 + rnd() * 74; const b = (rnd() - 0.5) * 60; const g = 84 + rnd() * 70; x.fillStyle = `rgb(${g * 0.80},${g},${g * 0.40})`; x.beginPath(); x.moveTo(px - 3.6, 128); x.quadraticCurveTo(px + b * 0.3 - 2, 128 - h * 0.6, px + b, 128 - h); x.quadraticCurveTo(px + b * 0.3 + 3, 128 - h * 0.55, px + 3.6, 128); x.fill(); }
  const geo = mergeGeometries([0, 1.05, 2.1].map((a) => new THREE.PlaneGeometry(0.44, 0.17).translate(0, 0.08, 0).rotateY(a))); const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  const U = { uFocus: { value: new THREE.Vector2() }, uMask: { value: mask }, uArea: { value: new THREE.Vector4(...area) }, uSpan: { value: 46 } };
  const mat = new THREE.MeshStandardMaterial({ map: bleed(c, x, '#5f7a34'), alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.95 });
  mat.onBeforeCompile = (s) => { bothSides(s); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uFocus; uniform sampler2D uMask; uniform vec4 uArea; uniform float uSpan;').replace('#include <begin_vertex>', `vec3 transformed = position;
    vec2 at = instanceMatrix[3].xz; float wx = uFocus.x + mod(at.x - uFocus.x + uSpan*.5, uSpan) - uSpan*.5; float grow = texture2D(uMask, vec2((wx-uArea.x)/uArea.z, (at.y-uArea.y)/uArea.w)).r; float far = length(vec2(wx, at.y)-uFocus); transformed *= step(.5, grow) * (1. - smoothstep(uSpan*.34, uSpan*.5, far)); vec3 shift = vec3(wx - at.x, 0., 0.);`)
    .replace('#include <project_vertex>', 'vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); mvPosition.xyz += shift; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;')
    .replace('#include <worldpos_vertex>', 'vec4 worldPosition = instanceMatrix * vec4(transformed, 1.); worldPosition.xyz += shift; worldPosition = modelMatrix * worldPosition;'); };
  const m = new THREE.InstancedMesh(geo, mat, count); const M4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const up = new THREE.Vector3(0, 1, 0); const col = new THREE.Color();
  for (let i = 0; i < count; i++) { const h = 0.7 + rnd() * 0.75; m.setMatrixAt(i, M4.compose(new THREE.Vector3(rnd() * 46, 0.125, area[1] + rnd() * area[3]), q.setFromAxisAngle(up, rnd() * 6), new THREE.Vector3(1, h, 1))); const k = 0.8 + rnd() * 0.35; m.setColorAt(i, col.setRGB(k, k * (0.94 + rnd() * 0.12), k)); }
  m.receiveShadow = true; m.frustumCulled = false; m.userData.U = U; return m;
}
