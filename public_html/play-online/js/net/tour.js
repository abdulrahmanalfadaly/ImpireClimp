// Looking around somebody else's room. You can turn the view, but nothing can be moved.
import { Home } from '../home.js';
import { esc, plural } from '../ui.js';
import { Me } from './net.js';

export class Tour extends Home {
  show(who) { const g = new Me(); Object.assign(g.s, { player: { name: who.name, look: who.look }, wear: who.wear, pet: who.pet, home: who.home, floors: who.floors, house: who.house, fish: who.fish, murals: who.murals, gold: false }); this.game = g; this.who = who; }
  draw() { this.statEl.innerHTML = `<div><small>Comfort</small><b>${this.who.comfort}</b></div>`; this.bar.innerHTML = `<b class="selname">${esc(this.who.name)}'s room</b><span class="lite">${plural(this.who.home.items.length, 'thing')} in here</span>`; }
  down(e) { this.turn = e.clientX; }
  key(e, on) { if (on && e.code === 'Escape') this.close(); }
}
