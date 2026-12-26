// Inside a company, together with whoever else is there. Customers queue at the till, buy something and sit down, and the boss decorates and chooses what is sold.
import * as THREE from 'three';
import { Room } from './room.js';
import { FURNITURE } from '../content.js';
import { BIZ, BIZ_ORDER } from '../data.js';
import { LOOKS, makeWalker, freeWalker, posePerson } from '../models.js';
import { Fine } from '../loft.js';
import { free } from '../kit.js';
import { makeInside, drawTable } from '../insides.js';
import { esc, plural } from '../ui.js';
import { fmt } from '../state.js';
import { Me } from './net.js';
import { started, nameOf, colorOf } from './company-rules.js';
import { Floor, seatAt, keyOf } from './room-rules.js';
import { INSIDE, FRONT, TILL, SELLS, PRICED, fixed, fitsInside, menuOf, queueAt } from './inside-rules.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z); const DOOR = { x: INSIDE / 2 - 1.5, z: INSIDE / 2 - 0.9 }; const PACE = 2.1; const NIGHT = ['arcade', 'studio']; // dark rooms with lamps of their own
const turnTo = (a, b) => { let d = b - a; while (d > PI) d -= PI * 2; while (d < -PI) d += PI * 2; return d; };

export class Inside extends Room {
  constructor(ctx) { super(ctx); this.crowd = new Map(); this.staff = null; this.lamps = this.scene.children.filter((o) => o.isLight).map((l) => [l, l.intensity]); }
  get sh() { return this.real.city.shops[this.biz]; }
  get name() { return nameOf(this.biz, this.sh); }
  get own() { return this.real.isBoss(this.biz); }
  get full() { return 'Put something away first.'; }
  show(d) {
    this.who = d; this.biz = d.company; this.on = d.on; this.first = d.guests; const g = this.game = new Me(); const boss = this.ui().person(this.sh.boss); g.s.player = { name: this.name, look: boss?.look || this.real.s.player.look }; Object.assign(g.s.home, { items: d.items, store: d.store }); g.roomSize = () => INSIDE; g.fits = (it, skip) => fitsInside(this.biz, this.sh.level, this.list, it, skip); g.changed = () => {}; g.save = () => this.save();
    const dark = NIGHT.includes(this.biz); this.scene.background.set(dark ? '#241a4d' : '#8fc8f5'); for (const [l, n] of this.lamps) l.intensity = n * (dark ? 0.82 : 1);
  }
  start(done) { this.lookT = 0; super.start(done); this.guests(this.first, true); }
  // Everything that changes how the room itself looks.
  get sig() { const { sh } = this; return [this.biz, sh.level, colorOf(this.biz, sh), this.name, menuOf(this.biz, sh), sh.price].join('|'); }
  build() {
    const { biz, sh } = this; this.drawn = this.sig; [...this.shell.children].forEach(free); const price = PRICED.includes(biz) ? fmt(sh.price) : ''; const menu = menuOf(biz, sh).map((id) => [SELLS[biz].find((s) => s.id === id).name, price]); this.shell.add(makeInside(biz, { level: sh.level, color: colorOf(biz, sh), name: this.name, menu }));
    if (!this.staff) { this.staff = makeWalker(LOOKS[(BIZ_ORDER.indexOf(biz) * 3 + 2) % LOOKS.length]); this.staff.position.set(TILL[biz] + 0.45, 0, -4.4); this.scene.add(this.staff); }
  }
  add(it) { if (it.id !== 'guests') return super.add(it); const k = new Fine(); drawTable(k, this.biz, colorOf(this.biz, this.sh)); const o = k.build(); o.userData.it = it; this.things.add(o); this.set(o); return o; }
  get floor() { const sig = `${this.biz}${this.sh.level}|${this.list.map((it) => keyOf(it) + it.r).join()}`; if (sig !== this.floorSig) { this.floorSig = sig; this.floor_ = new Floor(this.list, INSIDE, fixed(this.biz, this.sh.level)); this.flip(); } return this.floor_; }
  // A little further away than at home, so that the counter and the board are in the picture.
  frame(tall, dt) { const a = this.my; if (this.snap || this.deco || !a) return super.frame(tall, dt); const goal = { dist: (tall ? 19 : 16) * this.zoom, y: 0.5, look: 0.75, x: a.x * 0.6, z: a.z * 0.6 - 0.9 }; if (!this.cam) this.cam = goal; const k = Math.min(1, (dt || 1) * 3.5); for (const q in goal) this.cam[q] += (goal[q] - this.cam[q]) * k; return this.cam; }
  empty() { super.empty(); for (const g of this.crowd.values()) this.off(g); this.crowd.clear(); if (this.staff) freeWalker(this.staff); this.staff = null; }

