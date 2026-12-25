// Gliding from the city tower, shared by the server and the browser: the courses, the rings, how a glider flies, and what a flight is worth.
export const GLIDER = { x: 4.6, z: -22.8, at: [4.3, -20.7] }; // the stand in front of the tower, and where you stand to use it
export const TOWER = { x: 0, z: -30 };
export const WIND = 600; // the wind turns after this many seconds, and with it where the flight goes
export const LIFT = 7; // the wind carries you this far above the roof
export const RING = 2.6; export const TOUCH = 3.3; // how big a ring is, and how close to its middle counts
export const FLIGHT_MAX = 240; // seconds after which a flight is forgotten
export const TARGET = [[2.5, 50, 'Right on target!'], [6, 30, 'Very close to the target.'], [12, 10, 'Close to the target.']]; export const RING_PTS = 10;
export const SKY = { x0: -148, x1: 136, z0: -103, z1: 150 }; // you cannot fly out of the city

// The city's tower in `floors` floors. The roof is where models.js puts it.
export const roofOf = (floors) => 0.94 + (floors || 6) * 2.7;
export const roofHalf = (floors) => 5 - Math.floor(((floors || 6) - 1) / 4) * 0.75;
// A taller tower gets longer flights.
export const TIERS = [1, 4, 8]; export const tierOf = (floors) => TIERS.filter((n) => (floors || 6) >= n).length - 1;
export const RINGS = [5, 8, 12];
// Where each wind blows. Every tier has its own way there, as points on the ground, and the last one is the target.
export const ROUTES = [
  { id: 'square', to: 'Market Square', ways: [
    [[-22, -46], [-44, -56], [-56, -72], [-46, -84]],
    [[30, -44], [42, -64], [28, -86], [-8, -85], [-42, -86], [-60, -72], [-45, -58]],
    [[45, -45], [82, -68], [62, -94], [15, -99], [-30, -94], [-56, -80], [-40, -71], [22, -71]]] },
  { id: 'sea', to: 'the beach', ways: [
    [[0, 2], [-24, 22], [-52, 29], [-80, 30]],
    [[8, 0], [22, 16], [4, 29], [-28, 28], [-60, 29], [-88, 29], [-112, 30]],
    [[0, 5], [-25, 50], [-50, 78], [-26, 108], [24, 98], [70, 78], [92, 52], [106, 32]]] },
  { id: 'homes', to: 'Homes', ways: [
    [[-20, -43], [-60, -45], [-100, -44]],
    [[-25, -42], [-62, -45], [-95, -48], [-102, -22], [-100, 6], [-110, 30]],
    [[-25, -55], [-55, -86], [-98, -92], [-131, -76], [-142, -47], [-122, -36], [-102, -26], [-100, 4], [-110, 30]]] },
  { id: 'park', to: 'the Fun Park', ways: [
    [[20, -44], [52, -44], [82, -44], [88, -20]],
    [[30, -44], [62, -50], [88, -68], [112, -60], [116, -45], [94, -40], [88, -14], [88, 16]],
    [[45, -45], [80, -74], [115, -92], [134, -70], [118, -47], [93, -40], [88, -14], [88, 16]]] },
];
export const windAt = (ms) => { const n = Math.floor(ms / 1000 / WIND); return { route: n % ROUTES.length, left: WIND - (ms / 1000 - n * WIND) }; };

