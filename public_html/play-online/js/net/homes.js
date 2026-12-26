// Homes on the street: the houses and gardens people see, the garden editor, and the screens for buying, decorating and visiting.
import * as THREE from 'three';
import { Kit, free, sign } from '../kit.js';
import { Home } from '../home.js';
import { fmt } from '../state.js';
import { icon, esc, plural } from '../ui.js';
import { FURNITURE } from '../content.js';
import { posePet } from '../pets.js';
import { makePal } from './others.js';
import { simple } from '../loft.js';
import { buildGarden, buildHouse, buildYard, PADS, HOUSE_SIZE } from '../garden.js';
import { PLOTS, plotAt, plotName, gateOf, HOUSES, HOUSE_ORDER, HOUSE_WALLS, HOUSE_ROOFS, HOUSE_DOORS, HOUSE_NOTES, FEES, gardenSpot, moving, houseBack, homeOf, GARDEN, gardenFits, charm } from './homes-rules.js';
import { NIGHTS, started } from './rules.js';
import { isPlant, stageOf, leftOf, waitWords, plantsIn, PLANT_MAX, RIPE } from './plant-rules.js';

const CROP = { berry: ['#f0302f', '#3fa35b'], sunflower: ['#ffc83d', '#6b4326'], pumpkin: ['#ff8a1f', '#3f8f4d'] };
const FAR = 125; const CLEAR = 19; /* from here on gardens are drawn with less detail */ const PASSING = 11; /* the same, while you fly over them */ const HIGH = { cabin: 5.6, family: 8.2, villa: 7.3, mansion: 10 };

export class Garden extends Home {
  get list() { return this.game.s.house.garden; }
  fits(it, skip) { return gardenFits(this.list, it, skip); }
  mine(id) { return !!FURNITURE[id].out; }
  model(it) { return isPlant(it.id) ? it.id + stageOf(it, Date.now()) : it.id; }
  measure() { this.n = GARDEN.w; this.m = GARDEN.d; }
  build() { [...this.shell.children].forEach(free); const k = new Kit(); k.at(0, 0, -6.9); buildYard(k); k.box(16, 0.4, 20, '#93d877', 0, -0.42, 3); buildHouse(k, this.game.s.house); k.at(); this.shell.add(k.build()); }
  // The path is always free, so you stand there.
  stand() { this.me.position.set(-0.1, 0.12, 2.3); if (this.pet) this.pet.position.set(0.75, 0.12, 2.7); }
  draw() { this.statEl.innerHTML = `<div><small>Charm</small><b>${charm(this.game.s.house)}</b></div>`; this.tray('Get garden things', ''); }
  h_shop() { this.ui().homeShop(true); }
  h_place(id) { if (isPlant(id) && plantsIn(this.list) >= PLANT_MAX) { this.snd.play('no'); this.ui().toast('home', `${PLANT_MAX} plants is the most`, 'You cannot look after more than that.'); return; } super.h_place(id); }
  frame(tall) { return { dist: tall ? Math.max(34, 27 * (innerHeight / innerWidth)) : 20, y: 0.6, look: -1.2 }; }
}

export class Homes {
  constructor(ctx) {
    Object.assign(this, ctx); this.name = 'homes'; this.view = 'homes'; this.data = { open: null, list: [] }; this.all = []; this.built = {}; this.todo = []; this.told = new Set(); const { ui, me } = ctx; me.on('watered', (d) => { this.snd.play('message'); ui.toast('heart', `${d.name} watered your plants`, `The ${FURNITURE[d.id].name.toLowerCase()} will be ready sooner.`); });
    ui.addApp('homes', ['Homes', 'home', '#12a871'], () => this.app()); me.on('liked', (d) => { this.snd.play('perfect'); ui.toast('heart', `${d.name} likes your house`, `"${HOUSE_NOTES[d.note]}"${d.tip ? ` The city adds ${fmt(d.tip)} for your open house.` : ''}`); });
    // Two gate signs by the street say where the homes begin.
    const k = new Kit(); for (const z of [-7, 7]) { for (const s of [-1.5, 1.5]) { k.box(0.4, 3.4, 0.4, '#ffffff', -65.6, 0, z + s, { round: 0.06 }); k.ball(0.28, '#ffc83d', -65.6, 3.6, z + s, { g: 'shiny', seg: 10, rows: 8 }); } k.box(0.3, 1.2, 2.8, '#12a871', -65.6, 2, z, { round: 0.06 }); } const g = k.build();
    for (const z of [-7, 7]) for (const s of [1, -1]) { const q = sign('HOMES', { w: 2.6, h: 0.95 }); q.position.set(-65.6 + s * 0.17, 2.6, z); q.rotation.y = (s * Math.PI) / 2; g.add(q); } this.world.scene.add(g); this.set(this.data);
  }
  house(plot) { return this.all.find((h) => h.plot === plot) || null; }
  mine() { return this.data.list.find((h) => h.id === this.me.id) || null; }
  free() { return PLOTS.filter((p) => !this.house(p.id)); }

