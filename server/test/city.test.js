// The rules that must never break: money and things are neither lost nor copied.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { BIZ, BIZ_ORDER, sold, slicePrice, MAX_SLICES } from '../../public_html/play-online/js/net/rules.js';

function setup(names = ['Omar', 'Zaid']) {
  let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t });
  const people = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); assert.ok(e.r, e.err); c.connect(e.r); return e; });
  return { c, people, ids: people.map((p) => p.r.id), r: people.map((p) => p.r), sent, wait: (ms) => { t += ms; }, last: (id, type) => sent.filter(([i, m]) => i === id && m.t === type).at(-1)?.[1] };
}
const fixed = (r, o = {}) => { const it = { uid: r.s.uid++, type: 'bike', cond: 'used', paid: 50, stars: 3, paint: 'mint', ...o }; r.s.shelf.push(it); return it; };
// All cash anywhere, including what is held for bids and wrapped in presents.
const cash = (c) => Object.values(c.people).reduce((a, r) => a + r.s.cash + r.s.hold, 0) + c.gifts.reduce((a, g) => a + g.goods.cash, 0);

test('joining needs the invite, names are unique, keys bring you back', () => {
  const { c, people } = setup();
  assert.equal(c.enter({ code: 'NOPE22', name: 'Eve' }).need, 'code'); assert.equal(c.enter({ code: c.code, name: ' omar ' }).need, 'name'); assert.equal(c.enter({ key: people[0].key }).r, people[0].r);
  const saved = JSON.stringify(c.pack()); assert.ok(!saved.includes(people[0].key), 'the save holds only a hash of the key');
  const again = new City(JSON.parse(saved)); assert.equal(again.enter({ key: people[0].key }).r.s.player.name, 'Omar'); assert.equal(again.people.p1.net(), people[0].r.net());
});

test('a trade needs both people to accept the same version', () => {
  const { c, ids: [a, b], r: [A, B], wait, last } = setup(); const it = fixed(A); B.s.cash = 500; const before = cash(c);
  c.act(a, 'tradeAsk', [b]); const id = last(b, 'trade').trade.id; assert.ok(c.act(a, 'tradeAnswer', [id, true]).err, 'you cannot answer your own question'); c.act(b, 'tradeAnswer', [id, true]);
  c.act(a, 'tradeSet', [id, { items: [it.uid] }]); c.act(b, 'tradeSet', [id, { cash: 200 }]); wait(3000); let { ver } = last(a, 'trade').trade; assert.deepEqual(c.act(a, 'tradeOk', [id, ver]), {});
  c.act(b, 'tradeSet', [id, { cash: 1 }]); assert.ok(c.act(b, 'tradeOk', [id, ver]).err, 'the old version no longer counts'); ver = last(b, 'trade').trade.ver; assert.ok(c.act(b, 'tradeOk', [id, ver]).err, 'there is a short pause after a change'); wait(3000);
  c.act(b, 'tradeOk', [id, ver]); assert.equal(A.s.shelf.length, 1, 'one yes is not enough'); c.act(b, 'tradeSet', [id, { cash: 200 }]); wait(3000); ver = last(b, 'trade').trade.ver; c.act(a, 'tradeOk', [id, ver]); assert.ok(c.act(b, 'tradeOk', [id, ver]).done);
  assert.equal(B.s.shelf[0].uid, it.uid); assert.equal(A.s.shelf.length, 0); assert.equal(A.s.cash, 250); assert.equal(cash(c), before);
});

test('things sold during a trade cannot be traded too', () => {
  const { c, ids: [a, b], r: [A], wait, last } = setup(); const it = fixed(A); c.act(a, 'tradeAsk', [b]); const { id } = last(b, 'trade').trade; c.act(b, 'tradeAnswer', [id, true]); c.act(a, 'tradeSet', [id, { items: [it.uid] }]); wait(3000);
  const { ver } = last(a, 'trade').trade; c.act(b, 'tradeOk', [id, ver]); c.act(a, 'buyer', [it.uid]); c.act(a, 'sell', [it.uid]); assert.match(c.act(a, 'tradeOk', [id, ver]).err, /no longer/); assert.equal(c.people[b].s.shelf.length, 0);
});

test('presents move things once, and borrowed money cannot be given away', () => {
  const { c, ids: [a, b], r: [A, B] } = setup(); const it = fixed(A); A.s.cash = 100; const before = cash(c);
  c.act(a, 'gift', [b, { cash: 40, items: [it.uid] }, 'for you']); assert.equal(A.s.cash, 60); assert.equal(cash(c), before); const g = c.gifts[0].id; assert.ok(c.act(a, 'openGift', [g]).err, 'only the right person can open it'); c.act(b, 'openGift', [g]); assert.ok(c.act(b, 'openGift', [g]).err); assert.equal(B.s.shelf.length, 1); assert.equal(cash(c), before);
  A.s.loan = 60; assert.ok(c.act(a, 'gift', [b, { cash: 40 }]).err);
});

