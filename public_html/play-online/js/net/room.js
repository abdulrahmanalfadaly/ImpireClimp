// Inside a home, together with whoever else is there: walk around, sit down, play the piano, watch TV. In your own home you can also decorate.
import * as THREE from 'three';
import { Home } from '../home.js';
import { FURNITURE } from '../content.js';
import { posePerson } from '../models.js';
import { posePet } from '../pets.js';
import { playerSteps } from '../people.js';
import { free } from '../kit.js';
import { esc, icon } from '../ui.js';
import { Me } from './net.js';
import { Bubbles, fullLook, makePal, overHead, poseEmote, restEmote, NAME_GAP } from './others.js';
import { Steps } from './steps.js';
import { holdPose, restPose } from './poses.js';
import { nameTag } from './nametag.js';
import { Screen } from './room-tv.js';
import { USES, NOTES, Floor, seatAt, seatsIn, spotOf, keyOf, same } from './room-rules.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z); const PACE = 3.7; const wood = () => 'wood'; const REACH = 1.5; // how close you have to be to use something
const turnTo = (a, b) => { let d = b - a; while (d > PI) d -= PI * 2; while (d < -PI) d += PI * 2; return d; };
// Songs everybody knows, on the eight keys. A dot is a rest.
const SONGS = [['Twinkle, twinkle', '00445545.33221100.44332211.44332211.00445545.33221100', 300], ['Ode to joy', '2234432100122.112234432100121.00', 290], ['Row your boat', '0.00122.21234.777444222000.43210', 260]];
const DRUMS = ['Kick', 'Snare', 'Hat', 'Tom', 'Low tom', 'Crash'];
const ROBOT = ['Welcome home. I dusted everything twice.', 'Would you like some tea? I made eleven cups.', 'I counted your socks. One is missing.', 'I do not sleep. I only wait for you.', 'Beep. That means I like you.', 'The sofa told me it misses you.'];
const COLORS = ['#ff5d47', '#ffc83d', '#2e9bff', '#22c58b', '#ff7eb6', '#8b5cf6'];

// How somebody looks while they sit, lie or play. `hit` is the moment of the last note.
const POSES = {
  sit(u, p, t) { posePerson(p, t, 0, 'sit'); u.armL.rotation.x = u.armR.rotation.x = -0.42; u.elbowL.rotation.x = u.elbowR.rotation.x = -0.75; },
  soak(u, p, t) { posePerson(p, t, 0, 'sit'); u.armL.rotation.z = -1.15; u.armR.rotation.z = 1.15; u.armL.rotation.x = u.armR.rotation.x = 0.25; p.position.y += Math.sin(t * 1.6) * 0.015; },
  lie(u, p, t) { posePerson(p, t * 0.6, 0); p.rotation.x = -PI / 2; u.armL.rotation.x = u.armR.rotation.x = 0; u.kneeL.rotation.x = u.kneeR.rotation.x = 0.06; },
  type(u, p, t) { posePerson(p, t, 0, 'sit'); u.armL.rotation.x = -0.72 + Math.sin(t * 11) * 0.03; u.armR.rotation.x = -0.72 + Math.sin(t * 13) * 0.03; u.elbowL.rotation.x = u.elbowR.rotation.x = -0.8; },
  keys(u, p, t, hit, side) { posePerson(p, t, 0, 'sit'); const d = Math.max(0, 1 - (t - hit) * 6) * 0.22; u.armL.rotation.x = -0.6 + (side ? 0 : d); u.armR.rotation.x = -0.6 + (side ? d : 0); u.elbowL.rotation.x = u.elbowR.rotation.x = -0.85; p.rotation.z = Math.sin(t * 1.4) * 0.02; },
  drum(u, p, t, hit, side) { posePerson(p, t, 0, 'sit'); const d = Math.max(0, 1 - (t - hit) * 7); u.armL.rotation.x = -0.9 + (side ? 0 : d * 0.6); u.armR.rotation.x = -0.9 + (side ? d * 0.6 : 0); u.elbowL.rotation.x = -0.9 + (side ? 0 : d * 0.5); u.elbowR.rotation.x = -0.9 + (side ? d * 0.5 : 0); u.head.position.y -= d * 0.02; },
  game(u, p, t) { posePerson(p, t, 0); u.armL.rotation.x = -0.62 + Math.sin(t * 9) * 0.05; u.armR.rotation.x = -0.62 + Math.sin(t * 14) * 0.06; u.elbowL.rotation.x = u.elbowR.rotation.x = -0.85; p.rotation.z = Math.sin(t * 2.2) * 0.03; },
  look(u, p, t) { posePerson(p, t, 0); p.rotation.x = 0.16; u.armR.rotation.x = -1; u.elbowR.rotation.x = -1.4; },
};

