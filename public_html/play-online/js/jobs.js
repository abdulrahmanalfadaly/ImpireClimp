// The shared frame for every job, plus four of them: Bubble Wash, Tower Crane, the counter rush and Locker Auction.
// A job draws its own 3D scene, keeps its own score, and hands back how well it went from 0 to 1.
import * as THREE from 'three';
import { Kit, free } from './kit.js';
import { makePerson, posePerson, LOOKS } from './models.js';
import { makeFurniture } from './furniture.js';
import { mural } from './murals.js';
import { INGREDIENTS, RUSH, MURALS, FURNITURE } from './content.js';
import { fmt, nice } from './state.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const GOLD = '#ffc83d';

export class Job {
  constructor(ctx, id) { Object.assign(this, ctx); this.id = id; this.active = false; this.inWorld = false; }
  begin(done, html = '') {
    this.done = done; this.active = true; this.over = 0; this.ready = 1.5; this.t = 0; this.score = 0;
    this.el.hidden = false; this.el.className = `job-${this.kind || this.id}${this.inWorld ? ' in-world' : ''}`;
    this.el.innerHTML = `<div class="job-top"><button class="btn small ghost" data-j="quit">Finish early</button><div class="job-stats num"></div></div><div class="job-say" role="status"><b></b><span></span></div>${html}<div class="job-pops"></div>`;
    this.dom = { stats: this.el.querySelector('.job-stats'), say: this.el.querySelector('.job-say b'), sub: this.el.querySelector('.job-say span'), pops: this.el.querySelector('.job-pops') };
    this.el.onclick = (e) => { const b = e.target.closest('[data-j]'); if (!b || b.disabled) return; if (b.dataset.j === 'quit') { this.snd.play('tap'); if (!this.over) this.finish('That will do', ''); } else this[`on_${b.dataset.j}`]?.(b.dataset.v, b); };
    this.el.onpointerdown = (e) => { this.snd.wake(); if (!this.active || this.over || e.target.closest('button')) return; this.down?.(e); };
    this.el.onpointermove = (e) => { if (this.active && !this.over) this.move?.(e); };
    this.el.onpointerup = this.el.onpointercancel = (e) => { if (this.active) this.up?.(e); };
  }
  q(s) { return this.el.querySelector(s); }
  say(a, b = '') { if (this.dom.say.textContent !== a) this.dom.say.textContent = a; if (this.dom.sub.textContent !== b) this.dom.sub.textContent = b; }
  stats(...list) { const h = list.map(([k, v, c = '']) => `<div class="${c}"><small>${k}</small><b>${v}</b></div>`).join(''); if (h !== this.statH) this.dom.stats.innerHTML = this.statH = h; }
  pop(text, x = innerWidth / 2, y = innerHeight * 0.4, cls = 'gold') { const e = document.createElement('div'); e.className = `pop ${cls}`; e.style.transform = `translate(${x}px,${y}px)`; e.innerHTML = `<span>${text}</span>`; this.dom.pops.append(e); setTimeout(() => e.remove(), 1250); }
  finish(title, sub) { if (this.over) return; this.over = 1.7; this.say(title, sub); this.snd.play('win'); }
  close(res) { this.active = false; this.statH = null; this.el.hidden = true; this.el.innerHTML = ''; this.clean?.(); this.done(res); }
  // Counts down before the start and after the end, so nothing begins or stops abruptly.
  gate(dt) {
    this.t += dt;
    if (this.over) { this.over -= dt; if (this.over <= 0) { this.over = 0; this.close(this.result()); } return false; }
    if (this.ready > 0) { const was = Math.ceil(this.ready * 2); this.ready -= dt; if (Math.ceil(this.ready * 2) !== was) this.snd.play(this.ready <= 0 ? 'perfect' : 'tap'); return false; }
    return true;
  }
  screen(p) { const v = p.clone().project(this.camera); return [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; }
  ray(e) { const r = (this.caster ||= new THREE.Raycaster()); r.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), this.camera); return r; }
}
export function stage(color, { sun = 2.8, hemi = 1.5, size = 9, from = [5, 9, 7] } = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(color); const l = new THREE.DirectionalLight('#fff3df', sun); l.position.set(...from); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 50 }); l.shadow.bias = -0.0005; l.shadow.normalBias = 0.04; s.add(l, l.target, new THREE.HemisphereLight('#eaf4ff', '#b79c7c', hemi)); s.userData.sun = l; return s;
}
// Small flying cubes, used for water, dust, coins and confetti.
export class Bits {
  constructor(scene, n = 160) { this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ life: 0 })); this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), n); this.m.frustumCulled = false; const z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, z); this.m.setColorAt(i, new THREE.Color('#fff')); } scene.add(this.m); }
  add(p, v, color, size = 0.08, life = 0.6, g = 9) { const i = this.i = (this.i + 1) % this.n; this.p[i] = { p: p.clone(), v: v.clone(), size, life, max: life, g }; this.m.setColorAt(i, new THREE.Color(color)); this.m.instanceColor.needsUpdate = true; }
  burst(p, colors, n = 14, speed = 4, o = {}) { for (let i = 0; i < n; i++) this.add(p, V((Math.random() - 0.5) * speed, Math.random() * speed, (Math.random() - 0.5) * speed), colors[i % colors.length], o.size || 0.1, (o.life || 0.8) * rand(0.6, 1.2), o.g ?? 9); }
  update(dt) { const m = new THREE.Matrix4(); for (let i = 0; i < this.n; i++) { const o = this.p[i]; if (o.life <= 0) { if (!o.gone) { this.m.setMatrixAt(i, m.makeScale(0, 0, 0)); o.gone = true; } continue; } o.life -= dt; o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); const s = Math.max(0, o.size * Math.min(1, (o.life / o.max) * 2)); this.m.setMatrixAt(i, m.makeScale(s, s, s).setPosition(o.p)); } this.m.instanceMatrix.needsUpdate = true; }
}

