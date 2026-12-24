// The people of the city. Their bodies were sculpted from smooth shapes and saved in tex/people.bin, with bones, so knees and elbows bend.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

const PI = Math.PI; const { sin, cos, max, min, abs } = Math;
let bank = null; let bin = null;
export async function loadPeople(url = 'tex/people.bin') {
  const res = await fetch(url); if (!res.ok) throw new Error('people');
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true); bank = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); bin = { buf, at: 4 + n };
}
const cache = {};
function part(name) {
  if (cache[name]) return cache[name]; const f = bank.files[name]; const v = (T, [o, l]) => new T(bin.buf, bin.at + o, l);
  return (cache[name] = { n: f.n, pos: v(Int16Array, f.p), nor: v(Int8Array, f.q), skin: v(Uint8Array, f.s), reg: v(Uint8Array, f.r), idx: v(Uint16Array, f.i) });
}

const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
mat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float rough; varying float vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = rough;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vR;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vR;')
    // Light passes a little way into skin, so its shadow edges are warm and soft.
    .replace('#include <opaque_fragment>', 'if (vR > .48 && vR < .52) outgoingLight += diffuseColor.rgb * vec3(.10,.035,.02) * (1. - abs(dot(normalize(vViewPosition), normal)));\n#include <opaque_fragment>');
};

const C = (c) => new THREE.Color(c);
const lerp = (a, b, t) => a + (b - a) * t; const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Eyes and lids are plain spheres, because they need crisp edges.
function eyes(kind, skin, iris, far) {
  const out = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Vector3(s * 0.0305, 1.6475, 0.0765); const ball = new THREE.SphereGeometry(0.0128, far ? 10 : 20, far ? 8 : 16).rotateX(PI / 2); const p = ball.attributes.position; const col = []; const rg = [];
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / 0.0128; const a = Math.acos(min(1, z)); const k = a < 0.21 ? C('#0b0a0c') : a < 0.52 ? iris : C('#e9e4de').multiplyScalar(0.92 - 0.35 * ss(0.5, 1.2, a)); col.push(k.r, k.g, k.b); rg.push(0.12); }
    ball.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); ball.setAttribute('rough', new THREE.Float32BufferAttribute(rg, 1)); ball.rotateY(s * 0.05); ball.translate(c.x, c.y, c.z); out.push(ball);
    for (const [top, open, dark] of [[true, 0.42, 0.88], [false, 0.47, 0.95]]) {
      const lid = new THREE.SphereGeometry(0.0141, far ? 8 : 20, far ? 3 : 8, 0, PI * 2, 0, PI / 2 - open + 0.02); if (!top) lid.rotateX(PI); lid.rotateX(top ? 0.10 : -0.10); lid.rotateZ(top ? -s * 0.10 : 0); const q = lid.attributes.position; const lc = []; const lr = [];
      for (let i = 0; i < q.count; i++) { const edge = Math.floor(i / (far ? 9 : 21)) >= (far ? 3 : 8); const k = edge && top ? skin.clone().multiplyScalar(0.16) : skin.clone().multiplyScalar(dark); lc.push(k.r, k.g, k.b); lr.push(0.5); }
      lid.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); lid.setAttribute('rough', new THREE.Float32BufferAttribute(lr, 1)); lid.translate(c.x, c.y, c.z); out.push(lid);
    }
  }
  return out.map((g) => { const n = g.attributes.position.count; g.deleteAttribute('uv'); const si = new Uint8Array(n * 4); const sw = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = 3; sw[i * 4] = 255; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); return g; });
}

