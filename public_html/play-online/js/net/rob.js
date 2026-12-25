// Robbery as you see it: the button behind somebody's back, the warning, the chase with the red bag, and Sly the raccoon.
// The city decides everything. This only shows it, and tells the city when you hold on and when you let go.
import * as THREE from 'three';
import { nameTag } from './nametag.js';
import { Kit, free } from '../kit.js';
import { fmt } from '../state.js';
import { icon, esc } from '../ui.js';
import { REACH, SLOW, RUSH, SMOKE, RUN, keptOf, behind } from './money-rules.js';

const PI = Math.PI; const RED = '#d8402b'; const V = (x, y, z) => new THREE.Vector3(x, y, z);
const NOTES = ['#3fae6a', '#7fd49a', '#d9f5e2']; const PUFF = ['#ffffff', '#dfe5f0', '#b9c3d6'];
const HURRY = 1.2; // whoever was robbed runs a little faster, so catching the thief is possible

export function makeBag() {
  const k = new Kit(); k.ball(0.46, RED, 0, 0.95, -0.52, { s: [1, 1.05, 0.85] }); k.cyl(0.12, 0.2, 0.2, '#a52c1a', 0, 1.36, -0.52); k.cyl(0.2, 0.2, 0.05, '#ffc83d', 0, 0.95, -0.93, { r: [PI / 2, 0, 0], g: 'shiny' }); return k.build();
}
// A raccoon on two legs, with a mask, a striped tail and a red scarf.
function makeSly() {
  const FUR = '#8b93a5'; const DARK = '#3a4056'; const PALE = '#e6e9f0'; const root = new THREE.Group(); const b = new Kit();
  b.box(0.5, 0.56, 0.4, FUR, 0, 0.3, 0, { round: 0.18, seg: 3 }); b.box(0.32, 0.38, 0.12, PALE, 0, 0.36, 0.16, { round: 0.06 }); b.torus(0.2, 0.06, RED, 0, 0.88, 0, { r: [PI / 2, 0, 0] }); b.box(0.12, 0.26, 0.06, RED, 0.14, 0.62, 0.2, { r: [0.1, 0, 0.2], round: 0.02 });
  b.box(0.66, 0.5, 0.52, FUR, 0, 0.9, 0.02, { round: 0.2, seg: 4 }); b.box(0.6, 0.18, 0.1, DARK, 0, 1.12, 0.26, { round: 0.05 }); b.box(0.3, 0.18, 0.2, PALE, 0, 0.95, 0.3, { round: 0.08 }); b.ball(0.06, '#1c1a24', 0, 1.08, 0.42);
  for (const s of [-1, 1]) { b.ball(0.062, '#ffffff', s * 0.15, 1.21, 0.31, { s: [1, 1.15, 0.5] }); b.ball(0.034, '#1c1a24', s * 0.14, 1.21, 0.345); b.ball(0.13, DARK, s * 0.24, 1.42, 0, { s: [1, 1.1, 0.5] }); b.ball(0.07, PALE, s * 0.24, 1.42, 0.05, { s: [1, 1.1, 0.5] }); }
  root.add(b.build()); const t = new Kit(); for (let i = 0; i < 6; i++) t.ball(0.17 - Math.abs(i - 2) * 0.016, i % 2 ? DARK : FUR, 0, 0.06 + i * 0.16, -0.05 * i, { s: [1, 0.8, 1] }); const tail = t.build(); tail.position.set(0, 0.42, -0.2); tail.rotation.x = -0.95; root.add(tail);
  const limb = (len, w) => { const k = new Kit(); k.box(w, len, w, DARK, 0, -len, 0, { round: w * 0.4 }); return k.build(); }; const L = [[-0.13, 0.36], [0.13, 0.36], [-0.3, 0.78], [0.3, 0.78]].map(([x, y], i) => { const m = limb(i < 2 ? 0.32 : 0.34, 0.14); m.position.set(x, y, 0); root.add(m); return m; });
  root.userData = { L, tail }; root.scale.setScalar(0.95); return root;
}

