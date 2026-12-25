// The things you can turn into for hide and seek. An ordinary one and one with somebody in it look exactly the same, until it moves.
import { Kit } from '../kit.js';
import { planter, bench } from '../town.js';

const MAKE = {
  bush(k) { for (const [r, c, x, y, z] of [[0.7, '#3fa35b', 0, 0.6, 0], [0.52, '#55bd72', 0.28, 1.05, 0.08], [0.46, '#4fb56a', -0.34, 0.95, 0]]) k.rock(r, c, x, y, z, { detail: 1 }); for (let i = 0; i < 9; i++) k.ball(0.1, '#ff7eb6', Math.cos(i * 1.3) * 0.64, 0.55 + (i % 4) * 0.19, Math.sin(i * 1.3) * 0.57, { seg: 6, rows: 5 }); },
  bin(k) { k.cyl(0.52, 0.44, 1.2, '#2e7bff', 0, 0, 0, { seg: 18 }); k.cyl(0.57, 0.57, 0.13, '#1b2747', 0, 1.2, 0, { seg: 18 }); k.cyl(0.12, 0.12, 0.09, '#1b2747', 0, 1.33, 0, { seg: 10 }); k.box(0.5, 0.5, 0.06, '#ffffff', 0, 0.3, 0.45, { round: 0.02 }); },
  bench(k) { bench(k, 0, 0); }, flowers(k) { planter(k, 0, 0); },
  crate(k) { k.box(1.25, 1.1, 1.25, '#c98a4e', 0, 0, 0, { round: 0.04 }); for (const y of [0, 0.93]) for (const s of [-1, 1]) { k.box(1.35, 0.18, 0.1, '#8a5a33', 0, y, s * 0.63); k.box(0.1, 0.18, 1.35, '#8a5a33', s * 0.63, y, 0); } for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(0.16, 1.1, 0.16, '#8a5a33', s * 0.6, 0, q * 0.6); },
};
export const makeThing = (kind) => { const k = new Kit(); MAKE[kind](k); return k.build(); };
// Where the eyes look out: height, how far to the front, and how big.
const EYES = { bush: [0.85, 0.72, 0.15], bin: [1, 0.52, 0.13], bench: [0.86, -0.12, 0.13], flowers: [0.42, 0.58, 0.14], crate: [0.66, 0.66, 0.15] };
export function makeEyes(kind) { const [y, z, r] = EYES[kind]; const k = new Kit(); for (const s of [-1, 1]) { k.ball(r, '#ffffff', s * r * 1.2, y, z, { s: [1, 1.2, 0.6] }); k.ball(r * 0.52, '#1c1a24', s * r * 1.2, y, z + r * 0.48, { s: [1, 1.2, 0.6] }); } return k.build({ shadow: false }); }
export function makeLegs() { const k = new Kit(); for (const s of [-1, 1]) { k.box(0.2, 0.42, 0.2, '#34416b', s * 0.17, 0, 0, { round: 0.07 }); k.box(0.23, 0.13, 0.36, '#ffffff', s * 0.17, 0, 0.07, { round: 0.05 }); } return k.build({ shadow: false }); }
// Floats over whoever is looking.
export function makeGlass() { const k = new Kit(); k.torus(0.34, 0.075, '#ffc83d', 0, 0.75, 0, { seg: 24, g: 'shiny' }); k.cyl(0.32, 0.32, 0.03, '#bfeaff', 0, 0.735, 0, { r: [Math.PI / 2, 0, 0], g: 'shiny' }); k.cyl(0.06, 0.08, 0.5, '#ff5d47', 0, -0.08, 0, { seg: 10 }); return k.build({ shadow: false }); }
