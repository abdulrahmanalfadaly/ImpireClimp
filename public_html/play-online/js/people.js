// The players. They are built more like real people than the townspeople in models.js, so you can tell them apart from far away.
// Same colours and materials as the rest of the city, but with knees, elbows, hands, a face and real clothes.
import * as THREE from 'three';
import { Fine, coarse, loft, tube, lock, shade, twoWay, boned, whole } from './loft.js';
import { SKINS } from './models.js';
import { dress, capOn, covered } from './outfits.js';
import { RIDES } from './data.js';

const PI = Math.PI;
const HIP = 0.88; const HEAD = 1.475; const SHOULDER = [0.2, 1.345];
const REACH = 1.9; // nothing somebody wears or does goes further than this from their middle
const TALL = 0.955; const BIG = 1.17; // a little shorter, with a slightly bigger head, so they still fit into the city

const SKULL = [[0, 0.05, 0.05, 0, 0.062], [0.022, 0.083, 0.092, 0, 0.045], [0.065, 0.118, 0.13, 0, 0.024], [0.12, 0.143, 0.156, 0, 0.008], [0.18, 0.155, 0.168, 0, 0], [0.24, 0.158, 0.172, 0, -0.004], [0.3, 0.15, 0.164, 0, -0.008], [0.35, 0.122, 0.134, 0, -0.012], [0.38, 0.082, 0.09, 0, -0.014], [0.394, 0.012, 0.014, 0, -0.014]];
// Where the front of the face is, so eyes and brows sit on the skin.
const faceZ = (x, y) => { let i = 0; while (i < SKULL.length - 2 && SKULL[i + 1][0] < y) i++; const [a, b] = [SKULL[i], SKULL[i + 1]]; const t = (y - a[0]) / (b[0] - a[0]); const w = a[1] + (b[1] - a[1]) * t; const d = a[2] + (b[2] - a[2]) * t; const z = a[4] + (b[4] - a[4]) * t; return z + d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)); };

function face(k, skin, brow) {
  const dark = shade(skin, -0.28); const lip = new THREE.Color(skin).lerp(new THREE.Color('#a8322f'), 0.42).getStyle();
  k.add(loft(SKULL, { seg: 26, n: 2.15 }), skin);
  for (const s of [-1, 1]) {
    k.ball(0.036, skin, s * 0.158, 0.178, -0.012, { s: [0.45, 1.15, 0.8], r: [0, s * 0.35, 0], seg: 10, rows: 8 });
    k.ball(0.02, dark, s * 0.17, 0.178, -0.004, { s: [0.4, 1.15, 0.7], r: [0, s * 0.35, 0], seg: 8, rows: 6 });
    const x = s * 0.064; const y = 0.196; const z = faceZ(x, y); const turn = s * 0.36;
    const eye = (r, c, dx, dy, dz, sc) => k.ball(r, c, x + dx, y + dy, z + dz, { s: sc, r: [0, turn, 0], seg: 12, rows: 8 });
    eye(0.034, '#ffffff', 0, 0, -0.005, [1.08, 0.82, 0.4]);
    eye(0.021, '#5a3820', -s * 0.003, 0.001, 0.0055, [1, 1.12, 0.35]); eye(0.0125, '#15121a', -s * 0.003, 0.001, 0.0108, [1, 1.1, 0.3]); eye(0.006, '#ffffff', 0.006, 0.009, 0.0142, [1, 1, 0.4]);
    // Upper lid, a thin line of lashes and the brow.
    k.add(tube([[x - 0.036, y + 0.002, faceZ(x - 0.036, y) + 0.003], [x - 0.018, y + 0.022, faceZ(x - 0.018, y) + 0.008], [x + 0.012, y + 0.025, faceZ(x + 0.012, y) + 0.008], [x + 0.036, y + 0.002, faceZ(x + 0.036, y) + 0.003]], 0.0048, { seg: 8, sides: 5 }), '#2a1c18');
    k.add(lock([[s * 0.03, 0.249, faceZ(0.03, 0.249)], [s * 0.066, 0.262, faceZ(0.066, 0.262) + 0.002], [s * 0.106, 0.247, faceZ(0.106, 0.247)]], 0.009, { seg: 8, sides: 5, start: 0.7 }), brow);
  }
  k.add(loft([[0.13, 0.012, 0.01, 0, 0.162], [0.139, 0.0195, 0.021, 0, 0.165], [0.152, 0.0135, 0.017, 0, 0.167], [0.18, 0.009, 0.007, 0, 0.167], [0.205, 0.007, 0.001, 0, 0.166]], { seg: 10 }), shade(skin, -0.05));
  k.add(tube([[-0.05, 0.096, faceZ(0.05, 0.096) + 0.001], [-0.022, 0.08, faceZ(0.022, 0.08) + 0.003], [0.022, 0.08, faceZ(0.022, 0.08) + 0.003], [0.05, 0.096, faceZ(0.05, 0.096) + 0.001]], 0.006, { seg: 10, sides: 5 }), lip);
  k.ball(0.022, shade(skin, -0.1), 0, 0.06, faceZ(0, 0.06) - 0.006, { s: [1.3, 0.32, 0.4], seg: 8, rows: 5 });
}

