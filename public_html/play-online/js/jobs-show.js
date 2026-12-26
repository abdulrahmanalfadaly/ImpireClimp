// The work inside Skyline Studio: a live show. Notes run from the band towards you in four lanes, and you play them in time.
// You are on stage yourself. What you hit is the melody, so a good show also sounds good.
import * as THREE from 'three';
import { Job, Bits, stage, V } from './jobs.js';
import { Kit, free, sign } from './kit.js';
import { posePerson, LOOKS } from './models.js';
import { makePlayer } from './people.js';
import { nameOf, colorOf } from './net/company-rules.js';
import { SONGS, LANES, GOOD, chart, judge, meant, quality, times, points, pitch, chordAt } from './show-rules.js';

const COLORS = ['#ff5d47', '#ffc83d', '#22c58b', '#38a8ff']; // the same order as the band: drums, voice, keys, guitar
const KEYS = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
const LW = 1.75; const FAR = 24; const COMING = 1.9; const SPEED = FAR / COMING; // a note is on its way for this many seconds
const AT = (lane) => (lane - (LANES - 1) / 2) * LW;
const DECK = 1.5; const BACK = -27; const BIG = 2; // the stage: how high, how far away, and how large the band is
const BARS = 25; const FANS = 64; const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler();
const glow = (o = {}) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
const many = (geo, mat, n, scene) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) { m.setMatrixAt(i, M.makeScale(0, 0, 0)); m.setColorAt(i, new THREE.Color('#ffffff')); } scene.add(m); return m; };
const shape = (draw) => { const k = new Kit(); draw(k); const g = k.build({ shadow: false }); return g.children[0].geometry; };

