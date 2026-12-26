// Being inside a home or a company together: who is in which room, where they stand or sit, and what is switched on. Nothing here is saved.
import { no } from '../tools.js';
import { gateOf, PLOTS } from '../../public_html/play-online/js/net/homes-rules.js';
import { petStage } from '../../public_html/play-online/js/net/rules.js';
import { ROOM_MAX, BELL_WAIT, USES, NOTES, seatAt, same, keyOf, entry } from '../../public_html/play-online/js/net/room-rules.js';

import { companyIn } from '../../public_html/play-online/js/net/inside-rules.js';
import { started, nameOf } from '../../public_html/play-online/js/net/rules.js';
import { companyRoom, openUp, guestList, guestsMoved } from './inside.js';

const num = (v) => (Number.isFinite(+v) ? +v : 0); const r2 = (v) => Math.round(v * 100) / 100;
// What a room looks like. It goes to everybody inside whenever the owner changes something.
const looks = (o) => ({ home: o.s.home, house: { size: o.s.house.size }, floors: o.s.floors, fish: o.s.fish, murals: o.s.murals, comfort: o.comfort() });
// What is in a room, whoever it belongs to: { items, n, solid, looks }.
const inside = (c, id) => { const biz = companyIn(id); if (biz) return companyRoom(c, biz); const o = c.people[id]; return { items: o.s.home.items, n: o.roomSize(), solid: [], looks: () => looks(o) }; };
const roomOf = (c, r) => { const room = r.tmp.room && c.rooms.get(r.tmp.room); return room?.in.has(r.id) ? room : null; };
const here = (room) => [...room.in].map(([id, p]) => [id, p.x, p.z, p.f, p.v, p.seat]);
const tell = (c, room, msg, except) => { for (const id of room.in.keys()) if (id !== except) c.send(id, msg); };
const state = (c, room, more = {}) => tell(c, room, { t: 'room', id: room.id, people: here(room), on: room.on, ...more });

function comeIn(c, r, id) {
  const { items, n, solid } = inside(c, id); let room = c.rooms.get(id); if (!room) { c.rooms.set(id, room = { id, in: new Map(), on: {}, items, company: companyIn(id) }); if (room.company) openUp(c, room); } const [x, z] = entry(items, n, [...room.in.values()], solid);
  room.in.set(r.id, { x: r2(x), z: r2(z), f: r2(Math.PI * 1.25), v: 0, seat: null }); r.tmp.room = id; c.fresh.people = true; state(c, room); return room;
}
export function goOut(c, r) { const id = r.tmp.room; if (!id) return; r.tmp.room = null; const room = c.rooms.get(id); if (!room?.in.delete(r.id)) return; c.fresh.people = true; if (room.in.size) state(c, room); else c.rooms.delete(id); }
// The owner changed something. Whoever sat on a thing that is gone or moved stands up.
function changed(c, id) {
  const room = c.rooms.get(id); if (!room) return; const { items, looks: all } = inside(c, id); guestsMoved(c, room, room.items, items);
  for (const p of room.in.values()) if (p.seat) { const it = room.items[p.seat[0]]; const i = items.findIndex((q) => same(q, it)); if (i < 0) p.seat = null; else p.seat = [i, p.seat[1]]; }
  room.items = items; const keys = new Set(items.map(keyOf)); for (const k in room.on) if (!keys.has(k)) delete room.on[k]; state(c, room, { ...all(), ...(room.guests && { guests: guestList(room) }) });
}
function close(c, id) { const room = c.rooms.get(id); if (!room) return; c.rooms.delete(id); for (const k of room.in.keys()) { const r = c.people[k]; if (r) r.tmp.room = null; c.send(k, { t: 'room', id, gone: true }); } c.fresh.people = true; }