// A cap of hair on the skull. `open` is the part of the way around that is left free for the face, `down` how far it comes past the ears.
const hairline = (a, v) => Math.max(0, Math.cos(a)) ** 2 * 0.03 * (1 - v) ** 2;
function scalp(k, c, out = 0.016, open = 1.2, down = 0.4) {
  k.add(loft(SKULL, { seg: 24, steps: 3, n: 2.1, low: 0.66, out, foot: false, lift: hairline }), c);
  k.add(loft(SKULL, { seg: 18, steps: 3, n: 2.1, low: down, high: 0.7, out, from: (v) => open + (1 - v) * 0.12, to: (v) => PI * 2 - open - (1 - v) * 0.12 }), c);
}
const HAIR = {
  // `under` is hair under a hat: nothing that would stick out through it.
  short(k, c, under) {
    scalp(k, shade(c, -0.1), 0.01, 1.3, 0.36);
    // Thick locks from the crown to the front, swept to one side and lifted at the hairline.
    if (!under) for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; const x = u * 0.25; const e = 1 - (u * 2) ** 2; const f = 0.316 + e * 0.02; k.add(lock([[x * 0.55, 0.362 + e * 0.03, -0.12], [x * 0.95 - 0.006, 0.372 + e * 0.042, -0.02], [x * 1.05, 0.362 + e * 0.05 + (i % 2) * 0.008, 0.085], [x + 0.014, f + 0.036, 0.158 - Math.abs(u) * 0.09], [x + 0.034, f - 0.008, 0.178 - Math.abs(u) * 0.11]], 0.031, { seg: 12, sides: 7, start: 0.7 }), shade(c, [0, 0.09, -0.07, 0.05, -0.03][i % 5])); }
    for (let i = 0; i < 7; i++) { const a = PI + (i - 3) * 0.36; const x = Math.sin(a); const z = Math.cos(a); k.add(lock([[x * 0.09, 0.385, z * 0.09 - 0.014], [x * 0.158, 0.32, z * 0.172 - 0.01], [x * 0.166, 0.2, z * 0.18], [x * 0.14, 0.085, z * 0.15]], 0.036, { seg: 9, start: 0.5 }), shade(c, [0.05, -0.06, 0.02][i % 3])); }
  },
  long(k, c, under) {
    scalp(k, shade(c, -0.1), 0.012, 1.15);
    // One smooth shape that falls over the shoulders, with a parting, and locks on top of it.
    const fall = [[-0.21, 0.135, 0.07, 0, -0.09], [-0.12, 0.168, 0.12, 0, -0.065], [0.02, 0.182, 0.16, 0, -0.04], [0.16, 0.186, 0.186, 0, -0.016], [0.28, 0.182, 0.196, 0, -0.008], [0.36, 0.15, 0.164, 0, -0.012], [0.405, 0.095, 0.105, 0, -0.014], [0.424, 0.012, 0.014, 0, -0.014]];
    const from = (v) => 0.98 - Math.max(0, v - 0.45) * 1.7 + Math.max(0, 0.3 - v) * 0.9; const o = { seg: 24, steps: 3, n: 2.15 };
    k.add(loft(fall, { ...o, from: (v) => Math.max(0.03, from(v)), to: (v) => PI * 2 - Math.max(0.03, from(v)) }), c); k.add(loft(fall, { ...o, steps: 2, out: -0.012, flip: true, high: 0.6, from: (v) => from(v * 0.6), to: (v) => PI * 2 - from(v * 0.6) }), shade(c, -0.45));
    for (const s of [-1, 1]) { k.add(lock([[s * 0.004, 0.404, 0.085], [s * 0.07, 0.378, 0.152], [s * 0.15, 0.27, 0.128], [s * 0.172, 0.13, 0.095], [s * 0.168, -0.02, 0.07], [s * 0.145, -0.17, 0.03]].slice(under ? 2 : 0), 0.03, { seg: 16, start: 0.75 }), shade(c, 0.07)); for (let i = 0; i < 4; i++) { const a = s * (1.2 + i * 0.52); const q = (y, w, d, z) => [Math.sin(a) * w, y, Math.cos(a) * d + z]; k.add(lock([q(0.39, 0.105, 0.115, -0.014), q(0.28, 0.182, 0.194, -0.008), q(0.12, 0.186, 0.184, -0.02), q(-0.06, 0.177, 0.14, -0.055), q(-0.225 + (i % 2) * 0.02, 0.13, 0.07, -0.09)].slice(under ? 1 : 0), 0.022, { seg: 13, start: 0.3 }), shade(c, [-0.09, 0.06, -0.05, 0.08][i])); } }
  },
  curly(k, c, under) {
    scalp(k, shade(c, -0.15), 0.018, 1.35, 0.42);
    for (let i = 0; i < 64; i++) { const v = i / 64; const a = i * 2.399963; const el = 0.03 + v * 1.55; const y = 0.2 + Math.cos(el) * 0.222; const r = Math.sin(el); const x = Math.sin(a) * r * 0.178; const z = Math.cos(a) * r * 0.192 - 0.014; if ((z > 0.045 && y < 0.312) || (under && y > 0.27)) continue; k.rock(0.044 + (i % 3) * 0.005, shade(c, [0, 0.09, -0.08, 0.04][i % 4]), x, y, z, { detail: 1, r: [i, i * 2, 0] }); }
  },
  cap(k, c, under) {
    const hair = '#2c1c14'; k.add(loft(SKULL, { seg: 18, steps: 3, n: 2.1, low: 0.3, high: 0.6, out: 0.012, from: (v) => 1.5 - v * 0.2, to: (v) => PI * 2 - 1.5 + v * 0.2 }), hair);
    if (!under) capOn(k, [c], c);
  },
  hijab(k, c) {
    const wrap = [[-0.03, 0.11, 0.12, 0, 0.012], [0.03, 0.142, 0.148, 0, 0.006], [0.1, 0.174, 0.178, 0, 0], [0.2, 0.186, 0.194, 0, -0.004], [0.3, 0.176, 0.19, 0, -0.008], [0.37, 0.13, 0.142, 0, -0.012], [0.408, 0.08, 0.088, 0, -0.014], [0.42, 0.012, 0.014, 0, -0.014]];
    // Open in front, in the shape of the face.
    const gap = (v) => (v < 0.13 ? 0 : 0.86 * Math.sin(Math.min(1, (v - 0.13) / 0.36) * PI * 0.5) * Math.cos(Math.min(1, Math.max(0, (v - 0.44) / 0.14)) * PI * 0.5) ** 0.5);
    k.add(loft(wrap, { seg: 28, steps: 5, from: (v) => (v > 0.58 ? 0 : gap(v)), to: (v) => PI * 2 - (v > 0.58 ? 0 : gap(v)) }), c);
    // The edge around the face, and the folds that lie over the shoulders.
    k.add(tube([[0, 0.012, 0.135], [0.092, 0.05, 0.123], [0.137, 0.13, 0.118], [0.14, 0.22, 0.13], [0.1, 0.278, 0.16], [0, 0.3, 0.182], [-0.1, 0.278, 0.16], [-0.14, 0.22, 0.13], [-0.137, 0.13, 0.118], [-0.092, 0.05, 0.123]], 0.017, { seg: 36, sides: 7, closed: true }), shade(c, 0.1));
    k.add(loft([[-0.17, 0.215, 0.158, 0, 0.0], [-0.12, 0.2, 0.155, 0, 0.004], [-0.06, 0.142, 0.138, 0, 0.008], [0.0, 0.118, 0.13, 0, 0.01], [0.05, 0.125, 0.135, 0, 0.004]], { seg: 24, n: 2.3, caps: false }), shade(c, -0.05));
    for (const [a, b, h] of [[-0.12, 0.16, 0.02], [-0.14, 0.13, -0.035], [-0.13, 0.1, -0.085]]) k.add(lock([[a * 0.55, h + 0.06, -0.06], [a * 0.95, h + 0.035, 0.05], [a * 0.3, h - 0.005, 0.125], [b * 0.5, h - 0.002, 0.125], [b * 0.9, h + 0.035, 0.045], [b * 0.5, h + 0.06, -0.06]], 0.028, { seg: 16, sides: 7, start: 0.3 }), shade(c, [0.05, -0.04, 0.07][Math.abs(Math.round(h * 20))] ?? c));
    k.ball(0.012, '#ffc83d', 0.118, 0.045, 0.108, { seg: 8, rows: 6 });
  },
};