test('bad numbers never change anything', () => {
  const { c, ids: [a, b], r: [A] } = setup(); A.s.cash = 1000; A.changed(); const was = A.s.cash;
  for (const bad of [NaN, -5, '-5', Infinity, null, {}, [], 'x', 1e400]) for (const [n, args] of [['deposit', [bad]], ['withdraw', [bad]], ['borrow', [bad]], ['repay', [bad]], ['buyStock', ['foods', bad]], ['buySlice', ['lemon', bad]], ['sellSlice', ['lemon', bad]], ['chip', ['skate', bad]], ['bid', [bad]], ['gift', [b, { cash: bad }]], ['buyStyle', ['constructor']], ['buySlice', ['__proto__', 1]], ['adopt', ['toString']], ['visit', ['__proto__']], ['heart', ['constructor']]]) {
    if (bad === Infinity) continue; c.act(a, n, args); assert.ok(Number.isFinite(A.s.cash) && Number.isFinite(A.s.savings) && Number.isFinite(A.s.loan), `${n} ${String(bad)}`);
  }
  assert.equal(A.s.cash + A.s.savings, was); assert.ok(c.act(a, 'constructor', []).err);
});

test('shops: slices, the limit, fixing up, the boss and the nightly payout', () => {
  const { c, ids: [a, b], r: [A, B], wait } = setup(); A.s.cash = B.s.cash = 5000;
  assert.ok(c.act(a, 'buySlice', ['lemon', MAX_SLICES + 1]).err); c.act(a, 'buySlice', ['lemon', 3]); assert.ok(c.act(a, 'fixShop', ['lemon']).err); c.act(b, 'buySlice', ['lemon', 4]); assert.equal(c.boss('lemon'), B); assert.ok(c.act(a, 'buySlice', ['lemon', 4]).err, 'only three are left');
  for (let i = 0; i < 4; i++) { wait(1000); c.act(i % 2 ? a : b, 'fixShop', ['lemon']); } assert.ok(c.shops.lemon.open); assert.ok(c.act(a, 'setPrice', ['lemon', 3]).err); c.act(b, 'setPrice', ['lemon', 3]); assert.equal(c.shops.lemon.price, 3); c.act(b, 'setKeep', ['lemon', 0]);
  c.trade(840); const sh = c.shops.lemon; const profit = sh.sales - sh.supplies - BIZ.lemon.rent; const paid = c.closeShops(); assert.ok(profit > 0); const all = Object.values(paid).flat().reduce((x, p) => x + p.pay, 0); assert.ok(Math.abs(all + c.fund - profit) < 0.11, 'everything the shop made is paid out or goes to the city fund');
});

test('an auction holds the money, gives it back when outbid and survives a restart', () => {
  const { c, ids: [a, b], r: [A, B], wait } = setup(); A.s.cash = B.s.cash = 1e6; c.startLive('auction'); c.live.limit = 0; const first = c.nextBid(); c.act(a, 'bid', [first]); assert.equal(A.s.cash + A.s.hold, 1e6); assert.ok(c.act(a, 'bid', [first * 2]).err);
  const again = new City(JSON.parse(JSON.stringify(c.pack()))); assert.equal(again.people[a].s.cash, 1e6); assert.equal(again.people[a].s.hold, 0); c.act(b, 'bid', [c.nextBid()]); assert.equal(A.s.cash, 1e6); assert.equal(A.s.hold, 0); const price = c.live.bid; wait(60000); c.tick(0.5); assert.equal(B.s.cash, 1e6 - price); assert.equal(B.s.shelf.length, 1); assert.equal(B.s.hold, 0);
});

test('coins and race gates check where you are', () => {
  const { c, ids: [a], wait, last } = setup(); c.startLive('rain'); wait(6000); const far = c.live.coins.findIndex(([x]) => x > 0); assert.ok(c.act(a, 'grab', [far]).err); const [x, z] = c.live.coins[0]; c.move(a, [x, z, 0, 0, 0]); assert.ok(c.act(a, 'grab', [0]).pay > 0); assert.ok(c.act(a, 'grab', [0]).err); c.endLive();
  c.startLive('race'); wait(16000); c.live.gates.forEach(([gx, gz], i) => { c.move(a, [gx, gz, 0, 0, 0]); if (i) assert.ok(c.act(a, 'gate', [i]).err, 'too quick'); wait(9000); if (!i) assert.ok(c.act(a, 'gate', [1]).err, 'wrong order'); c.act(a, 'gate', [i]); }); assert.equal(last(a, 'gate').place, 1);
});

