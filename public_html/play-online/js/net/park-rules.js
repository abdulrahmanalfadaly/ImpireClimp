// Fun Park: the track, the colour floor, the quiz and the prizes. Used by the server and by the browser.
import { ITEMS, RIDES } from '../data.js';
import { FURNITURE, STYLE, PETS } from '../content.js';
import { thingValue, itemName, itemThumb, valueOf, petStage, petValue, petTitle } from './rules.js';

export const PARK = { x0: 95, z0: -37.4, x1: 138, z1: -8 };
export const SPOT = { karts: [99, 8.6], floor: [129, -8.6], quiz: [102, -23.2], prizes: [113.5, -14.6], wheel: [118, -23.4] };

// ---- karts ----
export const TRACK = { x: 116, z: 20.4, rx: 16.6, rz: 7.8, half: 2.7 };
export const LAPS = 5; export const GATES = 8; export const RACE_MAX = 8;
export const RACE_WAIT = 20; export const RACE_TIME = 110; // seconds
export const START = -Math.PI / 2;
export const trackAt = (a, off = 0) => { const { x, z, rx, rz } = TRACK; const c = Math.cos(a); const s = Math.sin(a); const nx = c * rz; const nz = s * rx; const l = Math.hypot(nx, nz); return [x + c * rx + (nx / l) * off, z + s * rz + (nz / l) * off]; };
// The way the track goes at angle `a`, as [x, z] of length one.
export const trackDir = (a) => { const x = -Math.sin(a) * TRACK.rx; const z = Math.cos(a) * TRACK.rz; const l = Math.hypot(x, z); return [x / l, z / l]; };
export const gateAt = (n) => trackAt(START + ((n % GATES) / GATES) * Math.PI * 2);
export const gridSpot = (i) => trackAt(START - 0.09 - Math.floor(i / 2) * 0.13, i % 2 ? 1.2 : -1.2);
export const BOOSTS = [[0.55, -1.3], [2.3, 1.3], [3.9, -1.3], [5.5, 1.3]]; // angle after the start, and which side

// ---- the colour floor ----
export const FLOOR = { x: 129, z: -17, n: 7, s: 2 };
export const FLOOR_COLORS = [['Red', '#ff5d47'], ['Blue', '#2e9bff'], ['Green', '#22c58b'], ['Yellow', '#ffc83d'], ['Purple', '#8b5cf6'], ['Pink', '#ff8fc0']];
export const FLOOR_WAIT = 15; export const pickTime = (round) => Math.max(1.7, 5 - round * 0.32); export const DROP_TIME = 1.7;
export const onFloor = (x, z, m = 0) => Math.max(Math.abs(x - FLOOR.x), Math.abs(z - FLOOR.z)) <= (FLOOR.n * FLOOR.s) / 2 + m;
const tile = (x, z) => { const i = Math.floor((x - FLOOR.x) / FLOOR.s + FLOOR.n / 2); const j = Math.floor((z - FLOOR.z) / FLOOR.s + FLOOR.n / 2); return i < 0 || j < 0 || i >= FLOOR.n || j >= FLOOR.n ? -1 : j * FLOOR.n + i; };
// Standing with a toe on the right tile is good enough.
export const standsOn = (tiles, color, x, z, m = 0.4) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([a, b]) => tiles[tile(x + a, z + b)] === color);
export function layFloor(round, rnd = Math.random) { const kinds = Math.min(6, 3 + Math.floor(round / 2)); const t = Array.from({ length: FLOOR.n ** 2 }, () => Math.floor(rnd() * kinds)); const color = Math.floor(rnd() * kinds); const right = Math.max(3, 14 - round * 2); const at = t.map((_, i) => i).sort(() => rnd() - 0.5); at.forEach((i, k) => { if (k < right) t[i] = color; else if (t[i] === color) t[i] = (color + 1 + Math.floor(rnd() * (kinds - 1))) % kinds; }); return { tiles: t, color }; }

