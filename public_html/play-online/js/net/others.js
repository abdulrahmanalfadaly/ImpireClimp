// Everyone else in the city: where they are, what they wear, what they say, and the stands where they show things off.
import * as THREE from 'three';
import { makePerson, posePerson, makeRide, makeItem } from '../models.js';
import * as Pets from '../pets.js';
import { Kit, free, sign } from '../kit.js';
import { PAINTS } from '../data.js';
import { LOTS, STAND } from '../world.js';
import { FINISH, PET_STAGES } from './rules.js';

const { makePet, posePet } = Pets; const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FAR = 80; // beyond this nobody is drawn
const NEAR = 32; // beyond this, movement is updated less often and shadows and pets are left out
const MOST = 24; // how many people are drawn at once, the closest first. Weak phones draw 10.
export const fullLook = (p) => ({ ...p.look, shoes: '#ffffff', extras: Object.values(p.wear || {}) });

// A model of a thing somebody owns, in its paint or its rare finish.
export function makeThing(it) {
  const f = it.finish && FINISH[it.finish]; const o = makeItem(it.type, f ? f.hex : PAINTS.find((p) => p.id === it.paint)?.hex); const m = o.userData.paint?.material;
  if (f && m) { m.roughness = it.finish === 'gold' ? 0.22 : 0.08; m.metalness = it.finish === 'gold' ? 0.75 : 0.2; m.emissive = new THREE.Color(it.finish === 'gold' ? '#a35c00' : it.finish === 'crystal' ? '#1a8fb0' : '#4a1fb8'); m.emissiveIntensity = it.finish === 'galaxy' ? 0.7 : 0.45; if (it.finish === 'crystal') { m.transparent = true; m.opacity = 0.72; } }
  return o;
}
// The movement for each emote is added on top of the normal walk, by moving the whole person.
export function poseEmote(person, e, t) {
  if (!e) return; const end = Math.max(0, Math.min(1, (e.until - t) * 3));
  if (e.e === 'cheer') person.position.y += Math.abs(Math.sin(t * 9)) * 0.42 * end; else if (e.e === 'dance') { person.position.y += Math.abs(Math.sin(t * 8)) * 0.14 * end; person.rotation.y = Math.sin(t * 5) * 0.8 * end; person.rotation.z = Math.sin(t * 8) * 0.13 * end; } else if (e.e === 'spin') { person.rotation.y = (t * 9 % (PI * 2)) * end; person.position.y += 0.15 * end; } else if (e.e === 'laugh') person.rotation.x = Math.sin(t * 18) * 0.06 * end - 0.08 * end; else person.rotation.z = Math.sin(t * 9) * 0.1 * end;
}
export const restEmote = (person) => { person.rotation.set(0, 0, 0); };

// A pet at the size it has grown to. Babies have big heads, and a star pet wears a gold ring of light.
export function growPal(o, stage) { if (Pets.growPet) Pets.growPet(o, [0, 0.45, 0.85, 1][stage]); else o.scale.setScalar(PET_STAGES[stage][2]); if (stage < 2 && !Pets.growPet) o.userData.head.scale.setScalar(stage ? 1.1 : 1.28); if (stage === 3) { const k = new Kit(); k.torus(0.2, 0.035, '#ffc83d', 0, 0, 0, { r: [PI / 2, 0, 0], g: 'neon' }); const h = k.build({ shadow: false }); h.position.set(0, 0.52, 0); o.userData.head.add(h); } return o; }
export const makePal = (kind, stage) => growPal(makePet(kind), stage);

