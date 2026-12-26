// The big present at the fountain. Everybody can open one every real day, and it gets better for a week.
import * as THREE from 'three';
import { Timed } from './clock.js';
import { free } from '../kit.js';
import { Fine, shade, tube } from '../loft.js';
import { fmt } from '../state.js';
import { icon, plural } from '../ui.js';
import { FURNITURE } from '../content.js';
import { PRESENT_AT, WEEK, stepOf, presentPay, waitWords } from './plant-rules.js';

const PI = Math.PI; const [X, Z] = PRESENT_AT; const W = 1.7; const H = 1.35; const DAY = 864e5;
const PAPER = [['#2e9bff', '#ffc83d'], ['#22c58b', '#ffffff'], ['#ff7eb6', '#ffffff'], ['#8b5cf6', '#ffc83d'], ['#ff8a3d', '#ffffff'], ['#1f9e8f', '#ffc83d'], ['#ff5d47', '#ffc83d']];
const party = ['#ff5d47', '#ffc83d', '#22c58b', '#2e9bff', '#ff7eb6', '#ffffff'];

// The lid with its bow, with its middle at the bottom.
function lid(k, [paper, band]) { const dark = shade(band, -0.06);
  k.box(W + 0.16, 0.34, W + 0.16, paper, 0, 0, 0, { round: 0.05 }); k.box(W + 0.18, 0.35, 0.34, band, 0, 0, 0, { round: 0.03 }); k.box(0.34, 0.352, W + 0.18, band, 0, 0, 0, { round: 0.03 });
  for (const s of [-1, 1]) {
    // Two round loops and two ends that hang down a little.
    const q = (x, y, z = 0) => [s * x, 0.36 + y, z]; for (const z of [-0.09, 0, 0.09]) k.add(tube([q(0.05, 0.08, z * 0.6), q(0.3, 0.42, z), q(0.62, 0.5, z), q(0.72, 0.28, z), q(0.46, 0.1, z), q(0.05, 0.06, z * 0.6)], 0.075, { seg: 22, sides: 7 }), z ? band : dark, { g: 'shiny' });
    k.add(tube([[s * 0.06, 0.42, 0.06], [s * 0.26, 0.4, 0.36], [s * 0.46, 0.36, 0.74]], 0.085, { seg: 8, sides: 6 }), band, { g: 'shiny' });
  } k.ball(0.19, band, 0, 0.5, 0, { s: [1, 0.85, 1], seg: 14, rows: 10, g: 'shiny' });
}
function box(k, [paper, band], open) {
  k.cyl(1.4, 1.5, 0.16, '#d8deea', 0, 0, 0, { seg: 30 }); k.cyl(1.28, 1.36, 0.12, '#ffffff', 0, 0.16, 0, { seg: 30 }); const y = 0.28;
  if (!open) k.box(W, H, W, paper, 0, y, 0, { round: 0.05 }); else { for (const s of [-1, 1]) { k.box(0.1, H, W, paper, s * (W / 2 - 0.05), y, 0, { round: 0.02 }); k.box(W, H, 0.1, paper, 0, y, s * (W / 2 - 0.05), { round: 0.02 }); } k.box(W - 0.16, 0.9, W - 0.16, '#fff3d6', 0, y, 0); for (let i = 0; i < 14; i++) k.ball(0.17, ['#ffffff', '#fff3d6', band][i % 3], Math.sin(i * 2.4) * 0.17 * Math.sqrt(i), y + 0.93, Math.cos(i * 2.4) * 0.17 * Math.sqrt(i), { s: [1, 0.6, 1], seg: 8, rows: 6 }); }
  for (const s of [-1, 1]) { k.box(0.32, H - 0.02, 0.04, band, 0, y, s * (W / 2 + 0.005), { round: 0.01 }); k.box(0.04, H - 0.02, 0.32, band, s * (W / 2 + 0.005), y, 0, { round: 0.01 }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; k.ball(0.07, party[i % 6], Math.sin(a) * 1.32, 0.27, Math.cos(a) * 1.32, { seg: 8, rows: 6, g: 'neon' }); }
}
export function makePresent(step = 6, open = false) { const g = new THREE.Group(); const a = new Fine(); box(a, PAPER[step], open); g.add(a.build()); const b = new Fine(); lid(b, PAPER[step]); const l = b.build(); if (open) { l.position.set(1.36, 0.42, 0.8); l.rotation.set(0.15, 0.6, -0.95); } else l.position.y = 0.28 + H - 0.1; g.add(l); g.userData.lid = l; return g; }

export class Present extends Timed {
  constructor(ctx) { super(); Object.assign(this, ctx); this.name = 'present'; this.root = new THREE.Group(); this.root.position.set(X, 0.13, Z); this.world.scene.add(this.root); this.world.solid('present', { rounds: [[X, Z, 1.55]] }); this.key = ''; this.ui.presentBox = () => this.week(); }
  get day() { return this.ui.together?.data.day || 0; }
  open() { return this.me.s.present?.day === this.day; }
  // Which one of the week is standing there: after opening, still the one you opened.
  step() { const p = this.me.s.present; return this.open() ? (p.n - 1) % WEEK.length : stepOf(p); }
  make() { const key = `${this.step()}${this.open()}`; if (key === this.key) return; this.key = key; if (this.m) free(this.m); this.m = makePresent(this.step(), this.open()); this.root.add(this.m); }
  update() {
    if (!this.day) return; this.make(); const { t } = this; if (this.open()) return; const { lid: l } = this.m.userData; const u = t % 3.2; const hop = u < 0.9 ? Math.abs(Math.sin((u / 0.9) * PI * 2)) * (1 - u / 0.9) : 0; l.position.y = 0.28 + H - 0.1 + hop * 0.42; l.rotation.z = hop ? Math.sin(u * 22) * 0.09 * (1 - u / 0.9) : 0;
    const p = this.world.player?.root.position; const close = p && Math.hypot(p.x - X, p.z - Z) < 40; if (close && u < 0.1 && !this.pop) { this.pop = true; this.world.burst(new THREE.Vector3(X, 2.1, Z), party, 7, { speed: 2, up: 3.4, life: 1, size: 0.13 }); } if (u > 0.2) this.pop = false;
    if (!this.told && this.hooks.canMeet()) { this.told = true; if (!close) this.ui.toast('gift', 'Your present is ready', 'At the fountain. There is a new one every day.', this.hooks.teleport.to([X, Z + 3])); if (!close) document.querySelector('#toasts').lastElementChild.classList.add('gift'); }
  }
  left() { return DAY - (Date.now() % DAY); }
  near(x, z) { const d = Math.hypot(x - X, z - Z) - 1.5; return d < 1.9 ? { d, id: 'present', label: this.open() ? 'The present of tomorrow' : 'Open your present', go: () => (this.open() ? this.ui.phone('today') : this.take()) } : null; }
  pins() { return [{ view: 'city', id: 'present', x: X, z: Z, at: [X, Z + 2.8], icon: 'gift', text: this.open() ? '' : 'Your present', name: 'The daily present', note: this.open() ? `The next one comes in ${waitWords(this.left())}` : 'Yours is ready' }]; }
  games() { return this.open() ? [] : [{ pic: 'present', name: 'Your daily present', note: 'Yours is ready at the fountain', hot: true, at: [X, Z + 3], where: 'Right now' }]; }
  // What is in one of them, as a picture and words.
  what(g) { const pics = [g.pay && [icon('coin'), fmt(presentPay(g, this.me.topRank()))], g.tickets && [icon('ticket'), plural(g.tickets, 'ticket')], g.fur && [this.ui.img(`fur-${g.fur}`), FURNITURE[g.fur].name], g.egg && [this.ui.img(`pet-${g.egg}`), 'Pet egg']].filter(Boolean); return pics.at(-1); }
  // The seven days, for the phone and for after opening one.
  week() {
    const open = this.open(); const now = this.step(); const list = WEEK.map((g, i) => { const [pic, text] = this.what(g); const on = i === now; const done = i < now || (on && open); return `<li class="${done ? 'done' : ''} ${on ? 'on' : ''}"><small>Day ${i + 1}</small>${pic}<b>${text}</b>${done ? `<i>${icon('star')}</i>` : ''}</li>`; }).join('');
    return `<div class="box"><div class="between"><h3>The daily present</h3><span class="muted">${open ? `Next in ${waitWords(this.left())}` : 'Ready now'}</span></div><ol class="week">${list}</ol><p class="muted">${open ? 'Come back tomorrow for the next one.' : 'It stands at the fountain.'} If you miss a day, you go on where you were.</p>${open ? '' : '<button class="btn small gold wide" data-a="present">Go there</button>'}</div>`;
  }
  async take() {
    const { ui, snd } = this; const r = await ui.ask('present'); if (!r) return; const g = WEEK[r.step]; document.querySelector('.toast.gift')?.remove(); this.world.burst(new THREE.Vector3(X, 2, Z), party, 60, { speed: 5, up: 9, life: 1.8, size: 0.22 }); snd.play('big'); this.hooks.cheer(); this.make();
    const got = [r.pay && [icon('coin'), fmt(r.pay)], r.tickets && [icon('ticket'), plural(r.tickets, 'ticket')], r.fur && [ui.img(`fur-${r.fur}`), FURNITURE[r.fur].name], r.egg && [ui.img(`pet-${r.egg}`), 'A pet egg']].filter(Boolean);
    ui.show(`<header>${ui.img('present')}<div><h2>Your present!</h2><p>Day ${r.step + 1} of 7${r.step === 6 ? ', the best one' : ''}</p></div></header><div class="stack"><div class="gotit">${got.map(([pic, text]) => `<div>${pic}<b class="big">${text}</b></div>`).join('')}</div>${g.fur ? `<p class="talk">Plant them in your garden. They grow in real hours, also while you are away.${this.me.s.house ? '' : ' They wait in your storage until you have a house.'}</p>` : r.egg ? '<p class="talk">Look after it, and a pet comes out.</p>' : ''}${this.week()}<button class="btn gold wide" data-a="ok">Lovely</button></div>`, { ok: () => ui.close(), present: () => ui.close() });
  }
}
