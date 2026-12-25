// Market Square: everyone's own stand, auctions between players, the museum and the gift shop.
import { has, no, amt, pick } from '../tools.js';
import { STANDS, STAND_COLORS, STAND_DAYS, BUNDLE, LOTS_EACH, LOT_SECONDS, LOT_EXTRA, LOT_FEE, nextBid, CASES, LENT_MAX, visitPay } from '../../public_html/play-online/js/net/square-rules.js';
import { cleanOffer, offerCount, goodsName, goodsValue, thingValue, valueOf, emptyOffer, saneText, cents, nice, fmt, FINISH, ITEMS, DAY_START } from '../../public_html/play-online/js/net/rules.js';
import { FURNITURE } from '../../public_html/play-online/js/content.js';

const seen = (c) => { c.fresh.square = true; };
const lent = (c) => c.folk().flatMap((r) => r.s.lent.map((it) => ({ by: r.id, name: r.s.player.name, it })));
const held = (c, r, n) => { r.s.hold = Math.max(0, cents((r.s.hold || 0) + n)); };
const things = (lot) => lot.goods || { ...emptyOffer(), items: [{ ...lot.house, stars: 3 }] };
const show = (l) => ({ id: l.id, by: l.by, name: l.name, goods: things(l), value: l.value, start: l.start });
const refund = (c) => { const s = c.sale; const r = s.top && c.people[s.top]; if (r) { r.s.cash = cents(r.s.cash + s.bid); held(c, r, -s.bid); c.push(r); } s.top = null; s.topName = null; };

function begin(c) {
  let lot = c.lots.shift();
  // When nobody is selling, the house has one rare thing a day of its own.
  if (!lot && c.rules.house && c.houseDay !== c.day && c.minute > DAY_START + 120) { const r = pick([...c.on.keys()].map((id) => c.people[id])); const u = Math.random(); const house = { type: pick(r.unlockedItems().slice(-3)), finish: u < 0.7 ? 'gold' : u < 0.94 ? 'crystal' : 'galaxy' }; const value = thingValue({ ...house, stars: 3 }); c.houseDay = c.day; lot = { id: `l${c.nextId++}`, by: null, name: 'The auction house', house, value, start: nice(value * 0.5) }; }
  if (!lot) return; c.sale = { lot, bid: lot.start, top: null, topName: null, bids: 0, end: c.now() + LOT_SECONDS * 1000 }; seen(c);
}
function finish(c) {
  const { lot, top, bid } = c.sale; const goods = lot.goods || null; const what = goodsName(things(lot)); c.sale = null; c.nextSale = 12; seen(c); const seller = lot.by && c.people[lot.by]; const r = top && c.people[top];
  if (!r) { if (seller) { c.hand(seller, goods, 'The auction house', 'Nobody bid this time, so here it is back.'); c.send(seller.id, { t: 'fx', type: 'lotBack', data: { what } }); c.push(seller); } return; }
  held(c, r, -bid); r.book('out', 'stall', bid); const got = goods || { ...emptyOffer(), items: [c.rare(lot.house.type, lot.house.finish, bid)] }; const placed = c.hand(r, got, 'The auction house', 'You had no room, so we kept it safe for you.', bid); r.learn('limit'); r.gainXp(10); r.changed(); c.send(r.id, { t: 'fx', type: 'lotWon', data: { what, price: bid, placed } }); c.push(r);
  const fee = seller ? Math.round(bid * LOT_FEE) : bid; c.fund = cents(c.fund + fee); if (seller) { seller.link(); seller.earn(bid - fee, 'stall'); c.send(seller.id, { t: 'fx', type: 'lotSold', data: { what, price: bid, fee, name: r.s.player.name } }); c.push(seller); }
  c.note({ kind: 'auction', from: lot.by, to: r.id, what, price: bid }); c.news('star', `${r.s.player.name} won ${what.toLowerCase()} for ${fmt(bid)}`, r.id); c.fresh.people = true;
}
// Lets somebody offer up to four finished things at once, for the market and for auctions.
export function parcel(r, raw) {
  const o = cleanOffer(r, raw); o.cash = 0; o.slices = {}; const n = offerCount(o); if (!n) return no('Pick something first.'); if (n > BUNDLE) return no(`Up to ${BUNDLE} things at a time.`); if (o.items.some((u) => !r.s.shelf.find((i) => i.uid === u).stars)) return no('Fix it first.'); return { o };
}

