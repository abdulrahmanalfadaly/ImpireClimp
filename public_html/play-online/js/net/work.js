// Work Town as you see it: three open yards, what everybody carries, and a ring around the next thing to do.
import { Timed } from './clock.js';
import * as THREE from 'three';
import { Kit, free, sign } from '../kit.js';
import { fmt } from '../state.js';
import { icon, esc, plural } from '../ui.js';
import { companyFront, lamp, planter } from '../town.js';
import { priceText } from '../signs.js';
import { fuse } from '../loft.js';
import { TEAMS, started, nameOf } from './rules.js';
import { BIZ, BREAKS } from '../data.js';
import { JOBS, YARDS, lotOf, HALF, STATIONS, SHIFT, TEAM, TOYS, TOPS, REACH, TIMES, CROPS, boardAt, goalFor, nextFor, use } from './work-rules.js';
import { workThing, cropIn } from './work-things.js';

const PI = Math.PI; const at = (job, id) => STATIONS[job].find((s) => s.id === id); const LOOK = { pizza: ['#ffcf8a', '#12a871', '#ffe9c9', '#ffd9a0'], toys: ['#7fb6ff', '#ffc83d', '#dbeaff', '#c5dcff'], farm: ['#d6402b', '#ffffff', '#b98a5c', '#b98a5c'] };

export class Work extends Timed {
  constructor(ctx) {
    super(); Object.assign(this, ctx); this.name = 'work'; this.data = { on: {}, best: {}, names: {}, now: 0 }; this.stamp = 0; this.held = new Map(); this.made = {}; this.wait = 0;
    this.me.on('workEnd', (d) => this.end(d)); this.scenery(); this.set(this.data); this.world.moreSpots = () => this.broken();
  }
  now() { return this.data.now + (this.t - this.stamp) * 1000; }
  mine() { return Object.values(this.data.on).find((s) => s.ids.includes(this.me.id)) || null; }