  // ---- what is on the screen ----
  draw() {
    if (!this.statEl) return; document.body.classList.toggle('in-deco', this.deco); if (this.deco) { this.statEl.innerHTML = `<div><small>Decorating</small><b>${esc(this.name)}</b></div>`; this.tray('Get things', ''); this.bar.querySelector('[data-h="sell"]')?.remove(); if (!this.sel) this.bar.insertAdjacentHTML('beforeend', '<button class="btn" data-h="done">Done</button>'); return; }
    const n = [...this.crowd.values()].filter((g) => g.st !== 'o').length; this.statEl.innerHTML = `<div><small>${esc(this.name)}</small><b>${plural(this.folk.size, 'player')}, ${plural(n, 'customer')}</b></div>`; this.bar.innerHTML = this.buttons(); this.shown = this.key0();
  }
  buttons() { const deco = '<button class="btn" data-h="deco">Decorate</button>'; return super.buttons().replace(deco, `<span class="pair">${deco}<button class="btn" data-h="menu"><span>Choose the menu</span><span>Menu</span></button></span>`); }
  h_shop() { this.ui().insideShop(this); }
  h_menu() { this.ui().menuPage(this.biz); }
  h_deco() { this.rise(); this.deco = true; this.path = []; this.draw(); }
  h_done() { this.sel = null; this.drag = null; this.deco = false; this.draw(); this.send(); }
  // ---- decorating. What the boss moves goes to the city a moment later. ----
  save() { clearTimeout(this.saveT); this.saveT = this.deco ? setTimeout(() => this.send(), 400) : null; }
  async send() {
    clearTimeout(this.saveT); this.saveT = null; const { items, store } = this.game.s.home; const { biz } = this; const text = JSON.stringify([items, store]); if (text === this.sentHome) return; this.sentHome = text; const r = await this.real.act('arrange', biz, { items, store }); if (!r.bad && !r.err) return; this.sentHome = null; if (this.biz !== biz || this.el.hidden) return; if (r.bad) this.take(r); else this.ui().no(r.err);
    if (r.bad) this.ui().toast('home', '', 'That could not be saved, so it went back to how it was.');
  }
  take({ items, store }) { this.sel = null; this.drag = null; Object.assign(this.game.s.home, { items, store }); this.fill(); this.stand(); this.draw(); }
  async buy(id) { if (this.saveT) await this.send(); const r = await this.real.act('buyInside', this.biz, id); if (r.err) { this.ui().no(r.err); return; } this.snd.play('coins'); this.sentHome = null; this.game.s.home.store = [...this.game.s.home.store, id]; this.ui().close(); this.h_place(id); }

  // ---- what the city tells ----
  heard(m) {
    if (m.id !== this.who.id) return; if (m.gone) { this.shut = true; this.ui().toast('home', '', 'This place is closed now.'); this.close(); return; } if (m.on) this.on = m.on;
    if (m.items && !this.deco) { Object.assign(this.game.s.home, { items: m.items, store: m.store }); this.fill(); } if (m.people) this.sync(m.people); if (m.guests) this.guests(m.guests); if (m.on) this.flip(); if (m.used) this.happen(...m.used);
  }
  async again() { const r = await this.real.act('visit', this.who.id); if (this.el.hidden) return; if (r.err) { this.shut = true; this.close(); return; } this.on = r.on; this.sent = null; if (!this.deco) this.take(r); this.sync(r.people); this.guests(r.guests, true); this.flip(); }

