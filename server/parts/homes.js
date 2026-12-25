// Homes: houses people own, their gardens, likes and open houses.
import { no } from '../tools.js';
import { penOf } from './pets.js';
import { fmt } from '../../public_html/play-online/js/state.js';
import { PLOTS, gateOf, HOUSES, HOUSE_ORDER, HOUSE_WALLS, HOUSE_ROOFS, HOUSE_DOORS, HOUSE_NOTES, moveCost, LETS_MAX, KEEP_FREE, RENT_LATE, SELL_BACK, RENTS, rentOf, plotName, saneGarden, nice, JOB_PAY } from '../../public_html/play-online/js/net/homes-rules.js';

const plotOf = (id) => PLOTS.find((p) => p.id === id);
const owner = (c, id) => c.folk().find((r) => r.s.house?.plot === id) || null;
const landlord = (c, id) => c.folk().find((r) => r.s.lets.some((l) => l.plot === id)) || null;
const taken = (c, id) => !!(owner(c, id) || landlord(c, id));
const tell = (c, r, type, data) => c.send(r.id, { t: 'fx', type, data });
const cents = (n) => Math.round(n * 100) / 100;
const fits = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
const seen = (c) => { c.fresh.homes = true; };

// Somebody who rents moves out. What stood in the garden goes into their storage, so nothing is ever lost.
function moveOut(c, t) {
  const h = t.s.house; if (!h?.rent) return null; const o = c.people[h.rent.to]; const l = o?.s.lets.find((x) => x.plot === h.plot && x.to === t.id); if (l) { l.to = null; l.end = false; o.changed(); c.push(o); }
  t.s.home.store.push(...h.garden.map((i) => i.id)); t.s.house = null; if (c.open?.id === t.id) c.open = null; t.changed(); c.push(t); seen(c); c.fresh.people = true; return o;
}
export { moveOut, taken, owner, landlord, plotOf };
function payRent(c, t, o, l, pay) { t.spend(pay, 'rent'); o.earn(pay, 'rented'); l.got = cents((l.got || 0) + pay); c.note({ kind: 'rent', from: t.id, to: o.id, value: pay, cash: pay }); for (const r of [t, o]) { r.changed(); c.push(r); } c.dirty = true; }

