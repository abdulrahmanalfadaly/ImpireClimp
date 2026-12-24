// The areas around the old centre. Each one looks after its own buildings, screens, map pins and things to press.
//   name            the part of the server it listens to
//   set(data)       what that part says, sent again whenever something changes
//   update(dt)      every frame       near(x, z)   what you can do where you stand: { d, id, label, go }
//   hit(ray)        what is under a tap: { d, at, id }       spot(id)     where a first steps hint leads
//   pins()          what it adds to the map
import { Homes } from './homes.js';
import { Square } from './square.js';
import { Pals } from './pals.js';

export class Areas {
  constructor(ctx) { this.all = [new Homes(ctx), new Square(ctx), new Pals(ctx)]; }
  get(name) { return this.all.find((a) => a.name === name); }
  part(name, data) { for (const a of this.all) if (a.name === name) a.set(data); }
  // The shared city changed: shops, prices and what is for sale.
  city() { for (const a of this.all) a.city?.(); }
  update(dt) { for (const a of this.all) a.update?.(dt); }
  best(list) { return list.filter(Boolean).sort((a, b) => a.d - b.d)[0] || null; }
  near(x, z) { return this.best(this.all.map((a) => a.near?.(x, z))); }
  hit(ray) { return this.best(this.all.map((a) => a.hit?.(ray))); }
  spot(id) { for (const a of this.all) { const s = a.spot?.(id); if (s) return s; } return null; }
  pins() { return this.all.flatMap((a) => a.pins?.() || []); }
}
