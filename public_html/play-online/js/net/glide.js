// Gliding from the city tower as you see it: the stand, the rings in the sky, flying, and getting back on your feet.
import { Timed } from './clock.js';
import * as THREE from 'three';
import { Kit, sign, free } from '../kit.js';
import { icon, esc, plural } from '../ui.js';
import { posePerson } from '../models.js';
import { onIsle, atSea, onDock, onPier } from './sea-rules.js';
import { makeGlider, poseGlide, standUp } from './glider.js';
import { GLIDER, ROUTES, RING, SKY, LIFT, START_SPEED, TARGET, FLIGHT_MAX, layFlight, fly, boost, through } from './glide-rules.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z); const turnTo = (a) => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; }; const ease = (k, dt) => 1 - Math.exp(-k * dt);
const READY = 1.1; const RUN_OUT = 0.9; const GOLD = '#ffc83d'; const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }); const dark = (on) => document.querySelector('#fade').classList.toggle('on', on);

// The rings and the target of one flight. Only whoever flies sees them.
class Sky {
  constructor(world, flight) {
    this.root = new THREE.Group(); this.w = world; world.scene.add(this.root); const geo = new THREE.TorusGeometry(RING, 0.17, 8, 44); const mat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
    this.rings = flight.rings.map((r) => { const m = new THREE.Mesh(geo, mat('#f2ae2b')); m.position.set(r.x, r.y, r.z); m.rotation.y = r.f; this.root.add(m); return { m, state: 'wait', t: 0 }; });
    const g = this.target = new THREE.Group(); g.position.set(flight.target.x, world.groundY(flight.target.x, flight.target.z) + 0.07, flight.target.z); const flat = (a, b, color, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 48).rotateX(-PI / 2), mat(color, o)); m.renderOrder = 2; g.add(m); return m; }; const [[a], [b], [c]] = TARGET;
    flat(b, c, '#ffffff', 0.4); flat(c - 0.5, c, '#ff5d47', 0.95); flat(a, b, '#ff5d47', 0.62); flat(0, a, GOLD, 0.95); this.beam = new THREE.Mesh(new THREE.CylinderGeometry(1, a, 46, 20, 1, true).translate(0, 23, 0), mat(GOLD, 0.24)); this.beam.material.side = THREE.DoubleSide; this.beam.material.forceSinglePass = true; g.add(this.beam); this.root.add(g);
  }
  done(i, how) { const q = this.rings[i]; q.state = how; q.t = 0; if (how === 'miss') { q.m.material.color.set('#aab4c8'); q.m.material.transparent = true; } }
  update(dt, next, t, far) {
    this.rings.forEach((q, i) => {
      q.t += dt; if (q.state === 'hit') { const k = q.t / 0.45; q.m.scale.setScalar(1 + k * 0.8); q.m.material.transparent = true; q.m.material.opacity = Math.max(0, 1 - k); q.m.visible = k < 1; return; }
      if (q.state === 'miss') { q.m.material.opacity = Math.max(0, 0.7 - q.t); q.m.visible = q.t < 0.7; return; } const now = i === next; q.m.scale.setScalar(now ? 1.05 + Math.sin(t * 6) * 0.05 : 1); q.m.material.color.set(now ? '#ffdf6b' : '#f2ae2b');
    });
    this.beam.material.opacity = (0.2 + Math.sin(t * 3) * 0.06) * Math.max(0, Math.min(1, (far - 6) / 14));
  }
  free() { free(this.root); }
}

