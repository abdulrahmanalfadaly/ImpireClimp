// The jumping courses as you see them: the gates at the beach, running a course, and townspeople who try one.
import { Timed } from './clock.js';
import * as THREE from 'three';
import { free } from '../kit.js';
import { fmt } from '../state.js';
import { icon, esc, plural } from '../ui.js';
import { makePerson, posePerson, LOOKS } from '../models.js';
import { JOB_PAY } from '../content.js';
import { newJump, press, poseJump, GRAVITY } from './jump.js';
import { CourseView } from './course-things.js';
import { Build } from './course-build.js';
import { SITES, SITE_COST, PRICE_MAX, W, D, Z0, GATE, SPEED, START, SHAKE, GONE, siteOf, toCity, toCourse, spotOf, slip, standOn, overStart, barHit, guestPays, along, clockTime } from './course-rules.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z); const WET = -0.6; const DROPS = ['#ffffff', '#bfeaff', '#7fd6f5'];
const turnTo = (from, to) => { let a = to - from; while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };

// Being on a course. You run on foot, the camera follows you up, and falling in the water only costs time.
class Run extends Timed {
  constructor(area, id) { super(); this.a = area; this.w = area.world; this.scene = this.w.scene; this.camera = this.w.camera; this.inWorld = true; this.noTap = true; this.id = id; this.site = siteOf(id); this.view = area.views.get(id); this.shaky = new Map(); this.wet = 0; this.knock = 0; }
  get pieces() { return this.view.pieces; }
  start() {
    const { w } = this; const p = w.player; this.old = [w.dist, w.pitch, w.lift]; w.dist = innerWidth < innerHeight ? 13 : 12; w.pitch = 0.46; w.foot = SPEED; w.boostT = 0; w.setRide(); p.path = []; p.target = null; if (w.pet) w.pet.m.visible = false; w.stand = (pos, y) => this.floor(pos, y); w.afloat = (q) => { const [x, z] = toCourse(this.site, q.x, q.z); [q.x, q.z] = toCity(this.site, Math.max(-3, Math.min(W + 3, x)), Math.max(-1, Math.min(D + 3, z))); };
    const g = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: '#0d1b33', transparent: true, opacity: 0.35, depthWrite: false })); g.rotation.x = -PI / 2; g.userData.ownMaterial = true; this.blob = g; this.scene.add(g); this.begin(); w.snap = true;
  }
  // Back to the first platform, with a new clock.
  begin() { this.rest = -1; this.t0 = 0; this.falls = 0; this.done = null; this.put(-1); this.bar(); this.ghost(); }
  put(i) {
    const { w } = this; const p = w.player; const at = i < 0 ? START : this.pieces[i]; const s = spotOf(at); const [x, z] = toCity(this.site, s.x, s.z); p.root.position.set(x, at.y, z); p.v.set(0, 0, 0); Object.assign(p.jump, newJump(), { y: at.y }); p.air = at.y; w.high = at.y; this.shaky.clear(); this.wet = 0; this.knock = 0; const q = this.pieces[i + 1]; if (q) { const n = spotOf(q); p.face = Math.atan2(n.x - s.x, n.z - s.z); w.yaw = p.face + PI; }
  }
  stop() { const { w } = this; const p = w.player; w.stand = null; w.afloat = null; w.foot = 0; w.high = 0; [w.dist, w.pitch, w.lift] = this.old; w.yaw = 0; Object.assign(p.jump, newJump()); p.air = null; w.setRide(); p.root.visible = true; if (w.pet) w.pet.m.visible = true; free(this.blob); if (this.shade) free(this.shade.m); this.a.hooks.jump(this.site.x, GATE - 0.6); p.face = PI; this.a.bar('course', ''); }
  bar() { const { a } = this; const co = a.list[this.id]; const top = co.best[0]; a.bar('course', `${icon('flag')}<span><b class="num" id="coursetime"></b><small>${top ? `Best: ${esc(top[1])}, ${clockTime(top[2])}` : 'Nobody has finished it yet'}</small></span><button class="btn small ghost" data-g="again">Start again</button><button class="btn small ghost" data-g="leave">Leave</button>`, (g) => { if (g === 'leave') a.leave(); else this.again(); }); this.clock = document.querySelector('#coursetime'); this.said = null; }
  async again() { if (this.asked) return; this.asked = true; await this.a.me.act('courseAgain'); this.asked = false; if (this.a.run === this) this.begin(); }
  // The best run so far walks along, so you can see how it is done.
  async ghost() { const r = await this.a.track(this.id); if (!r || this.a.run !== this || this.shade) return; const m = makePerson(LOOKS[3]); m.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.32, depthWrite: false }); o.userData.ownMaterial = true; o.castShadow = false; } }); m.visible = false; this.scene.add(m); this.shade = { m, track: r.track, i: 0 }; }
  down(i) { const s = this.shaky.get(i); if (s === undefined) return 0; const u = this.t - s; if (u > SHAKE + GONE) { this.shaky.delete(i); return 0; } return u < SHAKE ? -1 : (u - SHAKE) ** 2 * 9; }
  floor(pos, y) { const [x, z] = toCourse(this.site, pos.x, pos.z); return standOn(this.pieces, x, z, y, this.a.now(), (i) => this.down(i) > 0.4); }
  jump() { if (!this.wet && !this.done && !this.a.ui.open) press(this.w.player.jump); }
  key(e, down) { if (!down || e.repeat) return; if (e.code === 'Space') this.jump(); if (e.code === 'Backspace') this.again(); }
  update(dt, mv) {
    const { w, a } = this; const p = w.player; const pos = p.root.position; const now = a.now(); const j = p.jump; const { snd } = a;
    // A sliding block takes you along.
    const on = !j.up && j.on?.i >= 0 ? this.pieces[j.on.i] : null; if (on?.k === 'slide' && this.was) { const [u, v] = slip(on, this.was); const [x, z] = slip(on, now); pos.x += x - u; pos.z += z - v; } this.was = now;
    const still = !!this.wet || !!this.done || a.ui.open; this.knock = Math.max(0, this.knock - dt); w.high += ((j.up ? Math.max(pos.y - 0.9, Math.min(w.high, pos.y)) : pos.y) - w.high) * Math.min(1, dt * 7); const push = this.knock > 0 ? p.v.clone() : null; w.update(dt, still ? { x: 0, y: 0 } : mv, still || !!push, null); if (push) p.v.copy(push);
    if (!still && mv.y > 0.2) w.yaw += turnTo(w.yaw, p.face + PI) * Math.min(1, dt * 1.1);
    const [x, z] = toCourse(this.site, pos.x, pos.z); this.pieces.forEach((q, i) => { if (q.k === 'spin' && !this.knock && !this.wet && !this.done) { const h = barHit(q, x, z, j.y, now); if (h) { this.knock = 0.45; p.v.set(h[0] * 10, 0, h[1] * 10); j.vy = 5.5; j.up = true; j.on = null; j.late = 0; snd.play('bad'); w.burst(V(pos.x, pos.y + 0.8, pos.z), ['#ffc83d', '#ffffff'], 10, { speed: 3, up: 4, life: 0.5, size: 0.14 }); } } });
    const i = !j.up ? j.on?.i ?? null : null; if (i !== null && i !== this.at) { this.at = i; const q = this.pieces[i]; if (q?.k === 'shaky' && !this.shaky.has(i)) { this.shaky.set(i, this.t); snd.play('ratchet'); } if (q?.k === 'rest' && this.rest !== i) { this.rest = i; snd.play('perfect'); w.burst(V(pos.x, pos.y + 1, pos.z), ['#22c58b', '#ffffff', '#ffc83d'], 18, { up: 6 }); } if (q?.k === 'finish' && !this.done && this.t0) this.finish(); } if (j.up) this.at = null;
    if (!this.t0 && !this.done && (j.up || i > -1) && !overStart(x, z)) { this.t0 = this.t; if (this.shade) this.shade.i = 0; }
    if (!this.wet && pos.y < WET) { this.wet = this.t; this.falls++; snd.play('splash'); w.burst(V(pos.x, -0.4, pos.z), DROPS, 34, { up: 8, speed: 4, size: 0.2 }); p.root.visible = false; a.me.act('courseFall'); } if (this.wet) { pos.y = WET - 0.4; j.y = pos.y; j.vy = 0; if (this.t - this.wet > 0.55) { p.root.visible = true; this.put(this.rest); w.snap = false; } }
    // Where you would land, so jumping is easier to aim.
    const f = this.wet ? null : this.floor(pos, j.y + 0.1); this.blob.visible = !!f && j.up; if (f) this.blob.position.set(pos.x, f.y + 0.04, pos.z);
    if (this.shade) { const { m, track } = this.shade; const ms = (this.t - this.t0) * 1000; const run = this.t0 && !this.done && ms < track.at(-4); m.visible = !!run; if (run) { const q = along(track, ms, this.shade.i); this.shade.i = q.i; const [u, v] = toCity(this.site, q.x, q.z); m.position.set(u, q.y, v); if (q.f !== null) m.rotation.y = q.f; posePerson(m, this.t, Math.min(8, q.v)); if (Math.abs(q.vy) > 2) poseJump(m, q.vy); } }
    if (this.clock) { const s = this.done ? clockTime(this.done.ms) : !this.t0 ? 'Ready? Go!' : clockTime((this.t - this.t0) * 1000); if (s !== this.said) { this.said = s; this.clock.textContent = s; } }
  }
  async finish() {
    const { a, w } = this; const ms = Math.round((this.t - this.t0) * 1000); this.done = { ms }; const p = w.player.root.position; w.confetti(V(p.x, p.y + 2.5, p.z)); a.snd.play('win'); await new Promise((ok) => { setTimeout(ok, 220); }); const r = await a.me.act('courseFinish', ms); if (a.run !== this) return; if (r.err) { a.ui.no(r.err); this.begin(); return; } this.done.ms = r.ms; a.tracks.delete(this.id); if (this.shade) { free(this.shade.m); this.shade = null; } setTimeout(() => { if (a.run === this) a.finished(this, r); }, 700);
  }
}