export default {
  name: 'homes',
  load(c) {
    c.open = null; const all = Object.values(c.people);
    // Both sides of a rental have to agree. If a save was changed by hand and they do not, the rental simply ends.
    for (const o of all) for (const l of o.s.lets) { const t = l.to && c.people[l.to]; if (!t || t.s.house?.plot !== l.plot || t.s.house.rent?.to !== o.id) l.to = null; }
    for (const t of all) { const h = t.s.house; if (h?.rent && !c.people[h.rent.to]?.s.lets.some((l) => l.plot === h.plot && l.to === t.id)) moveOut(c, t); }
  },
  feed(c) { return { open: c.open && { id: c.open.id }, list: c.folk().filter((r) => r.s.house).map((r) => { const { notes, rent, ...h } = r.s.house; return { id: r.id, name: r.s.player.name, ...h, rent: rent && { to: rent.to, name: c.people[rent.to]?.s.player.name }, notes: notes.slice(-6), pets: penOf(r) }; }), lets: c.folk().flatMap((r) => r.s.lets.filter((l) => !l.to).map((l) => ({ plot: l.plot, by: r.id, name: r.s.player.name, rent: l.rent, wall: l.wall, roof: l.roof, door: l.door }))) }; },
  profile(c, r) { return { plot: r.s.house?.plot || null, likes: r.s.house?.likes || 0 }; },
  tick(c) { if (c.open && c.now() > c.open.until) { c.open = null; seen(c); } },
  leave(c, r) { if (c.open?.id === r.id) { c.open = null; seen(c); } },
  // Rent is paid once a city day, but only while the person who rents is here, so nobody comes back to a debt.
  day(c) {
    for (const o of Object.values(c.people)) for (const l of o.s.lets) {
      const t = l.to && c.people[l.to]; if (!t) continue; const h = t.s.house; const place = plotName(plotOf(l.plot));
      if (l.end) { moveOut(c, t); tell(c, t, 'rentOver', { place, why: 'end' }); continue; } if (!c.on.has(t.id)) continue;
      if (t.canPay(h.rent.pay)) { h.rent.late = 0; payRent(c, t, o, l, h.rent.pay); tell(c, o, 'rentIn', { who: t.s.player.name, pay: h.rent.pay }); continue; }
      h.rent.late = (h.rent.late || 0) + 1; if (h.rent.late >= RENT_LATE) { moveOut(c, t); tell(c, t, 'rentOver', { place, why: 'late' }); tell(c, o, 'rentFree', { who: t.s.player.name, place }); } else { t.changed(); c.push(t); tell(c, t, 'rentLate', { pay: h.rent.pay }); }
    }
  },
  // Somebody the admin removed: people who rent from them move out, and the money for those houses is kept with their things.
  gone(c, r) { moveOut(c, r); for (const l of [...r.s.lets]) { const t = l.to && c.people[l.to]; if (t) { moveOut(c, t); tell(c, t, 'rentOver', { place: plotName(plotOf(l.plot)), why: 'end' }); } r.put(plotOf(l.plot).price); } r.s.lets = []; r.changed(); seen(c); },
  // They are allowed back, but somebody else may live there by now. Then they get the free place that is most like it.
  back(c, r) {
    const h = r.s.house; if (h && c.folk().some((o) => o !== r && (o.s.house?.plot === h.plot || o.s.lets.some((l) => l.plot === h.plot)))) {
      const price = plotOf(h.plot).price; const p = PLOTS.filter((q) => !taken(c, q.id)).sort((a, b) => Math.abs(a.price - price) - Math.abs(b.price - price))[0];
      if (p) { r.put(Math.max(0, price - p.price)); h.plot = p.id; } else { r.put(price); r.s.home.store.push(...h.garden.map((i) => i.id)); r.s.house = null; } r.changed();
    } seen(c);
  },
  quiet: ['garden'],
  actions: {
    buyPlot(c, r, id) {
      const p = plotOf(id); if (!p) return no('There is no such place.'); const was = r.s.house; if (was && !was.rent) return no('You already have a house. You can move instead.'); if (taken(c, id)) return no('Somebody already has that place.'); if (!r.spend(p.price, 'home')) return no('Not enough money yet.');
      // Somebody who rented keeps their garden, their likes and their colours when they buy a place of their own.
      if (was) { const keep = { ...was, plot: id, garden: [...was.garden] }; delete keep.rent; was.garden = []; moveOut(c, r); r.s.house = keep; r.gainXp(25); r.changed(); seen(c); c.news('home', `${r.s.player.name} bought a house on ${p.street}`, r.id); return {}; }
      const n = PLOTS.indexOf(p); r.s.house = { plot: id, size: 'cabin', wall: n % HOUSE_WALLS.length, roof: (n * 3) % HOUSE_ROOFS.length, door: n % HOUSE_DOORS.length, garden: [], likes: 0, notes: [] }; r.gainXp(25); r.changed(); seen(c); c.news('home', `${r.s.player.name} moved into a house on ${p.street}`, r.id); return {};
    },
    // The better place costs the difference, and there is a small fee for the moving van.
    movePlot(c, r, id) { const p = plotOf(id); const h = r.s.house; if (!p || !h || h.plot === id || h.rent) return no('You cannot move there.'); if (taken(c, id)) return no('Somebody already has that place.'); const cost = moveCost(plotOf(h.plot), p); if (cost > 0 && !r.spend(cost, 'home')) return no('Not enough money yet.'); if (cost < 0) r.earn(-cost, 'stall', 'card'); h.plot = id; r.changed(); seen(c); c.news('home', `${r.s.player.name} moved to ${p.street}`, r.id); return {}; },
    growHouse(c, r) { const h = r.s.house; const next = h && HOUSE_ORDER[HOUSE_ORDER.indexOf(h.size) + 1]; if (h?.rent) return no('Only a house you own can grow.'); if (!next) return no(h ? 'It is already the biggest house there is.' : 'You need a house first.'); if (!r.spend(HOUSES[next].cost, 'home')) return no('Not enough money yet.'); h.size = next; r.gainXp(40); r.changed(); seen(c); c.news('home', `${r.s.player.name} now lives in a ${HOUSES[next].name.toLowerCase()}`, r.id); return { size: next }; },
    paintHouse(c, r, wall, roof, door) { const h = r.s.house; if (!h) return no('You need a house first.'); if (!fits(HOUSE_WALLS, wall) || !fits(HOUSE_ROOFS, roof) || !fits(HOUSE_DOORS, door)) return no('That is not a colour we have.'); Object.assign(h, { wall, roof, door }); seen(c); return {}; },
    garden(c, r, raw) { if (!saneGarden(r, raw)) return { garden: r.s.house?.garden || [], store: r.s.home.store, bad: true }; r.changed(); seen(c); return {}; },
    likeHouse(c, r, id, note) {
      const o = c.folkById(id); const h = o?.s.house; if (!h) return no('There is no house to like.'); if (o === r) return no('You cannot like your own house.'); if (!fits(HOUSE_NOTES, note)) return no('Pick a note to leave.'); r.liked ||= {}; if (r.liked[id] === c.day) return no('You can like each house once a day.'); r.liked[id] = c.day; h.likes++; h.notes = [...h.notes, { by: r.s.player.name, n: note, day: c.day }].slice(-20);
      // At an open house the host gets a little something for every guest who liked it.
      const tip = c.open?.id === id ? nice(JOB_PAY[o.topRank()] * 0.15) : 0; if (tip) { o.link(); o.earn(tip, 'event'); } r.gainXp(4); c.send(id, { t: 'fx', type: 'liked', data: { name: r.s.player.name, note, tip } }); c.push(o); seen(c); return {};
    },
    openHouse(c, r) {
      if (!r.s.house) return no('You need a house first.'); if (c.open) return no(c.open.id === r.id ? 'Your open house is already on.' : 'Somebody else has an open house right now. Try again after it.'); if (r.s.house.opened === c.day) return no('One open house a day is enough.'); r.s.house.opened = c.day; c.open = { id: r.id, until: c.now() + 150e3 }; seen(c); c.news('home', `Open house at ${r.s.player.name}'s! Come and have a look.`, r.id, gateOf(plotOf(r.s.house.plot))); return {};
    },
    // ---- renting ----
    letBuy(c, r, id, i) {
      const p = plotOf(id); if (!p || !fits(RENTS, i)) return no('There is no such place.'); if (!r.s.house || r.s.house.rent) return no('Buy a house to live in first.'); if (r.s.lets.length >= LETS_MAX) return no(`You can rent out ${LETS_MAX} houses at most.`); if (taken(c, id)) return no('Somebody already has that place.');
      if (PLOTS.filter((q) => !taken(c, q.id)).length <= KEEP_FREE) return no('The last free places are kept for people who need a home.'); if (!r.spend(p.price, 'home')) return no('Not enough money yet.');
      const n = PLOTS.indexOf(p); r.s.lets.push({ plot: id, rent: rentOf(p, i), to: null, end: false, got: 0, wall: (n * 5 + 2) % HOUSE_WALLS.length, roof: (n * 3 + 1) % HOUSE_ROOFS.length, door: n % HOUSE_DOORS.length }); r.changed(); seen(c); c.news('home', `${r.s.player.name} has a house to rent on ${p.street}, ${fmt(rentOf(p, i))} a day`, r.id); return {};
    },
    letRent(c, r, id, i) { const l = r.s.lets.find((x) => x.plot === id); if (!l || !fits(RENTS, i)) return no('That is not your house.'); if (l.to) return no('The rent stays the same while somebody lives there.'); l.rent = rentOf(plotOf(id), i); r.changed(); seen(c); return {}; },
    letSell(c, r, id) { const l = r.s.lets.find((x) => x.plot === id); if (!l) return no('That is not your house.'); if (l.to) return no('Somebody lives there. End the rental first.'); r.s.lets = r.s.lets.filter((x) => x !== l); const got = Math.round(plotOf(id).price * SELL_BACK); r.earn(got, 'stall', 'card'); r.changed(); seen(c); return { got }; },
    letEnd(c, r, id) { const l = r.s.lets.find((x) => x.plot === id); if (!l?.to) return no('Nobody lives there.'); l.end = !l.end; r.changed(); const t = c.people[l.to]; tell(c, t, 'rentEnd', { place: plotName(plotOf(id)), on: l.end }); return { end: l.end }; },
    rentHouse(c, r, id) {
      const o = plotOf(id) && landlord(c, id); const l = o?.s.lets.find((x) => x.plot === id); if (!l || l.to) return no('That house is not for rent any more.'); if (o === r) return no('This is your own house.'); if (r.s.house) return no(r.s.house.rent ? 'Move out of your other place first.' : 'You already have a house.'); if (!r.canPay(l.rent)) return no(`You need ${fmt(l.rent)} for the first day.`);
      l.to = r.id; l.end = false; r.s.house = { plot: id, size: 'cabin', wall: l.wall, roof: l.roof, door: l.door, garden: [], likes: 0, notes: [], rent: { to: o.id, pay: l.rent, late: 0 } }; payRent(c, r, o, l, l.rent); r.changed(); seen(c); c.fresh.people = true; tell(c, o, 'rentNew', { who: r.s.player.name, pay: l.rent }); c.news('home', `${r.s.player.name} rents a house on ${plotOf(id).street}`, r.id); return {};
    },
    rentLeave(c, r) { const h = r.s.house; if (!h?.rent) return no('You are not renting.'); const place = plotName(plotOf(h.plot)); const o = moveOut(c, r); if (o) tell(c, o, 'rentFree', { who: r.s.player.name, place }); return {}; },
  },
};