// ------------------------------------------------------------------ Bubble Wash
const W = 8; const H = 5; const GX = 64; const GY = 40;
const NOZZLES = { wide: { r: 0.86, rate: 10, hard: 0.7 }, jet: { r: 0.36, rate: 20, hard: 11 } };
export class WashJob extends Job {
  constructor(ctx) {
    super(ctx, 'wash'); this.scene = stage('#8fd3f5'); this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    const k = new Kit(); k.box(40, 1, 50, '#d8d2c6', 0, -3.6, 22); for (let i = 0; i < 13; i++) k.box(0.05, 0.02, 50, '#c2bbad', -18 + i * 3, -2.61, 22); k.box(13, 8.6, 1, '#c9694f', 0, -2.6, -0.62);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 13; c++) { const x = -6 + c * 1.02 + (r % 2 ? 0.5 : 0); const y = -2.5 + r * 0.53; if (Math.abs(x) < 4 && y > -2.6 && y < 2.4) continue; if (x < 6.2 && x > -6.2) k.box(0.92, 0.44, 0.1, (r * 5 + c) % 4 ? '#d67a5e' : '#c4604a', x, y, -0.1); }
    k.box(W + 0.5, 0.25, 0.3, '#ffffff', 0, H / 2, 0); k.box(W + 0.5, 0.25, 0.3, '#ffffff', 0, -H / 2 - 0.25, 0); for (const s of [-1, 1]) k.box(0.25, H + 0.4, 0.3, '#ffffff', s * (W / 2 + 0.12), -H / 2 - 0.2, 0); k.box(13.4, 0.4, 1.4, '#8a4a3a', 0, 6, -0.6);
    for (const s of [-1, 1]) { k.cyl(0.4, 0.34, 0.7, s > 0 ? '#2e7bff' : GOLD, s * 5.4, -2.6, 1.2); for (let i = 0; i < 4; i++) k.ball(0.16 + i * 0.03, '#f2fdff', s * 5.4 + (i - 1.5) * 0.16, -1.86, 1.2 + (i % 2) * 0.14); }
    this.scene.add(k.build());
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ roughness: 0.85 })); this.wall.receiveShadow = true; this.scene.add(this.wall);
    this.dc = document.createElement('canvas'); this.dc.width = 768; this.dc.height = 480; this.hc = document.createElement('canvas'); this.hc.width = 768; this.hc.height = 480;
    const layer = (c, z) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(this.wall.geometry, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1 })); m.position.z = z; m.renderOrder = z * 100; this.scene.add(m); return m; };
    this.dirt = layer(this.dc, 0.01); this.hard = layer(this.hc, 0.02);
    this.hint = new THREE.InstancedMesh(new THREE.PlaneGeometry(W / GX, H / GY), new THREE.MeshBasicMaterial({ color: '#ff3b5c', transparent: true, opacity: 0.8, depthTest: false }), 700); this.hint.renderOrder = 9; this.hint.count = 0; this.hint.frustumCulled = false; this.scene.add(this.hint);
    const g = new Kit(); g.box(0.16, 0.18, 0.9, '#2e7bff', 0, 0, -0.2, { round: 0.05 }); g.box(0.13, 0.42, 0.16, '#1b2747', 0, -0.36, 0.1, { round: 0.04, r: [0.25, 0, 0] }); g.cyl(0.05, 0.05, 0.7, '#c8d0de', 0, -0.26, -0.9, { r: [Math.PI / 2, 0, 0] }); g.cyl(0.08, 0.06, 0.16, GOLD, 0, 0.01, -1.3, { r: [Math.PI / 2, 0, 0] });
    this.gun = g.build({ shadow: false }); this.scene.add(this.gun); this.bits = new Bits(this.scene, 260);
  }
  start(done) {
    this.index = this.game.nextMural(); this.wall.material.map?.dispose(); this.wall.material.map = mural(this.index, 1024); this.wall.material.needsUpdate = true;
    this.begin(done, '<div class="job-tray"><button class="btn gold" data-j="nozzle" data-v="wide">Wide</button><button class="btn ghost" data-j="nozzle" data-v="jet">Jet</button><button class="btn ghost small" data-j="show">Show dirt</button></div>');
    this.time = 50; this.nozzle = 'wide'; this.aim = V(0, 0, 0); this.on = false; this.pct = 0; this.full = false; this.hintT = 0; this.paintDirt(); this.say('Wash the wall', 'What is hiding under there?');
  }
  paintDirt() {
    this.d = new Float32Array(GX * GY).fill(1); this.h = new Float32Array(GX * GY); const x = this.dc.getContext('2d'); const y = this.hc.getContext('2d'); const w = 768; const h = 480;
    x.globalCompositeOperation = y.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); y.clearRect(0, 0, w, h); x.fillStyle = '#6b563c'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { x.fillStyle = pick(['rgba(70,54,34,.3)', 'rgba(126,104,72,.28)', 'rgba(52,62,36,.22)', 'rgba(92,72,46,.35)']); x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, rand(6, 46), rand(5, 32), Math.random() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 26; i++) { const a = Math.random() * w; const g = x.createLinearGradient(0, 0, 0, rand(160, 420)); g.addColorStop(0, 'rgba(40,30,18,.5)'); g.addColorStop(1, 'rgba(40,30,18,0)'); x.fillStyle = g; x.fillRect(a, 0, rand(4, 16), 440); }
    for (let i = 0; i < 6; i++) { const cx = rand(70, w - 70); const cy = rand(60, h - 60); const r = rand(26, 44); y.fillStyle = '#231a12'; for (let j = 0; j < 11; j++) { const a = Math.random() * 7; const q = Math.random() * r * 0.75; y.beginPath(); y.arc(cx + Math.cos(a) * q, cy + Math.sin(a) * q, rand(r * 0.3, r * 0.6), 0, 7); y.fill(); } }
    const px = y.getImageData(0, 0, w, h).data; for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) this.h[j * GX + i] = px[(Math.floor((j + 0.5) * 12) * w + Math.floor((i + 0.5) * 12)) * 4 + 3] > 90 ? 1 : 0;
    this.sum0 = this.left(); for (const m of [this.dirt, this.hard]) { m.material.map.needsUpdate = true; m.material.opacity = 1; }
  }
  left() { let s = 0; for (let i = 0; i < this.d.length; i++) s += Math.max(this.d[i] > 0.12 ? this.d[i] : 0, this.h[i] > 0.14 ? this.h[i] : 0); return s; }
  on_nozzle(v) { this.nozzle = v; this.snd.play('tap'); this.el.querySelectorAll('[data-j=nozzle]').forEach((b) => { b.className = `btn ${b.dataset.v === v ? 'gold' : 'ghost'}`; }); }
  on_show() { this.snd.play('tap'); this.hintT = 1.6; const m = new THREE.Matrix4(); let n = 0; for (let j = 0; j < GY; j++) for (let i = 0; i < GX && n < 700; i++) { const k = j * GX + i; if (this.d[k] > 0.12 || this.h[k] > 0.14) this.hint.setMatrixAt(n++, m.makeTranslation(-W / 2 + (i + 0.5) * (W / GX), H / 2 - (j + 0.5) * (H / GY), 0.05)); } this.hint.count = n; this.hint.instanceMatrix.needsUpdate = true; }
  key(e, on) { if (on && e.code === 'Digit1') this.on_nozzle('wide'); if (on && e.code === 'Digit2') this.on_nozzle('jet'); }
  down(e) { this.on = true; this.last = null; this.el.setPointerCapture?.(e.pointerId); this.move(e); }
  up() { this.on = false; this.last = null; }
  move(e) { const p = V(); if (this.ray(e).ray.intersectPlane(new THREE.Plane(V(0, 0, 1), 0), p)) { this.aim.set(Math.max(-5, Math.min(5, p.x)), Math.max(-3, Math.min(3, p.y)), 0); } }
  spray(cx, cy, dt) {
    const n = NOZZLES[this.nozzle]; const px = ((cx + W / 2) / W) * 768; const py = ((H / 2 - cy) / H) * 480; const r = (n.r / W) * 768;
    for (const [c, rate, arr] of [[this.dc, n.rate, this.d], [this.hc, n.hard, this.h]]) {
      const x = c.getContext('2d'); const k = 1 - Math.exp(-rate * dt); const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(0.65, `rgba(0,0,0,${k * 0.9})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
      const gi = px / 12; const gj = py / 12; const gr = r / 12; for (let j = Math.max(0, Math.floor(gj - gr)); j <= Math.min(GY - 1, gj + gr); j++) for (let i = Math.max(0, Math.floor(gi - gr)); i <= Math.min(GX - 1, gi + gr); i++) { const u = Math.hypot(i + 0.5 - gi, j + 0.5 - gj) / gr; if (u < 1) arr[j * GX + i] *= 1 - k * (u < 0.65 ? 1 - u * 0.15 : (0.9 * (1 - u)) / 0.35); }
    }
  }
  update(dt) {
    const c = this.camera; c.aspect = innerWidth / innerHeight; c.fov = 40; const need = Math.max(8.6, 11.6 / Math.max(0.3, c.aspect) * 0.98); c.position.set(0, 0.5, Math.min(24, need)); c.lookAt(0, c.aspect < 0.8 ? -0.9 : -0.35, 0); c.updateProjectionMatrix();
    const live = this.gate(dt); const from = V(this.aim.x * 0.22 + (c.aspect < 0.8 ? 0.35 : 1), (c.aspect < 0.8 ? -1.55 : -0.62) + this.aim.y * 0.1, c.position.z - 3); this.gun.position.copy(from); this.gun.lookAt(from.clone().multiplyScalar(2).sub(this.aim)); this.gun.position.x += this.on && live ? (Math.random() - 0.5) * 0.02 : 0;
    if (live) {
      this.time -= dt;
      if (this.on) {
        const a = this.last || this.aim.clone(); const steps = Math.max(1, Math.ceil(a.distanceTo(this.aim) / (NOZZLES[this.nozzle].r * 0.4))); for (let i = 1; i <= steps; i++) { const p = a.clone().lerp(this.aim, i / steps); this.spray(p.x, p.y, dt / steps); } this.last = this.aim.clone(); this.dirt.material.map.needsUpdate = this.hard.material.map.needsUpdate = true;
        const dir = this.aim.clone().sub(from); const wide = this.nozzle === 'wide'; for (let i = 0; i < 9; i++) this.bits.add(from.clone().addScaledVector(dir, 0.24 + Math.random() * 0.5), dir.clone().multiplyScalar(3.4).add(V(rand(-1, 1) * (wide ? 2.6 : 0.5), rand(-1, 1) * (wide ? 2.6 : 0.5), 0)), pick(['#e8fbff', '#bfeeff', '#ffffff']), wide ? 0.075 : 0.055, 0.16, 0); for (let i = 0; i < 2; i++) this.bits.add(this.aim.clone().add(V(0, 0, 0.1)), V(rand(-3, 3), rand(0, 3), rand(0.5, 2)), pick(['#e8fbff', '#a8937a']), 0.07, 0.5);
        if ((this.nt = (this.nt || 0) - dt) <= 0) { this.nt = 0.07; this.snd.noise(0, 0.12, { v: 0.1, f: wide ? 1800 : 3400, q: 0.6 }); }
      }
      if ((this.ct = (this.ct || 0) - dt) <= 0) { this.ct = 0.12; const p = 1 - this.left() / this.sum0; if (Math.floor(p * 4) > Math.floor(this.pct * 4) && p < 0.98) this.snd.play('pop'); this.pct = p; }
      if (this.pct >= 0.985) { this.full = true; this.first = !this.game.practice && !this.game.s.murals.includes(this.index); this.game.addMural(this.index); this.finish('Spotless!', `You uncovered "${MURALS[this.index]}"`); for (let i = 0; i < 5; i++) this.bits.burst(V(rand(-3.5, 3.5), rand(-1, 2), 0.4), [GOLD, '#ff5d47', '#22c58b', '#ffffff'], 16, 7, { life: 1.4 }); } else if (this.time <= 0) this.finish('Time is up', `${Math.floor(this.pct * 100)}% clean`);
      if (this.pct > 0.75 && this.pct < 0.985 && this.time < 20) this.say('Nearly there', 'Press Show dirt to see what you missed.');
    }
    if (this.full) for (const m of [this.dirt, this.hard]) m.material.opacity = Math.max(0, m.material.opacity - dt * 2.4);
    this.hintT = Math.max(0, this.hintT - dt); this.hint.visible = this.hintT > 0; this.hint.material.opacity = 0.35 + Math.sin(this.t * 14) * 0.3; this.bits.update(dt); this.stats(['Clean', `${Math.min(100, Math.floor(this.pct * 101.5))}%`], ['Time', Math.max(0, Math.ceil(this.time)), this.time < 10 ? 'hot' : '']);
  }
  result() { return { q: this.full ? 0.87 + 0.13 * Math.min(1, this.time / 22) : 0.84 * Math.max(0, this.pct) ** 1.6, score: Math.round(this.pct * 100), note: this.full ? (this.first ? `New mural for your collection book: ${MURALS[this.index]}` : `You cleaned "${MURALS[this.index]}"`) : `${Math.floor(this.pct * 100)}% clean`, mural: this.full ? this.index : null }; }
}

// ------------------------------------------------------------------ Tower Crane
const FH = 0.95;
export class CraneJob extends Job {
  constructor(ctx) {
    super(ctx, 'crane'); this.scene = stage('#7cc7ff', { size: 14, from: [7, 14, 8] }); this.scene.fog = new THREE.Fog('#bfe6ff', 26, 80); this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    const k = new Kit(); k.box(90, 1, 90, '#8fd06a', 0, -1, 0); k.box(9, 0.1, 9, '#cdb48f', 0, 0, 0); const c = ['#e9b48f', '#d9c7a8', '#a9bfd9', '#c98f8f', '#b7cfc0']; for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; const r = 20 + (i % 4) * 5; const h = 4 + ((i * 7) % 9) * 1.6; k.box(5, h, 5, c[i % 5], Math.cos(a) * r, 0, Math.sin(a) * r, { r: [0, -a, 0] }); k.box(5.3, 0.3, 5.3, '#ffffff', Math.cos(a) * r, h, Math.sin(a) * r, { r: [0, -a, 0] }); for (let y = 1; y < h - 1.4; y += 1.9) for (const j of [-1.4, 0, 1.4]) k.box(0.08, 1.05, 0.85, '#fff3cf', Math.cos(a) * (r - 2.52) - Math.sin(a) * j, y, Math.sin(a) * (r - 2.52) + Math.cos(a) * j, { r: [0, -a, 0] }); } for (let i = 0; i < 26; i++) { const a = i * 2.4; const r = 8 + (i % 5) * 1.9; k.cyl(0.12, 0.16, 0.8, '#8a5a33', Math.cos(a) * r, 0, Math.sin(a) * r, { seg: 6 }); k.rock(0.8, i % 2 ? '#4fb56a' : '#3fa35b', Math.cos(a) * r, 1.4, Math.sin(a) * r, { detail: 1 }); } this.scene.add(k.build()); this.bits = new Bits(this.scene, 200); this.blocks = new THREE.Group(); this.scene.add(this.blocks);
    const h = new Kit(); h.box(0.08, 30, 0.08, '#30343f', 0, 0.9, 0); h.box(0.5, 0.35, 0.5, GOLD, 0, 0.55, 0, { round: 0.08 }); for (const x of [-1, 1]) for (const z of [-1, 1]) h.box(0.05, 0.9, 0.05, '#30343f', x * 0.5, 0, z * 0.5, { r: [z * -0.55, 0, x * 0.55] }); this.hook = h.build(); this.scene.add(this.hook);
  }
  floor(w, d, i) {
    const k = new Kit(); const col = new THREE.Color().setHSL((0.03 + i * 0.045) % 1, 0.72, 0.6).getStyle(); k.box(w, FH - 0.12, d, col); k.box(w + 0.07, 0.13, d + 0.07, '#ffffff', 0, FH - 0.13, 0); const nx = Math.floor(w / 0.72); for (let j = 0; j < nx; j++) for (const s of [-1, 1]) k.box(0.36, 0.46, 0.04, (i + j) % 3 ? '#fff3c4' : '#5b7fb3', (j - (nx - 1) / 2) * (w / nx), 0.2, s * (d / 2 + 0.01), { g: 'shiny' }); const nz = Math.floor(d / 0.72); for (let j = 0; j < nz; j++) for (const s of [-1, 1]) k.box(0.04, 0.46, 0.36, (i + j) % 3 ? '#fff3c4' : '#5b7fb3', s * (w / 2 + 0.01), 0.2, (j - (nz - 1) / 2) * (d / nz), { g: 'shiny' }); return k.build();
  }
  start(done) { this.clean(); this.begin(done); this.n = 0; this.combo = 0; this.bestCombo = 0; this.net = 1; this.fall = []; this.camY = 0; this.top = { x: 0, z: 0, w: 4, d: 4 }; const b = this.floor(4, 4, 0); b.position.y = 0.1; this.blocks.add(b); this.spawn(); this.say('Tap to drop', 'Line it up with the floor below.'); }
  clean() { [...this.blocks.children].forEach(free); if (this.cur) free(this.cur); this.cur = null; (this.fall || []).forEach((f) => free(f.o)); this.fall = []; }
  spawn() { this.axis = this.n % 2 ? 'z' : 'x'; this.dir = this.n % 4 < 2 ? 1 : -1; this.ph = -Math.PI / 2; this.cur = this.floor(this.top.w, this.top.d, this.n + 1); this.scene.add(this.cur); this.cur.position.set(this.top.x, 0.1 + (this.n + 1) * FH + 0.02, this.top.z); this.place(0); }
  place(dt) { this.ph += dt * (1.45 + Math.min(1.75, this.n * 0.062)); const s = Math.sin(this.ph) * 4.6 * this.dir; this.cur.position[this.axis] = this.top[this.axis] + s; }
  down() { this.drop(); }
  key(e, on) { if (on && !e.repeat && ['Space', 'Enter', 'KeyE'].includes(e.code)) this.drop(); }
  drop() {
    if (this.ready > 0 || this.over || !this.cur) return; const a = this.axis; const size = a === 'x' ? 'w' : 'd'; const T = this.top; let off = this.cur.position[a] - T[a]; const over = Math.abs(off); const y = this.cur.position.y;
    if (over >= T[size]) { this.fall.push({ o: this.cur, v: V(0, 0, 0), r: V(rand(-1, 1), 0, rand(-1, 1)), t: 2 }); this.cur = null; this.snd.play('bad'); this.combo = 0; if (this.net > 0) { this.net = 0; this.say('Missed!', 'The safety net saved you once. No more misses.'); this.spawn(); } else this.finish('Tower finished', `${this.n} floors`); return; }
    this.n++; const perfect = over < 0.17; free(this.cur); this.cur = null;
    if (perfect) { off = 0; this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo); if (this.combo >= 3) { T.w = Math.min(4, T.w + 0.28); T.d = Math.min(4, T.d + 0.28); } this.snd.tone(520 * 1.0595 ** Math.min(14, this.combo * 2), 0, 0.28, { v: 0.28 }); this.snd.tone(780 * 1.0595 ** Math.min(14, this.combo * 2), 0.06, 0.3, { v: 0.2 }); const [x, sy] = this.screen(V(T.x, y + 1, T.z)); this.pop(this.combo > 1 ? `Perfect x${this.combo}` : 'Perfect', x, sy - 30); this.bits.burst(V(T.x, y, T.z), [GOLD, '#ffffff'], 18, 7); } else {
      this.combo = 0; this.snd.play('hammer'); const keep = T[size] - over; const cw = a === 'x' ? over : T.w; const cd = a === 'z' ? over : T.d; const cut = this.floor(Math.max(0.05, cw), Math.max(0.05, cd), this.n); const s = Math.sign(off); const cx = T[a] + off + s * (T[size] / 2 - over / 2); cut.position.set(T.x, y, T.z); cut.position[a] = cx; this.scene.add(cut); this.fall.push({ o: cut, v: V(a === 'x' ? s * 1.4 : 0, 0, a === 'z' ? s * 1.4 : 0), r: V(a === 'z' ? s * 2 : 0, 0, a === 'x' ? -s * 2 : 0), t: 2 }); T[size] = keep; T[a] += off / 2; this.bits.burst(V(cx, y, T.z), ['#d8cfc0', '#ffffff'], 8, 3);
    }
    const f = this.floor(T.w, T.d, this.n); f.position.set(T.x, y - 0.02, T.z); this.blocks.add(f); f.scale.set(1.04, 0.86, 1.04); this.squash = f; this.game.count('floors', 1, true);
    if (this.n >= 30) { this.finish('Topped out!', '30 floors. They will talk about this one.'); return; } if (this.n === 4) this.say(''); this.spawn();
  }
  update(dt) {
    const c = this.camera; const live = this.gate(dt); if (live && this.cur) this.place(dt); this.camY += ((this.over ? this.n * FH * 0.45 : this.n * FH) - this.camY) * Math.min(1, dt * 3); const tall = innerWidth / innerHeight < 0.8; const far = (tall ? 21 : 14) + (this.over ? this.n * 0.55 : 0); c.aspect = innerWidth / innerHeight; c.position.set(far * 0.62, this.camY + far * 0.52, far * 0.72); c.lookAt(0, this.camY + 0.4, 0); c.updateProjectionMatrix(); const sun = this.scene.userData.sun; sun.position.set(7, this.camY + 14, 8); sun.target.position.set(0, this.camY, 0);
    this.hook.visible = !!this.cur; if (this.cur) this.hook.position.set(this.cur.position.x, this.cur.position.y + FH, this.cur.position.z); if (this.squash) { this.squash.scale.lerp(V(1, 1, 1), Math.min(1, dt * 12)); }
    for (let i = this.fall.length - 1; i >= 0; i--) { const f = this.fall[i]; f.t -= dt; f.v.y -= 16 * dt; f.o.position.addScaledVector(f.v, dt); f.o.rotation.x += f.r.x * dt; f.o.rotation.z += f.r.z * dt; if (f.t <= 0) { free(f.o); this.fall.splice(i, 1); } } this.bits.update(dt); this.stats(['Floors', this.n], ['Streak', this.combo], ['Safety net', this.net ? 'Ready' : 'Used', this.net ? '' : 'hot']);
  }
  result() { return { q: Math.min(1, this.n / 17), score: this.n, note: `${this.n} floors, best streak ${this.bestCombo}` }; }
}

// ------------------------------------------------------------------ Working the counter
export function makeIngredient(id) {
  const k = new Kit(); const c = INGREDIENTS[id][1];
  if (['lemonade', 'pink', 'lime'].includes(id)) { k.ball(0.42, c, 0, 0, 0, { s: [1.18, 0.95, 0.95] }); k.ball(0.12, c, 0.46, 0, 0); k.box(0.3, 0.05, 0.16, '#3fa35b', -0.1, 0.4, 0, { r: [0, 0.4, 0.3] }); }
  if (['espresso', 'matcha', 'cocoa'].includes(id)) { k.cyl(0.4, 0.3, 0.5, '#ffffff', 0, -0.25, 0, { seg: 24 }); k.cyl(0.36, 0.36, 0.03, c, 0, 0.24, 0, { seg: 24 }); k.torus(0.17, 0.05, '#ffffff', 0.42, 0, 0); }
  if (id === 'ice') for (const [x, y, z] of [[-0.2, -0.15, 0], [0.22, -0.12, 0.1], [0, 0.18, 0.05]]) k.box(0.36, 0.36, 0.36, c, x, y - 0.18, z, { round: 0.06, r: [0.3 * x, x * 2, 0.2], g: 'shiny' });
  if (id === 'mint') for (let i = 0; i < 5; i++) k.ball(0.22, i % 2 ? c : '#48c97a', Math.cos(i * 1.26) * 0.22, 0, Math.sin(i * 1.26) * 0.22, { s: [1, 0.25, 0.6], r: [0, -i * 1.26, 0.3] });
  if (id === 'berry') { k.ball(0.34, c, 0, 0, 0, { s: [0.95, 1.12, 0.95] }); k.add(new THREE.ConeGeometry(0.26, 0.16, 6), '#3fa35b', { p: [0, 0.38, 0] }); for (let i = 0; i < 9; i++) k.ball(0.03, '#ffe9a8', Math.cos(i * 2.2) * 0.31, -0.15 + (i % 3) * 0.14, Math.sin(i * 2.2) * 0.31); }
  if (id === 'straw') { for (let i = 0; i < 7; i++) k.cyl(0.075, 0.075, 0.17, i % 2 ? '#ffffff' : c, 0, -0.55 + i * 0.17, 0, { seg: 12 }); k.cyl(0.075, 0.075, 0.34, c, 0.13, 0.55, 0, { r: [0, 0, -1], seg: 12 }); }
  if (id === 'milk') { k.box(0.46, 0.62, 0.46, '#ffffff', 0, -0.42, 0, { round: 0.03 }); k.box(0.47, 0.2, 0.47, '#2e9bff', 0, -0.3, 0); k.add(new THREE.CylinderGeometry(0.02, 0.33, 0.26, 4), '#ffffff', { p: [0, 0.32, 0], r: [0, Math.PI / 4, 0] }); }
  if (id === 'cream') for (let i = 0; i < 4; i++) k.torus(0.3 - i * 0.075, 0.13 - i * 0.015, c, 0, -0.2 + i * 0.16, 0, { r: [Math.PI / 2, 0, 0], seg: 18 });
  if (id === 'marsh') for (const [x, y, z, q] of [[-0.18, -0.12, 0, '#ffffff'], [0.2, -0.1, 0.08, c], [0, 0.16, 0, '#ffffff']]) k.cyl(0.17, 0.17, 0.26, q, x, y - 0.13, z, { r: [0.4 * x, 0, x * 2], seg: 14 });
  if (id === 'cinnamon') for (let i = 0; i < 3; i++) k.cyl(0.09, 0.09, 1, i % 2 ? c : '#9a5218', -0.16 + i * 0.16, -0.5, 0, { r: [0, 0, 0.5 - i * 0.1], seg: 10 });
  if (['patty', 'chicken', 'veggie'].includes(id)) { k.cyl(0.5, 0.48, 0.2, c, 0, -0.1, 0, { seg: 24 }); for (let i = 0; i < 7; i++) k.ball(0.05, id === 'veggie' ? '#ff8a4c' : '#3a2417', Math.cos(i * 2.1) * 0.3, 0.1, Math.sin(i * 2.1) * 0.3); }
  if (id === 'cheese') k.box(0.85, 0.07, 0.85, c, 0, 0, 0, { r: [0, 0.6, 0] });
  if (id === 'lettuce') for (let i = 0; i < 8; i++) k.ball(0.24, i % 2 ? c : '#86d65f', Math.cos(i * 0.785) * 0.32, 0, Math.sin(i * 0.785) * 0.32, { s: [1, 0.3, 1], seg: 8, rows: 6 });
  if (id === 'tomato') for (const s of [-1, 1]) { k.cyl(0.3, 0.3, 0.08, c, s * 0.2, s * 0.03, 0, { seg: 20 }); k.cyl(0.22, 0.22, 0.09, '#ff8a7a', s * 0.2, s * 0.03, 0, { seg: 20 }); }
  if (id === 'topbun') { k.ball(0.5, '#e0a050', 0, -0.1, 0, { s: [1, 0.62, 1] }); for (let i = 0; i < 9; i++) k.ball(0.04, '#fff3d6', Math.cos(i * 2.4) * 0.28, 0.16, Math.sin(i * 2.4) * 0.28, { s: [1.3, 0.7, 1] }); }
  return k.build();
}
// Making orders: a tray of things to tap, and what is on the counter. The counter rush and the food trucks both work like this.
export class Counter extends Job {
  tray(food) { this.set = RUSH[food]; this.all = [...this.set.base, ...this.set.extras]; return `<div class="job-tray ings">${this.all.map((g, i) => `<button class="ing" data-j="add" data-v="${g}"><img src="${this.thumbs[`ing-${g}`]}" alt=""><span>${INGREDIENTS[g][0]}</span><kbd>${i + 1}</kbd></button>`).join('')}<button class="ing bin" data-j="bin"><b>Start over</b></button></div>`; }
  on_add(v) { if (this.over || this.ready > 0) return; if (this.cup.includes(v)) { this.snd.play('no'); return; } if (this.set.base.includes(v)) this.cup = this.cup.filter((g) => !this.set.base.includes(g)); this.cup.push(v); this.snd.tone(420 + this.cup.length * 90, 0, 0.1, { v: 0.22 }); this.drawCup(); this.mark(); }
  on_bin() { if (!this.cup.length) return; this.cup = []; this.snd.play('spend'); this.drawCup(); this.mark(); }
  matches(s) { return s && s.want.length === this.cup.length && s.want.every((g) => this.cup.includes(g)); }
  mark() { this.el.querySelectorAll('.order').forEach((b, i) => b.classList.toggle('match', !!this.matches(this.slots[i]))); this.el.querySelectorAll('.ing[data-v]').forEach((b) => b.classList.toggle('on', this.cup.includes(b.dataset.v))); }
  // What is on the counter so far.
  onCounter() {
    const g = new THREE.Group(); const k = new Kit(); const base = this.cup.find((x) => this.set.base.includes(x)); const plate = this.set.holder === 'plate'; let y = 0.1;
    if (plate) { k.cyl(0.8, 0.6, 0.08, '#ffffff', 0, 0, 0, { seg: 28 }); k.cyl(0.52, 0.48, 0.2, '#e0a050', 0, 0.08, 0, { seg: 24 }); y = 0.36; } else if (this.set.holder === 'mug') { k.cyl(0.5, 0.4, 0.78, '#ffffff', 0, 0, 0, { seg: 24 }); k.torus(0.24, 0.07, '#ffffff', 0.55, 0.4, 0); if (base) k.cyl(0.46, 0.46, 0.03, INGREDIENTS[base][1], 0, 0.77, 0, { seg: 24 }); y = 0.86; } else { if (base) k.cyl(0.42, 0.34, 0.8, INGREDIENTS[base][1], 0, 0.06, 0, { seg: 24 }); y = 0.92; }
    g.add(k.build()); if (this.set.holder === 'glass') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.38, 1.05, 24, 1, true), this.glass ||= new THREE.MeshStandardMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.38, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false })); m.position.y = 0.53; g.add(m); }
    const order = plate ? ['patty', 'chicken', 'veggie', 'cheese', 'tomato', 'lettuce', 'topbun'] : this.all; let n = 0; for (const id of order.filter((x) => this.cup.includes(x) && (plate || x !== base))) { const o = makeIngredient(id); if (plate) { o.position.y = y + (id === 'topbun' ? 0.14 : 0); y += { topbun: 0, cheese: 0.1, tomato: 0.12, lettuce: 0.14 }[id] ?? 0.2; } else { o.scale.setScalar(id === 'straw' ? 0.8 : 0.48); const a = n * 2.1 + 0.6; o.position.set(Math.cos(a) * 0.17, y + (id === 'straw' ? 0.16 : 0.08), Math.sin(a) * 0.15); if (id === 'straw') o.rotation.z = -0.2; n++; } g.add(o); }
    return g;
  }
}
export class RushJob extends Counter {
  constructor(ctx) {
    super(ctx, 'rush'); this.kind = 'rush'; this.scene = stage('#ffd9a8', { from: [4, 8, 9] }); this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60); this.bits = new Bits(this.scene, 120);
    const k = new Kit(); k.box(30, 0.5, 14, '#e8d3b4', 0, -0.5, -4); k.box(30, 12, 0.4, '#6cc5e8', 0, -0.5, -8); for (let i = 0; i < 9; i++) { k.box(3, 3 + (i % 3) * 1.5, 1, ['#f0a07c', '#ffd16b', '#9fd4b8'][i % 3], -14 + i * 3.4, 0, -7); for (let j = 0; j < 2; j++) k.box(0.7, 0.8, 0.1, '#fff6d8', -14.6 + i * 3.4 + j * 1.3, 1.4, -6.45); } k.box(12, 1.15, 1.7, '#ffffff', 0, 0, 1.5, { round: 0.08 }); k.box(12.4, 0.16, 2, '#c98a4e', 0, 1.15, 1.5, { round: 0.05 }); this.scene.add(k.build()); this.front = new THREE.Group(); this.scene.add(this.front);
  }
  start(shop, done) {
    this.id = shop; this.clean(); const tray = this.tray(shop);
    this.begin(done, `<div class="orders">${[0, 1, 2].map((i) => `<button class="order" data-j="serve" data-v="${i}" hidden></button>`).join('')}</div>${tray}`);
    this.time = 62; this.slots = [null, null, null]; this.cup = []; this.served = 0; this.combo = 0; this.happy = 0; this.tips = 0; this.next = 0.2; this.lost = 0; this.drawCup();
    const k = new Kit(); k.box(12.05, 0.5, 1.74, { lemon: GOLD, coffee: '#1f9e8f', arcade: '#5a35c9' }[shop], 0, 0.35, 1.5); this.front.add(k.build()); this.say('Tap what they want, then tap the customer', 'Quick and right earns bigger tips.');
  }
  clean() { [...this.front.children].forEach(free); (this.slots || []).forEach((s) => s && free(s.m)); this.slots = [null, null, null]; if (this.cupObj) free(this.cupObj); this.cupObj = null; }
  arrive(i) {
    const used = this.slots.filter(Boolean).map((s) => s.look); let look; do look = Math.floor(Math.random() * 8); while (used.includes(look)); const hard = Math.min(3, 1 + Math.floor((62 - this.time) / 17)); const ex = [...this.set.extras].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * hard)); const m = makePerson(LOOKS[look]); m.scale.setScalar(1.5); m.position.set((i - 1) * this.gap(), 0, -4.5); this.scene.add(m); const pat = 17 - Math.min(6, (62 - this.time) * 0.11);
    this.slots[i] = { m, look, want: [pick(this.set.base), ...ex], left: pat, max: pat, at: 0 }; const b = this.el.querySelectorAll('.order')[i]; b.hidden = false; b.innerHTML = `<span class="wants">${this.slots[i].want.map((g) => `<img src="${this.thumbs[`ing-${g}`]}" alt="${INGREDIENTS[g][0]}">`).join('')}</span><i class="pat"><u></u></i>`; this.snd.play('message');
  }
  key(e, on) { if (!on || e.repeat) return; const n = +e.code.replace('Digit', ''); if (n >= 1 && n <= this.all.length) this.on_add(this.all[n - 1]); const s = ['KeyA', 'KeyS', 'KeyD'].indexOf(e.code); if (s >= 0) this.on_serve(s); if (e.code === 'Backspace') this.on_bin(); }
  on_serve(v) {
    const i = +v; const s = this.slots[i]; if (!s || s.bye || this.over || this.ready > 0) return; const [x, y] = this.screen(V((i - 1) * this.gap(), 2.6, 0));
    if (!this.matches(s)) { this.snd.play('bad'); s.left -= 2.5; s.no = 0.5; this.combo = 0; this.pop('Not that one', x, y, 'bad'); return; }
    this.served++; this.combo++; const f = s.left / s.max; this.happy += f; const tip = (0.5 + f * 0.5) * (1 + Math.min(4, this.combo - 1) * 0.12); this.tips += tip; this.snd.play('coin'); if (this.combo > 2) this.snd.play('perfect'); this.pop(this.combo > 1 ? `${f > 0.6 ? 'Loved it' : 'Thanks'} x${this.combo}` : f > 0.6 ? 'Loved it' : 'Thanks', x, y); this.bits.burst(V((i - 1) * this.gap(), 1.6, 0.6), [GOLD, '#ffdf80'], 12, 5); this.game.count('served', 1, true); this.leave(i, true); this.cup = []; this.drawCup(); this.mark();
  }
  gap() { return innerWidth < innerHeight * 0.8 ? 1.75 : 2.6; }
  leave(i, ok) { const s = this.slots[i]; s.bye = 0.7; s.ok = ok; this.el.querySelectorAll('.order')[i].hidden = true; }
  drawCup() { if (this.cupObj) free(this.cupObj); this.cupObj = this.onCounter(); this.cupObj.position.set(0, 1.31, 1.75); this.cupObj.scale.setScalar(1.25); this.scene.add(this.cupObj); this.bump = 1; }
  update(dt) {
    const c = this.camera; c.aspect = innerWidth / innerHeight; const tall = c.aspect < 0.8; c.fov = tall ? 54 : 38; c.position.set(0, 4.1, tall ? 12 : 9.2); c.lookAt(0, tall ? 1.4 : 1.55, 0); c.updateProjectionMatrix(); const live = this.gate(dt);
    if (live) { this.time -= dt; this.next -= dt; const freeAt = this.slots.findIndex((s) => !s); if (this.next <= 0 && freeAt >= 0 && this.time > 4) { this.arrive(freeAt); this.next = Math.max(0.9, 3.4 - (62 - this.time) * 0.045); } if (this.served === 1) this.say(''); if (this.time <= 0) this.finish('Closing time', `You served ${this.served}`); }
    this.slots.forEach((s, i) => { if (!s) return; const b = this.el.querySelectorAll('.order')[i]; const z = s.bye ? -4.5 : -0.35; const p = s.m.position; const v = Math.abs(z - p.z) > 0.05 ? 7 : 0; p.z += Math.sign(z - p.z) * Math.min(Math.abs(z - p.z), v * dt); s.m.rotation.y = s.bye ? Math.PI : s.no > 0 ? Math.sin(s.no * 40) * 0.3 : 0; s.no = Math.max(0, (s.no || 0) - dt); posePerson(s.m, this.t, v); if (s.ok) p.y = Math.abs(Math.sin(this.t * 12)) * 0.25; if (s.bye) { s.bye -= dt; if (s.bye <= 0) { free(s.m); this.slots[i] = null; } return; } if (live) s.left -= dt; if (b) { const [x, y] = this.screen(V(p.x, 3.05, p.z)); b.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; const u = b.querySelector('u'); if (u) { const f = Math.max(0, s.left / s.max); u.style.width = `${f * 100}%`; u.style.background = f > 0.5 ? '#22c58b' : f > 0.25 ? GOLD : '#ff5d47'; } } if (s.left <= 0) { this.lost++; this.combo = 0; this.snd.play('no'); this.pop('Left hungry', ...this.screen(V(p.x, 2.6, 0)), 'bad'); this.leave(i, false); this.mark(); } });
    this.bump = Math.max(0, (this.bump || 0) - dt * 5); if (this.cupObj) this.cupObj.scale.set(1.25 * (1 + this.bump * 0.1), 1.25 * (1 - this.bump * 0.12), 1.25 * (1 + this.bump * 0.1)); this.bits.update(dt); this.stats(['Served', this.served], ['Streak', this.combo], ['Time', Math.max(0, Math.ceil(this.time)), this.time < 10 ? 'hot' : '']);
  }
  result() { const n = this.served; return { q: Math.min(1, (n / 15) * 0.78 + (n ? (this.happy / n) * 0.24 * Math.min(1, n / 6) : 0)), score: n, note: `${n} served${this.lost ? `, ${this.lost} left without one` : ', nobody left waiting'}` }; }
}

// ------------------------------------------------------------------ Locker Auction
const LOT = ['crate', 'plant', 'lamp', 'beanbag', 'shelf', 'tv', 'drums', 'cabinet', 'scope', 'jukebox', 'robot', 'neon'];
export class AuctionJob extends Job {
  constructor(ctx) {
    super(ctx, 'auction'); this.scene = stage('#2b3a67', { sun: 2.2, hemi: 1.7, from: [3, 7, 9] }); this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60); this.bits = new Bits(this.scene, 160);
    const k = new Kit(); k.box(30, 0.4, 16, '#8b93a8', 0, -0.4, 2); k.box(8.6, 0.05, 5, '#c9b79a', 0, 0, -2.4); k.box(8.6, 5, 0.3, '#d9cdb8', 0, 0, -4.9); for (const s of [-1, 1]) { k.box(0.3, 5, 5, '#cbbda4', s * 4.4, 0, -2.4); k.box(9, 6.4, 0.6, '#c94f4f', s * 9, 0, 0); k.box(0.4, 4.6, 0.7, '#ffffff', s * 4.5, 0, 0.05); } k.box(27, 1.9, 0.6, '#c94f4f', 0, 4.5, 0); k.box(9.4, 0.4, 0.7, '#ffffff', 0, 4.4, 0.05); this.scene.add(k.build()); const d = new Kit(); for (let i = 0; i < 11; i++) d.box(8.6, 0.415, 0.12, i % 2 ? '#2e9bff' : '#4aa9ff', 0, i * 0.41, 0); d.box(1, 0.2, 0.2, GOLD, 0, 0.25, 0.1); this.door = d.build(); this.door.position.z = 0.05; this.scene.add(this.door); this.items = new THREE.Group(); this.scene.add(this.items);
  }
  start(done) { this.begin(done, '<div class="tags3"></div><div class="job-tray bidbox"></div>'); this.round = 0; this.total = 0; this.wins = 0; this.unit = this.game.jobPay('auction') * 1.8; this.ready = 0.6; this.tray = this.q('.bidbox'); this.tags = this.q('.tags3'); this.load(); }
  money() { return this.game.funds() + this.total; }
  load() {
    this.clean(); const n = 3 + Math.min(2, this.round); const V0 = this.unit * rand(0.75, 1.25); const parts = Array.from({ length: n }, () => rand(0.5, 1.5)); const sum = parts.reduce((a, b) => a + b, 0); const ids = [...LOT].sort(() => Math.random() - 0.5); this.list = parts.map((p, i) => ({ v: nice((V0 * p) / sum), id: ids[i] })); const mystery = Math.random() < 0.6 ? nice(V0 * rand(0.02, 0.3)) : 0; if (mystery) this.list.push({ v: mystery, id: 'box', hidden: true });
    this.value = this.list.reduce((a, x) => a + x.v, 0); const seen = this.value - mystery; this.step = Math.max(1, nice(seen * 0.07)); this.seen = seen; this.list.forEach((x, i) => { const k = new Kit(); if (x.hidden) { k.box(1, 0.9, 1, '#b98a55', 0, 0, 0, { round: 0.04 }); k.box(0.2, 0.92, 1.02, '#ffe9b8', 0, 0, 0); } const o = x.hidden ? k.build() : makeFurniture(x.id); const [w] = x.hidden ? [1] : FURNITURE[x.id].size; o.scale.setScalar(w > 2 ? 0.85 : 1.15); const m = this.list.length; o.position.set((i - (m - 1) / 2) * (7.2 / m), 0.05, -2.1 - (i % 2) * 1.1); this.items.add(o); x.o = o; const s = document.createElement('div'); s.className = 'price-tag num'; s.innerHTML = `<b>${x.hidden ? '?' : fmt(x.v)}</b>`; this.tags.append(s); x.tag = s; });
    this.rivals = [6, 1, 3, 2, 5].sort(() => Math.random() - 0.5).slice(0, 3).map((look) => ({ look, max: seen * rand(0.28, 0.68) })); if (Math.random() < 0.45) this.rivals[0].max = seen * rand(1.4, 2.2); this.bid = 0; this.who = null; this.phase = 'look'; this.clock = 7 + this.round; this.limit = nice(this.unit * 0.5); this.snd.play('hammer'); this.say(`Locker ${this.round + 1} of 3`, 'Quick, add up what is inside.'); this.tray.innerHTML = '';
  }
  clean() { [...(this.items?.children || [])].forEach(free); if (this.tags) this.tags.innerHTML = ''; }
  limitUi() { this.say('What is the most you will pay?', 'Pay less than it is worth, or there is no profit.'); this.tray.innerHTML = `<div class="limit"><button class="btn" data-j="lim" data-v="-1" aria-label="Lower">&minus;</button><b class="big num">${fmt(this.limit)}</b><button class="btn" data-j="lim" data-v="1" aria-label="Higher">+</button></div><button class="btn gold" data-j="go">That is my limit</button><button class="btn ghost" data-j="pass">Skip this one</button>`; }
  on_lim(v) { this.snd.play('tap'); this.limit = Math.max(this.step, Math.min(Math.floor(this.money()), this.limit + +v * this.step)); this.limitUi(); }
  on_go() { this.phase = 'bid'; this.snd.play('hammer'); this.bid = 0; this.who = null; this.rivalBid(); }
  on_pass() { this.snd.play('tap'); this.reveal(false); }
  on_bid() { const b = this.bid + this.step; if (this.who === 'you' || this.money() < b || this.phase !== 'bid') return; this.bid = b; this.who = 'you'; this.snd.play('coin'); this.wait = rand(0.9, 1.9); this.gone = 0; this.bidUi(); }
  // Leaving while the locker is being opened still settles what you won.
  finish(title, sub) { if (!this.over && this.phase === 'show' && this.won) { this.total += this.value - this.bid; this.phase = 'done'; } super.finish(title, sub); }
  on_out() { this.snd.play('tap'); this.reveal(false); }
  key(e, on) { if (on && !e.repeat && ['Space', 'KeyE', 'Enter'].includes(e.code)) { if (this.phase === 'bid') this.on_bid(); else if (this.phase === 'limit') this.on_go(); else if (this.phase === 'done') this.on_next(); } }
  rivalBid() { const can = this.rivals.filter((r) => r.max >= this.bid + this.step && this.who !== r); if (!can.length) return false; const r = pick(can); this.bid += this.step * (this.bid < this.seen * 0.3 && this.bid ? 2 : 1); this.who = r; this.snd.play('okay'); this.gone = 0; this.wait = 0; this.bidUi(); return true; }
  bidUi() { const n = this.bid + this.step; const over = n > this.limit; const can = this.money() >= n; this.say(this.who === 'you' ? 'You are winning' : 'Someone is ahead of you', `Your limit is ${fmt(this.limit)}`); this.tray.innerHTML = `<div class="bidnow">${this.who === 'you' ? '<b>You</b>' : `<img src="${this.thumbs[`face-${this.who.look}`]}" alt="">`}<span class="big num">${fmt(this.bid)}</span><i class="going"><u></u></i></div>${this.who === 'you' ? '<button class="btn" disabled>Hold your nerve</button>' : `<button class="btn ${over ? 'coral' : 'mint'}" data-j="bid" ${can ? '' : 'disabled'}>${!can ? 'Not enough money' : over ? `Bid ${fmt(n)}, over your limit` : `Bid ${fmt(n)}`}</button>`}<button class="btn ghost" data-j="out" ${this.who === 'you' ? 'disabled' : ''}>Stop bidding</button>`; }
  reveal(won) { this.phase = 'show'; this.won = won; this.clock = 0; this.shown = 0; this.sum = 0; this.tray.innerHTML = ''; this.say(won ? `Yours for ${fmt(this.bid)}` : 'You let it go', won ? 'Let us see what you got.' : 'Here is what was inside.'); if (won) this.snd.play('win'); }
  on_next() { if (this.phase !== 'done') return; this.round++; if (this.round >= 3 || this.money() < this.unit * 0.3) this.finish(this.total >= 0 ? 'Good eye' : 'A tough crowd', this.total >= 0 ? `You made ${fmt(this.total)}` : `You lost ${fmt(-this.total)}`); else { this.snd.play('tap'); this.load(); } }
  update(dt) {
    const c = this.camera; c.aspect = innerWidth / innerHeight; const tall = c.aspect < 0.8; c.fov = tall ? 58 : 38; c.position.set(0, 4, tall ? 14 : 8.6); c.lookAt(0, tall ? 1.3 : 1.55, -1.4); c.updateProjectionMatrix(); const live = this.gate(dt); const open = this.phase === 'look' || this.phase === 'show' || this.phase === 'done'; const y = open ? 4.4 : 0; this.door.position.y += (y - this.door.position.y) * Math.min(1, dt * 6);
    if (live) {
      if (this.phase === 'look') { this.clock -= dt; if (this.clock <= 0) { this.phase = 'limit'; this.limit = Math.min(this.limit, Math.floor(this.money())); this.snd.play('hammer'); this.limitUi(); } } else if (this.phase === 'bid') { this.gone += dt; const u = this.q('.going u'); if (u) u.style.width = `${Math.max(0, 100 - (this.gone / 4.2) * 100)}%`; if (this.who === 'you') { this.wait -= dt; if (this.wait <= 0 && this.wait > -50) { if (!this.rivalBid()) this.wait = -99; } } if (this.gone > 4.2) this.reveal(this.who === 'you'); else if (this.gone > 2.8 && this.who === 'you') this.say('Going twice', ''); else if (this.gone > 1.6 && this.who === 'you') this.say('Going once', ''); } else if (this.phase === 'show') {
        this.clock += dt; if (this.clock > 0.6 && this.shown < this.list.length) { this.clock = 0.15; const x = this.list[this.shown++]; this.sum += x.v; x.tag.innerHTML = `<b>${fmt(x.v)}</b>`; x.tag.classList.add('lit'); this.snd.tone(500 + this.shown * 90, 0, 0.14, { v: 0.24 }); this.bits.burst(x.o.position.clone().add(V(0, 1.4, 0.6)), [GOLD, '#ffffff'], 8, 4); } else if (this.shown >= this.list.length && this.clock > 0.7) { this.phase = 'done'; const p = this.value - this.bid; if (this.won) { this.total += p; if (p > 0) this.wins++; this.snd.play(p >= 0 ? 'coins' : 'bad'); } const over = this.won && this.bid > this.limit; this.say(this.won ? (p >= 0 ? `${fmt(p)} profit` : `${fmt(-p)} loss`) : `Worth ${fmt(this.value)}, sold for ${fmt(this.bid || this.step)}`, this.won ? (p < 0 ? (over ? 'You went past your own limit. That is how auctions win.' : 'The price ran past what was inside.') : `You paid ${fmt(this.bid)} for ${fmt(this.value)} of stuff.`) : this.value > this.bid * 1.15 ? 'There was still room there.' : 'Walking away was smart.'); this.tray.innerHTML = `<button class="btn gold" data-j="next">${this.round < 2 ? 'Next locker' : 'Finish'}</button>`; }
      }
    }
    for (const x of this.list) { const show = open && this.door.position.y > 2.4; x.tag.hidden = !show; if (show) { const [a, b] = this.screen(x.o.position.clone().add(V(0, x.hidden ? 1.5 : 2.5, 0))); x.tag.style.transform = `translate(${a}px,${b}px) translate(-50%,-50%)`; } } this.bits.update(dt); this.stats(['Locker', `${Math.min(3, this.round + 1)} of 3`], ['So far', fmt(this.total), this.total < 0 ? 'hot' : ''], ...(this.phase === 'look' ? [['Door shuts', Math.max(0, Math.ceil(this.clock)), 'hot']] : []));
  }
  result() { return { q: Math.max(this.total >= 0 && (this.round || this.phase === 'done') ? 0.2 : 0, this.total / (this.unit * 0.42)), money: this.total, score: Math.max(0, Math.round(this.total)), note: this.total ? `You came out ${fmt(Math.abs(this.total))} ${this.total > 0 ? 'ahead' : 'behind'}` : 'No wins today, but you kept your money' }; }
}