export class Course extends Timed {
  constructor(ctx) {
    super(); Object.assign(this, ctx); this.name = 'course'; this.list = {}; this.guests = []; this.walkers = new Map(); this.tracks = new Map(); this.views = new Map(); this.ahead = null; this.root = new THREE.Group(); this.world.scene.add(this.root); for (const s of SITES) { const v = new CourseView(s); this.views.set(s.id, v); this.root.add(v.root); }
    const { me, ui, snd } = this; me.on('courseGuest', (d) => { snd.play(d.n ? 'coins' : 'message'); ui.toast('flag', `${d.name} is on your course`, d.n ? `You earned ${fmt(d.n)}.` : 'They try it for free.'); }); me.on('coursePaid', (d) => { if (this.world.player && Math.hypot(this.world.focus.x - siteOf(d.id).x, this.world.focus.z - GATE) < 30) snd.play('coin'); }); me.on('courseOff', (d) => { if (this.run) { this.leave(true); ui.toast('flag', '', d.text); } }); me.on('jump', () => { this.leave(); this.built(); }); /* the city brings you somewhere else */ this.set({ now: 0, list: {}, guests: [] });
  }
  // The city's clock, so moving things are at the same place on every screen.
  now() { return performance.now() + (this.ahead ?? 0); }
  mine() { return SITES.find((s) => this.list[s.id]?.by === this.me.id)?.id || null; }
  tied() { return this.run ? 'Leave the course first.' : this.build ? 'Finish building first.' : null; }
  set({ now, list, guests }) {
    if (now) { const a = now - performance.now(); if (this.ahead === null || a > this.ahead || a < this.ahead - 2500) this.ahead = a; } this.list = list; this.guests = guests;
    for (const [id, v] of this.views) { const co = list[id]; v.gate(co); if (this.build?.id === id) continue; const sig = co ? JSON.stringify(co.p) : 'none'; if (sig === v.sig) continue; v.sig = sig; v.draw(co?.p || [], !co); this.tracks.delete(id); }
    for (const g of guests) if (!this.walkers.has(g.n)) this.walkers.set(g.n, { g }); for (const [n, q] of this.walkers) if (!guests.some((g) => g.n === n)) { if (q.m) free(q.m); this.walkers.delete(n); } if (this.run && !list[this.run.id]) this.leave(true); this.run?.bar(); this.ui.refresh();
  }
  async track(id) { if (!this.list[id]?.best.length && !this.guests.some((g) => g.id === id)) return null; if (!this.tracks.has(id)) this.tracks.set(id, this.me.act('courseTrack', id).then((r) => (r.err ? null : r))); return this.tracks.get(id); }
  update(dt) {
    const f = this.world.focus; const t = this.now(); for (const [id, v] of this.views) { v.root.visible = Math.hypot(f.x - v.site.x, Math.max(0, Z0 - f.z)) < 95; if (v.front) v.front.visible = this.run?.id !== id && this.build?.id !== id; /* from the course it would be in the way */ if (v.root.visible) v.move(t, this.run?.id === id ? (i) => this.run.down(i) : null); }
    for (const q of this.walkers.values()) this.walk(q, t, dt);
  }
  // Somebody from the town who repeats the best run, and sometimes misses a jump.
  walk(q, t, dt) {
    const { g } = q; const s = siteOf(g.id); if (!q.asked) { q.asked = true; this.track(g.id).then((r) => { q.track = r?.track; }); } if (!q.track || !this.views.get(g.id).root.visible) { if (q.m) q.m.visible = false; return; } if (!q.m) { q.m = makePerson(LOOKS[g.look % LOOKS.length]); this.root.add(q.m); q.i = 0; } const ms = t - g.at; const end = g.fail ?? q.track.at(-4); const at = along(q.track, Math.max(0, Math.min(ms, end)), q.i); q.i = at.i; let { x, y, z, v, vy } = at; const late = (ms - end) / 1000;
    if (late > 0 && g.fail !== null) { q.vx ??= [Math.sin(q.m.rotation.y) * v, Math.cos(q.m.rotation.y) * v]; x += q.vx[0] * Math.min(late, 1.2) * 0.6; z += q.vx[1] * Math.min(late, 1.2) * 0.6; y += Math.min(0, vy) * late - (GRAVITY * late * late) / 2; vy = -9; } else if (ms <= 0 || late > 0) { v = 0; vy = 0; }
    const [u, w] = toCity(s, x, z); if (y < WET && !q.wet) { q.wet = true; this.world.burst(V(u, -0.4, w), DROPS, 26, { up: 7, speed: 3.6, size: 0.2 }); if (Math.hypot(u - this.world.focus.x, w - this.world.focus.z) < 26) this.snd.play('splash'); } if (late > 0 && g.fail === null && !q.won) { q.won = true; this.world.confetti(V(u, y + 2.4, w)); }
    q.m.visible = !q.wet && late < 2.6; q.m.position.set(u, y + (q.won ? Math.abs(Math.sin(this.t * 7)) * 0.35 : 0), w); if (at.f !== null && ms > 0 && late <= 0) q.m.rotation.y += turnTo(q.m.rotation.y, at.f) * Math.min(1, dt * 14); posePerson(q.m, this.t, Math.min(8, v)); if (Math.abs(vy) > 2 || q.won) poseJump(q.m, q.won ? 5 : vy);
  }

