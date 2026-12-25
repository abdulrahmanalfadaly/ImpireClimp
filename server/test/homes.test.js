// Houses: one owner each, gardens never copy or lose a thing, and likes count once a day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { PLOTS, gardenFits, GARDEN, homeOf, workX } from '../../public_html/play-online/js/net/homes-rules.js';
import { guestsBring } from '../../public_html/play-online/js/net/rules.js';

const town = (...names) => { let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); e.r.s.cash = 1e5; return e.r; }); return { c, r, sent, wait: (ms) => { t += ms; } }; };

test('plots do not touch each other', () => { for (const a of PLOTS) for (const b of PLOTS) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= 13 || Math.abs(a.z - b.z) >= 15, `${a.id} ${b.id}`); assert.equal(new Set(PLOTS.map((p) => p.id)).size, 20); });
test('a plot has one owner, and moving costs the difference', () => {
  const { c, r: [a, b] } = town('Ana', 'Ben'); assert.ok(c.act(a.id, 'buyPlot', ['nope']).err); assert.ok(!c.act(a.id, 'buyPlot', ['h10']).err); assert.equal(a.s.cash, 1e5 - 5000); assert.ok(c.act(b.id, 'buyPlot', ['h10']).err); assert.ok(c.act(a.id, 'buyPlot', ['h11']).err); assert.ok(!c.act(b.id, 'buyPlot', ['h30']).err); assert.equal(b.s.cash, 1e5 - 9000); assert.ok(c.act(a.id, 'movePlot', ['h30']).err); assert.ok(!c.act(a.id, 'movePlot', ['h31']).err); assert.equal(a.s.cash, 1e5 - 5000 - 4000 - 60); assert.equal(c.feeds().homes.list.length, 2);
  b.s.cash = 10; assert.ok(c.act(b.id, 'growHouse').err); assert.equal(b.s.house.size, 'cabin'); const room = a.roomSize(); c.act(a.id, 'growHouse'); assert.equal(a.s.house.size, 'family'); assert.equal(a.roomSize(), room + 1); assert.ok(c.act(a.id, 'paintHouse', [99, 0, 0]).err); assert.ok(!c.act(a.id, 'paintHouse', [1, 2, 3]).err);
});
test('a house can be sold for most of what it cost, and everything in it is kept', () => {
  const { c, r: [a] } = town('Ana'); assert.ok(c.act(a.id, 'sellHouse').err); c.act(a.id, 'buyPlot', ['h10']); c.act(a.id, 'buyFur', ['tulips']); c.act(a.id, 'garden', [{ garden: [{ id: 'tulips', x: 0, z: 0, r: 0 }], store: [] }]); assert.equal(a.s.house.garden.length, 1); const f = a.funds(); assert.equal(c.act(a.id, 'sellHouse').got, 4500); assert.equal(a.funds(), f + 4500); assert.equal(a.s.house, null); assert.deepEqual(a.s.home.store, ['tulips']); assert.equal(homeOf(a.s), 'homeless'); assert.equal(c.feeds().homes.list.length, 0);
});
test('homeless, hotel and house: what work pays, what a night costs, and what the hotel earns', () => {
  const { c, r: [a, b] } = town('Ana', 'Ben'); const night = () => { const d = c.day; while (c.day === d) c.tick(1); }; assert.equal(homeOf(b.s), 'homeless'); assert.equal(workX(b.s), 0.9); assert.match(c.act(b.id, 'hotelIn').err, /closed/); b.s.goals = a.s.goals = []; let had = b.funds(); night(); assert.ok(b.funds() >= had, 'no costs without a home');
  assert.ok(!c.act(a.id, 'buyCompany', ['hotel']).err); assert.ok(c.act(b.id, 'setFee', [50]).err); assert.ok(!c.act(a.id, 'setFee', [20]).err); had = b.funds(); assert.ok(!c.act(b.id, 'hotelIn').err); assert.equal(b.funds(), had - 20); assert.equal(workX(b.s), 1.1); assert.equal(c.profile(b).home, 'hotel'); assert.ok(c.act(b.id, 'hotelIn').err);
  night(); const l = c.shops.hotel.last; assert.equal(l.guests, 1); assert.equal(l.extra, guestsBring({ ...c.shops.hotel, perf: 1 }, 1)); assert.equal(l.fees, 20); assert.equal(b.funds(), had - 20, 'the first night was paid at the desk'); night(); assert.equal(b.funds(), had - 40); assert.equal(c.shops.hotel.last.fees, 20);
  b.s.cash = 5; b.s.savings = 0; night(); assert.equal(b.s.hotel, null, 'no money, no room'); assert.ok(b.funds() >= 5); b.s.cash = 9000; c.act(b.id, 'hotelIn'); assert.ok(!c.act(b.id, 'buyPlot', ['h10']).err); assert.equal(b.s.hotel, null); assert.equal(homeOf(b.s), 'house'); assert.equal(workX(b.s), 1); assert.ok(c.act(b.id, 'hotelIn').err); had = b.funds(); night(); assert.ok(b.funds() < had, 'a house costs money every day');
});
test('living costs never ruin somebody new', () => { const { c, r: [a] } = town('Ana'); c.act(a.id, 'buyPlot', ['h10']); a.s.cash = a.s.savings = 0; a.s.best = 0; a.topRank = () => 0; for (let d = 0; d < 60; d++) { const day = c.day; while (c.day === day) c.tick(1); } assert.ok(a.s.loan <= 100, `${a.s.loan}`); });
test('only a house has visitors and a room to decorate', () => { const { c, r: [a, b] } = town('Ana', 'Ben'); assert.ok(c.act(a.id, 'visit', [b.id]).err); c.act(b.id, 'buyPlot', ['h10']); assert.ok(!c.act(a.id, 'visit', [b.id]).err); });
test('a garden can only hold what you own, where it fits', () => {
  const { c, r: [a] } = town('Ana'); c.act(a.id, 'buyPlot', ['h00']); c.act(a.id, 'buyFur', ['tulips']); c.act(a.id, 'buyFur', ['pool']); c.act(a.id, 'buyFur', ['sofa']); const g = (garden, store) => c.act(a.id, 'garden', [{ garden, store }]);
  assert.ok(g([{ id: 'rocket', x: 0, z: 0, r: 0 }], []).bad); assert.ok(g([{ id: 'tulips', x: 0, z: 0, r: 0 }], []).bad, 'leaving things out'); assert.ok(g([{ id: 'sofa', x: 0, z: 0, r: 0 }], ['tulips', 'pool']).bad, 'a sofa stays inside'); assert.ok(g([{ id: 'tulips', x: GARDEN.path[0], z: 0, r: 0 }], ['pool', 'sofa']).bad, 'not on the path');
  assert.ok(!g([{ id: 'tulips', x: 0, z: 0, r: 0 }, { id: 'pool', x: 7, z: 1, r: 0 }], ['sofa']).bad); assert.deepEqual(a.s.home.store, ['sofa']); assert.ok(g([{ id: 'tulips', x: 8, z: 2, r: 0 }, { id: 'pool', x: 7, z: 1, r: 0 }], ['sofa']).bad, 'not on top of each other'); assert.ok(gardenFits([], { id: 'pool', x: 7, z: 0, r: 0 }));
  assert.ok(c.act(a.id, 'home', [{ ...a.s.home, items: [...a.s.home.items, { id: 'sofa', x: 3, z: 0, r: 0 }], store: [] }]).bad === undefined); c.act(a.id, 'buyFur', ['bush']); assert.ok(c.act(a.id, 'home', [{ ...a.s.home, items: [...a.s.home.items, { id: 'bush', x: 0, z: 4, r: 0 }], store: [] }]).bad, 'a bush stays outside');
  const again = new City(JSON.parse(JSON.stringify(c.pack()))); assert.equal(again.people[a.id].s.house.garden.length, 2);
});
test('likes count once a day, and pay the host only at an open house', () => {
  const { c, r: [a, b, d], wait } = town('Ana', 'Ben', 'Cy'); c.act(a.id, 'buyPlot', ['h00']); const cash = a.s.cash; assert.ok(c.act(a.id, 'likeHouse', [a.id, 0]).err); assert.ok(!c.act(b.id, 'likeHouse', [a.id, 0]).err); assert.ok(c.act(b.id, 'likeHouse', [a.id, 1]).err); assert.equal(a.s.house.likes, 1); assert.equal(a.s.cash, cash); assert.ok(c.act(d.id, 'likeHouse', [a.id, '<b>']).err);
  assert.ok(!c.act(a.id, 'openHouse').err); assert.ok(c.act(a.id, 'openHouse').err); assert.ok(!c.act(d.id, 'likeHouse', [a.id, 2]).err); assert.ok(a.s.cash > cash); wait(2e5); c.tick(0.5); assert.equal(c.open, null); assert.ok(c.act(a.id, 'openHouse').err, 'once a day'); c.day++; assert.ok(!c.act(b.id, 'likeHouse', [a.id, 1]).err);
});
test('a city saved before there were houses still opens', () => { const { c, r: [a] } = town('Ana'); const p = JSON.parse(JSON.stringify(c.pack())); delete p.people[a.id].s.house; delete p.people[a.id].liked; const d = new City(p); const r = d.people[a.id]; d.connect(r); assert.equal(r.s.house, null); assert.ok(!d.act(r.id, 'buyPlot', ['h00']).err); });

test('a hotel guest who is away keeps the old price, and hears about the new one when they are back', () => {
  let t = 1.8e12; const sent = []; const c = new City(null, { now: () => t, send: (id, m) => sent.push([id, m]) }); const [a, b] = ['Ana', 'Ben'].map((name) => { const { r } = c.enter({ code: c.code, name, look: {} }); c.connect(r); r.s.savings = 1e6; return r; }); const ok = (r, n, ...x) => { const o = c.act(r.id, n, x); assert.ok(!o.err, o.err); };
  const night = () => { const d = c.day; while (c.day === d) c.tick(1); }; ok(a, 'buyCompany', 'hotel'); ok(b, 'hotelIn'); night(); c.leave(b.id); ok(a, 'setFee', 200); let f = b.s.savings + b.s.cash; night(); assert.equal(Math.round(f - b.s.savings - b.s.cash), 15); sent.length = 0; c.connect(b); assert.ok(sent.some(([id, m]) => id === b.id && m.type === 'hotelFee' && m.data.fee === 200)); f = b.s.savings + b.s.cash; b.s.goals = []; b.s.savings = 0; b.s.cash = f = 5000; night(); assert.equal(Math.round(f - b.s.savings - b.s.cash), 200);
});
