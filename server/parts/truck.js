// Food trucks. Whoever owns one drives it anywhere, parks, and serves everybody who comes to the window: townspeople and other players.
import { no, near, pick, has } from '../tools.js';
import { badName } from '../control.js';
import { saneText, cents } from '../../public_html/play-online/js/net/rules.js';
import { COLORS, FOODS, NAME_MAX, NEW_TRUCK, SPOTS, COUNTER, WINDOW, PLACES, HUNGRY, EVERY, LEAST, PATIENCE, SHORTEST, WALK, WRONG, COOK, FRIENDS, FRIEND_WAIT, FRIEND_R, placeAt, placeOf, offRoad, fairPrice, maxPrice, costOf, wants, busy, orderFor, same, goodOrder, tipOf } from '../../public_html/play-online/js/net/truck-rules.js';

const seen = (c) => { c.fresh.truck = true; }; const secs = (c, t) => c.now() + t * 1000; const nameOf = (c, id) => c.people[id]?.s.player.name;
const WALKERS = 8; // how many different looks the townspeople have
const NEWS = 240e3; // one announcement for each truck in this time
const saneTruck = (t) => { const o = { ...NEW_TRUCK }; if (typeof t?.name === 'string') o.name = saneText(t.name, NAME_MAX); if (has(COLORS, t?.color)) o.color = t.color; if (has(FOODS, t?.food)) o.food = t.food; if (Number.isFinite(t?.price) && t.price > 0) o.price = t.price; return o; };
const windowOf = (t) => placeAt(t, [WINDOW[0] + 1.6, WINDOW[1]]);

// How many people come by at this truck. Two trucks next to each other share them.
function crowd(c, t) { const close = Object.values(c.trucks).filter((o) => Math.hypot(o.x - t.x, o.z - t.z) < 26).length; return busy({ place: placeOf(t.x, t.z), weather: c.weather, food: t.food, hungry: c.hungry.id }) / (1 + 0.4 * (close - 1)); }
function nextIn(c, t) { const n = crowd(c, t) * Math.max(0.02, wants(t.price, t.fair)); return Math.max(LEAST, (EVERY / n) * (0.7 + Math.random() * 0.6)); }
// Everybody moves up when a place at the counter is free.
function moveUp(c, t) {
  for (let i = 0; i < COUNTER; i++) {
    if (t.line.some((q) => q.spot === i)) continue; const next = t.line.filter((q) => q.spot >= COUNTER && !q.who).sort((a, b) => a.spot - b.spot)[0]; if (!next) return;
    next.spot = i; next.want = orderFor(t.food, t.sum.served); next.max = Math.max(SHORTEST, PATIENCE - t.sum.served * 0.25); next.until = secs(c, next.max + WALK);
  }
}
function arrive(c, t) { const spot = SPOTS.findIndex((_, i) => !t.line.some((q) => q.spot === i)); if (spot < 0) return; const used = t.line.map((q) => q.look); const looks = [...Array(WALKERS).keys()].filter((i) => !used.includes(i)); t.line.push({ id: `${t.n++}`, look: pick(looks.length ? looks : [0]), spot: spot < COUNTER ? COUNTER + spot : spot, want: null, max: 0, until: secs(c, 60) }); moveUp(c, t); seen(c); }
const gone = (c, t, q, how) => { t.line = t.line.filter((x) => x !== q); if (q.who) c.send(q.who, { t: 'fx', type: 'truckLeft', data: { how, name: t.name } }); moveUp(c, t); seen(c); };

export function closeTruck(c, id) {
  const t = c.trucks[id]; if (!t) return null; delete c.trucks[id]; for (const q of t.line) if (q.who) c.send(q.who, { t: 'fx', type: 'truckLeft', data: { how: 'closed', name: t.name } }); c.fresh.people = true; seen(c);
  const { served, lost, sales, tips, cost, best, turned } = t.sum; return { name: t.name, food: t.food, served, lost, sales, tips, cost, best, turned: Math.round(turned), price: t.price, fair: t.fair, profit: cents(sales + tips - cost) };
}
const shut = (c, r, sum) => { if (sum && c.on.has(r.id)) c.send(r.id, { t: 'fx', type: 'truckEnd', data: sum }); };

