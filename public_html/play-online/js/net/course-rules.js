// Jumping courses in the sea in front of the beach, shared by the server and the browser: where they are, what they are built from, and what you can stand on.
import { RUN, TOP, STEP, airTime } from './jump.js';

// ---- the places. The gate is on the beach, and the course goes out over the water. ----
export const W = 18; export const D = 28; export const Z0 = 36; // how big a place is, in cells of one metre, and where it starts
export const GATE = 32.2; // where you stand to use a gate
export const SITES = [{ id: 'city', x: -17 }, { id: 'c1', x: 15.5 }, { id: 'c2', x: -37 }, { id: 'c3', x: 36 }, { id: 'c4', x: -58 }, { id: 'c5', x: 59 }, { id: 'c6', x: -77 }];
export const ZONE = { x0: -88, x1: 70, z: 66 }; // boats stay out of here
export const siteOf = (id) => SITES.find((s) => s.id === id) || null;
// From a place on the course to a place in the city, and back.
export const toCity = (site, x, z) => [site.x - W / 2 + x, Z0 + z];
export const toCourse = (site, x, z) => [x - site.x + W / 2, z - Z0];
export let SITE_COST = 120; export const setSiteCost = (n) => { SITE_COST = n; }; export const PRICE_MAX = 500; export const PIECES_MAX = 30; export const HIGH = 9; // money, money, how many pieces, and metres

// ---- the pieces: width and depth in cells, the name, and what it does ----
export const KINDS = {
  block: { w: 2, d: 2, name: 'Block', note: 'Good for everything' },
  step: { w: 1, d: 1, name: 'Small step', note: 'Aim well' },
  beam: { w: 1, d: 4, name: 'Beam', note: 'Walk straight' },
  bounce: { w: 2, d: 2, name: 'Trampoline', note: 'Throws you up high', bounce: 14.4 },
  slide: { w: 2, d: 2, name: 'Sliding block', note: 'Goes back and forth', far: 3 },
  shaky: { w: 2, d: 2, name: 'Shaky block', note: 'Falls soon after you land' },
  spin: { w: 5, d: 5, name: 'Spinning bar', note: 'Jump over the bar', round: true },
  rest: { w: 3, d: 3, name: 'Checkpoint', note: 'If you fall, you come back here' },
  finish: { w: 3, d: 3, name: 'Finish', note: 'Every course needs one', once: true },
};
export const COLORS = ['#ff5d47', '#ffc02e', '#22c58b', '#2e9bff', '#8b5cf6', '#ff7eb6'];
export const START = { k: 'start', x: 7, z: 0, y: 1, r: 0, w: 4, d: 3 };
export const SOLE = 0.28; // how far your feet may stick out over an edge
export const CYCLE = 6000; // everything that moves is back at the same place after this many milliseconds
export const SHAKE = 0.7; export const GONE = 2.6; // seconds until a shaky block falls, and until it is back
export const BAR = { long: 2.35, low: 0.18, high: 0.72 }; // half its length, and from where to where above the floor it hits you
export const barTurn = (t) => (t / 4000) * Math.PI * 2;
const size = (p) => { const k = p.k === 'start' ? START : KINDS[p.k]; return p.r % 2 ? [k.d, k.w] : [k.w, k.d]; };
// The middle of a piece and how big it is. A sliding block takes all the room it slides through when `whole` is set.
export function spotOf(p, whole = false) { let [a, b] = size(p); const x = p.x + a / 2; const z = p.z + b / 2; const { far } = KINDS[p.k] || {}; if (whole && far) { if (p.r % 2) b += far * 2; else a += far * 2; } return { x, z, a, b }; }
// How far a sliding block is from its middle at a moment, in milliseconds of the city's clock.
export function slip(p, t) { const { far } = KINDS[p.k] || {}; if (!far) return [0, 0]; const s = far * Math.sin((t / CYCLE + p.x * 0.13 + p.z * 0.29) * Math.PI * 2); return p.r % 2 ? [0, s] : [s, 0]; }
const under = (p, x, z, t, m) => { const s = spotOf(p); const [u, v] = slip(p, t); const dx = x - s.x - u; const dz = z - s.z - v; return KINDS[p.k]?.round ? Math.hypot(dx, dz) <= s.a / 2 + m : Math.abs(dx) <= s.a / 2 + m && Math.abs(dz) <= s.b / 2 + m; };
// The highest piece under somebody's feet that is not above `y`. `gone(i)` says which shaky blocks are down. Piece -1 is the start.
export function standOn(pieces, x, z, y, t, gone = () => false) {
  let best = null; const see = (p, i) => { if (p.y <= y && (!best || p.y > best.y) && !gone(i) && under(p, x, z, t, SOLE)) best = { y: p.y, i, k: p.k, bounce: KINDS[p.k]?.bounce || 0 }; };
  see(START, -1); pieces.forEach(see); return best;
}
// The clock runs as soon as you are not over the first platform any more.
export const overStart = (x, z) => under(START, x, z, 0, SOLE);
// Which piece somebody seems to be on, a little generous, because the city hears about them only ten times a second.
export function touches(pieces, x, z, y, t) { let best = null; [START, ...pieces].forEach((p, i) => { const d = Math.abs(p.y - y); if (d > 0.8) return; const s = spotOf(p, true); if (Math.abs(x - s.x) > s.a / 2 + 0.75 || Math.abs(z - s.z) > s.b / 2 + 0.75) return; if (!best || d < best.d) best = { d, i: i - 1, k: p.k }; }); return best; }
// Whether the spinning bar hits somebody, and which way it throws them.
export function barHit(p, x, z, y, t) {
  if (p.k !== 'spin' || y > p.y + BAR.high || y < p.y - 0.4) return null; const s = spotOf(p); const dx = x - s.x; const dz = z - s.z; const d = Math.hypot(dx, dz); if (d > BAR.long + 0.3 || d < 0.05) return null;
  const a = barTurn(t); const along = dx * Math.cos(a) - dz * Math.sin(a); const side = dx * Math.sin(a) + dz * Math.cos(a); if (Math.abs(side) > 0.42 || d < 0.6) return null;
  const f = Math.sign(along); const px = -Math.sin(a) * f; const pz = -Math.cos(a) * f; const n = Math.hypot(px + (dx / d) * 0.8, pz + (dz / d) * 0.8); return [(px + (dx / d) * 0.8) / n, (pz + (dz / d) * 0.8) / n];
}

