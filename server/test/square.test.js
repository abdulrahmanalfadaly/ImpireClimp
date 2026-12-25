// Market Square: stands, auctions between players, the museum and the gift shop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { PETS } from '../../public_html/play-online/js/content.js';
import { nextBid, STANDS, LOT_FEE } from '../../public_html/play-online/js/net/square-rules.js';
import { inWords } from '../../public_html/play-online/js/net/rules.js';

function setup(names = ['Omar', 'Zaid', 'Lina'], data = null) {
  let t = 1.7e12; const sent = []; const c = new City(data, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); e.r.s.cash = 1000; return e.r; });
  return { c, r, ids: r.map((x) => x.id), wait: (ms) => { t += ms; }, run: (s) => { for (let i = 0; i < s * 2; i++) { t += 500; c.tick(0.5); } }, fx: (id, type) => sent.filter(([i, m]) => i === id && m.t === 'fx' && m.type === type).map(([, m]) => m.data) };
}
const thing = (r, o = {}) => { const it = { uid: ++r.s.uid, type: 'bike', cond: 'solid', paid: 0, stars: 3, paint: 'mint', ...o }; r.s.shelf.push(it); return it; };
const money = (c) => Object.values(c.people).reduce((a, r) => a + r.s.cash + r.s.savings + r.s.hold, 0) + c.fund;

test('stands: one each, nobody takes yours, and it makes room for more', () => {
  const { c, r: [A, B], ids: [a, b] } = setup(); assert.ok(c.act(a, 'takeStand', [99, 'x', 0]).err); assert.ok(c.act(a, 'takeStand', ['0', 'x', 0]).err); assert.deepEqual(c.act(a, 'takeStand', [0, 'Best bikes\nin town', 2]), {}); assert.equal(A.s.stand.words, 'Best bikes in town'); assert.ok(c.act(b, 'takeStand', [0, '', 0]).err); c.act(a, 'takeStand', [1, '', 77]); assert.equal(A.s.stand.spot, 1); c.act(b, 'takeStand', [0, '', 0]); assert.equal(c.feeds().square.stands.length, 2);
  A.s.perks = ['shelf']; for (let i = 0; i < 6; i++) { const it = thing(A); assert.ok(c.act(a, 'list', [it.uid, 5]).price); } assert.equal(c.stall.length, 6); for (let i = 0; i < 4; i++) c.act(b, 'list', [thing(B).uid, 5]); c.act(b, 'leaveStand', []); assert.ok(c.act(b, 'list', [thing(B).uid, 5]).err); assert.ok(STANDS.length >= 12);
});

test('the market takes pets, outfits and bundles, and old listings still work', () => {
  const { c, r: [A, B], ids: [a, b] } = setup(); A.s.style.push('beanie'); const { pet } = c.act(a, 'adopt', [Object.keys(PETS)[0]]); assert.ok(pet, 'has a pet'); const it = thing(A);
  c.act(a, 'list', [{ items: [it.uid], pets: [pet.uid], style: ['beanie'], cash: 500, shares: { coffee: 1 } }, 60]); assert.equal(A.s.pals.length, 0); assert.equal(A.s.shelf.length, 0); const l = c.stall[0]; assert.equal(l.goods.cash, 0); assert.equal(l.price, 60); const before = money(c); assert.ok(c.act(b, 'buyListed', [l.id]).what); assert.ok(Math.abs(money(c) - before) < 0.01); assert.equal(B.s.pals[0].uid, pet.uid); assert.ok(B.s.style.includes('beanie')); assert.equal(B.s.shelf[0].paid, 60);
  A.s.style.push('beanie'); c.act(a, 'list', [{ style: ['beanie'] }, 5]); const { cash } = B.s; assert.ok(c.act(b, 'buyListed', [c.stall[0].id]).err, 'you already have one'); assert.equal(B.s.cash, cash);
  const old = JSON.parse(JSON.stringify(c.pack())); old.city.stall = [{ id: 's900', by: a, name: 'Omar', it: { uid: 5, type: 'bike', cond: 'solid', stars: 2, paid: 1 }, price: 9 }]; delete old.city.lots; for (const k in old.people) { delete old.people[k].s.lent; delete old.people[k].s.stand; } const again = new City(old); assert.equal(again.stall[0].goods.items[0].uid, 5); assert.deepEqual(again.people[a].s.lent, []); again.connect(again.people[b]); assert.ok(again.act(b, 'buyListed', ['s900']).what);
});

