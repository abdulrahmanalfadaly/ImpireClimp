// Hide and seek at Market Square, shared by the server and the browser: where it is, what you can turn into, and how long everything takes.
import { STANDS } from './square-rules.js';

// The gold ring you stand in to join, and how far the game goes.
export const RING = { x: 0, z: -80, r: 6 };
export const AREA = { x0: -36, z0: -88.6, x1: 36, z1: -51.2 };
export const inRing = (x, z, m = 0.4) => Math.hypot(x - RING.x, z - RING.z) <= RING.r + m;
export const inArea = (x, z, m = 0) => x >= AREA.x0 - m && x <= AREA.x1 + m && z >= AREA.z0 - m && z <= AREA.z1 + m;
// What you can turn into, in the order of the keys 1 to 5.
export const KINDS = { bush: 'bush', bin: 'bin', bench: 'bench', flowers: 'flower box', crate: 'crate' };

export const HIDE_WAIT = 30; export const HIDE_TIME = 18; export const SEEK_TIME = 75; export const SHOW_TIME = 6; // seconds
export const ROUNDS = 3; export const LEAST = 3; // at most this many rounds, and at least this many to find: townspeople fill the empty places
export const LOOK = 3; export const HIT = 1.9; export const MISS_WAIT = 2.5; // how far away you can look, how close to the spot somebody has to be, and what a wrong guess costs
export const GIGGLE = 12; export const GIGGLE_WAIT = 6; // a giggle this close to somebody who is looking gives a point
export const PTS = { find: 3, last: 3, giggle: 1 }; export const EVERY = 10; // hiding gives a point every ten seconds
export const WIGGLES = [60, 45, 30, 20, 12, 6]; // with this many seconds left everybody who hides shivers for a moment
export const SPEED = { hide: 5.2, seek: 6.8 };
export const seekersFor = (n) => Math.max(1, Math.floor(n / 4));

// Benches and flower boxes that always stand there. You can look in those too.
export const REAL = [['bench', -6.2, -63.6], ['bench', 6.2, -63.6], ['bench', 0, -72], ['flowers', -8, -52.4], ['flowers', 8, -52.4], ['flowers', -35.2, -60], ['flowers', 35.2, -60]];
const POLES = [[-34, -53], [34, -53], [-34, -71], [34, -71], [-6.5, -71], [6.5, -71], [-13, -88], [17.5, -88], [-9, -84], [9, -84], [-17, -51.4], [-13, -51.4], [13, -51.4], [17, -51.4]];
const open = (x, z) => inArea(x, z, -1.6) && Math.hypot(x, z + 57.5) > 6.4 && Math.hypot(x + 17, z + 86) > 3 && Math.hypot(x, z + 80) > 3 && !STANDS.some(([a, b]) => Math.abs(x - a) < 3.7 && z > b - 2.1 && z < b + 2.6) && !POLES.some(([a, b]) => Math.hypot(x - a, z - b) < 1.7) && !REAL.some(([, a, b]) => Math.hypot(x - a, z - b) < 2.4);
// Every place where something can stand without being in the way.
export const SPOTS = []; for (let z = AREA.z0 + 1.8; z < AREA.z1; z += 3.5) for (let x = -34; x <= 34; x += 3.4) if (open(x, z)) SPOTS.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
export const THINGS = 34; // how many ordinary things are put down
// Puts things down for one round. Townspeople who hide get their places first.
export function layThings(bots, rnd = Math.random) {
  const kinds = Object.keys(KINDS); const l = [...SPOTS]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  const put = ([x, z], i) => { const r = (n) => Math.round(n * 100) / 100; return { kind: kinds[i % kinds.length], x: r(x + (rnd() - 0.5) * 0.9), z: r(z + (rnd() - 0.5) * 0.9), f: r(rnd() * 6.28) }; }; const all = l.slice(0, bots + THINGS).map(put); return { bots: all.slice(0, bots), things: all.slice(bots) };
}
