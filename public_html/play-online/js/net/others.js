// Everyone else in the city: where they are, what they wear, what they say, and the stands where they show things off.
import * as THREE from 'three';
import { posePerson } from '../models.js';
import { rideSteps } from '../rides.js';
import { makeItem } from '../things.js';
import { rough, simple } from '../loft.js';
import { playerSteps, putOn, sits } from '../people.js';
import { showTruck } from '../foodtruck.js';
import { makePet, posePet } from '../pets.js';
import { Kit, free, sign } from '../kit.js';
import { renderThumbs } from '../fix.js';
import { ITEMS, PAINTS, RIDES } from '../data.js';
import { LOTS, STAND } from '../world.js';
import { FINISH, PET_STAGES } from './rules.js';
import { poseJump } from './jump.js';
import { flyOther, makeGlider } from './glider.js';
import { nameTag } from './nametag.js';
import { KINDS } from './hide-rules.js';
import { makeThing as makeHide } from './hide-things.js';
import { KINDS as PIECES } from './course-rules.js';
import { pieceModel } from './course-things.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FAR = 80; // beyond this nobody is drawn
const CLEAR = 13; // beyond this, people and rides are drawn with less detail
const NEAR = 32; // beyond this, movement is updated less often and shadows and pets are left out
const stance = (ride) => (ride === 'kitchen' ? 'walk' : sits(ride) ? 'sit' : ride ? 'ride' : 'walk');
function finished(type, finish) { const o = makeItem(type, FINISH[finish].hex); const m = o.userData.paint.material; m.roughness = finish === 'gold' ? 0.22 : 0.08; m.metalness = finish === 'gold' ? 0.75 : 0.2; m.emissive = new THREE.Color(finish === 'gold' ? '#a35c00' : finish === 'crystal' ? '#1a8fb0' : '#4a1fb8'); m.emissiveIntensity = finish === 'galaxy' ? 0.7 : 0.45; if (finish === 'crystal') { m.transparent = true; m.opacity = 0.72; } return o; }

// The movement for each emote is added on top of the normal walk, by moving the whole person.
export function poseEmote(person, e, t) {
  const end = Math.max(0, Math.min(1, (e.until - t) * 3)); const { armL, armR, elbowL, elbowR } = person.userData;
  // Arms first. `to` moves an arm from where it hangs to where the emote wants it, and back at the end.
  const to = (arm, elbow, x, z, fold) => { arm.rotation.x += (x - arm.rotation.x) * end; arm.rotation.z += (z - arm.rotation.z) * end; elbow.rotation.x += (fold - elbow.rotation.x) * end; };
  if (e.e === 'wave') to(armR, elbowR, -2.75, 0.45 + Math.sin(t * 11) * 0.28, -0.35); else if (e.e === 'cheer') { to(armL, elbowL, -2.8, -0.3, -0.3); to(armR, elbowR, -2.8, 0.3, -0.3); } else if (e.e === 'dance') { const s = Math.sin(t * 8) * 0.6; to(armL, elbowL, -0.9 + s, 0, -1.5); to(armR, elbowR, -0.9 - s, 0, -1.5); } else if (e.e === 'laugh') { to(armL, elbowL, -0.35, 0.25, -1.7); to(armR, elbowR, -0.35, -0.25, -1.7); } else if (e.e === 'love') { to(armL, elbowL, -0.75, 0.35, -1.5); to(armR, elbowR, -0.75, -0.35, -1.5); }
  if (e.e === 'cheer') person.position.y += Math.abs(Math.sin(t * 9)) * 0.42 * end; else if (e.e === 'dance') { person.position.y += Math.abs(Math.sin(t * 8)) * 0.14 * end; person.rotation.y = Math.sin(t * 5) * 0.8 * end; person.rotation.z = Math.sin(t * 8) * 0.13 * end; } else if (e.e === 'spin') { person.rotation.y = (t * 9 % (PI * 2)) * end; person.position.y += 0.15 * end; } else if (e.e === 'sneak') { posePerson(person, t * 0.45, 0, 'work'); person.rotation.x = 0.3 * end; person.position.y -= 0.12 * end; } else if (e.e === 'shock') { armL.rotation.x = armR.rotation.x = -2.9; person.position.y += Math.abs(Math.sin(t * 12)) * 0.3 * end; } else if (e.e === 'laugh') person.rotation.x = Math.sin(t * 18) * 0.06 * end - 0.08 * end; else person.rotation.z = Math.sin(t * 9) * 0.1 * end;
}
// Babies have big heads, and a star pet wears a gold ring of light.
export function growPal(o, stage) { o.scale.setScalar(PET_STAGES[stage][2]); if (stage < 2) o.userData.head.scale.setScalar(stage ? 1.1 : 1.28); if (stage >= 3) { const k = new Kit(); k.torus(0.2, 0.035, '#ffc83d', 0, 0, 0, { r: [PI / 2, 0, 0], g: 'neon' }); if (stage === 4) for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; k.rock(i % 2 ? 0.05 : 0.075, ['#ff7eb6', '#9ff3ff', '#ffe27a', '#b79bff', '#9dff7a'][i % 5], Math.cos(a) * 0.62, -0.3 + Math.sin(i * 2.4) * 0.34, Math.sin(a) * 0.62, { g: 'neon' }); } const h = k.build({ shadow: false }); h.position.set(0, 0.52, 0); o.userData.head.add(h); } return o; }