export { lent, refund, seen as squareSeen };
export default {
  name: 'square',
  load(c, d) { c.lots = d.lots || []; c.sale = null; c.nextSale = 20; c.houseDay = d.houseDay || 0; },
  pack(c) { return { lots: [...(c.sale?.lot.goods ? [c.sale.lot] : []), ...c.lots], houseDay: c.houseDay }; },
  feed(c) {
    const s = c.sale; return { stands: c.folk().filter((r) => r.s.stand).map((r) => ({ id: r.id, name: r.s.player.name, ...r.s.stand })), museum: lent(c), lots: c.lots.map(show), sale: s && { ...show(s.lot), bid: s.bid, top: s.top, topName: s.topName, bids: s.bids, left: Math.max(0, s.end - c.now()) / 1000 } };
  },
  tick(c, dt) { if (c.sale) { if (c.now() >= c.sale.end) finish(c); return; } c.nextSale -= dt; if (c.nextSale <= 0 && c.on.size >= 2) { c.nextSale = 4; begin(c); } },
  day(c) {
    for (const id in c.people) { const r = c.people[id]; if (r.s.stand && !c.on.has(id) && c.now() - r.seen > STAND_DAYS * 864e5) { r.s.stand = null; seen(c); } if (!c.on.has(id) || !r.s.lent.length) continue; const pay = r.s.lent.reduce((a, it) => a + visitPay(thingValue(it)), 0); r.earn(pay, 'museum'); c.send(id, { t: 'fx', type: 'museum', data: { pay } }); }
  },
  gone(c, r) {
    r.s.stand = null; if (c.sale?.top === r.id) { refund(c); c.sale.bid = c.sale.lot.start; } if (c.sale?.lot.by === r.id) { refund(c); c.hand(r, c.sale.lot.goods, 'The auction house', 'Back from the auction.'); c.sale = null; }
    for (const l of c.lots.filter((x) => x.by === r.id)) c.hand(r, l.goods, 'The auction house', 'Back from the auction.'); c.lots = c.lots.filter((x) => x.by !== r.id); seen(c);
  },
  back: seen,
  actions: {
    takeStand(c, r, spot, words, color) {
      if (!Number.isInteger(spot) || !STANDS[spot]) return no('There is no stand there.'); const o = c.folk().find((x) => x.s.stand?.spot === spot); if (o && o !== r) return no(`${o.s.player.name} has that one.`); const was = r.s.stand;
      r.s.stand = { spot, words: saneText(words, 22), color: Number.isInteger(color) && STAND_COLORS[color] ? color : spot % STAND_COLORS.length }; seen(c); if (!was) { r.gainXp(15); c.news('coin', `${r.s.player.name} opened a stand at Market Square`, r.id); } return {};
    },
    leaveStand(c, r) { if (!r.s.stand) return no('You do not have a stand.'); r.s.stand = null; seen(c); return {}; },
    sellLot(c, r, raw, start) {
      const p = parcel(r, raw); if (p.err) return p; if (c.lots.filter((l) => l.by === r.id).length + (c.sale?.lot.by === r.id ? 1 : 0) >= LOTS_EACH) return no(`You can have ${LOTS_EACH} things in the auction at once.`); if (c.lots.length >= 30) return no('The auction house is full right now.');
      const goods = c.take(r, p.o, 'stall'); delete goods.slices; const value = goodsValue(goods); start = Math.max(1, Math.min(Math.round(value * 2), Math.round(amt(start)) || 1)); c.lots.push({ id: `l${c.nextId++}`, by: r.id, name: r.s.player.name, goods, value, start }); r.changed(); seen(c); c.nextSale = Math.min(c.nextSale, 12); return { alone: c.on.size < 2, before: c.lots.length - 1 + (c.sale ? 1 : 0) };
    },
    pullLot(c, r, id) { const i = c.lots.findIndex((l) => l.id === id && l.by === r.id); if (i < 0) return no('It is too late to take that back.'); const [l] = c.lots.splice(i, 1); c.hand(r, l.goods, 'The auction house', 'You had no room, so we kept it safe for you.'); r.changed(); seen(c); return {}; },
    bidLot(c, r, n, id) {
      const s = c.sale; if (!s || s.lot.id !== id) return no('That auction is over.'); if (s.lot.by === r.id) return no('That one is yours.'); if (s.top === r.id) return no('You are already winning.'); const need = nextBid(s); n = Math.round(amt(n)); if (n < need) return no(`The next bid is ${fmt(need)}.`); if (n > Math.max(50, s.lot.value * 6)) return no('That is far more than it is worth. Check your number.'); if (!r.canPay(n)) return no('Not enough cash for that bid.');
      const was = s.top; refund(c); if (was) c.send(was, { t: 'fx', type: 'outbid', data: { name: r.s.player.name, bid: n, what: goodsName(things(s.lot)) } }); s.bid = n; s.top = r.id; s.topName = r.s.player.name; s.bids++; s.end = Math.max(s.end, c.now() + LOT_EXTRA * 1000); r.s.cash = cents(r.s.cash - n); held(c, r, n); seen(c); return {};
    },
    // The museum keeps your thing behind glass with your name on it. It stays yours, and visitors pay a little every day.
    lend(c, r, uid) {
      const i = r.s.shelf.findIndex((x) => x.uid === uid); const it = r.s.shelf[i]; if (!it?.finish) return no('The museum only shows golden, crystal and galaxy things.'); if (r.s.lent.length >= LENT_MAX) return no(`The museum takes ${LENT_MAX} things from each person.`); if (lent(c).length >= CASES) return no('Every glass case is full right now.');
      r.s.lent.push(r.s.shelf.splice(i, 1)[0]); r.gainXp(10); r.changed(); seen(c); c.news('star', `${r.s.player.name} lent the museum a ${FINISH[it.finish].name.toLowerCase()} ${ITEMS[it.type].name.toLowerCase()}`, r.id); return {};
    },
    unlend(c, r, uid) { const i = r.s.lent.findIndex((x) => x.uid === uid); if (i < 0) return no('The museum does not have that.'); if (r.s.shelf.length >= r.shelfMax()) return no('Your shelf is full.'); r.s.shelf.push(r.s.lent.splice(i, 1)[0]); r.changed(); seen(c); return {}; },
    // Things from the gift shop can only be bought for somebody else.
    buyGift(c, r, who, id, note) {
      const o = c.folkById(who); if (!o || o === r) return no('Pick someone to give it to.'); const f = has(FURNITURE, id) && FURNITURE[id]; if (!f?.gift) return no('The gift shop does not have that.'); if (c.gifts.filter((g) => g.to === who).length >= 20) return no(`${o.s.player.name} has a pile of presents to open first.`); if (!r.spend(f.cost, 'given')) return no('Not enough cash yet.');
      const value = valueOf('furniture', id); const goods = { cash: 0, items: [], style: [], fur: [id], rides: [], pets: [] }; c.gifts.push({ id: `g${c.nextId++}`, to: who, from: r.id, name: r.s.player.name, note: saneText(note, 80), goods, value, at: c.now() }); r.s.given += value; r.gainXp(6); r.changed(); c.note({ kind: 'gift', from: r.id, to: who, value, fur: [id] }); c.send(who, { t: 'fx', type: 'gift', data: { name: r.s.player.name } }); c.push(o); c.news('gift', `${r.s.player.name} sent ${o.s.player.name} a present`, r.id); return { value };
    },
  },
};
