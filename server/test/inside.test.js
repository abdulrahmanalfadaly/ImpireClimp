// Companies you can walk into: who may decorate, what a menu brings, and the customers everybody sees.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { control } from '../control.js';
import { crowd } from '../parts/inside.js';
import { PERMS } from '../../public_html/play-online/js/net/control-rules.js';
import { BIZ, BIZ_ORDER, demand, normalProfit } from '../../public_html/play-online/js/net/rules.js';
import { WEATHER } from '../../public_html/play-online/js/data.js';
import { FURNITURE } from '../../public_html/play-online/js/content.js';
import { Floor, seatAt, seatsIn, entry } from '../../public_html/play-online/js/net/room-rules.js';
import { INSIDE, GUESTS, QUEUE, MENU, SELLS, SELL_IDS, THINGS_MAX, roomFor, companyIn, fixed, fitsInside, forCompany, startItems, itemsOf, menuOf, menuBrings, bestMenu, queueAt } from '../../public_html/play-online/js/net/inside-rules.js';

const town = (...names) => {
  let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); e.r.s.cash = 5e6; return e.r; });
  const ok = (who, n, ...a) => { const o = c.act(who.id, n, a); assert.ok(!o.err, o.err); return o; }; const err = (who, n, ...a) => { const o = c.act(who.id, n, a); assert.ok(o.err, `${n} should fail`); return o.err; }; const last = (who, t2) => sent.filter(([id, m]) => id === who.id && m.t === t2).at(-1)?.[1];
  return { c, r, sent, ok, err, last, run: (s) => { for (let i = 0; i < s * 2; i++) { t += 500; c.tick(0.5); } } };
};
const OWNER = { id: 'owner', name: 'Sami', owner: true, dash: true, can: Object.keys(PERMS) };
const CAFE = roomFor('coffee'); const same = (a, b) => assert.deepEqual([...a].sort(), [...b].sort());