export class Others {
  constructor(world, el, project) { Object.assign(this, { w: world, el, project }); this.who = new Map(); this.me = null; this.t = 0; this.frame = 0; this.most = MOST; this.v = V(0, 0, 0); }
  setMe(id) { this.me = id; }
  // Everyone's profile. Only rebuilds a person when their look really changed.
  setPeople(list) {
    this.list = list; const on = new Set();
    for (const p of list) {
      if (!p.online || p.id === this.me) continue; on.add(p.id); let o = this.who.get(p.id); if (!o) { o = { id: p.id, to: null, x: 0, z: 0, f: 0, v: 0, m: 0, seen: false, tick: (this.who.size * 7) % 4 }; this.who.set(p.id, o); }
      const sig = JSON.stringify([p.look, p.wear, p.ride, p.pet, p.petStage]); o.p = p; if (o.sig !== sig) { o.sig = sig; this.drop(o); } if (o.name !== `${p.name}|${p.rank}`) { o.name = `${p.name}|${p.rank}`; if (o.tag) o.tag.querySelector('b').textContent = p.name; }
    }
    for (const [id, o] of this.who) if (!on.has(id)) { this.drop(o); o.tag?.remove(); this.who.delete(id); }
  }
  at(list) { for (const [id, x, z, f, v, m] of list) { const o = this.who.get(id); if (!o) continue; o.to = { x, z, f, v, m }; if (!o.seen || Math.hypot(x - o.x, z - o.z) > 14) { o.x = x; o.z = z; o.f = f; o.seen = true; if (o.pet) o.pet.position.set(x - 1, 0.14, z); } } }
  drop(o) { if (o.root) { free(o.root); o.root = null; } if (o.pet) { free(o.pet); o.pet = null; } }
  build(o) {
    const { p } = o; o.root = new THREE.Group(); o.person = makePerson(fullLook(p)); o.root.add(o.person); o.lift = 0; o.back = 0; o.shade = true;
    if (p.ride) { o.root.add(makeRide(p.ride)); if (p.ride === 'board') o.lift = 0.17; if (p.ride === 'scooter') { o.lift = 0.22; o.back = -0.1; } if (p.ride === 'car') { o.lift = 0.1; o.back = -0.45; } }
    this.w.scene.add(o.root); if (p.pet) { o.pet = makePal(p.pet, p.petStage || 0); o.pet.position.set(o.x - 1, 0.14, o.z); this.w.scene.add(o.pet); }
  }
  say(id, text) { const o = this.who.get(id); if (o) { o.bubble = text; o.bubbleT = this.t + 3 + Math.min(4, text.length * 0.05); } }
  emote(id, e) { const o = this.who.get(id); if (o) o.emote = { e, until: this.t + 2.6 }; }
  nearest(x, z, max) { let best = null; let bd = max; for (const o of this.who.values()) { if (!o.seen || o.m === 3 || !o.root?.visible) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; best = o; } } return best; }
  // The people under a tap or a click.
  hit(ray) { let id = null; let bd = 1e9; for (const o of this.who.values()) if (o.root?.visible) { const h = ray.intersectObject(o.root, true)[0]; if (h && h.distance < bd) { bd = h.distance; id = o.id; } } return id && { id, d: bd }; }

  update(dt, tags) {
    this.t += dt; const t = this.t; this.frame++; const c = this.w.focus; const near = [];
    for (const o of this.who.values()) {
      if (!o.to) continue; const k = Math.min(1, dt * 9); const px = o.x; const pz = o.z; o.x += (o.to.x - o.x) * k; o.z += (o.to.z - o.z) * k; let a = o.to.f - o.f; while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; o.f += a * k; o.v += (Math.hypot(o.x - px, o.z - pz) / Math.max(dt, 0.001) - o.v) * Math.min(1, dt * 12); o.m = o.to.m; o.d = Math.hypot(o.x - c.x, o.z - c.z); if (o.m !== 3 && o.d < FAR) near.push(o); else { if (o.root) o.root.visible = false; if (o.pet) o.pet.visible = false; if (o.tag) o.tag.hidden = true; }
    }
    near.sort((x, y) => x.d - y.d); let built = 0;
    near.forEach((o, i) => {
      // Building a person takes a moment, so at most one is built each frame.
      if (i >= this.most || (!o.root && built)) { if (o.root) o.root.visible = false; if (o.pet) o.pet.visible = false; if (o.tag) o.tag.hidden = true; return; } if (!o.root) { this.build(o); built++; }
      const close = o.d < NEAR; o.root.visible = true; if (o.shade !== close) { o.shade = close; o.root.traverse((q) => { if (q.isMesh) q.castShadow = close; }); }
      const road = Math.abs(o.z) < 5 || (Math.abs(o.x) < 4 && o.z < -5); o.y = (o.y ?? 0.14) + ((road ? 0 : 0.14) - (o.y ?? 0.14)) * Math.min(1, dt * 14); o.root.position.set(o.x, o.y, o.z); o.root.rotation.y = o.f;
      if (close || (this.frame + o.tick) % 4 === 0) { o.person.position.set(0, o.lift, o.back); posePerson(o.person, t + o.tick, o.v, o.m === 2 ? 'sit' : o.p.ride ? 'ride' : 'walk'); if (o.emote) { restEmote(o.person); if (t < o.emote.until) { if (o.emote.e === 'wave') posePerson(o.person, t * 0.55, 0, 'work'); poseEmote(o.person, o.emote, t); } else { o.emote = null; } } }
      if (o.pet) { o.pet.visible = close; if (close) this.walkPet(o, dt); }
      this.drawTag(o, tags && o.d < (o.bubble ? 40 : 24));
    });
  }
  walkPet(o, dt) { const m = o.pet.position; const gx = o.x - Math.sin(o.f) * 1.5 + Math.cos(o.f) * 0.7; const gz = o.z - Math.cos(o.f) * 1.5 - Math.sin(o.f) * 0.7; const dx = gx - m.x; const dz = gz - m.z; const d = Math.hypot(dx, dz); const go = d > 0.4 ? Math.min(20, d * 4) : 0; if (go) { m.x += (dx / d) * Math.min(d, go * dt); m.z += (dz / d) * Math.min(d, go * dt); o.pet.rotation.y = Math.atan2(dx, dz); } m.y = o.y; posePet(o.pet, this.t, go); }
  drawTag(o, show) {
    const s = show && this.project(this.v.set(o.x, 2.55 + (o.lift || 0), o.z)); if (!s) { if (o.tag) o.tag.hidden = true; return; }
    if (!o.tag) { o.tag = document.createElement('div'); o.tag.className = 'who'; o.tag.innerHTML = '<div><p hidden></p><b></b></div>'; o.tag.querySelector('b').textContent = o.p.name; this.el.append(o.tag); } o.tag.hidden = false; const talk = o.bubble && this.t < o.bubbleT ? o.bubble : ''; if (o.said !== talk) { o.said = talk; const q = o.tag.querySelector('p'); q.hidden = !talk; q.textContent = talk; } if (!talk) o.bubble = null; o.tag.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px)`;
  }
}

// ---- the avenue of stands, on the way up to the tower ----
export const SPOTS = [[-7, -12.8, 1], [7, -12.8, -1], [-7, -20, 1], [7, -20, -1], [-7, -24.5, 1], [7, -24.5, -1], [-7, -34.4, 1], [7, -34.4, -1]];
export class Avenue {
  constructor(world) { this.w = world; this.slots = SPOTS.map(([x, z, side]) => ({ x, z, side, sig: null, group: null, id: null })); this.spin = []; SPOTS.forEach(([x, z]) => world.rounds.push([x, z, 0.75])); STAND.avenue = [5, -13]; }
  // People in the city now come first, then the ones with the most hearts. Your own is always there.
  set(people, me) {
    const list = people.filter((p) => p.show.length || p.id === me).sort((a, b) => (b.id === me) - (a.id === me) || b.online - a.online || b.hearts - a.hearts || (a.id < b.id ? -1 : 1)).slice(0, SPOTS.length); const keep = new Set(list.map((p) => p.id));
    for (const s of this.slots) if (s.id && !keep.has(s.id)) this.clear(s); for (const p of list) { const s = this.slots.find((q) => q.id === p.id) || this.slots.find((q) => !q.id); s.id = p.id; const sig = JSON.stringify([p.name, p.show.map((i) => [i.uid, i.finish]), p.hearts]); if (s.sig !== sig) { this.clear(s, true); s.sig = sig; this.build(s, p); } }
  }
  clear(s, keep) { if (s.group) { free(s.group); s.group = null; } this.spin = this.spin.filter((o) => o.slot !== s); s.sig = null; if (!keep) s.id = null; }
  build(s, p) {
    const g = s.group = new THREE.Group(); const k = new Kit(); k.box(2.7, 0.5, 1, '#e8edf6', 0, 0, 0, { round: 0.05 }); k.box(0.94, 0.95, 0.96, '#ffffff', 0, 0, 0, { round: 0.05 }); k.box(2.8, 0.1, 1.1, '#ffc83d', 0, 0, 0, { g: 'shiny' }); g.add(k.build());
    const name = sign(p.name, { w: 2.3, h: 0.42, bg: '#1b2747', fg: '#ffffff' }); name.position.set(0, 0.29, 0.515); g.add(name); if (p.hearts) { const h = sign(`${p.hearts} heart${p.hearts === 1 ? '' : 's'}`, { w: 0.86, h: 0.24, fg: '#c93a27' }); h.position.set(0, 0.74, 0.49); g.add(h); }
    [[0, 0.95], [-0.92, 0.5], [0.92, 0.5]].forEach(([x, y], i) => { const it = p.show[i]; if (!it) return; const o = makeThing(it); const box = new THREE.Box3().setFromObject(o); const c = box.getCenter(V(0, 0, 0)); const size = box.getSize(V(0, 0, 0)); const sc = (i ? 1.05 : 1.55) / Math.max(size.x, size.y, size.z); const hold = new THREE.Group(); o.position.copy(c).multiplyScalar(-1); hold.add(o); hold.scale.setScalar(sc); hold.position.set(x, y + (size.y * sc) / 2 + 0.06, 0); g.add(hold); this.spin.push({ slot: s, o: hold, i }); });
    g.position.set(s.x, 0.14, s.z); g.rotation.y = s.side * (PI / 2); g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); this.w.scene.add(g);
  }
  update(t) { const f = this.w.focus; if (f.z > 24) return; for (const s of this.spin) s.o.rotation.y = t * 0.6 + s.i * 1.3; }
  near(x, z) { return this.slots.filter((s) => s.id).map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) })).filter((q) => q.d < 2.6).sort((a, b) => a.d - b.d)[0]?.s || null; }
}

// ---- the market stall where people sell to each other ----
export function addMarket(world) {
  LOTS.market = { x: -14.5, z: 26.4, w: 5, d: 2.2 }; STAND.market = [-14.5, 28.7]; const k = new Kit(); const w = '#8a5a33';
  k.box(5, 1, 1.5, '#c98a4e', 0, 0, 0.2, { round: 0.05 }); k.box(5.2, 0.12, 1.8, '#f3ead9', 0, 1, 0.2); for (const x of [-2.4, 2.4]) for (const z of [-0.8, 1]) k.box(0.16, 2.9, 0.16, w, x, 0, z); for (let i = 0; i < 8; i++) k.box(0.68, 0.1, 2.6, i % 2 ? '#ffffff' : '#2e7bff', -2.38 + i * 0.68, 2.9, 0.1, { r: [0.14, 0, 0] }); for (const [x, c] of [[-1.7, '#ff5d47'], [-0.6, '#ffc83d'], [0.6, '#22c58b'], [1.7, '#8b5cf6']]) k.box(0.62, 0.4, 0.62, c, x, 1.12, 0.3, { round: 0.06 });
  const g = k.build(); const s = sign('MARKET', { w: 3, h: 0.62, bg: '#1b2747' }); s.position.set(0, 2.55, 1.16); g.add(s); g.position.set(LOTS.market.x, 0.04, LOTS.market.z); world.scene.add(g); world.lots.market = { sig: 'market', obj: g, pop: 0 }; world.blocks.push([-17.3, 27.7, -11.7, 25.2]);
}
