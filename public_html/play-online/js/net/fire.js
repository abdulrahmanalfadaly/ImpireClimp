// A fire in the city as you see it: flames, smoke, the hydrants, buckets of water and the fire crew. The rules are in fire-rules.js.
import { Timed } from './clock.js';
import * as THREE from 'three';
import { fuse } from '../loft.js';
import { icon, esc, plural } from '../ui.js';
import { fmt } from '../state.js';
import { Kit } from '../kit.js';
import { nice, JOB_PAY } from './homes-rules.js';
import { PLACES, HYDRANTS, SLOTS, REACH, FILL, BUCKET, THROW_WAIT, HOTTEST, AREA, CREW, REWARD, STATION, placeAt, tapsOf, spotsOf } from './fire-rules.js';
import { tongue, OUTER, CORE, hydrant, makeBucket, makeHelmet, makeHeli, station } from './fire-things.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z); const FOOT = 6.8; const Y = 0.14; const HOME = [STATION.x + 5, 0.2, STATION.z - 1.6]; // where the helicopter waits
const PUFFS = 46; const DROPS = 150; const FLY = 0.42; // smoke clouds, drops of water, and the seconds a splash is in the air
const each = (n, f) => Array.from({ length: n }, (_, i) => f(i)); const flat = (o) => new THREE.MeshBasicMaterial(o); const smooth = (u) => u * u * (3 - 2 * u);
const O = new THREE.Object3D(); const TINT = new THREE.Color(); const cap = (f) => f[0].toUpperCase() + f.slice(1);

// While you help you walk as usual, but on foot and with a bucket.
class Play {
  constructor(area) { this.a = area; this.inWorld = true; this.chat = true; this.w = area.world; this.scene = this.w.scene; this.camera = this.w.camera; this.held = false; }
  start() { const w = this.w; const p = w.player; this.dist = w.dist; w.foot = FOOT; w.boostT = 0; w.setRide(); p.path = []; p.target = null; w.dist = Math.max(w.dist, innerWidth < innerHeight ? 19 : 17); document.body.classList.add('at-fire'); }
  stop() { const w = this.w; w.foot = 0; w.dist = this.dist; w.setRide(); document.body.classList.remove('at-fire'); }
  key(e, down) { if (!['KeyE', 'Space', 'Enter'].includes(e.code)) return; if (down && !e.repeat) this.a.press(); this.held = down; }
  tap(ray) { this.a.tap(ray); }
  update(dt, mv) { this.w.update(dt, mv, !!this.a.ui.open, null); if (mv.x || mv.y) this.a.want = null; this.a.step(dt); }
}