test('every company starts with a room that fits at every level, and people can reach the till and every seat', () => {
  for (const id of BIZ_ORDER) for (const level of [1, 2, 3]) {
    const items = startItems(id); for (const it of items) assert.ok(fitsInside(id, level, items, it, it), `${id} at level ${level}: ${it.id} at ${it.x}, ${it.z}`); const f = new Floor(items, INSIDE, fixed(id, level)); const [x, z] = entry(items, INSIDE, [], fixed(id, level)); assert.ok(f.free(x, z));
    for (let i = 0; i < QUEUE; i++) { const q = queueAt(id, i); assert.ok(f.free(q.x, q.z), `${id}: place ${i} in the queue`); const way = f.route(x, z, q.x, q.z).at(-1); assert.ok(Math.hypot(way[0] - q.x, way[1] - q.z) < 0.1, `${id} at level ${level}: the way to the till`); }
    const seats = seatsIn(items); assert.ok(seats.length >= 6, `${id} has ${seats.length} seats`); for (const [i, k] of seats) { const s = seatAt(items[i], k, INSIDE); const way = f.route(x, z, s.x, s.z).at(-1); assert.ok(way && Math.hypot(way[0] - s.x, way[1] - s.z) < 1.6, `${id} at level ${level}: seat ${k} of ${items[i].id} at ${items[i].x}, ${items[i].z}`); }
  }
});
test('six things to sell in every company, one for each weather, and a menu is worth at most ten percent', () => {
  for (const id of BIZ_ORDER) { assert.equal(SELLS[id].length, 6); for (const w in WEATHER) { assert.equal(SELLS[id].filter((s) => s.best === w).length, 1, `${id} in ${w}`); assert.equal(menuBrings(id, bestMenu(id, w), w), MENU.best + 2 * MENU.daily); assert.equal(menuBrings(id, null, w), 0); for (const s of SELLS[id]) assert.ok(menuBrings(id, [s.id], w) >= 0); } } assert.equal(MENU.best + 2 * MENU.daily, 10); assert.equal(new Set(SELL_IDS).size, SELL_IDS.length);
});
test('only the boss chooses what is sold, and it brings customers without changing what a normal day is', () => {
  const { c, r: [a, b], ok, err } = town('Ana', 'Ben'); err(a, 'setMenu', 'coffee', ['coffee', 'cake', 'lemon']); ok(a, 'buyCompany', 'coffee'); const sh = c.shops.coffee; const normal = normalProfit('coffee', sh); const was = demand('coffee', sh, { weather: 'hot' }); assert.equal(sh.menu, null); assert.deepEqual(menuOf('coffee', sh), ['coffee', 'cake', 'cocoa']);
  err(b, 'setMenu', 'coffee', ['coffee', 'cake', 'lemon']); for (const m of [null, [], ['coffee', 'cake'], ['coffee', 'coffee', 'cake'], ['coffee', 'cake', 'teddy'], 'coffee', [1, 2, 3], ['coffee', 'cake', 'lemon', 'cocoa']]) err(a, 'setMenu', 'coffee', m);
  ok(a, 'setMenu', 'coffee', ['coffee', 'cake', 'lemon']); assert.ok(Math.abs(demand('coffee', sh, { weather: 'hot' }) / was - 1.1) < 1e-9); assert.ok(Math.abs(demand('coffee', sh, { weather: 'rain' }) / demand('coffee', { ...sh, menu: null }, { weather: 'rain' }) - 1.04) < 1e-9); assert.equal(normalProfit('coffee', sh), normal); assert.deepEqual(c.view().shops.coffee.menu, sh.menu); assert.equal(c.view().shops.coffee.items, undefined);
});
test('two people are in the same company and see the same customers', () => {
  const { c, r: [a, b], ok, err, last, run } = town('Ana', 'Ben'); err(b, 'visit', CAFE); err(b, 'visit', 'co:nothing'); err(b, 'visit', 'co:constructor'); ok(a, 'buyCompany', 'coffee'); const v = ok(b, 'visit', CAFE); assert.equal(v.company, 'coffee'); assert.equal(v.guests.length > 0, true); ok(a, 'visit', CAFE); assert.equal(last(b, 'room').people.length, 2); assert.equal(c.profile(b).in, CAFE);
  let most = 0; let kinds = ''; for (let i = 0; i < 200; i++) { run(1); const g = last(a, 'room').guests; if (!g) continue; const room = c.rooms.get(CAFE); most = Math.max(most, g.length); kinds += g.map((x) => x[2]).join(''); const seats = room.guests.filter((x) => x.st === 's').map((x) => `${x.a},${x.b}`); assert.equal(new Set(seats).size, seats.length, 'one customer on each seat'); const q = room.guests.filter((x) => x.st === 'q').map((x) => x.a).sort(); assert.deepEqual(q, q.map((_, k) => k), 'no gaps in the queue'); assert.ok(q.length <= QUEUE); assert.ok(room.guests.filter((x) => x.st !== 'o').length <= GUESTS); for (const x of room.guests) if (x.has) assert.ok(menuOf('coffee', c.shops.coffee).includes(x.has)); }
  assert.ok(most > 1); for (const k of 'qso') assert.ok(kinds.includes(k), `somebody should be ${k}`); assert.deepEqual(last(a, 'room').guests, last(b, 'room').guests); ok(a, 'roomOut'); ok(b, 'roomOut'); assert.equal(c.rooms.size, 0);
});
test('a customer and a player never sit on the same chair', () => {
  const { c, r: [a, b], ok, err, run } = town('Ana', 'Ben'); ok(a, 'buyCompany', 'coffee'); ok(a, 'visit', CAFE); ok(b, 'visit', CAFE); const room = c.rooms.get(CAFE); room.guests = [{ n: 1, look: 0, st: 's', a: 0, b: 0, t: 1e15 }]; assert.match(err(b, 'roomSit', 0, 0), /customer/); ok(b, 'roomSit', 0, 1); for (let i = 0; i < 150; i++) { run(1); assert.ok(!room.guests.some((g) => g.st === 's' && g.a === 0 && g.b === 1)); }
});
test('the boss decorates, everybody inside sees it, and nothing can be made up', () => {
  const { c, r: [a, b], ok, err, last } = town('Ana', 'Ben'); ok(a, 'buyCompany', 'coffee'); ok(a, 'visit', CAFE); ok(b, 'visit', CAFE); const sh = c.shops.coffee; const start = startItems('coffee'); err(b, 'arrange', 'coffee', { items: start, store: [] }); err(b, 'buyInside', 'coffee', 'plant'); const bad = (h) => assert.ok(ok(a, 'arrange', 'coffee', h).bad);
  c.rooms.get(CAFE).guests = []; ok(b, 'roomSit', 1, 0); const moved = start.map((i, k) => (k === 1 ? { ...i, z: 7 } : i)); assert.ok(!ok(a, 'arrange', 'coffee', { items: moved, store: [] }).bad); assert.deepEqual(last(b, 'room').items, moved); assert.equal(last(b, 'room').people.find((p) => p[0] === b.id)[5], null, 'the table moved away, so they stand');
  bad({ items: [...moved, { id: 'statue', x: 6, z: 6, r: 0 }], store: [] }); bad({ items: moved, store: ['statue'] }); bad({ items: moved.slice(1), store: [] }); bad({ items: moved.map((i) => ({ ...i, x: 0, z: 0 })), store: [] }); bad(null); bad({ items: [null], store: [] }); assert.deepEqual(sh.items, moved); assert.ok(!ok(a, 'arrange', 'coffee', { items: moved.slice(1), store: ['guests'] }).bad); assert.deepEqual(sh.store, ['guests']);
  const cash = a.funds(); ok(a, 'buyInside', 'coffee', 'jukebox'); assert.equal(Math.round(cash - a.funds()), FURNITURE.jukebox.cost); same(sh.store, ['guests', 'jukebox']); for (const x of ['bed', 'mattress', 'tulips', 'teddy', 'dino', 'nothing', null]) err(a, 'buyInside', 'coffee', x); err(a, 'buyFur', 'guests'); assert.equal(forCompany('hay'), true); sh.store = Array(THINGS_MAX).fill('plant'); assert.match(err(a, 'buyInside', 'coffee', 'plant'), /most/);
});
test('an upgrade that needs the place puts things away, and selling the company sends everybody out', () => {
  const { c, r: [a, b], ok, last } = town('Ana', 'Ben'); ok(a, 'buyCompany', 'coffee'); ok(a, 'sellCompany', 'coffee'); ok(a, 'buyCompany', 'pizza'); const room = roomFor('pizza'); ok(b, 'visit', room); const sh = c.shops.pizza; const items = startItems('pizza'); items.find((i) => i.x === 11).z = 4; sh.items = items; sh.level = 2; sh.up = { cost: 1, left: 1 }; ok(a, 'payUpgrade', 'pizza', 1); assert.equal(sh.level, 3); assert.deepEqual(sh.store, ['plant']); assert.equal(last(b, 'room').items.length, items.length - 1);
  ok(a, 'sellCompany', 'pizza'); assert.equal(last(b, 'room').gone, true); assert.equal(c.profile(b).in, null); assert.equal(c.shops.pizza.items, null);
});
test('a saved city keeps its rooms, and what is broken in it is put right', () => {
  const { c, r: [a], ok } = town('Ana'); ok(a, 'buyCompany', 'coffee'); ok(a, 'buyInside', 'coffee', 'lamp'); ok(a, 'setMenu', 'coffee', ['coffee', 'cake', 'lemon']); const moved = startItems('coffee').map((i, k) => (k === 1 ? { ...i, z: 7 } : i)); ok(a, 'arrange', 'coffee', { items: moved, store: ['lamp'] }); const d = JSON.parse(JSON.stringify(c.pack())); const again = (x) => new City(x, { send() {}, now: () => 1.7e12 }).shops.coffee; const s = again(structuredClone(d)); assert.deepEqual([s.items, s.store, s.menu], [moved, ['lamp'], ['coffee', 'cake', 'lemon']]);
  const w = structuredClone(d); w.city.shops.coffee.items = [{ id: 'nothing' }, null, { id: 'plant', x: 0, z: 0 }, { id: 'plant', x: 5, z: 5 }]; w.city.shops.coffee.menu = ['gold']; w.city.shops.coffee.store = 'x'; const q = again(w); assert.deepEqual([q.items, q.store, q.menu], [[{ id: 'plant', x: 5, z: 5, r: 0 }], ['plant'], null]); const o = structuredClone(d); for (const k of ['items', 'store', 'menu']) delete o.city.shops.coffee[k]; const p = again(o); assert.equal(itemsOf('coffee', p).length, startItems('coffee').length);
});
test('more is sold, more people are inside', () => { const { c, r: [a], ok } = town('Ana'); ok(a, 'buyCompany', 'coffee'); const sh = c.shops.coffee; sh.price = 1; const many = crowd(c, 'coffee'); sh.price = BIZ.coffee.top; assert.equal(crowd(c, 'coffee'), 0); sh.price = 5; const some = crowd(c, 'coffee'); assert.ok(some > 0 && some < many); assert.equal(companyIn('co:coffee'), 'coffee'); });

test('a level from the dashboard puts away what stands in the way, and the boss can go on decorating', () => {
  const { c, r: [a, b], ok, last } = town('Ana', 'Ben'); ok(a, 'buyCompany', 'coffee'); ok(a, 'sellCompany', 'coffee'); ok(a, 'buyCompany', 'pizza'); const room = roomFor('pizza'); ok(b, 'visit', room); const sh = c.shops.pizza; const items = startItems('pizza'); items.find((i) => i.x === 11).z = 4; sh.items = items; const up = control(c, OWNER, 'shopLevel', ['pizza', 3]); assert.ok(up.ok, up.err);
  assert.deepEqual(sh.store, ['plant']); assert.equal(last(b, 'room').items.length, items.length - 1); assert.deepEqual(ok(a, 'arrange', 'pizza', { items: sh.items, store: sh.store }), {});
});
