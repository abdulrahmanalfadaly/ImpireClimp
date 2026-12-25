// Gliding from the tower: the flights can be flown, nobody lands in a house, and a flight cannot be cheated or used to get away.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { GLIDER, ROUTES, RINGS, RING, LIFT, WIND, FLIGHT_MAX, START_SPEED, TARGET, RING_PTS, TICKETS, SKY, windAt, layFlight, fly, boost, through, landing, mostPts, ticketsFor, better } from '../../public_html/play-online/js/net/glide-rules.js';
import { PLOTS } from '../../public_html/play-online/js/net/homes-rules.js';

const T0 = 1.8e12 - (1.8e12 % (WIND * 4000)); // the wind blows to Market Square
const town = (...names) => { let t = T0 + 1000; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t, events: false }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; }); return { c, r, sent, run: (s) => { for (let i = 0; i < s * 10; i++) { t += 100; c.tick(0.1); } } }; };
const put = (c, r, x, z, y) => c.move(r.id, [x, z, 0, 9, 0, 1, ...(y === undefined ? [] : [y])]);
const start = (g, r) => { put(g.c, r, ...GLIDER.at); const a = g.c.act(r.id, 'glideStart', []); assert.ok(!a.err, a.err); return layFlight(a.route, a.floors); };
// Somebody who steers straight for the next ring.
function pilot(f, dt = 1 / 60) {
  const s = { ...f.from, y: f.from.y + LIFT, f: f.f, v: START_SPEED, g: 0, roll: 0, up: 0 }; let next = 0; let hits = 0; let t = 0; const path = [];
  while (s.y > 0.15 && t < 120) { const was = { ...s }; const q = f.rings[next] || { ...f.target, y: 0.2 }; const d = Math.hypot(q.x - s.x, q.z - s.z); const e = Math.atan2(Math.sin(Math.atan2(q.x - s.x, q.z - s.z) - s.f), Math.cos(Math.atan2(q.x - s.x, q.z - s.z) - s.f)); fly(s, { x: -Math.max(-1, Math.min(1, e * 3)), y: -((q.y - s.y) / Math.max(d, 2) + 0.07) / 0.42 }, dt); t += dt; path.push([s.x, s.y, s.z]); const w = f.rings[next] && through(f.rings[next], was, s); if (w) { next++; if (w === 'hit') { hits++; boost(s); } } }
  return { s, t, hits, path };
}
const all = (f) => ROUTES.forEach((_, r) => { for (const n of [0, 1, 3, 4, 7, 8, 12]) f(layFlight(r, n), `${ROUTES[r].id} with ${n} floors`); });

