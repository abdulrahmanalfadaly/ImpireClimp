// Homes: houses people own, their gardens, likes and open houses, and the rooms in the hotel.
import { no, near } from '../tools.js';
import { penOf } from './pets.js';
import { started, called } from '../../public_html/play-online/js/net/rules.js';
import { PLOTS, gateOf, HOUSES, HOUSE_ORDER, HOUSE_WALLS, HOUSE_ROOFS, HOUSE_DOORS, HOUSE_NOTES, moving, houseBack, saneGarden, gardenSpot, nice, JOB_PAY } from '../../public_html/play-online/js/net/homes-rules.js';
import { isPlant, stageOf, growTime, cropPay, RIPE, WATER, WATER_TICKETS } from '../../public_html/play-online/js/net/plant-rules.js';

const plotOf = (id) => PLOTS.find((p) => p.id === id);
const owner = (c, id) => c.folk().find((r) => r.s.house?.plot === id) || null;
const taken = (c, id) => !!owner(c, id);
const tell = (c, r, type, data) => c.send(r.id, { t: 'fx', type, data });
const fits = (list, i) => Number.isInteger(i) && i >= 0 && i < list.length;
// Every plant with how far it is, for everybody to see.
const grown = (c, list) => list.map((i) => (isPlant(i.id) ? { ...i, g: stageOf(i, c.now()) } : i)); const stages = (c) => c.folk().filter((r) => r.s.house).map((r) => r.id + r.s.house.garden.filter((i) => isPlant(i.id)).map((i) => stageOf(i, c.now())).join('')).join();
// The plant at this place in somebody's garden, if `r` stands next to it.
function plant(c, r, o, x, z) { const h = o?.s.house; const it = h?.garden.find((i) => isPlant(i.id) && i.x === x && i.z === z); if (!it) return null; const p = plotOf(h.plot); const q = gardenSpot(it); return near(c, r, p.x + q.x, p.z + q.z, 5) ? it : null; }
const seen = (c) => { c.fresh.homes = true; };

// Whoever leaves a house keeps everything from the garden in their storage, so nothing is ever lost.
export function emptyHouse(c, r) { const h = r.s.house; if (!h) return; r.s.home.store.push(...h.garden.map((i) => i.id)); r.s.house = null; if (c.open?.id === r.id) c.open = null; c.roomChanged(r); seen(c); c.fresh.people = true; }
export { taken, owner, plotOf };