// A lighter copy for people further away: points that sit close together become one.
function thin(g) {
  const p = g.attributes.position; const map = new Map(); const to = new Uint32Array(p.count); const sum = [];
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); const c = y > 1.48 ? 0.018 : y < 0.12 ? 0.026 : 0.034; const key = `${c}|${Math.round(p.getX(i) / c)}|${Math.round(y / c)}|${Math.round(p.getZ(i) / c)}|${g.attributes.normal.getZ(i) > 0 ? 1 : 0}`; let k = map.get(key); if (k === undefined) { k = sum.length; map.set(key, k); sum.push({ i, n: 0, v: new Float64Array(10), best: -1, at: i }); } to[i] = k; const q = sum[k]; q.n++; const ca = g.attributes.color.array; const lum = ca[i * 3] + ca[i * 3 + 1] + ca[i * 3 + 2]; if (lum > q.best) { q.best = lum; q.at = i; } let a = 0; for (const t of ['position', 'normal', 'color', 'rough']) { const at = g.attributes[t]; for (let j = 0; j < at.itemSize; j++) q.v[a++] += at.array[i * at.itemSize + j]; } }
  const out = new THREE.BufferGeometry(); const n = sum.length; const P = new Float32Array(n * 3); const N = new Float32Array(n * 3); const L = new Float32Array(n * 3); const R = new Float32Array(n); const I = new Uint8Array(n * 4); const W = new Uint8Array(n * 4); const { skinIndex: si, skinWeight: sw } = g.attributes;
  sum.forEach((q, k) => { const l = Math.hypot(q.v[3], q.v[4], q.v[5]) || 1; for (let j = 0; j < 3; j++) { P[k * 3 + j] = q.v[j] / q.n; N[k * 3 + j] = q.v[3 + j] / l; L[k * 3 + j] = g.attributes.color.array[q.at * 3 + j]; } R[k] = q.v[9] / q.n; for (let j = 0; j < 4; j++) { I[k * 4 + j] = si.array[q.i * 4 + j]; W[k * 4 + j] = sw.array[q.i * 4 + j]; } });
  const idx = []; const seen = new Set(); const s = g.index.array; for (let i = 0; i < s.length; i += 3) { const a = to[s[i]]; const b = to[s[i + 1]]; const c = to[s[i + 2]]; if (a === b || b === c || a === c) continue; const m = min(a, b, c); const key = m === a ? `${a},${b},${c}` : m === b ? `${b},${c},${a}` : `${c},${a},${b}`; if (seen.has(key)) continue; seen.add(key); idx.push(a, b, c); }
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(L, 3)); out.setAttribute('rough', new THREE.BufferAttribute(R, 1)); out.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); out.setIndex(idx); return out;
}

const BUILT = new Map();
function shape(o) {
  const key = JSON.stringify(o); const hit = BUILT.get(key); if (hit) { hit.use++; return hit; }
  const who = o.build; const far = o.lod === 'far'; const l = far ? 'lo' : o.lod; const sk = C(o.skin); const hairC = C(o.hairColor); const own = C(o.hair === 'hijab' || o.hair === 'cap' ? o.under : o.hairColor); const lips = sk.clone().multiply(C('#e39a90')).lerp(sk, 0.4); const dark = sk.clone().getHSL({}).l;
  const names = ['head', o.long ? 'hands' : 'fore', o.long ? 'long' : 'tee', 'pants', 'shoe', 'sole', 'brow', ...(o.hair === 'cap' ? ['h_cap', 'h_under'] : o.bare ? [] : [`h_${o.hair}`])];
  const cols = [sk, lips, C(o.shirt), C(o.pants), C(o.shoes), C(o.sole), hairC, own, own.clone().multiplyScalar(0.8)]; const rough = [0.5, 0.42, 0.86, 0.9, 0.62, 0.8, o.hair === 'hijab' || o.hair === 'cap' ? 0.9 : 0.56, 0.6, 0.7];
  const geos = names.map((nm) => {
    const p = part(`${who}.${nm}.${l}`); const g = new THREE.BufferGeometry(); const n = p.n; const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const col = new Float32Array(n * 3); const rg = new Float32Array(n); const si = new Uint8Array(n * 4); const sw = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = pos[i * 3] = p.pos[i * 3] / 16000; const y = pos[i * 3 + 1] = p.pos[i * 3 + 1] / 16000; const z = pos[i * 3 + 2] = p.pos[i * 3 + 2] / 16000; for (let a = 0; a < 3; a++) nor[i * 3 + a] = p.nor[i * 4 + a] / 127; for (let a = 0; a < 4; a++) { si[i * 4 + a] = p.skin[i * 8 + a]; sw[i * 4 + a] = p.skin[i * 8 + 4 + a]; }
      const r = p.reg[i * 2]; const c = cols[r]; const ao = p.reg[i * 2 + 1] / 255; let cr = c.r; let cg = c.g; let cb = c.b; rg[i] = rough[r];
      if (r === 0) { const q = abs(x); const red = 0.5 * Math.exp(-(((q - 0.042) / 0.02) ** 2 + ((y - 1.615) / 0.018) ** 2)) * ss(0.02, 0.06, z) + 0.45 * Math.exp(-((q / 0.012) ** 2 + ((y - 1.615) / 0.012) ** 2)) * ss(0.09, 0.105, z) + 0.4 * ss(0.072, 0.082, q) * ss(1.58, 1.6, y); cg *= 1 - red * 0.26; cb *= 1 - red * 0.28; if (who === 'm' && !o.young && y < 1.605 && y > 1.53 && z > 0.02 && dark > 0.2) { const b = ss(1.605, 1.59, y) * ss(0.02, 0.05, z) * 0.13; cr = lerp(cr, own.r, b); cg = lerp(cg, own.g, b); cb = lerp(cb, own.b, b); } }
      if (r === 3 && o.denim) { const w = ss(0.03, 0.0, abs(abs(x) - 0.1)) * ss(0.01, 0.06, z) * (ss(0.5, 0.62, y) * ss(0.86, 0.75, y) + ss(0.58, 0.52, y) * ss(0.44, 0.5, y)); cr += w * 0.09; cg += w * 0.1; cb += w * 0.11; }
      // Creases keep a little of the surface colour, which looks softer than plain grey.
      const k = 0.25 + 0.75 * ao; const k2 = r < 2 ? lerp(k, 1, 0.22) : k; col[i * 3] = cr * k2; col[i * 3 + 1] = cg * k * (r < 2 ? lerp(ao, 1, 0.75) : 1); col[i * 3 + 2] = cb * k * (r < 2 ? lerp(ao, 1, 0.7) : 1);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('rough', new THREE.BufferAttribute(rg, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(p.idx), 1)); if (far) { const t = thin(g); g.dispose(); return t; } return g;
  });
  const geo = mergeGeometries([...geos, ...eyes(who, sk, C(o.iris), far)]); geos.forEach((g) => g.dispose()); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.25); const e = { geo, key, use: 1 }; BUILT.set(key, e); return e;
}