export class Room extends Home {
  constructor(ctx) { super(ctx); this.real = ctx.game; this.chat = true; this.room = true; this.folk = new Map(); this.screens = new Map(); this.zoom = 1; this.cam = null; this.ptr = new Map(); this.feet = new Steps(ctx.snd); this.v = V(0, 0, 0); }
  get my() { return this.folk.get(this.real.id); }
  get own() { return this.who?.id === this.real.id; }
  // `d` is what the city said when you went in.
  show(d) { this.who = d; this.game = this.real; if (d.id !== this.real.id) { this.game = new Me(); this.game.s.player = { name: d.name, look: d.look }; this.looks(d); } this.on = d.on; }
  looks(d) { Object.assign(this.game.s, { home: d.home, floors: d.floors, house: d.house, fish: d.fish, murals: d.murals }); this.who.comfort = d.comfort; }
  start(done) {
    this.deco = false; this.cam = null; this.near = null; this.path = []; this.want = null; this.sent = null; this.sendT = 0; this.bot = null; this.song = 0; this.list0 = null; this.zoom = 1; this.shut = this.rising = this.busy = false; super.start(done); document.body.classList.add('in-room');
    this.layer = document.createElement('div'); this.layer.className = 'roomtags'; this.el.prepend(this.layer); const press = this.el.onpointerdown; this.el.onpointerdown = (e) => { const b = e.target.closest('[data-n]'); if (b) { this.snd.wake(); this.hit(+b.dataset.n); } else press(e); }; this.el.onwheel = (e) => { this.zoom = Math.max(0.55, Math.min(1.7, this.zoom * (1 + Math.sign(e.deltaY) * 0.08))); }; this.sync(this.who.people, true); this.flip(); this.draw();
  }
  // ---- who is here ----
  people() { this.folk = new Map(); }
  empty() { for (const a of this.folk.values()) this.drop(a); this.folk.clear(); for (const s of this.screens.values()) s.end(); this.screens.clear(); }
  drop(a) { if (a.root) free(a.root); if (a.pet) free(a.pet); a.el?.remove(); }
  look(id) { const p = this.ui().person(id); return id === this.real.id ? { ...p, name: this.real.s.player.name, look: this.real.s.player.look, wear: this.real.s.wear, pet: this.real.s.pet } : p; }
  sync(list, first = false) {
    const here = new Set(list.map(([id]) => id)); for (const [id, a] of this.folk) if (!here.has(id)) { this.drop(a); this.folk.delete(id); if (!first) this.snd.play('pop'); }
    for (const [id, x, z, f, v, seat] of list) {
      let a = this.folk.get(id); const mine = id === this.real.id; if (!a) { a = { id, x, z, f, v: 0, to: { x, z, f, v }, seat, talk: new Bubbles(), hit: -9, side: 0, emote: null, sig: null }; this.folk.set(id, a); if (!first) this.snd.play('pop'); }
      if (mine && this.rising && seat) continue; if (seat && (!a.seat || a.seat[0] !== seat[0] || a.seat[1] !== seat[1])) { this.path = mine ? [] : this.path; if (mine) this.want = null; } if (a.seat && !seat && mine && !this.rising) this.stood(a, x, z); a.seat = seat; a.to = { x, z, f, v }; if (mine) this.rising = false;
    }
    if (this.statEl) this.draw();
  }
  // Somebody is built in small steps, because all at once would stop the picture for a moment.
  dress(a) { const p = this.look(a.id); if (!p) return; const sig = JSON.stringify([p.look, p.wear, p.pet, p.petStage]); if (a.sig === sig) return; if (a.job?.sig !== sig) a.job = { sig, run: this.make(a, p) }; const end = performance.now() + 7; let r; do r = a.job.run.next(); while (!r.done && performance.now() < end); if (r.done) { a.sig = sig; a.job = null; } }
  * make(a, p) { const person = yield* playerSteps(fullLook(p)); yield; const pet = p.pet ? makePal(p.pet, p.petStage || 0) : null; if (a.root) free(a.root); if (a.pet) free(a.pet); a.root = new THREE.Group(); a.root.add(person); a.person = person; a.pose = null; a.pet = pet; this.scene.add(a.root); if (pet) { const q = this.floor.nearest(a.x - 0.8, a.z - 0.8) || a; pet.position.set(q.x, 0, q.z); this.scene.add(pet); } a.root.traverse((m) => { if (m.isMesh) m.castShadow = m.userData.dark !== false; }); }