// A stand, with the owner's name and hearts on the front.
function buildStand(name, hearts) {
  const g = new THREE.Group(); const k = new Kit(); k.box(2.7, 0.5, 1, '#e8edf6', 0, 0, 0, { round: 0.05 }); k.box(0.94, 0.95, 0.96, '#ffffff', 0, 0, 0, { round: 0.05 }); k.box(2.8, 0.1, 1.1, '#ffc83d', 0, 0, 0, { g: 'shiny' }); g.add(k.build());
  const n = sign(name, { w: 2.3, h: 0.42, bg: '#1b2747', fg: '#ffffff' }); n.position.set(0, 0.29, 0.515); g.add(n); if (hearts) { const h = sign(hearts, { w: 0.86, h: 0.24, fg: '#c93a27' }); h.position.set(0, 0.74, 0.49); g.add(h); } return g;
}
function buildMarket() {
  const k = new Kit(); const w = '#8a5a33';
  k.box(5, 1, 1.5, '#c98a4e', 0, 0, 0.2, { round: 0.05 }); k.box(5.2, 0.12, 1.8, '#f3ead9', 0, 1, 0.2); for (const x of [-2.4, 2.4]) for (const z of [-0.8, 1]) k.box(0.16, 2.9, 0.16, w, x, 0, z); for (let i = 0; i < 8; i++) k.box(0.68, 0.1, 2.6, i % 2 ? '#ffffff' : '#2e7bff', -2.38 + i * 0.68, 2.9, 0.1, { r: [0.14, 0, 0] }); for (const [x, c] of [[-1.7, '#ff5d47'], [-0.6, '#ffc83d'], [0.6, '#22c58b'], [1.7, '#8b5cf6']]) k.box(0.62, 0.4, 0.62, c, x, 1.12, 0.3, { round: 0.06 });
  const g = k.build(); const s = sign('MARKET', { w: 3, h: 0.62, bg: '#1b2747' }); s.position.set(0, 2.55, 1.16); g.add(s); return g;
}

export const fullLook = (p) => ({ ...p.look, shoes: '#ffffff', extras: Object.values(p.wear || {}) });
// A model of a thing somebody owns, in its paint or its rare finish.
export const makeThing = (it) => (FINISH[it.finish] ? finished(it.type, it.finish) : makeItem(it.type, PAINTS.find((p) => p.id === it.paint)?.hex));
export function restEmote(person, on) { person.rotation.set(0, 0, 0); person.userData.armL.rotation.z = person.userData.armR.rotation.z = 0; putOn(person, on); }
export const makePal = (kind, stage) => growPal(makePet(kind), stage);

