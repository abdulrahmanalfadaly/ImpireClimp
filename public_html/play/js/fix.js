// The workbench: scrub off the grime, tighten the bolts, fit the right part, pick a colour.
import * as THREE from 'three';
import { makeItem, makePart } from './models.js';
import { studio, light } from './sky.js';
import { Kit, free } from './kit.js';
import { ITEMS, PART_NAMES, CONDITIONS, PAINTS } from './data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const STEPS = ['Clean', 'Tighten', 'Fit', 'Paint'];

// Picks well spread points on the visible surface of a model.
// `flat` is how much level surface a point needs around it, so bolts sit properly.
function surfacePoints(root, count, ok, flat = 0) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(); const tris = []; let total = 0;
  const meshes = []; root.traverseVisible((o) => { if (o.isMesh) meshes.push(o); });
  const a = V(); const b = V(); const c = V();
  for (const m of meshes) {
    const pos = m.geometry.attributes.position; const mt = inv.clone().multiply(m.matrixWorld);
    for (let i = 0; i < pos.count; i += 3) { a.fromBufferAttribute(pos, i).applyMatrix4(mt); b.fromBufferAttribute(pos, i + 1).applyMatrix4(mt); c.fromBufferAttribute(pos, i + 2).applyMatrix4(mt); const n = b.clone().sub(a).cross(c.clone().sub(a)); const area = n.length(); if (area < 1e-6) continue; total += area; tris.push({ a: a.clone(), b: b.clone(), c: c.clone(), n: n.normalize(), sum: total }); }
  }
  const ray = new THREE.Raycaster(); const pts = [];
  for (let k = 0; k < 700 && pts.length < 60; k++) {
    const r = Math.random() * total; const t = tris.find((x) => x.sum >= r) || tris[0];
    let u = Math.random(); let v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const p = t.a.clone().addScaledVector(t.b.clone().sub(t.a), u).addScaledVector(t.c.clone().sub(t.a), v);
    if (!ok(t.n, p)) continue;
    const w = p.clone().applyMatrix4(root.matrixWorld); const n = t.n.clone().transformDirection(root.matrixWorld);
    ray.set(w.clone().addScaledVector(n, 5), n.clone().negate()); const hit = ray.intersectObjects(meshes, false)[0];
    if (!hit || Math.abs(hit.distance - 5) > 0.03) continue;
    if (flat) { const s = V(n.y, n.z, n.x).cross(n).normalize(); const u2 = s.clone().cross(n); const level = [s, u2, s.clone().negate(), u2.clone().negate()].every((o) => { ray.set(w.clone().addScaledVector(n, 5).addScaledVector(o, flat), n.clone().negate()); const h = ray.intersectObjects(meshes, false)[0]; return h && Math.abs(h.distance - 5) < 0.06; }); if (!level) continue; }
    pts.push({ p, n: t.n.clone() });
  }
  const out = []; if (pts.length) out.push(pts.pop());
  while (out.length < count && pts.length) {
    let best = 0; let bd = -1;
    for (let k = 0; k < Math.min(14, pts.length); k++) { const i = Math.floor(Math.random() * pts.length); const d = Math.min(...out.map((o) => o.p.distanceTo(pts[i].p))); if (d > bd) { bd = d; best = i; } }
    out.push(pts.splice(best, 1)[0]);
  }
  return out;
}

