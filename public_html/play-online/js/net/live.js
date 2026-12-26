// Things that happen for everyone at the same moment: coin rain, street races and auctions.
import { Timed } from './clock.js';
import * as THREE from 'three';
import { Kit, free } from '../kit.js';
import { fmt, nice } from '../state.js';
import { itemName, itemThumb } from './rules.js';
import { icon, esc, plural } from '../ui.js';

const GOLD = '#ffc83d'; const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Live extends Timed {
  constructor(o) { super(); Object.assign(this, o); this.el = document.querySelector('#live'); this.ev = null; this.group = new THREE.Group(); this.world.scene.add(this.group); this.el.addEventListener('click', (e) => { const b = e.target.closest('[data-l]'); if (!b || b.disabled) return; this.snd.wake(); this.snd.play('tap'); this[`do_${b.dataset.l}`]?.(b.dataset.v); }); }
  get racing() { return this.ev?.kind === 'race' && this.t >= this.ev.start && this.mine > 0 && this.mine < this.ev.gates.length; }
  set(ev, was) {
    const old = this.ev; if (!ev) { this.ev = null; this.clear(); this.draw(); if (was) this.finish(was); return; }
    // Start and end arrive as seconds from now.
    ev.start += this.t; ev.end += this.t; const same = old && old.kind === ev.kind; this.ev = ev;
    if (!same) { this.clear(); this.mine = 0; this.place = null; this.tried = {}; this.build(); this.snd.play('message'); const m = { rain: ['coin', ev.big ? 'Coin storm!' : 'Coin rain!', 'Coins are about to land all over the street and the park.'], race: ['flag', 'Street race!', 'Get to the glowing gate by the fountain. Everyone gets the same board.'], auction: ['star', 'Live auction!', ev.lot ? `A ${itemName(ev.lot).toLowerCase()} is up for sale. Bid from anywhere.` : ''] }[ev.kind]; this.ui.toast(...m); } else if (ev.kind === 'auction' && ev.top !== old.top) { if (old.top === this.g.id) { this.snd.play('no'); this.ui.toast('star', 'You have been outbid', `${ev.topName} bid ${fmt(ev.bid)}. Your money is back.`); } else this.snd.play('coin'); }
    if (ev.kind === 'race' && ev.at) this.mine = ev.at[this.g.id] || 0; this.draw();
  }
  clear() { [...this.group.children].forEach((o) => { if (o.userData.own) o.material.dispose(); free(o); }); this.coins = null; this.gates = null; }
  build() {
    const e = this.ev;
    if (e.kind === 'rain') { const n = e.coins.length; const geo = new THREE.CylinderGeometry(0.44, 0.44, 0.12, 16).rotateX(Math.PI / 2); const mat = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.25, metalness: 0.4, emissive: '#ff9d1a', emissiveIntensity: 0.4 }); const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.own = true; this.group.add(m); this.coins = m; this.gone = new Set(e.taken || []); }
    if (e.kind === 'race') this.gates = e.gates.map(([x, z], i) => { const g = new THREE.Group(); const last = i === e.gates.length - 1; const c = last ? '#ff5d47' : '#38e8ff'; const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 22, 20, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.y = 11; beam.userData.ownMaterial = true; const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2.2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false })); ring.position.y = 0.25; ring.userData.ownMaterial = true; g.add(beam, ring); g.position.set(x, 0, z); g.visible = false; this.group.add(g); return g; });
  }
  target() { const e = this.ev; if (e?.kind !== 'race' || this.mine >= e.gates.length || (!this.mine && this.t > e.start + 25)) return null; const [x, z] = e.gates[this.mine]; return { x, z, h: 4.4 }; }
  update(dt) {
    const e = this.ev; if (!e) return; const p = this.world.player?.root.position; const t = this.t;
    if (e.kind === 'rain' && this.coins) {
      const m = this.m ||= new THREE.Matrix4(); const q = this.q ||= new THREE.Quaternion(); const eu = this.eu ||= new THREE.Euler(); const pos = this.pos ||= V(0, 0, 0); const sc = this.sc ||= V(1, 1, 1); const fall = t - e.start;
      e.coins.forEach(([x, z, big], i) => { const y = Math.max(0.95, 22 + i * 0.35 - Math.max(0, fall) * 9); const s = this.gone.has(i) || fall < 0 ? 0 : big ? 1.9 : 1; this.coins.setMatrixAt(i, m.compose(pos.set(x, y + (big ? 0.5 : 0), z), q.setFromEuler(eu.set(0, t * 3 + i, 0)), sc.set(s, s, s))); if (s && p && fall > 0.5 && !this.tried[i] && y < 2 && Math.hypot(p.x - x, p.z - z) < (big ? 1.9 : 1.35)) { this.tried[i] = 1; this.g.act('grab', i).then((r) => { if (r.err === 'Too far') this.tried[i] = 0; if (r.pay) { this.snd.tone(big ? 660 : 880 + (i % 6) * 90, 0, 0.12, { type: 'square', v: 0.07 }); this.pop(V(x, 1.6, z), `+${fmt(r.pay)}`, 'gold'); this.world.burst(V(x, 1, z), [GOLD, '#ffdf80'], big ? 24 : 6, { speed: 2.4, up: 5, life: 0.6, size: 0.14 }); } }); } }); this.coins.instanceMatrix.needsUpdate = true;
    }
    if (e.kind === 'race' && this.gates) {
      this.gates.forEach((g, i) => { g.visible = i === this.mine || i === this.mine + 1; const s = 1 + Math.sin(t * 4 + i) * 0.05; g.scale.set(s, 1, s); g.children[0].material.opacity = i === this.mine ? 0.34 : 0.1; });
      const next = e.gates[this.mine]; if (next && p && t >= e.start && !this.asked && this.canRun() && Math.hypot(p.x - next[0], p.z - next[1]) < 2.8) { this.asked = true; const i = this.mine; this.g.act('gate', i).then((r) => { this.asked = false; if (r.err) return; if (this.ev !== e && this.ev?.kind !== 'race') return; this.mine = i + 1; this.world.burst(V(next[0], 1.4, next[1]), ['#38e8ff', '#ffffff', GOLD], 26, { up: 8 }); this.snd.play(r.place ? 'big' : 'perfect'); if (r.place) { this.place = r.place; this.world.confetti(V(next[0], 4, next[1])); this.ui.toast('trophy', ['', 'You won the race!', 'Second place!', 'Third place!'][r.place] || `You came ${r.place}th`, `You earned ${fmt(r.pay)}.`); } this.draw(); }); }
    }
    const key = Math.ceil(Math.max(0, (t < e.start ? e.start : e.end) - t)); if (key !== this.key) { this.key = key; this.draw(); if (e.kind === 'race') { if (t < e.start && key <= 3) this.snd.play('tap'); else if (t >= e.start && !e.went) { e.went = true; this.snd.play('perfect'); } } }
  }
  coin(m) { if (this.gone) { this.gone.add(m.i); if (this.ev?.got) this.ev.got[m.id] = { n: m.n }; this.draw(); } }
  gate(m) { const e = this.ev; if (e?.kind !== 'race') return; e.at[m.id] = m.at; if (m.place) { e.done.push(m.id); if (m.id !== this.g.id) this.ui.toast('trophy', '', `${m.name} finished in place ${m.place}`); } this.draw(); }
  // Where the Teleport button goes, or nothing when you are there already. In a race it is for people who did not start yet.
  area() { const e = this.ev; const p = this.world.player?.root.position; if (e?.kind === 'rain') return p && p.x > -58 && p.x < 63 && p.z > -9 && p.z < 28 ? null : [0, 3]; return e?.kind === 'race' && !this.mine && !this.teleport.here(e.gates[0]) ? e.gates[0] : null; }
  do_go() { const at = this.area(); if (at) this.teleport.go(at); }
  do_bid(v) { this.g.act('bid', +v).then((r) => { if (r.err) this.ui.no(r.err); }); }
  finish(w) { if (w.kind === 'auction' && w.win === this.g.id) { this.snd.play('big'); this.world.confetti(this.world.player.root.position.clone().setY(4)); this.ui.toast('star', 'It is yours!', `The ${itemName(w.lot).toLowerCase()} is on your shelf. Put it on your stand to show it off.`); } else if (w.kind === 'rain' && w.got[this.g.id]) this.ui.toast('coin', `Coin ${w.big ? 'storm' : 'rain'} is over`, `You caught ${w.got[this.g.id].n} and earned ${fmt(w.got[this.g.id].pay)}.`); }
  draw() {
    const e = this.ev; const { el } = this; el.hidden = !e; if (!e) { el.innerHTML = ''; this.html = ''; return; } const t = this.t; const soon = t < e.start; const s = Math.ceil(Math.max(0, (soon ? e.start : e.end) - t)); const me = this.g.id; let h = ''; const go = this.area() ? '<button class="btn small gold" data-l="go">Teleport</button>' : '';
    if (e.kind === 'rain') { const top = Object.entries(e.got).sort((a, b) => b[1].n - a[1].n)[0]; h = `${icon('coin')}<span><b>${e.big ? 'Coin storm' : 'Coin rain'}</b><small>${soon ? `Starts in ${plural(s, 'second')}` : `You caught ${e.got[me]?.n || 0}${top && top[0] !== me ? `, ${esc(this.nameOf(top[0]))} has ${top[1].n}` : ''}`}</small></span>${go}<em class="num">${s}</em>`; }
    if (e.kind === 'race') h = `${icon('flag')}<span><b>Street race</b><small>${soon ? 'Go to the gate by the fountain' : this.place ? `You finished in place ${this.place}` : this.mine ? `Gate ${this.mine} of ${e.gates.length}${e.done.length ? `, ${e.done.length} finished` : ''}` : 'Run through the first gate to join in'}</small></span>${go}<em class="num">${s}</em>`;
    if (e.kind === 'auction') { const need = e.top ? Math.max(e.bid + 1, nice(e.bid * 1.1)) : e.bid; const win = e.top === me; const can = this.g.canPay(need) && !win; h = `<img src="${this.thumbs[itemThumb(e.lot)]}" alt=""><span><b>${itemName(e.lot)}</b><small>Usually worth about ${fmt(e.value)}</small><small class="${win ? 'win' : ''}">${win ? `You are winning at ${fmt(e.bid)}` : e.top ? `${esc(e.topName)} bid ${fmt(e.bid)}` : 'No bids yet'}</small></span><button class="btn small ${can ? 'gold' : ''}" data-l="bid" data-v="${need}" ${can ? '' : 'disabled'}>${win ? 'Top bid' : `Bid ${fmt(need)}`}</button><em class="num ${s < 9 ? 'hot' : ''}">${s}</em>`; }
    if (h !== this.html) { this.html = h; el.className = `live-${e.kind}`; el.innerHTML = h; }
  }
}