export default {
  name: 'truck',
  load(c) { c.trucks = {}; c.hungry = { id: pick(PLACES).id, until: secs(c, HUNGRY) }; for (const r of Object.values(c.people)) if (r.s.truck) r.s.truck = saneTruck(r.s.truck); },
  profile(c, r) { return r.s.ride === 'truck' ? { truck: { ...(r.s.truck || NEW_TRUCK), open: !!c.trucks[r.id] } } : {}; },
  feed(c) {
    const now = c.now(); const left = (t) => Math.max(0, (t - now) / 1000);
    return { hungry: c.hungry.id, left: left(c.hungry.until), on: Object.values(c.trucks).map((t) => ({ id: t.id, who: nameOf(c, t.id), name: t.name, color: t.color, food: t.food, price: t.price, x: t.x, z: t.z, f: t.f, crowd: Math.round(crowd(c, t) * 100) / 100, streak: t.streak, sum: t.sum, line: t.line.map(({ id, look, spot, want, max, until, who }) => ({ id, look, spot, want, max, left: left(until), ...(who && { who, name: nameOf(c, who) }) })) })) };
  },
  tick(c, dt) {
    const now = c.now(); if (now >= c.hungry.until) { c.hungry = { id: pick(PLACES.filter((p) => p.id !== c.hungry.id)).id, until: secs(c, HUNGRY) }; seen(c); }
    for (const t of Object.values(c.trucks)) {
      // The truck closes when it was driven away, sold, or when its owner was brought somewhere else.
      const r = c.people[t.id]; if (r?.s.ride !== 'truck' || !near(c, r, t.x, t.z, 3) || !c.rules.trucks) { if (r) shut(c, r, closeTruck(c, t.id)); continue; }
      for (const q of [...t.line]) {
        if (q.who) { const p = c.on.get(q.who)?.pos; const [x, z] = windowOf(t); if (!p || Math.hypot(p.x - x, p.z - z) > FRIEND_R || now >= q.until) gone(c, t, q, p && now >= q.until ? 'late' : 'away'); } else if (now >= q.until) { if (q.spot < COUNTER) { t.sum.lost++; t.streak = 0; } gone(c, t, q, 'late'); }
      }
      // People who think it is too expensive look at the price and walk on.
      t.sum.turned += (dt * crowd(c, t) * Math.max(0, 1 - wants(t.price, t.fair))) / EVERY;
      if ((t.next -= dt) <= 0) { arrive(c, t); t.next = nextIn(c, t); }
    }
  },
  leave(c, r) { closeTruck(c, r.id); for (const t of Object.values(c.trucks)) { const q = t.line.find((x) => x.who === r.id); if (q) gone(c, t, q, 'away'); } },
  quiet: ['truckClose', 'truckPrice', 'truckServe', 'truckOrder'],
  actions: {
    truckOpen(c, r, name, color, food, price, turn) {
      if (r.s.ride !== 'truck') return no('Get into your food truck first.'); if (c.trucks[r.id]) return {}; if (c.boats[r.id] || c.tradeOf(r.id)) return no('Finish what you are doing first.'); if (!has(COLORS, color) || !has(FOODS, food)) return no('Pick what you want to cook.');
      const n = typeof name === 'string' ? saneText(name, NAME_MAX) : ''; if (n.length < 2) return no('Give your truck a name.'); if (badName(c, n)) return no('Please pick another name.'); const rank = r.topRank(); const p = cents(+price); if (!(p >= 0.5)) return no('Type a price first.'); if (p > maxPrice(rank)) return no(`Nobody pays more than $${maxPrice(rank)} for that here.`);
      const { x, z, f } = c.on.get(r.id).pos; const at = { x, z, f: Number.isFinite(turn) ? Math.round((turn % (2 * Math.PI)) * 100) / 100 : f }; if (!offRoad(at)) return no('Not on the street. Park next to it.');
      r.s.truck = { name: n, color, food, price: p }; const t = c.trucks[r.id] = { id: r.id, ...r.s.truck, ...at, rank, fair: fairPrice(rank), n: 1, line: [], next: 1.2, streak: 0, cooked: 0, sum: { served: 0, lost: 0, sales: 0, tips: 0, cost: 0, best: 0, turned: 0 } }; c.fresh.people = true; seen(c);
      if (c.now() - (r.tmp.truckNews ?? -NEWS) >= NEWS) { r.tmp.truckNews = c.now(); c.news('coin', `${n} by ${r.s.player.name} is open at ${placeOf(x, z).name}!`, r.id, windowOf(t)); } return {};
    },
    truckClose(c, r) { shut(c, r, closeTruck(c, r.id)); return {}; },
    truckPrice(c, r, price) { const t = c.trucks[r.id]; const p = cents(+price); if (!t) return no('Your truck is not open.'); if (!(p >= 0.5)) return no('Type a price first.'); if (p > maxPrice(t.rank)) return no(`Nobody pays more than $${maxPrice(t.rank)} for that here.`); t.price = r.s.truck.price = p; t.next = Math.min(t.next, nextIn(c, t)); seen(c); return {}; },
    // Hands an order over. A wrong one costs the customer some patience.
    truckServe(c, r, id, cup) {
      const t = c.trucks[r.id]; const q = t?.line.find((x) => x.id === id); const now = c.now(); if (!q?.want || !Array.isArray(cup)) return no('Too late'); if (now - t.cooked < COOK) return no('Slow down');
      if (!same(q.want, cup)) { if (!q.who) q.until -= WRONG * 1000; t.streak = 0; seen(c); return { wrong: true }; }
      const buyer = q.who && c.people[q.who]; if (buyer && !buyer.spend(q.price, 'snacks')) { gone(c, t, q, 'poor'); return no(`${nameOf(c, q.who)} does not carry enough cash.`); }
      t.cooked = now; t.streak++; const left = Math.max(0, Math.min(1, (q.until - now) / 1000 / q.max)); const price = q.price ?? t.price; const tip = buyer ? 0 : tipOf(price, left, t.streak); const cost = costOf(t.rank); const s = t.sum; s.served++; s.sales = cents(s.sales + price); s.tips = cents(s.tips + tip); s.best = Math.max(s.best, t.streak);
      const { week } = r.s; r.earn(cents(price + tip), 'truck'); if (buyer) r.s.week = week; // selling to friends does not count for the weekly board
      if (r.spend(cost, 'supplies')) s.cost = cents(s.cost + cost); r.gainXp(1); r.count('served'); r.changed(); c.push(r); c.dirty = true;
      if (buyer) { buyer.gainXp(3); buyer.changed(); c.push(buyer); c.send(buyer.id, { t: 'fx', type: 'truckFood', data: { name: t.name, food: t.food, price } }); c.did(buyer, 'treat'); }
      t.line = t.line.filter((x) => x !== q); moveUp(c, t); seen(c); return { pay: price, tip, streak: t.streak, left };
    },
    // Another player orders something at the window.
    truckOrder(c, r, owner, want) {
      const t = has(c.trucks, owner) && c.trucks[owner]; if (!t || owner === r.id) return no('This truck just closed.'); if (!near(c, r, ...windowOf(t), FRIEND_R)) return no('Come to the window first.'); if (!goodOrder(t.food, want)) return no('Pick one main thing first.');
      if (Object.values(c.trucks).some((o) => o.line.some((q) => q.who === r.id))) return no('You already ordered something.'); if (t.line.filter((q) => q.who).length >= FRIENDS) return no('Two friends are waiting already. Try again in a moment.'); if (!r.canPay(t.price, 'snacks')) return no('You do not carry enough cash.');
      t.line.push({ id: `${t.n++}`, look: 0, spot: -1, want: [...want], max: FRIEND_WAIT, until: secs(c, FRIEND_WAIT), who: r.id, price: t.price }); seen(c); return {};
    },
  },
};