export class FixGame {
  constructor(sound, el, thumbs) {
    this.snd = sound; this.el = el; this.thumbs = thumbs; this.active = false;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#2a3a6b');
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
    this.scene.background = new THREE.Color('#1f2226'); light(this.scene, 0.45);
    const key = new THREE.DirectionalLight('#fff2dc', 2.8); key.position.set(3, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.02;
    const rim = new THREE.DirectionalLight('#c9dcec', 0.9); rim.position.set(-5, 3, -4); this.scene.add(key, rim);
    const k = new Kit(); const o = { shade: false }; const st = { g: 'metal', shade: false }; const ch = { g: 'chrome', shade: false };
    for (let i = 0; i < 7; i++) k.box(18, 0.4, 0.98, '#a7794c', 0, -2.3, -3.2 + i, { g: 'wood', shade: false }); k.box(22, 10, 0.3, '#a9a294', 0, -2, -4.8, { g: 'stucco', shade: false }); k.box(12.5, 4.2, 0.08, '#8a6a4a', 0, 0.0, -4.6, { g: 'wood', shade: false });
    for (let i = 0; i < 25; i++) for (let j = 0; j < 8; j++) k.cyl(0.03, 0.03, 0.01, '#2a1f16', -6 + i * 0.5, 0.35 + j * 0.5, -4.555, { r: [Math.PI / 2, 0, 0], seg: 8, shade: false });
    const spanner = (x, y, h) => { k.box(0.13, h, 0.05, '#b9bcc2', x, y, -4.48, ch); k.torus(0.15, 0.055, '#b9bcc2', x, y + h + 0.1, -4.48, { arc: 4.7, r: [0, 0, -0.8], ...ch }); k.torus(0.13, 0.05, '#b9bcc2', x, y - 0.1, -4.48, ch); }; for (let i = 0; i < 4; i++) spanner(-5.2 + i * 0.55, 1.5 + i * 0.16, 1.5 - i * 0.22);
    for (let i = 0; i < 4; i++) { const x = 3.1 + i * 0.5; k.cyl(0.09, 0.075, 0.62, ['#8f2f2a', '#2f4a5c', '#b8923e', '#2f4a3c'][i], x, 2.4, -4.45, { seg: 18, ...o }); k.cyl(0.03, 0.03, 0.95 - i * 0.12, '#b9bcc2', x, 1.45 + i * 0.12, -4.45, { seg: 10, ...ch }); }
    k.cyl(0.06, 0.075, 1.7, '#a7794c', 5.4, 0.9, -4.42, { seg: 16, g: 'wood', shade: false }); k.box(0.75, 0.28, 0.24, '#5f6468', 5.4, 2.5, -4.42, { round: 0.05, ...st });
    k.box(1.5, 0.55, 0.8, '#8f2f2a', 4.9, -1.9, -2.9, { g: 'metal', round: 0.04, shade: false }); k.box(0.7, 0.06, 0.06, '#b9bcc2', 4.9, -1.2, -2.9, ch); k.cyl(0.32, 0.32, 0.75, '#5d7488', -5.0, -1.9, -2.7, { seg: 32, ...st }); for (let i = 0; i < 5; i++) k.cyl(0.02, 0.02, 0.9, '#c2902c', -5.0 + Math.cos(i * 1.3) * 0.16, -1.6, -2.7 + Math.sin(i * 1.3) * 0.16, { r: [Math.sin(i * 1.3) * 0.2, 0, -Math.cos(i * 1.3) * 0.2], seg: 8, ...o });
    k.cyl(1.95, 2, 0.12, '#2a2d31', 0, -1.9, 0, { seg: 64, ...st }); k.cyl(1.85, 1.85, 0.05, '#1b1c1f', 0, -1.79, 0, { seg: 64, g: 'rubber', shade: false }); k.torus(1.88, 0.03, '#b9bcc2', 0, -1.76, 0, { r: [Math.PI / 2, 0, 0], seg: 64, rows: 8, ...ch });
    this.scene.add(k.build());
    this.bits = Array.from({ length: 50 }, () => { const m = new THREE.Mesh(this.bitGeo ||= new THREE.IcosahedronGeometry(0.09, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })); m.visible = false; m.userData = { life: 0, v: V() }; this.scene.add(m); return m; });
    this.grimeMat = [new THREE.MeshStandardMaterial({ color: '#4a3826', roughness: 0.95 }), new THREE.MeshStandardMaterial({ color: '#5f3d22', roughness: 0.95 })];
    this.boltMat = new THREE.MeshStandardMaterial({ color: '#e0ae3c', roughness: 0.28, metalness: 0.85, emissive: '#c9822a', emissiveIntensity: 0.18 });
    this.bind();
  }