const TORSO = [[0.855, 0.172, 0.112, 0, 0], [0.9, 0.178, 0.118, 0, 0], [1.0, 0.17, 0.113, 0, 0.002], [1.1, 0.177, 0.12, 0, 0.006], [1.22, 0.198, 0.13, 0, 0.008], [1.32, 0.212, 0.122, 0, 0.002], [1.385, 0.182, 0.104, 0, -0.004], [1.425, 0.115, 0.085, 0, -0.008], [1.445, 0.082, 0.076, 0, -0.006]];
function torso(k, skin, c, pants, { hood = true } = {}) {
  const dark = shade(c, -0.24); const o = { n: 2.6, seg: 26 };
  k.cyl(0.058, 0.066, 0.12, skin, 0, 1.4, -0.004, { seg: 14 });
  k.add(loft([[0.79, 0.07, 0.05], [0.81, 0.12, 0.07], [0.85, 0.158, 0.1], [0.91, 0.158, 0.105]], { ...o, seg: 20 }), pants);
  k.add(loft([[0.862, 0.166, 0.111], [0.9, 0.166, 0.111]], { ...o, steps: 1 }), '#3a2a20');
  k.add(loft(TORSO, o), c);
  // The white shirt under the open collar, the zip, the pockets and the knitted edge at the bottom.
  k.add(loft(TORSO, { ...o, seg: 10, low: 0.62, high: 0.985, out: 0.003, from: (v) => -0.03 - v * 0.62, to: (v) => 0.03 + v * 0.62 }), '#ffffff');
  for (const s of [-1, 1]) {
    k.add(loft(TORSO, { ...o, seg: 3, low: 0.6, high: 0.99, out: 0.008, from: (v) => s * (0.02 + v * 0.6), to: (v) => s * (0.1 + v * 0.72) }), dark);
    k.add(loft(TORSO, { ...o, seg: 1, low: 0.13, high: 0.36, out: 0.005, from: (v) => s * (0.98 - v * 0.32), to: (v) => s * (1.07 - v * 0.32) }), dark);
    if (hood) { k.add(tube([[s * 0.05, 1.385, 0.103], [s * 0.054, 1.33, 0.13], [s * 0.05, 1.25, 0.146]], 0.006, { seg: 7, sides: 5 }), '#ffffff'); k.cyl(0.0085, 0.0085, 0.022, '#ffc83d', s * 0.05, 1.228, 0.146, { seg: 6 }); }
  }
  k.add(loft(TORSO, { ...o, seg: 2, low: 0.03, high: 0.62, out: 0.005, from: -0.03, to: 0.03 }), '#c8d0de'); k.box(0.016, 0.034, 0.012, '#ffc83d', 0, 1.13, 0.133, { round: 0.004 });
  k.add(loft(TORSO, { ...o, steps: 4, low: 0, high: 0.12, out: 0.006 }), dark);
  k.torus(0.066, 0.011, '#ffffff', 0, 1.446, -0.006, { r: [PI / 2, 0, 0], s: [1, 1.05, 1], seg: 18, rows: 6 });
  // A small badge: the mountain of the city.
  for (const q of [-1, 1]) k.box(0.034, 0.011, 0.006, '#ffffff', 0.105 + q * 0.012, 1.262, 0.1265, { r: [0, 0.35, -q * 0.7] });
  if (hood) { k.add(tube([[0.05, 1.375, 0.088], [0.112, 1.418, 0.05], [0.142, 1.43, -0.04], [0.085, 1.44, -0.115], [0, 1.44, -0.135], [-0.085, 1.44, -0.115], [-0.142, 1.43, -0.04], [-0.112, 1.418, 0.05], [-0.05, 1.375, 0.088]], 0.031, { seg: 24, sides: 8 }), shade(c, -0.08)); k.ball(0.115, c, 0, 1.365, -0.128, { s: [1.05, 0.9, 0.42], seg: 14, rows: 10 }); }
}

