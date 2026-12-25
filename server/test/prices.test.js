// The page with every price: what can be changed, what is refused, and that a change counts everywhere right away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { control, view } from '../control.js';
import { PERMS } from '../../public_html/play-online/js/net/control-rules.js';
import { GROUPS, ENTRIES, saneTune, useTune, wrongWith, earns } from '../../public_html/play-online/js/net/tune.js';
import { BIZ, BIZ_ORDER, RIDES, RANKS, ITEMS, LEVELS } from '../../public_html/play-online/js/data.js';
import { normalProfit, newShop, upgradeCost } from '../../public_html/play-online/js/net/rules.js';
import { PRIZES } from '../../public_html/play-online/js/net/park-rules.js';
import { SITE_COST } from '../../public_html/play-online/js/net/course-rules.js';
import { LOT_FEE } from '../../public_html/play-online/js/net/square-rules.js';

const OWNER = { id: 'owner', name: 'Sami', owner: true, dash: true, can: Object.keys(PERMS) };
function town(...names) {
  const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => 1.7e12 }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; }); const own = (...a) => control(c, OWNER, 'tune', a);
  return { c, r, sent, own, ok: (l) => { const x = own(l); assert.ok(x.ok, x.err); return x; }, act: (x, name, ...a) => c.act(x.id, name, a) };
}
test.afterEach(() => useTune({}));

test('every price has a normal number inside its limits, and is on the page once', () => {
  const seen = new Set(); for (const g of Object.values(GROUPS)) for (const row of g.rows) { if (row.cells) assert.equal(row.cells.length, g.heads.length, row.label); for (const e of (row.cells || [row]).filter(Boolean)) { assert.ok(!seen.has(e.key), e.key); seen.add(e.key); assert.ok(e.label && Number.isFinite(e.normal) && e.normal >= e.lo && e.normal <= e.hi, e.key); } }
  assert.equal(seen.size, Object.keys(ENTRIES).length); assert.deepEqual(wrongWith({}), []); for (const id of BIZ_ORDER) for (const level of [1, 2, 3]) assert.ok(Math.abs(earns({}, id, level) - normalProfit(id, { ...newShop(id), level })) < 1e-6, id);
});
test('every single price can be changed, counts in the game, and goes back to normal', () => {
  for (const [key, e] of Object.entries(ENTRIES)) { const n = Math.min(e.hi, Math.round((e.normal * 1.05 + 0.01) * 100) / 100); const t = useTune({ [key]: n }); assert.deepEqual(t, { [key]: n }, key); assert.equal(e.obj[e.prop], n, key); } useTune({}); for (const e of Object.values(ENTRIES)) assert.equal(e.obj[e.prop], e.normal, e.key);
});
test('a new price counts right away, is told to everybody, and is still there after a restart', () => {
  const { c, r: [a], sent, ok, act } = town('Ana'); a.s.savings = 1e6; const x = ok({ 'ride.truck': 750, 'biz.coffee.cost': 4000, 'level.2.cost': 1, 'tix.dino': 5, 'fee.lot': 10, 'fee.course': 200, 'item.bike': 236 }); assert.match(x.did, /changed 7 prices/); assert.ok(sent.some(([id, m]) => id === a.id && m.t === 'tune' && m.tune['ride.truck'] === 750));
  assert.equal(RIDES.truck.cost, 750); assert.equal(PRIZES.find((p) => p[1] === 'dino')[2], 5); assert.equal(LOT_FEE, 0.1); assert.equal(SITE_COST, 200); assert.equal(ITEMS.bike.ask[0], 76); const had = a.s.savings; assert.ok(!act(a, 'buyCompany', 'coffee').err); assert.equal(a.s.savings, had - 4000); assert.equal(upgradeCost('coffee', c.shops.coffee), 4000);
  const saved = JSON.parse(JSON.stringify(c.pack())); useTune({}); assert.equal(RIDES.truck.cost, 600); const e = new City(saved, { now: c.now }); assert.equal(RIDES.truck.cost, 750); assert.deepEqual(view(e, OWNER, 'prices').tune, c.tune); assert.match(ok({}).did, /changed 7 prices/); assert.equal(RIDES.truck.cost, 600); assert.equal(ok({}).more, 'Nothing changed.');
});
test('numbers that cannot work are refused with a reason, and nothing changes', () => {
  const { c, own } = town(); for (const [bad, why] of [[{ 'biz.coffee.wage': 1e6 }, /Corner Cafe would lose money/], [{ 'biz.bikes.top': 6, 'biz.bikes.unit': 0 }, /at least \$10/], [{ 'level.3.base': 0.01 }, /level 3/], [{ 'rank.2.at': 900 }, /Boss has to be reached/], [{ 'biz.coffee.cost': 0 }, /from \$1 to/], [{ 'fee.tired': 95 }, /0% to 90%/], [{ 'ride.truck': '5' }, /has to be/], [{ 'ride.truck': NaN }, /has to be/], [null, /Pick/], [[], /Pick/]]) assert.match(own(bad).err, why, JSON.stringify(bad)); assert.deepEqual(c.tune, {}); for (const e of Object.values(ENTRIES)) assert.equal(e.obj[e.prop], e.normal);
  assert.equal(own({ nothing: 5, __proto__: 5, constructor: 1 }).more, 'Nothing changed.');
});
test('a list from an older version is cleaned up when the city opens, and keeps what still works', () => {
  assert.deepEqual(saneTune({ 'biz.coffee.wage': 1e6, 'biz.pizza.cost': 5, 'rank.2.at': 5, 'ride.truck': 1e99, gone: 4, 'pet.pup': 'x' }), { 'biz.pizza.cost': 5, 'ride.truck': 1e9 }); assert.deepEqual(saneTune({ 'level.2.base': 0.01, 'biz.pizza.cost': 5 }), { 'biz.pizza.cost': 5 }); for (const x of [null, 5, 'x', [], undefined]) assert.deepEqual(saneTune(x), {});
});
test('the price at the counter moves along when people pay more or less, and a new company starts with one that sells', () => {
  const { c, r: [a, b], ok, act, sent } = town('Ana', 'Ben'); a.s.savings = b.s.savings = 1e6; act(a, 'buyCompany', 'coffee'); act(a, 'setPrice', 'coffee', 6); ok({ 'biz.coffee.top': 20, 'biz.pizza.top': 48 }); assert.equal(c.shops.coffee.price, 12); assert.ok(sent.some(([id, m]) => id === a.id && m.type === 'notice')); act(b, 'buyCompany', 'pizza'); assert.equal(c.shops.pizza.price, 24); ok({ 'biz.coffee.top': 5, 'biz.coffee.base': 600 }); assert.ok(c.shops.coffee.price < 5 && c.shops.coffee.price > 0); assert.equal(BIZ.pizza.start, 12); assert.equal(LEVELS[0].top, 1); assert.equal(RANKS[0].at, 0);
});
test('only somebody who may change prices sees the page and can use it', () => {
  const { c } = town(); const by = (...can) => ({ id: 'x', name: 'Eve', owner: false, dash: false, can }); assert.ok(view(c, by('money'), 'prices').tune); assert.ok(control(c, by('money'), 'tune', [{ 'ride.truck': 700 }]).ok); assert.ok(view(c, by('city', 'homes'), 'prices').err); assert.ok(control(c, by('city', 'homes'), 'tune', [{}]).err); assert.equal(RIDES.truck.cost, 700);
});
