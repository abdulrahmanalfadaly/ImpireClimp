// Smooth shapes for the detailed models: a stack of rounded outlines joined into one skin, like clothes on a body.
import * as THREE from 'three';
import { Kit, free, mats, skins, skinDark } from './kit.js';
import { mergeGeometries, mergeVertices } from './../vendor/BufferGeometryUtils.js';

const PI = Math.PI;
// How finely everything is made. Weak computers get fewer, larger pieces.
let fine = 1; export const setDetail = (k) => { fine = k; };
// Draws something with less detail, for things that stand around in the city in large numbers.
export const rough = (draw) => { const old = fine; fine = Math.min(old, 0.6); try { return draw(); } finally { fine = old; } };
// Draws the version for far away and for shadows: few and large pieces, and nothing smaller than `size` unless it says `keep`.
let tiny = 0; export const coarse = (size, draw) => { const old = [fine, tiny]; fine = 0.3; tiny = size; try { return draw(); } finally { [fine, tiny] = old; } };
export const isCoarse = () => tiny > 0;
const less = (n, min) => { if (tiny) min = Math.max(3, Math.round(min * 0.6)); return n > min ? Math.max(min, Math.round(n * fine)) : n; };
const pow = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
// Points between the outlines, so a few outlines already give a smooth shape.
const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