  scenery() {
    const g = this.root = new THREE.Group(); const k = new Kit(); const blocks = []; const rounds = []; const block = (x, z, w, d) => blocks.push([x - w / 2, z + d / 2, x + w / 2, z - d / 2]);
    const board = (text, x, y, z, w, h, o = {}, turn = 0) => { const s = sign(text, { w, h, bg: '#1b2747', ...o }); s.position.set(x, y, z); s.rotation.y = turn; g.add(s); };
    for (const job in YARDS) {
      const { x, z } = YARDS[job]; const [wall, aw, floor, floor2] = LOOK[job]; k.box(HALF[0] * 2, 0.06, HALF[1] * 2, floor, x, 0.09, z); if (floor !== floor2) for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) k.box(2, 0.02, 2, floor2, x - 9 + i * 2, 0.145, z - 8 + j * 2);
      const [bx, bz] = boardAt(job); k.box(3, 0.04, 2.2, '#ffc83d', bx, 0.12, bz); for (const s of [-1, 1]) { k.box(0.16, 2.6, 0.16, '#1b2747', bx + 3 + s * 1, 0, bz); } board(JOBS[job].name.toUpperCase(), bx + 3, 2.1, bz + 0.1, 2.7, 0.7, { bg: aw === '#ffffff' ? '#d6402b' : wall, fg: '#1b2747' }); board('START HERE', bx + 3, 1.4, bz + 0.1, 2.2, 0.5); block(bx + 3, bz, 2.4, 0.4); lamp(k, x - 8, z + 9.4); rounds.push([x - 8, z + 9.4, 0.3]);
      block(x, z - 16, 18, 10);
    }
    for (const [x, z] of [[41, -88], [54, -89], [75, -88], [123, -89]]) { k.cyl(0.2, 0.3, 1.9, '#8a5a33', x, 0, z, { seg: 8 }); k.rock(1.5, '#4fb56a', x, 2.7, z, { detail: 1 }); rounds.push([x, z, 0.5]); }
    // pizza kitchen
    { const J = 'pizza'; const table = (id, c, w = 2.6, dx = 0, dz = 0) => { const s = at(J, id); const x = s.x + dx; const z = s.z + dz; k.box(w, 0.95, 1.2, c, x, 0, z, { round: 0.06 }); k.box(w + 0.1, 0.1, 1.3, '#ffffff', x, 0.95, z, { round: 0.03 }); block(x, z, w, 1.2); return [x, z]; };
      const [dx, dz] = table('dough', '#c98a4e', 2.4, 0, 1.5); for (let i = 0; i < 5; i++) k.ball(0.27, '#f3dcae', dx - 0.7 + (i % 3) * 0.6, 1.16 + (i > 2 ? 0.3 : 0), dz + (i % 2) * 0.24 - 0.1, { s: [1, 0.7, 1] }); board('DOUGH', dx, 0.55, dz - 0.61, 1.6, 0.45, {}, PI); board('DOUGH', dx, 0.55, dz + 0.61, 1.6, 0.45);
      TOPS.forEach((t) => { const [x, z] = table(t, '#12a871', 3, 0, -1.5); k.box(2.4, 0.2, 0.8, '#8b93a8', x, 1.02, z); const c = { cheese: '#ffd75e', pep: '#d6402b', mush: '#d8bd97' }[t]; for (let i = 0; i < 9; i++) if (t === 'cheese') k.box(0.32, 0.22, 0.32, c, x - 0.9 + (i % 5) * 0.45, 1.16 + (i > 4 ? 0.16 : 0), z + (i % 2) * 0.24 - 0.12, { r: [0, i, 0] }); else k.cyl(0.18, t === 'mush' ? 0.08 : 0.18, 0.14, c, x - 0.9 + (i % 5) * 0.45, 1.18 + (i > 4 ? 0.12 : 0), z + (i % 2) * 0.24 - 0.12, { seg: 12 }); board({ cheese: 'CHEESE', pep: 'PEPPERONI', mush: 'MUSHROOM' }[t], x, 0.52, z + 0.61, 2.4, 0.5); });
      for (let i = 0; i < 3; i++) { const s = at(J, `oven${i}`); const x = s.x + 1.6; k.box(1.8, 1.9, 2.3, '#b9502f', x, 0, s.z, { round: 0.14 }); k.cyl(0.85, 1, 0.7, '#b9502f', x, 1.85, s.z, { seg: 16 }); k.cyl(0.2, 0.24, 1, '#59617c', x + 0.2, 2.4, s.z, { seg: 10 }); k.box(0.2, 0.75, 1.5, '#2c1a14', x - 0.86, 0.7, s.z); k.box(0.24, 0.1, 1.7, '#e3d6c0', x - 0.92, 0.6, s.z); k.box(0.14, 0.14, 1.2, '#ff8a2b', x - 0.84, 0.72, s.z, { g: 'neon' }); block(x, s.z, 1.8, 2.3); }
      { const s = at(J, 'till'); const z = s.z + 1.6; k.box(6, 1.05, 1.1, '#d6402b', s.x, 0, z, { round: 0.06 }); k.box(6.2, 0.12, 1.3, '#ffffff', s.x, 1.05, z, { round: 0.03 }); board('ORDERS', s.x, 0.55, z - 0.56, 2.4, 0.6, { bg: '#ffc83d', fg: '#1b2747' }, PI); board('PIZZA', s.x, 0.55, z + 0.56, 2.4, 0.6, { bg: '#ffc83d', fg: '#1b2747' }); block(s.x, z, 6, 1.1); } { const s = at(J, 'bin'); k.cyl(0.55, 0.45, 1, '#59617c', s.x - 1.4, 0, s.z, { seg: 16 }); k.cyl(0.6, 0.6, 0.12, '#8b93a8', s.x - 1.4, 1, s.z, { seg: 16 }); rounds.push([s.x - 1.4, s.z, 0.6]); } }
    // toy factory
    { const J = 'toys'; const c = { box: '#59a7ff', wheel: '#59617c', paint: '#ff4fa3', cell: '#22c58b' }; for (const id in c) { const s = at(J, id); const x = s.x - 1.2; k.box(1.3, 0.9, 2.5, c[id], x, 0, s.z, { round: 0.06 }); k.box(1.1, 0.06, 2.3, '#1b2747', x, 0.88, s.z); board({ box: 'BODIES', wheel: 'WHEELS', paint: 'PAINT', cell: 'BATTERIES' }[id], x + 0.67, 0.45, s.z, 2.1, 0.45, {}, PI / 2); block(x, s.z, 1.3, 2.5); for (const dz of [-0.65, 0.65]) { const m = workThing(id); m.position.set(x, 0.9, s.z + dz); g.add(m); } }
      for (let i = 0; i < 2; i++) { const s = at(J, `mach${i}`); const z = s.z - 1.8; k.box(4.2, 1.3, 1.8, '#8b5cf6', s.x, 0, z, { round: 0.1 }); k.box(2, 1.5, 1.6, '#ffc83d', s.x, 1.3, z - 0.05, { round: 0.12 }); k.box(1.2, 0.8, 0.1, '#1b2747', s.x, 1.55, z + 0.76); k.cyl(0.24, 0.3, 0.9, '#59617c', s.x + 1.5, 1.3, z, { seg: 12 }); k.ball(0.2, '#ff5d47', s.x - 1.5, 1.5, z, { g: 'neon' }); for (const u of [-1.3, 0, 1.3]) k.box(1, 0.04, 0.04, '#ffffff', s.x + u, 0.3, z + 0.92); block(s.x, z, 4.2, 1.8); }
      { const s = at(J, 'truck'); const x = s.x + 1.7; k.box(2, 1.7, 3.4, '#ffffff', x, 0.6, s.z - 0.8, { round: 0.08 }); k.box(1.9, 1.3, 1.3, '#ff5d47', x, 0.5, s.z + 1.7, { round: 0.14 }); k.box(1.6, 0.6, 0.1, '#7fb4d6', x, 1.1, s.z + 2.33); for (const u of [-0.85, 0.85]) for (const v of [-1.7, 1.6]) k.cyl(0.42, 0.42, 0.3, '#20222b', x + u, 0.27, s.z + v, { r: [0, 0, PI / 2], seg: 16 }); board('TOYS', x - 1.02, 1.6, s.z - 0.8, 2.4, 0.9, { bg: '#ffc83d', fg: '#1b2747' }, -PI / 2); block(x, s.z + 0.1, 2, 5); } }
    // farm
    { const J = 'farm'; for (let i = 0; i < 12; i++) { const s = at(J, `bed${i}`); k.box(2.5, 0.2, 2.3, '#8a5a33', s.x, 0.08, s.z, { round: 0.05 }); k.box(2.2, 0.1, 2, '#5b3a29', s.x, 0.22, s.z); } const a = at(J, 'seeds'); k.box(1.6, 0.9, 1.4, '#c98a4e', a.x - 0.9, 0, a.z + 1.4, { round: 0.05 }); { const m = workThing('seed:3'); m.position.set(a.x - 0.9, 0.9, a.z + 1.4); m.scale.setScalar(1.3); g.add(m); } block(a.x - 0.9, a.z + 1.4, 1.6, 1.4);
      const w = at(J, 'well'); k.cyl(0.95, 0.95, 0.85, '#b9c2d0', w.x + 0.9, 0, w.z + 1.7, { seg: 20 }); k.cyl(0.75, 0.75, 0.04, '#38b6ff', w.x + 0.9, 0.84, w.z + 1.7, { seg: 20 }); for (const s of [-1, 1]) k.box(0.12, 1.9, 0.12, '#8a5a33', w.x + 0.9 + s * 0.85, 0.4, w.z + 1.7); k.box(2.4, 0.14, 1.5, '#d6402b', w.x + 0.9, 2.3, w.z + 1.7, { round: 0.04 }); rounds.push([w.x + 0.9, w.z + 1.7, 1]); const q = at(J, 'crate'); k.box(3.2, 0.9, 1.1, '#e0b070', q.x - 2.9, 0, q.z + 1.2, { round: 0.04 }); for (let i = 0; i < 6; i++) cropIn(k, CROPS[i % 3], q.x - 4 + i * 0.45, 0.8, q.z + 1.2, 0.9); board('CRATE', q.x - 2.9, 0.45, q.z + 1.77, 1.8, 0.5, { bg: '#12a871' }); k.box(2.6, 0.05, 1.6, '#12a871', q.x, 0.13, q.z); block(q.x - 2.9, q.z + 1.2, 3.2, 1.1); }
    planter(k, 94.9, -53, '#ff5d47'); block(94.9, -53, 2.2, 1.1); g.add(k.build()); fuse(g); this.world.scene.add(g); this.world.solid('work', { blocks, rounds, walls: Object.values(YARDS).map(({ x, z }) => [x - 9, 8, z - 21, x + 9, z - 11]) });
    // what changes while you work
    const seedling = new Kit(); for (const [a, b] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) for (const s of [-1, 1]) seedling.box(0.12, 0.34, 0.06, '#4fc26a', a + s * 0.07, 0, b, { r: [0, 0, -s * 0.5] }); const dry = new Kit(); for (const [a, b] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) dry.ball(0.13, '#e8d29a', a, 0, b, { seg: 6, rows: 5 }); const full = {}; for (const c of CROPS) { const q = new Kit(); for (const [a, b] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) cropIn(q, c, a, 0, b, 1.1); full[c] = q.build(); } const small = seedling.build(); const seeds = dry.build();
    this.beds = STATIONS.farm.filter((s) => s.id.startsWith('bed')).map((s) => { const o = new THREE.Group(); o.position.set(s.x, 0.31, s.z); const parts = { dry: seeds.clone(), small: small.clone(), ...Object.fromEntries(CROPS.map((c) => [c, full[c].clone()])) }; for (const p in parts) { parts[p].visible = false; o.add(parts[p]); } g.add(o); return parts; });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.09, 6, 32).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' })); this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.7, 4).rotateX(PI), new THREE.MeshBasicMaterial({ color: '#ffc83d', depthTest: false, transparent: true })); this.arrow.renderOrder = 9; this.ring.visible = this.arrow.visible = false; g.add(this.ring, this.arrow);
  }
  // The three company buildings, drawn again when their owner, name, colour or level changes.
  city() { this.fronts(); }
  fronts() {
    this.built ||= {}; const shops = this.me.city?.shops; if (!shops) return;
    for (const id of TEAMS) { const sh = shops[id]; const own = started(sh); const look = { level: sh.level, name: sh.name, color: sh.color, sale: own ? null : priceText(BIZ[id].cost) }; const key = JSON.stringify(look); const old = this.built[id]; if (old?.key === key) continue; if (old) free(old.o); const o = companyFront(id, look); const l = lotOf(id); o.position.set(l.x, 0.1, l.z); this.root.add(o); this.built[id] = { key, o }; }
  }
  // Shows a list of small things in fixed places, and only builds what is new.
  show(slot, name, x, y, z, size = 1) { const m = this.made[slot]; if ((m?.name || null) !== (name || null)) { if (m) { this.root.remove(m.o); delete this.made[slot]; } if (name) { const o = workThing(name); o.traverse((q) => { q.castShadow = false; }); this.root.add(o); this.made[slot] = { name, o }; } } const o = this.made[slot]?.o; if (o) { o.position.set(x, y, z); o.scale.setScalar(size); } return o; }

  set(data) {
    this.fronts(); // when you come in, the city is already known
    const was = this.mine(); this.data = data; this.stamp = this.t; const s = this.mine(); if (s && was && s.good > was.good) this.snd.play('coin'); if (s && was && s.bad > was.bad) this.snd.play('no'); if (s?.phase === 'go' && was?.phase === 'wait') this.snd.play('perfect'); if (!s && was) { this.bar('work', ''); this.busy = false; } if (Object.keys(data.on).join() !== this.onKey) { this.onKey = Object.keys(data.on).join(); this.ui.refresh(); }
  }
  update(dt) {
    const f = this.world.focus; const far = Math.hypot(f.x - 88, f.z + 66); this.root.visible = far < 150; if (!this.root.visible) return; const t = this.now(); const { on } = this.data;
    const p = on.pizza; for (let i = 0; i < 3; i++) { const s = at('pizza', `oven${i}`); const o = p?.ovens[i]; const age = o ? (t - o.at) / 1000 : 0; const m = this.show(`oven${i}`, o ? (age > TIMES.BURN ? 'burnt' : `hot:${o.k}`) : null, s.x + 0.55, 0.82 + (o && age >= TIMES.BAKE ? 0.1 + Math.abs(Math.sin(this.t * 5)) * 0.18 : 0), s.z, 0.95); if (m && age > TIMES.BURN - 4 && Math.random() < dt * 9) this.world.burst(new THREE.Vector3(s.x + 1.4, 2.6, s.z), ['#59617c', '#8b93a8'], 1, { speed: 0.4, up: 1.4, life: 1, size: 0.24, gravity: -0.6 }); }
    const till = at('pizza', 'till'); for (let i = 0; i < 6; i++) { const o = p?.orders[i]; const m = this.show(`order${i}`, o ? `hot:${o.k}` : null, till.x - 2.5 + i, 2.3 + Math.sin(this.t * 2 + i) * 0.06, till.z + 1.6, 0.72); if (m) m.rotation.set(0.9, 0, 0); } for (let i = 0; i < 3; i++) this.show(`shelf${i}`, p?.shelf[i] ? `hot:${p.shelf[i]}` : null, till.x - 1.6 + i * 1.6, 1.18, till.z + 1.6, 0.8);
    for (let i = 0; i < 2; i++) { const s = at('toys', `mach${i}`); const m = on.toys?.mach[i]; const ready = m?.at && (t - m.at) / 1000 >= TIMES.BUILD; const o = this.show(`toy${i}`, m ? `toy:${m.k}` : null, s.x, ready ? 1.35 + Math.abs(Math.sin(this.t * 5)) * 0.2 : 3.1, s.z - (ready ? 0.7 : 1.8), ready ? 1.25 : 0.9); if (o) o.rotation.y = this.t * 1.2; for (let j = 0; j < 3; j++) { const need = m && !m.at ? TOYS[m.k][j] : null; this.show(`need${i}${j}`, need && !m.got.includes(need) ? need : null, s.x - 1.35 + j * 1.35, 0.55, s.z - 0.75, 0.75); } }
    this.beds.forEach((q, i) => { const b = on.farm?.beds[i]; const ripe = b?.s === 2 && (t - b.at) / 1000 >= TIMES.GROW; for (const n in q) q[n].visible = !!b && ((n === 'dry' && b.s === 1) || (n === 'small' && b.s === 2 && !ripe) || (ripe && n === b.k)); if (b?.s === 2 && !ripe) q.small.scale.setScalar(0.5 + Math.min(1, (t - b.at) / 1000 / TIMES.GROW) * 1.1); });
    // what people carry floats above them
    const seen = new Set(); for (const s of Object.values(on)) for (const id in s.hold) { const q = id === this.me.id ? this.world.player?.root.position : this.hooks.person(id); if (!q) continue; seen.add(id); const o = this.show(`hold${id}`, s.hold[id], q.x, (q.y ?? 0.14) + 2.5 + Math.sin(this.t * 4) * 0.05, q.z, 0.9); if (o) o.rotation.y = this.t * 0.8; } for (const id of this.held.keys()) if (!seen.has(id)) this.show(`hold${id}`, null); this.held = new Map([...seen].map((id) => [id, 1]));
    this.play(dt, t);
  }
  // Your own shift: the hint, the ring, and using a station when you stop at it.
  play(dt, t) {
    const s = this.mine(); this.ring.visible = this.arrow.visible = false; if (!s || !this.world.player) return; const left = Math.max(0, Math.ceil((s.until - t) / 1000)); const j = JOBS[s.job]; const team = s.ids.length > 1 ? `, ${s.ids.length} people working` : ''; const btn = '<button class="btn small ghost" data-g="work">Leave</button>';
    if (s.phase === 'wait') { this.bar('work', `${icon('job')}<span><b>${esc(nameOf(s.job, this.me.city.shops[s.job]))}</b><small>${s.ids.length > 1 ? `${s.ids.length} people ready` : 'Others can still join you'}</small></span><em class="num">${left}</em>${btn}`, () => this.leave()); return; }
    const { x, z } = this.world.player.root.position; const n = nextFor(s, this.me.id, t, x, z); if (n) { this.ring.visible = this.arrow.visible = true; this.ring.position.set(n.x, 0.3, n.z); this.ring.scale.setScalar(1 + Math.sin(this.t * 6) * 0.06); this.arrow.position.set(n.x, 3.5 + Math.sin(this.t * 5) * 0.22, n.z); this.arrow.rotation.y = this.t * 2; }
    this.bar('work', `${icon('job')}<span><b>${n ? n.text : s.job === 'pizza' ? 'Wait for an oven' : 'Wait a moment'}</b><small>${s.good} of ${goalFor(s.job, Math.max(s.most, 1))} ${j.things}${team}</small></span><em class="num">${left}</em>${btn}`, () => this.leave());
    // Stop for a moment at a station and it happens by itself.
    let on = null; let d = REACH; for (const q of STATIONS[s.job]) { const e = Math.hypot(q.x - x, q.z - z); if (e < d && use(s, this.me.id, q.id, t)) { d = e; on = q; } } if (on?.id !== this.at) { this.at = on?.id; this.stay = 0; } if (!on || this.busy) return; this.stay += dt; if (this.stay < 0.24) return; this.busy = true; this.stay = 0;
    this.me.act('workUse', on.id).then((r) => { this.busy = false; if (r.err) return; this.snd.play('snap'); });
  }
  tied() { return this.mine() ? 'Finish your shift first.' : null; }
  drop() { this.bar('work', ''); this.busy = false; this.data = { ...this.data, on: {} }; }
  async leave() { await this.me.act('workLeave'); this.bar('work', ''); }
  near(x, z) { if (this.mine()) return null; let best = null; for (const job of TEAMS) { const [bx, bz] = boardAt(job); const d = Math.hypot(bx - x, bz - z); if (d < 3.6 && (!best || d < best.d)) { const sh = this.me.city.shops[job]; best = { d, id: job, label: !started(sh) ? `For sale: ${nameOf(job, sh)}` : this.data.on[job]?.phase === 'wait' && !this.me.jobBlocked(job) ? 'Join the shift' : esc(nameOf(job, sh)), go: () => (this.data.on[job]?.phase === 'wait' && !this.me.jobBlocked(job) ? this.join(job) : this.ui.biz(job)) }; } } return best; }
  // From the page of a company: start right away when you stand there, or walk over first.
  begin(job) { const p = this.world.player.root.position; const [x, z] = boardAt(job); if (Math.hypot(x - p.x, z - p.z) < 8) this.join(job); else this.hooks.walkTo(x, z, job); }
  // The red spot where a broken machine can be fixed.
  broken() { return this.me.city ? TEAMS.filter((id) => this.me.city.shops[id].broken).map((id) => { const l = lotOf(id); return { id, x: l.x + 4, z: l.z + l.d / 2 + 1.6 }; }) : []; }
  // Tapping one of the three buildings walks to its board.
  hit(ray) { let best = null; for (const id of TEAMS) { const l = lotOf(id); const at = ray.ray.intersectBox(new THREE.Box3(new THREE.Vector3(l.x - l.w / 2, 0, l.z - l.d / 2), new THREE.Vector3(l.x + l.w / 2, 7, l.z + l.d / 2)), new THREE.Vector3()); const d = at ? at.distanceTo(ray.ray.origin) : 1e9; if (at && (!best || d < best.d)) best = { d, id, at: boardAt(id) }; } return best; }
  spot(id) { return id === 'work' ? boardAt('pizza') : TEAMS.includes(id) ? boardAt(id) : null; }
  async join(job) { const r = await this.me.act('workJoin', job); if (r.err) this.ui.no(r.err); else this.snd.play('perfect'); }
  secret() { return [this.ring, this.arrow]; }
  pins() { return TEAMS.map((job) => { const s = this.data.on[job]; const { x, z } = YARDS[job]; const sh = this.me.city.shops[job]; return { view: 'work', id: job, x, z: z - 6, at: boardAt(job), pic: this.ui.bizPic(job), cls: started(sh) ? '' : 'dim', name: nameOf(job, sh), note: s ? `${s.ids.map((id) => this.data.names[id]).join(', ')} working` : this.ui.bizNote(job) }; }); }
  games() { return TEAMS.filter((job) => started(this.me.city.shops[job]) && (this.data.on[job] || !this.me.jobBlocked(job))).map((job) => { const s = this.data.on[job]; const b = this.data.best[job]; const open = s && s.ids.length < TEAM && !s.ids.includes(this.me.id); return { pic: `work-${job}`, name: esc(nameOf(job, this.me.city.shops[job])), note: s ? `${s.ids.map((id) => esc(this.data.names[id])).join(', ')} working now` : b ? `Record: ${b.n} ${JOBS[job].things} by ${esc(b.by.join(', '))}` : `Up to ${TEAM} people, ${SHIFT} seconds`, hot: !!open, at: boardAt(job), where: 'Work Town' }; }); }
  end(d) {
    const { ui, snd } = this; const j = JOBS[d.job]; this.bar('work', ''); snd.play(d.stars > 1 ? 'big' : 'win'); if (d.stars === 3) this.hooks.cheer();
    ui.show(`<header><i class="wrap">${icon('trophy')}</i><div><h2>${['A slow shift', 'Shift done', 'Good work!', 'Perfect shift!'][d.stars]}</h2><p>${d.good} ${d.good === 1 ? j.thing : j.things}${d.best ? ', a new city record!' : `. The goal was ${d.goal}.`}${d.bad ? ` ${plural(d.bad, d.job === 'pizza' ? 'order' : 'thing')} went wrong.` : ''}</p></div></header><div class="stack"><p class="talk"><b>${d.pay ? `You earned ${fmt(d.pay)}` : 'No pay this time'}</b><br>${d.pay ? (d.n > 1 ? `That includes ${d.bonus}% extra for working as a team of ${d.n}.` : 'Every teammate adds 10% to the pay, so bring someone next time.') : 'Only people who help get paid.'}</p>${d.n > 1 ? `<ol class="list box ladder">${d.list.map(([n, p], i) => `<li><b class="pos num">${i + 1}</b><span class="grow"><b>${esc(n)}</b></span><b class="num">${plural(p, 'step')}</b></li>`).join('')}</ol>` : ''}<p class="muted">${j.lesson}</p>${this.me.jobBlocked(d.job) ? '<button class="btn gold wide" data-a="close">Done</button>' : '<button class="btn gold wide" data-a="again">Another shift</button>'}</div>`, { again: () => { ui.close(); this.join(d.job); } });
  }
}