export default {
  name: 'homes',
  load(c) {
    c.open = null; c.plantT = 0; c.plantSig = null;
    // Somebody leaves the hotel: they want to, they cannot pay, they bought a house, or nobody owns the hotel any more.
    c.checkOut = (r, why) => { if (!r.s.hotel) return; r.s.hotel = null; r.changed(); tell(c, r, 'hotelOut', { why }); if (!c.on.has(r.id)) (r.s.away ||= { days: 0, amount: 0, cost: 0 }).out = why; c.push(r); c.fresh.people = true; };
  },
  feed(c) { return { open: c.open && { id: c.open.id }, list: c.folk().filter((r) => r.s.house).map((r) => { const { notes, ...h } = r.s.house; return { id: r.id, name: r.s.player.name, ...h, garden: grown(c, h.garden), notes: notes.slice(-6), pets: penOf(r) }; }) }; },
  profile(c, r) { return { home: r.home(), plot: r.s.house?.plot || null, likes: r.s.house?.likes || 0 }; },
  tick(c, dt) { if (c.open && c.now() > c.open.until) { c.open = null; seen(c); } if ((c.plantT -= dt) > 0) return; c.plantT = 3; const s = stages(c); if (s !== c.plantSig) { c.plantSig = s; seen(c); } },
  leave(c, r) { if (c.open?.id === r.id) { c.open = null; seen(c); } },
  gone(c, r) { c.checkOut(r, 'left'); seen(c); },
  // They are allowed back, but somebody else may live there by now. Then they get the free place that is most like it.
  back(c, r) {
    const h = r.s.house; if (h && c.folk().some((o) => o !== r && o.s.house?.plot === h.plot)) {
      const price = plotOf(h.plot).price; const p = PLOTS.filter((q) => !taken(c, q.id)).sort((a, b) => Math.abs(a.price - price) - Math.abs(b.price - price))[0];
      if (p) h.plot = p.id; else { r.put(h.paid || 0); emptyHouse(c, r); } r.changed();
    } seen(c);
  },
  quiet: ['garden'],
  actions: {
    buyPlot(c, r, id) {
      const p = plotOf(id); if (!p) return no('There is no such place.'); if (r.s.house) return no('You already have a house. You can move instead.'); if (taken(c, id)) return no('Somebody already has that place.'); const paid = p.price; if (!r.spend(paid, 'home')) return no('Not enough money yet.');
      const n = PLOTS.indexOf(p); r.s.house = { plot: id, size: 'cabin', paid, wall: n % HOUSE_WALLS.length, roof: (n * 3) % HOUSE_ROOFS.length, door: n % HOUSE_DOORS.length, garden: [], likes: 0, notes: [] }; r.s.hotel = null; r.gainXp(40); r.changed(); seen(c); c.fresh.people = true; c.news('home', `${r.s.player.name} bought a house on ${p.street}`, r.id); return {};
    },
    // The better place costs the difference, and there is a small fee for the moving van.
    movePlot(c, r, id) { const p = plotOf(id); const h = r.s.house; if (!p || !h || h.plot === id) return no('You cannot move there.'); if (taken(c, id)) return no('Somebody already has that place.'); const { cost, worth } = moving(h, p); if (cost > 0 && !r.spend(cost, 'home')) return no('Not enough money yet.'); if (cost < 0) r.earn(-cost, 'stall', 'card'); h.plot = id; h.paid = worth; r.changed(); seen(c); c.news('home', `${r.s.player.name} moved to ${p.street}`, r.id); return {}; },
    growHouse(c, r) { const h = r.s.house; const next = h && HOUSE_ORDER[HOUSE_ORDER.indexOf(h.size) + 1]; if (!next) return no(h ? 'It is already the biggest house there is.' : 'You need a house first.'); const { cost } = HOUSES[next]; if (!r.spend(cost, 'home')) return no('Not enough money yet.'); h.size = next; h.paid += cost; r.gainXp(60); r.changed(); c.roomChanged(r); seen(c); c.news('home', `${r.s.player.name} now lives in a ${HOUSES[next].name.toLowerCase()}`, r.id); return { size: next }; },
    sellHouse(c, r) { const h = r.s.house; if (!h) return no('You do not have a house.'); const got = houseBack(h); const p = plotOf(h.plot); emptyHouse(c, r); r.put(got); r.changed(); c.news('home', `${r.s.player.name} sold their house on ${p.street}`, r.id); return { got }; },
    // ---- the hotel ----
    // The first night is paid at the desk, every other one at night.
    hotelIn(c, r) { const sh = c.shops.hotel; if (!started(sh)) return no('The hotel is closed until somebody buys it.'); if (r.s.house) return no('You have a house of your own.'); if (r.s.hotel) return no('You already have a room.'); if (!r.spend(sh.fee, 'hotel')) return no('Not enough money for the first night.'); sh.fees = (sh.fees || 0) + sh.fee; r.s.hotel = { paid: true, fee: sh.fee }; r.changed(); c.fresh.people = c.fresh.city = true; if (sh.boss !== r.id) c.send(sh.boss, { t: 'fx', type: 'hotelIn', data: { who: r.s.player.name } }); c.news('home', `${r.s.player.name} is staying at ${called('hotel', sh)}`, r.id); return {}; },
    hotelOut(c, r) { if (!r.s.hotel) return no('You do not have a room.'); r.s.hotel = null; r.changed(); c.fresh.people = true; return {}; },
    paintHouse(c, r, wall, roof, door) { const h = r.s.house; if (!h) return no('You need a house first.'); if (!fits(HOUSE_WALLS, wall) || !fits(HOUSE_ROOFS, roof) || !fits(HOUSE_DOORS, door)) return no('That is not a colour we have.'); Object.assign(h, { wall, roof, door }); seen(c); return {}; },
    garden(c, r, raw) { if (!saneGarden(r, raw, c.now())) return { garden: r.s.house?.garden || [], store: r.s.home.store, bad: true }; r.changed(); seen(c); return {}; },
    // ---- plants ----
    pick(c, r, x, z) { const it = plant(c, r, r, x, z); if (!it) return no('Go a bit closer.'); if (stageOf(it, c.now()) < RIPE) return no('It is not ready yet.'); it.t = c.now(); delete it.w; const pay = cropPay(it.id, r.topRank()); r.earn(pay, 'event'); r.gainXp(6); r.changed(); seen(c); return { pay, id: it.id }; },
    water(c, r, id, x, z) {
      const o = c.folkById(id); if (!o || o === r) return no('Only a visitor can water your plants.'); const it = plant(c, r, o, x, z); if (!it) return no('Go a bit closer.'); if (it.w) return no('Somebody already watered it.'); if (stageOf(it, c.now()) >= RIPE) return no('It is ready. Now it only has to be picked.');
      it.w = true; it.t -= growTime(it.id) * WATER; r.s.tickets += WATER_TICKETS; r.gainXp(3); r.changed(); o.changed(); c.push(o); tell(c, o, 'watered', { name: r.s.player.name, id: it.id }); seen(c); return { tickets: WATER_TICKETS };
    },
    likeHouse(c, r, id, note) {
      const o = c.folkById(id); const h = o?.s.house; if (!h) return no('There is no house to like.'); if (o === r) return no('You cannot like your own house.'); if (!fits(HOUSE_NOTES, note)) return no('Pick a note to leave.'); r.liked ||= {}; if (r.liked[id] === c.day) return no('You can like each house once a day.'); r.liked[id] = c.day; h.likes++; h.notes = [...h.notes, { by: r.s.player.name, n: note, day: c.day }].slice(-20);
      // At an open house the host gets a little something for every guest who liked it.
      const tip = c.open?.id === id ? nice(JOB_PAY[o.topRank()] * 0.15) : 0; if (tip) { o.link(); o.earn(tip, 'event'); } r.gainXp(4); c.send(id, { t: 'fx', type: 'liked', data: { name: r.s.player.name, note, tip } }); c.push(o); seen(c); return {};
    },
    openHouse(c, r) {
      if (!r.s.house) return no('You need a house first.'); if (c.open) return no(c.open.id === r.id ? 'Your open house is already on.' : 'Somebody else has an open house right now. Try again after it.'); if (r.s.house.opened === c.day) return no('One open house a day is enough.'); r.s.house.opened = c.day; c.open = { id: r.id, until: c.now() + 150e3 }; seen(c); c.news('home', `Open house at ${r.s.player.name}'s! Come and have a look.`, r.id, gateOf(plotOf(r.s.house.plot))); return {};
    },
  },
};
