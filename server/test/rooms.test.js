// Being in a home together: who is there, one person per seat, the doorbell, and what happens when the owner moves things.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import rooms from '../parts/rooms.js';
import { USES, NOTES, Floor, ROOM_MAX, seatAt, seatsIn, entry, spotOf } from '../../public_html/play-online/js/net/room-rules.js';
import { FURNITURE } from '../../public_html/play-online/js/content.js';

const town = (...names) => {
  let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); e.r.s.cash = 1e5; return e.r; });
  const ok = (who, n, ...a) => { const o = c.act(who.id, n, a); assert.ok(!o.err, o.err); return o; }; const err = (who, n, ...a) => { const o = c.act(who.id, n, a); assert.ok(o.err, `${n} should fail`); return o.err; }; const last = (who, t2) => sent.filter(([id, m]) => id === who.id && m.t === t2).at(-1)?.[1];
  return { c, r, sent, ok, err, last, wait: (ms) => { t += ms; } };
};
const furnish = (r, items) => { r.s.home.items = items; r.s.home.store = []; };
const SOFA = { id: 'sofa', x: 0, z: 0, r: 0 }; const PIANO = { id: 'piano', x: 3, z: 0, r: 0 }; const TV = { id: 'tv', x: 0, z: 3, r: 0 };

test('two people are in the same room, and hear about each other', () => {
  const { c, r: [a, b, d], ok, last } = town('Ana', 'Ben', 'Cy'); ok(a, 'buyPlot', 'h10'); ok(a, 'visit', a.id); const v = ok(b, 'visit', a.id); assert.equal(v.people.length, 2); assert.equal(v.comfort, a.comfort()); assert.equal(last(a, 'room').people.length, 2); assert.equal(last(d, 'room'), undefined); assert.equal(c.profile(b).in, a.id);
  rooms.walk(c, b.id, [0.5, 1, 2, 3]); rooms.steps(c); assert.deepEqual(last(a, 'in').p, [[b.id, 0.5, 1, 2, 3]]); assert.equal(last(d, 'in'), undefined); rooms.walk(c, b.id, [999, -999, 1, 99]); rooms.steps(c); const [, x, z, , sp] = last(a, 'in').p[0]; assert.ok(x <= a.roomSize() / 2 && z >= -a.roomSize() / 2 && sp <= 6); rooms.walk(c, b.id, ['x', null, NaN, {}]); rooms.walk(c, b.id, 'no'); rooms.walk(c, 'nobody', [0, 0, 0, 0]); rooms.walk(c, d.id, [0, 0, 0, 0]);
  ok(b, 'roomOut'); assert.equal(last(a, 'room').people.length, 1); assert.equal(c.profile(b).in, null); ok(b, 'visit', a.id); c.leave(b.id); assert.equal(last(a, 'room').people.length, 1); ok(a, 'roomOut'); assert.equal(c.rooms.size, 0);
});
test('the doorbell rings for the owner, not over and over, and not for themselves', () => {
  const { r: [a, b], sent, ok, wait } = town('Ana', 'Ben'); const bells = () => sent.filter(([id, m]) => id === a.id && m.type === 'doorbell'); ok(a, 'buyPlot', 'h10'); ok(a, 'visit', a.id); assert.equal(bells().length, 0); ok(b, 'visit', a.id); assert.equal(bells().length, 1); assert.equal(bells()[0][1].data.home, true); assert.equal(bells()[0][1].data.name, 'Ben'); ok(b, 'roomOut'); ok(b, 'visit', a.id); assert.equal(bells().length, 1); ok(a, 'roomOut'); ok(b, 'roomOut'); wait(3e4); ok(b, 'visit', a.id); assert.equal(bells().length, 2); assert.equal(bells()[1][1].data.home, false);
});
test('one person on each seat, and moving the sofa makes them stand up', () => {
  const { c, r: [a, b], ok, err, last } = town('Ana', 'Ben'); ok(a, 'buyPlot', 'h10'); furnish(a, [SOFA, PIANO]); err(b, 'roomSit', 0, 0); ok(a, 'visit', a.id); ok(b, 'visit', a.id); ok(a, 'roomSit', 0, 0); assert.match(err(b, 'roomSit', 0, 0), /already/); ok(b, 'roomSit', 0, 1); for (const [i, k] of [[0, 2], [9, 0], [-1, 0], ['0', 0], [0, 'x'], [0.5, 0]]) err(b, 'roomSit', i, k);
  const at = () => Object.fromEntries(last(a, 'room').people.map((p) => [p[0], p[5]])); assert.deepEqual(at(), { [a.id]: [0, 0], [b.id]: [0, 1] }); const home = a.s.home;
  assert.ok(!ok(a, 'home', { ...home, items: [PIANO, SOFA] }).bad); assert.deepEqual(at(), { [a.id]: [1, 0], [b.id]: [1, 1] }, 'the same sofa has another number now'); assert.ok(!ok(a, 'home', { ...home, items: [PIANO, { ...SOFA, z: 4 }] }).bad); assert.deepEqual(at(), { [a.id]: null, [b.id]: null }); assert.deepEqual(last(b, 'room').home.items[1], { ...SOFA, z: 4 });
  ok(b, 'roomSit', 1, 0); ok(b, 'roomSit', null, null, 0, 0); assert.equal(at()[b.id], null); assert.equal(c.rooms.get(a.id).in.get(b.id).x, 0);
});
test('the TV shows the same channel to everybody, and music only plays at an instrument', () => {
  const { c, r: [a, b], ok, err, last, wait } = town('Ana', 'Ben'); ok(a, 'buyPlot', 'h10'); furnish(a, [SOFA, PIANO, TV]); ok(a, 'visit', a.id); ok(b, 'visit', a.id); ok(b, 'roomUse', 2); assert.deepEqual(last(a, 'room').on, { 'tv/0/3': 1 }); assert.deepEqual(last(a, 'room').used, [2, b.id]); err(b, 'roomUse', 2); for (let i = 0; i < 3; i++) { wait(1000); ok(b, 'roomUse', 2); } assert.deepEqual(last(a, 'room').on, {}); wait(1000); err(b, 'roomUse', 0); err(b, 'roomUse', 50); err(b, 'roomUse', 'tv');
  err(b, 'roomNote', 1); ok(b, 'roomSit', 1, 0); ok(b, 'roomNote', 3); assert.deepEqual(last(a, 'note'), { t: 'note', id: b.id, kind: 'piano', n: 3 }); assert.equal(last(b, 'note'), undefined); for (const n of [-1, NOTES.piano, 1.5, 'x']) err(b, 'roomNote', n); wait(1000); ok(a, 'roomUse', 2); ok(a, 'home', { ...a.s.home, items: [SOFA, PIANO], store: ['tv'] }); assert.deepEqual(c.rooms.get(a.id).on, {});
});
test('a sold house sends everybody out, a full one lets nobody in, and going home from a friend leaves their room', () => {
  const { c, r, ok, err, last } = town('Ana', ...Array.from({ length: ROOM_MAX + 1 }, (_, i) => `Pal ${i}`)); const [a, b, d] = r; const late = r.at(-1); ok(a, 'buyPlot', 'h10'); ok(b, 'buyPlot', 'h11'); for (const x of r.slice(1, -1)) ok(x, 'visit', a.id); assert.match(err(late, 'visit', a.id), /full/); ok(a, 'visit', a.id); assert.equal(c.rooms.get(a.id).in.size, ROOM_MAX + 1, 'the owner always gets in');
  ok(b, 'visit', b.id); assert.ok(!c.rooms.get(a.id).in.has(b.id)); ok(a, 'sellHouse'); assert.equal(last(d, 'room').gone, true); assert.equal(c.profile(d).in, null); assert.ok(!c.rooms.has(a.id)); err(d, 'visit', a.id);
});
test('a room that grows tells everybody inside', () => { const { r: [a, b], ok, last } = town('Ana', 'Ben'); ok(a, 'buyPlot', 'h10'); ok(b, 'visit', a.id); ok(a, 'growHouse'); assert.equal(last(b, 'room').house.size, 'family'); });