function sleeve(c, s) { const k = new Fine(); const arm = [[-0.268, 0.05, 0.0515], [-0.16, 0.055, 0.058], [-0.06, 0.064, 0.071], [0.01, 0.06, 0.07, -s * 0.003]]; for (const y of [0.42, 0.52]) k.add(loft(arm, { seg: 14, steps: 1, low: y, high: y + 0.05, out: 0.0025 }), '#ffffff'); k.add(loft([[-0.268, 0.05, 0.0515], [-0.16, 0.055, 0.058], [-0.06, 0.064, 0.071], [0.01, 0.06, 0.07, -s * 0.003], [0.045, 0.036, 0.05, -s * 0.012], [0.058, 0.004, 0.006, -s * 0.018]], { seg: 14, foot: false }), c); return k; }
function forearm(skin, c, s) {
  const k = new Fine(); k.add(loft([[-0.215, 0.038, 0.041], [-0.12, 0.047, 0.049], [-0.01, 0.0495, 0.051], [0.03, 0.036, 0.037], [0.046, 0.005, 0.005]], { seg: 14 }), c); k.add(loft([[-0.235, 0.036, 0.038], [-0.222, 0.042, 0.044], [-0.195, 0.041, 0.043]], { seg: 14, steps: 1 }), shade(c, -0.24));
  // A hand with four fingers and a thumb, half open.
  k.add(loft([[-0.31, 0.018, 0.036, 0, 0.004], [-0.28, 0.021, 0.041, 0, 0.002], [-0.24, 0.022, 0.031], [-0.22, 0.021, 0.026]], { seg: 10, n: 2.5 }), skin);
  for (let i = 0; i < 4; i++) { const z = 0.034 - i * 0.0205; const l = [0.045, 0.054, 0.05, 0.038][i]; k.add(tube([[0, -0.3, z], [-s * 0.003, -0.302 - l * 0.55, z + 0.002], [-s * 0.016, -0.302 - l, z + 0.004]], 0.0105, { seg: 4, sides: 6 }), skin); k.ball(0.0105, skin, -s * 0.016, -0.302 - l, z + 0.004, { seg: 6, rows: 5 }); }
  k.add(tube([[-s * 0.004, -0.25, 0.026], [-s * 0.01, -0.278, 0.05], [-s * 0.016, -0.304, 0.056]], 0.012, { seg: 5, sides: 6 }), skin); k.ball(0.012, skin, -s * 0.016, -0.304, 0.056, { seg: 6, rows: 5 });
  return k;
}
function thigh(c) { const k = new Fine(); k.add(loft([[-0.42, 0.0625, 0.0675, 0, 0.002], [-0.3, 0.069, 0.075], [-0.12, 0.08, 0.09], [0.0, 0.083, 0.1], [0.05, 0.07, 0.085]], { seg: 16, foot: false }), c); return k; }
function shin(c, shoe, s) {
  const k = new Fine(); const dark = shade(c, -0.2); k.add(loft([[-0.385, 0.056, 0.06, 0, -0.004], [-0.25, 0.058, 0.066, 0, -0.006], [-0.1, 0.063, 0.07, 0, -0.004], [-0.01, 0.0622, 0.067, 0, 0.002], [0.04, 0.045, 0.048, 0, 0.002], [0.056, 0.005, 0.006, 0, 0.002]], { seg: 16 }), c); k.add(loft([[-0.4, 0.06, 0.064, 0, -0.004], [-0.355, 0.06, 0.065, 0, -0.005]], { seg: 16, steps: 1 }), dark); k.add(loft([[-0.38, 0.0605, 0.066, 0, -0.0045], [-0.02, 0.0635, 0.0685, 0, 0]], { seg: 1, steps: 6, out: 0.002, from: s * 1.53, to: s * 1.6 }), dark);
  // Trainers: a thick sole, a toe cap, a stripe and laces.
  const g = -0.48; const trim = shoe === '#ffffff' ? '#aeb8cc' : shade(shoe, -0.3); const sole = [[g, 0.05, 0.132, 0, 0.042], [g + 0.012, 0.054, 0.138, 0, 0.042], [g + 0.034, 0.053, 0.136, 0, 0.042]];
  k.add(loft(sole, { seg: 20, n: 2.7, steps: 1 }), shoe === '#ffffff' ? '#e8edf6' : '#ffffff'); k.add(loft([[g + 0.001, 0.055, 0.139, 0, 0.042], [g + 0.01, 0.0555, 0.1395, 0, 0.042]], { seg: 20, n: 2.7, steps: 1 }), '#59617c');
  const upper = [[g + 0.03, 0.05, 0.131, 0, 0.042], [g + 0.055, 0.049, 0.122, 0, 0.034], [g + 0.082, 0.045, 0.092, 0, 0.01], [g + 0.11, 0.043, 0.064, 0, -0.012], [g + 0.14, 0.041, 0.053, 0, -0.016]];
  k.add(loft(upper, { seg: 20, n: 2.4 }), shoe); k.add(loft(upper, { seg: 8, n: 2.4, high: 0.42, out: 0.003, from: -0.62, to: 0.62 }), trim);
  for (const q of [-1, 1]) k.add(loft(upper, { seg: 3, n: 2.4, low: 0.08, high: 0.72, out: 0.0025, from: (v) => q * (1.3 + v * 0.35), to: (v) => q * (1.62 + v * 0.35) }), '#ff5d47');
  for (let i = 0; i < 3; i++) k.box(0.052, 0.008, 0.012, '#59617c', 0, g + 0.068 + i * 0.016, 0.138 - i * 0.027, { r: [0.6, 0, i % 2 ? 0.16 : -0.16] });
  return k;
}

