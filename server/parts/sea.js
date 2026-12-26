// Boats, fishing together, bottles with maps, and digging for treasure.
import { no, near, pick } from '../tools.js';
import { RIDES } from '../../public_html/play-online/js/data.js';
import { FISH, STYLE, FURNITURE } from '../../public_html/play-online/js/content.js';
import { nice, JOB_PAY } from '../../public_html/play-online/js/net/homes-rules.js';
import { emptyOffer, itemName, inWords } from '../../public_html/play-online/js/net/rules.js';
import { DOCK, BOATHOUSE, BOATS, SHOALS, SHOAL_R, SHOAL_TIME, BOTTLES, BITE, DIGS, BIG_TIME, BIG_R, bigSize, bites, seaSpot, digSpot, shoreFrom, onIsle, onDock, CHEST, LOOT } from '../../public_html/play-online/js/net/sea-rules.js';

const seen = (c) => { c.fresh.sea = true; }; const people = (c) => { c.fresh.people = true; }; const base = (r) => JOB_PAY[r.topRank()]; const name = (r) => r.s.player.name;
// The captain of the boat somebody is on.
const boatOf = (c, id) => (c.boats[id] ? id : Object.keys(c.boats).find((k) => c.boats[k].crew.includes(id)) || null); const posOf = (c, id) => c.on.get(id)?.pos;
const ashore = (c, id, x, z, i = 0) => { const p = posOf(c, id); if (p) { p.x = x; p.z = z + i * 0.9; } c.send(id, { t: 'fx', type: 'ashore', data: { x, z: z + i * 0.9 } }); };
function off(c, id, spot = null) {
  const k = boatOf(c, id); if (!k) return; const b = c.boats[k]; const to = spot || [DOCK.x, 44]; const r = c.people[id]; if (r?.tmp) r.tmp.bite = null;
  if (k === id) { delete c.boats[k]; b.crew.forEach((q, i) => ashore(c, q, ...to, i + 1)); } else b.crew = b.crew.filter((q) => q !== id); ashore(c, id, ...to); seen(c); people(c);
}
const shoal = (c) => ({ id: ++c.seaId, ...seaSpot(c.shoals), until: c.now() + (SHOAL_TIME * (0.6 + Math.random() * 0.7)) * 1000, left: 14 }); const bottle = (c) => ({ id: ++c.seaId, ...seaSpot(c.bottles) });
const at = (c, r) => c.shoals.find((s) => near(c, r, s.x, s.z, SHOAL_R + 2)); const paid = (c, r, n, xp) => { r.earn(n, 'fish'); r.gainXp(xp); r.changed(); c.push(r); c.dirty = true; };
function bigEnd(c, won) {
  const b = c.big; c.big = null; seen(c); const l = Object.entries(b.by).filter(([id, n]) => n >= 4 && c.people[id]); for (const [id] of l) { const r = c.people[id]; const n = won ? nice(base(r) * (0.9 + 0.12 * Math.min(5, l.length))) : 0; if (won) { c.did(r, 'giant'); paid(c, r, n, 20); } c.send(id, { t: 'fx', type: 'bigEnd', data: { won, pay: n, n: l.length } }); }
  if (won && l.length) c.news('trophy', `${l.map(([id]) => name(c.people[id])).join(', ')} pulled up a giant tuna!`);
}
// A giant fish, big enough for everybody who is near it.
// A giant fish close to the dock, for everybody.
export function giant(c) { const s = [...c.shoals].sort((a, b) => Math.hypot(a.x - DOCK.x, a.z - DOCK.z1) - Math.hypot(b.x - DOCK.x, b.z - DOCK.z1))[0]; s.until = Math.max(s.until, c.now() + 12e4); openBig(c, s.x, s.z, null, 90); }
export function openBig(c, x, z, who, time = BIG_TIME) { const n = who ? [...c.on.keys()].filter((q) => boatOf(c, q) && near(c, c.people[q], x, z, BIG_R)).length : Math.min(5, c.on.size); c.big = { x, z, max: bigSize(n), hp: bigSize(n), until: c.now() + time * 1000, by: {} }; c.news('star', who ? 'A giant fish is on the line! Everyone nearby, pull!' : 'A giant fish is out at sea! Take a boat and pull it up together!', who, who ? null : BOATHOUSE); seen(c); }
export { off, bigEnd };
function openChest(c, r, spot) {
  let u = Math.random() * 100; const kind = CHEST.find(([, w]) => (u -= w) <= 0)?.[0] || 'cash'; const s = r.s; const out = { kind, cash: nice(base(r) * (kind === 'cash' ? 2.6 : 1)) }; paid(c, r, out.cash, 25);
  if (kind === 'fur') { out.id = pick(LOOT.fur); s.home.store.push(out.id); out.name = FURNITURE[out.id].name; } if (kind === 'style') { out.id = LOOT.style.find((x) => !s.style.includes(x)); if (out.id) { s.style.push(out.id); out.name = STYLE[out.id].name; } else { out.kind = 'fur'; out.id = 'chestbox'; s.home.store.push(out.id); out.name = FURNITURE[out.id].name; } }
  if (kind === 'item') { const it = c.rare(pick(r.unlockedItems().slice(-3)), Math.random() < 0.7 ? 'gold' : 'crystal'); out.id = `${it.type}-${it.finish}`; out.name = itemName(it); c.hand(r, { ...emptyOffer(), items: [it] }, 'Treasure Island', 'Your shelf was full, so we kept it safe for you.', 0); } if (kind === 'ship') { if (s.rides.includes('pirate')) { const more = nice(base(r) * 4); paid(c, r, more, 0); out.kind = 'cash'; out.cash += more; } else { s.rides.push('pirate'); out.id = 'pirate'; out.name = RIDES.pirate.name; } }
  s.chests = (s.chests || 0) + 1; c.did(r, 'chest'); r.changed(); c.push(r); c.dirty = true; if (out.name) c.news('star', `${name(r)} found ${inWords(out.name)} in a treasure chest!`, r.id);
  const help = [...spot.by].filter((id) => id !== r.id && c.on.has(id)); for (const id of help) { const h = c.people[id]; const n = nice(base(h) * 0.7); paid(c, h, n, 15); c.send(id, { t: 'fx', type: 'helped', data: { who: name(r), pay: n } }); } for (const [id, o] of c.on) if (Math.hypot(o.pos.x - spot.x, o.pos.z - spot.z) < 60) c.send(id, { t: 'fx', type: 'chest', data: { x: spot.x, z: spot.z } }); return { chest: { ...out, help: help.map((id) => name(c.people[id])) } };
}