export class Rob {
  constructor(ctx) {
    Object.assign(this, ctx); this.name = 'rob'; this.runs = []; this.bags = new Map(); this.sly = null; this.grab = null; this.warn = 0; this.html = ''; this.look = null; this.hints = new Map();
    const add = (id, tag = 'div') => { const el = document.createElement(tag); el.id = id; el.hidden = true; document.querySelector('#hud').append(el); return el; };
    this.box = add('chase'); this.btn = add('grab', 'button'); this.btn.type = 'button'; this.btn.innerHTML = '<i class="prog"></i><kbd>F</kbd><span></span>'; this.word = this.btn.querySelector('span'); this.bar = this.btn.querySelector('.prog');
    this.btn.addEventListener('pointerdown', (e) => { e.preventDefault(); this.snd.wake(); this.btn.setPointerCapture(e.pointerId); this.hold(); }); for (const k of ['pointerup', 'pointercancel']) this.btn.addEventListener(k, () => this.letGo());
    addEventListener('keydown', (e) => { if (e.code === 'KeyF' && !e.repeat && e.target.tagName !== 'INPUT') this.hold(); }); addEventListener('keyup', (e) => { if (e.code === 'KeyF') this.letGo(); }); addEventListener('blur', () => this.letGo());
    this.box.addEventListener('click', (e) => { if (e.target.closest('[data-off]')) this.me.act('ride', null).then((r) => r.err && this.ui.no(r.err)); });
    const on = (k, f) => this.me.on(k, f); on('smoke', (d) => this.puff(d)); on('sly', (d) => this.slyAt(d)); on('slyGone', (d) => { this.snd.play('win'); this.ui.toast('shield', '', d.text); });
    on('grabbed', (d) => { this.warn = this.t + d.left; this.by = d.name; this.snd.play('bad'); if (navigator.vibrate) navigator.vibrate([80, 60, 80]); this.draw(); }); on('grabSafe', () => { this.warn = 0; this.snd.play('win'); this.ui.toast('shield', 'You kept your cash', `${this.by || 'The thief'} got nothing.`); this.draw(); });
    on('grabOff', (d) => { this.grab = null; if (d.why) this.ui.no(d.why); }); on('robbed', () => { this.warn = 0; this.told = this.t; this.snd.play('bad'); if (navigator.vibrate) navigator.vibrate(250); }); on('robEnd', (d) => this.over(d));
  }
  get t() { return performance.now() / 1000; }
  set(d) {
    const had = this.carrying(); const old = new Set(this.runs.map((r) => r.id)); this.runs = (d?.runs || []).map((r) => ({ ...r, end: this.t + r.left, free: this.t + r.head })); this.slyOn = !!d?.sly; if (!this.slyOn) this.slyAt(null); for (const r of this.runs) if (!old.has(r.id) && r.left > RUN / 1000 - 3) this.took(r);
    if (!had && this.carrying()) { this.grab = null; this.quick = this.t + RUSH.time; this.snd.play('perfect'); this.world.player.path = []; this.world.player.target = null; } this.draw();
  }
  carrying() { return this.runs.find((r) => r.thief === this.me.id) || null; }
  mine() { return this.runs.find((r) => r.victim === this.me.id) || null; }
  secret() { return [this.sly?.m]; }
  // A bag full of cash is heavy, and somebody who was robbed is in a hurry.
  pace() { return this.carrying() ? (this.t < this.quick ? RUSH.x : SLOW) : this.mine() && !this.me.s.ride ? HURRY : 1; }
  blocked() { return this.carrying() ? 'Bring the bag home first.' : null; }
  // Teleporting is no way out of a grab or a chase.
  tied() { return this.blocked() || (this.warn > this.t ? `Shake off ${this.by || 'the thief'} first.` : null); }
  where(id) { if (id === 'sly') return this.sly; if (id === this.me.id) return this.world.player?.root.position; const o = this.others.who.get(id); return o?.seen && o.m !== 3 ? o : null; }
  target() { const r = this.carrying(); if (r) return { x: r.hide.at[0], z: r.hide.at[1], h: 4, id: 'hide' }; const m = this.mine(); const p = m && this.where(m.thief); return p ? { x: p.x, z: p.z, h: 4, id: 'thief' } : null; }

