// Hide and seek as you see it: the gold ring, the things that stand around, and turning into one of them.
import { Timed } from './clock.js';
import * as THREE from 'three';
import { Kit, free } from '../kit.js';
import { icon, esc, plural } from '../ui.js';
import { makePerson, posePerson, LOOKS } from '../models.js';
import { RING, AREA, KINDS, REAL, LOOK, MISS_WAIT, GIGGLE_WAIT, WIGGLES, SPEED, PTS, inRing } from './hide-rules.js';
import { makeThing, makeEyes, makeLegs, makeGlass } from './hide-things.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z); const Y = 0.13; const place = (n) => ['', 'First', 'Second', 'Third'][n] || `Number ${n}`; const a = (kind) => `a ${KINDS[kind]}`;
const list = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);

// While you play you walk as usual, but nothing else in the city gets in between.
class Play {
  constructor(hide) { this.h = hide; this.inWorld = true; this.w = hide.world; this.scene = this.w.scene; this.camera = this.w.camera; }
  start() { const w = this.w; const p = w.player; this.dist = w.dist; w.foot = SPEED.seek; w.boostT = 0; w.setRide(); p.path = []; p.target = null; p.v.set(0, 0, 0); if (w.pet) w.pet.m.visible = false; }
  stop() { const w = this.w; w.foot = 0; w.dist = this.dist; w.setRide(); w.player.person.visible = true; if (w.pet) w.pet.m.visible = true; }
  key(e, down) {
    if (!down || e.repeat) return; if (['KeyE', 'Space', 'Enter'].includes(e.code)) this.h.press(); const n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code); if (n) this.h.turnInto(Object.keys(KINDS)[n[1] - 1]);
  }
  update(dt, mv) {
    const { h, w } = this; const g = h.game; const p = w.player; const pos = p.root.position; const blind = h.blind(); if (blind) { p.target = null; p.path = []; } w.foot = h.hiding() ? SPEED.hide : SPEED.seek; if (w.pet) w.pet.m.visible = false;
    w.update(dt, blind ? { x: 0, y: 0 } : mv, blind, null); pos.x = Math.max(AREA.x0, Math.min(AREA.x1, pos.x)); pos.z = Math.max(AREA.z0, Math.min(AREA.z1, pos.z)); p.person.visible = !h.hiding(); if (g) h.draw();
  }
}