export default {
  name: 'sea',
  load(c) { Object.assign(c, { boats: {}, shoals: [], bottles: [], holes: {}, big: null, seaId: 0, bottleAt: 0 }); while (c.shoals.length < SHOALS) c.shoals.push(shoal(c)); while (c.bottles.length < BOTTLES) c.bottles.push(bottle(c)); },
  pack() { return {}; },
  profile(c, r) { if (c.boats[r.id]) return { ride: c.boats[r.id].kind }; const k = boatOf(c, r.id); return k ? { ride: null, aboard: k, seat: c.boats[k].crew.indexOf(r.id) + 1 } : {}; },
  feed(c) { const t = c.now(); return { boats: Object.fromEntries(Object.entries(c.boats).map(([id, b]) => [id, { kind: b.kind, crew: b.crew, name: name(c.people[id]) }])), shoals: c.shoals.map(({ id, x, z, left }) => ({ id, x, z, left })), bottles: c.bottles, holes: Object.entries(c.holes).map(([id, h]) => ({ id, name: name(c.people[id]), x: h.x, z: h.z, left: h.left })), big: c.big && { x: c.big.x, z: c.big.z, hp: c.big.hp, max: c.big.max, left: (c.big.until - t) / 1000, ids: Object.keys(c.big.by) } }; },
  tick(c) {
    const t = c.now(); const old = c.shoals.length; c.shoals = c.shoals.filter((s) => t < s.until && s.left > 0); if (c.shoals.length !== old || c.shoals.length < SHOALS) { while (c.shoals.length < SHOALS) c.shoals.push(shoal(c)); seen(c); } if (c.bottles.length < BOTTLES && t > c.bottleAt) { c.bottles.push(bottle(c)); c.bottleAt = t + 25e3; seen(c); }
    for (const [id] of c.on) { const m = c.people[id]?.tmp; if (m?.bite && !m.told && t >= m.bite) { m.told = true; c.send(id, { t: 'fx', type: 'bite', data: {} }); } if (m?.bite && t > m.bite + BITE + 1500) m.bite = null; }
    if (c.big && t > c.big.until) bigEnd(c, false); if (c.big && c.big.hp <= 0) bigEnd(c, true);
  },
  leave(c, r) { off(c, r.id); if (c.holes[r.id]) { delete c.holes[r.id]; seen(c); } },
  quiet: ['tug', 'cast', 'pull', 'dig', 'digFor'],
  actions: {
    buyBoat(c, r, id) { if (!BOATS.includes(id) || !RIDES[id].cost || RIDES[id].chest) return no('That is not for sale.'); if (!near(c, r, ...BOATHOUSE, 12)) return no('Come to the boat house first.'); if (r.s.rides.includes(id)) return no('You already have that boat.'); if (!r.buyRide(id)) return no('Not enough money yet.'); if (r.s.ride === id) r.s.ride = null; if (RIDES[id].cost > 5000) c.news('star', `${name(r)} bought a ${RIDES[id].name.toLowerCase()}`, r.id); return {}; },
    // Everyone may borrow the old rowing boat.
    sail(c, r, id) { if (id !== 'row' && !(BOATS.includes(id) && r.s.rides.includes(id))) return no('You do not have that boat.'); if (boatOf(c, r.id)) return no('You are already on a boat.'); const p = posOf(c, r.id); if (!p || !(near(c, r, ...BOATHOUSE, 12) || onDock(p.x, p.z, 1.5) || onIsle(p.x, p.z, 2))) return no('Go to the harbor first.'); if (c.race?.ids.includes(r.id)) return no('Finish your race first.'); c.boats[r.id] = { kind: id, crew: [] }; seen(c); people(c); return {}; },
    board(c, r, id) { const b = typeof id === 'string' && Object.hasOwn(c.boats, id) ? c.boats[id] : null; const p = posOf(c, id); if (!b || !p) return no('That boat has left.'); if (boatOf(c, r.id)) return no('You are already on a boat.'); if (!near(c, r, p.x, p.z, 17)) return no('Come closer first.'); if (b.crew.length + 1 >= RIDES[b.kind].seats) return no('Every seat is taken.'); b.crew.push(r.id); c.send(id, { t: 'fx', type: 'aboard', data: { name: name(r) } }); seen(c); people(c); return {}; },
    land(c, r) { const k = boatOf(c, r.id); if (!k) return no('You are not on a boat.'); const p = posOf(c, k); const to = p && shoreFrom(p.x, p.z); if (!to) return no('Go closer to the harbor or the island.'); off(c, r.id, to); return { x: to[0], z: to[1] }; },
    cast(c, r) { if (!boatOf(c, r.id)) return no('You need a boat.'); if (!at(c, r)) return no('Find a place where fish jump.'); const t = c.now(); if (r.tmp.bite && t < r.tmp.bite + BITE) return no('Your line is already out.'); if (t - (r.tmp.cast || 0) < 1500) return no('One moment'); r.tmp.cast = t; r.tmp.bite = t + 1600 + Math.random() * 3200; r.tmp.told = false; return {}; },
    pull(c, r) {
      const t = c.now(); const b = r.tmp.bite; r.tmp.bite = null; if (!b) return { miss: 'late' }; if (t < b) return { miss: 'soon' }; if (t > b + BITE + 350) return { miss: 'late' }; const s = at(c, r); if (!s) return { miss: 'late' }; r.tmp.fished = t; const mates = [...c.on.keys()].filter((id) => id !== r.id && t - (c.people[id].tmp?.fished || 0) < 20000 && near(c, c.people[id], s.x, s.z, SHOAL_R + 2)).length; const kind = c.boats[boatOf(c, r.id)]?.kind; const luck = Math.min(0.5, mates * 0.12 + (RIDES[kind]?.luck || 0));
      const id = bites(luck, { night: r.s.minute > 1080, rain: r.s.weather === 'rain', album: r.s.fish }); const first = !r.s.fish[id]; r.s.fish[id] = (r.s.fish[id] || 0) + 1; r.count('fish'); const pay = Math.max(4, nice(base(r) * FISH[id].v * 0.4 * c.boost('sea'))); paid(c, r, pay, first ? 12 : 3); s.left--; seen(c); if (FISH[id].v > 0.9) c.news('star', `${name(r)} caught a ${FISH[id].name.toLowerCase()}!`, r.id);
      if (!c.big && Math.random() < 0.07 + mates * 0.03) openBig(c, s.x, s.z, r.id); return { fish: id, first, pay, mates };
    },
    tug(c, r) { const b = c.big; const t = c.now(); if (!b || !boatOf(c, r.id) || !near(c, r, b.x, b.z, BIG_R + 4)) return no('Nothing to pull'); if (t - (r.tmp.tug || 0) < 85) return no('Slow down'); r.tmp.tug = t; b.by[r.id] = (b.by[r.id] || 0) + 1; b.hp--; seen(c); return {}; },
    bottle(c, r, id) { const i = c.bottles.findIndex((b) => b.id === id); if (i < 0 || !boatOf(c, r.id)) return no('Somebody else got it.'); if (!near(c, r, c.bottles[i].x, c.bottles[i].z, 7)) return no('Too far'); c.bottles.splice(i, 1); c.bottleAt = c.now() + 25e3; r.s.maps = Math.min(20, r.s.maps + 1); r.changed(); seen(c); return { maps: r.s.maps }; },
    openMap(c, r) { if (r.s.dig) return no('You are already looking for a treasure.'); if (r.s.maps < 1) return no('Find a bottle at sea first. There is a map inside.'); const p = posOf(c, r.id); if (!p || !onIsle(p.x, p.z, 2)) return no('Take your map to Treasure Island.'); r.s.maps--; r.s.dig = { ...digSpot(), left: DIGS }; r.changed(); return {}; },
    dig(c, r) { return shovel(c, r, r); }, digFor(c, r, id) { const o = typeof id === 'string' && Object.hasOwn(c.people, id) ? c.people[id] : null; return o && c.on.has(id) && c.holes[id] ? shovel(c, r, o) : no('That hole is gone.'); },
  },
};
function shovel(c, r, owner) {
  const d = owner.s.dig; const t = c.now(); if (!d) return no('Open a map first.'); if (!near(c, r, d.x, d.z, 2.6)) return no('Not here'); if (t - (r.tmp.dug || 0) < 550) return no('One moment'); r.tmp.dug = t; const h = c.holes[owner.id] ||= { x: d.x, z: d.z, left: d.left, by: new Set() }; h.by.add(r.id); h.left = --d.left; c.dirty = true; seen(c); if (d.left > 0) { owner.changed(); c.push(owner); return { left: d.left }; }
  owner.s.dig = null; delete c.holes[owner.id]; const out = openChest(c, owner, h); if (owner !== r) { c.send(owner.id, { t: 'fx', type: 'chestOpen', data: out.chest }); return { left: 0 }; } return out;
}