// How far knees and elbows bend. The legs and arms themselves move like everybody else's, in posePerson.
// Sitting down lowers the whole body, so that everybody's seat is equally high.
const DOWN = HIP * TALL - 0.5;
function bend(person, t, speed, mode) {
  const u = person.userData; const set = (kl, kr, el, er = el) => { u.kneeL.rotation.x = kl; u.kneeR.rotation.x = kr; u.elbowL.rotation.x = el; u.elbowR.rotation.x = er; }; u.top.position.y = mode === 'sit' ? -DOWN : 0;
  const arms = (x, e) => { u.armL.rotation.x = u.armR.rotation.x = x; u.elbowL.rotation.x = u.elbowR.rotation.x = e; };
  if (mode === 'sit') { set(1.35, 1.35, -0.35); if (u.on === 'car' || u.on === 'kart' || u.on === 'truck' || u.on === 'speeder') { u.legL.rotation.x = u.legR.rotation.x = -1.42; u.kneeL.rotation.x = u.kneeR.rotation.x = 0.3; arms(-1.2, -0.1); } return; }
  if (mode === 'ride') { set(0.22, 0.4, -0.4); if (u.on === 'scooter') arms(-0.95, -0.08); return; }
  if (mode === 'work') { set(0, 0, -0.5); return; }
  const a = Math.min(1, speed / 4); const w = t * (6 + speed * 0.75); const s = Math.sin(w) * a * 0.2; const c = Math.cos(w); const run = Math.max(0, Math.min(1, (speed - 3) / 5)); const e = -0.22 - a * (0.3 + run * 0.95);
  set(a * (0.18 + Math.max(0, c) * (0.95 + run * 0.6)), a * (0.18 + Math.max(0, -c) * (0.95 + run * 0.6)), e + s, e - s);
}