  start(item, trend, done) {
    this.item = item; this.done = done; this.trend = trend; this.active = true; this.step = 0; this.scores = [0, 0, 1, 1]; this.idle = 0; this.wrong = false; this.paint = null; this.hold = null; this.finished = false; this.clean = this.wait = this.fitting = this.spin = 0;
    if (this.pivot) free(this.pivot);
    this.pivot = new THREE.Group(); this.model = makeItem(item.type, item.cond === 'rough' ? '#9a8f7c' : '#b9b2a2');
    const box = new THREE.Box3().setFromObject(this.model); const sph = box.getBoundingSphere(new THREE.Sphere()); const s = 1.62 / sph.radius;
    this.model.scale.setScalar(s); this.model.position.copy(sph.center).multiplyScalar(-s); this.pivot.add(this.model); this.scene.add(this.pivot);
    this.model.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.pivot.rotation.set(0.25, -0.5, 0);
    const n = CONDITIONS[item.cond].grime;
    this.pivot.updateMatrixWorld(true);
    this.grime = surfacePoints(this.pivot, n, (nn) => nn.y > -0.45).map(({ p, n: nn }, i) => {
      const g = new THREE.SphereGeometry(1, 18, 12); const a = g.attributes.position; const seed = Math.random() * 9; for (let j = 0; j < a.count; j++) { const x = a.getX(j); const y = a.getY(j); const z = a.getZ(j); const w = 0.85 + 0.2 * Math.sin(x * 4 + seed) * Math.cos(y * 4 + seed) + 0.08 * Math.sin(y * 9 + x * 7 + seed); a.setXYZ(j, x * w, y * w, z * w); } g.computeVertexNormals();
      const m = new THREE.Mesh(g, this.grimeMat[i % 2]); m.position.copy(p); m.quaternion.setFromUnitVectors(V(0, 0, 1), nn); const r = 0.27 + Math.random() * 0.1; m.scale.set(r, r, 0.09); m.userData = { life: 1, r, n: nn }; this.pivot.add(m); return m;
    });
    this.total = this.grime.length || 1;
    this.model.userData.part.visible = false;
    this.el.hidden = false; this.ui(); this.setStep(0);
  }