test('every seat is inside its thing, and there is always a way in and around', () => {
  for (const id in USES) { assert.ok(FURNITURE[id] && !FURNITURE[id].out, id); for (let r = 0; r < 4; r++) (USES[id].seats || []).forEach((_, k) => { const it = { id, x: 4, z: 4, r }; const s = seatAt(it, k, 12); const p = spotOf(it, 12); assert.ok(Math.abs(s.x - p.x) <= p.a / 2 + 0.4 && Math.abs(s.z - p.z) <= p.b / 2 + 0.4, `${id} ${k} turned ${r}`); }); }
  assert.deepEqual(seatsIn([SOFA, TV]), [[0, 0], [0, 1]]); const wall = [{ id: 'piano', x: 0, z: 3, r: 0 }, { id: 'piano', x: 3, z: 3, r: 0 }]; const f = new Floor(wall, 8); const way = f.route(-3, -3, -3, 3); let [x, z] = [-3, -3]; assert.ok(way.length > 1); for (const [u, w] of way) { assert.ok(f.clear(x, z, u, w)); [x, z] = [u, w]; } assert.ok(Math.hypot(x + 3, z - 3) < 0.4);
  const boxed = new Floor([{ id: 'piano', x: 0, z: 4, r: 0 }, { id: 'piano', x: 3, z: 4, r: 0 }, { id: 'sofa', x: 5, z: 6, r: 1 }], 8); assert.ok(Array.isArray(boxed.route(-3, -3, 3.5, 3.5))); const full = Array.from({ length: 36 }, (_, i) => ({ id: 'plant', x: i % 6, z: Math.floor(i / 6), r: 0 })); assert.equal(entry(full, 6).length, 2); assert.deepEqual(new Floor(full, 6).route(0, 0, 1, 1).length >= 0, true);
});
