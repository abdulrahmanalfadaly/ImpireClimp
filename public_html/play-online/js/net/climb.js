// The way up as you see it: the page with every rank, the golden statues by the fountain, and the party for whoever gets to the top.
import { Timed } from './clock.js';
import * as THREE from 'three';
import { Kit, sign, bothSides, free } from '../kit.js';
import { makePlayer } from '../people.js';
import { gild } from '../furniture.js';
import { rough, fuse } from '../loft.js';
import { fullLook } from './others.js';
import { RANKS } from '../data.js';
import { icon, esc, plural, bankCard, TIER_COLORS } from '../ui.js';
import { LEGEND, FOUNTAIN, SPOTS, BASE, PARTY_AT, deedsFor, gainOf } from './climb-rules.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z); const GOLD = '#ffc83d'; const S = { g: 'shiny' };
const PAPER = ['#ff5d47', '#ffc83d', '#22c58b', '#2e9bff', '#ff7eb6', '#ffffff']; const FIRE = ['#ffc83d', '#ff5d9e', '#4fd2ff', '#8dff6a', '#ff8a3d', '#c79bff'];
const TICK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const full = (n) => `$${Math.floor(n).toLocaleString('en-US')}`; // the whole number, so you see it grow
const an = (name) => (name.startsWith('The ') ? name : `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`);
const HEIGHT = 2.95; // the top of the base