  // ---- the street ----
  set(data) {
    const changed = JSON.stringify(data.list) !== JSON.stringify(this.all); this.data = data; this.all = data.list; if (changed && this.ui.app === 'homes') this.ui.refresh(); const blocks = []; const walls = []; const pads = []; const rounds = [-8.5, -5.5, 5.5, 8.5].map((z) => [-65.6, z, 0.25]);
    for (const p of PLOTS) {
      const h = this.house(p.id); const sig = h ? JSON.stringify([h.name, h.size, h.wall, h.roof, h.door, h.garden, h.likes]) : null; const old = this.built[p.id]; if ((old?.sig || null) !== sig) this.todo.push(p.id); if (!h) continue;
      const [w, d] = HOUSE_SIZE[h.size]; blocks.push([p.x - w / 2, p.z + d / 2, p.x + w / 2, p.z - d / 2]); walls.push([p.x - w / 2, HIGH[h.size], p.z - d / 2, p.x + w / 2, p.z + d / 2]);
      for (const it of h.garden) { const q = gardenSpot(it); const x0 = p.x + q.x - q.a / 2; const z0 = p.z + q.z - q.b / 2; if (it.id in PADS) { if (PADS[it.id]) pads.push({ x0, z0, x1: x0 + q.a, z1: z0 + q.b, y: PADS[it.id] }); } else blocks.push([x0 + 0.15, z0 + q.b - 0.15, x0 + q.a - 0.15, z0 + 0.15]); }
    }
    this.world.solid('homes', { blocks, walls, rounds, pads }); const key = this.free().map((p) => p.id).join(); if (key !== this.freeKey) { this.freeKey = key; this.empty(); } this.balloons(); this.ui.refresh();
  }
  // Places nobody lives in yet: a lawn with a board on it, all in one model.
  empty() {
    if (this.lawns) free(this.lawns); const k = new Kit(); const list = this.free(); for (const p of list) { k.at(p.x, 0.02, p.z); k.box(12.9, 0.1, 13.6, '#a5df8d', 0, 0, 3.3); for (const x of [-1.1, 1.1]) k.box(0.14, 1.9, 0.14, '#8a5a33', x, 0, 8.48); k.box(3, 1.15, 0.12, '#ffffff', 0, 1.1, 8.6, { round: 0.04 }); for (const [x, z] of [[-6.2, 9.9], [6.2, 9.9], [-6.2, -3.2], [6.2, -3.2]]) k.box(0.2, 0.6, 0.2, '#ffc83d', x, 0, z); } k.at(); this.lawns = list.length ? k.build() : new THREE.Group(); this.world.scene.add(this.lawns);
    this.board ||= sign('FOR SALE', { w: 2.7, h: 0.9, fg: '#c93a27' }); const m = new THREE.InstancedMesh(this.board.geometry, this.board.material, Math.max(1, list.length)); m.count = list.length; list.forEach((p, i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, 1.7, p.z + 8.68))); m.computeBoundingSphere(); this.lawns.add(m); m.geometry = m.geometry.clone();
  }
  build(id) {
    const p = plotAt(id); const old = this.built[id]; if (old) { free(old.g); delete this.built[id]; } const h = this.house(id); if (!h) return; const k = new Kit(); buildYard(k); buildHouse(k, h);
    k.box(0.14, 1.5, 0.14, '#8a5a33', 3.2, 0, 10.5); k.box(2.7, 0.8, 0.1, '#1b2747', 3.2, 1.35, 10.5, { round: 0.04 }); const g = k.build(); const n = sign(h.name, { w: 2.5, h: 0.62 }); n.position.set(3.2, 1.76, 10.57); g.add(n); if (h.likes) { const l = sign(plural(h.likes, 'like'), { w: 1.4, h: 0.36, bg: '#ff5d47' }); l.position.set(3.2, 1.12, 10.57); g.add(l); }
    const garden = buildGarden(h.garden); g.add(garden); g.position.set(p.x, 0.02, p.z); this.world.scene.add(g); this.built[id] = { g, p, garden, sig: JSON.stringify([h.name, h.size, h.wall, h.roof, h.door, h.garden, h.likes]) };
  }
  balloons() { const id = this.data.open?.id; const h = id && this.data.list.find((x) => x.id === id); if (this.party && this.party.id !== h?.plot) { free(this.party.g); this.party = null; } if (!h || this.party) return; const k = new Kit(); const c = ['#ff5d47', '#ffc83d', '#22c58b', '#2e9bff', '#8b5cf6', '#ff7eb6']; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = s * (1.6 + (i % 3) * 0.45); const y = 2.6 + (i % 2) * 0.7 + i * 0.12; k.ball(0.38, c[(i + (s > 0 ? 3 : 0)) % 6], x, y, 10.3 + (i % 2) * 0.3, { s: [1, 1.2, 1], seg: 10, rows: 8, g: 'shiny' }); k.cyl(0.015, 0.015, y - 1, '#ffffff', (x + s * 1.3) / 2, 1, 10.3, { seg: 4, r: [0, 0, -(x - s * 1.3) * 0.4] }); } const g = k.build({ shadow: false }); const p = plotAt(h.plot); g.position.set(p.x, 0, p.z); this.world.scene.add(g); this.party = { id: h.plot, g }; }
  // Pets that stay at home walk around in the garden, between the things that stand there.
  pen(b, h, f, dt) {
    const close = Math.hypot(b.p.x - f.x, b.p.z + 6 - f.z) < 42; const sig = close && h?.pets?.length ? JSON.stringify([h.pets, h.garden]) : ''; if (b.pen !== sig) { b.pals?.forEach((q) => free(q.m)); b.pals = []; b.pen = sig; if (sig) { const boxes = h.garden.filter((it) => !(it.id in PADS)).map(gardenSpot); b.ok = (x, z) => !boxes.some((q) => Math.abs(x - q.x) < q.a / 2 + 0.35 && Math.abs(z - q.z) < q.b / 2 + 0.35); b.pals = h.pets.map(([kind, stage], i) => { const m = makePal(kind, stage); m.position.set((i % 2 ? -0.5 : 0.5), 0.1, 4.6 + i * 1.3); b.g.add(m); return { m, wait: i, to: null, v: 0 }; }); } }
    if (!sig) return; for (const q of b.pals) {
      const p = q.m.position; if (!q.to) { q.wait -= dt; if (q.wait < 0) { const x = -5.6 + Math.random() * 11.2; const z = 4.4 + Math.random() * 5; const n = Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.4); let ok = true; for (let i = 1; i <= n && ok; i++) ok = b.ok(p.x + ((x - p.x) * i) / n, p.z + ((z - p.z) * i) / n); if (ok) q.to = [x, z]; else q.wait = 0.2; } }
      let v = 0; if (q.to) { const dx = q.to[0] - p.x; const dz = q.to[1] - p.z; const d = Math.hypot(dx, dz); if (d < 0.1) { q.to = null; q.wait = 1 + Math.random() * 4; } else { v = 1.5; p.x += (dx / d) * Math.min(d, v * dt); p.z += (dz / d) * Math.min(d, v * dt); q.m.rotation.y = Math.atan2(dx, dz); } } posePet(q.m, this.world.t + q.m.id, v);
    }
  }
  update(dt) {
    if ((this.askT = (this.askT || 0) - dt) < 0) { this.askT = 1; this.ripe(); }
    // Building a house takes a moment, so only one is built each frame, the closest first.
    const f = this.world.focus; if (this.todo.length) { const d = (id) => { const p = plotAt(id); return Math.hypot(p.x - f.x, p.z - f.z); }; this.todo = [...new Set(this.todo)].sort((a, b) => d(b) - d(a)); if (d(this.todo.at(-1)) < FAR + 20) this.build(this.todo.pop()); } const cam = this.world.camera.position; for (const id in this.built) { const { g, p, garden } = this.built[id]; g.visible = Math.hypot(p.x - f.x, p.z - f.z) < FAR; const d = Math.hypot(Math.max(0, Math.abs(p.x - cam.x) - 6), cam.y, Math.max(0, Math.abs(p.z + 7 - cam.z) - 3)); const clear = this.world.fly ? PASSING : CLEAR; simple(garden, d > (garden.userData.simple ? clear : clear + 2)); this.pen(this.built[id], this.house(id), f, dt); } if (this.party) this.party.g.position.y = Math.sin(this.world.t * 1.6) * 0.12;
  }
  ready() { while (this.todo.length) this.build(this.todo.pop()); }
  solid() { return Object.values(this.built).map((b) => b.g); }
  // The plants somebody can do something with: pick your own, or water those of others.
  plant(x, z) {
    let best = null; for (const h of this.all) { const p = plotAt(h.plot); if (Math.abs(p.x - x) > 9 || Math.abs(p.z + 7 - z) > 7) continue; const own = h.id === this.me.id; for (const it of h.garden) { if (!isPlant(it.id)) continue; const ripe = it.g >= RIPE; if (!own && (ripe || it.w)) continue; const q = gardenSpot(it); const d = Math.hypot(p.x + q.x - x, p.z + q.z - z) - q.a / 2; if (d > 1.1 || (best && best.d <= d)) continue; const name = FURNITURE[it.id].name;
      best = { d, id: `plant-${h.plot}-${it.x}-${it.z}`, label: !own ? `Water ${esc(h.name)}'s ${name.toLowerCase()}` : ripe ? `Pick the ${name.toLowerCase()}` : `${name}: ready in ${waitWords(leftOf(it, Date.now()))}`, go: () => (own ? ripe && this.pick(it, p, q) : this.water(h, it, p, q)) }; } } return best;
  }
  async pick(it, p, q) { const r = await this.ui.ask('pick', it.x, it.z); if (!r) return; this.snd.play('coins'); this.world.burst(new THREE.Vector3(p.x + q.x, 0.8, p.z + q.z), CROP[it.id], 22, { up: 6 }); this.ui.toast('coin', `You picked the ${FURNITURE[it.id].name.toLowerCase()}`, `${fmt(r.pay)} for your cash. They grow again by themselves.`); }
  async water(h, it, p, q) { const r = await this.ui.ask('water', h.id, it.x, it.z); if (!r) return; this.snd.play('splash'); this.world.burst(new THREE.Vector3(p.x + q.x, 1, p.z + q.z), ['#7fd4ff', '#ffffff', '#2e9bff'], 24, { up: 5 }); this.ui.toast('heart', '', `${h.name}'s ${FURNITURE[it.id].name.toLowerCase()} will be ready sooner. You get ${plural(r.tickets, 'ticket')}.`); }
  // Says once when something in your garden is ready.
  ripe() { const h = this.mine(); if (!h || !this.hooks.canMeet()) return; const l = h.garden.filter((i) => isPlant(i.id) && i.g >= RIPE); const fresh = l.filter((i) => !this.told.has(`${i.id}${i.t}`)); if (!fresh.length) return; for (const i of l) this.told.add(`${i.id}${i.t}`); const kinds = [...new Set(fresh.map((i) => FURNITURE[i.id].name.toLowerCase()))]; this.ui.toast('home', 'Your garden is ready', `Pick your ${kinds.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`, this.hooks.teleport.to(gateOf(plotAt(h.plot)))); }
  near(x, z) {
    const grows = this.plant(x, z); if (grows) return grows; let best = null; for (const p of PLOTS) { const h = this.house(p.id); const own = h?.id === this.me.id; if (h && Math.abs(x - p.x) < 1.7 && z > p.z + 3.4 && z < p.z + 9.4) return { d: 0, id: `door-${p.id}`, label: own ? 'Go inside' : `Go inside ${esc(h.name)}'s house`, go: () => (own ? this.hooks.home() : this.ui.visit(h.id)) }; const [gx, gz] = gateOf(p); const d = Math.hypot(gx - x, gz - z); if (d < 2.7 && (!best || d < best.d)) best = { d, id: `plot-${p.id}`, label: own ? 'Your house' : h ? `${esc(h.name)}'s house` : `Look at ${plotName(p)}`, go: () => this.open(p.id) }; } return best;
  }
  hit(ray) { let best = null; for (const id in this.built) { const { g } = this.built[id]; const q = g.visible && ray.intersectObject(g, true)[0]; if (q && (!best || q.distance < best.d)) { const p = plotAt(id); best = q.point.z > p.z + 4.2 && q.point.z < p.z + 9.8 ? { d: q.distance } : { d: q.distance, at: gateOf(p), id: `plot-${id}` }; } } return best; }
  spot(id) { if (id !== 'homes') return null; const p = this.free().sort((a, b) => a.price - b.price || b.x - a.x)[0]; return p ? [gateOf(p)[0], gateOf(p)[1]] : [-64, -6.8]; }
  pins() { return PLOTS.map((p) => { const h = this.house(p.id); return { view: 'homes', id: `plot-${p.id}`, x: p.x, z: p.z + 2, at: gateOf(p), icon: 'home', cls: !h ? 'dim' : h.id === this.me.id ? 'mine' : '', text: h ? h.name : '', name: h ? `${h.name}'s house` : plotName(p), note: h ? `${HOUSES[h.size].name}, ${plural(h.likes, 'like')}` : `For sale, ${fmt(p.price)}`, more: () => this.open(p.id) }; }); }

  // ---- screens ----
  open(id) {
    const { ui, me } = this; const p = plotAt(id); const h = this.house(id); const own = h?.id === me.id; const mine = this.mine(); const cash = me.funds(); const pos = this.hooks.where(); const [gx, gz] = gateOf(p); const here = Math.hypot(pos.x - gx, pos.z - gz) < 16; const go = here ? '' : '<div class="row"><button class="btn" data-a="walk">Walk there</button><button class="btn ghost" data-a="bus">Take the bus</button></div>';
    const acts = { walk: () => { ui.close(); this.hooks.walkTo(gx, gz, `plot-${id}`); }, bus: () => { ui.close(); this.hooks.busTo(gx, gz); } }; const wall = h ? `<i class="housepic" style="--w:${HOUSE_WALLS[h.wall]};--r:${HOUSE_ROOFS[h.roof]};--d:${HOUSE_DOORS[h.door]}"></i>` : '<i class="housepic none"></i>'; const notes = h?.notes.length ? `<ul class="feed box">${[...h.notes].reverse().map((n) => `<li>${icon('heart')}<span><b>${esc(n.by)}</b> ${HOUSE_NOTES[n.n]}</span></li>`).join('')}</ul>` : '';
    if (!h) {
      const cost = mine ? moving(me.s.house, p).cost : p.price; const ok = cash >= cost; const live = me.rankCost();
      ui.show(`<header>${wall}<div><h2>${plotName(p)}</h2><p>${mine ? 'You could move here.' : 'This place is for sale.'}</p></div></header><div class="stack">${mine ? `<p class="talk">Your house, your garden and your likes come with you. The moving van costs ${fmt(FEES.move)}${p.price > plotAt(mine.plot).price ? ', and this street costs more than yours' : p.price < plotAt(mine.plot).price ? ', and you get most of the difference in price back' : ''}.</p>` : `<p class="talk">You get a cozy cabin with a garden, and it is yours. Decorate it, make it bigger over time, and people can visit and leave likes.</p><p class="muted num">Living here costs ${fmt(live)} a day, and more with every rank. If you sell the house later, you get 90% back.</p>`}<button class="btn gold wide" data-a="buy" ${ok ? '' : 'disabled'}>${mine ? 'Move here' : 'Buy it'} ${cost < 0 ? `and get ${fmt(-cost)}` : `for ${fmt(cost)}`}</button>${ok ? '' : `<p class="muted">You need ${fmt(cost - cash)} more.</p>`}${go}</div>`, { ...acts, buy: async () => { if (await ui.ask(mine ? 'movePlot' : 'buyPlot', id)) { this.snd.play('big'); ui.toast('home', 'Welcome home', `You live at ${plotName(p)} now.`); if (here) this.hooks.cheer(); this.open(id); } } }); ui.view = () => this.open(id); return;
    }
    if (!own) {
      const party = this.data.open?.id === h.id; ui.show(`<header>${wall}<div><h2>${esc(h.name)}'s house</h2><p>${HOUSES[h.size].name} at ${plotName(p)}. ${plural(h.likes, 'like')}, charm ${charm(h)}.</p></div></header><div class="stack">${party ? '<p class="talk"><b>Open house!</b> Have a look around, and leave a like.</p>' : ''}<button class="btn gold wide" data-a="in">Go inside</button>${here ? `<div class="box"><h3>Leave a like</h3><p class="muted">Once a day, with a note.</p><div class="chips" style="margin-top:8px">${HOUSE_NOTES.map((n, i) => `<button class="chip" data-a="like" data-v="${i}">${n}</button>`).join('')}</div></div>` : go}${notes}<button class="btn ghost wide" data-a="who">More about ${esc(h.name)}</button></div>`, { ...acts, in: () => ui.visit(h.id), who: () => ui.meet(h.id), like: async (v) => { if (await ui.ask('likeHouse', h.id, +v)) { this.snd.play('perfect'); ui.toast('heart', '', `You liked ${h.name}'s house.`); } } }); ui.view = () => this.open(id); return;
    }
    const next = HOUSE_ORDER[HOUSE_ORDER.indexOf(h.size) + 1]; const on = this.data.open?.id === me.id;
    ui.show(`<header>${wall}<div><h2>Your house</h2><p>${HOUSES[h.size].name} at ${plotName(p)}. ${plural(h.likes, 'like')}, charm ${charm(h)}.</p></div></header><div class="stack"><div class="row"><button class="btn gold" data-a="in">Go inside</button><button class="btn gold" data-a="garden">Decorate the garden</button></div>${next ? `<div class="box"><div class="between"><div><h3>${HOUSES[next].name}</h3><p class="muted">A bigger house, and ${HOUSES[next].room - HOUSES[h.size].room === 1 ? 'one step' : 'two steps'} more room inside.</p></div><button class="btn small ${cash >= HOUSES[next].cost ? 'gold' : ''}" data-a="grow" ${cash >= HOUSES[next].cost ? '' : 'disabled'}>${fmt(HOUSES[next].cost)}</button></div></div>` : ''}<button class="btn wide" data-a="paint">Paint the house</button><button class="btn wide" data-a="party" ${on ? 'disabled' : ''}>${on ? 'Your open house is on' : 'Hold an open house'}</button><p class="muted">An open house tells the whole city to come and look. You get a little money for every like while it lasts, once a day.</p>${go}${notes}<div class="between"><span class="muted num">Living here costs ${fmt(me.rankCost())} a day.</span><button class="link" data-a="sell">Sell the house</button></div></div>`, { ...acts, in: () => { ui.close(); this.hooks.home(); }, garden: () => { ui.close(); this.hooks.garden(); }, paint: () => this.paint(), sell: () => this.sell(), party: async () => { if (await ui.ask('openHouse')) this.snd.play('big'); }, grow: async () => { if (await ui.ask('growHouse')) { this.snd.play('big'); if (here) this.hooks.cheer(); } } }); ui.view = () => this.open(id);
  }
  sell() {
    const { ui, me } = this; const got = houseBack(me.s.house); const hotel = started(me.city.shops.hotel); ui.sure('Sell your house?', `You get ${fmt(got)}. Everything from your garden and your room stays in your storage. Then you have no home${hotel ? `, but you can take a room in the hotel for ${fmt(me.city.shops.hotel.fee)} a night` : ', and nobody runs the hotel right now, so you would be homeless'}.`, `Yes, sell it for ${fmt(got)}`, async () => { const r = await ui.ask('sellHouse'); if (r) { this.snd.play('coins'); ui.toast('coin', 'You sold your house', `${fmt(r.got)} is on your card.`); } ui.phone('homes'); }, () => this.open(me.s.house.plot));
  }
  paint() { const { ui } = this; const h = this.mine(); if (!h) return; const row = (k, name, list) => `<div><span class="lab">${name}</span><div class="dots">${list.map((c, i) => `<button style="--c:${c}" class="${h[k] === i ? 'on' : ''}" data-a="${k}" data-v="${i}" aria-label="${name} ${i + 1}"></button>`).join('')}</div></div>`; const set = async (k, v) => { const n = { wall: h.wall, roof: h.roof, door: h.door, [k]: +v }; if (await ui.ask('paintHouse', n.wall, n.roof, n.door)) this.snd.play('snap'); }; ui.show(`<button class="backlink" data-a="back">${icon('back')}Your house</button><header><i class="housepic" style="--w:${HOUSE_WALLS[h.wall]};--r:${HOUSE_ROOFS[h.roof]};--d:${HOUSE_DOORS[h.door]}"></i><div><h2>Paint the house</h2><p>It is free, so try things out.</p></div></header><div class="stack">${row('wall', 'Walls', HOUSE_WALLS)}${row('roof', 'Roof', HOUSE_ROOFS)}${row('door', 'Door', HOUSE_DOORS)}</div>`, { back: () => this.open(h.plot), wall: (v) => set('wall', v), roof: (v) => set('roof', v), door: (v) => set('door', v) }); ui.view = () => this.paint(); }
  // Where you live now, and what that does.
  now(cheap) {
    const { me } = this; const s = me.s; const home = homeOf(s); const h = me.city.shops.hotel; const on = started(h); const live = `Living costs climb with every rank. While you are away you pay them for ${NIGHTS} nights at most.`;
    if (home === 'house') return `<div class="box"><div class="between"><div><h3>${HOUSES[s.house.size].name}</h3><p class="muted">${plotName(plotAt(s.house.plot))}</p></div><b class="num">${fmt(me.rankCost())} a day</b></div><p class="muted">${live}</p><button class="btn small" data-a="plot" data-v="${s.house.plot}" style="margin-top:8px">Your house</button></div>`;
    const steps = `<div class="homesteps">${[['homeless', 'Homeless', `Jobs pay ${FEES.tired}% less`], ['hotel', 'Hotel', `Jobs pay ${FEES.rested}% more`], ['house', 'Your own house', 'Decorate, and have visitors']].map(([k, n, t]) => `<div class="${k === home ? 'on' : ''}"><b>${n}</b><small>${t}</small></div>`).join('')}</div>`;
    return `<div class="box">${steps}<p class="muted">${home === 'homeless' ? 'You have no home yet. It costs nothing, but you are tired, and thieves can take more of your cash.' : `You have a room at ${esc(this.ui.shopName('hotel'))} for ${fmt(h.fee)} a night.`} ${cheap ? `The cheapest free house costs ${fmt(cheap.price)}.` : 'Every house is taken right now.'}</p>${home === 'hotel' ? '<button class="btn small" data-a="hotel" style="margin-top:8px">The hotel</button>' : on ? `<button class="btn gold wide" data-a="hotel" style="margin-top:8px">Get a room, ${fmt(h.fee)} a night</button>` : '<p class="muted" style="margin-top:8px">The hotel is closed until a player buys it.</p><button class="btn small ghost" data-a="hotel" style="margin-top:8px">See the hotel</button>'}</div>`;
  }
  app() {
    const mine = this.mine(); const list = [...this.data.list].sort((a, b) => b.likes - a.likes || charm(b) - charm(a)); const free_ = this.free().sort((a, b) => a.price - b.price); const party = this.data.list.find((h) => h.id === this.data.open?.id);
    return { html: `${party ? `<p class="talk"><b>Open house at ${esc(party.name)}'s right now!</b></p>` : ''}${this.now(free_[0])}${list.length ? `<h3>Best houses</h3><ol class="list box ladder">${list.map((h, i) => `<li class="${h.id === this.me.id ? 'me' : ''}"><b class="pos num">${i + 1}</b><button class="stock" data-a="plot" data-v="${h.plot}"><i class="housepic s" style="--w:${HOUSE_WALLS[h.wall]};--r:${HOUSE_ROOFS[h.roof]};--d:${HOUSE_DOORS[h.door]}"></i><span class="grow"><b>${esc(h.name)}</b><small>${HOUSES[h.size].name}, ${plotName(plotAt(h.plot))}</small></span></button><b class="num">${plural(h.likes, 'like')}</b></li>`).join('')}</ol>` : ''}${free_.length ? `<h3>${mine ? 'Free places, to move to' : 'For sale'}</h3><ul class="list box">${[...new Set(free_.map((p) => p.street))].map((street) => { const l = free_.filter((p) => p.street === street); return `<li><i class="housepic s none"></i><div class="grow"><b>${street}</b><small>${plural(l.length, 'free place')}</small></div><button class="btn small ${mine ? 'ghost' : 'gold'}" data-a="plot" data-v="${l[0].id}">${fmt(l[0].price)}</button></li>`; }).join('')}</ul>` : ''}`, more: { plot: (v) => this.open(v), hotel: () => this.ui.biz('hotel') } };
  }
}