  // ---- at a gate ----
  near(x, z) { if (this.run || this.build || z < 27 || z > 34) return null; for (const s of SITES) { const d = Math.hypot(s.x - x, GATE - z); if (Math.abs(s.x - x) > 2.9 || d > 3.4) continue; const co = this.list[s.id]; return { d: d * 0.6, id: `course-${s.id}`, label: !co ? 'Build a jumping course' : co.by === this.me.id ? 'Your jumping course' : co.by ? `${co.name}'s jumping course` : 'Try the jumping course', go: () => this.gate(s.id) }; } return null; }
  hit(ray) { let best = null; for (const [id, v] of this.views) { if (!v.root.visible || !v.front) continue; const q = ray.intersectObject(v.front, true)[0]; if (q && (!best || q.distance < best.d)) best = { d: q.distance, at: [v.site.x, GATE - 0.6], id: `course-${id}` }; } return best; }
  gate(id) {
    const co = this.list[id]; const { ui, me } = this; if (!co) this.sale(id); else if (co.by === me.id) this.own(id); else this.visit(id); if (ui.open) ui.view = () => this.gate(id);
  }
  times(co) { return co.best.length ? `<ol class="list box ladder">${co.best.map(([k, n, ms], i) => `<li><b class="pos num">${i + 1}</b><span class="grow"><b>${k === this.me.id ? 'You' : esc(n)}</b></span><b class="num">${clockTime(ms)}</b></li>`).join('')}</ol>` : ''; }
  sale(id) {
    const { ui, me } = this; const have = this.mine(); ui.show(`<header>${ui.img('course-finish')}<div><h2>Your own jumping course</h2><p>Build it over the water. Others pay you to try it.</p></div></header><div class="stack"><ol class="how"><li><b>1</b><span>Pick pieces and put them where you like. All of them are included.</span></li><li><b>2</b><span>Finish it once yourself, to show that it can be done.</span></li><li><b>3</b><span>Set a price. Townspeople come to try it too.</span></li></ol>${have ? '<p class="talk">You have a course already. Give that one back first if you want to build here.</p>' : `<button class="btn gold wide num" data-a="rent" ${me.canPay(SITE_COST) ? '' : 'disabled'}>Build here for ${fmt(SITE_COST)}</button>${me.canPay(SITE_COST) ? '' : '<p class="muted">You need a little more money on your card.</p>'}`}</div>`, { rent: async () => { if (await ui.ask('courseRent', id)) { this.snd.play('big'); this.edit(id); } } });
  }
  own(id) {
    const { ui, me } = this; const co = this.list[id]; const n = co.p.length; const end = co.p.some((p) => p.k === 'finish'); const busy = co.on.filter((k) => k !== me.id).map((k) => ui.name(k)); const state = co.open ? (co.price ? `Open, ${fmt(co.price)} to try` : 'Open, and free to try') : co.proven ? 'Closed' : end ? 'Finish it once yourself, and it opens' : 'It still needs a finish';
    ui.show(`<header>${ui.img('course-finish')}<div><h2>Your jumping course</h2><p>${state}.</p></div></header><div class="stack">${busy.length ? `<p class="talk">${esc(busy.join(', '))} ${busy.length > 1 ? 'are' : 'is'} on it right now.</p>` : ''}${co.proven ? `<div class="stat3 num"><div><small>Earned today</small><b>${fmt(co.today)}</b></div><div><small>Earned so far</small><b>${fmt(co.total)}</b></div><div><small>${co.hard ? 'It is' : 'Tried'}</small><b>${co.hard || plural(co.tries, 'time')}</b></div></div>` : ''}${n ? `<button class="btn gold wide" data-a="run">${co.proven ? 'Run it yourself' : end ? 'Show that it can be done' : 'Try it out'}</button>` : ''}<button class="btn ${n ? 'ghost' : 'gold'} wide" data-a="edit">${n ? 'Change it' : 'Start building'}</button>${co.proven ? '<p class="muted">After a change you finish it once yourself again, and the best times start over.</p>' : ''}${co.proven ? this.priceBox(co) : ''}${this.times(co)}${co.proven ? `<button class="link" data-a="shut">${co.open ? 'Close it for now' : 'Open it again'}</button>` : ''}<button class="link" data-a="end">${this.sure ? `Yes, take it away and give me ${fmt(SITE_COST / 2)}` : 'Give this place back'}</button></div>`,
      { run: () => this.go(id), edit: () => this.edit(id), ...this.priceActs(() => this.gate(id)), shut: async () => { if (await ui.ask('courseOpen', !co.open)) this.gate(id); }, end: async () => { if (!this.sure) { this.sure = true; setTimeout(() => { this.sure = false; }, 6000); this.gate(id); return; } this.sure = false; if (await ui.ask('courseEnd')) { ui.close(); ui.toast('coin', '', `You got ${fmt(SITE_COST / 2)} back.`); } } });
  }
  priceBox(co) { const fair = guestPays(JOB_PAY[this.me.topRank()]); return `<div class="box"><h3>What it costs to try</h3>${this.ui.amount('price', PRICE_MAX, 'Set the price', { all: 'The most', note: (n) => (n ? `People pay ${fmt(n)} once, and try until they leave.` : `Now ${co.price ? fmt(co.price) : 'free'}. ${fair < PRICE_MAX ? `Townspeople think ${fmt(fair)} is fair, and many stay away when it is much more.` : 'Your townspeople are happy to pay the most.'}`) })}${co.price ? '<button class="link" data-a="free">Let everybody in for free</button>' : ''}</div>`; }
  priceActs(then) { const set = async (n) => { if (await this.ui.ask('coursePrice', n)) { this.snd.play('coin'); then(n); } }; return { price: (v) => set(Math.round(+v)), free: () => set(0) }; }
  visit(id) {
    const { ui, me } = this; const co = this.list[id]; const me1 = co.best.find(([k]) => k === me.id); const pay = co.price > 0; const ok = !pay || me.canPay(co.price); const who = co.by ? esc(co.name) : '';
    ui.show(`<header>${ui.img('course-spin')}<div><h2>${who ? `${who}'s course` : 'The city\'s jumping course'}</h2><p>${co.hard ? `${co.hard}. ` : ''}${plural(co.p.length, 'piece')} over the water.</p></div></header><div class="stack">${co.build ? '<p class="talk">It is being built right now. Come back in a moment.</p>' : !co.open ? '<p class="talk">This course is not open yet.</p>' : `<p class="talk">Jump from piece to piece until the finish. If you fall in the water, you go back to the last checkpoint.${me1 ? '' : ' You get Fun Park tickets the first time you finish each day.'}</p><button class="btn gold wide num" data-a="go" ${ok ? '' : 'disabled'}>${pay ? `Try it for ${fmt(co.price)}` : 'Try it for free'}</button>${pay ? `<p class="muted">${ok ? 'You pay once, and can try as often as you like until you leave.' : 'You need more money on your card.'}</p>` : ''}`}${this.times(co)}</div>`, { go: () => this.go(id, co.price) });
  }

  // ---- running and building ----
  async go(id, price = 0) { const { ui } = this; if (this.run || this.build) return; if (!(await ui.ask('courseStart', id, price))) return; ui.close(); if (!this.world.player) return; this.run = new Run(this, id); this.hooks.enter(this.run); this.run.start(); this.snd.play('message'); }
  leave(quiet) { const r = this.run; if (!r) return; this.run = null; this.hooks.leave(); r.stop(); if (!quiet) this.me.act('courseLeave'); }
  finished(run, r) {
    const { ui, snd } = this; const id = run.id; const co = this.list[id]; if (!co) return; if (r.record || r.opened) { snd.play('big'); this.hooks.cheer(); } const own = co.by === this.me.id; const head = r.opened ? 'Your course is open!' : r.record ? 'A new best time!' : 'You made it!';
    const line = `${clockTime(r.ms)}${r.falls ? `, with ${plural(r.falls, 'fall')}` : ' without falling'}.${r.old && !r.opened ? (r.old - r.ms >= 50 ? ` That is ${clockTime(r.old - r.ms)} faster than before.` : r.ms <= r.old ? ' That is as fast as your best.' : ` Your best is ${clockTime(r.old)}.`) : ''}`; const show = () => ui.show(`<header>${ui.img('course-finish')}<div><h2>${head}</h2><p>${line}</p></div></header><div class="stack">${r.tickets ? `<p class="talk">You get ${plural(r.tickets, 'ticket')} for the Fun Park.</p>` : ''}${r.opened ? '<p class="talk">You showed that it can be done, so everybody can try it now.</p>' : ''}${own ? this.priceBox(this.list[id]) : ''}${this.times(this.list[id])}<button class="btn gold wide" data-a="again">Run it again</button><button class="btn ghost wide" data-a="off">Back to the beach</button></div>`, { ...this.priceActs(show), again: () => { ui.close(); }, off: () => { ui.onClose = null; ui.close(); this.leave(); } }, { onClose: () => { if (this.run === run) run.again(); } }); show();
  }
  async edit(id) { const { ui } = this; if (this.run || this.build) return; const r = await ui.ask('courseBuild', true); if (!r) return; ui.close(); this.build = new Build(this, id, r); this.hooks.enter(this.build); this.build.start(); }
  // `then` is what to do after building: 'run' to try it straight away.
  async built(then) { const b = this.build; if (!b) return; const { id } = b; this.build = null; this.hooks.leave(); b.stop(); await this.me.act('courseBuild', false); this.views.get(id).sig = null; if (then === 'run') this.go(id); }
  drop() { this.leave(true); if (this.build) { const b = this.build; this.build = null; this.hooks.leave(); b.stop(); } }

  solid() { for (const v of this.views.values()) v.root.visible = true; return [this.root]; }
  secret() { return [...this.walkers.values()].map((q) => q.m).filter(Boolean); }
  pins() { const l = SITES.filter((s) => this.list[s.id]).map((s) => { const co = this.list[s.id]; return [s, co.by === this.me.id ? 'Your jumping course' : co.by ? `${co.name}'s jumping course` : 'Jumping course', !co.open ? 'Not open yet' : co.price ? `${fmt(co.price)} to try` : 'Free to try']; }); const free = SITES.find((s) => !this.list[s.id]); if (free && !this.mine()) l.push([free, 'Build a jumping course', `${fmt(SITE_COST)}, and others pay you to try it`]); return l.map(([s, name, note]) => ({ view: 'city', id: `course-${s.id}`, x: s.x, z: Z0 + 3, at: [s.x, GATE - 0.6], icon: 'flag', text: name, name, note, find: 'jump jumping parkour course beach water' })); }
  games() {
    const at = (s) => [s.x, GATE - 0.6]; const l = SITES.filter((s) => this.list[s.id]?.open && this.list[s.id].by !== this.me.id).map((s) => { const co = this.list[s.id]; const b = co.best[0]; return { pic: 'course-spin', name: co.by ? `${esc(co.name)}'s jumping course` : 'Jumping course', note: `${co.price ? `${fmt(co.price)} to try` : 'Free'}${b ? `. Best: ${esc(b[1])}, ${clockTime(b[2])}` : '. Nobody has finished it yet'}`, hot: false, at: at(s), where: 'Beach' }; });
    const own = this.mine(); const free = SITES.find((s) => !this.list[s.id]); if (own || free) l.push({ pic: 'course-finish', name: own ? 'Your jumping course' : 'Build your own jumping course', note: own ? (this.list[own].open ? `You earned ${fmt(this.list[own].today)} today` : 'It is not open yet') : `${fmt(SITE_COST)}, and others pay you to try it`, hot: false, at: at(own ? siteOf(own) : free), where: 'Beach' }); return l;
  }
}
