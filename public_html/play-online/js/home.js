// Your room at the top of the tower: drag things around, turn them, repaint, and watch it grow with you.
import * as THREE from 'three';
import { stage, Bits, V } from './jobs.js';
import { Kit, free } from './kit.js';
import { makeFurniture } from './furniture.js';
import { posePerson } from './models.js';
import { makePlayer } from './people.js';
import { makePet, posePet } from './pets.js';
import { FURNITURE, WALLS, FLOORINGS } from './content.js';

export class Home {
  constructor(ctx) { Object.assign(this, ctx); this.scene = stage('#8fc8f5', { size: 12, from: [7, 13, 9], sun: 2.6, hemi: 1.7 }); this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120); this.shell = new THREE.Group(); this.things = new THREE.Group(); this.scene.add(this.shell, this.things); this.bits = new Bits(this.scene, 80); this.pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#22c58b', transparent: true, opacity: 0.45, depthWrite: false })); this.pad.position.y = 0.04; this.pad.visible = false; this.scene.add(this.pad); this.yaw = 0.72; this.t = 0; }
  // What is being arranged, and where. The garden uses the same tools with its own answers.
  get list() { return this.game.s.home.items; }
  fits(it, skip) { return this.game.fits(it, skip); }
  get full() { return 'Put something away first. A bigger house has a bigger room.'; }
  model(it) { return it.id; }
  mine(id) { return !FURNITURE[id].out; }
  measure() { this.n = this.m = this.game.roomSize(); }
  frame(tall) { return { dist: tall ? Math.max(this.n * 3.5 + 5, (this.n * 2.45 + 1.3) * (innerHeight / innerWidth)) : this.n * 1.9 + 5, /* on a narrow phone every corner has to be in view */ y: 0.62, look: tall ? -0.6 : -0.5 }; }
  start(done) {
    this.done = done; this.sel = null; this.drag = null; const s = this.game.s; this.measure(); this.el.hidden = false; this.el.className = 'job-home'; this.el.innerHTML = '<div class="job-top"><button class="btn small ghost" data-h="leave">Back to the street</button><div class="job-stats num"></div></div><div class="job-tray homebar"></div>'; this.bar = this.el.querySelector('.homebar'); this.statEl = this.el.querySelector('.job-stats');
    this.el.onclick = (e) => { const b = e.target.closest('[data-h]'); if (!b || b.disabled) return; this.snd.play('tap'); this[`h_${b.dataset.h}`](b.dataset.v); }; this.el.onpointerdown = (e) => { this.snd.wake(); if (!e.target.closest('.homebar, .job-top')) this.down(e); }; this.el.onpointermove = (e) => this.move(e); this.el.onpointerup = this.el.onpointercancel = (e) => this.up(e);
    this.people(); this.build(); this.fill(); this.stand(); this.draw();
  }
  people() { const { s } = this.game; this.me = makePlayer({ ...s.player.look, shoes: s.gold ? '#ffc83d' : s.player.look.shoes || '#ffffff', extras: Object.values(s.wear) }); this.scene.add(this.me); this.pet = s.pet ? makePet(s.pet) : null; if (this.pet) this.scene.add(this.pet); }
  empty() { free(this.me); if (this.pet) free(this.pet); }
  build() {
    [...this.shell.children].forEach(free); const n = this.n; const s = this.game.s.home; const k = new Kit(); const fl = FLOORINGS[s.floor]; const wall = WALLS[s.wall]; const h = 3.6; const c = new THREE.Color(fl); const dark = c.clone().multiplyScalar(0.92).getStyle();
    k.box(n + 0.4, 0.5, n + 0.4, '#ffffff', 0, -0.62, 0); for (let i = 0; i < n * 2; i++) k.box(0.48, 0.12, n, i % 2 ? fl : dark, -n / 2 + 0.25 + i * 0.5, -0.12, 0); k.box(n + 0.4, h, 0.2, wall, 0, -0.12, -n / 2 - 0.1); k.box(0.2, h, n + 0.4, new THREE.Color(wall).multiplyScalar(0.95).getStyle(), -n / 2 - 0.1, -0.12, 0); k.box(n, 0.22, 0.08, '#ffffff', 0, 0, -n / 2 + 0.04); k.box(0.08, 0.22, n, '#ffffff', -n / 2 + 0.04, 0, 0);
    const win = (x, z, side) => { const a = side ? [0.1, 1.5, 2.2] : [2.2, 1.5, 0.1]; k.box(a[0] + (side ? 0 : 0.25), 1.75, a[2] + (side ? 0.25 : 0), '#ffffff', x, 1.18, z); k.box(a[0] + (side ? 0.06 : 0), a[1], a[2] + (side ? 0 : 0.06), '#9fdcff', x, 1.3, z, { g: 'shiny' }); k.box(side ? 0.2 : 0.08, 1.5, side ? 0.08 : 0.2, '#ffffff', x, 1.3, z); k.ball(0.22, '#ffffff', x + (side ? 0.06 : 0.5), 2.3, z + (side ? 0.5 : 0.06), { s: side ? [0.1, 0.6, 1.6] : [1.6, 0.6, 0.1] }); }; for (let i = 0; i < Math.floor(n / 4); i++) { const p = -n / 2 + 2 + i * 4; win(p, -n / 2 + 0.02, false); win(-n / 2 + 0.02, p + 1, true); } this.shell.add(k.build());
  }
  spot(it) { const [w, d] = FURNITURE[it.id].size; const [a, b] = it.r % 2 ? [d, w] : [w, d]; return { x: it.x + a / 2 - this.n / 2, z: it.z + b / 2 - this.m / 2, a, b }; }
  fill() { [...this.things.children].forEach(free); this.list.forEach((it) => this.add(it)); }
  add(it) { const o = makeFurniture(this.model(it), this.game.s); o.userData.it = it; const p = this.spot(it); o.position.set(p.x, 0, p.z); o.rotation.y = -it.r * (Math.PI / 2); this.things.add(o); return o; }
  // The nearest free floor to the front corner, for you to stand on.
  stand() { const n = this.n; const ok = (x, z) => this.game.fits({ id: 'crate', x, z, r: 0 }); let best = [n - 1, n - 1]; let bd = 99; for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) { const d = (n - 1 - x) + (n - 1 - z); if (ok(x, z) && d < bd) { bd = d; best = [x, z]; } } this.at = V(best[0] + 0.5 - n / 2, 0, best[1] + 0.5 - n / 2); this.me.position.copy(this.at); if (this.pet) { let q = null; let qd = 99; for (let x = 0; x < n; x++) for (let z = 0; z < n; z++) { const d = Math.hypot(x - best[0], z - best[1]); if (d > 0.5 && ok(x, z) && d < qd) { qd = d; q = [x, z]; } } this.pet.visible = !!q; if (q) this.pet.position.set(q[0] + 0.5 - n / 2, 0, q[1] + 0.5 - n / 2); } }
  draw() {
    const g = this.game; this.statEl.innerHTML = `<div><small>Comfort</small><b>${g.comfort()}</b></div><div><small>Learning</small><b>+${Math.round(Math.min(0.2, g.comfort() * 0.002) * 100)}%</b></div>`; this.tray('Get furniture', '<button class="btn ghost" data-h="wall">Walls</button><button class="btn ghost" data-h="floor">Floor</button>');
  }
  tray(get, more) {
    const counts = {}; this.game.s.home.store.filter((id) => this.mine(id)).forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
    this.bar.innerHTML = this.sel ? `<b class="selname">${FURNITURE[this.sel.userData.it.id].name}</b><button class="btn gold" data-h="turn">Turn</button><button class="btn ghost" data-h="away">Put away</button><button class="btn ghost" data-h="ok">Done</button>` : `<button class="btn gold" data-h="shop">${get}</button>${more}${Object.keys(counts).length ? `<div class="stored">${Object.keys(counts).map((id) => `<button data-h="place" data-v="${id}" aria-label="Place ${FURNITURE[id].name}"><img src="${this.thumbs[`fur-${id}`]}" alt="">${counts[id] > 1 ? `<em>${counts[id]}</em>` : ''}</button>`).join('')}</div>` : ''}`;
    if (!this.sel && Object.keys(counts).length) this.bar.insertAdjacentHTML('beforeend', `<button class="link lite" data-h="sell">Sell stored things for half price</button>`);
  }
  h_leave() { this.close(); }
  h_shop() { this.ui().homeShop(); }
  h_wall() { const h = this.game.s.home; h.wall = (h.wall + 1) % WALLS.length; this.build(); this.game.save(); }
  h_floor() { const h = this.game.s.home; h.floor = (h.floor + 1) % FLOORINGS.length; this.build(); this.game.save(); }
  h_sell() { const h = this.game.s.home; const list = h.store.filter((id) => FURNITURE[id].cost && this.mine(id)); if (!list.length) return this.ui().toast('coin', '', 'Nobody wants to buy that one.'); if (!this.sure) { this.sure = true; setTimeout(() => { this.sure = false; }, 4000); const v = list.reduce((a, id) => a + Math.round(FURNITURE[id].cost * 0.5), 0); this.ui().toast('coin', `Sell everything in storage for $${v.toLocaleString('en-US')}?`, 'Press it again if you are sure.'); return undefined; } this.sure = false; list.forEach((id) => this.game.sellFurniture(id)); this.snd.play('coins'); this.game.save(); this.draw(); return undefined; }
  h_ok() { this.pick(null); }
  h_place(id) {
    const { n, m } = this; const h = this.game.s.home; const [w, d] = FURNITURE[id].size; let it = null; const mid = (n - 1) / 2; const cells = []; for (let r = 0; r < 2; r++) for (let x = 0; x < n; x++) for (let z = 0; z < m; z++) cells.push([x, z, r]); const far = FURNITURE[id].flat ? (c) => Math.hypot(c[0] + w / 2 - mid, c[1] + d / 2 - mid) : (c) => Math.min(c[0], c[1]) * 4 + c[0] + c[1]; cells.sort((a, b) => a[2] - b[2] || far(a) - far(b));
    for (const [x, z, r] of cells) if (this.fits({ id, x, z, r })) { it = { id, x, z, r }; break; } if (!it) { this.snd.play('no'); this.ui().toast('home', 'No room for that', this.full); return; }
    h.store.splice(h.store.indexOf(id), 1); this.list.push(it); const o = this.add(it); this.snd.play('snap'); this.bits.burst(o.position.clone().setY(0.4), ['#ffc83d', '#ffffff'], 16, 5); this.game.changed(); this.pick(o); this.stand(); this.game.save();
  }
  h_turn() { const { it } = this.sel.userData; const was = it.r; for (let i = 1; i < 4; i++) { it.r = (was + i) % 4; const c = this.clamp(it, it.x, it.z); const { x, z } = it; Object.assign(it, c); if (this.fits(it, it)) { this.set(this.sel); this.snd.play('ratchet'); this.stand(); this.game.save(); return; } it.x = x; it.z = z; } it.r = was; this.snd.play('no'); }
  h_away() { const { it } = this.sel.userData; const h = this.game.s.home; this.list.splice(this.list.indexOf(it), 1); h.store.push(it.id); free(this.sel); this.pick(null); this.stand(); this.game.changed(); this.game.save(); this.draw(); }
  clamp(it, x, z) { const [w, d] = FURNITURE[it.id].size; const [a, b] = it.r % 2 ? [d, w] : [w, d]; return { x: Math.max(0, Math.min(this.n - a, x)), z: Math.max(0, Math.min(this.m - b, z)) }; }
  set(o) { const { it } = o.userData; const p = this.spot(it); o.position.set(p.x, 0, p.z); o.rotation.y = -it.r * (Math.PI / 2); }
  pick(o) { this.sel = o; this.draw(); }
  ray(e) { const r = (this.caster ||= new THREE.Raycaster()); r.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), this.camera); return r; }
  ground(e) { const p = V(); return this.ray(e).ray.intersectPlane(new THREE.Plane(V(0, 1, 0), 0), p) ? p : null; }
  down(e) { this.el.setPointerCapture?.(e.pointerId); const hit = this.ray(e).intersectObjects(this.things.children, true)[0]; let o = hit?.object; while (o && !o.userData.it) o = o.parent; const p = this.ground(e); if (o && p) { this.pick(o); const { it } = o.userData; this.drag = { o, it, from: { x: it.x, z: it.z }, dx: o.position.x - p.x, dz: o.position.z - p.z, ok: true }; this.snd.play('tap'); } else { this.pick(null); this.turn = e.clientX; } }
  move(e) {
    if (this.turn !== null && this.turn !== undefined && !this.drag) { this.yaw = Math.max(0.25, Math.min(1.3, this.yaw - (e.clientX - this.turn) * 0.005)); this.turn = e.clientX; return; } const d = this.drag; if (!d) return; const p = this.ground(e); if (!p) return; const s = this.spot(d.it); const c = this.clamp(d.it, Math.round(p.x + d.dx - s.a / 2 + this.n / 2), Math.round(p.z + d.dz - s.b / 2 + this.m / 2)); if (c.x !== d.it.x || c.z !== d.it.z) { Object.assign(d.it, c); d.ok = this.fits(d.it, d.it); this.set(d.o); d.moved = true; }
  }
  up() { this.turn = null; const d = this.drag; if (!d) return; this.drag = null; if (!d.ok) { Object.assign(d.it, d.from); this.set(d.o); this.snd.play('no'); } else if (d.moved) { this.snd.play('snap'); this.stand(); this.game.save(); } }
  key(e, on) { if (on && e.code === 'Escape') this.close(); if (on && e.code === 'KeyR' && this.sel) this.h_turn(); }
  close() { this.el.hidden = true; this.el.innerHTML = ''; [...this.things.children].forEach(free); [...this.shell.children].forEach(free); this.empty(); this.game.save(); this.done(); }
  pose(t) { posePerson(this.me, t, 0); this.me.rotation.y = this.yaw + Math.sin(t * 0.4) * 0.3; if (this.pet) { posePet(this.pet, t, 0); this.pet.rotation.y = this.yaw + 0.5 + Math.sin(t * 0.7) * 0.6; } }
  update(dt) {
    this.t += dt; const t = this.t; const c = this.camera; const tall = innerWidth < innerHeight; const { dist, y, look, x = 0, z = 0 } = this.frame(tall, dt); c.aspect = innerWidth / innerHeight; c.position.set(x + Math.sin(this.yaw) * dist * 0.8, dist * y, z + Math.cos(this.yaw) * dist * 0.8); c.lookAt(x, look, z); c.updateProjectionMatrix();
    this.pose(t, dt);
    this.things.children.forEach((o) => { const up = this.drag?.o === o ? 0.25 : 0; o.position.y += (up - o.position.y) * Math.min(1, dt * 14); o.traverse((q) => { const i = q.userData.swim; if (i !== undefined) { const u = t * (0.35 + (i % 3) * 0.12) + i * 1.7; q.position.x = Math.sin(u) * 0.62; q.rotation.y = Math.cos(u) > 0 ? Math.PI / 2 : -Math.PI / 2; } }); }); this.pad.visible = !!this.sel; if (this.sel) { const p = this.spot(this.sel.userData.it); this.pad.position.set(p.x, 0.05, p.z); this.pad.scale.set(p.a, 1, p.b); this.pad.material.color.set(this.drag && !this.drag.ok ? '#ff5d47' : '#22c58b'); } this.bits.update(dt);
  }
}