  // ---- customers ----
  // The list says where each one is going. How they get there is up to every browser, so it takes a moment.
  guests(list, first = false) {
    const here = new Set(); for (const [n, look, st, a, b, has] of list) {
      here.add(n); let g = this.crowd.get(n); if (!g) { if (st === 'o') continue; g = { n, look, x: DOOR.x, z: DOOR.z, f: PI, v: 0, path: [], root: makeWalker(LOOKS[look % LOOKS.length]) }; this.scene.add(g.root); this.crowd.set(n, g); g.fresh = first; }
      if (has && !g.has && !g.fresh) this.sold(g, has); g.has = has; const to = `${st}${a},${b}`; if (g.to === to && !first) continue; const sat = g.spot?.pose; g.to = to; g.st = st; g.spot = this.spotFor(st, a, b); if (sat && !g.fresh) { const q = this.floor.nearest(g.x, g.z); if (q) { g.x = q.x; g.z = q.z; } }
      if (g.fresh) { g.fresh = false; Object.assign(g, { x: g.spot.x, z: g.spot.z, f: g.spot.f ?? 0, path: [] }); } else g.path = this.floor.route(g.x, g.z, g.spot.x, g.spot.z);
    }
    for (const [n, g] of this.crowd) if (!here.has(n) && g.st !== 'o') { this.off(g); this.crowd.delete(n); } if (this.statEl && !this.deco) this.draw();
  }
  spotFor(st, a, b) { if (st === 'q') return queueAt(this.biz, a); if (st === 's') { const it = this.list[a]; const s = it && seatAt(it, b, INSIDE); if (s) return s; } return st === 'l' ? { x: a, z: b, f: (a * 7 + b * 3) % 6 } : { ...DOOR, f: 0 }; }
  off(g) { freeWalker(g.root); g.el?.remove(); }
  // A small picture of what they bought, above their head.
  sold(g, what) { g.el?.remove(); g.el = document.createElement('div'); g.el.className = 'who bought'; g.el.innerHTML = `<div><img src="${this.thumbs[`sell-${what}`]}" alt=""></div>`; this.layer.append(g.el); g.until = this.t + 2.6; if (Math.hypot(this.my?.x - g.x, this.my?.z - g.z) < 4) this.snd.play('coin'); this.bits.burst(V(g.x, 1.6, g.z - 0.5), ['#ffc83d'], 5, 2, { size: 0.07 }); this.busyT = 1.4; }
  crowdMoves(t, dt) {
    for (const [n, g] of this.crowd) {
      let v = 0; const to = g.path[0]; if (to) { const dx = to[0] - g.x; const dz = to[1] - g.z; const d = Math.hypot(dx, dz); if (d < 0.08) g.path.shift(); else { v = PACE; const k = Math.min(d, v * dt) / d; g.x += dx * k; g.z += dz * k; g.f += turnTo(g.f, Math.atan2(dx, dz)) * Math.min(1, dt * 9); } } else if (g.st === 'o') { this.off(g); this.crowd.delete(n); continue; }
      const s = !g.path.length ? g.spot : null; if (s) { const k = Math.min(1, dt * 8); g.x += (s.x - g.x) * k; g.z += (s.z - g.z) * k; if (s.f !== undefined) g.f += turnTo(g.f, s.f) * k; } const pose = s?.pose; g.v += (v - g.v) * Math.min(1, dt * 12); g.root.position.set(g.x, pose ? s.y : 0, g.z); g.root.rotation.y = g.f;
      if (pose === 'sit' || pose === 'type') posePerson(g.root, t + n, 0, 'sit'); else posePerson(g.root, t + n * 1.7, g.v < 0.15 ? 0 : g.v); const u = g.root.userData; if (pose === 'game') { u.armL.rotation.x = -1 + Math.sin(t * 9 + n) * 0.08; u.armR.rotation.x = -1 + Math.sin(t * 13 + n) * 0.1; }
      if (g.el) { const on = t < g.until && !this.deco; g.el.hidden = !on; if (on) this.put(g.el, this.v.set(g.x, 1.95, g.z)); else { g.el.remove(); g.el = null; } }
    }
    this.busyT = Math.max(0, (this.busyT || 0) - dt); if (this.staff) posePerson(this.staff, t, 0, this.busyT ? 'work' : 'walk');
  }

  // ---- things you can do ----
  taken() { const l = super.taken(); for (const g of this.crowd.values()) if (g.st === 's') l.add(g.to.slice(1)); return l; }
  // Whoever may work here can start a shift at the till.
  get mayWork() { return !!BIZ[this.biz].pay && started(this.sh) && !this.real.jobBlocked(this.biz); }
  find(x, z) { const d = Math.hypot(x - TILL[this.biz], z - FRONT); return d < 1.5 && this.mayWork ? { i: -1, k: null, q: d, say: 'Work here', work: true } : super.find(x, z); }
  async use(q = this.near) { if (!q?.work) { await super.use(q); return; } const { biz } = this; const ui = this.ui(); this.close(); if (BIZ[biz].job === 'team') ui.hooks.shift(biz); else ui.job(biz); }
  update(dt, mv) { if (!started(this.sh)) { super.update(dt, mv); return; } if ((this.lookT -= dt) < 0) { this.lookT = 0.4; if (this.drawn !== this.sig) { this.build(); this.fill(); this.draw(); } } super.update(dt, mv); this.crowdMoves(this.t, dt); }
  close() { if (this.el.hidden) return; clearTimeout(this.saveT); super.close(); }
}