// One flight, from the edge of the roof until you stand on the ground again.
class Flight {
  constructor(glide, flight) { Object.assign(this, { g: glide, flight, inWorld: true, w: glide.world, scene: glide.world.scene, camera: glide.world.camera, phase: 'ready', t: 0, clock: 0, next: 0, hits: 0, lie: 0, look: 0, blow: 0, over: 0.5 }); }
  start() {
    const { w, flight } = this; const p = w.player; this.keep = { dist: w.dist, pitch: w.pitch, yaw: w.yaw, far: w.scene.fog.far, fov: w.camera.fov }; w.foot = 6.6; w.boostT = 0; w.setRide(); p.path = []; p.target = null; p.v.set(0, 0, 0); if (w.pet) w.pet.m.visible = false;
    this.s = { ...flight.from, f: flight.f, v: START_SPEED, g: 0, roll: 0, up: 0 }; this.wing = makeGlider(); this.wing.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow; }); this.sky = new Sky(w, flight); this.turn = flight.f; w.dist = innerWidth < innerHeight ? 13.5 : 9.4; w.pitch = 0.42; this.yaw = w.yaw = flight.f + PI; w.scene.fog.far = 330; w.fly = (dt, mv) => this.move(dt, mv); w.cine = (dt) => this.film(dt); this.cut = true; this.put();
  }
  put() { const { s } = this; const p = this.w.player; p.root.position.set(s.x, s.y, s.z); this.at = { x: s.x, z: s.z }; p.face = s.f; p.root.rotation.y = s.f; p.v.set(0, 0, 0); if (this.wing.parent !== p.root) p.root.add(this.wing); }
  floor() { const { s } = this; return this.w.groundY(s.x, s.z); }

  move(dt, mv) {
    const { w, s, g } = this; const p = w.player; const { position } = p.root; this.t += dt; if (Math.hypot(position.x - this.at.x, position.z - this.at.z) > 6) { g.away(); return; } // somebody brought you to another place
    if (this.phase === 'ready') { if (this.t > READY) { this.phase = 'fly'; this.t = 0; s.lift = LIFT; g.snd.noise(0, 0.9, { v: 0.3, f: 700, q: 0.6 }); g.snd.play('jump'); } } else if (this.phase === 'fly') {
      // The wind under the wing carries you up from the roof, before you have to steer.
      if (s.lift > 0) { const up = Math.min(s.lift, dt * (3 + s.lift * 2.6)); s.lift = s.lift < 0.05 ? 0 : s.lift - up; s.y += up; }
      const was = { ...s }; fly(s, this.t < 0.6 ? { x: 0, y: 0 } : mv, dt); s.x = Math.max(SKY.x0, Math.min(SKY.x1, s.x)); s.z = Math.max(SKY.z0, Math.min(SKY.z1, s.z)); s.y = Math.min(58, s.y); this.bump(); this.ringsPassed(was); this.wind(dt); if (s.y <= this.floor() + 0.03) this.touch();
    } else {
      // A few steps to a stop, around whatever stands there.
      s.v *= 1 - ease(3.4, dt); if (!this.splash) { s.x += Math.sin(s.f) * s.v * dt; s.z += Math.cos(s.f) * s.v * dt; w.collide(s, 0.5); s.y += (this.floor() - s.y) * ease(14, dt); if (this.t > RUN_OUT) this.stood = true; }
    }
    this.put(); const low = this.phase === 'fly' ? Math.min(1, Math.max(0, (s.y - this.floor() - 0.5) / 2.2)) : 0; this.lie += ((this.phase === 'fly' && this.t > 0.15 ? low : 0) - this.lie) * ease(this.phase === 'land' ? 9 : 5, dt); p.air = this.phase === 'land' ? null : s.y; p.speed = this.phase === 'ready' ? 0 : s.v; p.jump.y = s.y;
    posePerson(p.person, w.t, this.phase === 'land' ? s.v : 0, 'walk'); poseGlide(p.root, p.person, this.wing, { lie: this.lie, roll: s.roll, nod: -s.g, t: w.t }); if (this.phase === 'ready') this.wing.scale.x = Math.max(0.12, Math.min(1, (this.t - 0.25) * 2.2)); else this.wing.scale.x = this.phase === 'land' ? Math.max(0.05, 1 - Math.max(0, this.t - 0.35) * 2.4) : 1;
  }
  // Houses are in the way. You slide along a wall and skim over a roof, so nobody ends up inside or on top.
  bump() {
    const { w, s } = this; for (const list of [w.walls, w.more?.walls || []]) for (const [a, h, b, c, d] of list) {
      const x0 = Math.min(a, c) - 0.7; const x1 = Math.max(a, c) + 0.7; const z0 = Math.min(b, d) - 0.7; const z1 = Math.max(b, d) + 0.7; if (s.x <= x0 || s.x >= x1 || s.z <= z0 || s.z >= z1 || s.y >= h + 0.5) continue;
      if (s.y > h - 1.3) { s.y += Math.min(h + 0.5 - s.y, 0.35); s.g = Math.max(0.02, s.g); continue; } const l = [s.x - x0, x1 - s.x, s.z - z0, z1 - s.z]; const m = Math.min(...l); const i = l.indexOf(m); if (i === 0) s.x = x0; else if (i === 1) s.x = x1; else if (i === 2) s.z = z0; else s.z = z1; s.v = Math.max(5, s.v * 0.985);
    }
    if (s.y < 2.2 && !atSea(s.x, s.z)) w.collide(s, 0.6);
  }
  ringsPassed(was) {
    const { rings } = this.flight; for (let i = this.next; i < rings.length; i++) {
      const how = through(rings[i], was, this.s); if (!how || (how === 'miss' && i !== this.next)) continue; for (let k = this.next; k < i; k++) this.sky.done(k, 'miss'); this.sky.done(i, how); this.next = i + 1; if (how === 'miss') { this.row = 0; return; }
      const r = rings[i]; boost(this.s); this.hits++; this.row = (this.row || 0) + 1; const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26][Math.min(11, this.row - 1)] / 12); this.g.snd.tone(f, 0, 0.16, { v: 0.24 }); this.g.snd.tone(f * 1.5, 0.07, 0.24, { v: 0.2 }); this.w.burst(V(r.x, r.y, r.z), [GOLD, '#ffffff', '#ffe27a'], 18, { speed: 5, up: 3, life: 0.7, size: 0.16, gravity: 5 }); this.g.me.act('glideRing', i); return;
    }
  }
  wind(dt) { this.blow -= dt; if (this.blow > 0) return; this.blow = 0.28; const v = Math.max(0, (this.s.v - 7) / 11); this.g.snd.noise(0, 0.5, { v: 0.02 + v * 0.07, f: 500 + v * 900, q: 0.5 }); }
  touch() {
    const { s, w, g } = this; this.phase = 'land'; this.t = 0; this.s.roll = 0; const wet = atSea(s.x, s.z); const away = wet || onIsle(s.x, s.z, 3); this.result = g.me.act('glideLand', Math.round(s.x * 100) / 100, Math.round(s.z * 100) / 100); s.y = Math.max(s.y, this.floor());
    if (wet) { g.snd.play('splash'); w.burst(V(s.x, 0, s.z), ['#ffffff', '#bfeaff', '#7fd4f5'], 40, { speed: 5, up: 8, life: 1, size: 0.22 }); w.player.root.visible = false; } else { g.snd.noise(0, 0.25, { v: 0.2, f: 500 }); w.burst(V(s.x, 0.2, s.z), ['#efe6d6', '#ffffff'], 12, { speed: 3, up: 2, life: 0.5, size: 0.14 }); } if (away) this.splash = true; g.landed(this, away);
  }

  // Behind the glider, looking where it goes. You can still look around, and after a moment it looks ahead again.
  film(dt) {
    const { w, s } = this; const drag = turnTo(w.yaw - this.yaw); if (Math.abs(drag) > 1e-4) { this.look = turnTo(this.look + drag); this.idle = 0; } this.idle = (this.idle || 0) + dt; if (this.idle > 1.2) this.look *= 1 - ease(2.5, dt); this.turn += turnTo(s.f - this.turn) * (this.cut ? 1 : ease(3.6, dt)); this.yaw = w.yaw = this.turn + PI + this.look;
    this.over += ((this.phase === 'ready' ? 0.5 : 0) - this.over) * ease(1.6, dt); /* on the roof you look over the golden sign */ const c = w.camera; const head = V(s.x, s.y + 1.3, s.z); const tilt = Math.min(1.3, w.pitch + this.over); const flat = Math.cos(tilt) * w.dist; const goal = V(head.x + Math.sin(w.yaw) * flat, head.y + Math.sin(tilt) * w.dist, head.z + Math.cos(w.yaw) * flat); w.focus.copy(head); goal.sub(head).multiplyScalar(w.clearView(goal)).add(head); goal.y = Math.max(1, goal.y); const from = this.last || head; c.position.x += s.x - from.x; c.position.y += (s.y + 1.3 - from.y) * 0.8; c.position.z += s.z - from.z; c.position.lerp(goal, this.cut ? 1 : ease(5, dt)); this.last = head; this.cut = false;
    const ahead = 7 * Math.max(0, Math.cos(this.look)); c.lookAt(s.x + Math.sin(s.f) * ahead, s.y + 0.5 - ahead * 0.12, s.z + Math.cos(s.f) * ahead); const fov = (innerWidth < innerHeight ? 54 : 42) + Math.max(0, s.v - 8) * (this.phase === 'fly' ? 1.1 : 0); if (Math.abs(c.fov - fov) > 0.05) { c.fov += (fov - c.fov) * ease(3, dt); c.updateProjectionMatrix(); }
    const reach = Math.min(14, s.y * 0.7); w.focus.set(s.x + Math.sin(s.f) * reach, 1.6, s.z + Math.cos(s.f) * reach); // shadows and people are drawn around this point on the ground
  }
  key() {}
  update(dt, mv) {
    const { w, g, s } = this; this.clock += dt; if (w.pet) w.pet.m.visible = false; w.update(dt, mv, false, null); if (g.play !== this) return; w.scene.fog.near = Math.max(w.scene.fog.near, 110); this.sky.update(dt, this.next, w.t, Math.hypot(s.x - this.flight.target.x, s.z - this.flight.target.z));
    // When the next ring is not in front of you, an arrow shows the way to it.
    const to = this.flight.rings[this.next] || this.flight.target; const a = Math.atan2(to.x - s.x, to.z - s.z); if (this.phase === 'fly' && Math.abs(turnTo(a - s.f)) > 0.5) { w.arrow.visible = true; w.arrow.position.set(s.x + Math.sin(a) * 2.2, s.y + 2.7, s.z + Math.cos(a) * 2.2); w.arrow.rotation.y = a; w.arrow.scale.setScalar(1.35); }
    g.draw(); if (this.clock > FLIGHT_MAX) g.quit();
  }
  stop() {
    const { w } = this; const p = w.player; w.fly = null; w.cine = null; w.foot = 0; w.snap = true; w.dist = this.keep.dist; w.pitch = this.keep.pitch; w.scene.fog.far = this.keep.far; w.camera.fov = innerWidth < innerHeight ? 54 : 42; w.camera.updateProjectionMatrix(); w.arrow.scale.setScalar(1); free(this.wing); this.sky.free();
    if (p) { standUp(p.root, p.person); p.root.visible = true; p.air = null; p.v.set(0, 0, 0); p.speed = 0; Object.assign(p.jump, { vy: 0, up: false }); } if (w.pet) w.pet.m.visible = true; w.setRide();
  }
}

