// The food trucks as you see them: parking one, working in it, the people who come to eat, and ordering at somebody else's window.
import { Timed } from './clock.js';
import * as THREE from 'three';
import { free } from '../kit.js';
import { fmt } from '../state.js';
import { esc, plural } from '../ui.js';
import { makeWalker, freeWalker, posePerson, LOOKS } from '../models.js';
import { putOn } from '../people.js';
import { makeTruck, showTruck } from '../foodtruck.js';
import { renderThumbs } from '../fix.js';
import { Counter, Bits } from '../jobs.js';
import { INGREDIENTS, RUSH } from '../content.js';
import { RIDES } from '../data.js';
import { VIEWS, BOUNDS } from './land.js';
import { COLORS, FOODS, NAME_MAX, NEW_TRUCK, SPOTS, COUNTER, WINDOW, PLACES, FRIENDS, FRIEND_WAIT, TREAT, TREAT_X, placeAt, placeOf, footprint, offRoad, fairPrice, maxPrice, costOf, busyWord, goodOrder, advice } from './truck-rules.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z); const FAR = 60; const KEYS = ['A', 'S', 'D', 'F', 'G']; const GOLD = '#ffc83d';
const TURNS = [0, PI, 0.35, -0.35, PI + 0.35, PI - 0.35, 0.8, -0.8, PI + 0.8, PI - 0.8, PI / 2, -PI / 2]; // ways to park, the one you stand in first
const viewOf = (x, z) => Object.keys(VIEWS).filter((k) => k !== 'city' && k !== 'sea').find((k) => { const [a, b, w, h] = VIEWS[k][1]; return x >= a && x <= a + w && z >= b && z <= b + h; }) || (x > 71 && z > 22 ? 'sea' : 'city');
const windowOf = (t) => placeAt(t, [WINDOW[0] + 1.6, WINDOW[1]]);