export const FACE = new THREE.Vector3(0, 1.6, 0.02);
export function buildPerson(o) {
  const e = shape(o); const J = bank.files[`${o.build}.J`]; const b = {}; const bone = (n, x, y, z, up) => { const k = new THREE.Bone(); k.userData.at = [x, y, z]; const q = up ? up.userData.at : [0, 0, 0]; k.position.set(x - q[0], y - q[1], z - q[2]); up?.add(k); b[n] = k; return k; };
  const hips = bone('hips', 0, 0.95, 0); const spine = bone('spine', 0, 1.06, 0, hips); const chest = bone('chest', 0, 1.24, 0, spine); bone('head', 0, 1.50, -0.012, chest);
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) { const u = bone(`ua${k}`, s * J.sh[0], J.sh[1], J.sh[2], chest); const f = bone(`fa${k}`, s * J.el[0], J.el[1], J.el[2], u); bone(`ha${k}`, s * J.wr[0], J.wr[1], J.wr[2], f); }
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) { const u = bone(`th${k}`, s * J.hip[0], J.hip[1], J.hip[2], hips); const f = bone(`sh${k}`, s * J.kn[0], J.kn[1], J.kn[2], u); bone(`ft${k}`, s * J.an[0], J.an[1], J.an[2], f); }
  const m = new THREE.SkinnedMesh(e.geo, mat); m.add(hips); m.bind(new THREE.Skeleton(bank.bones.map((n) => b[n]))); m.castShadow = m.receiveShadow = true; m.userData.shared = true; m.frustumCulled = true;
  const root = new THREE.Group(); root.add(m); const { hip, kn, an } = J; root.userData = { b, mesh: m, made: o, phase: Math.random() * 6, last: null, walk: 0, run: 0, L1: Math.hypot(hip[1] - kn[1], hip[2] - kn[2]), L2: Math.hypot(kn[1] - an[1], kn[2] - an[2]), ankle: an[1], drop: 0.95 - hip[1], seed: Math.random() * 9 };
  return root;
}