// The game's stored pictures, plus the ones only this city has. Those are drawn the first time they are needed.
export function cityThumbs(base) {
  // Pictures that are seen together are drawn together, because starting a drawing takes the most time.
  const own = {}; const sets = [[['place-market', buildMarket, -0.45, 0.32, 0.9]], [['glider', makeGlider, -0.6, 0.42, 0.95]], Object.keys(KINDS).map((id) => [`hide-${id}`, () => makeHide(id), -0.5, 0.4, 0.95]), Object.keys(PIECES).map((id) => [`course-${id}`, () => pieceModel(id), -0.55, 0.5, 0.92]), ...Object.keys(FINISH).map((x) => Object.keys(ITEMS).map((id) => [`item-${id}-${x}`, () => makeThing({ type: id, finish: x }), id === 'skateboard' ? -0.9 : -0.55, 0.5, 0.8]))];
  const where = new Map(sets.flatMap((l) => l.map((r) => [r[0], l])));
  return new Proxy(base, { get(o, key) { const l = where.get(key); if (!l) return o[key]; if (!own[key]) Object.assign(own, renderThumbs(l)); return own[key]; } });
}

// The top of somebody's head as the camera sees it: from the middle of the head straight up the screen. A fixed point in the air would drift away sideways when the camera turns, and leave a bigger gap up close.
const ROUND = 0.14; export const NAME_GAP = 8; // how round the corners of a head are, and the pixels between a head and a name
export function overHead(root, person, camera, out) {
  const { head, top, headY } = person.userData; const tall = top.scale.y; const big = tall * head.scale.y; const box = head.userData.box ||= head.children.reduce((q, m) => { m.geometry.computeBoundingBox(); return q.union(m.geometry.boundingBox); }, new THREE.Box3());
  const e = camera.matrixWorld.elements; const c = Math.cos(root.rotation.y); const s = Math.sin(root.rotation.y); const half = (k) => ((box.max[k] - box.min[k]) / 2) * big - ROUND;
  const up = half('x') * Math.abs(e[4] * c - e[6] * s) + half('y') * Math.abs(e[5]) + half('z') * Math.abs(e[4] * s + e[6] * c) + ROUND + 0.05;
  out.copy(person.position); out.y += top.position.y + headY * tall + ((box.max.y + box.min.y) / 2) * big; out.applyQuaternion(root.quaternion).add(root.position); out.x += e[4] * up; out.y += e[5] * up; out.z += e[6] * up; return out;
}

// What somebody said lately, over their head. The newest is at the bottom and pushes the older ones up, so nothing is lost when they type fast.
const BUBBLES = 3; const BUBBLE_TIME = 15;
export class Bubbles {
  constructor() { this.el = document.createElement('div'); this.el.className = 'said'; this.el.hidden = true; this.list = []; }
  say(text, t) { const p = document.createElement('p'); p.textContent = text; this.el.append(p); this.list.push({ p, till: t + BUBBLE_TIME }); this.el.hidden = false; if (this.list.length > BUBBLES) this.drop(); }
  drop() { this.list.shift().p.remove(); this.el.hidden = !this.list.length; }
  // Takes the old ones away, and tells whether there is anything left to show.
  tick(t) { while (this.list.length && this.list[0].till <= t) this.drop(); return this.list.length > 0; }
}