  // ---- things that fly around ----
  near(p) { const { focus } = this.world; return p && Math.hypot(p.x - focus.x, p.z - focus.z) < 45; }
  took(r) { const p = this.where(r.victim); if (this.near(p)) { this.world.burst(V(p.x, 1.3, p.z), NOTES, 26, { speed: 3.4, up: 6, life: 1.7, gravity: 7, size: 0.2 }); this.snd.play('siren'); } }
  puff(d) { if (d.id === this.me.id) this.quick = this.t + SMOKE / 1000; if (!this.near(d)) return; this.snd.play('smoke'); for (const y of [0.4, 1.1, 1.8]) this.world.burst(V(d.x, y, d.z), PUFF, 26, { speed: 2.6, up: 1.1, life: 2.3, gravity: 0.4, size: 0.75 }); }
  // What is still in the bag, a little less every second.
  left(r) { return r.thief === 'sly' ? r.bag : keptOf(r.bag, RUN - (r.end - this.t) * 1000); }
  // Banknotes fall out behind whoever runs with the bag, so there is a trail to follow.
  trail(dt) { this.drip = (this.drip || 0) + dt; if (this.drip < 0.3) return; this.drip = 0; for (const r of this.runs) { const p = this.where(r.thief); if (this.near(p) && (r.thief === 'sly' || this.left(r) < r.bag)) this.world.burst(V(p.x, 1.1, p.z), NOTES, 2, { speed: 0.9, up: 2, life: 1.8, gravity: 5, size: 0.19 }); } }

