// A tiny model builder. Everything in the city is made of simple shapes merged into one mesh per object,
// which keeps the art style consistent and the number of draw calls low enough for phones.
import * as THREE from 'three';
import { mergeGeometries } from './../vendor/BufferGeometryUtils.js';

const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const V = (a) => new THREE.Vector3(...a);
const GRIME = new THREE.Color('#8b8478');

export const mats = {
  solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 }),
  shiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35 }),
  winA: new THREE.MeshStandardMaterial({ color: '#7fb4d6', roughness: 0.18, metalness: 0.3, emissive: '#ffb84d', emissiveIntensity: 0 }),
  winB: new THREE.MeshStandardMaterial({ color: '#6b9cc0', roughness: 0.18, metalness: 0.3, emissive: '#ffd9a0', emissiveIntensity: 0 }),
  neon: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
// The same for things with bones. They need their own, because a material that changes between the two has to be looked up again each time.
export const skins = { solid: mats.solid.clone(), shiny: mats.shiny.clone(), neon: mats.neon.clone() }; export const skinDark = new THREE.MeshDepthMaterial();
// Every corner here follows a single bone, so the graphics card needs to look up only one instead of four.
Object.assign(THREE.ShaderChunk, {
  skinbase_vertex: '#ifdef USE_SKINNING\nmat4 boneMatX = getBoneMatrix( skinIndex.x );\n#endif',
  skinning_vertex: '#ifdef USE_SKINNING\ntransformed = ( bindMatrixInverse * ( boneMatX * ( bindMatrix * vec4( transformed, 1.0 ) ) ) ).xyz;\n#endif',
  skinnormal_vertex: '#ifdef USE_SKINNING\nobjectNormal = ( bindMatrixInverse * ( boneMatX * ( bindMatrix * vec4( objectNormal, 0.0 ) ) ) ).xyz;\n#endif',
});

// A box with round edges, whose triangles share their corners.
function roundBox(w, h, d, seg, r) {
  const n = seg * 2 + 1; const g = new THREE.BoxGeometry(1, 1, 1, n, n, n); const p = g.attributes.position; const v = new THREE.Vector3(); const e = 0.5 / n;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [Math.sign(p.getX(i)), Math.sign(p.getY(i)), Math.sign(p.getZ(i))];
    v.fromBufferAttribute(p, i); v.set(v.x - x * e, v.y - y * e, v.z - z * e).normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, x * (w / 2 - r) + v.x * r, y * (h / 2 - r) + v.y * r, z * (d / 2 - r) + v.z * r);
  }
  return g;
}

export class Kit {
  constructor(grime = 0) {
    this.parts = {};
    this.grime = grime;
  }
  add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], g = 'solid', clean = false } = {}) {
    // Triangles keep sharing their corners, which saves the graphics card most of its work.
    const geom = geo.clone();
    if (!geom.index) geom.setIndex([...Array(geom.attributes.position.count).keys()]);
    geom.deleteAttribute('uv');
    geom.applyMatrix4(M.compose(V(p), Q.setFromEuler(E.set(...r)), V(s)));
    if (this.base) geom.applyMatrix4(this.base);
    const c = new THREE.Color(color);
    if (this.grime && !clean) {
      const l = c.getHSL({}).l;
      c.lerp(GRIME.clone().multiplyScalar(0.45 + l * 0.8), this.grime * 0.72);
    }
    const n = geom.attributes.position.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
    (this.parts[g] ||= []).push(geom);
    return this;
  }
  // Everything added after this is moved and turned together. Call it with nothing to stop.
  at(x, y = 0, z = 0, turn = 0) { this.base = x === undefined ? null : new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z); return this; }
  // Boxes are placed by the centre of their base, which makes stacking things easy.
  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
    const geo = o.round ? roundBox(w, h, d, o.seg || 2, Math.min(o.round, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
    return this.add(geo, color, { ...o, p: [x, y + h / 2, z] });
  }
  cyl(rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16), color, { ...o, p: [x, y + h / 2, z] });
  }
  ball(r, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.SphereGeometry(r, o.seg || 16, o.rows || 12), color, { ...o, p: [x, y, z] });
  }
  rock(r, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.IcosahedronGeometry(r, o.detail || 0), color, { ...o, p: [x, y, z] });
  }
  torus(r, t, color, x = 0, y = 0, z = 0, o = {}) {
    return this.add(new THREE.TorusGeometry(r, t, o.rows || 8, o.seg || 24, o.arc || Math.PI * 2), color, { ...o, p: [x, y, z] });
  }
  window(w, h, x, y, z, o = {}) {
    if (o.frame !== false) this.box(w + 0.24, h + 0.24, 0.14, o.frame || '#ffffff', x, y - 0.12, z);
    return this.add(new THREE.BoxGeometry(w, h, 0.1), '#ffffff', { p: [x, y + h / 2, z + 0.06], g: o.g || (Math.random() < 0.65 ? 'winA' : 'winB') });
  }
  build({ shadow = true, materials = {} } = {}) {
    const group = new THREE.Group();
    for (const g in this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(this.parts[g]), materials[g] || mats[g]);
      this.parts[g].forEach((x) => x.dispose());
      mesh.castShadow = shadow && g !== 'neon';
      mesh.receiveShadow = shadow && g !== 'neon';
      group.add(mesh);
    }
    return group;
  }
}

export function free(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose(); o.skeleton?.dispose();
    if (o.userData.ownMaterial) { o.material.map?.dispose(); o.material.dispose(); }
  });
  obj.removeFromParent();
}

// Painted lettering on a flat board.
export function sign(text, { w = 6, h = 1.4, bg = null, fg = '#ffffff', font = 'Lilita One', glow = false } = {}) {
  const c = document.createElement('canvas');
  const px = 96;
  c.width = Math.round(w * px); c.height = Math.round(h * px);
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  let size = c.height * 0.72;
  x.font = `${size}px "${font}"`;
  const tw = x.measureText(text).width;
  if (tw > c.width * 0.9) { size *= (c.width * 0.9) / tw; x.font = `${size}px "${font}"`; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg;
  x.fillText(text, c.width / 2, c.height / 2 + size * 0.04);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const Mat = glow ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new Mat({ map, transparent: !bg }));
  mesh.userData.ownMaterial = true;
  return mesh;
}
// The same sign on the back as well, turned around the middle of whatever it hangs on. Both are drawn in one go.
export function bothSides(s) { const { geometry: g } = s; s.geometry = mergeGeometries([g, g.clone().rotateY(Math.PI)]); g.dispose(); return s; }