// ---- building ----
const inside = (p) => { const s = spotOf(p, true); return s.x - s.a / 2 >= 0 && s.x + s.a / 2 <= W && s.z - s.b / 2 >= 0 && s.z + s.b / 2 <= D; };
const cross = (p, q) => { if (Math.abs(p.y - q.y) >= 2.5) return false; const a = spotOf(p, true); const b = spotOf(q, true); return Math.abs(a.x - b.x) < (a.a + b.a) / 2 - 0.01 && Math.abs(a.z - b.z) < (a.b + b.b) / 2 - 0.01; };
export const fits = (pieces, p, skip = null) => p.y >= 0.5 && p.y <= HIGH && inside(p) && !cross(p, START) && !pieces.some((q) => q !== skip && q !== p && cross(p, q));
// Checks a course that came from a browser, piece by piece. Answers a clean copy, or nothing.
export function saneCourse(raw) {
  if (!Array.isArray(raw) || raw.length > PIECES_MAX) return null; const out = [];
  for (const q of raw) {
    if (!q || typeof q.k !== 'string' || !Object.hasOwn(KINDS, q.k)) return null; const p = { k: q.k, x: q.x, z: q.z, y: q.y, r: q.r, c: q.c };
    if (![p.x, p.z, p.r, p.c, p.y * 2].every(Number.isInteger) || p.r < 0 || p.r > 3 || p.c < 0 || p.c >= COLORS.length || !fits(out, p) || (KINDS[p.k].once && out.some((o) => o.k === p.k))) return null; out.push(p);
  } return out;
}
// Only a change of colour does not make it another course.
export const sameWay = (a, b) => JSON.stringify(a.map(({ c, ...p }) => p)) === JSON.stringify(b.map(({ c, ...p }) => p));