  // ---- grabbing ----
  // Whoever stands with their back to you, close enough to reach.
  inReach(front = false) {
    const { me, world } = this; const p = world.player?.root.position; if (!p || !this.hooks.canMeet() || (me.s.ride && (world.player.speed || 0) > 2) || this.ui.open || me.city.off.includes('robbery') || this.runs.some((r) => r.thief === me.id)) return null;
    let best = null; let bd = REACH; for (const o of this.others.who.values()) { if (!o.seen || o.m === 3 || !o.root?.visible) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd && (front || behind(o, p.x, p.z))) { bd = d; best = o; } } return best;
  }
  // The city says whether you can rob them, and why not. Asked again every second, because it changes.
  ask(o) {
    if (!o) { this.look = null; return; } if (this.look?.id !== o.id) this.look = { id: o.id, name: o.p.name, from: this.t, next: 0, why: undefined }; const l = this.look; if (this.t < l.next) return; l.next = this.t + 1;
    this.me.act('robLook', o.id).then((r) => { l.why = r.err || r.why; });
  }
  // The reason shows by itself for a few seconds when you stop behind somebody, and not again for a while. Pressing F always shows it.
  reason() {
    const l = this.look; if (!l?.why) return null; const k = `${l.id}/${l.why}`; const was = this.hints.get(k); if (was > this.t - 4) return l.why; if (was > this.t - 90 || this.t - l.from < 0.4 || (this.world.player.speed || 0) > 0.5) return null; this.hints.set(k, this.t); return l.why;
  }
  async hold() {
    const c = this.carrying(); if (c) { if (!c.smoke && !this.ui.open && this.hooks.canMeet()) { c.smoke = true; this.me.act('robSmoke').then((r) => r.err && this.ui.no(r.err)); } return; }
    const o = this.prey; if (!o && !this.grab && this.inReach(true)) { this.ui.no('Get behind them first.'); return; } if (o && this.look?.why && !this.grab) { this.hints.set(`${o.id}/${this.look.why}`, this.t); this.snd.play('no'); return; } if (!o || this.grab || this.ui.open || !this.hooks.canMeet()) return; const g = this.grab = { id: o.id, name: o.p.name, from: this.t, time: 0 }; const r = await this.me.act('rob', o.id); if (this.grab !== g) { if (!r.err) this.me.act('robStop'); return; } if (r.err) { this.grab = null; this.ui.no(r.err); return; } g.from = this.t; g.time = r.time;
  }
  letGo() { const g = this.grab; if (!g) return; this.grab = null; if (g.time) this.me.act('robStop'); }

  // The news says the same thing again, so it is left out for the people it is about.
  knows() { return this.t - (this.told || -9) < 2; }

  // ---- how it ended ----
  over(d) {
    this.told = this.t; const { ui, snd, me } = this; const own = d.thief === me.id; const lost = d.victim === me.id; const f = fmt; this.warn = 0; const good = () => { snd.play('big'); this.hooks.cheer(); };
    if (d.by === me.id) { good(); ui.toast('shield', `You caught ${d.name}!`, `${lost ? `Your ${f(d.bag)} is back.` : `${d.victimName} has the ${f(d.bag)} back.`}${d.fine ? ` ${d.name} paid you ${f(d.fine)}.` : d.prize ? ` You got a ${f(d.prize)} reward.` : ''}`); }
    else if (own) { if (d.how === 'away') { good(); ui.toast('coin', `You got away with ${f(d.lost)}`, d.lost < d.bag ? `${f(d.bag - d.lost)} fell out of the bag on the way.` : 'Not one banknote fell out!'); } else { snd.play('bad'); ui.toast('shield', d.how === 'caught' ? `${d.byName} caught you` : 'You lost the bag', d.how === 'caught' ? `${d.victimName} has everything back${d.fine ? `, and you paid ${f(d.fine)}` : ''}.` : `${d.victimName} has everything back.`); } }
    else if (lost) { if (d.how === 'away') { snd.play('no'); ui.toast('shield', `${d.name} got away with ${f(d.lost)}`, `${d.lost < d.bag ? `${f(d.bag - d.lost)} fell out and is yours again. ` : ''}Nobody can rob you for a while. Money on your card is always safe.`); } else { snd.play('win'); ui.toast('shield', `Your ${f(d.bag)} is back`, d.how === 'caught' ? `${d.byName} caught ${d.name} for you.` : `${d.name} lost the bag.`); } if (d.first) { const tell = () => (this.hooks.canMeet() && !ui.open ? ui.robbed(d) : setTimeout(tell, 1500)); setTimeout(tell, 1800); } }
  }

  // ---- Sly ----
  slyAt(d) {
    if (!d) { if (this.sly) { free(this.sly.m); this.sly.tag.remove(); this.sly = null; } return; } if (!this.sly) { const m = makeSly(); m.traverse((q) => { if (q.isMesh) q.castShadow = true; }); const tag = document.createElement('div'); tag.className = 'who'; tag.innerHTML = `<div><div class="tagname">${nameTag({ name: 'Sly', wanted: true })}</div></div>`; this.tags.append(tag); this.world.scene.add(m); this.sly = { m, tag, x: d.x, z: d.z, f: d.f, v: 0 }; }
    // Positions come twice a second, so he walks to where he will be when the next one comes.
    const s = this.sly; s.to = [d.x + Math.sin(d.f) * d.v * 0.5, d.z + Math.cos(d.f) * d.v * 0.5]; s.left = 0.5; s.tf = d.f; s.go = d.v; if (Math.hypot(s.x - d.x, s.z - d.z) > 9) { s.x = d.x; s.z = d.z; }
  }
  drawSly(dt) {
    const s = this.sly; if (!s) return; if (s.left > 0) { const k = Math.min(1, dt / s.left); s.x += (s.to[0] - s.x) * k; s.z += (s.to[1] - s.z) * k; s.left -= dt; } else s.go = 0; let a = s.tf - s.f; while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; s.f += a * Math.min(1, dt * 9); s.v += (s.go - s.v) * Math.min(1, dt * 8);
    const { L, tail } = s.m.userData; const w = Math.sin(this.t * (s.v > 4.5 ? 15 : 8)) * Math.min(0.95, s.v * 0.18); L[0].rotation.x = w; L[1].rotation.x = -w; L[2].rotation.x = -w; L[3].rotation.x = w; tail.rotation.z = Math.sin(this.t * 5) * 0.25; const crouch = s.v > 0.3 && s.v < 4.5 ? 0.22 : 0; s.m.position.set(s.x, this.world.groundY(s.x, s.z) + Math.abs(w) * 0.06, s.z); s.m.rotation.set(crouch, s.f, 0);
    const q = this.shown() && Math.hypot(s.x - this.world.focus.x, s.z - this.world.focus.z) < 45 && this.project(V(s.x, 2, s.z)); s.tag.hidden = !q; if (q) s.tag.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`;
  }
  shown() { return !document.querySelector('#hud').hidden; }

  // ---- every frame ----
  update(dt) {
    this.drawSly(dt); this.drawBags(); if (this.runs.length) this.trail(dt); const c = this.carrying(); document.body.classList.toggle('chased', !!c && this.shown()); const o = this.grab ? null : this.inReach(); this.prey = o; if (!this.grab) this.ask(o);
    if (this.grab?.time && this.ui.open) this.letGo();
    const g = this.grab; if (g?.time && this.t > (this.beat || 0)) { this.beat = this.t + 0.5; this.snd.play('heart'); } const bomb = c && !c.smoke; const why = !g && o ? this.reason() : null; const show = !!(bomb || g || why || (o && this.look.why === null)); this.btn.classList.toggle('cannot', !!why); this.btn.classList.toggle('bomb', !!bomb); if (this.btn.hidden === show) this.btn.hidden = !show; if (show) { const w = bomb ? 'Throw your smoke bomb' : why ? esc(why) : g ? `Taking ${esc(g.name)}'s cash` : `Hold to grab ${esc(o.p.name)}'s cash`; if (w !== this.said) { this.said = w; this.word.innerHTML = w; } this.bar.style.transform = `scaleX(${g?.time ? Math.min(1, (this.t - g.from) / g.time) : 0})`; }
    const n = Math.ceil(this.t * 2); if (n !== this.tock) { this.tock = n; if (this.runs.length || this.html || this.warn) this.draw(); }
  }
  // The red bag, on the back of whoever runs with it.
  drawBags() {
    for (const [id, b] of this.bags) if (!this.runs.some((r) => r.id === id)) { if (b.o.parent) free(b.o); this.bags.delete(id); }
    for (const r of this.runs) { const on = r.thief === 'sly' ? this.sly?.m : r.thief === this.me.id ? this.world.player?.person : this.others.who.get(r.thief)?.person; const root = on?.parent; if (!root) continue; const b = this.bags.get(r.id); if (b?.on === on) continue; if (b?.o.parent) free(b.o); const o = makeBag(); on.add(o); this.bags.set(r.id, { o, on }); }
  }
  draw() {
    const { me } = this; let h = ''; let cls = ''; const s = (r) => Math.max(0, Math.ceil(r.end - this.t)); const row = (ic, a, b, n, more = '') => `${icon(ic)}<span><b>${a}</b><small>${b}</small></span>${more}<em class="num">${n}</em>`; const get = me.s.ride ? '<button class="btn small gold" data-off type="button">Get off to run</button>' : '';
    const c = this.carrying(); const m = this.mine();
    if (c) h = row('bag', `Run to ${esc(c.hide.name)}!`, this.left(c) < c.bag ? `${fmt(this.left(c))} left, and it is falling out. Hurry!` : `${fmt(c.bag)} in the bag. Do not let anybody touch you.`, s(c)); else if (this.warn > this.t) { cls = 'hot'; h = row('shield', `${esc(this.by)} is after your cash!`, 'Turn round or walk away, quick.', Math.ceil(this.warn - this.t)); } else if (m) h = row('shield', `${m.thief === 'sly' ? 'Sly' : esc(m.name)} took ${fmt(m.bag)} from you`, m.free > this.t && m.smoke ? 'They are hidden in the smoke. Wait for it to clear.' : `Touch ${m.thief === 'sly' ? 'him' : 'the thief'} before ${esc(m.hide.name)} to get it all back.`, s(m), get);
    else { const p = this.world.player?.root.position; const r = p && this.runs.find((q) => { const w = this.where(q.thief); return w && Math.hypot(w.x - p.x, w.z - p.z) < 50; }); if (r) h = row('shield', `Catch ${esc(r.name)}!`, `${esc(this.ui.name(r.victim))} lost ${fmt(r.bag)}. Touch the thief for a reward.`, s(r), get); }
    if (h === this.html && cls === this.box.className) return; this.html = h; this.box.className = cls; this.box.hidden = !h; this.box.innerHTML = h;
  }
  drop() { document.body.classList.remove('chased'); this.grab = null; this.warn = 0; this.runs = []; this.slyAt(null); this.draw(); }
}
