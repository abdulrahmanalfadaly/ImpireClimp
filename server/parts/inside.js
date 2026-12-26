// Inside companies: what stands there, what they sell, and the customers everybody in the room sees. The room itself, with who is in it, is in rooms.js.
import { no, has } from '../tools.js';
import { FURNITURE } from '../../public_html/play-online/js/content.js';
import { LEVELS } from '../../public_html/play-online/js/data.js';
import { BIZ, BIZ_ORDER, started, demand } from '../../public_html/play-online/js/net/rules.js';
import { USES, Floor, seatsIn, same } from '../../public_html/play-online/js/net/room-rules.js';
import { INSIDE, GUESTS, QUEUE, THINGS_MAX, roomFor, companyIn, fixed, fitsInside, forCompany, itemsOf, menuOf, saneMenu } from '../../public_html/play-online/js/net/inside-rules.js';
import { perksOf, around } from './companies.js';

const known = (c, id) => has(BIZ, id) && started(c.shops[id]); const mustBoss = (c, r, id) => known(c, id) && c.shops[id].boss === r.id; const r1 = (v) => Math.round(v * 10) / 10; const pick = (l) => l[Math.floor(Math.random() * l.length)];
const LOOKS = 8; // how many faces townspeople have
const POSES = ['sit', 'game', 'type', 'look']; // what customers do. Beds and instruments are for players.

// A company as a room, the way rooms.js wants it.
export const companyRoom = (c, id) => ({ items: itemsOf(id, c.shops[id]), n: INSIDE, solid: fixed(id, c.shops[id].level), looks: () => ({ company: id, items: itemsOf(id, c.shops[id]), store: c.shops[id].store }) });
// Things that no longer fit are put away, for example when an upgrade needs their place.
export function clearUp(c, id) {
  const sh = c.shops[id]; if (!sh.items) return; const keep = []; for (const it of sh.items) if (fitsInside(id, sh.level, keep, it)) keep.push(it); else sh.store.push(it.id); if (keep.length !== sh.items.length) { sh.items = keep; c.dirty = true; }
}
// What was saved, without anything this version does not know.
export function saneInside(id, sh) {
  const real = (x) => typeof x === 'string' && has(FURNITURE, x); sh.store = (Array.isArray(sh.store) ? sh.store : []).filter(real).slice(0, THINGS_MAX); sh.menu = saneMenu(id, sh.menu); if (!Array.isArray(sh.items)) { sh.items = null; return; }
  const keep = []; for (const i of sh.items) { if (!real(i?.id)) continue; const it = place(i); if (fitsInside(id, sh.level, keep, it)) keep.push(it); else sh.store.push(it.id); } sh.items = keep;
}
const place = (i) => ({ id: String(i.id), x: Math.round(+i.x) || 0, z: Math.round(+i.z) || 0, r: (((Math.round(+i.r) || 0) % 4) + 4) % 4 });