// One figure, any mood. Phase moves with the ground covered, so feet do not slide.
export function animate(root, t, speed, mode = 'walk') {
  const u = root.userData; const { b } = u; const dt = u.last === null || t < u.last ? 0 : min(0.1, t - u.last); u.last = t;
  const set = (n, x = 0, y = 0, z = 0) => b[n].rotation.set(x, y, z);
  const breathe = sin(t * 1.7 + u.seed); const sway = sin(t * 0.6 + u.seed);
  for (const n of ['hips', 'spine', 'chest', 'head']) set(n); b.hips.position.set(0, 0.95, 0);
  const arms = (s, x, z, e, y = 0) => { const k = s < 0 ? 'L' : 'R'; set(`ua${k}`, x, y, -s * z); set(`fa${k}`, -e, 0, 0); set(`ha${k}`, 0, 0, 0); };
  const legs = (s, th, kn, ft, z = 0) => { const k = s < 0 ? 'L' : 'R'; set(`th${k}`, -th, 0, s * z); set(`sh${k}`, kn); set(`ft${k}`, ft ?? th - kn); };
  const ground = (a, k) => u.L1 * cos(a) + u.L2 * cos(a - k); const rest = u.L1 + u.L2;
  if (mode === 'sit') { b.hips.position.y = 0.42; for (const s of [-1, 1]) { legs(s, 1.42, 0.95, 0.2, 0.08); arms(s, -0.85, -0.02, 0.75); } set('spine', -0.06); set('head', 0.05, sway * 0.12); return; }
  if (mode === 'board' || mode === 'ride' || mode === 'scooter') {
    const k = mode === 'scooter' ? 0.12 : 0.55; const a = k * 0.55; b.hips.position.y = 0.95 - (rest - ground(a, k)) - 0.004;
    if (mode === 'scooter') { for (const s of [-1, 1]) { legs(s, a + (s < 0 ? 0.16 : -0.1), k); arms(s, -0.95, -0.02, 0.45 + breathe * 0.02); } set('spine', 0.08); set('head', -0.05); } else { b.hips.rotation.y = 1.2; for (const s of [-1, 1]) { legs(s, a, k, undefined, 0.24); arms(s, 0.1 + breathe * 0.05, -0.75 - 0.1 * sway, 0.35); } set('spine', 0.14, -0.35); set('chest', 0.08, -0.3); set('head', -0.1, -0.5); }
    return;
  }
  if (mode === 'work') { const h = sin(t * 13); b.hips.position.y = 0.90; for (const s of [-1, 1]) legs(s, 0.28 + s * 0.14, 0.42 + s * 0.05); set('spine', 0.22, h * 0.03); set('chest', 0.10); set('head', 0.12); arms(-1, -0.62, -0.05, 0.95); arms(1, -1.15 + h * 0.42, -0.05, 1.05 - h * 0.35); b.hips.position.y = 0.95 - (rest - min(ground(0.14, 0.37), ground(0.42, 0.47))); return; }
  const go = min(1, speed / 0.9); const rn = ss(2.6, 5.2, speed); const k = min(1, dt * 9 || 1); u.walk += (go - u.walk) * k; u.run += (rn - u.run) * k; const w = u.walk; const r = u.run;
  const stride = lerp(1.05 + min(speed, 2.6) * 0.27, 2.0 + speed * 0.16, r); u.phase += dt * (speed / stride) * PI * 2; const f = u.phase;
  const A = lerp(0.40, 0.72, r) * w * min(1, 0.55 + speed * 0.3); const K = lerp(0.98, 1.75, r) * w; let low = 0;
  for (const s of [-1, 1]) {
    const q = f + (s > 0 ? PI : 0); const th = A * sin(q) + (0.07 + 0.16 * r) * w; const c = cos(q - 0.25); const kn = 0.05 + K * max(0, c) ** 1.5 + 0.16 * w * max(0, sin(q + 2.1)) + 0.12 * r; const flat = th - kn; const push = max(0, -sin(q + 0.35)) ** 3 * 0.55 * w;
    legs(s, th, kn, flat * (c > 0 ? 0.55 : 1) + push, w < 0.1 ? 0.03 : 0); low = max(low, ground(th, kn) + push * 0.04);
    const sw = -sin(q) * lerp(0.42, 0.85, r) * w; const e = lerp(0.16, lerp(0.34, 1.45, r), w) + max(0, -sw) * 0.35; arms(s, sw + 0.02 + breathe * 0.012, 0.035 - 0.05 * r + (1 - w) * 0.02, e, 0); b[`ha${s < 0 ? 'L' : 'R'}`].rotation.set(-0.1, 0, 0);
  }
  b.hips.position.y = 0.95 - (rest - low) - 0.002 + r * 0.035 * abs(sin(f)); b.hips.position.x = sin(f) * -0.012 * w + sway * 0.006 * (1 - w);
  set('hips', 0, sin(f) * 0.10 * w, sin(f + 1.4) * 0.03 * w); set('spine', 0.02 + r * 0.13 + breathe * 0.004, -sin(f) * 0.10 * w, -sin(f + 1.4) * 0.03 * w); set('chest', r * 0.06 + breathe * 0.01, -sin(f) * 0.13 * w); set('head', -r * 0.14 + 0.01, sin(f) * 0.12 * w + sin(t * 0.43 + u.seed) * 0.28 * (1 - w), 0);
}
// Swaps the body for a lighter one when the person is far away.
export function near(root, close) { const u = root.userData; if (u.close === close) return; u.close = close; detailed(root, close ? 'lo' : 'far'); }
export function detailed(root, lod) { const u = root.userData; u.mesh.geometry = shape({ ...u.made, lod }).geo; }
export function dropPerson(root) { root.userData.mesh?.skeleton.dispose(); }