export default {
  name: 'rooms',
  load(c) { c.rooms = new Map(); c.roomSay = (room, msg) => tell(c, room, msg); c.roomChanged = (o) => { const id = o.id || o; const biz = companyIn(id); if (biz ? started(c.shops[biz]) : o.s.house) changed(c, id); else close(c, id); }; },
  profile(c, r) { return { in: r.tmp.room || null }; },
  leave(c, r) { goOut(c, r); },
  gone(c, r) { close(c, r.id); },
  day(c) { for (const id of [...c.rooms.keys()]) c.roomChanged(c.people[id] || id); }, // a taller tower makes the room bigger
  quiet: ['visit', 'roomOut', 'roomSit', 'roomUse', 'roomNote'],
  // Steps inside a room come as often as those on the street, but only the people in that room get them.
  walk(c, id, p) {
    const r = c.people[id]; const room = r && roomOf(c, r); if (!room || !Array.isArray(p)) return; const me = room.in.get(id); const h = inside(c, room.id).n / 2; const lim = (v) => r2(Math.max(-h, Math.min(h, num(v)))); if (me.seat) return;
    Object.assign(me, { x: lim(p[0]), z: lim(p[1]), f: r2(num(p[2]) % 6.2832), v: r2(Math.max(0, Math.min(6, num(p[3])))) }); me.moved = true;
  },
  steps(c) { for (const room of c.rooms.values()) { const list = []; for (const [id, p] of room.in) if (p.moved) { p.moved = false; list.push([id, p.x, p.z, p.f, p.v]); } if (list.length) tell(c, room, { t: 'in', id: room.id, p: list }); } },
  actions: {
    visit(c, r, id) {
      const biz = companyIn(id); if (biz) {
        const sh = c.shops[biz]; if (!started(sh)) return no('It is closed until somebody buys it.'); const old = c.rooms.get(id); if ((old?.in.size || 0) >= ROOM_MAX && !old.in.has(r.id)) return no('It is too full in there right now.');
        goOut(c, r); const room = comeIn(c, r, id); return { id, name: nameOf(biz, sh), ...inside(c, id).looks(), people: here(room), on: room.on, guests: guestList(room) };
      }
      const o = c.folkById(id); if (!o) return no('Nobody by that name lives here.'); const s = o.s; if (!s.house) return no(o === r ? 'You need a house first.' : 'They do not have a house to visit yet.'); const old = c.rooms.get(id); if (o !== r && (old?.in.size || 0) >= ROOM_MAX && !old.in.has(r.id)) return no('It is too full in there right now.');
      goOut(c, r); const room = comeIn(c, r, id); const pal = s.pals.find((p) => p.uid === s.pal);
      // The doorbell. Whoever is at home hears it, and so does an owner who is somewhere else in the city.
      if (o !== r && c.on.has(id)) { const bells = o.tmp.bells ||= {}; if (c.now() - (bells[r.id] || -1e9) > BELL_WAIT) { bells[r.id] = c.now(); c.send(id, { t: 'fx', type: 'doorbell', data: { id: r.id, name: r.s.player.name, home: o.tmp.room === id, go: gateOf(PLOTS.find((p) => p.id === s.house.plot)) } }); } }
      return { id, name: s.player.name, look: s.player.look, wear: s.wear, pet: s.pet, petStage: pal ? petStage(pal) : 0, ...looks(o), people: here(room), on: room.on };
    },
    roomOut(c, r) { goOut(c, r); return {}; },
    // A seat is for one person. Without a thing you stand up again, at the spot you say.
    roomSit(c, r, i, k, x, z) {
      const room = roomOf(c, r); if (!room) return no('You are not in a room.'); const me = room.in.get(r.id); const { items, n } = inside(c, room.id);
      if (i === null || i === undefined) { if (!me.seat) return {}; me.seat = null; me.x = r2(Math.max(-n / 2, Math.min(n / 2, num(x)))); me.z = r2(Math.max(-n / 2, Math.min(n / 2, num(z)))); state(c, room); return {}; }
      const it = Number.isInteger(i) && items[i]; const at = it && Number.isInteger(k) && seatAt(it, k, n); if (!at) return no('You cannot sit there.'); for (const [id, p] of room.in) if (id !== r.id && p.seat && p.seat[0] === i && p.seat[1] === k) return no('Somebody is already there.'); if (room.guests?.some((g) => g.st === 's' && g.a === i && g.b === k)) return no('A customer is sitting there.');
      Object.assign(me, { seat: [i, k], x: r2(at.x), z: r2(at.z), f: r2(at.f), v: 0 }); state(c, room); return {};
    },
    roomUse(c, r, i) {
      const room = roomOf(c, r); if (!room) return no('You are not in a room.'); const it = Number.isInteger(i) && inside(c, room.id).items[i]; const u = it && USES[it.id]; if (!u?.many && !u?.once) return no('Nothing happens.'); const t = c.now(); if (t - (r.tmp.used || 0) < 350) return no('One moment.'); r.tmp.used = t;
      if (u.many) { const k = keyOf(it); const v = ((room.on[k] || 0) + 1) % u.many; if (v) room.on[k] = v; else delete room.on[k]; } state(c, room, { used: [i, r.id] }); return {};
    },
    // Notes go to everybody else in the room. You heard your own already.
    roomNote(c, r, n) { const room = roomOf(c, r); const seat = room?.in.get(r.id).seat; const it = seat && inside(c, room.id).items[seat[0]]; const kind = it && USES[it.id].plays; if (!kind || !Number.isInteger(n) || n < 0 || n >= NOTES[kind]) return no('You need an instrument for that.'); tell(c, room, { t: 'note', id: r.id, kind, n }, r.id); return {}; },
  },
};