export class Glide extends Timed {
  constructor(ctx) {
    super(); Object.assign(this, ctx); this.name = 'glide'; this.data = { route: 0, left: 0, best: {} }; this.play = null; this.hooks.glide = () => this.go();
    const g = this.root = new THREE.Group(); const k = new Kit(); const w = '#8a5a33'; k.box(1.5, 0.14, 1.1, '#cfd6e2', 0, 0, 0, { round: 0.05 }); for (const s of [-1, 1]) k.box(0.12, 2.3, 0.12, w, s * 0.58, 0.1, -0.1); k.box(1.36, 0.1, 0.1, w, 0, 2.3, -0.1); g.add(k.build()); this.show = makeGlider(); this.show.scale.setScalar(0.52); this.show.position.set(0, 2.72, 0); this.show.rotation.x = 0.16; g.add(this.show); const s = sign('GLIDER', { w: 1.3, h: 0.4, bg: '#1b2747', fg: '#ffffff' }); s.position.set(0, 1.55, 0); g.add(s);
    g.position.set(GLIDER.x, 0.14, GLIDER.z); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.world.scene.add(g); this.world.solid('glide', { rounds: [[GLIDER.x, GLIDER.z, 0.8]] });
  }
  set(data) { this.data = data; }
  to() { return ROUTES[this.data.route].to; }
  near(x, z) { const d = Math.hypot(x - GLIDER.at[0], z - GLIDER.at[1]); return d < 2.4 ? { d, id: 'glide', label: `Glide to ${this.to()}`, go: () => this.go() } : null; }