export class Fire extends Timed {
  constructor(ctx) {
    super(); Object.assign(this, ctx); this.name = 'fire'; this.fire = null; this.total = 0; this.end = 0; this.size = Array(SLOTS).fill(0); this.gear = new Map(); this.shots = []; this.puffs = each(PUFFS, () => ({ life: 0 })); this.nextPuff = 0; this.wait = 0; this.want = null; this.used = 0; this.off = false; this.still = 0; this.heli = null; const { me, snd } = this;
    this.scenery(); this.moving();
    this.tools = document.createElement('div'); this.tools.id = 'firetools'; this.tools.hidden = true; this.tools.innerHTML = '<button type="button" class="btn do"><span></span><i class="water"></i></button>'; document.body.append(this.tools); const b = this.tools.firstChild; const up = () => { if (this.play) this.play.held = false; };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); snd.wake(); b.setPointerCapture(e.pointerId); if (this.play) { this.play.held = true; this.press(); } }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('contextmenu', (e) => e.preventDefault());
    this.sign = document.createElement('div'); this.sign.className = 'tag alert'; this.sign.hidden = true; this.sign.innerHTML = '<div></div>'; this.tags.append(this.sign);
    me.on('fireThrow', (d) => { if (d.id !== me.id) this.splash(d.x, d.z, d.i); if (d.out) this.outs = [...(this.outs || []), { i: d.i, t: this.t + (d.id === me.id ? 0.3 : FLY) }]; });
    me.on('fireEnd', (d) => this.result(d));
  }

  // ---- what always stands there ----
  scenery() {
    const g = this.root = new THREE.Group(); const k = new Kit(); const blocks = []; const rounds = []; for (const [x, z] of HYDRANTS) { hydrant(k, x, z); rounds.push([x, z, 0.36]); } g.add(k.build());
    station(g, STATION, (x, z, w, d) => blocks.push([x - w / 2, z + d / 2, x + w / 2, z - d / 2]), (x, z, r) => rounds.push([x, z, r])); fuse(g); const { x, z } = STATION; this.world.scene.add(g); this.world.solid('fire', { blocks, rounds, walls: [[x - 9, 8, z - 21, x + 9, z - 11], [x - 7.7, 13, z - 19.2, x - 4.3, z - 15.6]] });
    const h = this.copter = makeHeli(); h.root.position.set(...HOME); h.root.rotation.y = PI / 5; g.add(h.root);
  }
  // Everything that moves is one mesh for each kind, made at the start, so nothing has to be built while the city burns.
  moving() {
    const g = this.live = new THREE.Group(); this.world.scene.add(g); const many = (geo, mat, n, order = 0) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.renderOrder = order; g.add(m); return m; };
    this.outer = many(tongue(OUTER), flat({ vertexColors: true }), SLOTS * 3); this.core = many(tongue(CORE), flat({ vertexColors: true }), SLOTS); this.smoke = many(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.4, depthWrite: false }), PUFFS, 1); this.smoke.setColorAt(0, TINT.set('#ffffff')); this.water = many(new THREE.IcosahedronGeometry(1, 1), flat({ color: '#ffffff' }), DROPS); this.water.setColorAt(0, TINT);
    const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'); const r = q.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,170,60,1)'); r.addColorStop(0.45, 'rgba(255,110,30,.42)'); r.addColorStop(1, 'rgba(255,80,20,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); this.glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.glow.renderOrder = 1; g.add(this.glow);
    const ring = new THREE.TorusGeometry(1.05, 0.09, 6, 32).rotateX(PI / 2); const cone = new THREE.ConeGeometry(0.34, 0.66, 4).rotateX(PI); const show = flat({ color: '#ffc83d', depthTest: false, transparent: true }); this.ring = new THREE.Mesh(ring, flat({ color: '#ffffff' })); this.arrows = [0, 1].map(() => { const m = new THREE.Mesh(cone, show); m.renderOrder = 9; g.add(m); return m; }); g.add(this.ring);
    this.bucket = makeBucket(false); this.full = makeBucket(true); this.helmet = makeHelmet(); this.warm = 3; // drawn for the first few pictures, so the graphics card knows them all
  }

  // ---- what is going on ----
  left() { return Math.max(0, this.end - this.t); }
  mine() { return !!this.fire?.ids.includes(this.me.id); }
  hold() { return Math.max(0, (this.fire?.hold[this.me.id] || 0) - this.used); }
  loud(x, z) { const f = this.world.focus; return Math.max(0, 1 - Math.hypot(f.x - x, f.z - z) / 55); }
  tied() { return this.mine() && this.play ? 'Help to put out the fire first, or press Leave.' : null; }
  burning(i) { return this.fire.flames[i] > 0; }

  set({ fire, total }) {
    const was = this.fire; this.fire = fire; this.total = total; this.used = 0; if (fire) this.end = this.t + fire.left;
    if (fire && fire.id !== was?.id) { this.spots = spotsOf(fire.place); this.taps = tapsOf(fire.place); this.size.fill(0); this.off = false; this.want = null; const [x, z] = placeAt(fire.place); this.at = { x, z }; if (this.loud(x, z) > 0.1 && this.world.player) this.snd.play('siren'); }
    if (fire?.phase === 'crew' && was?.phase !== 'crew' && was?.id === fire.id) { this.flyIn(); if (this.loud(this.at.x, this.at.z) > 0) this.snd.play('siren'); }
    if (this.play && !this.mine()) this.stop(); else if (this.mine() && !this.play) { if (this.hooks.canMeet() && this.world.player) this.start(); else this.me.act('fireLeave'); }
    if (fire?.id !== was?.id || fire?.phase !== was?.phase) this.ui.refresh();
  }
  start() { if (this.ui.open) this.ui.close(); this.play = new Play(this); this.play.start(); this.hooks.enter(this.play); this.snd.play('perfect'); }
  stop() { const p = this.play; if (!p) return; this.play = null; this.hooks.leave(); p.stop(); this.bar('fire', ''); this.tools.hidden = true; this.word = null; }
  quit() { this.off = true; this.me.act('fireLeave'); this.stop(); }
  drop() { this.stop(); this.fire = null; }

  result(d) {
    this.stop(); this.fire = null; const { ui } = this; const free = this.hooks.canMeet(); this.snd.play(d.crew ? 'win' : 'big'); if (!d.crew && free) this.hooks.cheer(); const text = `${fmt(d.pay)} and ${d.xp} experience`; if (!free) { ui.toast('fire', 'The fire is out', `Thank you for helping! You get ${text}.`); return; }
    const me = this.me.s.player.name; ui.show(`<header>${ui.img('event-fire')}<div><h2>${d.crew ? 'The fire crew did the rest' : 'The fire is out!'}</h2><p>${esc(cap(d.at))} is safe again${d.people > 1 ? `, thanks to ${d.people} people` : ', thanks to you'}.</p></div></header><div class="stack"><ul class="list box"><li>${icon('coin')}<span class="grow"><b>Your reward</b><small>${d.n === 1 ? '1 splash' : `${d.n} splashes`} on the fire</small></span><b class="num">+${fmt(d.pay)}</b></li><li>${icon('star')}<span class="grow"><b>Experience</b></span><b class="num">+${d.xp}</b></li></ul>${d.people > 1 ? `<ol class="list box ladder">${d.top.map(([n, s], i) => `<li${n === me ? ' class="me"' : ''}><b class="pos num">${i + 1}</b><span class="grow"><b>${esc(n)}</b></span><b class="num">${s}</b></li>`).join('')}</ol>` : ''}<button class="btn gold wide" data-a="ok">You're welcome!</button></div>`, { ok: () => ui.close() });
  }

  // ---- what you do ----
  // The nearest flame, or null. `max` is how far away it may be.
  flame(x, z, max = 99) { let best = null; let bd = max; for (let i = 0; i < SLOTS; i++) if (this.burning(i)) { const q = this.spots[i].at; const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = i; } } return best; }
  tapNear(x, z) { return this.taps.map((i) => ({ i, d: Math.hypot(HYDRANTS[i][0] - x, HYDRANTS[i][1] - z) })).sort((a, b) => a.d - b.d)[0]; }
  // In front of a hydrant, on the side you come from.
  walkTap(i) { const [x, z] = HYDRANTS[i]; const p = this.world.player.root.position; const d = Math.max(0.01, Math.hypot(p.x - x, p.z - z)); this.world.walkTo(x + ((p.x - x) / d) * 1.3, z + ((p.z - z) / d) * 1.3); }
  press() {
    const f = this.fire; if (!this.play || f?.phase !== 'burn') return; const p = this.world.player.root.position; if (!this.hold()) { this.walkTap(this.tapNear(p.x, p.z).i); return; }
    const i = this.flame(p.x, p.z, REACH); if (i !== null) { this.fling(i); return; } const n = this.flame(p.x, p.z); if (n !== null) { this.want = n; this.world.walkTo(...this.spots[n].at); }
  }
  async fling(i) {
    if (this.t < this.wait || !this.hold() || !this.burning(i)) return; this.wait = this.t + THROW_WAIT; this.used++; this.want = null; const p = this.world.player; const q = this.spots[i]; p.face = Math.atan2(q.x - p.root.position.x, q.z - p.root.position.z); p.work = 0.22; this.splash(p.root.position.x, p.root.position.z, i); this.snd.noise(0, 0.22, { v: 0.2, f: 1500, q: 0.7 }); await this.me.act('fireThrow', i);
  }
  async fill(i) { if (this.filling) return; this.filling = true; const r = await this.me.act('fireFill', i); this.filling = false; if (r.err) { if (!this.play) { this.off = true; this.ui.no(r.err); } return; } this.snd.play('splash'); const [x, z] = HYDRANTS[i]; this.world.burst(V(x, 1.1, z), ['#38b6ff', '#ffffff', '#8fd8ff'], 9, { speed: 1.8, up: 3.4, life: 0.6, size: 0.15 }); }
  // A tap on a flame goes there and throws. A tap on a hydrant or on the street walks there.
  tap(ray) {
    const f = this.fire; const p = this.world.player.root.position; const l = ray.ray; if (!f) return; let best = null; let bd = 1.5; const v = V(0, 0, 0);
    for (let i = 0; i < SLOTS; i++) if (this.burning(i)) { const q = this.spots[i]; const d = l.distanceToPoint(v.set(q.x, q.y + 0.7, q.z)); if (d < bd) { bd = d; best = i; } } for (const i of this.taps) { const d = l.distanceToPoint(v.set(HYDRANTS[i][0], 0.7, HYDRANTS[i][1])); if (d < Math.min(1.1, bd)) { this.walkTap(i); return; } }
    if (best !== null && this.hold()) { const q = this.spots[best].at; if (Math.hypot(q[0] - p.x, q[1] - p.z) < REACH) this.fling(best); else { this.want = best; this.world.walkTo(...q); } return; }
    const g = l.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), v); if (!g) return; this.want = null; const b = PLACES[f.place]; const inside = Math.abs(g.x - b.x) < b.w / 2 + 2 && g.z < b.front + 0.6 && g.z > b.front - 24; this.world.walkTo(g.x, inside ? b.front + 2.1 : g.z);
  }
  // Every frame while you help: fill, throw, and show what comes next.
  step(dt) {
    const f = this.fire; if (!f || !this.play) return; const w = this.world; const p = w.player.root.position; const water = this.hold(); const burn = f.phase === 'burn'; if (Math.hypot(p.x - this.at.x, p.z - this.at.z) > AREA) { this.off = true; this.me.act('fireLeave'); this.stop(); this.ui.toast('fire', '', 'You walked away from the fire.'); return; }
    const t = this.tapNear(p.x, p.z); if (burn && water < BUCKET && t.d < FILL - 0.15 && this.t > this.wait) { this.wait = this.t + 0.25; this.fill(t.i); }
    if (water && burn) { if (this.want !== null && this.burning(this.want)) { const q = this.spots[this.want].at; if (Math.hypot(q[0] - p.x, q[1] - p.z) < Math.min(2, REACH)) { w.player.path = []; w.player.target = null; this.fling(this.want); } } else if (this.play.held && this.t >= this.wait) { const i = this.flame(p.x, p.z, REACH); if (i !== null) this.fling(i); } }
    this.draw(p, water, burn);
  }
  draw(p, water, burn) {
    const f = this.fire; const n = f.flames.filter((v) => v > 0).length; const s = Math.ceil(this.left()); const near = this.flame(p.x, p.z, REACH) !== null; const more = f.ids.length - 1;
    const [t, u] = !burn ? ['The fire crew is here!', 'They do the rest. Well done!'] : [water ? 'Throw water at the flames' : 'Fill your bucket at a hydrant', `${plural(n, 'flame')} left${more ? `, ${more === 1 ? '1 other person is' : `${more} others are`} helping` : ''}`];
    this.bar('fire', `${icon('fire')}<span><b>${t}</b><small>${u}</small></span><em class="num">${burn ? s : ''}</em><button class="btn small ghost" data-g="leave">Leave</button>`, () => this.quit());
    if (this.tools.hidden === burn) this.tools.hidden = !burn; const word = water ? (near ? 'Throw' : 'Go to the fire') : 'Get water'; const key = `${word}${water}`; if (this.word !== key) { this.word = key; const b = this.tools.firstChild; b.classList.toggle('gold', !!water); b.firstChild.innerHTML = `${word}<kbd>E</kbd>`; b.lastChild.innerHTML = each(BUCKET, (i) => `<i class="${i < water ? 'on' : ''}"></i>`).join(''); }
  }

  // ---- what flies through the air ----
  splash(x, z, i) { const q = this.spots?.[i]; if (q) this.shots.push({ x, z, y: Y + 1.1, q, t: 0, end: false, seed: Math.random() * 9 }); }
  puff(x, y, z, size, color, up = 1.5, life = 2.6) { const o = this.puffs[this.nextPuff = (this.nextPuff + 1) % PUFFS]; Object.assign(o, { x, y, z, size, up, life, max: life, vx: (Math.random() - 0.5) * 0.5, vz: 0.15 + Math.random() * 0.4 }); this.smoke.setColorAt(this.nextPuff, TINT.set(color)); this.smoke.instanceColor.needsUpdate = true; }
  drawAir(dt) {
    let n = 0; this.puffs.forEach((o, i) => { if (o.life > 0) { o.life -= dt; o.x += o.vx * dt; o.y += o.up * dt; o.z += o.vz * dt; const u = 1 - o.life / o.max; O.position.set(o.x, o.y, o.z); O.scale.setScalar(Math.max(0.001, o.size * Math.min(1, u * 5) * (0.6 + u * 0.9) * Math.min(1, o.life * 2.2))); n++; } else O.scale.setScalar(0); O.rotation.set(o.x, o.z, 0); O.updateMatrix(); this.smoke.setMatrixAt(i, O.matrix); });
    this.smoke.count = n ? PUFFS : 0; this.smoke.instanceMatrix.needsUpdate = true; O.rotation.set(0, 0, 0);
    let k = 0; const drop = (x, y, z, s, i) => { if (k >= DROPS) return; O.position.set(x, y, z); O.scale.setScalar(s); O.updateMatrix(); this.water.setMatrixAt(k, O.matrix); this.water.setColorAt(k, TINT.set(i % 3 ? '#38b6ff' : '#e6f7ff')); k++; };
    this.shots = this.shots.filter((s) => {
      s.t += dt; const { q } = s; for (let i = 0; i < 16; i++) { const u = (s.t - (i / 16) * 0.2) / FLY; if (u <= 0 || u >= 1) continue; const a = i * 2.4 + s.seed; const w = 0.32 * u; drop(s.x + (q.x - s.x) * u + Math.cos(a) * w, s.y + (q.y + 0.6 - s.y) * u + Math.sin(u * PI) * 1.1 + Math.sin(a) * w, s.z + (q.z - s.z) * u, 0.1 + 0.07 * ((i * 7) % 5) / 5, i); }
      if (s.t > FLY && !s.end) { s.end = true; this.world.burst(V(q.x, q.y + 0.7, q.z + 0.2), ['#38b6ff', '#ffffff', '#8fd8ff'], 7, { speed: 2.4, up: 2.6, life: 0.45, size: 0.15 }); this.puff(q.x, q.y + 0.9, q.z + 0.3, 0.55, '#ffffff', 1.9, 1.1); const v = this.loud(q.x, q.z); if (v > 0.1) this.snd.noise(0, 0.35, { v: 0.17 * v, f: 4200, q: 0.5 }); } return s.t < FLY + 0.22;
    });
    if (this.rain) { const [x, y, z] = this.rain; for (let i = 0; i < 80; i++) { const u = (this.t * 1.7 + i * 0.137) % 1; const a = i * 2.4; const w = 0.5 + u * 2.6; drop(x + Math.cos(a) * w, y - (y - 0.6) * u * u, z + Math.sin(a) * w * 0.5 - u * 2.6, 0.15, i); } }
    this.water.count = k; if (k) { this.water.instanceMatrix.needsUpdate = true; this.water.instanceColor.needsUpdate = true; }
  }

  // ---- the crew ----
  flyIn() { const { x, front, w } = PLACES[this.fire.place]; this.heli = { t: 0, to: V(x, 6.6, front + 3.6), w }; }
  copterFly(dt) {
    const h = this.heli; const { root, rotor, tank } = this.copter; this.rain = null; if (!h) return; h.t += dt; rotor.rotation.y += dt * 26; tank.visible = true; const [a, b, c] = HOME; const far = Math.hypot(h.to.x - a, h.to.z - c); const high = Math.max(h.to.y, 15); const TRIP = 2.6; const u = h.t < CREW - 0.4 ? Math.min(1, h.t / TRIP) : 1 - Math.min(1, (h.t - CREW + 0.4) / 5);
    const e = smooth(u); const side = Math.sin(Math.max(0, h.t - TRIP) * 1.5) * h.w * 0.42; root.position.set(a + (h.to.x - a) * e + side * e, b + (high - b) * Math.min(1, u * 3.4) + (h.to.y - high) * e, c + (h.to.z - c) * e); const going = h.t < CREW - 0.4 ? 1 : -1; const move = u > 0.02 && u < 0.98; if (move) root.rotation.y = Math.atan2((h.to.x - a) * going, (h.to.z - c) * going); root.rotation.x = move ? 0.16 * Math.min(1, far / 40) : 0;
    if (u === 1) this.rain = [root.position.x, root.position.y - 1.6, root.position.z]; const v = this.loud(root.position.x, root.position.z) * 0.2; if (v > 0.01 && (h.chop = (h.chop || 0) - dt) <= 0) { h.chop = 0.11; this.snd.tone(74, 0, 0.07, { v, to: 48 }); }
    if (u <= 0 && h.t > CREW) { this.heli = null; root.position.set(...HOME); root.rotation.set(0, PI / 5, 0); tank.visible = false; }
  }
  // Everybody who helps wears a red helmet and carries a bucket.
  wear() {
    const f = this.fire; const on = new Set(f?.ids || []); for (const [id, q] of this.gear) { const who = id === this.me.id ? this.world.player?.person : this.others.who.get(id)?.person; if (!on.has(id) || q.on !== who) { q.hat.removeFromParent(); q.pail.removeFromParent(); this.gear.delete(id); } }
    for (const id of on) {
      const who = id === this.me.id ? this.world.player?.person : this.others.who.get(id)?.person; if (!who) continue; let q = this.gear.get(id); const wet = (id === this.me.id ? this.hold() : f.hold[id] || 0) > 0; if (!q) { q = { on: who, hat: this.helmet.clone(), pail: new THREE.Group() }; q.empty = this.bucket.clone(); q.full = this.full.clone(); q.pail.add(q.empty, q.full); const { head } = who.userData; q.hat.scale.setScalar(1.14); head.add(q.hat); who.add(q.pail); this.gear.set(id, q); }
      q.full.visible = wet; q.empty.visible = !wet; const run = id === this.me.id ? this.world.player.speed : this.others.who.get(id).v; q.pail.position.set(0.5, 0.42 + Math.sin(this.t * 11) * 0.03 * Math.min(1, run / 3), 0.16);
    }
  }

  update(dt) {
    const f = this.fire; const c = this.world.focus; if (this.warm > 0) { this.warm -= 1; this.arrows.forEach((m) => { m.visible = true; m.position.set(0, -9, 0); }); this.ring.position.set(0, -9, 0); this.glow.position.set(0, -20, 0); return; }
    this.copter.root.visible = this.heli ? true : Math.hypot(c.x - STATION.x, c.z - STATION.z) < 120; this.copterFly(dt); this.wear(); const close = this.at && Math.hypot(c.x - this.at.x, c.z - this.at.z) < 110; const any = close && (f || this.size.some((s) => s > 0.02) || this.puffs.some((p) => p.life > 0) || this.shots.length || this.rain); this.live.visible = !!any; this.outs = (this.outs || []).filter((o) => { if (this.t < o.t) return true; const q = this.spots?.[o.i]; if (q && close) { for (let i = 0; i < 3; i++) this.puff(q.x + (i - 1) * 0.4, q.y + 0.6 + i * 0.3, q.z + 0.3, 0.8, '#ffffff', 2.2, 1.4); if (this.play) this.snd.play('coin'); } return false; });
    if (!any) { this.sign.hidden = true; return; } let sum = 0; let mid = 0; let nO = 0; let nC = 0; const t = this.t;
    for (let i = 0; i < SLOTS; i++) {
      const v = f?.flames[i] || 0; const want = v ? 0.5 + 0.75 * Math.sqrt(v / HOTTEST) : 0; this.size[i] += (want - this.size[i]) * Math.min(1, dt * (want < this.size[i] ? 7 : 2.4)); const s = this.size[i]; if (s < 0.03) continue; const q = this.spots[i]; sum += s; mid += q.y * s; const big = s * 1.32;
      for (let j = 0; j < 3; j++) { const beat = Math.sin(t * (8.5 + j * 1.7) + i * 2.1 + j * 2) * 0.5 + Math.sin(t * 13.7 + i + j * 4) * 0.5; const side = (j - 1) * 0.42 * big; O.position.set(q.x + side, q.y - 0.05, q.z + (j === 1 ? 0 : -0.1)); O.rotation.set(0, i + j * 2, Math.sin(t * 5.2 + i * 1.3 + j) * 0.09 - (j - 1) * 0.15); O.scale.set(big * (j === 1 ? 1 : 0.72), big * (j === 1 ? 1.12 : 0.74) * (1 + beat * 0.16), big * (j === 1 ? 1 : 0.72)); O.updateMatrix(); this.outer.setMatrixAt(nO++, O.matrix); }
      O.position.set(q.x, q.y - 0.02, q.z + 0.27 * big); O.rotation.set(0, i, Math.sin(t * 7 + i) * 0.08); O.scale.set(big * 0.62, big * 0.66 * (1 + Math.sin(t * 15 + i * 3) * 0.14), big * 0.62); O.updateMatrix(); this.core.setMatrixAt(nC++, O.matrix);
      if (Math.random() < dt * 0.8 * s) this.puff(q.x + (Math.random() - 0.5) * 0.7, q.y + big * 1.5, q.z - 0.25, 0.4 + s * 0.32, ['#4a4f63', '#5b6178', '#6d748c'][i % 3], 2, 2.9); if (Math.random() < dt * 0.7) this.world.burst(V(q.x, q.y + 0.9, q.z + 0.3), ['#ffc83d', '#ff8a1c'], 1, { speed: 0.9, up: 3.4, life: 1, size: 0.09, gravity: -0.4 });
    }
    O.rotation.set(0, 0, 0); this.outer.count = nO; this.core.count = nC; this.outer.instanceMatrix.needsUpdate = this.core.instanceMatrix.needsUpdate = true; this.drawAir(dt);
    const b = this.spots && f ? PLACES[f.place] : null; this.glow.visible = sum > 0.05; if (sum > 0.05) { if (b) this.glowAt = [b.x, b.front + 1.75, b.w, b.h]; const [x, z, w, h] = this.glowAt; this.glow.position.set(x, 0.6 + mid / sum, z); this.glow.scale.set(w + 7, h + 6, 1); this.glow.material.opacity = Math.min(0.36, sum * 0.045) * (0.9 + Math.sin(t * 9) * 0.1); }
    if (f && Math.random() < dt * 7) { const v = this.loud(this.at.x, this.at.z) * 0.09 * Math.min(1, sum / 4); if (v > 0.01) this.snd.noise(0, 0.03 + Math.random() * 0.05, { v, f: 900 + Math.random() * 2600, q: 1.4 }); }
    this.hints(dt);
  }
  // The ring and the arrows show where to go next. Whoever walks by sees where to get a bucket.
  hints(dt) {
    const f = this.fire; const w = this.world; const p = w.player?.root.position; const burn = f?.phase === 'burn' && p; const [a, b] = this.arrows; a.visible = b.visible = this.ring.visible = false; this.sign.hidden = true; if (!burn) return; const bob = Math.sin(this.t * 5) * 0.2; const d = Math.hypot(p.x - this.at.x, p.z - this.at.z); const put = (m, x, y, z) => { m.visible = true; m.position.set(x, y + bob, z); m.rotation.y = this.t * 2; };
    if (this.play) {
      const water = this.hold(); const next = water ? this.want ?? this.flame(p.x, p.z) : null; if (next !== null && this.burning(next)) { const q = this.spots[next]; put(a, q.x, q.y + 2.6 * (0.6 + this.size[next] * 0.6), q.z + 0.4); if (Math.hypot(q.at[0] - p.x, q.at[1] - p.z) > REACH) { this.ring.visible = true; this.ring.position.set(q.at[0], Y + 0.08, q.at[1]); } } else if (!water) this.taps.forEach((i, n) => { const [x, z] = HYDRANTS[i]; put(this.arrows[n], x, 2.5, z); if (this.tapNear(p.x, p.z).i === i) { this.ring.visible = true; this.ring.position.set(x, Y + 0.08, z); } });
      this.ring.scale.setScalar(1 + Math.sin(this.t * 6) * 0.06); return;
    }
    const can = this.hooks.canMeet(); if (!can) return; if (d < 45) this.taps.forEach((i, n) => put(this.arrows[n], HYDRANTS[i][0], 2.5, HYDRANTS[i][1]));
    const q = d < 70 && this.project(V(this.at.x, PLACES[f.place].h + 6, PLACES[f.place].front)); if (q) { const html = `Fire at ${esc(f.name)}!<small>Get a bucket at a red hydrant</small>`; if (this.said !== html) { this.said = html; this.sign.firstChild.innerHTML = html; } this.sign.hidden = false; this.sign.style.transform = `translate(${q[0].toFixed(1)}px,${Math.max(innerWidth < innerHeight ? 300 : 142, q[1]).toFixed(1)}px)`; }
    // Stop at a hydrant and you have a bucket. After Leave you have to walk away first.
    const n = this.tapNear(p.x, p.z); if (this.off && n.d > 5) this.off = false; const stand = !this.off && !this.ui.open && !w.player.target && n.d < FILL && (w.player.speed || 0) < 0.5; this.still = stand ? this.still + dt : 0; if (this.still > 0.35) { this.still = 0; this.join(n.i); }
  }
  join(i) { if (this.me.city && !this.play) this.fill(i); }

  // ---- the rest of the city ----
  near(x, z) {
    if (this.play) return null; const f = this.fire; if (f?.phase === 'burn') { const n = this.tapNear(x, z); if (n.d < 2.6) return { d: Math.min(n.d, 0.9), first: true, id: 'fire', label: 'Grab a bucket', go: () => this.join(n.i) }; }
    const d = Math.hypot(STATION.at[0] - x, STATION.at[1] - z); return d < 3 ? { d, id: 'station', label: 'Look at the fire station', go: () => this.about() } : null;
  }
  hit(ray) {
    const f = this.fire; let best = null; const box = this.box ||= new THREE.Box3(); const v = V(0, 0, 0); const see = (id, at, x, z, w, h, d) => { box.min.set(x - w / 2, 0, z - d / 2); box.max.set(x + w / 2, h, z + d / 2); const p = ray.ray.intersectBox(box, v); const q = p && p.distanceTo(ray.ray.origin); if (p && (!best || q < best.d)) best = { d: q, id, at }; };
    if (f?.phase === 'burn') { for (const i of this.taps) { const [x, z] = HYDRANTS[i]; see('fire', [x, z + 1.3], x, z, 1.2, 1.7, 1.2); } const b = PLACES[f.place]; const p = this.world.player?.root.position; if (p) { const [x, z] = HYDRANTS[this.tapNear(p.x, p.z).i]; see('fire', [x, z + 1.3], b.x, b.front + 0.6, b.w + 1, b.h + 2, 2.4); } } see('station', STATION.at, STATION.x, STATION.z - 16, 18, 8, 10); return best;
  }
  spot(id) { return id === 'fire' && this.fire ? placeAt(this.fire.place) : id === 'station' ? STATION.at : null; }
  pins() { const f = this.fire; const s = { view: 'work', id: 'station', x: STATION.x, z: STATION.z - 11, at: STATION.at, icon: 'fire', text: 'Fire station', name: 'Fire station', note: `${plural(this.total, 'fire')} put out in this city` }; if (!f) return [s]; const at = placeAt(f.place); return [{ view: PLACES[f.place].front < -40 ? 'work' : 'city', id: 'fire', x: at[0], z: at[1], at, icon: 'fire', text: 'Fire!', name: `Fire at ${esc(f.name)}`, note: f.phase === 'burn' ? 'Get a bucket at a red hydrant and help' : 'The fire crew is there' }, s]; }
  games() { const f = this.fire; return f?.phase === 'burn' ? [{ pic: 'event-fire', name: `Fire at ${esc(f.name)}`, note: f.ids.length ? `${f.ids.length === 1 ? '1 person is' : `${f.ids.length} people are`} helping. Everybody who helps is paid` : 'Nobody is there yet. Help and get paid', hot: true, at: placeAt(f.place), where: 'Right now' }] : []; }
  about() { const { ui } = this; const f = this.fire; ui.show(`<header>${ui.img('event-fire')}<div><h2>Fire station</h2><p>${plural(this.total, 'fire')} put out in this city so far.</p></div></header><div class="stack"><p>Now and then a building in the city catches fire. Everybody can help.</p><ul class="list box"><li>${icon('fire')}<span class="grow">Get a bucket of water at a red hydrant next to the fire.</span></li><li>${icon('target')}<span class="grow">Run to the flames and throw. Then get more water.</span></li><li>${icon('coin')}<span class="grow">When it is out, everybody who helped is paid. The more you do, the more you get, up to ${fmt(this.most())}.</span></li></ul><p>If nobody comes, the fire crew does it. The company loses nothing.</p>${f ? '<button class="btn gold wide" data-a="go">Go to the fire</button>' : '<button class="btn wide" data-a="ok">Good to know</button>'}</div>`, { go: () => { ui.close(); if (this.fire) this.hooks.busTo(...placeAt(this.fire.place)); }, ok: () => ui.close() }); }
  most() { return nice(JOB_PAY[this.me.topRank()] * REWARD.most); }
  solid() { return [this.root]; }
  secret() { return [this.live, ...[...this.gear.values()].flatMap((q) => [q.hat, q.pail])]; }
}