test('every flight can be flown, on fast and slow computers', () => all((f, what) => { for (const dt of [1 / 60, 1 / 20]) { const { s, t, hits } = pilot(f, dt); assert.ok(hits >= f.rings.length - 1, `${what}: ${hits} of ${f.rings.length}`); assert.ok(landing(f, s.x, s.z), `${what} does not reach the target`); assert.ok(t > 7 && t < 60, `${what}: ${t} seconds`); } }));
test('a taller tower gives a longer flight with more rings', () => { ROUTES.forEach((_, r) => { const [a, b, c] = [2, 6, 12].map((n) => layFlight(r, n)); assert.ok(a.long < b.long && b.long < c.long); assert.deepEqual([a, b, c].map((f) => f.rings.length), RINGS); assert.ok(a.from.y < b.from.y && b.from.y < c.from.y); }); });
test('rings and targets stay clear of houses, the edge of the city and the jumping courses in the sea', () => all((f, what) => {
  for (const q of [...f.rings, f.target]) { assert.ok(q.x > SKY.x0 + RING && q.x < SKY.x1 - RING && q.z > SKY.z0 + RING && q.z < SKY.z1 - RING, `${what}: ${q.x}, ${q.z}`); const y = q.y ?? 0; for (const p of PLOTS) assert.ok(y - RING > 9 || Math.abs(q.x - p.x) > 6 + (y ? 0 : 1) || Math.abs(q.z - p.z) > 5, `${what} at a house: ${q.x}, ${y}, ${q.z}`); assert.ok(y - RING > 12 || q.x < -96 || q.x > 74 || q.z < 34 || q.z > 66, `${what} in a jumping course: ${q.x}, ${y}, ${q.z}`); }
}));
test('the wind turns every ten minutes and comes round', () => { const l = [0, 1, 2, 3, 4].map((i) => windAt(T0 + i * WIND * 1000)); assert.deepEqual(l.map((w) => w.route), [0, 1, 2, 3, 0]); assert.equal(l[0].left, WIND); const g = town('Ana'); assert.equal(g.c.wind, 0); g.run(WIND + 2); assert.equal(g.c.wind, 1); assert.ok(g.sent.some(([, m]) => m.t === 'part' && m.name === 'glide' && m.data.route === 1)); });
test('a whole flight: rings, the target, tickets and a record that is kept', () => {
  const g = town('Ana', 'Ben'); const { c, r: [a, b] } = g; put(c, a, 40, 40); assert.ok(c.act(a.id, 'glideStart', []).err, 'only at the tower'); a.s.ride = 'scooter'; const f = start(g, a); assert.deepEqual([c.profile(a).ride, c.profile(a).pet, c.profile(a).glide], [null, null, 1]);
  f.rings.forEach((q, i) => { g.run(2); put(c, a, q.x, q.z, q.y); assert.equal(c.act(a.id, 'glideRing', [i]).hits, i + 1); assert.ok(c.act(a.id, 'glideRing', [i]).err, 'once'); }); g.run(2); put(c, a, f.target.x + 1, f.target.z); const end = c.act(a.id, 'glideLand', [f.target.x + 1, f.target.z]);
  assert.equal(end.pts, mostPts(f)); assert.equal(end.tickets, TICKETS[f.tier]); assert.equal(a.s.tickets, end.tickets); assert.ok(end.best); assert.equal(c.profile(a).ride, 'scooter'); assert.ok(c.act(a.id, 'glideLand', [f.target.x, f.target.z]).err, 'once');
  start(g, b); g.run(3); put(c, b, 10, -40); const low = c.act(b.id, 'glideLand', [10, -40]); assert.deepEqual([low.pts, low.tickets, low.best], [0, 0, false]); const again = new City(JSON.parse(JSON.stringify(c.pack())), { send() {}, now: () => T0, events: false }); assert.equal(again.glideBest[`square${f.tier}`].name, 'Ana');
});
test('no rings from the ground, from far away, or faster than a glider', () => {
  const g = town('Ana'); const { c, r: [a] } = g; assert.ok(c.act(a.id, 'glideRing', [0]).err); assert.ok(c.act(a.id, 'glideLand', [0, 0]).err); const f = start(g, a); const q = f.rings.at(-1); const l = f.rings.length - 1; put(c, a, q.x, q.z, q.y); assert.match(c.act(a.id, 'glideRing', [l]).err, /quick/); assert.match(c.act(a.id, 'glideLand', [q.x, q.z]).err, /quick/); g.run(30); put(c, a, q.x, q.z); assert.match(c.act(a.id, 'glideRing', [l]).err, /far/); put(c, a, q.x + 20, q.z, q.y); assert.match(c.act(a.id, 'glideRing', [l]).err, /far/); for (const x of ['0', -1, 99, 0.5, null, {}, 'constructor']) assert.ok(c.act(a.id, 'glideRing', [x]).err); for (const x of [NaN, null, '4', undefined]) assert.ok(c.act(a.id, 'glideLand', [x, 0]).err); put(c, a, q.x, q.z, q.y); assert.equal(c.act(a.id, 'glideRing', [l]).hits, 1); assert.ok(c.act(a.id, 'glideRing', [0]).err, 'no going back');
});
test('a flight ends when somebody stops, leaves, or takes too long', () => { const g = town('Ana'); const { c, r: [a] } = g; start(g, a); assert.ok(!c.act(a.id, 'glideEnd', []).err); assert.equal(c.flights.size, 0); start(g, a); g.run(FLIGHT_MAX + 1); assert.equal(c.flights.size, 0); start(g, a); c.leave(a.id); assert.equal(c.flights.size, 0); });
test('the tower is no way out of a chase, a trade or a game', () => {
  const g = town('Ana', 'Ben'); const { c, r: [a, b] } = g; put(c, a, ...GLIDER.at); const run = { id: 'r1', thief: a.id, victim: b.id, state: 'run', bag: 5, since: 0, until: Infinity, touch: 0, hide: { at: [0, 0] }, last: { x: GLIDER.at[0], z: GLIDER.at[1] } }; c.runs.push(run); assert.ok(c.act(a.id, 'glideStart', []).err); run.state = 'grab'; assert.ok(c.act(a.id, 'glideStart', []).err); c.runs = [];
  c.race = { ids: [a.id], phase: 'go' }; assert.match(c.act(a.id, 'glideStart', []).err, /game/); c.race = null; c.trucks[a.id] = { line: [] }; assert.match(c.act(a.id, 'glideStart', []).err, /truck/); delete c.trucks[a.id]; assert.ok(!c.act(a.id, 'glideStart', []).err);
});
test('somebody who flies over a thief does not catch them', () => {
  const g = town('Ana', 'Ben', 'Cas'); const { c, r: [a, b, d] } = g; const at = [20, 3]; put(c, b, -40, 3); put(c, a, ...at); c.runs.push({ id: 'r1', thief: a.id, victim: b.id, state: 'run', bag: 5, since: c.now(), until: c.now() + 6e4, touch: 0, hide: { name: 'x', at: [100, 3] }, last: { x: at[0], z: at[1] } }); c.move(d.id, [...at, 0, 9, 0, 0, 12]); g.run(1); assert.equal(c.runs.length, 1); c.move(d.id, [...at, 0, 0, 0, 0]); g.run(1); assert.equal(c.runs.length, 0);
});
test('a flight does not walk the pet', () => { const g = town('Ana'); const { c, r: [a] } = g; a.s.pals.push({ uid: 9, kind: 'dog', name: 'Rex', xp: 0, did: {} }); a.s.pal = 9; start(g, a); for (let i = 0; i < 200; i++) put(c, a, (i % 40) * 2, 10, 15); assert.ok(!a.s.pals[0].did.walk); });
test('points and records', () => { const f = layFlight(0, 12); assert.equal(ticketsFor(0, f), 0); assert.equal(ticketsFor(RING_PTS, f), 1); assert.equal(landing(f, f.target.x + TARGET[0][0] - 0.1, f.target.z)[1], TARGET[0][1]); assert.equal(landing(f, f.target.x + 13, f.target.z), null); assert.ok(better({ pts: 10, s: 9 }, null) && better({ pts: 10, s: 8 }, { pts: 10, s: 9 }) && !better({ pts: 10, s: 9 }, { pts: 10, s: 9 })); });
