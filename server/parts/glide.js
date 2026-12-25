// Gliding from the city tower: who is in the air, which rings they went through, and the record for every flight.
import { no, near } from '../tools.js';
import { towerFloors } from '../../public_html/play-online/js/net/rules.js';
import { GLIDER, ROUTES, TIERS, FLIGHT_MAX, RING_PTS, XP, windAt, layFlight, landing, ticketsFor, better } from '../../public_html/play-online/js/net/glide-rules.js';

const FAST = 26; // no glider is faster than this, in metres for each second
const seen = (c) => { c.fresh.glide = true; }; const over = (c, id) => { if (!c.flights.delete(id)) return; c.fresh.people = true; };
// Games and shifts that you cannot fly away from.
const playing = (c, id) => [c.race, c.floor, c.quiz, c.hide?.phase === 'wait' ? null : c.hide, c.fire, ...Object.values(c.yards || {})].some((g) => g?.ids?.includes(id));

export default {
  name: 'glide',
  load(c, d) {
    c.flights = new Map(); c.glideBest = {}; c.wind = windAt(c.now()).route;
    ROUTES.forEach((r) => TIERS.forEach((_, i) => { const b = d?.glide?.[r.id + i]; if (b && Number.isFinite(b.pts) && Number.isFinite(b.s) && typeof b.name === 'string') c.glideBest[r.id + i] = { id: b.id, name: b.name, pts: b.pts, s: b.s }; }));
  },
  pack(c) { return { glide: c.glideBest }; },
  feed(c) { const { route, left } = windAt(c.now()); return { route, left, best: c.glideBest }; },
  // In the air there is no room for a ride or a pet.
  profile(c, r) { return c.flights.has(r.id) ? { ride: null, pet: null, glide: 1 } : {}; },
  tick(c) { const { route } = windAt(c.now()); if (route !== c.wind) { c.wind = route; seen(c); } for (const [id, q] of c.flights) if (c.now() > q.at + FLIGHT_MAX * 1000) over(c, id); },
  leave(c, r) { over(c, r.id); },
  quiet: ['glideStart', 'glideRing', 'glideEnd'],
  actions: {
    glideStart(c, r) {
      const id = r.id; if (c.flights.has(id)) over(c, id); if (!near(c, r, ...GLIDER.at, 9)) return no('Come to the glider at the city tower first.');
      // The tower is no way out of a robbery, for either side.
      if (c.runs.some((q) => q.thief === id || (q.victim === id && q.told && q.state === 'grab'))) return no('Not now.'); if (c.tradeOf(id)?.state === 'open') return no('Finish your trade first.'); if (c.trucks[id]) return no('Close your food truck first.'); if (c.boats[id] || playing(c, id)) return no('Finish your game first.');
      const { route } = windAt(c.now()); const flight = layFlight(route, towerFloors(c.total())); c.flights.set(id, { flight, at: c.now(), next: 0, hits: 0, last: { t: c.now(), ...flight.from } }); c.fresh.people = true; return { route, floors: flight.floors };
    },
    // Ring number i. Missed rings are left out, but nobody can go back for one, or be quicker than the wind.
    glideRing(c, r, i) {
      const q = c.flights.get(r.id); const g = Number.isInteger(i) && q?.flight.rings[i]; if (!g || i < q.next) return no('Not now'); const p = c.on.get(r.id)?.pos; const t = c.now(); if (!p || p.y === null || Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z) > 9) return no('Too far');
      if (Math.hypot(g.x - q.last.x, g.z - q.last.z) > ((t - q.last.t) / 1000) * FAST + 6) return no('Too quick'); q.next = i + 1; q.hits++; q.last = { t, x: g.x, z: g.z }; return { hits: q.hits };
    },
    glideLand(c, r, x, z) {
      const q = c.flights.get(r.id); if (!q) return no('That flight is over.'); if (!Number.isFinite(x) || !Number.isFinite(z) || !near(c, r, x, z, 7)) return no('Too far'); const s = Math.round((c.now() - q.at) / 100) / 10; if (Math.hypot(x - q.last.x, z - q.last.z) > ((c.now() - q.last.t) / 1000) * FAST + 6) return no('Too quick');
      const { flight, hits } = q; over(c, r.id); const spot = landing(flight, x, z); const pts = hits * RING_PTS + (spot?.[1] || 0); const tickets = ticketsFor(pts, flight); const to = ROUTES[flight.route]; const key = to.id + flight.tier; const mine = { id: r.id, name: r.s.player.name, pts, s }; const best = pts > 0 && better(mine, c.glideBest[key]);
      if (best) { const old = c.glideBest[key]; c.glideBest[key] = mine; seen(c); if (old && old.id !== r.id) c.news('trophy', `${mine.name} beat ${old.name}'s gliding record to ${to.to}: ${pts} points`, r.id, GLIDER.at); }
      if (tickets) { r.s.tickets += tickets; r.gainXp(XP[flight.tier]); r.changed(); } c.dirty = true; return { hits, n: flight.rings.length, pts, tickets, s, best, spot: spot?.[2] || null };
    },
    glideEnd(c, r) { over(c, r.id); return {}; },
  },
};