export class Others {
  constructor(world, el, project) { Object.assign(this, { w: world, el, project }); this.who = new Map(); this.me = null; this.t = 0; this.frame = 0; this.most = 20; this.v = V(0, 0, 0); }
  setMe(id) { this.me = id; }
  // Everyone's profile. Only rebuilds a person when their look really changed.
  setPeople(list) {
    this.list = list; const on = new Set();
    for (const p of list) {
      if (!p.online || p.id === this.me) continue; on.add(p.id); let o = this.who.get(p.id); if (!o) { o = { id: p.id, to: null, x: 0, z: 0, f: 0, v: 0, m: 0, seen: false, talk: new Bubbles(), tick: (this.who.size * 7) % 4 }; this.who.set(p.id, o); }
      const sig = JSON.stringify([p.look, p.wear, p.ride, p.pet, p.petStage, p.truck && [p.truck.name, p.truck.color, p.truck.food]]); o.p = p; if (o.sig !== sig) { o.sig = sig; o.job = null; o.stale = true; }
    }
    for (const [id, o] of this.who) if (!on.has(id)) { this.drop(o); o.tag?.remove(); this.who.delete(id); }
  }
  at(list) { for (const [id, x, z, f, v, m, y = null] of list) { const o = this.who.get(id); if (!o) continue; o.to = { x, z, f, v, m, y }; if (!o.seen || Math.hypot(x - o.x, z - o.z) > 14) { o.x = x; o.z = z; o.f = f; o.y = undefined; o.seen = true; if (o.pet) o.pet.position.set(x - 1, 0.14, z); } } }
  drop(o) { if (o.root) { free(o.root); o.root = null; } if (o.pet) { free(o.pet); o.pet = null; } }
  // Building somebody with their clothes, ride and pet takes longer than one frame, so it is done in small steps. Until it is ready you see how they were before.
  * build(o) {
    const { p } = o; const root = new THREE.Group(); const person = yield* playerSteps(fullLook(p)); yield; const ride = p.ride ? yield* rideSteps(p.ride, p.truck) : null; yield; const pet = p.pet ? makePal(p.pet, p.petStage || 0) : null; yield;
    this.drop(o); root.add(person); if (ride) root.add(ride); Object.assign(o, { root, person, ride, pet, shade: true, open: false, stale: false }); restEmote(person, p.ride); this.w.scene.add(root); if (pet) { pet.position.set(o.x - 1, 0.14, o.z); this.w.scene.add(pet); }
  }
  // Goes on building for some milliseconds. This is the only one who gets a turn in this frame.
  work(o, ms) { const end = performance.now() + ms; o.job ||= this.build(o); let r; do r = o.job.next(); while (!r.done && performance.now() < end); if (r.done) o.job = null; }
  say(id, text) { const o = this.who.get(id); if (o) o.talk.say(text, this.t); }
  emote(id, e) { const o = this.who.get(id); if (o) o.emote = { e, until: this.t + (e === 'sneak' ? 2 : 2.6) }; }
  nearest(x, z, max) { let best = null; let bd = max; for (const o of this.who.values()) { if (!o.seen || o.m === 3 || !o.root?.visible || (o.to.y !== null && o.y > 2.5)) continue; const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; best = o; } } return best; }
  // The people under a tap or a click.
  hit(ray) { let id = null; let bd = 1e9; const box = this.box ||= new THREE.Box3(); for (const o of this.who.values()) if (o.root?.visible) { const r = o.p.ride === 'truck' ? 1.5 : o.m === 2 ? 1 : 0.45; box.min.set(o.x - r, o.y, o.z - r); box.max.set(o.x + r, o.y + (r > 1 ? 2.7 : 1.95), o.z + r); const h = ray.ray.intersectBox(box, this.v); const d = h && h.distanceTo(ray.ray.origin); if (h && d < bd) { bd = d; id = o.id; } } return id && { id, d: bd }; }

  update(dt, tags) {
    this.t += dt; const t = this.t; this.frame++; const c = this.w.focus; const near = []; const high = this.w.fly ? this.w.camera.position.y : 0; // from the air, people on the ground are further away than they look on the map
    for (const o of this.who.values()) {
      if (!o.to) continue; const k = Math.min(1, dt * 9); const px = o.x; const pz = o.z; o.x += (o.to.x - o.x) * k; o.z += (o.to.z - o.z) * k; let a = o.to.f - o.f; while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; o.f += a * k; o.turned = a * k; const went = Math.hypot(o.x - px, o.z - pz) / Math.max(dt, 0.001); o.v += (Math.min(went * 1.6, Math.max(0, +o.to.v || 0)) - o.v) * Math.min(1, dt * 10); o.m = o.to.m; o.d = Math.hypot(o.x - c.x, o.z - c.z, high - (high && o.y > 2.5 ? o.y : 0)); if (o.m !== 3 && !o.masked /* playing hide and seek */ && o.d < FAR) near.push(o); else { if (o.root) o.root.visible = false; if (o.pet) o.pet.visible = false; if (o.tag) o.tag.hidden = true; }
    }
    near.sort((x, y) => x.d - y.d); const next = near.slice(0, this.most).find((o) => o.stale); if (next) this.work(next, next.d < NEAR ? 9 : 4);
    near.forEach((o, i) => {
      if (i >= this.most || !o.root) { if (o.root) o.root.visible = false; if (o.pet) o.pet.visible = false; if (o.tag) o.tag.hidden = true; return; }
      const close = o.d < NEAR; o.root.visible = true; simple(o.root, o.d > (o.root.userData.simple ? CLEAR : CLEAR + 2)); // In a crowd only the nearest few get a shadow and a name, so it stays light and readable.
      const dark = close && i < (o.shade ? 11 : 8); if (o.shade !== dark) { o.shade = dark; o.root.traverse((q) => { if (q.isMesh) q.castShadow = dark && q.userData.dark !== false; }); }
      
      const wasY = o.y; const high = o.to.y ?? this.w.groundY(o.x, o.z); o.y = (o.y ?? high) + (high - (o.y ?? high)) * Math.min(1, dt * (o.to.y === null ? 14 : 9)); o.root.position.set(o.x, o.y, o.z); o.root.rotation.y = o.f; const open = !!o.p.truck?.open && !o.p.aboard; const ride = o.p.aboard ? 'row' : open ? 'kitchen' : o.p.ride; if (o.p.aboard) this.seat(o); if (open !== o.open) { o.open = open; restEmote(o.person, ride); showTruck(o.ride, { open }); } /* a food truck that is serving */
      if (close || (this.frame + o.tick) % 4 === 0) { posePerson(o.person, t + o.tick, open ? 0 : o.v, open && t < (o.cook || 0) ? 'work' : stance(ride)); if (o.to.y !== null && !ride && !o.gliding && wasY !== undefined && Math.abs(o.y - wasY) > dt * 0.9) poseJump(o.person, (o.y - wasY) / Math.max(dt, 0.001)); if (o.emote && !o.gliding) { restEmote(o.person, ride); if (t < o.emote.until) poseEmote(o.person, o.emote, t, ride); else o.emote = null; } } if (o.p.glide || o.wing) flyOther(o, dt, t, o.turned, this.w.groundY(o.x, o.z));
      if (o.pet) { o.pet.visible = close && ride !== 'kart' && ride !== 'truck' && ride !== 'kitchen' && !RIDES[ride]?.sea; if (close) this.walkPet(o, dt); }
      this.drawTag(o, tags && (o.talk.tick(t) ? o.d < 40 : o.d < 24 && i < (o.tag && !o.tag.hidden ? 11 : 8)));
    });
  }
  // Somebody on another person's boat sits exactly in their seat.
  seat(o) { const c = o.p.aboard === this.me ? this.w.player && { ...this.w.player.root.position, f: this.w.player.face, kind: this.w.player.rideId } : (() => { const q = this.who.get(o.p.aboard); return q && { x: q.x, y: q.y ?? 0, z: q.z, f: q.f, kind: q.p.ride }; })(); const s = c && RIDES[c.kind]?.sits?.[o.p.seat]; if (!s) return; o.root.position.set(c.x + Math.cos(c.f) * s[1] + Math.sin(c.f) * s[2], c.y + s[0], c.z - Math.sin(c.f) * s[1] + Math.cos(c.f) * s[2]); o.root.rotation.y = c.f; o.person.position.set(0, 0, 0); }
  walkPet(o, dt) { const m = o.pet.position; const gx = o.x - Math.sin(o.f) * 1.5 + Math.cos(o.f) * 0.7; const gz = o.z - Math.cos(o.f) * 1.5 - Math.sin(o.f) * 0.7; const dx = gx - m.x; const dz = gz - m.z; const d = Math.hypot(dx, dz); const go = d > 0.4 ? Math.min(20, d * 4) : 0; if (go) { m.x += (dx / d) * Math.min(d, go * dt); m.z += (dz / d) * Math.min(d, go * dt); o.pet.rotation.y = Math.atan2(dx, dz); } m.y = o.y; posePet(o.pet, this.t, go); }
  drawTag(o, show) {
    const s = show && this.project(o.gliding && o.lie > 0.3 ? this.v.copy(o.root.position).setY(o.y + 2.1) /* above the wing */ : overHead(o.root, o.person, this.w.camera, this.v)); if (!s) { if (o.tag) o.tag.hidden = true; return; }
    if (!o.tag) { o.tag = document.createElement('div'); o.tag.className = 'who'; o.tag.innerHTML = '<div><div class="tagname"></div></div>'; o.tag.firstChild.prepend(o.talk.el); this.el.append(o.tag); o.html = null; } const html = nameTag(o.p); if (o.html !== html) { o.html = html; o.tag.querySelector('.tagname').innerHTML = html; } o.tag.classList.toggle('far', o.d > 15); o.tag.hidden = false; o.tag.style.transform = `translate(${s[0].toFixed(1)}px,${(s[1] - NAME_GAP).toFixed(1)}px)`;
  }
}