test('auctions: money is held, given back, and paid out once', () => {
  const { c, r: [A, B, C], ids: [a, b, d], run, fx } = setup(); c.houseDay = c.day; const it = thing(A); assert.ok(c.act(a, 'sellLot', [{ items: [it.uid] }, 40]).before === 0); run(14); assert.equal(c.sale.lot.by, a); const id = c.sale.lot.id; const all = money(c);
  assert.ok(c.act(a, 'bidLot', [50, id]).err, 'not on your own thing'); assert.ok(c.act(b, 'bidLot', [10, id]).err, 'below the start'); assert.ok(c.act(b, 'bidLot', [40, 'l0']).err); assert.deepEqual(c.act(b, 'bidLot', [40, id]), {}); assert.equal(B.s.cash, 960); assert.equal(B.s.hold, 40); assert.ok(c.act(b, 'bidLot', [500, id]).err, 'already winning'); assert.ok(c.act(d, 'bidLot', [1e6, id]).err); c.act(d, 'bidLot', [nextBid(c.sale), id]); assert.equal(B.s.cash + B.s.savings, 1000); assert.equal(B.s.hold, 0); assert.equal(fx(b, 'outbid').length, 1); assert.ok(Math.abs(money(c) - all) < 0.01);
  const saved = new City(JSON.parse(JSON.stringify(c.pack()))); assert.equal(saved.lots.length, 1, 'a running auction starts again after a restart'); assert.equal(saved.people[d].s.cash + saved.people[d].s.savings, 1000);
  const { bid } = c.sale; run(50); assert.equal(c.sale, null); assert.equal(C.s.shelf[0].uid, it.uid); assert.equal(C.s.hold, 0); assert.equal(C.s.cash, 1000 - bid); assert.equal(fx(a, 'lotSold')[0].fee, Math.round(bid * LOT_FEE)); assert.ok(A.s.cash + A.s.savings >= 1000 + bid - Math.round(bid * LOT_FEE)); run(60); assert.equal(C.s.shelf.length, 1);
});

test('auctions: unsold things come back, and a removed bidder does not win', () => {
  const { c, r: [A, B, C], ids: [a, b], run } = setup(); c.houseDay = c.day; C.role = 'owner'; const it = thing(A); c.act(a, 'sellLot', [{ items: [it.uid] }, 40]); assert.equal(A.s.shelf.length, 0); run(14); run(50); assert.equal(A.s.shelf[0].uid, it.uid);
  c.act(a, 'sellLot', [{ items: [it.uid] }, 40]); run(16); c.act(b, 'bidLot', [40, c.sale.lot.id]); c.act(C.id, 'control', ['remove', b]); assert.equal(B.s.cash + B.s.savings, 1000); assert.equal(B.s.hold, 0); assert.equal(c.sale.top, null); c.act(C.id, 'control', ['remove', a]); assert.equal(c.sale, null); assert.equal(A.s.shelf[0].uid, it.uid);
});

test('the house auctions one rare thing a day, only when there is company', () => {
  const { c, r: [A], ids: [a, b, d], run } = setup(); c.leave(b); c.leave(d); c.minute += 130; run(30); assert.equal(c.sale, null); c.connect(c.people[b]); run(6); assert.ok(c.sale?.lot.house); c.act(a, 'bidLot', [c.sale.bid, c.sale.lot.id]); run(50); assert.ok(A.s.shelf[0].finish && A.s.shelf[0].no === 1); run(40); assert.equal(c.sale, null);
});

test('the museum lends, pays and gives back', () => {
  const { c, r: [A], ids: [a], fx } = setup(); assert.ok(c.act(a, 'lend', [thing(A).uid]).err); const g = thing(A, { finish: 'gold', no: 3 }); const net = A.net(); assert.deepEqual(c.act(a, 'lend', [g.uid]), {}); assert.ok(Math.abs(A.net() - net) < 0.01, 'it is still yours'); assert.equal(c.feeds().square.museum[0].name, 'Omar'); c.rollDay(); assert.ok(fx(a, 'museum')[0].pay > 0); c.act(a, 'unlend', [g.uid]); assert.equal(A.s.lent.length, 0); assert.ok(A.s.shelf.includes(g)); assert.ok(c.act(a, 'unlend', [g.uid]).err);
});

test('gift shop things can only be given away', () => {
  const { c, r: [A, B], ids: [a, b] } = setup(); assert.ok(c.act(a, 'buyFur', ['teddy']).err); assert.ok(c.act(a, 'buyGift', [a, 'teddy', '']).err); assert.ok(c.act(a, 'buyGift', [b, 'sofa', '']).err); assert.ok(c.act(a, 'buyGift', [b, 'teddy', 'For you']).value); assert.equal(A.s.cash, 920); c.act(b, 'openGift', [c.gifts[0].id]); assert.ok(B.s.home.store.includes('teddy'));
});
test('names of things read well inside a sentence', () => {
  assert.equal(inWords('Boombox'), 'a boombox'); assert.equal(inWords('Eye patch'), 'an eye patch'); assert.equal(inWords('Star glasses'), 'star glasses'); assert.equal(inWords('Bike and 2 more'), 'a bike and 2 more'); assert.equal(inWords('Biscuit the baby puppy'), 'Biscuit the baby puppy');
});
