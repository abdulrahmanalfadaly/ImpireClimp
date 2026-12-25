// The harbor, the open sea and Treasure Island. Used by the server and by the browser.
import { FISH } from '../content.js';
import { RIDES } from '../data.js';
import { ZONE } from './course-rules.js';

export const DOCK = { x: 88, w: 2, z0: 31, z1: 53 }; export const BOATHOUSE = [88, 29.4]; export const ISLE = { x: -52, z: 100, r: 17 }; export const WATER = { x0: -150, x1: 156, z0: 40, z1: 168 };
export const BERTHS = [[93.5, 48], [82.5, 48], [93.5, 41], [82.5, 41], [88, 58], [98.5, 48]];
export const BOATS = Object.keys(RIDES).filter((id) => RIDES[id].sea);
// What stands on the island: x, z and size.
export const ROCKS = [[-59, 91, 2.6], [-43, 108, 2], [-64, 104, 1.6], [-47, 92, 0.6], [-56, 108.5, 0.6], [-40.5, 97, 0.6], [-62, 97.5, 0.6], [-50, 113, 0.6], [-52, 99, 1.7]];
export const onDock = (x, z, m = 0) => Math.abs(x - DOCK.x) <= DOCK.w + m && z > DOCK.z0 && z <= DOCK.z1 + m;
export const onIsle = (x, z, m = 0) => Math.hypot(x - ISLE.x, z - ISLE.z) <= ISLE.r + m;
export const onPier = (x, z, m = 0) => Math.abs(x) <= 2.4 + m && z <= 50.4 + m;
export const atSea = (x, z) => z > 33.8 && !onDock(x, z, 0.6) && !onIsle(x, z) && !onPier(x, z);
// Keeps a boat on the water.
export function float(p, r = 1.6) {
  p.x = Math.max(WATER.x0, Math.min(WATER.x1, p.x)); p.z = Math.max(WATER.z0, Math.min(WATER.z1, p.z)); const dx = p.x - ISLE.x; const dz = p.z - ISLE.z; const d = Math.hypot(dx, dz) || 1; const m = ISLE.r + 0.6 + r; if (d < m) { p.x = ISLE.x + (dx / d) * m; p.z = ISLE.z + (dz / d) * m; }
  for (const [x, w, z] of [[DOCK.x, DOCK.w, DOCK.z1], [0, 2.4, 50.4]]) if (Math.abs(p.x - x) < w + r && p.z < z + r) { if (z + r - p.z < w + r - Math.abs(p.x - x)) p.z = z + r; else p.x = x + Math.sign(p.x - x || 1) * (w + r); }
  // The jumping courses stand in the water in front of the beach.
  if (p.x > ZONE.x0 - r && p.x < ZONE.x1 + r && p.z < ZONE.z + r) { const l = [p.x - ZONE.x0 + r, ZONE.x1 + r - p.x, ZONE.z + r - p.z]; const m = Math.min(...l); if (m === l[2]) p.z = ZONE.z + r; else p.x = m === l[0] ? ZONE.x0 - r : ZONE.x1 + r; }
}
// Where you can step off: [x, z], or nothing.
export function shoreFrom(x, z) { if (Math.hypot(x - DOCK.x, z - 46) < 15) return [DOCK.x, Math.max(36, Math.min(DOCK.z1 - 1, z))]; const d = Math.hypot(x - ISLE.x, z - ISLE.z); if (d < ISLE.r + 7) return [ISLE.x + ((x - ISLE.x) / d) * (ISLE.r - 1.6), ISLE.z + ((z - ISLE.z) / d) * (ISLE.r - 1.6)]; return null; }

const rand = (a, b) => a + Math.random() * (b - a);
export function seaSpot(far = []) { for (let i = 0; i < 60; i++) { const x = rand(-125, 135); const z = rand(x > ZONE.x0 - 10 && x < ZONE.x1 + 10 ? ZONE.z + 11 : 54, 135); if (Math.hypot(x - ISLE.x, z - ISLE.z) < ISLE.r + 9 || Math.hypot(x - DOCK.x, z - 46) < 20 || far.some((q) => Math.hypot(q.x - x, q.z - z) < 24)) continue; return { x: Math.round(x), z: Math.round(z) }; } return { x: 20, z: 84 }; }
export function digSpot() { for (let i = 0; i < 80; i++) { const a = rand(0, Math.PI * 2); const d = Math.sqrt(rand(0.04, 0.7)) * ISLE.r; const x = ISLE.x + Math.cos(a) * d; const z = ISLE.z + Math.sin(a) * d; if (ROCKS.some(([u, v, r]) => Math.hypot(u - x, v - z) < r + 1.5)) continue; return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }; } return { x: ISLE.x + 7, z: ISLE.z }; }
export const warmth = (d) => (d < 1.9 ? 3 : d < 5 ? 2 : d < 10 ? 1 : 0);

export const SHOALS = 4; export const SHOAL_R = 9; export const SHOAL_TIME = 120; export const BOTTLES = 5; export const BITE = 1100; export const DIGS = 6; export const BIG_TIME = 16; export const BIG_R = 18;
export const bigSize = (n) => 34 + 24 * (Math.max(1, n) - 1);
// Friends fishing at the same place make rare fish more likely.
export function bites(luck, { night, rain, album = {} } = {}) { const p = Math.min(1, 0.5 + luck); const l = Object.entries(FISH).filter(([, f]) => f.far <= p && (!f.night || night) && (!f.rain || rain)).map(([id, f]) => [id, (1 / (0.35 + f.v)) * (1 + luck * f.v * 2) * (f.shoe ? 0.3 : 1) * (album[id] ? 1 : 1.3)]); let r = Math.random() * l.reduce((a, x) => a + x[1], 0); for (const [id, w] of l) { r -= w; if (r <= 0) return id; } return 'sardine'; }
// What can be inside a treasure chest, out of 100.
export const CHEST = [['cash', 42], ['fur', 30], ['item', 14], ['style', 10], ['ship', 4]];
export const LOOT = { fur: ['shipwheel', 'pearl', 'chestbox', 'anchor'], style: ['pirate', 'patch'] };