// ---- the avenue of stands, on the way up to the tower ----
export const SPOTS = [[-7, -12.8, 1], [7, -12.8, -1], [-7, -19.4, 1], [7, -19.4, -1], [-11.8, -28, 1], [11.8, -28, -1], [-11.8, -34, 1], [11.8, -34, -1]];
export class Avenue {
  constructor(world) { this.w = world; this.slots = SPOTS.map(([x, z, side]) => ({ x, z, side, sig: null, group: null, id: null })); this.spin = []; STAND.avenue = [5, -13]; }
  // People in the city now come first, then the ones with the most hearts. Your own is always there.
  set(people, me) {
    const list = people.filter((p) => p.show.length || p.id === me).sort((a, b) => (b.id === me) - (a.id === me) || b.online - a.online || b.hearts - a.hearts || (a.id < b.id ? -1 : 1)).slice(0, SPOTS.length); const keep = new Set(list.map((p) => p.id));
    for (const s of this.slots) if (s.id && !keep.has(s.id)) this.clear(s); for (const p of list) { const s = this.slots.find((q) => q.id === p.id) || this.slots.find((q) => !q.id); s.id = p.id; const sig = JSON.stringify([p.name, p.show.map((i) => [i.uid, i.finish]), p.hearts]); if (s.sig !== sig) { this.clear(s, true); s.sig = sig; this.build(s, p); } }
    // Only a stand that is really there is in your way.
    const key = this.slots.map((s) => (s.id ? 1 : 0)).join(''); if (key !== this.key) { this.key = key; this.w.solid('avenue', { rounds: this.slots.filter((s) => s.id).map((s) => [s.x, s.z, 0.75]) }); }
  }
  clear(s, keep) { if (s.group) { free(s.group); s.group = null; } this.spin = this.spin.filter((o) => o.slot !== s); s.sig = null; if (!keep) s.id = null; }
  build(s, p) {
    const g = s.group = buildStand(p.name, p.hearts ? `${p.hearts} heart${p.hearts === 1 ? '' : 's'}` : '');
    [[0, 0.95], [-0.92, 0.5], [0.92, 0.5]].forEach(([x, y], i) => { const it = p.show[i]; if (!it) return; const o = rough(() => makeThing(it)); const box = new THREE.Box3().setFromObject(o); const c = box.getCenter(V(0, 0, 0)); const size = box.getSize(V(0, 0, 0)); const sc = (i ? 1.05 : 1.55) / Math.max(size.x, size.y, size.z); const hold = new THREE.Group(); o.position.copy(c).multiplyScalar(-1); hold.add(o); hold.scale.setScalar(sc); hold.position.set(x, y + (size.y * sc) / 2 + 0.06, 0); g.add(hold); this.spin.push({ slot: s, o: hold, i }); });
    g.position.set(s.x, 0.14, s.z); g.rotation.y = s.side * (PI / 2); g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); this.w.scene.add(g);
  }
  update(t) { const f = this.w.focus; if (f.z > 24) return; for (const s of this.spin) s.o.rotation.y = t * 0.6 + s.i * 1.3; }
  near(x, z) { return this.slots.filter((s) => s.id).map((s) => ({ s, d: Math.hypot(s.x - x, s.z - z) })).filter((q) => q.d < 2.6).sort((a, b) => a.d - b.d)[0]?.s || null; }
}

// ---- the market stall where people sell to each other ----
export function addMarket(world) {
  LOTS.market = { x: -14.5, z: 26.4, w: 5, d: 2.2 }; STAND.market = [-14.5, 28.7];
  const g = buildMarket(); g.position.set(LOTS.market.x, 0.04, LOTS.market.z); world.scene.add(g); world.lots.market = { sig: 'market', obj: g, pop: 0 }; world.blocks.push([-17.3, 27.7, -11.7, 25.2]);
}