const mix = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// Everything about one flight: where you jump off, the rings with the way they face, and the target.
export function layFlight(route, floors) {
  const tier = tierOf(floors); const p = [[TOWER.x, TOWER.z], ...ROUTES[route].ways[tier]]; const pts = []; const at = (i) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 24; k++) pts.push([0, 1].map((q) => mix(at(i - 1)[q], at(i)[q], at(i + 1)[q], at(i + 2)[q], k / 24))); pts.push(p.at(-1));
  const far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const long = far.at(-1); const spot = (s) => { let i = 1; while (i < pts.length - 1 && far[i] < s) i++; const t = (s - far[i - 1]) / (far[i] - far[i - 1]); return [0, 1].map((q) => pts[i - 1][q] + (pts[i][q] - pts[i - 1][q]) * t); };
  const top = roofOf(floors) + LIFT; const n = RINGS[tier]; const first = 19; const last = long - 15; const f0 = Math.atan2(...[0, 1].map((q) => spot(8)[q] - p[0][q])); const edge = roofHalf(floors) - 0.7;
  const rings = Array.from({ length: n }, (_, i) => { const s = first + ((last - first) * i) / (n - 1); const [x, z] = spot(s); const [a, b] = spot(s - 1.5); const [c, d] = spot(s + 1.5); const u = s / long; return { x, y: Math.max(4.4, top + (3 - top) * u ** 0.92 + (i % 2 ? 0.7 : -0.3)), z, f: Math.atan2(c - a, d - b) }; });
  return { route, floors, tier, long, f: f0, from: { x: p[0][0] + Math.sin(f0) * edge * 0.8, y: roofOf(floors), z: p[0][1] + Math.cos(f0) * edge * 0.8 }, rings, target: { x: p.at(-1)[0], z: p.at(-1)[1] } };
}

// ---- how a glider flies: diving makes it fast, and speed can be turned back into height ----
export const START_SPEED = 8.5;
// `s` is { x, y, z, f, v, g, roll }: place, heading, speed, how steep (radians) and how far it leans. `mv.x` turns and `mv.y` dives (1) or pulls up (-1).
export function fly(s, mv, dt) {
  const turn = Math.max(-1, Math.min(1, mv.x || 0)); const push = Math.max(-1, Math.min(1, mv.y || 0)); s.roll += (turn - s.roll) * Math.min(1, dt * 4.5); s.f -= s.roll * 1.3 * dt;
  // Too slow to climb: the nose goes down by itself.
  const want = push > 0 ? -0.07 - push * 0.42 : -0.07 - push * 0.42 * Math.max(0, Math.min(1, (s.v - 6) / 3)); s.g += (want - s.g) * Math.min(1, dt * 3.2);
  s.v += (-9.8 * Math.sin(s.g) - 0.0078 * s.v * s.v - 15 / (s.v * s.v) - Math.max(0, s.v - 14) * 1.2) * dt; s.v = Math.max(5, Math.min(18, s.v));
  const flat = Math.cos(s.g) * s.v * dt; s.x += Math.sin(s.f) * flat; s.z += Math.cos(s.f) * flat; s.y += Math.sin(s.g) * s.v * dt + (s.up || 0) * dt; s.up = Math.max(0, (s.up || 0) - dt * 5); return s;
}
// A ring gives a push forward and up.
export const boost = (s) => { s.v = Math.max(s.v, Math.min(12, s.v + 1.2)); s.up = 2.6; };
// Whether the step from `a` to `b` went through ring `r`: 'hit', 'miss', or nothing yet.
export function through(r, a, b) { const n = [Math.sin(r.f), Math.cos(r.f)]; const d = (q) => (q.x - r.x) * n[0] + (q.z - r.z) * n[1]; const da = d(a); const db = d(b); if (Math.hypot(b.x - r.x, b.y - r.y, b.z - r.z) > 30 || da >= 0 && db >= 0 && da > 1) return null; if (da < 0 && db >= 0) { const t = da / (da - db); return Math.hypot(a.x + (b.x - a.x) * t - r.x, a.y + (b.y - a.y) * t - r.y, a.z + (b.z - a.z) * t - r.z) <= TOUCH ? 'hit' : 'miss'; } return null; }

// ---- what it is worth ----
export const landing = (flight, x, z) => TARGET.find(([r]) => Math.hypot(x - flight.target.x, z - flight.target.z) <= r) || null;
export const mostPts = (flight) => flight.rings.length * RING_PTS + TARGET[0][1];
// Short flights take less time, so they pay less.
export const TICKETS = [2, 3, 5]; export const XP = [2, 4, 6];
export const ticketsFor = (pts, flight) => (pts > 0 ? Math.max(1, Math.round((TICKETS[flight.tier] * pts) / mostPts(flight))) : 0);
export const better = (a, b) => !b || a.pts > b.pts || (a.pts === b.pts && a.s < b.s);