// Working in your truck. The city goes on around you, so you can look everywhere and talk while you serve.
class Work extends Counter {
  constructor(area) { super({ el: document.querySelector('#job'), snd: area.snd, thumbs: area.thumbs }, 'truck'); this.a = area; this.w = area.world; this.kind = 'rush job-truck'; this.inWorld = true; this.chat = true; this.scene = this.w.scene; this.camera = this.w.camera; }
  start(t) {
    const w = this.w; const p = w.player; this.food = t.food; this.cup = []; this.slots = Array(COUNTER + FRIENDS).fill(null); this.shown = []; this.sizes = []; const tray = this.tray(t.food);
    this.begin(() => {}, `<div class="orders">${this.slots.map((_, i) => `<button class="order" data-j="serve" data-v="${i}" hidden></button>`).join('')}</div>${tray}`); this.ready = 0; this.hello = 7;
    const quit = this.q('[data-j=quit]'); quit.textContent = 'Close the truck'; const b = document.createElement('div'); b.className = 'btns'; quit.replaceWith(b); b.append(quit); b.insertAdjacentHTML('beforeend', '<button class="btn small gold num" data-j="price"></button>');
    this.old = [w.dist, w.pitch, w.yaw]; w.dist = 11; w.pitch = 0.5; w.yaw = Math.atan2(-Math.cos(t.f), Math.sin(t.f)) + 0.12; w.standing = true; w.boostT = 0; p.path = []; p.target = null; p.v.set(0, 0, 0); p.face = t.f; if (w.pet) w.pet.m.visible = false; this.bits ||= new Bits(this.scene, 80); this.drawCup(); this.say('Open for business!', 'Tap what they want, then tap the customer. Drag to look around.');
  }
  stop() { const w = this.w; const p = w.player; this.active = false; this.el.hidden = true; this.el.innerHTML = ''; this.statH = null; if (this.cupObj) free(this.cupObj); this.cupObj = null; w.standing = false; [w.dist, w.pitch, w.yaw] = this.old; p.person.rotation.set(0, 0, 0); putOn(p.person, p.rideId); if (p.ride) showTruck(p.ride, {}); if (w.pet) w.pet.m.visible = true; }
  finish() { this.a.shut(); }
  on_price() { this.a.price(); }
  at(a, y, b) { const p = this.w.player.root.position; const [x, z] = placeAt({ x: p.x, z: p.z, f: this.w.player.face }, [a, b]); return V(x, p.y + y, z); }
  drawCup() { if (this.cupObj) free(this.cupObj); const o = this.cupObj = this.onCounter(); o.position.copy(this.at(1.05, 1.4, 0.45)); o.rotation.y = this.w.player.face; o.scale.setScalar(0.42); this.scene.add(o); this.bump = 1; }
  on_add(v) { super.on_add(v); this.w.player.work = 0.3; }
  key(e, on) { if (!on || e.repeat) return; const n = +(/^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] || 0); if (n >= 1 && n <= this.all.length) this.on_add(this.all[n - 1]); const s = KEYS.findIndex((k) => e.code === `Key${k}`); if (s >= 0) this.on_serve(s); if (e.code === 'Backspace' || e.code === 'Digit0') this.on_bin(); }
  // A tap on somebody in the street hands them the order, like a tap on what they want.
  tap(ray) { let best = -1; let bd = 1.1; this.slots.forEach((s, i) => { const p = s && this.a.where(s); if (!p) return; const d = Math.min(...[0.5, 1.1, 1.6].map((y) => ray.ray.distanceToPoint(V(p.x, p.y + y, p.z)))); if (d < bd) { bd = d; best = i; } }); if (best >= 0) this.on_serve(best); }
  async on_serve(v) {
    const s = this.slots[+v]; if (!s || this.asked || !this.active) return; const p = this.a.where(s); const [x, y] = p ? this.screen(V(p.x, p.y + 2, p.z)) : [innerWidth / 2, innerHeight / 2]; const ok = this.matches(s); if (!this.cup.length) { this.snd.play('no'); this.hello = 3; this.say('Make it first', 'Tap the things in the bubble, then the customer.'); return; }
    if (!ok) { this.snd.play('bad'); this.pop('Not that one', x, y, 'bad'); if (!s.who) this.a.shake(s); } this.asked = true; const r = await this.a.me.act('truckServe', s.id, [...this.cup]); this.asked = false; if (!this.active || r.wrong) return; if (r.err) { this.a.ui.no(r.err); return; }
    this.snd.play('coin'); if (r.streak > 2) this.snd.play('perfect'); this.pop(`${fmt(r.pay + r.tip)}${r.streak > 1 ? ` x${r.streak}` : ''}`, x, y); if (p) this.bits.burst(V(p.x, p.y + 1.6, p.z), [GOLD, '#ffdf80'], 12, 4); this.hello = Math.min(this.hello, 0); this.cup = []; this.drawCup(); this.mark();
  }
  // Who is at the counter now, each at the same place in the row.
  line(t) {
    const old = this.slots; const friends = t.line.filter((q) => q.who); this.slots = old.map((_, i) => (i < COUNTER ? t.line.find((q) => q.spot === i && q.want) : friends[i - COUNTER]) || null);
    this.slots.forEach((s, i) => { const b = this.el.querySelectorAll('.order')[i]; const id = s ? s.id : null; if (this.shown[i] === id) return; this.shown[i] = id; b.hidden = true; if (!s) return; b.classList.toggle('friend', !!s.who); b.innerHTML = `${s.who ? `<em>${esc(s.name)}</em>` : ''}<span class="wants">${s.want.map((g) => `<img src="${this.thumbs[`ing-${g}`]}" alt="${INGREDIENTS[g][0]}">`).join('')}</span><i class="pat"><u></u></i><kbd>${KEYS[i]}</kbd>`; b.hidden = false; this.sizes[i] = [b.offsetWidth, b.offsetHeight]; b.hidden = true; this.snd.play('message'); }); this.mark();
  }
  update(dt) {
    const { w, a } = this; const p = w.player; const t = a.mine(); this.t += dt; p.path = []; p.target = null; if (w.pet) w.pet.m.visible = false; w.update(dt, { x: 0, y: 0 }, true, null); if (!t) return; if (p.person.userData.on !== 'kitchen') putOn(p.person, 'kitchen');
    // From behind the cook you look into the truck, and from the street you see it as everybody else does.
    const c = this.camera.position; const q = p.root.position; const side = (c.x - q.x) * Math.cos(p.face) - (c.z - q.z) * Math.sin(p.face); if (p.ride) showTruck(p.ride, { open: true, cut: side < 2.2 });
    const row = []; this.slots.forEach((s, i) => { if (!s) return; const b = this.el.querySelectorAll('.order')[i]; const at = a.where(s); const here = at && (s.who || at.there); const v = here && V(at.x, at.y + (s.who ? 2.5 : 2.2), at.z).project(this.camera); const on = !!here && v.z < 1; if (b.hidden === on) b.hidden = !on; if (!on) return; const [wide, tall] = this.sizes[i]; const half = wide / 2 + 6; const x = Math.max(half, Math.min(innerWidth - half, (v.x * 0.5 + 0.5) * innerWidth)); const y = Math.max(tall + 84, (-v.y * 0.5 + 0.5) * innerHeight); row.push({ b, x, y, half, tall }); const f = Math.max(0, Math.min(1, (s.end - a.t) / s.max)); const u = b.querySelector('u'); u.style.transform = `scaleX(${f.toFixed(3)})`; u.style.background = f > 0.5 ? '#22c58b' : f > 0.25 ? GOLD : '#ff5d47'; });
    // Two people close together: their bubbles move apart, or one goes above the other when there is no room.
    row.sort((p1, p2) => p1.x - p2.x); row.forEach((o, i) => { const l = row[i - 1]; if (l && Math.abs(l.y - o.y) < o.tall) { const over = l.x + l.half + o.half - o.x; if (over > 0) { if (o.x + over + o.half <= innerWidth) o.x += over; else o.y = l.y - l.tall - 14; } } o.b.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-100%)`; });
    this.bump = Math.max(0, (this.bump || 0) - dt * 5); if (this.cupObj) this.cupObj.scale.set(0.42 * (1 + this.bump * 0.12), 0.42 * (1 - this.bump * 0.14), 0.42 * (1 + this.bump * 0.12)); this.bits.update(dt); if (this.hello > 0) { this.hello -= dt; if (this.hello <= 0) this.say(''); }
    this.stats(['Served', t.sum.served], ['Streak', t.streak], ['Earned', fmt(t.sum.sales + t.sum.tips)], [placeOf(t.x, t.z).name.replace(/^(the|a) /, '').replace(/^./, (c1) => c1.toUpperCase()), busyWord(t.crowd), t.crowd >= 1.5 ? 'good' : '']); const txt = `Price ${fmt(t.price)}`; const b = this.q('[data-j=price]'); if (b.textContent !== txt) b.textContent = txt;
  }
}

export class Truck extends Timed {
  constructor(ctx) {
    super(); Object.assign(this, ctx); this.name = 'truck'; this.data = { hungry: null, left: 0, on: [] }; this.folk = new Map(); this.treat = 0; this.pics = {}; const { me, snd, ui } = this;
    me.on('truckEnd', (d) => { this.stop(); this.sum(d); });
    me.on('truckFood', (d) => { snd.play('perfect'); this.treat = this.t + TREAT; const p = this.world.player?.root.position; if (p) this.world.burst(V(p.x, 2, p.z), ['#ff7eb6', GOLD, '#ffffff'], 14, { up: 4, speed: 2, size: 0.16 }); ui.toast('coin', `That was good!`, `You paid ${fmt(d.price)} at ${d.name}. You are quicker on your feet for a while.`); });
    me.on('truckLeft', (d) => { snd.play('no'); ui.toast('coin', 'Your order is off', { closed: `${d.name} just closed.`, late: 'It took too long, and you did not pay.', away: 'You walked away from the window.', poor: 'You do not carry enough cash.' }[d.how] || ''); });
  }
  // ---- what is going on ----
  mine() { return this.data.on.find((t) => t.id === this.me.id) || null; }
  tied() { return this.work ? 'Close your truck first.' : null; }
  pace() { return this.t < this.treat ? TREAT_X : 1; }
  set(data) {
    const was = this.data; this.data = data; this.ends = this.t + data.left; const live = new Set();
    for (const t of data.on) {
      const before = was.on.find((o) => o.id === t.id); const good = before && t.sum.served > before.sum.served; if (good) { const o = this.others.who.get(t.id); if (o) o.cook = this.others.t + 0.7; }
      for (const q of t.line) { q.end = this.t + q.left; q.truck = t.id; const key = `${t.id}/${q.id}`; live.add(key); if (q.who) continue; const f = this.folk.get(key) || { key, look: q.look, v: 0, size: 0 }; f.t = t; f.q = q; f.to = placeAt(t, SPOTS[q.spot]); this.folk.set(key, f); }
      for (const [key, f] of this.folk) if (f.t.id === t.id && !live.has(key) && !f.bye) { f.bye = good ? 'happy' : 'sad'; if (!good && this.work && t.id === this.me.id && f.there && f.q.want) { this.snd.play('no'); this.work.pop('Left hungry', ...this.work.screen(V(f.x, 2, f.z)), 'bad'); } }
    }
    for (const [key, f] of this.folk) if (!live.has(key) && !f.bye) f.bye = 'sad'; for (const f of this.folk.values()) if (f.bye && !f.off) { f.off = 2.6; f.to = placeAt(f.t, [8.5, SPOTS[f.q.spot][1] + (f.q.spot % 2 ? 4 : -4)]); }
    const key = data.on.filter((t) => t.id !== this.me.id).map((t) => `${t.id}${t.x}${t.z}${t.f}`).join(); if (key !== this.key) { this.key = key; this.world.solid('truck', { rounds: data.on.filter((t) => t.id !== this.me.id).flatMap((t) => [-1.6, 0, 1.6].map((b) => [...placeAt(t, [0, b]), 1.15])) }); }
    const t = this.mine(); if (!t) this.stop(); else if (this.work) this.work.line(t); else if (!this.world.player) return; else { if (this.ui.open && this.ui.closable) this.ui.close(); if (this.hooks.canMeet()) { this.hooks.enter(this.work = this.kept ||= new Work(this)); this.work.start(t); this.work.line(t); this.snd.play('win'); } else this.me.act('truckClose'); } this.ui.refresh();
  }
  stop() { const w = this.work; if (!w) return; this.work = null; this.hooks.leave(); w.stop(); }
  drop() { this.stop(); this.data = { ...this.data, on: [] }; for (const f of this.folk.values()) if (f.m) freeWalker(f.m); this.folk.clear(); this.treat = 0; }
  shut() { if (this.closing) return; this.closing = true; this.snd.play('tap'); this.me.act('truckClose').then((r) => { this.closing = false; if (r.err) this.ui.no(r.err); }); }
  // Where a customer stands now. Real people stand where they stand.
  where(q) { if (q.who) { const p = this.hooks.person(q.who); return p ? { x: p.x, y: p.y, z: p.z } : null; } const f = this.folk.get(`${q.truck}/${q.id}`); return f?.m ? { x: f.x, y: f.m.position.y, z: f.z, there: f.there } : null; }
  shake(q) { const f = this.folk.get(`${q.truck}/${q.id}`); if (f) f.no = 0.5; }

  update(dt) {
    const c = this.world.focus; let built = 0;
    for (const [key, f] of this.folk) {
      if (f.x === undefined) { const [x, z] = placeAt(f.t, [8, SPOTS[f.q.spot][1] + (f.q.spot % 2 ? 4 : -4)]); f.x = x; f.z = z; } const dx = f.to[0] - f.x; const dz = f.to[1] - f.z; const d = Math.hypot(dx, dz); const wait = f.off > 1.9 && f.bye === 'happy'; const go = d > 0.05 && !wait; const step = Math.min(d, 4.6 * dt); if (go) { f.x += (dx / d) * step; f.z += (dz / d) * step; } f.there = !f.bye && d < 0.6;
      if (f.off) { f.off -= dt; if (f.off < 0.4) f.size -= dt * 3; if (f.off <= 0) { if (f.m) freeWalker(f.m); this.folk.delete(key); continue; } } else f.size = Math.min(1, f.size + dt * 4);
      const far = Math.hypot(f.x - c.x, f.z - c.z) > FAR; if (far) { if (f.m) f.m.visible = false; continue; } if (!f.m) { if (built++) continue; f.m = makeWalker(LOOKS[f.look % LOOKS.length]); this.world.scene.add(f.m); }
      const [tx, tz] = placeAt(f.t, [0, SPOTS[f.q.spot][1]]); const want = go ? Math.atan2(dx, dz) : Math.atan2(tx - f.x, tz - f.z); let a = want - (f.face ?? want); while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; f.face = (f.face ?? want) + a * Math.min(1, dt * 10); f.no = Math.max(0, (f.no || 0) - dt);
      f.m.visible = true; f.m.position.set(f.x, this.world.groundY(f.x, f.z) + (wait ? Math.abs(Math.sin(this.t * 11)) * 0.28 : 0), f.z); f.m.rotation.y = f.face + (f.no ? Math.sin(f.no * 40) * 0.3 : 0); f.m.scale.setScalar(Math.max(0.01, f.size)); posePerson(f.m, this.t + f.look, go ? 4.6 : 0);
    }
  }

  // ---- opening your truck ----
  // The first way to park here that keeps the truck and its customers off the street and out of the walls.
  park() {
    const p = this.world.player; const { x, z } = p.root.position; const { blocks, rounds, more } = this.world; const walls = [...blocks, ...(more?.blocks || [])]; const posts = [...rounds, ...(more?.rounds || [])];
    const free1 = ([a, b]) => a > BOUNDS.x0 && a < BOUNDS.x1 && b > BOUNDS.z0 && b < BOUNDS.z1 && !this.world.isSea?.(a, b) && !walls.some(([x0, z0, x1, z1]) => a > x0 - 0.25 && a < x1 + 0.25 && b < z0 + 0.25 && b > z1 - 0.25) && !posts.some(([q, w, r]) => Math.hypot(a - q, b - w) < r + 0.25);
    for (const turn of TURNS) { const f = Math.round((p.face + turn) * 100) / 100; const at = { x, z, f }; if (offRoad(at) && footprint(at).every(free1)) return at; } return null;
  }
  open() {
    const at = this.park(); if (!at) { this.ui.no('No room for customers here. Park a bit away from walls and the street.'); return; } const old = this.me.s.truck; const f = this.form = { ...NEW_TRUCK, ...old }; f.name ||= `${this.me.s.player.name}'s ${FOODS[f.food][0]}`.slice(0, NAME_MAX); f.own = !!old; f.price ||= fairPrice(this.me.topRank()); this.panel(at);
  }
  pic(look) { const k = `${look.color}/${look.food}/${look.name}`; return (this.pics[k] ||= renderThumbs([['t', () => makeTruck(look), -1.05, 0.22, 0.74]]).t); }
  // What the price does, said while it is typed.
  word(n) { const fair = fairPrice(this.me.topRank()); const u = n / fair; return !n ? `People usually pay about ${fmt(fair)}.` : `${u > 1.8 ? 'Almost nobody will pay that.' : u > 1.25 ? 'Expensive. Fewer people come, but each one pays more.' : u >= 0.8 ? 'A fair price.' : 'Cheap! Expect a long line.'} The food costs you ${fmt(costOf(this.me.topRank()))} for each one.`; }
  // A box for the price. There is no button for the highest one, because that is never a good idea.
  box(act, go, v) { this.ui.notes.truck = (n) => this.word(n); return `<div class="amount"><label class="money"><i>$</i><input class="field num" data-amt="truck" data-most="${maxPrice(this.me.topRank())}" data-min="1" inputmode="decimal" autocomplete="off" maxlength="8" value="${v}" aria-label="Your price"></label><button class="btn gold" data-a="${act}" data-use="truck">${go}</button><p class="muted num" data-note="truck">${this.word(v)}</p></div>`; }
  panel(at) {
    const { ui } = this; const f = this.form; const place = placeOf(at.x, at.z); const hungry = this.data.hungry === place.id; const keep = () => { const i = ui.sheet.querySelector('#tk-name'); if (i && i.value.trim() !== f.name) { f.name = i.value.trim().slice(0, NAME_MAX); f.own = true; } const n = +ui.sheet.querySelector('[data-amt=truck]')?.value; if (n) f.price = n; };
    ui.show(`<header>${ui.img('ride-truck')}<div><h2>Open your food truck</h2><p>${place.id === 'quiet' ? 'Not many people walk by here.' : `You are at ${place.name}. ${hungry ? 'Everybody here is very hungry right now!' : this.data.hungry ? `The hungriest place right now is ${PLACES.find((p) => p.id === this.data.hungry).name}.` : ''}`}</p></div></header><div class="stack truckform"><img class="big" src="${this.pic(f)}" alt=""><div><label class="lab" for="tk-name">Its name</label><input id="tk-name" class="field" maxlength="${NAME_MAX}" autocomplete="off" value="${esc(f.name)}"></div><div><span class="lab">What do you cook?</span><div class="goods foods">${Object.keys(FOODS).map((k) => `<button class="food ${f.food === k ? 'on' : ''}" data-a="food" data-v="${k}" aria-pressed="${f.food === k}">${ui.img(`food-${k}`)}<b>${FOODS[k][0]}</b></button>`).join('')}</div></div><div><span class="lab">Colour</span><div class="dots">${Object.entries(COLORS).map(([k, [n, c]]) => `<button style="--c:${c}" class="${f.color === k ? 'on' : ''}" data-a="color" data-v="${k}" aria-label="${n}"></button>`).join('')}</div></div><div><span class="lab">Your price</span>${this.box('open', 'Open the window', f.price)}</div></div>`, {
      food: (v) => { keep(); f.food = v; if (!f.own) f.name = `${this.me.s.player.name}'s ${FOODS[v][0]}`.slice(0, NAME_MAX); ui.lastHtml = null; this.panel(at); }, color: (v) => { keep(); f.color = v; this.panel(at); },
      open: async (v) => { keep(); f.price = +v; const p = this.world.player; p.face = at.f; p.root.rotation.y = at.f; const r = await ui.ask('truckOpen', f.name, f.color, f.food, +v, at.f); if (r) this.snd.play('coin'); },
    }, { cls: 'large' });
  }
  price() { const t = this.mine(); if (!t) return; const { ui } = this; ui.show(`<header>${ui.img('ride-truck')}<div><h2>Change your price</h2><p>Now it is ${fmt(t.price)}. It counts for the next customers.</p></div></header>${this.box('set', 'Set the price', t.price)}`, { set: async (v) => { if (await ui.ask('truckPrice', +v)) { this.snd.play('coin'); ui.close(); } } }); }
  sum(d) {
    const { ui } = this; const row = (a, b, cls = '') => `<li class="between"><span>${a}</span><b class="${cls}">${b}</b></li>`; this.snd.play(d.profit > 0 ? 'win' : 'tap'); if (d.served >= 10) this.hooks.cheer();
    ui.show(`<header>${ui.img('ride-truck')}<div><h2>${d.served ? `You served ${plural(d.served, 'customer')}` : 'Closed again'}</h2><p>${esc(d.name)}${d.best > 2 ? `, with ${d.best} right in a row` : ''}</p></div></header><div class="stack"><ul class="box num">${row('Food sold', fmt(d.sales), 'good')}${row('Tips', fmt(d.tips), 'good')}${row('Paid for the food', `-${fmt(d.cost)}`, 'bad')}${row('<b>You made</b>', fmt(d.profit), d.profit >= 0 ? 'good' : 'bad')}</ul>${d.lost ? `<p class="muted">${d.lost === 1 ? 'One person' : `${d.lost} people`} left without food.</p>` : ''}<p class="talk">${advice(d)}</p>${d.profit > 0 ? '<p class="muted">The money is in your pocket, as cash.</p>' : ''}<button class="btn gold wide" data-a="ok">Good work!</button></div>`, { ok: () => ui.close() });
  }

  // ---- ordering at somebody's window ----
  order(id) {
    const t = this.data.on.find((q) => q.id === id); if (!t) return; const { ui } = this; const { base, extras } = RUSH[t.food]; const l = this.want?.id === id && this.want.food === t.food ? this.want.l : [base[0]]; this.want = { id, food: t.food, l }; const cell = (g) => `<button class="ing ${l.includes(g) ? 'on' : ''}" data-a="add" data-v="${g}" aria-pressed="${l.includes(g)}">${ui.img(`ing-${g}`)}<span>${INGREDIENTS[g][0]}</span></button>`;
    ui.show(`<header><img src="${this.pic(t)}" alt=""><div><h2>${esc(t.name)}</h2><p>${esc(t.who)} cooks it for you. It costs ${fmt(t.price)} in cash, and you pay when you get it.</p></div></header><div class="stack"><div><span class="lab">Pick one</span><div class="pickings">${base.map(cell).join('')}</div></div><div><span class="lab">What do you want with it?</span><div class="pickings">${extras.map(cell).join('')}</div></div><button class="btn gold wide" data-a="ask" ${this.me.canPay(t.price, 'snacks') ? '' : 'disabled'}>${this.me.canPay(t.price, 'snacks') ? `Order for ${fmt(t.price)}` : 'You do not carry enough cash'}</button></div>`, {
      add: (g) => { const n = l.includes(g) ? (base.includes(g) ? l : l.filter((x) => x !== g)) : [...(base.includes(g) ? l.filter((x) => !base.includes(x)) : l), g]; if (goodOrder(t.food, n)) this.want.l = n; this.order(id); },
      ask: async () => { if (await ui.ask('truckOrder', id, this.want.l)) { this.snd.play('pop'); ui.close(); ui.toast('coin', 'Ordered!', `Stay at the window. ${t.who} has ${FRIEND_WAIT} seconds to make it.`); } },
    }); ui.view = () => (this.data.on.some((q) => q.id === id) ? this.order(id) : ui.close());
  }
  near(x, z) {
    const { me, world } = this; const p = world.player; let best = null; const waiting = this.data.on.some((t) => t.line.some((q) => q.who === me.id)); if (!waiting) for (const t of this.data.on) { if (t.id === me.id) continue; const [a, b] = windowOf(t); const d = Math.hypot(a - x, b - z); if (d < 3 && (!best || d < best.d)) best = { d: d * 0.7, id: `truck-${t.id}`, label: `Order at ${esc(t.name)}`, go: () => this.order(t.id) }; }
    if (!best && me.s.ride === 'truck' && p.rideId === 'truck' && (p.speed || 0) < 0.5 && !me.city.off.includes('trucks')) best = { d: 1.9, id: 'truck-open', label: 'Open your truck', go: () => this.open() }; return best;
  }
  pins() { const own = this.me.s.rides.includes('truck'); const h = own && PLACES.find((p) => p.id === this.data.hungry); return [...this.data.on.map((t) => { const at = windowOf(t); return { view: viewOf(t.x, t.z), id: `truck-${t.id}`, x: t.x, z: t.z, at, icon: 'coin', text: t.name, name: t.name, note: `${t.id === this.me.id ? 'Your' : `${t.who}'s`} food truck. ${FOODS[t.food][0]} for ${fmt(t.price)}` }; }), ...(h ? [{ view: viewOf(...h.at), id: 'truck-hungry', x: h.at[0], z: h.at[1], at: h.at, icon: 'coin', text: 'Hungry people', name: 'Hungry people', note: 'A good place for your food truck right now' }] : [])]; }
  games() {
    const own = this.me.s.rides.includes('truck'); const h = PLACES.find((p) => p.id === this.data.hungry); const left = Math.max(1, Math.ceil(((this.ends || 0) - this.t) / 60)); const l = this.data.on.filter((t) => t.id !== this.me.id).map((t) => ({ pic: 'ride-truck', name: esc(t.name), note: `${esc(t.who)} sells ${FOODS[t.food][0].toLowerCase()} for ${fmt(t.price)} at ${placeOf(t.x, t.z).name}`, hot: true, at: windowOf(t), where: 'Right now' }));
    if (own && h) l.push({ pic: 'ride-truck', name: `Hungry people at ${h.name}`, note: `A good place for your food truck for ${plural(left, 'more minute')}`, hot: this.me.s.ride === 'truck', at: h.at, where: 'Right now' }); if (!own) l.push({ pic: 'ride-truck', name: 'Your own food truck', note: `Buy one in your garage for ${fmt(RIDES.truck.cost)}, drive it anywhere and sell food`, hot: false, at: [-48.8, -7.6], where: 'Climb Street' }); return l;
  }
  secret() { return [...this.folk.values()].map((f) => f.m).filter(Boolean); }
}
