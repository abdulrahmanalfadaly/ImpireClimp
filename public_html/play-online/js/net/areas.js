// The areas around the old centre. Each one looks after its own buildings, screens, map pins and things to press.
//   name            the part of the server it listens to
//   set(data)       what that part says, sent again whenever something changes
//   update(dt)      every frame       near(x, z)   what you can do where you stand: { d, id, label, go }
//   hit(ray)        what is under a tap: { d, at, id }       spot(id)     where a first steps hint leads
//   tied()          why you cannot teleport away now
//   pins()          what it adds to the map            drop()       the connection dropped, so end what you were doing
import { Homes } from './homes.js';
import { Square } from './square.js';
import { Pals } from './pals.js';
import { Park } from './park.js';
import { Work } from './work.js';
import { Harbor } from './harbor.js';
import { Together } from './together.js';
import { Atms } from './atm.js';
import { Rob } from './rob.js';
import { Hide } from './hide.js';
import { Truck } from './truck.js';
import { Glide } from './glide.js';
import { Course } from './course.js';
import { Climb } from './climb.js';
import { Fire } from './fire.js';
import { Evening } from './evening.js';
import { Present } from './present.js';
import { Book } from './book.js';
import { Cam } from './camera.js';

export class Areas {
  constructor(ctx) {
    // One bar at the bottom for whatever you are playing or doing. Its button belongs to whoever shows it.
    const el = document.querySelector('#game'); let owner = null; let last = ''; let leave = null; ctx.bar = (who, html, quit) => { if (!html && owner !== who) return; owner = html ? who : null; leave = quit; if (html === last) return; last = html; el.hidden = !html; el.innerHTML = html; }; el.onclick = (e) => { const b = e.target.closest('[data-g]'); if (b) { ctx.snd.play('tap'); leave?.(b.dataset.g); } };
    this.all = [new Homes(ctx), new Square(ctx), new Pals(ctx), new Park(ctx), new Work(ctx), new Harbor(ctx), new Together(ctx), new Atms(ctx), new Rob(ctx), new Hide(ctx), new Truck(ctx), new Glide(ctx), new Course(ctx), new Climb(ctx), new Fire(ctx), new Evening(ctx), new Present(ctx), new Book(ctx), new Cam(ctx)]; ctx.ui.addApp('play', ['Play', 'flag', '#e0559b'], () => this.play(ctx));
  }
  // One page with everything there is to do right now. What is waiting for you comes first.
  play({ ui, hooks }) { const l = this.all.flatMap((a) => a.games?.() || []).sort((a, b) => (b.where === 'Right now') - (a.where === 'Right now') || b.hot - a.hot); const row = (g, i) => `<li class="${g.hot ? 'hot' : ''}">${ui.img(g.pic)}<div class="grow"><b>${g.name}</b><small>${g.note}</small></div><button class="btn small ${g.hot ? 'gold' : 'ghost'}" data-a="go" data-v="${i}">Go there</button></li>`; const by = [...new Set(l.map((g) => g.where))]; return { html: by.map((w) => `<h3>${w}</h3><ul class="list box">${l.map((g, i) => (g.where === w ? row(g, i) : '')).join('')}</ul>`).join(''), more: { go: (i) => { ui.close(); hooks.busTo(...l[i].at); } } }; }
  get(name) { return this.all.find((a) => a.name === name); }
  part(name, data) { for (const a of this.all) if (a.name === name) a.set(data); }
  // The shared city changed: shops, prices and what is for sale.
  city() { for (const a of this.all) a.city?.(); }
  update(dt) { for (const a of this.all) a.update?.(dt); }
  // The connection dropped. The city has already taken you out of races, boats and shifts, so the screen has to follow.
  drop() { for (const a of this.all) a.drop?.(); }
  best(list) { return list.filter(Boolean).sort((a, b) => a.d - b.d)[0] || null; }
  // During a shift the only thing to do is the work, so your truck, a shop next door or a teammate does not ask for the same button.
  get working() { return !!this.get('work')?.mine(); }
  near(x, z) { if (this.working) return null; return this.best(this.all.map((a) => a.near?.(x, z))); }
  hit(ray) { return this.best(this.all.map((a) => a.hit?.(ray))); }
  // What the chase says about where to go, how fast you are, and what you cannot do now.
  target() { return this.get('rob').target(); }
  pace() { const chase = this.get('rob').pace(); return chase === 1 ? this.get('truck').pace() : chase; }
  blocked() { return this.get('rob').blocked(); }
  // Why you cannot jump away from what you are doing, or nothing.
  tied() { return this.all.reduce((a, b) => a || b.tied?.(), null) || null; }
  // Why you cannot start a job or go into a home or a company now. From a thief you may still run inside.
  held() { return this.blocked() || this.all.reduce((a, b) => a || (b.name !== 'rob' && b.tied?.()), null) || null; }
  // Whether you are in the middle of a game, so nobody can rob you.
  busy() { return !document.querySelector('#game').hidden; }
  spot(id) { for (const a of this.all) { const s = a.spot?.(id); if (s) return s; } return null; }
  // For the photo on the map: finish what is still being built, what has to be on it even when you are far away, and what must stay a surprise.
  ready() { for (const a of this.all) a.ready?.(); }
  solid() { return this.all.flatMap((a) => a.solid?.() || a.root || []); }
  secret() { return this.all.flatMap((a) => a.secret?.() || []); }
  pins() { return this.all.flatMap((a) => a.pins?.() || []); }
}