  // ---- the room ----
  draw() {
    if (!this.statEl) return; const n = this.folk.size; document.body.classList.toggle('in-deco', this.deco); if (this.deco) { super.draw(); this.bar.insertAdjacentHTML('beforeend', this.sel ? '' : '<button class="btn" data-h="done">Done</button>'); return; }
    this.statEl.innerHTML = `<div><small>${this.own ? 'Your home' : `${esc(this.who.name)}'s home`}</small><b>${n} here</b></div>`; this.bar.innerHTML = this.buttons(); this.shown = this.key0();
  }
  key0() { const a = this.my; return a?.seat ? `s${a.seat}` : this.near ? `n${this.near.i}/${this.near.say}` : ''; }
  buttons() {
    const a = this.my; const it = a?.seat && this.list[a.seat[0]]; const kind = it && USES[it.id].plays; document.body.classList.toggle('in-band', !!kind); const deco = `<button class="btn ghost cam" data-h="photo" aria-label="Take a photo">${icon('camera')}</button>` + (this.own ? '<button class="btn" data-h="deco">Decorate</button>' : '');
    if (kind) return `<div class="keys ${kind}">${Array.from({ length: NOTES[kind] }, (_, i) => `<button data-n="${i}" aria-label="${kind === 'piano' ? `Key ${i + 1}` : DRUMS[i]}"><b>${kind === 'piano' ? 'CDEFGABC'[i] : DRUMS[i]}</b><kbd>${i + 1}</kbd></button>`).join('')}</div>${kind === 'piano' ? `<button class="btn" data-h="song">${this.playing ? 'Stop the song' : 'Play a song'}</button>` : ''}<button class="btn ghost" data-h="use"><kbd>E</kbd>Stand up</button>`;
    if (it) return `<button class="btn gold big" data-h="use"><kbd>E</kbd>${{ lie: 'Get up', soak: 'Get out' }[USES[it.id].seats[a.seat[1]][4]] || 'Stand up'}</button>${deco}`; return `${this.near ? `<button class="btn gold big" data-h="use"><kbd>E</kbd>${this.near.say}</button>` : ''}${deco}`;
  }
  get floor() { const sig = `${this.n}|${this.list.map((it) => keyOf(it) + it.r).join()}`; if (sig !== this.floorSig) { this.floorSig = sig; this.floor_ = new Floor(this.list, this.n); this.flip(); } return this.floor_; }
  fill() { super.fill(); this.flip(); }
  // The city sends your whole game again and again, with new copies of the same furniture. The models are tied to the newest ones.
  link() { if (this.tied === this.list) return; this.tied = this.list; const { children } = this.things; if (children.length === this.list.length && this.list.every((it, i) => same(it, children[i].userData.it))) this.list.forEach((it, i) => { children[i].userData.it = it; }); else { this.measure(); this.fill(); } }
  thing(i) { const it = this.list[i]; return it && this.things.children.find((o) => o.userData.it === it); }
  // Shows what is switched on: the TV and the jukebox.
  flip() {
    if (!this.on) return; const juke = this.list.some((it) => it.id === 'jukebox' && this.on[keyOf(it)]); this.snd.tune = juke ? 'juke' : 'home'; this.juke = juke; const keep = new Set();
    for (const o of this.things.children) { const { it } = o.userData; if (it.id !== 'tv') continue; const ch = this.on[keyOf(it)] || 0; let s = this.screens.get(o); if (!s) { s = new Screen(() => this.real.city?.feed || []); this.screens.set(o, s); o.add(s.mesh); } keep.add(o); s.set(ch); } for (const [o, s] of this.screens) if (!keep.has(o)) { s.end(); this.screens.delete(o); }
  }
  // Taking a photo: the view comes closer, you look at it, and nothing else reacts.
  posed(cam) { this.snap = cam; this.zoom = 1; this.path = []; this.want = null; if (!cam) this.draw(); }
  h_photo() { if (!this.snap) this.ui().roomPhoto(this); }
  stand() { if (!this.deco) return; const a = this.my; if (a && !a.seat && !this.floor.free(a.x, a.z)) { const q = this.floor.nearest(a.x, a.z); if (q) { a.x = q.x; a.z = q.z; } } }
  frame(tall, dt = 1) {
    const all = super.frame(tall); const a = this.my; const goal = this.snap && a ? { dist: (tall ? 8.4 : 6.6) * this.zoom, y: 0.3, look: 0.95, x: a.x, z: a.z } : this.deco || !a ? { ...all, x: 0, z: 0 } : { dist: Math.min(all.dist, tall ? 17 : 13.5) * this.zoom, y: 0.48, look: 0.85, x: a.x * 0.85, z: a.z * 0.85 }; if (!this.cam) this.cam = goal; const k = Math.min(1, dt * 3.5); for (const q in goal) this.cam[q] += (goal[q] - this.cam[q]) * k; return this.cam;
  }