// ---- customers ----
// Each one is { n, look, st, a, b, t }: `st` is q in the queue at place a, s on seat b of thing a, l standing at a, b, and o on the way out. `t` is when they do something else.
const tell = (g) => [g.n, g.look, g.st, g.a, g.b, g.has];
export const guestList = (room) => (room.guests || []).map(tell);
// How many people would be here: more when a lot is sold, and when the company is bigger.
export function crowd(c, id) { const sh = c.shops[id]; const all = BIZ[id].base * LEVELS[sh.level - 1].base; const d = demand(id, sh, { ...around(c), perks: perksOf(c, id) }) / all; return d <= 0 ? 0 : Math.max(1, Math.min(GUESTS, Math.round(d * 9) + sh.level - 1)); }
function freeSeats(c, room, items) { const taken = new Set([...[...room.in.values()].filter((p) => p.seat).map((p) => p.seat.join()), ...room.guests.filter((g) => g.st === 's').map((g) => `${g.a},${g.b}`)]); return seatsIn(items).filter(([i, k]) => POSES.includes(USES[items[i].id].seats[k][4]) && !taken.has(`${i},${k}`)); }
// Where somebody goes with what they bought: mostly to a seat, sometimes they look around, and some take it with them.
function next(c, room, g, items, t) {
  const seats = freeSeats(c, room, items); const luck = Math.random(); if (seats.length && luck < 0.72) { const [a, b] = pick(seats); Object.assign(g, { st: 's', a, b, t: t + 24e3 + Math.random() * 30e3 }); return; }
  if (luck < 0.9) { const f = new Floor(items, INSIDE, fixed(room.company, c.shops[room.company].level)); for (let i = 0; i < 8; i++) { const x = r1(Math.random() * 10 - 5); const z = r1(Math.random() * 6.5 - 1); if (f.free(x, z, 0.4) && !room.guests.some((o) => o.st === 'l' && Math.hypot(o.a - x, o.b - z) < 1)) { Object.assign(g, { st: 'l', a: x, b: z, t: t + 9e3 + Math.random() * 9e3 }); return; } } } out(g, t);
}
const out = (g, t) => Object.assign(g, { st: 'o', a: 0, b: 0, t: t + 9e3 });
const line = (room) => room.guests.filter((g) => g.st === 'q').sort((x, y) => x.a - y.a);
const arrive = (c, room) => { const g = { n: (room.nextN = (room.nextN || 0) + 1), look: Math.floor(Math.random() * LOOKS), st: 'q', a: line(room).length, b: 0, has: null, t: 0 }; if (room.guests.some((o) => o.look === g.look)) g.look = Math.floor(Math.random() * LOOKS); room.guests.push(g); return g; };
const buys = (c, id) => pick(menuOf(id, c.shops[id]));
// The first person who walks in finds a room that is already in full swing.
export function openUp(c, room) {
  const id = room.company; const t = c.now(); room.guests = []; room.newT = t + 2e3; const n = crowd(c, id); const items = itemsOf(id, c.shops[id]); for (let i = 0; i < n; i++) { const g = arrive(c, room); if (g.a < 2 && i >= n - 2) g.t = t + 3e3 + g.a * 4e3; else { g.has = buys(c, id); next(c, room, g, items, t - Math.random() * 15e3); if (g.st === 'o') room.guests.pop(); } } line(room).forEach((g, i) => { g.a = i; });
}
// One moment in a room. Says whether anything changed.
function step(c, room) {
  const { company: id } = room; const t = c.now(); const items = itemsOf(id, c.shops[id]); let news = false;
  for (const g of [...room.guests]) {
    if (t < g.t || (g.st === 'q' && g.a > 0)) continue; news = true;
    if (g.st === 'q') { g.has = buys(c, id); next(c, room, g, items, t); line(room).forEach((q, i) => { q.a = i; if (!i) q.t = t + 4500; }); } else if (g.st === 'o') room.guests.splice(room.guests.indexOf(g), 1); else out(g, t);
  }
  const here = room.guests.filter((g) => g.st !== 'o').length; const l = line(room); if (t > room.newT && here < crowd(c, id) && l.length < QUEUE) { const g = arrive(c, room); g.t = t + 8e3; room.newT = t + 2500 + Math.random() * 5e3; news = true; }
  return news;
}
// The boss moved something, so whoever sat there gets up.
export function guestsMoved(c, room, was, items) { for (const g of room.guests || []) if (g.st === 's') { const i = items.findIndex((q) => same(q, was[g.a])); if (i < 0) out(g, c.now()); else g.a = i; } }

export default {
  name: 'inside',
  load(c) { c.insideT = 0; for (const id of BIZ_ORDER) saneInside(id, c.shops[id]); },
  tick(c, dt) { if ((c.insideT -= dt) > 0) return; c.insideT = 0.5; for (const room of c.rooms.values()) if (room.company && step(c, room)) c.roomSay(room, { t: 'room', id: room.id, guests: guestList(room) }); },
  actions: {
    // Moves things around, puts them away and takes them out. It has to be the same things as before.
    arrange(c, r, id, h) {
      if (!mustBoss(c, r, id)) return no('Only the boss decorates here.'); const sh = c.shops[id]; const bad = () => ({ bad: true, items: itemsOf(id, sh), store: sh.store }); if (!h || !Array.isArray(h.items) || !Array.isArray(h.store) || h.items.length + h.store.length > THINGS_MAX) return bad();
      const items = h.items.map((i) => place(i || {})); const store = h.store.map(String); const all = (a, b) => JSON.stringify([...a.map((i) => i.id), ...b].sort()); if (all(items, store) !== all(itemsOf(id, sh), sh.store)) return bad(); if (!items.every((i) => fitsInside(id, sh.level, items, i, i))) return bad();
      sh.items = items; sh.store = store; c.dirty = true; c.roomChanged(roomFor(id)); return {};
    },
    // The boss pays for new things, and they belong to the company from then on.
    buyInside(c, r, id, what) {
      if (!mustBoss(c, r, id)) return no('Only the boss decorates here.'); if (!forCompany(what)) return no('They do not sell that here.'); const sh = c.shops[id]; if (itemsOf(id, sh).length + sh.store.length >= THINGS_MAX) return no(`${THINGS_MAX} things is the most a company can have.`); if (!r.spend(FURNITURE[what].cost, 'invest')) return no('Not enough money yet.');
      sh.store = [...sh.store, what]; r.changed(); c.dirty = true; c.roomChanged(roomFor(id)); return {};
    },
    setMenu(c, r, id, menu) { if (!mustBoss(c, r, id)) return no('Only the boss chooses what is sold.'); const m = saneMenu(id, menu); if (!m) return no('Pick three things.'); c.shops[id].menu = m; c.fresh.city = c.dirty = true; return {}; },
  },
};
export { companyIn, roomFor };