export class Hide extends Timed {
  constructor(ctx) {
    super(); Object.assign(this, ctx); this.name = 'hide'; this.game = null; this.end = 0; this.things = new Map(); this.made = {}; this.look = null; this.wait = 0; this.pops = []; const { me, snd } = this;
    this.root = new THREE.Group(); this.world.scene.add(this.root); const box = (id, html) => { const e = document.createElement('div'); e.id = id; e.hidden = true; e.innerHTML = html; document.body.append(e); return e; };
    this.dark = box('hideblind', '<svg viewBox="0 0 120 50" aria-hidden="true"><path d="M8 14q18 24 40 0M72 14q18 24 40 0"/></svg><b></b><p>You are looking this time. No peeking!</p>'); this.note = box('hidenote', ''); this.tools = box('hidetools', `<div class="as">${Object.keys(KINDS).map((k, i) => `<button type="button" data-k="${k}" aria-label="${KINDS[k]}"><img alt=""><kbd>${i + 1}</kbd></button>`).join('')}</div><button type="button" class="btn gold do"></button>`);
    this.tools.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; b.blur(); snd.wake(); if (b.dataset.k) this.turnInto(b.dataset.k); else this.press(); };
    me.on('hideFound', (d) => this.found(d)); me.on('hideMiss', (d) => { const q = this.at(d.x, d.z); if (q) q.shake = 0.5; this.world.burst(V(d.x, 1, d.z), ['#d9c7a8', '#ffffff'], 10, { speed: 2, up: 3, life: 0.5, size: 0.14 }); if (d.by === me.id) snd.play('no'); });
    me.on('hideGiggle', (d) => { const q = this.at(d.x, d.z, 2.5); if (q) q.shake = 0.8; this.world.burst(V(d.x, 1.7, d.z), ['#ffc83d', '#ff7eb6', '#ffffff'], 12, { speed: 1.6, up: 4, life: 0.9, size: 0.16 }); const v = this.loud(d.x, d.z) * 0.3; if (v > 0.01) [880, 1175, 988, 1319, 1047].forEach((f, i) => snd.tone(f, i * 0.08, 0.09, { v, to: f * 1.15 })); });
    me.on('hideEnd', (d) => { this.stop(); snd.play(d.place === 1 && d.score ? 'big' : 'win'); if (d.place === 1 && d.n > 1 && d.score) this.hooks.cheer(); this.ui.show(`<header>${this.ui.img('hide-bush')}<div><h2>${d.n > 1 ? `${place(d.place)} place` : 'Hide and seek is over'}</h2><p>${plural(d.score, 'point')}, and you get ${plural(d.tickets, 'ticket')}.</p></div></header><div class="stack">${d.n > 1 ? `<ol class="list box ladder">${d.top.map(([n, s], i) => `<li><b class="pos num">${i + 1}</b><span class="grow"><b>${esc(n)}</b></span><b class="num">${s}</b></li>`).join('')}</ol>` : ''}<button class="btn gold wide" data-a="ok">Good game!</button></div>`, { ok: () => this.ui.close() }); });
  }
  // ---- what is going on ----
  left() { return Math.max(0, this.end - this.t); }
  mine() { return !!this.game?.ids.some((q) => q.id === this.me.id); }
  looking() { return !!this.game?.seekers.includes(this.me.id); }
  hiding(id = this.me.id) { const g = this.game; return !!g && Object.hasOwn(g.kinds, id) && !g.found.includes(id); }
  blind() { return !!this.play && this.game?.phase === 'hide' && this.looking(); }
  called(id) { return id === this.me.id ? 'You' : this.game.ids.find((q) => q.id === id)?.name || 'Somebody'; }
  loud(x, z) { const f = this.world.focus; return Math.max(0, 1 - Math.hypot(f.x - x, f.z - z) / 40); }
  tied() { return this.mine() && this.game.phase !== 'wait' ? 'Finish your game first.' : null; }

  set({ game }) {
    const was = this.game; this.game = game; if (game) this.end = this.t + game.left; const on = game && game.phase !== 'wait';
    this.mask();
    if (this.play && !this.mine()) this.stop(); if (on && this.mine() && !this.play) { if (this.hooks.canMeet() && this.world.player) this.start(); else this.me.act('hideLeave'); }
    if (game?.phase !== was?.phase || game?.round !== was?.round) { this.shivers = [...WIGGLES]; this.look = null; this.wait = 0; if (this.play && was) this.snd.play({ hide: 'message', seek: 'win', show: 'perfect' }[game?.phase] || ''); if (this.play && game.phase === 'show') this.say(this.sum()); }
    this.stage(); this.ui.refresh();
  }
  // How the round went, for everybody.
  sum() { const g = this.game; const l = g.ids.filter((q) => this.hiding(q.id)).map((q) => q.id); return l.length ? (l.length === 1 && l[0] === this.me.id ? `Nobody found you! ${PTS.last} extra points.` : `Nobody found ${esc(list(l.map((id) => (id === this.me.id ? 'you' : this.called(id)))))}!`) : g.bots.every((b) => b.out) ? 'Everybody was found!' : 'Time is up!'; }
  start() { if (this.ui.open) this.ui.close(); this.play = new Play(this); this.play.start(); this.hooks.enter(this.play); }
  stop() { const p = this.play; if (!p) return; this.play = null; this.hooks.leave(); p.stop(); this.bar('hide', ''); for (const e of [this.dark, this.tools, this.note]) e.hidden = true; }
  drop() { this.stop(); this.game = null; this.mask(); this.stage(); }
  // Whoever is a thing now does not show as a person, not even with a name.
  mask() { const on = this.game && this.game.phase !== 'wait'; for (const o of this.others.who.values()) o.masked = !!on && this.hiding(o.id); }
  say(html) { this.note.innerHTML = `<span>${html}</span>`; this.note.hidden = false; this.noteT = this.t + 2.6; }

  // ---- the things in the square ----
  model(kind) { return (this.made[kind] ||= makeThing(kind)).clone(); }
  thing(key, kind, x, z, f, live) {
    let q = this.things.get(key); if (q && (q.kind !== kind || q.live !== live)) { q.o.removeFromParent(); this.things.delete(key); q = null; }
    if (!q) { const o = new THREE.Group(); const body = this.model(kind); o.add(body); q = { key, kind, live, o, body, x, z, f, v: 0, up: 0, size: 0, shake: 0 }; if (live) { q.eyes = (this.made[`eyes-${kind}`] ||= makeEyes(kind)).clone(); q.legs = (this.made.legs ||= makeLegs()).clone(); q.eyes.visible = q.legs.visible = false; o.add(q.eyes, q.legs); } o.scale.setScalar(0.001); this.root.add(o); this.things.set(key, q); }
    q.gone = false; q.to = { x, z, f }; return q;
  }
  stage() {
    const g = this.game; const on = g && g.phase !== 'wait'; const keep = new Set(); const put = (key, ...x) => { keep.add(key); this.thing(key, ...x); };
    if (on) { g.things.forEach((d, i) => put(`t${g.round}-${i}`, d.kind, d.x, d.z, d.f, false)); for (const b of g.bots) if (!b.out) put(b.id, b.kind, b.x, b.z, b.f, true); for (const id in g.kinds) if (this.hiding(id)) { const [x, z, f] = this.pose(id) || [RING.x, RING.z, 0]; put(id, g.kinds[id], x, z, f, true); } }
    for (const [k, q] of this.things) if (!keep.has(k)) q.gone = true;
    if (!g && this.ring) { free(this.ring); this.ring = null; } if (g && !this.ring) { const k = new Kit(); k.torus(RING.r, 0.16, '#ffc83d', 0, 0.06, 0, { r: [PI / 2, 0, 0], seg: 64, g: 'neon' }); for (let i = 0; i < 6; i++) { const e = (i / 6) * PI * 2; k.cyl(0.07, 0.07, 1.6, '#ffffff', Math.cos(e) * RING.r, 0, Math.sin(e) * RING.r, { seg: 8 }); k.ball(0.2, ['#ff5d47', '#2e9bff', '#22c58b'][i % 3], Math.cos(e) * RING.r, 1.7, Math.sin(e) * RING.r, { seg: 10, rows: 8 }); } this.ring = k.build({ shadow: false }); this.ring.position.set(RING.x, Y, RING.z); this.root.add(this.ring); this.big = makeGlass(); this.big.scale.setScalar(2.4); this.ring.add(this.big); } if (this.ring) this.ring.visible = g.phase === 'wait';
    this.seen();
  }
  pose(id) { if (id === this.me.id) { const p = this.world.player; return p && [p.root.position.x, p.root.position.z, p.face, p.speed || 0, p.root.position.y]; } const o = this.others.who.get(id); return o?.seen ? [o.x, o.z, o.f, o.v] : null; }
  at(x, z, r = 1.6) { let best = null; let bd = r; for (const q of this.things.values()) { const d = Math.hypot(q.x - x, q.z - z); if (!q.gone && d < bd) { bd = d; best = q; } } return best; }
  // A magnifying glass over everybody who is looking.
  seen() { const g = this.game; const l = g && g.phase !== 'wait' ? g.seekers : []; this.glasses ||= new Map(); for (const [id, o] of this.glasses) if (!l.includes(id)) { free(o); this.glasses.delete(id); } for (const id of l) if (!this.glasses.has(id)) { const o = makeGlass(); this.root.add(o); this.glasses.set(id, o); } }
  found(d) {
    const { me, snd } = this; const by = d.by === me.id; if (d.id === me.id) this.wait = 0; this.world.burst(V(d.x, 1, d.z), ['#ffc83d', '#ffffff', '#ff7eb6', '#22c58b'], 26, { up: 7 }); snd.play(d.id === me.id ? 'bad' : by ? 'big' : 'perfect'); const what = a(d.kind);
    this.say(d.id === me.id ? `${esc(d.byName)} found you! Now help to look.` : `${by ? 'You' : esc(d.byName)} found ${esc(d.name)}, who was ${what}!`); if (d.bot) { const o = makePerson(LOOKS[d.look % LOOKS.length]); o.position.set(d.x, Y, d.z); this.root.add(o); this.pops.push({ o, t: 2.6 }); }
  }

  // ---- what you do ----
  async turnInto(kind) { if (!this.play || this.game?.phase !== 'hide' || !this.hiding() || this.game.kinds[this.me.id] === kind) return; const p = this.world.player.root.position; this.snd.play('pop'); this.world.burst(V(p.x, 0.9, p.z), ['#ffffff', '#ffe27a'], 12, { speed: 2.4, up: 3, life: 0.5, size: 0.2 }); await this.me.act('hideAs', kind); }
  async press() {
    if (!this.play || this.game?.phase !== 'seek' || this.t < this.wait || this.asked) return; const hide = this.hiding(); const q = this.look; if (!hide && !q) return; this.asked = true; const p = this.world.player;
    if (hide) { this.wait = this.t + GIGGLE_WAIT; const r = await this.me.act('hideGiggle'); this.asked = false; if (r.point) this.say('Cheeky! One extra point.'); return; }
    p.work = 0.4; p.target = null; p.path = []; p.face = Math.atan2(q.x - p.root.position.x, q.z - p.root.position.z); const r = await this.me.act('hideLook', q.x, q.z); this.asked = false; if (r.miss) { this.wait = this.t + MISS_WAIT; this.say(`Just ${a(q.kind)}.`); }
  }

  update(dt) {
    const g = this.game; const f = this.world.focus; this.root.visible = Math.hypot(f.x - RING.x, f.z - RING.z) < 130; if (!g && !this.things.size && !this.pops.length) return; this.mask(); const show = g?.phase === 'show'; const left = this.left();
    // Now and then everybody who hides shivers a little, so it pays to look around.
    if (g?.phase === 'seek' && this.shivers?.length && left <= this.shivers[0]) { const s = this.shivers.shift(); if (left > s - 2) for (const q of this.things.values()) if (q.live && !q.gone) { q.shake = 0.7; const v = this.loud(q.x, q.z) * 0.14; if (this.play && v > 0.02) this.snd.noise(0, 0.25, { v, f: 2600 }); } }
    for (const [key, q] of this.things) {
      if (q.gone) { q.size -= dt * 4; if (q.size <= 0) { q.o.removeFromParent(); this.things.delete(key); continue; } } else q.size = Math.min(1, q.size + dt * 3.2); let y = Y; const self = key === this.me.id;
      if (q.live && !q.gone) {
        const p = Object.hasOwn(g?.kinds || {}, key) ? this.pose(key) : null; if (p) { [q.x, q.z, q.f, q.v] = p; y = p[4] ?? this.world.groundY(q.x, q.z); } else if (q.key[0] === 'b') { const dx = q.to.x - q.x; const dz = q.to.z - q.z; const d = Math.hypot(dx, dz); q.v = d > 0.05 ? 3.4 : 0; if (q.v) { const s = Math.min(d, 3.4 * dt); q.x += (dx / d) * s; q.z += (dz / d) * s; q.f = q.to.f; } }
        // It stands up on its legs to walk, and sits down again as soon as it is still.
        const go = q.v > 0.35; q.up += ((go || show ? 1 : 0) - q.up) * Math.min(1, dt * 14); q.legs.visible = q.up > 0.12; q.eyes.visible = q.up > 0.12 || self; q.legs.scale.y = Math.max(0.05, q.up); q.body.position.y = q.eyes.position.y = q.up * 0.36 + (go ? Math.abs(Math.sin(this.t * 13)) * 0.09 : 0); q.legs.rotation.y = go ? Math.sin(this.t * 13) * 0.35 : 0;
      } else if (!q.gone) y = this.world.groundY(q.x, q.z);
      q.shake = Math.max(0, q.shake - dt); q.o.position.set(q.x, y, q.z); q.o.rotation.set(0, q.f, q.shake ? Math.sin(this.t * 38) * 0.09 * Math.min(1, q.shake * 3) : 0); const e = q.size; q.o.scale.setScalar(Math.max(0.001, e * (1 + Math.sin(e * PI) * 0.18)));
    }
    for (const [id, o] of this.glasses || []) { const p = this.pose(id); o.visible = !!p && !(id !== this.me.id && this.others.who.get(id)?.m === 3); if (p) { o.position.set(p[0], 2.55 + Math.sin(this.t * 3) * 0.08, p[1]); o.rotation.y = this.t * 1.6; } } if (this.ring?.visible) { this.big.position.y = 1.6 + Math.sin(this.t * 2) * 0.2; this.big.rotation.y = this.t; }
    this.pops = this.pops.filter((q) => { q.t -= dt; posePerson(q.o, this.t, 0); q.o.position.y = Y + Math.abs(Math.sin(this.t * 9)) * 0.3; if (q.t <= 0) free(q.o); return q.t > 0; }); this.aim(); if (!this.note.hidden && this.t > this.noteT) this.note.hidden = true;
    if (!this.play && g?.phase === 'wait') { const p = this.world.player?.root.position; const near = p && Math.hypot(p.x - RING.x, p.z - RING.z) < 40 && this.hooks.canMeet(); this.bar('hide', near ? `${icon('star')}<span><b>Hide and seek</b><small>${inRing(p.x, p.z) ? 'You are in. Stay in the ring!' : 'Stand in the gold ring to play'}</small></span><em class="num">${Math.ceil(left)}</em>` : ''); } else if (!this.play) this.bar('hide', '');
  }
  // What somebody who is looking could look in now, with a ring around it.
  aim() {
    let best = null; if (this.play && this.game?.phase === 'seek' && this.looking()) { const p = this.world.player.root.position; let bd = LOOK - 0.2; const see = (q) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } }; for (const q of this.things.values()) if (!q.gone) see(q); for (const [kind, x, z] of REAL) see({ kind, x, z }); } this.look = best;
    if (!this.mark) { this.mark = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: '#ffc83d' })); this.mark.rotation.x = PI / 2; this.root.add(this.mark); } this.mark.visible = !!best; if (best) this.mark.position.set(best.x, Y + 0.1, best.z);
  }
  // The bar, the buttons and the dark screen.
  draw() {
    const g = this.game; const s = Math.ceil(this.left()); const hide = this.hiding(); const look = this.looking(); const { phase } = g; const kind = g.kinds[this.me.id]; const n = g.bots.filter((b) => !b.out).length + g.ids.filter((q) => this.hiding(q.id)).length; const who = esc(list(g.seekers.map((id) => this.called(id)))); const many = g.seekers.length > 1; const blind = this.blind(); const mine = g.ids.find((q) => q.id === this.me.id)?.s || 0;
    const [t, u] = phase === 'hide' ? (look ? ['Close your eyes', 'Everybody else is hiding'] : [`You are ${a(kind)}`, `Find a good place. ${who} will look for you.`]) : phase === 'seek' ? (look ? [`Find ${n} more`, `A wrong guess costs you ${MISS_WAIT} seconds`] : ['Stay still!', `${who} ${many ? 'are' : 'is'} looking. Giggle close by for a point`]) : [`Round ${g.round} of ${g.rounds} is over`, `You have ${plural(mine, 'point')}`];
    this.bar('hide', `${icon(look ? 'target' : 'star')}<span><b>${t}</b><small>${u}</small></span><em class="num ${phase === 'seek' && s < 11 ? 'hot' : ''}">${phase === 'show' ? '' : s}</em><button class="btn small ghost" data-g="leave">Leave</button>`, () => { this.me.act('hideLeave'); this.stop(); });
    if (this.dark.hidden === blind) this.dark.hidden = !blind; if (blind && this.count !== s) { this.count = s; this.dark.children[1].textContent = s; if (s < 4) this.snd.play('tap'); }
    const as = phase === 'hide' && hide; const act = phase === 'seek' && (hide || look); const [pick, btn] = this.tools.children; const wait = Math.ceil(this.wait - this.t); this.tools.hidden = !as && !act; pick.hidden = !as; btn.hidden = !act;
    if (as) for (const b of pick.children) { b.classList.toggle('on', b.dataset.k === kind); const i = b.firstChild; if (!i.src) i.src = this.ui.thumbs[`hide-${b.dataset.k}`] || ''; }
    if (act) { const txt = wait > 0 ? `Wait ${wait}` : hide ? 'Giggle' : this.look ? `Check the ${KINDS[this.look.kind]}` : 'Walk up to something'; const off = wait > 0 || (!hide && !this.look); if (this.word !== txt) { this.word = txt; btn.innerHTML = `${txt}${off ? '' : '<kbd>E</kbd>'}`; } if (btn.disabled !== off) btn.disabled = off; }
  }
  spot(id) { return id === 'hide' ? [RING.x, RING.z] : null; }
  pins() { return this.game ? [{ view: 'square', id: 'hide', x: RING.x, z: RING.z, at: [RING.x, RING.z], icon: 'star', text: 'Hide and seek', name: 'Hide and seek', note: this.game.phase === 'wait' ? 'Stand in the gold ring to play' : 'A game is on' }] : []; }
  games() { const g = this.game; return g ? [{ pic: 'hide-bush', name: 'Hide and seek', note: g.phase === 'wait' ? 'Starting now. Stand in the gold ring to play' : `Round ${g.round} of ${g.rounds} is on`, hot: g.phase === 'wait', at: [RING.x, RING.z], where: 'Right now' }] : []; }
  secret() { return [this.root]; }
}