// ---- the quiz ----
export const QUIZ_WAIT = 12; export const QUIZ_ROUNDS = 6; export const ASK_TIME = 14; export const SHOW_TIME = 5;
const pick = (l, rnd) => l[Math.floor(rnd() * l.length)]; const cash = (n) => `$${n.toLocaleString('en-US')}`;
function choices(right, wrong, rnd) { const seen = new Set([right]); const out = [right]; for (const w of wrong) if (w > 0 && !seen.has(w) && out.length < 4) { seen.add(w); out.push(w); } let k = 2; while (out.length < 4) { const w = right + k++; if (!seen.has(w)) { seen.add(w); out.push(w); } } out.sort(() => rnd() - 0.5); return [out, out.indexOf(right)]; }
const round = (n) => { const p = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };
const KINDS = [
  (r) => { const it = { uid: 0, type: pick(Object.keys(ITEMS), r), cond: 'solid', stars: 1 + Math.floor(r() * 3), paid: 0, ...(r() < 0.5 ? { finish: pick(['gold', 'crystal', 'galaxy'], r) } : {}) }; const v = round(thingValue(it)); return { q: `What is this ${itemName(it).toLowerCase()} worth? It has ${it.stars} ${it.stars === 1 ? 'star' : 'stars'}.`, pic: itemThumb(it), a: v, w: [round(v * 2), round(v * 0.5), round(v * 3), round(v * 1.5)].sort(() => r() - 0.5), why: `Stars and rare finishes raise the value. This one is about ${cash(v)}.` }; },
  (r) => { const l = Object.keys(PETS).filter((k) => !PETS[k].egg); const p = { kind: pick(l, r), xp: pick([0, 5, 14, 28], r), name: '' }; p.name = PETS[p.kind].name; const v = round(petValue(p)); return { q: `What is ${petTitle(p)} worth?`, pic: `pet-${p.kind}`, a: v, w: [round(v * 2.5), round(v * 0.4), round(v * 1.6), round(v * 4)], why: `Rarer pets and older pets are worth more. ${['A baby', 'A young pet', 'A grown pet', 'A star'][petStage(p)]} like this is about ${cash(v)}.` }; },
  (r) => { const id = pick([...Object.keys(RIDES).filter((k) => !RIDES[k].tix && !RIDES[k].chest), ...Object.keys(FURNITURE).filter((k) => FURNITURE[k].cost > 40 && !FURNITURE[k].biz && !FURNITURE[k].tix && !FURNITURE[k].chest)], r); const ride = !!RIDES[id]; const v = valueOf(ride ? 'rides' : 'furniture', id); return { q: `What does the ${(ride ? RIDES : FURNITURE)[id].name.toLowerCase()} cost?`, pic: `${ride ? 'ride' : 'fur'}-${id}`, a: v, w: [round(v * 2), round(v * 0.6), round(v * 3.2)], why: `It costs ${cash(v)}.` }; },
  (r) => { const n = 2 + Math.floor(r() * 7); const c = 2 + Math.floor(r() * 6); const p = c + 1 + Math.floor(r() * 6); const a = n * (p - c); return { q: `You make ${n} lemonades for ${cash(c)} each and sell them for ${cash(p)} each. What is your profit?`, pic: 'food-lemon', a, w: [n * p, n * c, a + n], why: `Profit is what you sell for minus what it cost you: ${n} times ${cash(p - c)}.` }; },
  (r) => { const l = 100 * (1 + Math.floor(r() * 9)); const i = pick([5, 10, 20], r); const a = l + (l * i) / 100; return { q: `You borrow ${cash(l)} and pay ${i}% interest once. How much do you pay back?`, pic: 'place-bank', a, w: [l + i, l, l + (l * i) / 50], why: `${i}% of ${cash(l)} is ${cash((l * i) / 100)}, and you also pay back what you borrowed.` }; },
  (r) => { const e = 20 * (2 + Math.floor(r() * 9)); const s = pick([10, 25, 50], r); const d = 2 + Math.floor(r() * 5); const a = ((e * s) / 100) * d; return { q: `You earn ${cash(e)} a day and save ${s}% of it. How much have you saved after ${d} days?`, pic: 'place-bank', a, w: [e * d, (e * s) / 100, a * 2], why: `Every day you put away ${cash((e * s) / 100)}, ${d} times.` }; },
  (r) => { const p = 40 * (1 + Math.floor(r() * 9)); const o = pick([10, 25, 50], r); const a = p - (p * o) / 100; return { q: `${p === 80 ? 'An' : 'A'} ${cash(p)} speaker is ${o}% off. What do you pay?`, pic: 'item-boombox', a, w: [(p * o) / 100, p - o, p], why: `${o}% of ${cash(p)} is ${cash((p * o) / 100)}, and that comes off the price.` }; },
  (r) => { const b = 100 * (2 + Math.floor(r() * 7)); const f = 20 * (1 + Math.floor(r() * 4)); const s = b + f + 50 * (1 + Math.floor(r() * 6)); const a = s - b - f; return { q: `You buy a moped for ${cash(b)}, spend ${cash(f)} on repairs and sell it for ${cash(s)}. What did you really make?`, pic: 'item-moped', a, w: [s - b, s, a + 2 * f], why: `Do not forget the repairs: ${cash(s)} minus ${cash(b)} minus ${cash(f)}.` }; },
];
export function askOne(last = -1, rnd = Math.random) { let k; do { k = Math.floor(rnd() * KINDS.length); } while (k === last); const { q, pic, a, w, why } = KINDS[k](rnd); const [opts, right] = choices(a, w, rnd); return { k, q, pic, opts, right, why }; }

// ---- prizes ----
export const PRIZES = [...Object.keys(STYLE).filter((id) => STYLE[id].tix).map((id) => ['style', id, STYLE[id].tix]), ...Object.keys(FURNITURE).filter((id) => FURNITURE[id].tix).map((id) => ['fur', id, FURNITURE[id].tix]), ...Object.keys(RIDES).filter((id) => RIDES[id].tix).map((id) => ['ride', id, RIDES[id].tix]), ['pet', 'skyegg', 260]].sort((a, b) => a[2] - b[2]);
// Tickets for your place among n players. More players means more tickets.
export const winTickets = (place, n) => Math.max(3, Math.round((place === 1 ? 10 : place === 2 ? 7 : place === 3 ? 5 : 4) + (n - place) * 2));