// ---- the fireworks: a few balls of sparks in one mesh, so they cost next to nothing ----
class Fireworks {
  constructor(scene, shells = 5, sparks = 70) {
    this.n = sparks; this.shells = Array.from({ length: shells }, (_, i) => ({ at: null, wait: i * 0.7, age: 0 })); this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ fog: false }), shells * sparks); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
    this.dirs = Array.from({ length: sparks }, (_, i) => { const t = 1 - (2 * (i + 0.5)) / sparks; const a = i * 2.39996; const u = Math.sqrt(1 - t * t); return V(Math.cos(a) * u, t, Math.sin(a) * u).multiplyScalar(0.85 + ((i * 7) % 5) * 0.05); }); this.m = new THREE.Matrix4(); this.c = new THREE.Color(); this.off();
  }
  off() { this.m.makeScale(0, 0, 0); for (let i = 0; i < this.mesh.count; i++) this.mesh.setMatrixAt(i, this.m); this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = false; }
  // `pop` is called when one goes off.
  update(dt, pop) {
    this.mesh.visible = true;
    this.shells.forEach((s, k) => {
      if (!s.at) { s.wait -= dt; if (s.wait > 0) return; s.at = V(-24 + Math.random() * 48, 10 + Math.random() * 5.5, -9 - Math.random() * 9); s.age = 0; s.r = 3.2 + Math.random() * 1.8; const a = FIRE[Math.floor(Math.random() * FIRE.length)]; for (let i = 0; i < this.n; i++) this.mesh.setColorAt(k * this.n + i, this.c.set(i % 4 ? a : '#ffffff')); this.mesh.instanceColor.needsUpdate = true; pop(s.at); }
      s.age += dt; const u = s.age / 1.7; const far = s.r * (1 - (1 - Math.min(1, u)) ** 3); const size = u >= 1 ? 0 : 0.15 * Math.min(1, (1 - u) * 2);
      for (let i = 0; i < this.n; i++) { const d = this.dirs[i]; this.m.makeScale(size, size, size).setPosition(s.at.x + d.x * far, s.at.y + d.y * far - u * u * 1.6, s.at.z + d.z * far); this.mesh.setMatrixAt(k * this.n + i, this.m); }
      if (u >= 1) { s.at = null; s.wait = 0.2 + Math.random() * 1.1; }
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

export class Climb extends Timed {
  constructor(ctx) {
    super(); Object.assign(this, ctx); this.name = 'climb'; this.data = { legends: [], party: null }; this.end = 0; this.stands = []; this.key = null; this.checkT = 0; const { me, ui, snd } = this; ui.addApp('climb', ['Your climb', 'up', '#d9316f'], () => this.page());
    this.root = new THREE.Group(); this.world.scene.add(this.root); this.el = document.querySelector('#party'); this.el.onclick = (e) => { if (e.target.closest('button')) { snd.wake(); snd.play('tap'); this.hooks.teleport.go(PARTY_AT); } };
    me.on('ranked', (d) => this.ranked(d.rank)); me.on('deed', (d) => { if (me.topRank() < 2) return; snd.play('win'); ui.toast('trophy', 'A deed is done!', `${d.name}. It counts for a higher rank.`, { label: 'Your climb', go: () => this.open() }); });
  }
  // Opens the page, unless you are in the middle of something.
  open() { if (!this.hooks.canMeet()) return false; this.ui.phone('climb'); return true; }
  set(d) {
    const was = this.data.party; this.data = d; this.end = d.party ? this.t + d.party.left : 0; this.build(); if (d.party && !was) { this.near0 = false; this.snd.play('big'); if (d.party.id === this.me.id) this.hooks.cheer(); } if (!d.party && was) this.over();
    if (this.ui.open && this.ui.app === 'climb') this.ui.refresh();
  }
  drop() { this.over(); this.data = { ...this.data, party: null }; }
  left() { return this.data.party ? Math.max(0, this.end - this.t) : 0; }

  // ---- the statues ----
  build() {
    const l = this.data.legends.map((id) => this.ui.person(id)).filter(Boolean); const key = JSON.stringify(l.map((p) => [p.id, p.name, p.look, p.wear])); if (key === this.key) return; this.key = key;
    if (this.group) free(this.group); this.group = new THREE.Group(); this.root.add(this.group); this.stands = SPOTS.slice(0, Math.min(SPOTS.length, l.length + 1)).map((at, i) => { const p = l[i] || null; const o = this.statue(p, !l.length); o.position.set(at[0], 0.13, at[1]); this.group.add(o); return { at, p }; }); fuse(this.group); /* they never move, so all of them are drawn together */ this.world.solid('climb', { rounds: this.stands.map(({ at }) => [...at, BASE]) });
  }
  statue(p, first) {
    const g = new THREE.Group(); const k = new Kit(); k.cyl(1.85, BASE, 0.28, '#d8deea', 0, 0, 0, { seg: 8 }); k.cyl(1.65, 1.75, 0.28, '#ffffff', 0, 0.28, 0, { seg: 8 }); k.box(2.1, 1.9, 2.1, '#ffffff', 0, 0.56, 0, { round: 0.08 }); k.box(2.36, 0.22, 2.36, '#ffffff', 0, 2.42, 0, { round: 0.07 }); for (const y of [0.68, 2.34]) k.box(2.2, 0.09, 2.2, GOLD, 0, y, 0, { round: 0.03, ...S });
    if (p) {
      for (let i = 0; i < 3; i++) k.cyl(0.9 - i * 0.12, 0.9 - i * 0.12, 0.13, i % 2 ? '#ffd75a' : GOLD, 0, 2.64 + i * 0.13, 0, { seg: 30, ...S });
      const m = rough(() => makePlayer(fullLook(p))); const u = m.userData; u.armR.rotation.set(-2.95, 0, 0.16); u.elbowR.rotation.x = -0.15; u.armL.rotation.set(0.15, 0, -0.2); u.elbowL.rotation.x = -0.15; gild(m); m.scale.setScalar(1.5); m.position.y = HEIGHT + 0.08; g.add(m); m.updateMatrixWorld(true);
      const hand = u.elbowR.localToWorld(V(0, -0.36, 0)); const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2; const r = i % 2 ? 0.22 : 0.48; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } k.add(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), '#ffd75a', { p: [hand.x, hand.y + 0.36, hand.z - 0.07], ...S });
    }
    g.add(k.build()); const ink = '#1b2747'; const text = p ? [[1.84, p.name.toUpperCase(), { bg: ink, fg: GOLD, h: 0.66 }], [1.2, 'THE GOAT', { fg: ink, h: 0.5 }]] : [[1.78, 'WHO IS', { fg: ink, h: 0.62 }], [1.22, first ? 'FIRST?' : 'NEXT?', { fg: '#d08a00', h: 0.62 }]];
    for (const [y, t, o] of text) { const s = sign(t, { w: 1.8, ...o }); s.geometry.translate(0, y, 1.065); bothSides(s); g.add(s); } return g;
  }
  near(x, z) {
    return this.stands.map(({ at, p }, i) => ({ d: Math.hypot(x - at[0], z - at[1]) - BASE, id: `climb-${i}`, label: p ? (p.id === this.me.id ? 'Your statue' : `Meet ${p.name}, The GOAT`) : 'Who gets this place?', go: () => (p && p.id !== this.me.id ? this.ui.meet(p.id) : this.ui.phone('climb')) })).filter((q) => q.d < 1.6).sort((a, b) => a.d - b.d)[0] || null;
  }
  pins() { const n = this.data.legends.length; return [{ view: 'city', id: 'climb-0', x: SPOTS[0][0], z: SPOTS[0][1], at: [SPOTS[0][0], SPOTS[0][1] + BASE + 0.8], icon: 'star', text: 'The GOATs', name: 'Statues of The GOATs', note: n ? `${plural(n, 'golden statue')} by the fountain` : 'The first statue is still waiting' }]; }
  games() { return this.left() > 0 ? [{ pic: 'fur-statue', name: 'City party', note: this.data.party.name ? `${esc(this.data.party.name)} is The GOAT` : 'Fireworks at the fountain', hot: true, at: PARTY_AT, where: 'Right now' }] : []; }

  // ---- the party ----
  lights() {
    const k = new Kit(); const at = [[-12.4, 11.4], [-12.4, 24.6], [12.4, 24.6], [12.4, 11.4]]; for (const [x, z] of at) k.cyl(0.07, 0.09, 5.4, '#2b3558', x, 0, z, { seg: 8 }); for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0]]) for (let i = 1; i < 20; i++) { const t = i / 20; k.ball(0.13, PAPER[i % 5], at[a][0] + (at[b][0] - at[a][0]) * t, 5.4 - Math.sin(t * PI) * 1.2, at[a][1] + (at[b][1] - at[a][1]) * t, { g: 'neon', seg: 8, rows: 6 }); } const o = k.build({ shadow: false }); o.position.y = 0.1; this.root.add(o); return o;
  }
  update(dt) {
    const { world: w } = this; if ((this.checkT -= dt) <= 0) { this.checkT = 1; this.build(); } const on = this.left() > 0; w.late = on; this.banner(on); if (!on) { if (this.fire?.mesh.visible) this.over(); return; }
    this.fire ||= new Fireworks(w.scene); this.string ||= this.lights(); this.string.visible = true; const p = w.player?.root.position; const d = p ? Math.hypot(p.x - FOUNTAIN[0], p.z - FOUNTAIN[1]) : 99; if (d > 90) { this.fire.mesh.visible = false; return; }
    this.fire.update(dt, () => { if (d < 45 && !w.cine) { const v = 0.22 * (1 - d / 60); this.snd.tone(150, 0, 0.28, { v, to: 45 }); } }); if ((this.paperT = (this.paperT || 0) - dt) <= 0) { this.paperT = 0.3; w.burst(V(-10 + Math.random() * 20, 7 + Math.random() * 2, 12 + Math.random() * 13), PAPER, 7, { speed: 2.4, up: 1.4, life: 2.8, gravity: 2.4, size: 0.2 }); }
    // When you arrive, the view tips up once, so you see the sky. It goes back afterwards, unless you moved it yourself.
    if (d < 16 && !this.near0) { this.near0 = true; this.tip = 1.6; this.was = w.pitch; } if (this.tip > 0) { this.tip -= dt; w.pitch += (Math.min(0.2, this.was) - w.pitch) * Math.min(1, dt * 3); }
  }
  banner(on) { const { el } = this; el.hidden = !on; if (!on) { this.html = ''; return; } const s = Math.ceil(this.left()); const { name } = this.data.party; const far = !this.hooks.teleport.here(PARTY_AT); const h = `${icon('trophy')}<span><b>${name ? `${esc(name)} is The GOAT!` : 'City party!'}</b><small>Party at the fountain</small></span>${far ? '<button class="btn small gold">Teleport</button>' : ''}<em class="num">${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</em>`; if (h !== this.html) { this.html = h; el.innerHTML = h; } }
  over() { const w = this.world; w.late = false; if (this.was && Math.abs(w.pitch - 0.2) < 0.02) w.pitch = this.was; this.was = 0; this.fire?.off(); if (this.string) this.string.visible = false; this.tip = 0; this.el.hidden = true; this.html = ''; }
  secret() { return [this.fire?.mesh, this.string].filter(Boolean); }

  // ---- a new rank ----
  // The news comes a moment before your new numbers, so the card is told which rank to show.
  ranked(rank) {
    const { ui, snd, me } = this; const { name } = RANKS[rank]; snd.play('big'); this.hooks.cheer(); if (rank < 3 || ui.open || !this.hooks.canMeet()) { ui.toast('up', `You are ${an(name)} now!`, gainOf(rank).split('. ')[0].replace(/\.$/, '') + '.', { label: 'Your climb', go: () => this.open() }); return; }
    ui.show(`<header><div><h2>You are ${an(name)}!</h2><p>${gainOf(rank)}</p></div></header><div class="stack">${bankCard(me, true, rank)}<p class="muted">Your bank card has a new look.${rank === LEGEND ? '' : ` ${RANKS[rank + 1].name} is next.`}</p><button class="btn gold wide" data-a="${rank === LEGEND ? 'party' : 'climb'}">${rank === LEGEND ? 'To the party!' : 'See your climb'}</button></div>`, { climb: () => ui.phone('climb'), party: () => { ui.close(); this.hooks.teleport.go(PARTY_AT); } });
  }
  page() {
    const { me } = this; const here = me.rankIndex(); const net = Math.max(0, me.net()); const dot = (i, text) => `<i class="dotc" style="background:${TIER_COLORS[i]}">${text}</i>`; const deeds = (i) => { const l = deedsFor(me, i); return l.length ? `<ul class="deeds">${l.map((d) => `<li class="${d.done ? 'ok' : ''}"><em>${d.done ? TICK : ''}</em><span>${d.name}${d.done ? '' : `<small>${d.how}</small>`}</span>${d.need > 1 ? `<b class="num">${d.n} of ${d.need}</b>` : d.now && !d.done ? `<b>${d.now} now</b>` : ''}</li>`).join('')}</ul>` : ''; };
    const rows = RANKS.map((r, i) => {
      if (i < here) return `<li class="done">${dot(i, TICK)}<b>${r.name}</b></li>`; if (i === here) return `<li class="now">${dot(i, i + 1)}<div class="grow"><b>${r.name}</b><small>You are here</small></div></li>`;
      if (i > here + 1) { const n = (r.deeds || []).length; return `<li class="far"><details><summary>${dot(i, i + 1)}<div class="grow"><b>${r.name}</b><small>${full(r.at)}${n ? ` and ${['', 'one deed', 'two deeds', 'three deeds'][n]}` : ' net worth'}</small></div></summary><p>${gainOf(i)}</p>${deeds(i)}</details></li>`; }
      return `<li class="next"><div class="top">${dot(i, i + 1)}<div class="grow"><b>Next: ${r.name}</b><small>${gainOf(i)}</small></div></div><div class="xpbar"><i style="width:${Math.min(100, (net / r.at) * 100)}%"></i></div><small class="num">${net >= r.at ? 'You have enough money. Only the deeds are missing.' : `${full(net)} of ${full(r.at)} net worth`}</small>${deeds(i)}</li>`;
    }).reverse().join('');
    return { html: `${here === LEGEND ? '<p class="talk">You are at the very top. Your statue stands by the fountain.</p>' : ''}<ol class="climb">${rows}</ol><p class="muted">Net worth is everything you own, minus what you owe. A deed that is done stays done.</p>` };
  }
}