  async go() {
    if (this.play || this.asked || !this.world.player || !this.hooks.canMeet()) return; this.asked = true; const r = await this.me.act('glideStart'); if (r.err) { this.asked = false; this.ui.no(r.err); return; } if (this.ui.open) this.ui.close();
    dark(true); await wait(380); dark(false); this.asked = false; if (!this.world.player || !this.hooks.canMeet()) { this.me.act('glideEnd'); return; } this.play = new Flight(this, layFlight(r.route, r.floors)); this.hooks.enter(this.play); this.play.start();
  }
  // The flight is over: you walk on from where you are, or from the closest place where you can stand.
  end(at, travel) { const p = this.play; if (!p) return; const { x, z } = p.s; this.play = null; this.hooks.leave(); p.stop(); this.bar('glide', ''); if (travel) this.hooks.jump(...at); else { const [a, b] = this.stand(x, z, p.flight.target); this.world.player.root.position.set(a, this.world.groundY(a, b), b); if (this.world.pet) this.world.pet.m.position.set(a - 1, 0.14, b + 0.5); } }
  // A place where you can walk away from, near x, z. A yard with a fence all around it would be a trap.
  stand(x, z, target) {
    if ((onDock(x, z) || onPier(x, z)) && z > 31) return [x, z]; const w = this.world; w.route(0, 0); const { paths } = w; const ok = (a, b) => { const l = paths.find(a, b, ...GLIDER.at).at(-1); return Math.hypot(l[0] - GLIDER.at[0], l[1] - GLIDER.at[1]) < 3; }; const [i, j] = paths.cell(x, z); if (paths.cost[j * paths.w + i] && ok(x, z)) return [x, z];
    const k = paths.free(x, Math.min(32, z)); const q = k < 0 ? null : paths.at(k); return q && ok(...q) ? q : [target.x, target.z];
  }
  async landed(p, away) {
    const r = await p.result; const until = performance.now() + (away ? 700 : 2500); while (this.play === p && !p.stood && performance.now() < until) await wait(40); if (this.play !== p) return;
    if (away) { dark(true); await wait(420); if (this.play !== p) { dark(false); return; } this.end(this.stand(Math.max(-140, Math.min(130, p.s.x)), 31, p.flight.target), true); dark(false); } else this.end(); if (r.err) return;
    const good = r.pts > 0; this.snd.play(r.best ? 'big' : good ? 'win' : 'message'); if (r.best) this.hooks.cheer(); const say = [`${r.hits} of ${r.n} rings.`, r.spot, r.tickets ? `You get ${plural(r.tickets, 'ticket')}.` : 'Fly through the golden rings for tickets.'].filter(Boolean).join(' ');
    this.ui.toast(r.best ? 'trophy' : 'star', r.best ? `New city record: ${r.pts} points!` : good ? `${plural(r.pts, 'point')} in ${r.s.toFixed(0)} seconds` : p.splash ? 'Splash!' : 'Safely down', say, { label: 'Fly again', go: () => { if (!this.hooks.canMeet() || this.ui.open) return false; this.hooks.busTo(...GLIDER.at); return true; } });
  }
  quit() { if (!this.play) return; this.me.act('glideEnd'); this.end(GLIDER.at, true); }
  away() { const { x, z } = this.world.player.root.position; this.me.act('glideEnd'); this.end([x, z], true); }
  drop() { if (this.play) this.end(GLIDER.at, true); }
  tied() { return this.play ? 'Land first.' : null; }
  draw() {
    const p = this.play; const n = p.flight.rings.length; const touch = document.body.classList.contains('touch'); const last = p.next >= n;
    const tip = p.phase === 'ready' ? (touch ? 'Stick forward dives, back floats' : '<kbd>A</kbd> <kbd>D</kbd> steer, <kbd>W</kbd> dives, <kbd>S</kbd> floats') : p.phase === 'land' ? (p.splash ? 'Splash!' : 'Safely down') : last ? 'Land on the target for extra points' : p.clock < 7 ? (touch ? 'Forward dives, back floats' : '<kbd>W</kbd> dives, <kbd>S</kbd> floats') : `${plural(p.hits, 'ring')} so far`;
    this.bar('glide', `${icon('star')}<span><b>${innerWidth < 500 ? 'To' : 'Gliding to'} ${this.toOf(p)}</b><small>${tip}</small></span><em class="num" style="white-space: nowrap">${last ? p.hits : p.next + 1}/${n}</em><button class="btn small ghost" data-g="stop">Stop</button>`, () => this.quit());
  }
  toOf(p) { return ROUTES[p.flight.route].to; }
  update() { const f = this.world.focus; this.root.visible = Math.hypot(f.x - GLIDER.x, f.z - GLIDER.z) < 100; this.show.rotation.z = Math.sin(this.world.t * 1.3) * 0.07; }
  record() { const b = this.data.best; const l = Object.keys(b).filter((k) => k.startsWith(ROUTES[this.data.route].id)).map((k) => b[k]).sort((p, q) => q.pts - p.pts); return l[0] ? `Record: ${l[0].pts} points by ${esc(l[0].name)}` : 'Fly through the golden rings'; }
  pins() { return [{ view: 'city', id: 'glider', x: GLIDER.x, z: GLIDER.z, at: GLIDER.at, icon: 'star', name: 'Glider', note: `The wind blows to ${this.to()} now`, find: 'glide fly flying wing jump tower sky rings hang glider' }]; }
  games() { return [{ pic: 'glider', name: 'Glide from the tower', note: `The wind blows to ${this.to()}. ${this.record()}`, hot: false, at: GLIDER.at, where: 'Downtown' }]; }
}
