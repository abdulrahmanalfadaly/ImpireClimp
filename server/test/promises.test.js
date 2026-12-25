// What the game says must be what the game does: rare values, moving, perks, daily goals and the weekly board.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { thingValue, emptyOffer, FINISH, valueOf } from '../../public_html/play-online/js/net/rules.js';
import { PLOTS } from '../../public_html/play-online/js/net/homes-rules.js';
import { GOALS } from '../../public_html/play-online/js/content.js';

function town(...names) {
  let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t });
  const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; }); return { c, r, sent, wait: (ms) => { t += ms; } };
}
const open = (c, r, id, wait) => { c.act(r.id, 'buySlice', [id, 6]); for (let i = 0; i < 4; i++) { wait(1000); c.act(r.id, 'fixShop', [id]); } assert.ok(c.shops[id].open); };

test('a rare thing shows about what a buyer pays for it', () => {
  const { r: [a] } = town('Omar');
  for (const finish in FINISH) { assert.equal(FINISH[finish].x, valueOf('finishes', finish)); const it = { uid: 1, type: 'drone', cond: 'used', paid: 0, stars: 3, paint: null, finish }; let sum = 0; for (let i = 0; i < 2000; i++) sum += a.buyer(it).offer; const x = sum / 2000 / thingValue(it); assert.ok(x > 0.85 && x < 1.1, `${finish} ${x}`); }
});

test('moving to a cheaper street gives most of the difference back, and going back and forth never pays', () => {
  const { c, r: [a] } = town('Omar'); const [dear] = PLOTS.filter((p) => p.price === 900); const [cheap] = PLOTS.filter((p) => p.price === 300); a.s.savings = 2000; c.act(a.id, 'buyPlot', [dear.id]); const card = a.s.savings;
  assert.ok(!c.act(a.id, 'movePlot', [cheap.id]).err); assert.equal(a.s.savings, card + 540 - 60); assert.equal(a.s.week, 0, 'moving is not work'); assert.ok(!c.act(a.id, 'movePlot', [dear.id]).err); assert.ok(a.s.savings < card);
});

test('Early bird gives a third booking', () => {
  const { r: [a] } = town('Omar'); assert.equal(a.jobLeft('delivery'), 2); a.s.perks.push('early'); assert.equal(a.jobLeft('delivery'), 3); a.s.jobs.used.delivery = 3; assert.ok(a.jobBlocked('delivery'));
});

test('Good name brings more special orders', () => {
  const { r: [a, b] } = town('Omar', 'Lina'); a.s.perks.push('name'); for (const r of [a, b]) { r.s.stats.flips = 5; r.s.best = 5000; } const days = (r) => { let n = 0; for (let i = 0; i < 300; i++) { r.s.orders = []; r.newOrders(); n += r.s.orders.length; } return n; };
  assert.equal(days(a), 300); assert.ok(days(b) < 250); a.s.orders = []; b.s.orders = []; for (let i = 0; i < 40; i++) { a.newOrders(); b.newOrders(); } assert.equal(a.s.orders.length, 3); assert.equal(b.s.orders.length, 2);
});

test('the daily goals about shops come up for shop owners, and can be done', () => {
  const { c, r: [a, b], wait, sent } = town('Omar', 'Lina'); a.s.savings = 5000; const seen = (r) => { const s = new Set(); for (let i = 0; i < 400; i++) { r.newGoals(); r.s.goals.forEach((g) => s.add(g.id)); } return s; };
  assert.ok(!seen(a).has('served') && !seen(a).has('sales')); open(c, a, 'lemon', wait); assert.ok(seen(a).has('served') && seen(a).has('sales')); assert.ok(!seen(b).has('served') && !seen(b).has('sales'), 'only for people with a shop');
  a.s.goals = [{ id: 'sales', n: GOALS.sales.n(a), done: false }]; sent.length = 0; c.trade(840); assert.ok(a.s.goals[0].done); assert.ok(sent.some(([id, m]) => id === a.id && m.t === 'me'));
});

test('selling one thing back and forth does not count for the weekly board, and work does', () => {
  const { c, r: [a, b], wait } = town('Omar', 'Lina'); a.s.cash = b.s.cash = 300; a.s.shelf.push({ uid: 901, type: 'bike', cond: 'used', paid: 50, stars: 3, paint: 'mint' });
  let [x, y] = [a, b]; for (let i = 0; i < 6; i++) { wait(3000); assert.ok(!c.act(x.id, 'list', [{ ...emptyOffer(), items: [901] }, 200]).err); assert.ok(!c.act(y.id, 'buyListed', [c.stall[0].id]).err); [x, y] = [y, x]; }
  assert.equal(a.s.week + b.s.week, 0); assert.equal(a.s.cash + b.s.cash, 600); c.act(a.id, 'buyer', [901]); c.act(a.id, 'sell', [901]); assert.ok(a.s.week > 0);
});