  // ---- what the city tells ----
  heard(m) {
    if (m.id !== this.who.id) return; if (m.gone) { this.shut = true; this.ui().toast('home', '', 'This home is closed now.'); this.close(); return; } this.on = m.on || this.on;
    if (m.home && !this.own) { const s = this.game.s.home; const paint = s.wall !== m.home.wall || s.floor !== m.home.floor; this.looks(m); const n = this.n; this.measure(); if (paint || n !== this.n) this.build(); this.fill(); } else if (m.home && this.n !== this.game.roomSize()) { this.measure(); this.build(); this.fill(); }
    if (m.people) this.sync(m.people); this.flip(); if (m.used) this.happen(...m.used);
  }
  steps(m) { if (m.id !== this.who.id) return; for (const [id, x, z, f, v] of m.p) { const a = this.folk.get(id); if (a && id !== this.real.id) a.to = { x, z, f, v }; } }
  note(m) { const a = this.folk.get(m.id); if (!a) return; this.played(a, m.kind, m.n, 0.8); }
  played(a, kind, n, v) { this.snd.note(kind, n, v); a.hit = this.t; a.side = kind === 'piano' ? (n > 3 ? 0 : 1) : n % 2; if (Math.random() < 0.7) this.bits.add(V(a.x, 1.75, a.z), V((Math.random() - 0.5) * 1.2, 1.6, (Math.random() - 0.5) * 1.2), COLORS[n % 6], 0.09, 0.9, 0.4); }
  say(m) { this.folk.get(m.id)?.talk.say(m.text, this.t); }
  emote(m) { const a = this.folk.get(m.id); if (a) a.emote = { e: m.e, until: this.t + 2.6 }; }
  // After the connection was lost, you go in again.
  async again() { const r = await this.real.act('visit', this.who.id); if (this.el.hidden) return; if (r.err) { this.shut = true; this.close(); return; } this.on = r.on; this.sent = null; this.sync(r.people); this.flip(); }