// An outline is [height, half width, half depth, x, z]. `n` is how square it is: 2 is an oval, 4 almost a box.
// `from` and `to` cut out a part of the way around, as angles from the front, so a pocket or a stripe can lie on the same skin.
// They can also be functions of how far up you are (0 to 1). `out` lifts the skin off the shape below it, `lift` moves points up
// by their angle, `foot: false` leaves the first end open and `flip` turns the skin inside out.
export function loft(rings, { n = 2, seg = 18, steps = 2, from = 0, to = PI * 2, out = 0, low = 0, high = 1, caps = true, foot = caps, lift = null, flip = false } = {}) {
  seg = less(seg, 8); steps = less(steps, 1);
  const at = (i) => rings[Math.max(0, Math.min(rings.length - 1, i))];
  const rows = Math.max(1, Math.round((rings.length - 1) * steps * (high - low)));
  const full = typeof from === 'number' && typeof to === 'number' && Math.abs(to - from - PI * 2) < 1e-6;
  const cols = full ? seg : seg + 1;
  const pos = []; const index = [];
  for (let r = 0; r <= rows; r++) {
    const v = r / rows; const u = (low + (high - low) * v) * (rings.length - 1); const i = Math.min(rings.length - 2, Math.floor(u)); const t = u - i;
    const [y, w, d, x = 0, z = 0] = [0, 1, 2, 3, 4].map((k) => spline(...[-1, 0, 1, 2].map((q) => at(i + q)[k] || 0), t));
    const a0 = typeof from === 'function' ? from(v) : from; const a1 = typeof to === 'function' ? to(v) : to;
    for (let c = 0; c < cols; c++) { const a = a0 + ((a1 - a0) * c) / seg; pos.push(x + pow(Math.sin(a), n) * (Math.max(0, w) + out), y + (lift ? lift(a, v) : 0), z + pow(Math.cos(a), n) * (Math.max(0, d) + out)); }
  }
  const turned = typeof from === 'function' ? from(1) + from(0) > to(1) + to(0) : from > to;
  const up = (rings[rings.length - 1][0] > rings[0][0]) !== turned !== flip;
  const tri = (a, b, c) => (up ? index.push(a, b, c) : index.push(a, c, b));
  for (let r = 0; r < rows; r++) for (let c = 0; c < seg; c++) {
    const a = r * cols + c; const b = r * cols + ((c + 1) % cols); const e = a + cols; const f = b + cols;
    tri(a, b, e); tri(b, f, e);
  }
  if (full) for (const r of [0, rows]) {
    if (!(r ? caps : foot)) continue;
    const m = pos.length / 3; let x = 0; let z = 0; for (let c = 0; c < cols; c++) { x += pos[(r * cols + c) * 3]; z += pos[(r * cols + c) * 3 + 2]; }
    pos.push(x / cols, pos[r * cols * 3 + 1], z / cols);
    for (let c = 0; c < cols; c++) { const a = r * cols + c; const b = r * cols + ((c + 1) % cols); if (r) tri(a, b, m); else tri(b, a, m); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  return g;
}
// Any sheet: f says where the point is that lies u along and v up (both 0 to 1). `both` draws the back as well.
export function sheet(f, nu, nv, { flip = false, both = false } = {}) {
  const a = less(nu, 6); const b = less(nv, 4); const pos = []; const index = []; for (const back of both ? [false, true] : [false]) { const at = pos.length / 3; for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) pos.push(...f(i / a, j / b)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const p = at + i * (b + 1) + j; const q = p + b + 1; if (flip !== back) index.push(p, p + 1, q, q, p + 1, q + 1); else index.push(p, q, p + 1, q, q + 1, p + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
// A round tube that follows points.
export const tube = (pts, r, { seg = 12, sides = 7, closed = false } = {}) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), less(seg, Math.min(seg, 6)), r, less(sides, 5), closed);
// A lock of hair: a tube that is thick in the middle and ends in a point.
export function lock(pts, r, { seg = 10, sides = 6, flat = 1, start = 0.55 } = {}) {
  seg = less(seg, 6); sides = less(sides, 5); const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const g = new THREE.TubeGeometry(curve, seg, r, sides); const p = g.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const u = i / seg; const c = curve.getPointAt(u); const k = Math.max(0.02, u < 0.4 ? start + (1 - start) * Math.sin((u / 0.4) * PI * 0.5) : Math.cos(((u - 0.4) / 0.6) * PI * 0.5) ** 0.7); for (let j = 0; j <= sides; j++) { const q = i * (sides + 1) + j; v.fromBufferAttribute(p, q).sub(c).multiplyScalar(k); v.y *= flat; v.add(c); p.setXYZ(q, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
// The same colour, a little lighter or darker.
export const shade = (color, by) => { const c = new THREE.Color(color); return `#${(by < 0 ? c.multiplyScalar(1 + by) : c.multiplyScalar(1 + by * 3).lerp(new THREE.Color('#ffffff'), by * 0.12)).getHexString()}`; };

const stones = []; const stone = (n) => (stones[n] ||= mergeVertices(new THREE.IcosahedronGeometry(1, n).deleteAttribute('uv')));
const M = new THREE.Matrix4();
// A builder for detailed models. Round shapes follow the graphics setting, and small boxes get simple corners.
export class Fine extends Kit {
  add(geo, color, o = {}) {
    if (!tiny) return super.add(geo, color, o);
    geo.computeBoundingSphere(); const size = geo.boundingSphere.radius * Math.max(...(o.s || [1]).map(Math.abs)) * (this.base ? M.copy(this.base).getMaxScaleOnAxis() : 1); if (size < tiny && !o.keep) return this;
    const g = o.g === 'shiny' ? 'solid' : o.g || 'solid'; super.add(geo, color, { ...o, g }); this.parts[g].at(-1).userData.big = size > tiny * 2.5; return this;
  }
  rock(r, color, x = 0, y = 0, z = 0, o = {}) { const { detail = 0, s = [1, 1, 1] } = o; return this.add(tiny ? stone(0) : stone(detail), color, { ...o, p: [x, y, z], s: s.map((q) => q * r) }); }
  box(w, h, d, color, x, y, z, o = {}) { const seg = o.seg || (Math.max(w, h, d) < 0.4 || Math.min(w, h, d) < 0.1 ? 1 : 2); const round = tiny || (o.round <= 0.02 && fine <= 0.6) ? 0 : o.round; return super.box(w, h, d, color, x, y, z, { ...o, round, seg: Math.max(1, Math.round(seg * fine)) }); }
  cyl(rt, rb, h, color, x, y, z, o = {}) { return super.cyl(rt, rb, h, color, x, y, z, { ...o, seg: less(o.seg || 16, 8) }); }
  ball(r, color, x, y, z, o = {}) { return super.ball(r, color, x, y, z, { ...o, seg: less(o.seg || 14, 7), rows: less(o.rows || 10, 5) }); }
  torus(r, t, color, x, y, z, o = {}) { return super.torus(r, t, color, x, y, z, { ...o, seg: less(o.seg || 24, 10), rows: less(o.rows || 7, 4) }); }
  // Draws something in a place of its own: moved, turned and sized as one.
  put([x, y, z], draw, { r = [0, 0, 0], s = 1 } = {}) { const old = this.base; this.base = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(s, s, s)); if (old) this.base.premultiply(old); draw(this); this.base = old; return this; }
  recolor(color) { const c = new THREE.Color(color); for (const l of Object.values(this.parts)) for (const g of l) { const a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); } return this; }
  // Moves everything into another builder, so that both become one model.
  into(kit) { for (const g in this.parts) (kit.parts[g] ||= []).push(...this.parts[g]); this.parts = {}; }
}
// Two versions of one model in the same meshes: `near` as it is, and `far` with few triangles and without gloss. Shadows are always drawn from
// the big pieces of the simple one, because nobody can see the difference there, and `simple` switches what the camera sees.
function layer(g, a, b, make) {
  b.sort((p, q) => q.userData.big - p.userData.big); const count = (l) => l.reduce((n, o) => n + o.index.count, 0); const all = count(a); const few = count(b); const dark = count(b.filter((o) => o.userData.big)); const geo = mergeGeometries([...a, ...b]); [...a, ...b].forEach((o) => o.dispose()); const mesh = make(geo);
  const show = (far) => (far ? geo.setDrawRange(all, few) : geo.setDrawRange(0, all)); mesh.userData.show = (far) => { mesh.userData.far = far; show(far); }; mesh.userData.show(false); mesh.userData.cut = [all, dark];
  mesh.receiveShadow = g !== 'neon'; mesh.castShadow = mesh.receiveShadow && dark > 0; mesh.userData.dark = mesh.castShadow; mesh.onBeforeShadow = () => geo.setDrawRange(all, dark); mesh.onAfterShadow = () => show(mesh.userData.far); return mesh;
}
const kinds = (kits) => new Set(kits.flatMap((k) => Object.keys(k.parts)));
export function twoWay(near, far) { const group = new THREE.Group(); for (const g of kinds([near, far])) group.add(layer(g, near.parts[g] || [], [...(far.parts[g] || [])], (geo) => new THREE.Mesh(geo, mats[g]))); return group; }
// The same for a model whose parts move, like a player: `bones` are the empty groups that turn, and `near` and `far` hold a builder for each of them
// by the same name. All of it becomes one mesh for each material, so the graphics card draws somebody in one or two goes instead of twelve.
// `size` is [how high its middle is, how far it can reach from there], to know when it is out of the picture.
export function boned(root, bones, near, far, [mid, reach]) {
  const names = Object.keys(bones); const skin = skinner(Object.values(bones), new THREE.Sphere(new THREE.Vector3(0, mid, 0), reach)); const all = (kits, g) => names.flatMap((q, n) => (kits[q].parts[g] || []).map((o) => hang(o, n)));
  for (const g of kinds([...Object.values(near), ...Object.values(far)])) root.add(layer(g, all(near, g), all(far, g), (geo) => skin(geo, g)));
}
// Ties a shape to bone number n, and makes meshes that follow the bones.
const hang = (o, n) => { const c = o.attributes.position.count; const at = new Uint8Array(c * 4); const w = new Uint8Array(c * 4); for (let v = 0; v < c; v++) { at[v * 4] = n; w[v * 4] = 255; } o.setAttribute('skinIndex', new THREE.BufferAttribute(at, 4)); o.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4, true)); return o; };
const skinner = (bones, ball) => { const skeleton = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); return (geo, g) => { const m = new THREE.SkinnedMesh(geo, skins[g]); m.boundingSphere = ball; m.customDepthMaterial = skinDark; m.bind(skeleton, new THREE.Matrix4()); return m; }; };
// One mesh for each material as well, but for things that look the same from everywhere: `list` holds pairs of a group that moves and its builder.
// To hide one of them, give its group the size 0.
export function jointed(root, list, ball) {
  const skin = skinner(list.map(([o]) => o), ball); for (const g of kinds(list.map(([, k]) => k))) { const all = list.flatMap(([, k], n) => (k.parts[g] || []).map((o) => hang(o, n))); const m = skin(mergeGeometries(all), g); all.forEach((o) => o.dispose()); m.castShadow = m.receiveShadow = g !== 'neon'; root.add(m); }
}
// The part of a shape that `n` corners of its list draw, from number `from` on.
const part = (g, from, n) => {
  const place = new Map(); const index = []; for (let i = from; i < from + n; i++) { const v = g.index.array[i]; if (!place.has(v)) place.set(v, place.size); index.push(place.get(v)); }
  const q = new THREE.BufferGeometry(); q.setIndex(index); for (const k in g.attributes) { const { array: a, itemSize: z, normalized } = g.attributes[k]; const b = new a.constructor(place.size * z); for (const [v, w] of place) for (let i = 0; i < z; i++) b[w * z + i] = a[v * z + i]; q.setAttribute(k, new THREE.BufferAttribute(b, z, normalized)); } return q;
};
// Puts the pictures of many signs onto one big picture, so they are drawn in one go. Each keeps a border of its own colours, which stops them from mixing far away.
function oneBoard(back, list) {
  const pad = 8; const wide = 2048; let x = 0; let y = 0; let row = 0; const spots = [...list].sort((a, b) => b.material.map.image.height - a.material.map.image.height).map((o) => { const { width: w, height: h } = o.material.map.image; if (x && x + w + pad * 2 > wide) { x = 0; y += row; row = 0; } const s = { o, w, h, x: x + pad, y: y + pad }; x += w + pad * 2; row = Math.max(row, h + pad * 2); return s; });
  const c = document.createElement('canvas'); c.width = Math.max(...spots.map((s) => s.x + s.w)) + pad; c.height = y + row; const q = c.getContext('2d'); const parts = []; const { material } = list[0];
  for (const { o, w, h, x: a, y: b } of spots) {
    const { image } = o.material.map; q.drawImage(image, a - pad, b - pad, w + pad * 2, h + pad * 2); q.drawImage(image, a, b); const g = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld)); const { uv } = g.attributes; for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + uv.getX(i) * w) / c.width, 1 - (b + (1 - uv.getY(i)) * h) / c.height); parts.push(g);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const mesh = new THREE.Mesh(mergeGeometries(parts), new material.constructor({ map })); parts.forEach((g) => g.dispose()); mesh.userData.ownMaterial = true; for (const o of list) free(o); return mesh;
}
// Joins everything in a group that never moves into one mesh for each material, and its signs into one more.
// Shadows are drawn from the simple version where there is one, as in twoWay. What is in `keep` stays there unseen, to find out what somebody taps on.
export function fuse(root, keep = []) {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(); const by = new Map(); root.traverse((o) => { if (!o.isMesh || o.userData.ownMaterial) return; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); });
  const signs = {}; root.traverse((o) => { if (o.userData.ownMaterial && o.material.map?.image && !o.material.transparent && !o.children.length) (signs[o.material.type] ||= []).push(o); }); const boards = Object.values(signs).filter((l) => l.length > 1).map((l) => oneBoard(back, l)); const kept = new Set(); for (const k of keep) k.traverse((o) => kept.add(o));
  for (const [material, list] of by) {
    const near = []; const dark = []; for (const o of list) { const { geometry: g } = o; const m = new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld); const cut = o.userData.cut || [g.index.count, g.index.count]; const pick = (from, n) => (n ? part(g, from, n).applyMatrix4(m) : null); near.push(pick(0, cut[0])); if (o.castShadow) dark.push(o.userData.cut ? pick(cut[0], cut[1]) : pick(0, cut[1])); }
    const a = near.filter(Boolean); const b = dark.filter(Boolean); const count = (l) => l.reduce((n, q) => n + q.index.count, 0); const all = count(a); const few = count(b); const geo = mergeGeometries([...a, ...b]); [...a, ...b].forEach((q) => q.dispose()); const mesh = new THREE.Mesh(geo, material); geo.setDrawRange(0, all); mesh.castShadow = few > 0; mesh.receiveShadow = list.some((o) => o.receiveShadow); mesh.onBeforeShadow = () => geo.setDrawRange(all, few); mesh.onAfterShadow = () => geo.setDrawRange(0, all);
    for (const o of list) if (kept.has(o)) o.visible = false; else { o.geometry.dispose(); o.removeFromParent(); } root.add(mesh);
  }
  if (boards.length) root.add(...boards);
}
// Building something big takes longer than one picture may take. These are written as steps, so the city can do a few at a time. `whole` does all of them at once.
export const whole = (steps) => { let r = steps.next(); while (!r.done) r = steps.next(); return r.value; };
export const simple = (root, far) => { if (root.userData.simple === far) return; root.userData.simple = far; root.traverse((o) => o.userData.show?.(far)); };
// Draws something twice, once for close up and once for far away.
export function* drawTwiceSteps(size, draw) { const near = new Fine(); const far = new Fine(); draw(near); yield; coarse(size, () => draw(far)); yield; return twoWay(near, far); }
export const drawTwice = (size, draw) => whole(drawTwiceSteps(size, draw));
// Calls f with the angle and number of each of n things around a circle.
export const ring = (n, f) => { for (let i = 0; i < n; i++) f((i / n) * PI * 2, i); };
export const S = { g: 'shiny' }; export const N = { g: 'neon' };
