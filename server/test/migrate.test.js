// A city from before companies existed: money, houses and things stay, investments are paid back, and only the shop shares are gone.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { City } from '../city.js';
import { migrate, PLAN } from '../migrate.js';
import { started, BIZ_ORDER } from '../../public_html/play-online/js/net/rules.js';

const old = () => JSON.parse(fs.readFileSync(new URL('./old-city.json', import.meta.url)));
test('nobody loses anything but shop shares', () => {
  const was = old(); const price = was.city.market.p.foods.at(-1); const [a, b, d] = Object.values(was.people); const c = new City(old(), { now: () => 1.8e12 }); const [x, y, z] = [a, b, d].map((r) => c.people[r.id]);
  assert.equal(x.s.cash, a.s.cash); assert.ok(Math.abs(x.s.savings - (a.s.savings + a.s.market.own.foods.n * price + 300)) < 0.02, 'investments and the house they rented out are paid back'); assert.equal(y.s.cash, b.s.cash); assert.equal(y.s.savings, b.s.savings); assert.equal(y.s.loan, b.s.loan); assert.equal(z.s.cash, d.s.cash);
  assert.deepEqual(x.s.shelf, a.s.shelf); assert.deepEqual(x.s.rides, a.s.rides); assert.equal(x.s.pals.length, 1); assert.deepEqual(x.s.home.store, a.s.home.store); assert.equal(x.s.house.plot, 'h30'); assert.equal(x.s.house.size, 'family'); assert.equal(x.s.house.paid, 2400); assert.equal(y.s.house, null, 'nobody rents any more'); assert.equal(x.role, 'owner'); assert.equal(x.s.level, a.s.level); assert.equal(c.stall.length, was.city.stall.length); assert.equal(c.gifts.length, was.city.gifts.length); assert.equal(c.code, was.city.code); assert.equal(c.day, was.city.day);
  assert.ok(was.city.shifts.length > 0); assert.deepEqual(c.shifts, [], 'shifts in shops that are gone'); assert.ok(BIZ_ORDER.every((id) => !started(c.shops[id]))); assert.deepEqual(x.s.deeds, ['grown'], 'nobody has companies yet'); assert.equal(x.s.changed.back > 0, true); assert.equal(y.s.changed.back, 0); c.connect(y); assert.ok(!c.act(y.id, 'readNews', []).err); assert.equal(y.s.changed, undefined); assert.equal(Object.keys(c.crews).length, 1);
});
test('it is changed only once, and then simply saved and opened', () => { const c = new City(old()); const p = JSON.parse(JSON.stringify(c.pack())); assert.equal(p.city.plan, PLAN); assert.equal(p.city.market, undefined); const e = new City(JSON.parse(JSON.stringify(p))); for (const id in c.people) { assert.equal(e.people[id].s.savings, c.people[id].s.savings); assert.equal(e.people[id].net(), c.people[id].net()); } });
test('it plays on for days', () => { let t = 1.8e12; const c = new City(old(), { now: () => t }); for (const r of Object.values(c.people)) c.connect(r); const [a] = Object.values(c.people); assert.ok(!c.act(a.id, 'buyCompany', ['coffee']).err); for (let i = 0; i < 480 * 4; i++) { t += 1000; c.tick(1); } for (const r of Object.values(c.people)) { assert.ok(Number.isFinite(r.net())); r.newGoals(); r.pack(); } assert.ok(c.shops.coffee.last.profit > 0); });
test('it works on an almost empty old city too', () => { assert.ok(new City({ v: 1, city: { name: 'X', code: 'ABCDEF' }, people: {} })); assert.ok(migrate({ city: {}, people: {} })); });