  // ---- things you can do ----
  // What is close enough to use. A thing whose seats are all taken does not count.
  find(x, z) {
    let best = null; const taken = new Set([...this.folk.values()].filter((a) => a.seat).map((a) => a.seat.join())); this.list.forEach((it, i) => {
      const u = USES[it.id]; if (!u) return; const p = spotOf(it, this.n); const d = Math.hypot(Math.max(0, Math.abs(x - p.x) - p.a / 2), Math.max(0, Math.abs(z - p.z) - p.b / 2)); if (d > 0.75) return; let k = null; let q = d;
      if (u.seats) { let bd = 1e9; u.seats.forEach((_, j) => { if (taken.has(`${i},${j}`)) return; const s = seatAt(it, j, this.n); const e = Math.hypot(s.x - x, s.z - z); if (e < bd) { bd = e; k = j; } }); if (k === null) return; q += Math.min(1, bd) * 0.2; }
      if (!best || q < best.q) best = { i, k, q, say: u.off && this.on[keyOf(it)] ? u.off : u.say };
    }); return best;
  }
  async use(q = this.near) { if (!q || this.busy) return; this.busy = true; const r = q.k !== null ? await this.real.act('roomSit', q.i, q.k) : await this.real.act('roomUse', q.i); this.busy = false; if (r.err && r.err !== 'One moment.') this.ui().no(r.err); }
  // Up again, onto the free spot next to where you sat.
  rise() { const a = this.my; if (!a?.seat) return; const q = this.stood(a, a.x, a.z); this.rising = true; this.playing = null; this.real.act('roomSit', null, null, q.x, q.z); this.draw(); }
  stood(a, x, z) { a.seat = null; const q = this.floor.nearest(x, z) || { x, z }; a.x = q.x; a.z = q.z; a.v = 0; this.sent = null; return q; }
  h_use() { if (this.my?.seat) this.rise(); else this.use(); }
  h_deco() { this.rise(); this.deco = true; this.real.homeOpen = 'room'; this.path = []; this.draw(); }
  h_done() { this.sel = null; this.deco = false; this.draw(); this.real.sendHome().finally(() => { if (!this.deco) this.real.homeOpen = false; }); }
  h_song() { if (this.playing) { this.playing = null; this.draw(); return; } const [name, keys, ms] = SONGS[this.song++ % SONGS.length]; this.playing = { keys, ms: ms / 1000, i: 0, t: this.t }; this.ui().toast('star', '', name); this.draw(); }
  hit(n) { const a = this.my; const it = a?.seat && this.list[a.seat[0]]; const kind = it && USES[it.id].plays; if (!kind || !(n >= 0 && n < NOTES[kind])) return; this.played(a, kind, n, 1); this.real.act('roomNote', n); const b = this.bar.querySelector(`[data-n="${n}"]`); if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 130); } }
  // What everybody sees when somebody used a thing.
  happen(i, by) {
    const o = this.thing(i); if (!o) return; const { it } = o.userData; const at = o.position; const up = (y, colors, n, speed, more) => this.bits.burst(V(at.x, y, at.z), colors, n, speed, more); const mine = by === this.real.id;
    if (it.id === 'tv' || it.id === 'jukebox') { this.snd.play('ratchet'); if (this.my?.seat || !mine) return; this.draw(); return; }
    if (it.id === 'robot') { const b = this.bot ||= { talk: new Bubbles() }; b.o = o; b.talk.say(ROBOT[Math.floor(this.t * 7 + i) % ROBOT.length], this.t); this.snd.play('message'); } else if (it.id === 'tank') { this.snd.play('splash'); up(1.7, ['#ffb35c', '#ff8a1f'], 10, 1.2); } else if (it.id === 'gumball') { this.snd.play('pop'); up(0.9, COLORS, 5, 3, { size: 0.12 }); } else if (it.id === 'globe') { this.snd.play('scrub'); up(0.9, ['#ffffff'], 26, 3, { g: 2, life: 1.6, size: 0.05 }); } else if (it.id === 'musicbox') { [523, 659, 784, 659, 880, 784, 659, 1047].forEach((f, k) => this.snd.tone(f * 2, k * 0.24, 0.7, { type: 'sine', v: 0.14 })); up(1.1, ['#ffc83d', '#ff7eb6'], 8, 1.6, { g: 1, life: 1.4 }); } else if (it.id === 'cake') { this.snd.play('win'); up(1.4, COLORS, 40, 5, { g: 5, life: 1.4 }); }
  }

  // ---- fingers, mouse and keys ----
  down(e) { if (this.deco) { super.down(e); return; } this.el.setPointerCapture?.(e.pointerId); this.ptr.set(e.pointerId, [e.clientX, e.clientY]); this.moved = this.ptr.size > 1 ? 99 : 0; this.pinch = 0; }
  move(e) {
    if (this.deco) { super.move(e); return; } const l = this.ptr.get(e.pointerId); if (!l) return; const dx = e.clientX - l[0]; const dy = e.clientY - l[1]; this.ptr.set(e.pointerId, [e.clientX, e.clientY]); if (this.ptr.size === 2) { const [a, b] = [...this.ptr.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (this.pinch) this.zoom = Math.max(0.55, Math.min(1.7, this.zoom * (this.pinch / d))); this.pinch = d; return; }
    this.moved += Math.hypot(dx, dy); if (this.moved > 9) this.yaw = Math.max(0.12, Math.min(1.45, this.yaw - dx * 0.005));
  }
  up(e) { if (this.deco) { super.up(); return; } const had = this.ptr.delete(e?.pointerId); if (!had || e.type === 'pointercancel' || e.button > 0 || this.moved > 9 || this.ui().open) return; this.tap(e); }
  // A tap on a friend opens their page, on a thing you go there and use it, and on the floor you walk there.
  tap(e) {
    if (this.snap) return;
    const ray = this.ray(e); let who = null; let bd = 1e9; const box = new THREE.Box3(); for (const a of this.folk.values()) if (a.id !== this.real.id && a.root) { const y = a.root.position.y; const lie = a.pose === 'lie' ? 0.9 : 0.35; box.min.set(a.x - lie, y, a.z - lie); box.max.set(a.x + lie, y + (a.pose === 'lie' ? 0.5 : 1.8), a.z + lie); const h = ray.ray.intersectBox(box, this.v); if (h && h.distanceTo(ray.ray.origin) < bd) { bd = h.distanceTo(ray.ray.origin); who = a.id; } }
    const hit = ray.intersectObjects(this.things.children, true).find((h) => { let o = h.object; while (o && !o.userData.it) o = o.parent; h.it = o?.userData.it; return h.it && !FURNITURE[h.it.id].flat; }); if (who && (!hit || bd < hit.distance)) { this.ui().meet(who); return; }
    const a = this.my; if (!a) return; if (hit && USES[hit.it.id]) { const i = this.list.indexOf(hit.it); if (a.seat?.[0] === i) { this.rise(); return; } const q = this.pickSeat(i, hit.point); if (!q) { this.ui().no('Somebody is already there.'); return; } if (a.seat) this.rise(); this.want = q; const s = q.k === null ? { x: hit.point.x, z: hit.point.z } : seatAt(hit.it, q.k, this.n); this.go(s.x, s.z); return; }
    const p = this.ground(e); if (!p) return; if (a.seat) this.rise(); this.want = null; this.go(p.x, p.z);
  }
  pickSeat(i, at) { const it = this.list[i]; const u = USES[it.id]; if (!u.seats) return { i, k: null }; const taken = new Set([...this.folk.values()].filter((a) => a.seat).map((a) => a.seat.join())); let best = null; let bd = 1e9; u.seats.forEach((_, k) => { if (taken.has(`${i},${k}`)) return; const s = seatAt(it, k, this.n); const d = Math.hypot(s.x - at.x, s.z - at.z); if (d < bd) { bd = d; best = { i, k }; } }); return best; }
  go(x, z) { const a = this.my; const h = this.n / 2; this.path = this.floor.route(a.x, a.z, Math.max(-h, Math.min(h, x)), Math.max(-h, Math.min(h, z))); }
  key(e, on) {
    if (!on) return; if (this.snap) { if (e.repeat) return; if (e.code === 'Escape') this.snap.leave(); else if (e.code === 'Space' || e.code === 'Enter') this.snap.shoot(); return; } if (this.deco) { if (e.code === 'Escape') { if (this.sel) this.pick(null); else this.h_done(); } else super.key(e, on); return; } if (e.repeat) return; if (e.code === 'Escape') { if (this.my?.seat) this.rise(); else this.close(); return; } if (e.code === 'KeyE' || e.code === 'Enter') { this.h_use(); return; } const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n) this.hit(+n[1] - 1);
  }
  close() { if (this.el.hidden) return; this.snap?.leave(); if (this.deco) this.h_done(); if (!this.shut) this.real.act('roomOut'); this.snd.tune = null; this.playing = null; document.body.classList.remove('in-room', 'in-deco', 'in-band'); this.el.onwheel = null; this.ptr.clear(); super.close(); }

  // ---- every frame ----
  update(dt, mv = { x: 0, y: 0 }) {
    this.link(); const a = this.my; if (!a) { super.update(dt); return; } const open = this.ui().open || this.ui().talking; if (this.snap && !a.seat) a.f += turnTo(a.f, this.yaw) * Math.min(1, dt * 8); const m = this.deco || this.snap || open ? { x: 0, y: 0 } : mv; const push = Math.hypot(m.x, m.y);
    if (push > 0.15) { if (a.seat) this.rise(); this.path = []; this.want = null; } let vx = 0; let vz = 0;
    if (!a.seat) {
      if (push > 0.15) { const k = PACE * Math.min(1, push) / push; const s = Math.sin(this.yaw); const c = Math.cos(this.yaw); vx = (-s * m.y + c * m.x) * k; vz = (-c * m.y - s * m.x) * k; } else if (this.path.length) { const [x, z] = this.path[0]; const d = Math.hypot(x - a.x, z - a.z); if (d < 0.09) this.path.shift(); else { const v = Math.min(PACE, d / Math.max(dt, 0.001)); vx = ((x - a.x) / d) * v; vz = ((z - a.z) / d) * v; } }
      const [x, z] = this.floor.step(a.x, a.z, vx * dt, vz * dt); const went = Math.hypot(x - a.x, z - a.z) / Math.max(dt, 0.001); if (vx || vz) { a.f += turnTo(a.f, Math.atan2(vx, vz)) * Math.min(1, dt * 12); if (this.path.length && went < 0.3) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > 0.4) { this.path = []; this.stuck = 0; } } else this.stuck = 0; } a.x = x; a.z = z; a.v += (went - a.v) * Math.min(1, dt * 12);
      if (this.want && !this.path.length) { const q = this.want; this.want = null; this.use(q); } this.near = this.deco ? null : this.find(a.x, a.z);
    } else this.near = null;
    if (this.playing) { const p = this.playing; if (this.t >= p.t) { const n = p.keys[p.i++]; p.t += p.ms; if (n === undefined) { this.playing = null; this.draw(); } else if (n !== '.') this.hit(+n); } }
    if (!this.deco && this.shown !== this.key0()) this.draw(); this.tell(dt, a); if (this.juke && Math.random() < dt * 3) { const o = this.things.children.find((q) => q.userData.it.id === 'jukebox'); if (o) this.bits.add(V(o.position.x, 1.8, o.position.z), V((Math.random() - 0.5) * 0.8, 1, (Math.random() - 0.5) * 0.8), COLORS[Math.floor(Math.random() * 6)], 0.1, 1.6, -0.2); }
    for (const s of this.screens.values()) s.update(this.t); super.update(dt);
  }
  tell(dt, a) { this.sendT -= dt; if (this.sendT > 0 || a.seat) return; this.sendT = 0.1; const r = (v) => Math.round(v * 100) / 100; const now = [r(a.x), r(a.z), r(a.f), r(a.v)]; if (this.sent?.every((v, i) => Math.abs(v - now[i]) < 0.02)) return; this.sent = now; this.real.wire.step(now); }
  pose(t, dt) {
    let busy = false; for (const a of this.folk.values()) {
      if (!busy) { const was = a.sig; this.dress(a); busy = !!a.job || was !== a.sig; } const mine = a.id === this.real.id; const s = a.seat && this.list[a.seat[0]] && seatAt(this.list[a.seat[0]], a.seat[1], this.n);
      if (!mine && !s) { const k = Math.min(1, dt * 9); const px = a.x; const pz = a.z; a.x += (a.to.x - a.x) * k; a.z += (a.to.z - a.z) * k; a.f += turnTo(a.f, a.to.f) * k; a.v += (Math.min(Math.hypot(a.x - px, a.z - pz) / Math.max(dt, 0.001), 5) - a.v) * Math.min(1, dt * 10); } if (s) { a.x = s.x; a.z = s.z; a.f = s.f; a.v = 0; } if (!a.root) continue;
      const pose = s ? s.pose : null; const p = a.person; if (pose !== a.pose || a.emote || pose) restEmote(p, null); a.pose = pose; a.root.position.set(a.x, s ? s.y : 0, a.z); a.root.rotation.y = a.f; if (pose) POSES[pose](p.userData, p, t, a.hit, a.side); else { posePerson(p, t, a.v < 0.15 ? 0 : a.v); this.feet.walk(a.id, t, a.v, wood, mine ? 0.8 : 0.4); } if (a.emote) { if (t < a.emote.until) { if (pose !== 'lie') poseEmote(p, a.emote, t); } else a.emote = null; } const hold = !pose && a.v < 0.2 && !a.emote && (mine ? this.snap?.pose : this.ui().person(a.id)?.pose); if (hold) { holdPose(p, hold, t, null); a.posed = true; } else if (a.posed) { a.posed = false; restPose(p, null); }
      if (pose === 'lie' && Math.random() < dt * 0.9) this.bits.add(V(a.x, s.y + 0.6, a.z), V(0.15, 0.55, 0), '#ffffff', 0.07, 1.6, 0); if (a.pet) this.heel(a, dt, t); this.label(a, mine, t);
    }
    if (this.bot) { const b = this.bot; b.el ||= this.tagEl(b.talk); const on = b.talk.tick(t) && b.o.parent; b.el.hidden = !on; if (on) this.put(b.el, this.v.copy(b.o.position).setY(2.1)); }
  }
  // A pet follows its owner around the furniture, and rests next to them when they sit.
  heel(a, dt, t) { const p = a.pet.position; a.petT = (a.petT || 0) - dt; if (a.petT < 0) { a.petT = 0.35; const q = this.floor.nearest(a.x - Math.sin(a.f) * (a.seat ? -1 : 1) + Math.cos(a.f) * 0.6, a.z - Math.cos(a.f) * (a.seat ? -1 : 1) - Math.sin(a.f) * 0.6); if (q && Math.hypot(q.x - p.x, q.z - p.z) > 0.7) a.petTo = this.floor.route(p.x, p.z, q.x, q.z); } let v = 0; const to = a.petTo?.[0]; if (to) { const dx = to[0] - p.x; const dz = to[1] - p.z; const d = Math.hypot(dx, dz); if (d < 0.1) a.petTo.shift(); else { v = Math.min(4, 1.5 + d * 1.5); p.x += (dx / d) * Math.min(d, v * dt); p.z += (dz / d) * Math.min(d, v * dt); a.pet.rotation.y += turnTo(a.pet.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 10); } } posePet(a.pet, t, v); }
  // ---- names and what people say ----
  tagEl(talk) { const el = document.createElement('div'); el.className = 'who'; el.innerHTML = '<div><div class="tagname"></div></div>'; el.firstChild.prepend(talk.el); this.layer.append(el); return el; }
  put(el, v) { v.project(this.camera); el.style.transform = `translate(${((v.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * innerHeight - NAME_GAP).toFixed(1)}px)`; }
  label(a, mine, t) { const talks = a.talk.tick(t); const show = !this.deco && (!mine || talks); a.el ||= this.tagEl(a.talk); a.el.hidden = !show; if (!show) return; const p = this.look(a.id); const html = mine || !p ? '' : nameTag(p); if (a.html !== html) { a.html = html; a.el.querySelector('.tagname').innerHTML = html; } if (a.pose === 'lie') this.put(a.el, this.v.set(a.x - Math.sin(a.f) * 1.6, a.root.position.y + 0.7, a.z - Math.cos(a.f) * 1.6)); else { a.root.updateMatrixWorld(); this.put(a.el, overHead(a.root, a.person, this.camera, this.v)); } }
}