// `street` is for the ones who walk around in the city: they are drawn in one go. `bust` leaves out the legs and the simple version, which a picture of a face does not need.
export const makePlayer = (look, street = false) => whole(playerSteps(look, street));
export function* playerSteps({ skin = 1, shirt = '#ff5d47', hair = 'short', hairColor = '#3a2417', pants = '#3b4a7a', shoes = '#ffffff', extras = [] } = {}, street = true, bust = false) {
  const sk = SKINS[skin] || skin; const top = new THREE.Group(); const root = new THREE.Group(); const brow = hair === 'hijab' || hair === 'cap' ? '#2c1c14' : shade(hairColor, -0.2);
  const both = (name, f) => ({ [`${name}L`]: f(-1), [`${name}R`]: f(1) }); const kits = () => ({ body: new Fine(), head: new Fine() }); const near = kits(); const far = kits();
  const draw = [(o) => torso(o.body, sk, shirt, pants, { hood: hair !== 'hijab' }), (o) => face(o.head, sk, brow), (o) => HAIR[hair](o.head, hairColor, covered(extras)), ...extras.map((id) => (o) => dress(o.head, o.body, [id])), ...(bust ? [] : [(o) => Object.assign(o, both('leg', () => thigh(pants)), both('knee', (s) => shin(pants, shoes, s)))]), (o) => Object.assign(o, both('arm', (s) => sleeve(shirt, s)), both('elbow', (s) => forearm(sk, shirt, s)))];
  for (const f of draw) { f(near); yield; } if (!bust) for (const f of draw) { coarse(0.012, () => f(far)); yield; }
  const parts = {}; const part = (q, x, y, z = 0) => { const g = parts[q] = street ? new THREE.Group() : twoWay(near[q] || new Fine(), far[q] || new Fine()); g.position.set(x, y, z); return g; };
  part('body', 0, 0); yield; part('head', 0, HEAD).scale.setScalar(BIG); yield;
  for (const [s, q] of [[-1, 'L'], [1, 'R']]) {
    part(`leg${q}`, s * 0.088, HIP).add(part(`knee${q}`, 0, -0.4)); const elbow = part(`elbow${q}`, 0, -0.25); elbow.rotation.x = -0.22;
    const arm = part(`arm${q}`, s * SHOULDER[0], SHOULDER[1]); arm.add(elbow); arm.rotation.z = s * 0.11; yield;
  }
  for (const q of ['body', 'head', 'legL', 'legR', 'armL', 'armR']) top.add(parts[q]);
  top.scale.setScalar(TALL); root.add(top);
  parts.legL.rotation.y = -0.1; parts.legR.rotation.y = 0.1;
  root.userData = { ...parts, top, headY: HEAD, bend }; if (!street) return root;
  // How big the head is with everything on it, for the name above it.
  const box = parts.head.userData.box = new THREE.Box3(); for (const o of [near.head, far.head].flatMap((k) => Object.values(k.parts).flat())) { o.computeBoundingBox(); box.union(o.boundingBox); }
  yield; boned(root, parts, near, far, [1, REACH]); return root;
}
// Head and shoulders, for the small pictures. `near` frames the face, so it stays easy to recognise on a button.
export const bustOfPlayer = (look, near) => whole(bustSteps(look, near));
export function* bustSteps(look, near = true) {
  const p = yield* playerSteps(look, false, true); const { armL, armR, body } = p.userData;
  if (near) for (const o of [body, armL, armR]) o.traverse((m) => { if (m.isMesh) m.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-0.01, -0.01, -0.01), new THREE.Vector3(0.01, 0.01, 0.01)).translate(o === body ? new THREE.Vector3(0, 1.33, 0) : m.worldToLocal(new THREE.Vector3(0, 1.3, 0))); });
  return p;
}

// Where somebody stands or sits on what they ride: up, sideways and forward. In a boat it is the first seat.
const ON = { board: [0.17, 0, 0], scooter: [0.22, 0, -0.1], car: [0.29, -0.33, -0.55], hover: [0.39, 0, 0], kart: [0, 0, -0.3], truck: [0.46, -0.42, 1.46], kitchen: [0.42, -0.12, -0.45, Math.PI / 2] }; // the last one is for standing in a food truck that is open, facing its window
export const sits = (ride) => ride === 'car' || ride === 'kart' || ride === 'truck' || !!RIDES[ride]?.sea;
export function putOn(person, ride) { const [y, x, z, turn = 0] = ON[ride] || RIDES[ride]?.sits?.[0] || [0, 0, 0]; person.position.set(x, y, z); person.rotation.y = turn; person.userData.on = ride; }