// ---- can it be done? This is a hint while you build. The proof is that you finish it yourself. ----
export const canJump = (p, q) => {
  const a = spotOf(p, true); const b = spotOf(q, true); const gap = Math.hypot(Math.max(0, Math.abs(a.x - b.x) - (a.a + b.a) / 2), Math.max(0, Math.abs(a.z - b.z) - (a.b + b.b) / 2)); const up = q.y - p.y; const v = KINDS[p.k]?.bounce;
  if (up <= STEP && gap === 0) return true; return up <= (v ? (v * v) / 48 : TOP) - 0.12 && gap <= airTime(up, v || undefined) * RUN * 0.86 + SOLE;
};
// Which pieces you can get to from the start, by their number.
export function reach(pieces) { const got = new Set(); const todo = [START]; while (todo.length) { const p = todo.pop(); pieces.forEach((q, i) => { if (!got.has(i) && canJump(p, q)) { got.add(i); if (q.k !== 'finish') todo.push(q); } }); } return got; }
// A good place for the next piece: one easy jump further, on from the last one. The course turns around by itself at the edge.
export function nextSpot(pieces, k, from = pieces.findLast((p) => p.k !== 'finish') || START, c = 0, deep = true) {
  const s = spotOf(from, true); const before = pieces[pieces.indexOf(from) - 1] || START; const w = spotOf(before, true); const ways = [[s.x - w.x, s.z - w.z], [0, 1], [1, 0], [-1, 0], [0, -1]].map(([x, z]) => (Math.abs(x) > Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z) || 1]));
  const best = []; for (const up of [0.5, 0, 1, -0.5, -1.5, -2.5]) for (const gap of [2, 3, 1]) ways.forEach(([dx, dz], n) => { for (const r of dx ? [1, 0] : [0, 1]) for (const off of [0, 1, -1, 2, -2, 3, -3]) best.push({ dx, dz, gap, up, r, off, cost: n * 3 + Math.abs(gap - 2) * 2 + Math.abs(up - 0.5) * 4 + Math.abs(off) + (r === (dx ? 1 : 0) ? 0 : 1) }); });
  best.sort((a, b) => a.cost - b.cost); for (const o of best) { const p = { k, x: 0, z: 0, y: Math.max(0.5, Math.min(HIGH, from.y + (KINDS[from.k]?.bounce ? 2.5 : o.up))), r: o.r, c }; const e = spotOf(p, true); const t = spotOf(p); const x = s.x + o.dx * (s.a / 2 + o.gap + e.a / 2) + (o.dz ? o.off : 0); const z = s.z + o.dz * (s.b / 2 + o.gap + e.b / 2) + (o.dx ? o.off : 0); p.x = Math.round(x - t.a / 2); p.z = Math.round(z - t.b / 2); if (fits(pieces, p) && canJump(from, p)) return p; }
  // No room there. Then it goes next to an earlier piece, or else anywhere.
  if (deep) for (let i = pieces.indexOf(from) - 1; i >= -1; i--) { const p = nextSpot(pieces, k, pieces[i] || START, c, false); if (p) return p; } else return null;
  for (let y = 1; y <= HIGH; y += 1) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const p = { k, x, z, y, r: 0, c }; if (fits(pieces, p)) return p; } return null;
}

// The one that is always there, so there is something to try from the first day.
export const READY = [['block', 9, 5, 1.5, 0, 0], ['block', 9, 9, 2, 0, 1], ['beam', 9, 13, 2, 0, 2], ['step', 9, 19, 2.5, 0, 3], ['rest', 8, 22, 3, 0, 4], ['slide', 13, 22, 3, 1, 5], ['shaky', 13, 14, 3.5, 0, 0], ['bounce', 13, 10, 3, 0, 4], ['rest', 13, 4, 6.5, 0, 4], ['spin', 6, 3, 6.5, 0, 3], ['step', 3, 4, 7, 0, 1], ['finish', 1, 8, 7.5, 0, 2]].map(([k, x, z, y, r, c]) => ({ k, x, z, y, r, c }));

// ---- playing ----
export const SPEED = RUN; // everybody runs a course on foot, whatever they own
export const TRY_TIME = 600e3; // nobody stays on a course longer than this
export const TRACK_MAX = 900; // a run is remembered at ten steps a second, up to a minute and a half
export const ticketsFor = (pieces) => 3 + Math.min(5, Math.floor(pieces.length / 4));
export const clockTime = (ms) => { const s = ms / 1000; return s < 60 ? `${s.toFixed(1)} seconds` : `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`; };
// How hard a course turned out to be: falls for every time somebody made it.
export const hardness = (c) => { if (c.wins + c.falls < 3) return null; const f = c.falls / Math.max(1, c.wins); return f < 1 ? 'Easy' : f < 4 ? 'Tricky' : f < 10 ? 'Hard' : 'Very hard'; };
// Where somebody was at a moment of a remembered run: { x, z, y, f, v, vy }. A run is a flat list of time, x, z, y.
export function along(track, ms, from = 0) {
  let i = Math.max(0, from - 4); while (i + 8 < track.length && track[i + 4] <= ms) i += 4; const [t0, x0, z0, y0, t1 = t0, x1 = x0, z1 = z0, y1 = y0] = track.slice(i, i + 8); const u = t1 > t0 ? Math.max(0, Math.min(1, (ms - t0) / (t1 - t0))) : 0; const far = Math.hypot(x1 - x0, z1 - z0); const s = Math.max(0.05, (t1 - t0) / 1000);
  return { i, x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, y: y0 + (y1 - y0) * u, f: far > 0.05 ? Math.atan2(x1 - x0, z1 - z0) : null, v: far / s, vy: (y1 - y0) / s };
}

// ---- townspeople who come to try ----
export const GUESTS_DAY = 8; // at most this many on one course in a city day
export const guestPays = (pay) => Math.max(3, Math.round(pay * 0.16)); // what they find a fair price, for the shifts the owner could work
export const guestComes = (price, fair) => Math.max(0, Math.min(1, 1.3 - (price / fair) * 0.65));