export class ShowJob extends Job {
  constructor(ctx) {
    super(ctx, 'studio'); this.usesPointer = true; this.scene = stage('#11152f', { sun: 1.5, hemi: 1.25, size: 13, from: [4, 16, -8] }); const sun = this.scene.userData.sun; sun.target.position.set(0, 0, BACK); this.scene.fog = new THREE.Fog('#11152f', 34, 80); this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 140);
    this.hall(); this.lanes(); this.band = []; this.last = -1; this.bits = new Bits(this.scene, 220);
  }
  // ---- everything you see ----
  hall() {
    const k = new Kit(); const dark = '#1b2147'; k.box(80, 0.5, 90, '#171c3d', 0, -0.62, -20); k.box(60, 30, 0.5, '#141939', 0, -0.5, BACK - 9);
    k.box(24, DECK, 9, '#2b3468', 0, 0, BACK - 1.5, { round: 0.08 }); k.box(24.2, 0.16, 9.2, '#4a3a5e', 0, DECK, BACK - 1.5);
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { k.box(2, 1.9, 1.8, '#20264f', s * 10.4, DECK + 0.16 + i * 1.95, BACK + 0.6, { round: 0.1 }); k.cyl(0.62, 0.62, 0.1, '#0c1026', s * 10.4, DECK + 1.07 + i * 1.95, BACK + 1.5, { r: [Math.PI / 2, 0, 0], seg: 20 }); k.ball(0.24, '#4a5596', s * 10.4, DECK + 1.1 + i * 1.95, BACK + 1.52, { s: [1, 1, 0.5], seg: 10, rows: 8 }); } k.box(0.7, 15, 0.7, dark, s * 12.6, 0, BACK + 0.4); }
    k.box(26, 0.7, 0.7, dark, 0, 14.6, BACK + 0.4); for (let i = 0; i < 6; i++) { k.cyl(0.34, 0.46, 0.7, '#39427a', (i - 2.5) * 4, 13.8, BACK + 0.4, { seg: 14 }); }
    k.box(16.4, 8.2, 0.4, '#0a0d20', 0, DECK + 1.6, BACK - 5.6); for (let i = 0; i < LANES; i++) { const x = this.spot(i); k.cyl(1.5, 1.6, 0.34, '#20264f', x, DECK + 0.12, BACK, { seg: 28 }); }
    this.scene.add(k.build());
    this.trim = new THREE.Mesh(new THREE.BoxGeometry(24.3, 0.14, 0.12), new THREE.MeshBasicMaterial()); this.trim.position.set(0, DECK - 0.28, BACK + 3.05); this.scene.add(this.trim);
    // Whoever plays a lane stands on a disc in its colour, and it lights up with every hit.
    this.discs = COLORS.map((c, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.06, 28), new THREE.MeshBasicMaterial({ color: c })); m.position.set(this.spot(i), DECK + 0.49, BACK); m.userData.c = new THREE.Color(c); this.scene.add(m); return m; });
    this.wall = many(new THREE.BoxGeometry(0.46, 1, 0.2).translate(0, 0.5, 0), new THREE.MeshBasicMaterial(), BARS, this.scene); this.wall.position.set(0, DECK + 1.9, BACK - 5.3); const c = new THREE.Color(); for (let i = 0; i < BARS; i++) this.wall.setColorAt(i, c.set(COLORS[Math.min(3, Math.floor((i / BARS) * 4))]).lerp(new THREE.Color(COLORS[Math.min(3, Math.floor((i / BARS) * 4) + 1)]), ((i / BARS) * 4) % 1));
    const cone = new THREE.ConeGeometry(2.6, 17, 20, 1, true).translate(0, -8.5, 0); this.beams = [0, 1, 2, 3, 4, 5].map((i) => { const m = new THREE.Mesh(cone, glow({ color: COLORS[[0, 1, 2, 3, 0, 2][i]], opacity: 0.1, side: THREE.DoubleSide, fog: false })); m.position.set((i - 2.5) * 4, 13.8, BACK + 0.4); this.scene.add(m); return m; });
    // The crowd, on both sides of the lanes. Seen from behind, with an arm and a light stick up when they like it.
    const seat = (i) => { const s = i % 2 ? 1 : -1; const n = i >> 1; const row = Math.floor(n / 4); return [s * (5.1 + (n % 4) * 1.55 + (row % 2) * 0.7), -3.4 - row * 2.35]; }; this.fans = Array.from({ length: FANS }, (_, i) => { const [x, z] = seat(i); return { x, z, tall: 0.92 + ((i * 7) % 5) * 0.05, off: ((i * 13) % 10) / 10, likes: ((i * 29) % FANS) / FANS }; });
    const white = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); const S = this.scene; this.crowd = { body: many(shape((q) => { q.box(0.95, 1.25, 0.6, '#ffffff', 0, 0.9, 0, { round: 0.22 }); q.box(0.8, 1, 0.5, '#59608c', 0, 0, 0, { round: 0.1 }); }), white, FANS, S), head: many(shape((q) => q.box(0.92, 0.88, 0.86, '#ffffff', 0, 0, 0, { round: 0.36, seg: 3 })), white, FANS, S), arm: many(shape((q) => q.box(0.24, 1.15, 0.24, '#ffffff', 0, 0, 0, { round: 0.1 })), white, FANS, S), stick: many(new THREE.CapsuleGeometry(0.1, 0.85, 3, 8).translate(0, 1.6, 0), new THREE.MeshBasicMaterial(), FANS, S) };
    const hair = ['#3a2417', '#20140e', '#7a4a24', '#e0a13a', '#2aa3a0', '#17100c']; const wear = ['#ff5d47', '#ffc02e', '#22c58b', '#2e9bff', '#8b5cf6', '#ff7eb6', '#f4f4f4']; const skin = ['#ffd9b8', '#f0b98d', '#c98d5e', '#9a6238', '#6b4226']; for (let i = 0; i < FANS; i++) { this.crowd.body.setColorAt(i, c.set(wear[(i * 5) % 7])); this.crowd.head.setColorAt(i, c.set(hair[(i * 7) % 6])); this.crowd.arm.setColorAt(i, c.set(skin[(i * 3) % 5])); this.crowd.stick.setColorAt(i, c.set(['#ff7eb6', '#7dffb0', '#7fd8ff', '#ffe04d'][(i * 3) % 4])); }
  }
  lanes() {
    const k = new Kit(); const len = FAR + 4; k.box(LW * LANES + 0.5, 0.3, len, '#0c1026', 0, -0.4, 4 - len / 2); for (let i = 0; i < LANES; i++) k.box(LW - 0.1, 0.06, len, i % 2 ? '#252d60' : '#2b346c', AT(i), -0.12, 4 - len / 2); for (const s of [-1, 1]) k.box(0.12, 0.2, len, '#7f8fe0', s * (LW * 2 + 0.14), -0.12, 4 - len / 2, { g: 'neon' }); this.scene.add(k.build({ shadow: false }));
    const flat = new THREE.RingGeometry(0.5, 0.72, 36).rotateX(-Math.PI / 2); const lit = new THREE.CircleGeometry(0.72, 36).rotateX(-Math.PI / 2); const ray = new THREE.PlaneGeometry(LW - 0.12, 11).rotateX(-Math.PI / 2).translate(0, 0, -5.5); const fade = ray.attributes.position; const shades = new Float32Array(fade.count * 3); for (let i = 0; i < fade.count; i++) shades.fill(fade.getZ(i) < -5 ? 0 : 1, i * 3, i * 3 + 3); ray.setAttribute('color', new THREE.BufferAttribute(shades, 3));
    this.pads = COLORS.map((c, i) => { const g = new THREE.Group(); const ring = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color: c })); const full = new THREE.Mesh(lit, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.25, depthWrite: false })); const beam = new THREE.Mesh(ray, glow({ color: c, vertexColors: true, opacity: 0 })); full.position.y = 0.02; ring.position.y = 0.04; beam.position.y = 0.01; g.add(full, ring, beam); g.position.set(AT(i), 0, 0); this.scene.add(g); return { g, ring, full, beam, down: 0, hit: 0 }; });
    this.lines = many(new THREE.BoxGeometry(LW * LANES, 0.02, 0.07), new THREE.MeshBasicMaterial({ color: '#6f7cc4' }), 5, this.scene);
    this.tails = many(new THREE.BoxGeometry(0.62, 0.08, 1).translate(0, 0.02, -0.5), new THREE.MeshBasicMaterial(), 10, this.scene); this.gems = many(shape((q) => q.box(1.3, 0.34, 0.8, '#ffffff', 0, 0, 0, { round: 0.16, seg: 3 })), new THREE.MeshBasicMaterial(), 40, this.scene); this.tops = many(shape((q) => q.box(0.78, 0.1, 0.34, '#ffffff', 0, 0.3, 0, { round: 0.05 })), new THREE.MeshBasicMaterial(), 40, this.scene);
  }
  spot(i) { return (i - 1.5) * 3.9; }
  // You sing. The others are always the same three people.
  cast() {
    const p = this.game.s?.player?.look || LOOKS[0]; const look = { ...p, extras: Object.values(this.game.s?.wear || {}) }; const key = JSON.stringify(look); if (key === this.worn) return; this.worn = key; const all = [LOOKS[7], look, LOOKS[5], LOOKS[6]];
    all.forEach((l, i) => { if (this.band[i]) { if (i !== 1) return; free(this.band[i]); } const g = new THREE.Group(); const who = makePlayer(l); who.scale.setScalar(BIG); g.add(who, this.gear(i)); g.position.set(this.spot(i), DECK + 0.52, BACK); g.userData = { who, hop: 0 }; this.scene.add(g); this.band[i] = g; });
  }
  gear(i) {
    const k = new Kit(); const steel = '#c8d0de';
    if (i === 0) { k.cyl(0.85, 0.85, 0.8, '#ff5d47', 0, 0.9, 1.5, { r: [Math.PI / 2, 0, 0], seg: 24 }); k.cyl(0.74, 0.74, 0.82, '#fff3e0', 0, 0.9, 1.52, { r: [Math.PI / 2, 0, 0], seg: 24 }); for (const s of [-1, 1]) { k.cyl(0.46, 0.42, 0.42, '#ff5d47', s * 0.82, 1.5, 1.05, { r: [0.2, 0, 0], seg: 20 }); k.cyl(0.43, 0.43, 0.44, '#fff3e0', s * 0.82, 1.5, 1.05, { r: [0.2, 0, 0], seg: 20 }); k.cyl(0.04, 0.04, 2.4, steel, s * 1.4, 0, 0.9, { seg: 6 }); k.cyl(0.56, 0.6, 0.05, '#ffc83d', s * 1.4, 2.4, 0.9, { r: [0.15, 0, s * -0.12], seg: 22, g: 'shiny' }); } }
    if (i === 1) { k.cyl(0.42, 0.46, 0.08, '#30384f', 0, 0, 0.95, { seg: 18 }); k.cyl(0.04, 0.04, 2.35, steel, 0, 0, 0.95, { seg: 8 }); k.cyl(0.12, 0.09, 0.32, '#30384f', 0, 2.36, 0.86, { r: [-0.7, 0, 0], seg: 12 }); k.ball(0.16, steel, 0, 2.7, 0.72, { seg: 12, rows: 8, g: 'shiny' }); }
    if (i === 2) { k.box(2.5, 0.22, 0.75, '#ffffff', 0, 1.85, 1.05, { round: 0.06 }); k.box(2.3, 0.04, 0.4, '#1b2747', 0, 2.06, 1.0); for (let j = 0; j < 14; j++) k.box(0.13, 0.05, 0.36, '#ffffff', -1.04 + j * 0.16, 2.07, 1.0); k.box(2.5, 0.2, 0.05, '#22c58b', 0, 1.86, 1.44, { g: 'neon' }); for (const s of [-1, 1]) k.box(0.09, 2.15, 0.09, steel, 0, 0, 1.05, { r: [0, 0, s * 0.5] }); }
    if (i === 3) { const r = [0, 0, 0.42]; k.ball(0.5, '#2e9bff', -0.24, 1.75, 0.56, { s: [1.05, 0.95, 0.26] }); k.ball(0.38, '#2e9bff', 0.2, 1.93, 0.56, { s: [1.05, 0.95, 0.26] }); k.ball(0.2, '#ffffff', -0.08, 1.8, 0.68, { s: [1, 1, 0.2] }); k.box(1.7, 0.13, 0.1, '#8a5a33', 0.95, 2.24, 0.6, { r }); k.box(0.36, 0.22, 0.1, '#5b3420', 1.86, 2.64, 0.6, { r }); for (const y of [-0.03, 0.03]) k.box(2, 0.012, 0.02, '#ffffff', 0.72, 2.2 + y, 0.67, { r }); }
    return k.build();
  }
  // ---- the show ----
  start(done) {
    this.clean(); this.cast(); let i; do i = Math.floor(Math.random() * SONGS.length); while (i === this.last); this.last = i; this.song = SONGS[i]; Object.assign(this, chart(this.song));
    this.begin(done, `<div class="show-keys">${['D', 'F', 'J', 'K'].map((k) => `<kbd>${k}</kbd>`).join('')}</div><div class="show-word" aria-hidden="true"><b></b><span></span></div>`);
    this.pos = 0; this.next = 0; this.streak = 0; this.most = 0; this.slips = 0; this.mood = 0.3; this.held = new Map(); this.voices = new Map(); this.tapped = [-1, -1, -1, -1]; this.firstAt = this.notes[0].t; this.word = this.q('.show-word'); this.keysEl = [...this.el.querySelectorAll('.show-keys kbd')]; this.snd.rest = true; this.board();
    this.say(this.song.name, document.body.classList.contains('touch') ? 'Tap a lane when its note reaches the ring.' : 'Press D, F, J, K or click when a note reaches its ring.');
  }
  // The company's own name and colour, on the front of the stage.
  board() { const sh = this.game.city?.shops?.studio; this.trim.material.color.set(colorOf('studio', sh)); const name = nameOf('studio', sh).toUpperCase(); if (this.title?.userData.name === name) return; if (this.title) free(this.title); this.title = sign(name, { w: 9, h: 1.15, fg: '#ffffff', glow: true }); this.title.userData.name = name; this.title.position.set(0, 0.42, BACK + 3.04); this.scene.add(this.title); }
  clean() { this.snd.rest = false; for (const v of this.voices?.values() || []) this.hush(v); this.voices?.clear(); if (this.hum) { this.hum.src.stop(); this.hum.gain.disconnect(); this.hum = null; } if (this.bus) { const b = this.bus; this.bus = null; b.gain.setTargetAtTime(0, this.snd.ctx.currentTime, 0.1); setTimeout(() => b.disconnect(), 900); } }
  // The moment in the song right now. A tap lands between two pictures, so the time since the last one counts as well.
  now() { return this.pos + Math.min(0.05, Math.max(0, performance.now() - this.stamp) / 1000); }
  laneAt(x) { const [a] = this.screen(V(AT(0) - LW / 2, 0, 0)); const [b] = this.screen(V(AT(3) + LW / 2, 0, 0)); return Math.max(0, Math.min(LANES - 1, Math.floor(((x - a) / (b - a)) * LANES))); }
  // With a mouse there is one finger for four lanes, so a click also takes a note that is due in another lane, and both of two at once.
  down(e) { if (this.ready > 0) return; this.el.setPointerCapture?.(e.pointerId); const lane = this.laneAt(e.clientX); const mouse = e.pointerType === 'mouse'; const t = this.now(); let to = lane; if (mouse) { const n = meant(this.notes, t, null); if (n && Math.abs(n.t - t) <= GOOD) { const two = this.notes.filter((o) => o.t === n.t && o.hit === undefined); for (const o of two.slice(1)) { this.held.set(`mouse${o.lane}`, o.lane); this.press(o.lane, t); } to = n.lane; } } this.held.set(e.pointerId, to); this.press(to, t); }
  up(e) { this.let(e.pointerId); if (e.pointerType === 'mouse') for (let i = 0; i < LANES; i++) this.let(`mouse${i}`); }
  let(id) { const lane = this.held.get(id); if (lane === undefined) return; this.held.delete(id); if (![...this.held.values()].includes(lane)) this.release(lane, this.now()); }
  key(e, on) { const lane = KEYS[e.code]; if (lane === undefined || e.repeat || this.over || !this.active) return; if (!on) this.let(e.code); else if (!(this.ready > 0)) { this.held.set(e.code, lane); this.press(lane, this.now()); } }
  press(lane, t) {
    const p = this.pads[lane]; p.down = 1; const n = meant(this.notes, t, lane); const quick = t - this.tapped[lane] < 0.1; this.tapped[lane] = t;
    const hit = n ? judge(n.t - t) : 0; if (hit) { this.strike(n, hit); return; } if (n) { this.tell('Too early', ''); return; } if (quick || t < this.firstAt - 0.4 || this.notes.some((o) => o.lane === lane && o.holding)) return;
    this.slips++; this.lose(0.03); this.snd.tone(105, 0, 0.1, { type: 'square', v: 0.05 }); this.tell('Oops', 'bad');
  }
  strike(n, hit) {
    n.hit = hit; const was = times(this.streak); this.streak++; this.most = Math.max(this.most, this.streak); this.score += points(hit, this.streak); this.mood = Math.min(1, this.mood + (hit === 2 ? 0.022 : 0.012)); const p = this.pads[n.lane]; p.hit = 1; this.band[n.lane].userData.hop = 1;
    this.sing(n, hit); this.bits.burst(V(AT(n.lane), 0.3, 0), [COLORS[n.lane], '#ffffff'], hit === 2 ? 12 : 6, 5, { size: 0.12, life: 0.5 }); if (n.hold) n.holding = true; this.tell(hit === 2 ? 'Perfect' : 'Good', hit === 2 ? 'gold' : 'good');
    if (times(this.streak) > was) { this.cheer(0.5 + this.mood * 0.5); this.tell(`Points x${times(this.streak)}`, 'gold'); for (const s of [-1, 1]) this.bits.burst(V(s * 9, DECK + 3, BACK + 2), COLORS, 26, 13, { size: 0.24, life: 1.5 }); } if (this.streak === 5) this.say('');
  }
  release(lane, t) { this.pads[lane].down = 0; const n = this.notes.find((o) => o.lane === lane && o.holding); if (n) this.drop(n, t); }
  drop(n, t) { n.holding = false; const left = n.t + n.hold - t; n.held = left < 0.2 ? 1 : Math.max(0, 1 - left / n.hold); this.score += Math.round(n.held * 60 * times(this.streak)); const v = this.voices.get(n); if (v) { this.hush(v); this.voices.delete(n); } if (n.held === 1) { this.pads[n.lane].hit = 1; this.mood = Math.min(1, this.mood + 0.015); } }
  lose(n) { if (times(this.streak) > 1) this.snd.play('no'); this.streak = 0; this.mood = Math.max(0, this.mood - n); }
  tell(text, cls) { const w = this.word; w.className = `show-word ${cls}`; w.firstChild.textContent = text; w.lastChild.textContent = this.streak > 4 ? `${this.streak} in a row` : ''; void w.offsetWidth; w.classList.add('on'); }
  // ---- sound ----
  // The melody is what you hit, so a missed note is a hole in the song. A long note sounds until you let go.
  sing(n, hit) { const f = pitch(chordAt(this.song, n.step), n.lane); const v = this.voice(f, n.hold || 0.34, hit === 2 ? 0.34 : 0.26); if (n.hold && v) this.voices.set(n, v); if (hit === 2) this.snd.tone(f * 4, 0.01, 0.12, { type: 'sine', v: 0.06 }); }
  voice(f, d, v) {
    const c = this.snd.ctx; if (!c) return null; const g = c.createGain(); const lp = c.createBiquadFilter(); const t = c.currentTime; lp.type = 'lowpass'; lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(1300, t + Math.min(0.5, d)); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(v * (d > 0.4 ? 0.7 : 0.35), t + Math.min(0.2, d * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.12);
    for (const [k, type, l] of [[1, 'triangle', 0.8], [1.004, 'sawtooth', 0.22], [2, 'square', 0.07]]) { const o = c.createOscillator(); const a = c.createGain(); o.type = type; o.frequency.value = f * k; a.gain.value = l; o.connect(a).connect(lp); o.start(t); o.stop(t + d + 0.15); } lp.connect(g).connect(this.snd.fx); return g;
  }
  hush(g) { const c = this.snd.ctx; const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.03); }
  cheer(v) { for (let i = 0; i < 5; i++) this.snd.noise(i * 0.09, 0.9 - i * 0.08, { v: 0.07 * v * (1 + i * 0.3), f: 900 + i * 260, q: 0.7 }); }
  // The band behind you. Each step is planned a moment ahead, counted from where the picture is, so sound and picture stay together. Bluetooth is late, so it is told sooner.
  play() {
    const { snd, song, step } = this; const c = snd.ctx; if (!c) return; const { sfx, music } = snd.set;
    if (!this.bus) { this.bus = c.createGain(); this.bus.connect(snd.out); const src = c.createBufferSource(); const f = c.createBiquadFilter(); const gain = c.createGain(); src.buffer = snd.noiseBuf; src.loop = true; f.type = 'bandpass'; f.frequency.value = 750; f.Q.value = 0.6; gain.gain.value = 0; src.connect(f).connect(gain).connect(snd.fx); src.start(); this.hum = { src, gain }; }
    this.bus.gain.value = music ? 0.4 * snd.loud('music') : sfx ? 0.14 * snd.loud('sfx') : 0; // without music there is still a soft beat to play to
    this.hum.gain.gain.setTargetAtTime(0.012 + this.mood ** 2 * 0.1, c.currentTime, 0.3); const late = Math.min(0.25, c.outputLatency || c.baseLatency || 0);
    while (this.next * step < this.pos + 0.12 + late && this.next < song.bars.length * 8) this.beat(this.next++, Math.max(0, (this.next - 1) * step - this.pos - late));
  }
  beat(i, t) {
    const { snd, song, step, bus } = this; const s = i % 8; const ch = chordAt(song, i); const bar = Math.floor(i / 8); const f = pitch(ch, 0) / 2; const full = bar > 8; const end = i >= (song.bars.length - 1) * 8 + 4;
    if (bar === 0) { if (s % 2 === 0) snd.tone(s ? 880 : 1320, t, 0.07, { type: 'square', v: 0.18, bus }); if (s < 4) return; } if (end) { if (s === 4) { snd.tone(110, t, 0.3, { type: 'sine', v: 0.9, to: 40, bus }); for (let l = 0; l < 4; l++) snd.tone(pitch(ch, l), t, 1.6, { v: 0.16, bus }); snd.noise(t, 1.2, { v: 0.3, f: 6500, q: 0.4, bus }); } return; }
    if (song.kick[s] === 'x') snd.tone(130, t, 0.2, { type: 'sine', v: 0.9, to: 42, bus }); if (song.snare[s] === 'x') { snd.noise(t, 0.16, { v: 0.42, f: 1900, q: 0.7, bus }); snd.tone(210, t, 0.09, { v: 0.2, to: 130, bus }); if (this.mood > 0.55) snd.noise(t + 0.01, 0.1, { v: (this.mood - 0.4) * 0.5, f: 1300, q: 1.6, bus }); /* the crowd claps along */ }
    snd.noise(t, s % 2 ? 0.05 : 0.03, { v: s % 2 ? 0.17 : 0.1, f: 8200, type: 'highpass', bus }); if (bar && (s % 2 === 0 || full)) snd.tone(s === 6 || s === 3 ? f * 1.5 : f, t, step * 0.9, { type: 'sawtooth', v: 0.16, bus }); if (bar && s === 0) for (let l = 0; l < 3; l++) snd.tone(pitch(ch, l), t, step * 7.4, { type: 'triangle', v: 0.1, bus }); if (full && s % 2) snd.tone(pitch(ch, (i >> 1) % 3) * 2, t, step * 0.7, { type: 'sine', v: 0.07, bus });
  }
  // ---- every picture ----
  update(dt) {
    const c = this.camera; const tall = innerWidth / innerHeight < 0.8; c.aspect = innerWidth / innerHeight; c.fov = tall ? 56 : 42; const side = Math.max(8.2, 3.95 / (Math.tan((28 * Math.PI) / 180) * c.aspect)); /* on a narrow phone all four lanes have to fit */ c.position.set(0, tall ? side * 0.74 : 8, tall ? side * 0.72 : 13); c.lookAt(0, tall ? 1.4 : 0.85, tall ? -7.6 : -9); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const live = this.gate(dt); if (!this.active) return; this.stamp = performance.now();
    if (live) {
      this.pos += dt; this.play();
      for (const n of this.notes) { if (n.t > this.pos) break; if (n.hit === undefined && n.t < this.pos - GOOD) { n.hit = 0; this.lose(0.06); this.tell('Missed', 'bad'); } if (n.holding && this.pos >= n.t + n.hold) this.drop(n, this.pos); }
      if (this.pos >= this.end + 0.35) { const q = quality(this.notes, this.slips); this.finish(q >= 0.85 ? 'What a night!' : q >= 0.55 ? 'Great show!' : 'The show is over', `${this.inTime()}% in time`); this.cheer(1.6); for (let i = 0; i < 5; i++) this.bits.burst(V((i - 2) * 4, DECK + 5, BACK + 2), COLORS, 26, 14, { size: 0.26, life: 1.6 }); }
    } else if (this.over && this.hum) this.hum.gain.gain.setTargetAtTime(0.03 + this.mood * 0.14, this.snd.ctx.currentTime, 0.1);
    this.draw(dt); this.bits.update(dt); this.stats(['Points', this.score.toLocaleString('en-US')], ['Crowd', `${Math.round(this.mood * 100)}%`, this.mood > 0.8 ? 'good' : ''], ['Time', Math.max(0, Math.ceil(this.end - this.pos))]);
  }
  draw(dt) {
    const { pos, step, mood } = this; const beat = this.over ? this.t / 0.5 : pos / step / 2; const pulse = Math.max(0, 1 - (beat % 1) * 1.6); const col = (this.tint ||= new THREE.Color());
    let g = 0; let l = 0; for (const n of this.notes) {
      if (n.t > pos + COMING * 1.02 || g >= 40) break; const tail = n.hold && !this.over && (n.holding || n.hit === undefined) && l < 10; if (tail) { const from = n.holding ? 0 : -(n.t - pos) * SPEED; const to = Math.max(-FAR, -(n.t + n.hold - pos) * SPEED); if (from - to > 0.05) { this.tails.setMatrixAt(l, M.makeScale(1, 1, from - to).setPosition(AT(n.lane), 0.06, from)); this.tails.setColorAt(l++, col.set(COLORS[n.lane]).multiplyScalar(n.holding ? 1 : 0.62)); } }
      if (n.hit > 0 || this.over || n.t < pos - 0.32) continue; const z = -(n.t - pos) * SPEED; const near = Math.min(1, (pos + COMING - n.t) * 5); const fade = n.hit === 0 ? 0.35 : 1; this.gems.setMatrixAt(g, M.makeScale(near, near, near).setPosition(AT(n.lane), 0.05, z)); this.gems.setColorAt(g, col.set(COLORS[n.lane]).multiplyScalar(fade)); this.tops.setMatrixAt(g, M); this.tops.setColorAt(g++, col.set('#ffffff').multiplyScalar(fade));
    }
    for (const [m, n] of [[this.gems, g], [this.tops, g], [this.tails, l]]) { m.count = n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    const bar = step * 8; for (let i = 0; i < 5; i++) { const t = (Math.floor(pos / (bar / 2)) + 1 + i) * (bar / 2) - pos; const on = t < COMING && !this.over; this.lines.setMatrixAt(i, on ? M.makeTranslation(0, -0.04, -t * SPEED) : M.makeScale(0, 0, 0)); } this.lines.instanceMatrix.needsUpdate = true;
    const on = new Set(this.held.values()); this.pads.forEach((p, i) => { p.down = on.has(i) ? 1 : Math.max(0, p.down - dt * 7); p.hit = Math.max(this.notes.some((n) => n.lane === i && n.holding) ? 0.6 : 0, p.hit - dt * 4); const s = 1 + p.hit * 0.28 - p.down * 0.08; p.g.scale.set(s, 1, s); p.beam.scale.set(1 / s, 1, 1 / s); p.full.material.opacity = 0.22 + p.down * 0.4 + p.hit * 0.38; p.beam.material.opacity = p.down * 0.16 + p.hit * 0.45; this.keysEl?.[i]?.classList.toggle('on', on.has(i)); this.discs[i].material.color.copy(this.discs[i].userData.c).multiplyScalar(0.45 + p.hit * 0.75); }); this.place();
    for (let i = 0; i < BARS; i++) { const a = Math.abs(Math.sin(i * 1.7 + Math.floor(beat * 2) * 2.3)) * 0.6 + Math.abs(Math.sin(this.t * 2.1 + i * 0.6)) * 0.4; const h = 0.25 + a * (1.2 + mood * 5.2) * (0.62 + pulse * 0.38); this.wall.setMatrixAt(i, M.makeScale(1, h, 1).setPosition((i - (BARS - 1) / 2) * 0.62, 0, 0)); } this.wall.instanceMatrix.needsUpdate = true;
    this.beams.forEach((b, i) => { b.rotation.set(-0.28 + Math.sin(this.t * 0.7 + i) * 0.14, 0, Math.sin(this.t * (0.5 + mood * 0.5) + i * 1.3) * 0.38); b.material.opacity = 0.03 + mood * 0.08 + pulse * 0.025 * mood; });
    this.band.forEach((b, i) => this.pose(b, i, beat, dt)); this.dance(beat, mood);
  }
  // The letters of the keys sit right under the rings. How well you do is told where no note has to be read: below the rings on a tall screen, beside them on a wide one.
  place() { if (this.placed === `${innerWidth}/${innerHeight}` && this.keysEl[0].style.transform) return; this.placed = `${innerWidth}/${innerHeight}`; this.keysEl.forEach((k, i) => { const [x, y] = this.screen(V(AT(i), 0, 1.35)); k.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }); const tall = innerWidth / innerHeight < 0.8; const [x, y] = this.screen(V(tall ? 0 : LW * 2 + 2.6, 0, 0)); this.word.style.left = `${x}px`; this.word.style.top = `${tall ? (y + innerHeight) / 2 : y}px`; }
  pose(b, i, beat, dt) {
    const d = b.userData; d.hop = Math.max(0, d.hop - dt * 3.6); posePerson(d.who, this.t, 0); const u = d.who.userData; const a = Math.sin(beat * Math.PI * 2); const h = Math.sin(d.hop * Math.PI); d.who.position.y = (this.over ? Math.abs(Math.sin(this.t * 7 + i)) * 0.4 : h * (i ? 0.45 : 0.15) + Math.abs(Math.sin(beat * Math.PI)) * 0.06); d.who.rotation.y = Math.sin(beat * Math.PI * 0.5 + i) * 0.12; u.head.rotation.x = Math.max(0, a) * 0.16; const set = (q, x, z) => { u[q].rotation.x = x; u[q].rotation.z = z; };
    if (this.over) { set('armL', -2.7, -0.3 + Math.sin(this.t * 8) * 0.2); set('armR', -2.7, 0.3 - Math.sin(this.t * 8) * 0.2); return; }
    if (i === 0) { set('armL', -1.1 - Math.max(0, a) * 0.5, -0.1); set('armR', -1.1 - Math.max(0, -a) * 0.5 - h * 0.7, 0.1); } else if (i === 1) { set('armL', -1.35, 0.25); set('armR', h > 0.05 ? -1.2 - h * 1.5 : -0.35 + a * 0.1, 0.15 + h * 0.2); } else if (i === 2) { set('armL', -1.1 + a * 0.07, 0.05); set('armR', -1.1 - a * 0.07 - h * 0.2, -0.05); } else { set('armL', -1.15, -0.5); set('armR', -0.85 + a * 0.12 - h * 0.35, -0.35); }
  }
  dance(beat, mood) {
    const { body, head, arm, stick } = this.crowd; this.fans.forEach((f, i) => {
      const happy = this.over ? 1 : Math.max(0, Math.min(1, (mood * 1.25 - f.likes) * 4)); const b = beat + f.off * 0.12; const y = Math.abs(Math.sin(b * Math.PI)) * (0.05 + happy * 0.42); const sway = Math.sin(b * Math.PI) * 0.09 * (0.4 + happy); const s = f.tall; const p = V(f.x, y, f.z); Q.setFromEuler(E.set(0, -Math.sign(f.x) * -0.18, sway));
      body.setMatrixAt(i, M.compose(p, Q, V(s, s, s))); head.setMatrixAt(i, M.compose(V(f.x - sway * 1.9, y + 2.12 * s, f.z), Q, V(s, s, s))); const side = i % 4 < 2 ? 1 : -1; const lift = 0.15 + happy * 0.85; Q.setFromEuler(E.set(0, 0, Math.sin(b * Math.PI) * 0.35 * happy - side * 0.12)); const from = V(f.x + side * 0.5 - sway * 1.5, y + 1.75 * s, f.z - 0.1); arm.setMatrixAt(i, M.compose(from, Q, V(s, s * lift, s))); const k = happy > 0.3 ? happy : 0; stick.setMatrixAt(i, M.compose(from, Q, V(k, k, k)));
    }); for (const m of [body, head, arm, stick]) m.instanceMatrix.needsUpdate = true;
  }
  inTime() { return Math.round((this.notes.filter((n) => n.hit > 0).length / this.notes.length) * 100); }
  result() { return { q: quality(this.notes, this.slips), score: this.score, bonus: 0, note: `${this.song.name}: ${this.inTime()}% of the notes in time, ${this.most} in a row` }; }
}
