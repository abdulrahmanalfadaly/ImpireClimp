// Houses: one owner each, gardens never copy or lose a thing, and likes count once a day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { PLOTS, gardenFits, GARDEN } from '../../public_html/play-online/js/net/homes-rules.js';

const town = (...names) => { let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); e.r.s.cash = 1e5; return e.r; }); return { c, r, sent, wait: (ms) => { t += ms; } }; };

test('plots do not touch each other', () => { for (const a of PLOTS) for (const b of PLOTS) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= 13 || Math.abs(a.z - b.z) >= 15, `${a.id} ${b.id}`); assert.equal(new Set(PLOTS.map((p) => p.id)).size, 20); });
test('a plot has one owner, and moving costs the difference', () => {
  const { c, r: [a, b] } = town('Ana', 'Ben'); assert.ok(c.act(a.id, 'buyPlot', ['nope']).err); assert.ok(!c.act(a.id, 'buyPlot', ['h10']).err); assert.equal(a.s.cash, 1e5 - 300); assert.ok(c.act(b.id, 'buyPlot', ['h10']).err); assert.ok(c.act(a.id, 'buyPlot', ['h11']).err); assert.ok(!c.act(b.id, 'buyPlot', ['h30']).err); assert.ok(c.act(a.id, 'movePlot', ['h30']).err); assert.ok(!c.act(a.id, 'movePlot', ['h31']).err); assert.equal(a.s.cash, 1e5 - 300 - 660); assert.equal(c.feeds().homes.list.length, 2);
  b.s.cash = 10; assert.ok(c.act(b.id, 'growHouse').err); assert.equal(b.s.house.size, 'cabin'); const room = a.roomSize(); c.act(a.id, 'growHouse'); assert.equal(a.s.house.size, 'family'); assert.equal(a.roomSize(), room + 1); assert.ok(c.act(a.id, 'paintHouse', [99, 0, 0]).err); assert.ok(!c.act(a.id, 'paintHouse', [1, 2, 3]).err);
});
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
test('a city saved before there were houses still opens', () => { const { c, r: [a] } = town('Ana'); const p = JSON.parse(JSON.stringify(c.pack())); delete p.people[a.id].s.house; delete p.people[a.id].liked; p.people[a.id].s.step = 8; const d = new City(p); const r = d.people[a.id]; d.connect(r); assert.equal(r.s.house, null); assert.equal(r.step().spot, 'homes'); assert.ok(!d.act(r.id, 'buyPlot', ['h00']).err); assert.equal(r.step().spot, 'square'); });