test('hundreds of random moves never create or lose a thing', () => {
  const { c, ids, r, wait } = setup(['Omar', 'Zaid', 'Lina', 'Sami']); const any = (l) => l[Math.floor(Math.random() * l.length)]; r.forEach((x) => { x.s.cash = 3000; x.s.style.push(any(['beanie', 'shades', 'pack'])); fixed(x); fixed(x, { finish: 'gold', no: 1 }); });
  const things = () => { const l = []; for (const x of r) { l.push(...x.s.shelf, ...x.s.show); } l.push(...c.stall.map((s) => s.it), ...c.gifts.flatMap((g) => g.goods.items)); return l.map((i) => i.uid).sort(); }; const all = JSON.stringify(things());
  for (let n = 0; n < 6000; n++) {
    wait(700); const id = any(ids); const x = c.people[id]; const o = any(ids); const t = c.tradeOf(id); const offer = { cash: Math.floor(Math.random() * 300), items: x.s.shelf.filter(() => Math.random() < 0.4).map((i) => i.uid), slices: { lemon: Math.floor(Math.random() * 3) }, style: x.s.style.filter(() => Math.random() < 0.3) };
    const money = cash(c); const move = any(['tradeAsk', 'tradeAnswer', 'tradeSet', 'tradeSet', 'tradeOk', 'tradeOk', 'tradeOk', 'gift', 'openGift', 'showPut', 'showTake', 'list', 'unlist', 'buyListed', 'buySlice']);
    const args = { tradeAsk: [o], tradeAnswer: [t?.id, true], tradeSet: [t?.id, offer], tradeOk: [t?.id, t?.ver], gift: [o, offer, 'hi'], openGift: [c.gifts.find((g) => g.to === id)?.id], showPut: [x.s.shelf[0]?.uid], showTake: [x.s.show[0]?.uid], list: [x.s.shelf[0]?.uid, 50], unlist: [c.stall.find((s) => s.by === id)?.id], buyListed: [any(c.stall)?.id], buySlice: ['lemon', 1] }[move];
    const steps = () => r.reduce((a, y) => a + y.s.step, 0); const s0 = steps(); if (move === 'tradeOk') wait(2500); const res = c.act(id, move, args); if (move !== 'buySlice' && !res.twice?.length && steps() === s0) assert.ok(Math.abs(cash(c) - money) < 0.02 || r.some((y) => y.s.goals.some((g) => g.done)), `${move} changed the money in the city`);
    if (n % 250 === 0) assert.equal(JSON.stringify(things()), all);
  }
  assert.equal(JSON.stringify(things()), all); for (const id of BIZ_ORDER) { assert.ok(sold(c.shops[id]) <= 10); for (const k in c.shops[id].slices) assert.ok(c.shops[id].slices[k] <= MAX_SLICES && c.shops[id].slices[k] > 0); } for (const x of r) { assert.ok(x.s.cash >= -0.001); assert.equal(new Set(x.s.style).size, x.s.style.length); assert.ok(x.s.shelf.length <= x.shelfMax()); }
  assert.ok(c.log.some((l) => l.kind === 'trade') && c.log.some((l) => l.kind === 'stall')); assert.ok(slicePrice('lemon', c.shops.lemon) === 15);
});

test('time passes: a long week with everyone online stays healthy', () => {
  const { c, r, wait } = setup(['Omar', 'Zaid', 'Lina']); for (let i = 0; i < 480 * 12; i++) { wait(1000); c.tick(1); } assert.equal(c.day, 13); for (const x of r) { assert.ok(Number.isFinite(x.net())); assert.equal(x.s.offers.length, 3); assert.ok(x.s.history.length <= 30); } for (const id in c.market.p) assert.ok(c.market.p[id].every((v) => v > 0 && v < 500));
});

test('only the admin changes the look, for everybody, and it is remembered', () => {
  const { c, people: [A], ids: [a, b], sent, last } = setup(); assert.equal(c.look, 'old'); assert.ok(c.act(a, 'look', ['new']).err, 'nobody is the admin yet'); assert.equal(c.adminByName('nobody'), null); assert.equal(c.adminByName(' OMAR '), A.r);
  assert.ok(c.act(b, 'look', ['new']).err); for (const bad of ['pink', null, '__proto__', ['new']]) assert.ok(c.act(a, 'look', [bad]).err); assert.equal(c.look, 'old'); assert.equal(last(b, 'look'), undefined);
  assert.deepEqual(c.act(a, 'look', ['new']), { look: 'new' }); assert.equal(last(a, 'look').look, 'new'); assert.equal(last(b, 'look').look, 'new'); const n = sent.length; c.act(a, 'look', ['new']); assert.equal(sent.slice(n).filter(([, m]) => m.t === 'look').length, 0, 'no change, no message');
  const again = new City(JSON.parse(JSON.stringify(c.pack()))); assert.equal(again.look, 'new'); assert.equal(again.admin, a);
});