  ui() {
    this.el.innerHTML = `<div class="fix-top"><button class="btn small ghost" data-f="leave">Leave it for later</button><ol class="steps">${STEPS.map((s) => `<li>${s}</li>`).join('')}</ol></div>
      <div class="fix-say" role="status"><b></b><span></span></div><div class="sponge" hidden></div><svg class="gauge" viewBox="0 0 120 120" hidden><circle cx="60" cy="60" r="48" class="g-back"/><circle cx="60" cy="60" r="48" class="g-zone" pathLength="100"/><circle cx="60" cy="60" r="48" class="g-fill" pathLength="100"/></svg><div class="fix-tray"></div>`;
    const q = (s) => this.el.querySelector(s); this.dom = { say: q('.fix-say b'), sub: q('.fix-say span'), sponge: q('.sponge'), gauge: q('.gauge'), zone: q('.g-zone'), fill: q('.g-fill'), tray: q('.fix-tray'), steps: [...this.el.querySelectorAll('.steps li')] };
    this.el.onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; this.snd.play('tap'); this[`on_${b.dataset.f}`]?.(b.dataset.v, b); };
  }
  say(a, b = '') { this.dom.say.textContent = a; this.dom.sub.textContent = b; }
  setStep(i) {
    this.step = i; const d = this.dom; d.steps.forEach((li, k) => { li.className = k < i ? 'done' : k === i ? 'now' : ''; }); d.tray.innerHTML = ''; d.gauge.setAttribute('hidden', ''); d.sponge.hidden = true;
    if (i === 0) { this.say('Rub the dirt off', 'Drag anywhere clean to spin it around.'); d.tray.innerHTML = '<div class="bar"><i></i></div><button class="btn small" data-f="enough" hidden>Good enough, move on</button>'; }
    if (i === 1) {
      this.pivot.rotation.y = ((this.pivot.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI; this.say('Hold a gold bolt, let go in the green', 'Too long and it strips.');
      const save = this.pivot.rotation.clone(); this.pivot.rotation.set(0.35, -0.45, 0); this.pivot.updateMatrixWorld(true); const eye = this.camera.position.clone();
      const inv = new THREE.Matrix4().copy(this.pivot.matrixWorld).invert(); const dir = eye.applyMatrix4(inv).normalize();
      const facing = (n) => n.dot(dir) > 0.45; const apart = (l) => l.length === 3 && l.every((x, i) => l.every((y, j) => i === j || x.p.distanceTo(y.p) > 0.4));
      let spots = []; for (const flat of [0.13, 0.05, 0, 0]) { spots = surfacePoints(this.pivot, 3, facing, flat); if (apart(spots)) break; }
      this.bolts = spots.map(({ p, n }) => { const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 6).rotateX(Math.PI / 2), this.boltMat); h.position.z = 0.16; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 10).rotateX(Math.PI / 2), this.boltMat); g.add(h, s); g.position.copy(p); g.quaternion.setFromUnitVectors(V(0, 0, 1), n); g.position.addScaledVector(n, 0.1); g.userData = { n, done: false, base: g.position.clone(), z0: 0.6 + Math.random() * 0.14 }; this.pivot.add(g); return g; });
      this.pivot.rotation.copy(save); this.boltScores = [];
      if (!this.bolts.length) { this.scores[1] = 1; this.setStep(2); }
    }
    if (i === 2) {
      const t = ITEMS[this.item.type]; this.say('What is missing?', 'Look at the glowing shape, then pick the part that fits.');
      const part = this.model.userData.part; part.visible = true; this.ghost = new THREE.MeshBasicMaterial({ color: '#5fd4ff', transparent: true, opacity: 0.5, depthWrite: false }); part.traverse((o) => { if (o.isMesh) { o.userData.mat = o.material; o.material = this.ghost; } });
      this.dom.tray.innerHTML = [t.part, ...t.decoys].sort(() => Math.random() - 0.5).map((p) => `<button class="part" data-f="part" data-v="${p}"><img src="${this.thumbs[`part-${p}`]}" alt=""><span>${PART_NAMES[p]}</span></button>`).join('');
    }
    if (i === 3) { const hot = PAINTS.find((p) => p.id === this.trend); this.say('Pick a colour', `Everyone wants ${hot.name.toLowerCase()} right now, so it sells for more.`); this.dom.tray.innerHTML = `${PAINTS.map((p) => `<button class="swatch" data-f="paint" data-v="${p.id}" style="--c:${p.hex}" aria-label="${p.name}">${p.id === this.trend ? '<em>Hot</em>' : ''}</button>`).join('')}<button class="btn gold" data-f="finish" disabled>All done</button>`; }
  }
  on_leave() { this.close(); this.done(null); }
  on_enough() { this.scores[0] = 1 - this.dirt(); this.grime.forEach((g) => { g.visible = g.userData.life > 0; }); this.setStep(1); }
  on_part(v, b) {
    if (this.fitting) return;
    if (v !== ITEMS[this.item.type].part) { this.snd.play('bad'); b.classList.add('nope'); b.disabled = true; this.scores[2] = Math.max(0.2, this.scores[2] - 0.4); this.say('That one does not fit', 'Wasted parts cost quality. Look again.'); return; }
    this.fitting = 1; const part = this.model.userData.part; part.traverse((o) => { if (o.userData.mat) o.material = o.userData.mat; }); this.partAt = part.position.clone(); this.snd.play('snap'); this.say('Perfect fit');
  }
  on_paint(v) { const p = PAINTS.find((x) => x.id === v); this.paint = v; this.model.userData.paint.material.color.set(p.hex); this.snd.play('pop'); this.spin = 1; this.foam(V(0, 0, 0.6), 14, p.hex); this.el.querySelectorAll('.swatch').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); this.el.querySelector('[data-f=finish]').disabled = false; }
  on_finish() {
    if (this.finished) return; this.finished = true; this.scores[3] = 1;
    const q = this.scores[0] * 0.34 + this.scores[1] * 0.4 + this.scores[2] * 0.26; const stars = q >= 0.86 ? 3 : q >= 0.6 ? 2 : 1;
    this.snd.play('win'); this.close(); this.done({ stars, paint: this.paint });
  }
  close() { this.active = false; this.el.hidden = true; this.hold = null; }
  dirt() { return this.grime.reduce((a, g) => a + Math.max(0, g.userData.life), 0) / this.total; }

  toScreen(obj) { const p = obj.getWorldPosition(V()); const w = p.clone(); p.project(this.camera); return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, w }; }
  facing(obj, w) { return obj.userData.n.clone().applyQuaternion(this.pivot.quaternion).dot(this.camera.position.clone().sub(w).normalize()); }
  bind() {
    const el = this.el; let last = null; let mode = null;
    const reach = () => Math.max(44, Math.min(innerWidth, innerHeight) * 0.085);
    const near = (x, y) => this.grime.filter((g) => g.userData.life > 0).filter((g) => { const s = this.toScreen(g); return Math.hypot(s.x - x, s.y - y) < reach() && this.facing(g, s.w) > 0.02; });
    el.addEventListener('pointerdown', (e) => {
      if (!this.active || e.target.closest('button')) return; e.preventDefault(); last = [e.clientX, e.clientY]; this.idle = 0; el.setPointerCapture?.(e.pointerId);
      if (this.step === 0) mode = near(...last).length ? 'scrub' : 'spin'; else if (this.step === 1) this.grab(...last); else mode = 'spin';
      if (mode === 'scrub') { this.dom.sponge.hidden = false; this.moveSponge(e); }
    });
    el.addEventListener('pointermove', (e) => {
      if (!last || !this.active) return; const dx = e.clientX - last[0]; const dy = e.clientY - last[1]; const d = Math.hypot(dx, dy); last = [e.clientX, e.clientY]; this.idle = 0;
      if (mode === 'spin') { this.pivot.rotation.y += dx * 0.011; this.pivot.rotation.x = Math.max(-0.5, Math.min(1.1, this.pivot.rotation.x + dy * 0.008)); }
      if (mode === 'scrub') {
        this.moveSponge(e); const hit = near(e.clientX, e.clientY);
        for (const g of hit) { const u = g.userData; u.life -= d / 330; if (Math.random() < 0.3) this.foam(g.getWorldPosition(V()), 1); if (u.life <= 0) { g.visible = false; this.foam(g.getWorldPosition(V()), 9); this.snd.play('pop'); } }
        if (hit.length && (this.scrubT = (this.scrubT || 0) + d) > 26) { this.scrubT = 0; this.snd.play('scrub'); }
      }
    });
    const up = () => { last = null; mode = null; if (this.dom) this.dom.sponge.hidden = true; this.release(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    addEventListener('keydown', (e) => { if (this.active && this.step === 1 && e.code === 'Space' && !e.repeat) { e.preventDefault(); const b = this.bolts.find((x) => !x.userData.done); if (b && !this.hold) this.hold = { b, t: 0 }; } });
    addEventListener('keyup', (e) => { if (this.active && e.code === 'Space') this.release(); });
  }
  moveSponge(e) { this.dom.sponge.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }
  grab(x, y) { let best = null; let bd = 80; for (const b of this.bolts) { if (b.userData.done) continue; const s = this.toScreen(b); const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = b; } } if (best) this.hold = { b: best, t: 0 }; }
  release() {
    const h = this.hold; if (!h || this.step !== 1) return; this.hold = null; this.dom.gauge.setAttribute('hidden', '');
    const { z0 } = h.b.userData; const z1 = z0 + 0.17;
    if (h.t < z0 - 0.22) { this.say('A little longer', 'Hold it until the line reaches the green.'); return; }
    const sc = h.t >= z0 && h.t <= z1 ? 1 : h.t > 1 ? 0.3 : 0.65; h.b.userData.done = true; this.boltScores.push(sc);
    this.snd.play(sc === 1 ? 'perfect' : sc > 0.5 ? 'okay' : 'bad'); this.say(sc === 1 ? 'Perfect!' : sc > 0.5 ? 'It will hold' : 'Stripped it', `${this.bolts.length - this.boltScores.length} to go`); this.foam(h.b.getWorldPosition(V()), sc === 1 ? 10 : 3, '#ffc83d');
    h.b.children.forEach((c) => { c.material = this.doneMat ||= new THREE.MeshStandardMaterial({ color: '#c8d0de', roughness: 0.3, metalness: 0.6 }); });
    if (this.boltScores.length === this.bolts.length) { this.scores[1] = this.boltScores.reduce((a, b) => a + b, 0) / this.bolts.length; this.wait = 0.7; }
  }
  foam(at, n, color = '#ffffff') { for (let i = 0; i < n; i++) { const b = this.bits.find((x) => x.userData.life <= 0); if (!b) return; b.position.copy(at); b.material.color.set(color); b.userData.life = 0.6 + Math.random() * 0.3; b.userData.v.set((Math.random() - 0.5) * 3, Math.random() * 2.6, Math.random() * 2); b.visible = true; } }

  update(dt) {
    const w = innerWidth; const h = innerHeight; const c = this.camera; c.aspect = w / h; const tall = w / h < 0.8; c.position.set(0, 1.3, tall ? 9.4 : 6.3); c.lookAt(0, tall ? -0.25 : -0.12, 0); c.updateProjectionMatrix();
    this.idle += dt; const r = this.pivot.rotation;
    if (this.step === 0) {
      const left = this.dirt(); this.dom.tray.querySelector('.bar i').style.width = `${(1 - left) * 100}%`; this.dom.tray.querySelector('[data-f=enough]').hidden = left > 0.45 || left <= 0;
      this.grime.forEach((g) => { const u = g.userData; const s = u.r * (0.45 + 0.55 * Math.max(0, u.life)); g.scale.set(s, s, 0.09 * (0.4 + 0.6 * Math.max(0, u.life))); });
      if (left <= 0) { if (!this.clean) { this.clean = 0.5; this.snd.play('perfect'); this.say('Spotless!'); } } 
      if (this.clean) { this.clean -= dt; if (this.clean <= 0) { this.clean = 0; this.scores[0] = 1; this.setStep(1); } } else if (this.idle > 0.9) { const seen = this.grime.some((g) => g.userData.life > 0 && this.facing(g, g.getWorldPosition(V())) > 0.25); if (!seen) r.y += dt * 1.6; }
    } else if (this.step === 1 || this.step === 2) {
      const k = Math.min(1, dt * 5); const ty = this.step === 1 ? -0.45 : { skateboard: 0.9, moped: 1.25 }[this.item.type] || 0.35; const tx = this.step === 2 && this.item.type === 'skateboard' ? -0.35 : 0.35; if (this.idle > 0.6 || this.step === 1) { r.y += (ty - r.y) * k; r.x += (tx - r.x) * k; }
      if (this.step === 2 && this.ghost) this.ghost.opacity = 0.4 + Math.sin(performance.now() / 160) * 0.25;
    } else if (this.idle > 0.5) r.y += dt * (this.spin ? 1.1 : 0.4);
    if (this.fitting) { this.fitting -= dt * 2.2; const p = this.model.userData.part; const e = Math.max(0, this.fitting); p.position.copy(this.partAt).addScaledVector(V(0, 1.5, 0.6), e * e); if (this.fitting <= 0) { this.fitting = 0; this.snd.play('hammer'); this.foam(p.getWorldPosition(V()), 8, '#5fd4ff'); this.setStep(3); } }
    if (this.wait) { this.wait -= dt; if (this.wait <= 0) { this.wait = 0; this.setStep(2); } }
    if (this.hold) {
      const H = this.hold; const was = Math.floor(H.t * 14); H.t += dt * 0.78; if (Math.floor(H.t * 14) !== was) this.snd.play('ratchet'); const u = H.b.userData; H.b.rotateZ(dt * 7); H.b.position.copy(u.base).addScaledVector(u.n, -Math.min(1, H.t) * 0.2);
      const s = this.toScreen(H.b); const g = this.dom.gauge; g.removeAttribute('hidden'); g.style.transform = `translate(${s.x - 70}px,${s.y - 70}px)`; this.dom.zone.style.strokeDasharray = `17 83`; this.dom.zone.style.strokeDashoffset = `${-u.z0 * 100}`; this.dom.fill.style.strokeDasharray = `${Math.min(100, H.t * 100)} 100`;
      if (H.t > 1.04) this.release();
    }
    for (const b of this.bits) { const u = b.userData; if (u.life <= 0) continue; u.life -= dt; u.v.y -= dt * 7; b.position.addScaledVector(u.v, dt); b.scale.setScalar(Math.max(0.01, u.life * 1.3)); if (u.life <= 0) b.visible = false; }
    if (this.bolts) { this.boltMat.emissiveIntensity = 0.25 + Math.sin(performance.now() / 180) * 0.2; }
  }
}

// Small pictures of every model, rendered once at startup and used in the menus.
export function renderThumbs(list, type = 'image/png') {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(220, 220); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 400); const l = new THREE.DirectionalLight('#fff4e0', 3); l.position.set(3, 5, 6); scene.add(l, new THREE.HemisphereLight('#eaf3ff', '#a08a70', 0.5)); scene.environment = studio(r); const out = {};
  for (const [id, make, ry = -0.5, rx = 0.32, fit = 1] of list) {
    const o = make(); const p = new THREE.Group(); p.add(o); p.rotation.set(0, ry, 0); scene.add(p); const s = (o.userData.frame || new THREE.Box3().setFromObject(p)).getBoundingSphere(new THREE.Sphere()); const d = (s.radius * fit) / Math.sin((13 * Math.PI) / 180);
    cam.position.set(s.center.x, s.center.y + Math.sin(rx) * d, s.center.z + Math.cos(rx) * d); cam.lookAt(s.center); r.render(scene, cam); out[id] = r.domElement.toDataURL(type, 0.9); free(p);
  }
  r.dispose(); r.forceContextLoss(); return out;
}
export { makePart };
