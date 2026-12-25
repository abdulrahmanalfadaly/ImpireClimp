// The things players repair, sell and show off. Same sizes and materials as the rest of the city, with everything on them that the real ones have.
import * as THREE from 'three';
import { Fine, isCoarse, loft, tube, shade, ring, S, N } from './loft.js';

const PI = Math.PI; const GOLD = '#ffc83d'; const NAVY = '#1b2747'; const DARK = '#20222b'; const STEEL = '#c8d0de';
const FRONT = [PI / 2, 0, 0]; const SIDE = [0, 0, PI / 2]; // which way a round thing points
const pill = (w, l, r) => { const s = new THREE.Shape(); const a = w / 2; const b = l / 2 - r; s.moveTo(-a, -b); s.bezierCurveTo(-a, -b - r * 1.3, a, -b - r * 1.3, a, -b); s.lineTo(a, b); s.bezierCurveTo(a, b + r * 1.3, -a, b + r * 1.3, -a, b); s.closePath(); return s; };

// ---------- the parts that go missing ----------
const PART = {
  // One wheel of the car, with a whitewall tyre and a chrome hubcap. It faces to the right.
  carwheel(k) {
    k.add(loft([[-0.13, 0.25, 0.25], [-0.1, 0.31, 0.31], [0.1, 0.31, 0.31], [0.13, 0.25, 0.25]], { seg: 28, steps: 1 }), '#22242e', { r: SIDE }); ring(24, (a) => k.box(0.2, 0.018, 0.03, '#14151d', 0, -0.009 + Math.cos(a) * 0.31, Math.sin(a) * 0.31, { r: [a, 0, 0] }));
    for (const s of [-1, 1]) { k.torus(0.225, 0.03, '#fff6e6', s * 0.112, 0, 0, { r: [0, PI / 2, 0], seg: 28, rows: 6, s: [1, 1, 0.5] }); k.cyl(0.2, 0.2, 0.03, STEEL, s * 0.115, -0.015, 0, { r: SIDE, seg: 24, ...S }); k.ball(0.12, '#eef2f8', s * 0.125, 0, 0, { s: [0.45, 1, 1], seg: 18, rows: 10, ...S }); ring(8, (a) => k.ball(0.016, DARK, s * 0.132, Math.cos(a) * 0.16, Math.sin(a) * 0.16, { seg: 6, rows: 5 })); }
  },
  // The wooden propeller of the plane, with its nose cone.
  bigprop(k) {
    for (const s of [0, PI]) { k.add(loft([[0.04, 0.05, 0.03], [0.18, 0.085, 0.025], [0.42, 0.1, 0.018], [0.66, 0.08, 0.013], [0.76, 0.035, 0.008]], { seg: 12 }), '#a8642f', { r: [0, 0.3, s], ...S }); k.add(loft([[0.62, 0.088, 0.017], [0.7, 0.07, 0.014], [0.765, 0.036, 0.01]], { seg: 12 }), GOLD, { r: [0, 0.3, s], ...S }); }
    k.cyl(0.11, 0.11, 0.07, STEEL, 0, -0.035, -0.02, { r: FRONT, seg: 20, ...S }); k.add(loft([[0, 0.12, 0.12], [0.08, 0.105, 0.105], [0.17, 0.06, 0.06], [0.21, 0.012, 0.012]], { seg: 20 }), '#ff5d47', { r: FRONT, ...S });
  },
  // Two wheels on their axle, for the skateboard.
  wheels(k) {
    k.box(0.34, 0.05, 0.42, '#59617c', 0, 0.145, 0, { round: 0.02 }); k.add(loft([[-0.42, 0.045, 0.05], [-0.25, 0.075, 0.075], [0, 0.1, 0.12], [0.25, 0.075, 0.075], [0.42, 0.045, 0.05]], { seg: 12 }), STEEL, { p: [0, 0.01, 0], r: SIDE, ...S }); k.cyl(0.075, 0.075, 0.09, '#ff8a1f', 0, 0.05, -0.03, { seg: 14 }); k.cyl(0.03, 0.03, 1.02, STEEL, 0, -0.51, 0, { r: SIDE, seg: 8 });
    for (const x of [-0.42, 0.42]) { const s = Math.sign(x); k.add(loft([[-0.095, 0.13, 0.13], [-0.075, 0.165, 0.165], [0.075, 0.165, 0.165], [0.095, 0.13, 0.13]], { seg: 22, steps: 1 }), '#fff3d6', { p: [x, 0, 0], r: SIDE }); k.torus(0.13, 0.012, '#ff5d47', x + s * 0.092, 0, 0, { r: [0, PI / 2, 0], seg: 20, rows: 5 }); k.cyl(0.075, 0.075, 0.02, STEEL, x + s * 0.1, -0.01, 0, { r: SIDE, seg: 14, ...S }); k.cyl(0.032, 0.032, 0.05, DARK, x + s * 0.115, -0.025, 0, { r: SIDE, seg: 6 }); }
  },
  speaker(k) {
    const o = { r: FRONT, seg: 30 }; k.torus(0.4, 0.045, STEEL, 0, 0, 0, { seg: 32, ...S }); k.cyl(0.39, 0.39, 0.05, '#14151d', 0, -0.025, -0.02, o); k.torus(0.3, 0.05, '#3a3f52', 0, 0, 0.002, { seg: 28 }); k.add(new THREE.CylinderGeometry(0.27, 0.12, 0.07, 28, 1, true), '#59617c', { p: [0, 0, 0.005], r: FRONT }); k.cyl(0.13, 0.13, 0.03, '#3a3f52', 0, -0.015, -0.005, o); k.ball(0.115, GOLD, 0, 0, 0, { s: [1, 1, 0.55], ...S });
    ring(8, (a) => k.ball(0.021, '#eef2f8', Math.cos(a + 0.4) * 0.4, Math.sin(a + 0.4) * 0.4, 0.042, { seg: 7, rows: 5, ...S })); k.torus(0.215, 0.007, '#8b98b5', 0, 0, 0.032, { seg: 24, rows: 5 });
  },
  bikewheel(k) {
    const x = 0; const y = 0; const r = 0.55;
    k.torus(r, 0.062, '#22242e', x, y, 0, { seg: 40, rows: 9 }); k.torus(r + 0.022, 0.05, '#2e313d', x, y, 0, { seg: 40, rows: 6, s: [1, 1, 0.6] }); k.torus(r - 0.075, 0.03, STEEL, x, y, 0, { seg: 40, rows: 7, ...S }); ring(30, (a) => k.box(0.03, 0.02, 0.1, '#22242e', x + Math.cos(a) * (r + 0.062), y - 0.01 + Math.sin(a) * (r + 0.062), 0, { r: [0, 0, a + PI / 2] }));
    k.cyl(0.04, 0.04, 0.2, STEEL, x, y - 0.1, 0, { r: [PI / 2, 0, 0], seg: 12, ...S }); for (const s of [-1, 1]) { k.cyl(0.065, 0.065, 0.015, STEEL, x, y - 0.0075, s * 0.06, { r: [PI / 2, 0, 0], seg: 14, ...S }); k.cyl(0.028, 0.028, 0.03, DARK, x, y - 0.015, s * 0.115, { r: [PI / 2, 0, 0], seg: 6 }); }
    const l = r - 0.09; ring(20, (a, i) => { const s = i % 2 ? 1 : -1; const b = a + (i % 4 < 2 ? 0.3 : -0.3); k.add(tube([[x + Math.cos(b) * 0.055, y + Math.sin(b) * 0.055, s * 0.055], [x + Math.cos(a) * l, y + Math.sin(a) * l, 0]], 0.0065, { seg: 1, sides: 4 }), '#e4eaf5', S); });
    k.torus(0.18, 0.012, STEEL, x, y, -0.085, { seg: 24, rows: 4, ...S }); k.box(0.07, 0.11, 0.02, '#ff8a1f', x + Math.cos(2.2) * 0.3, y - 0.055 + Math.sin(2.2) * 0.3, 0.02, { g: 'neon', r: [0, 0, 2.2] });
  },
  // The joystick, standing on its plate and pointing forward.
  stick(k) {
    const o = { r: FRONT, seg: 24 }; k.cyl(0.26, 0.28, 0.06, '#30343f', 0, -0.03, 0, o); k.torus(0.24, 0.014, STEEL, 0, 0, 0.035, { seg: 24, rows: 5, ...S }); ring(4, (a) => { k.cyl(0.024, 0.024, 0.02, STEEL, Math.cos(a + 0.78) * 0.2, Math.sin(a + 0.78) * 0.2 - 0.01, 0.036, { r: FRONT, seg: 6, ...S }); });
    for (const [q, z] of [[0.15, 0.05], [0.125, 0.078], [0.1, 0.103]]) k.torus(q, 0.026, DARK, 0, 0, z, { seg: 20, rows: 6 }); k.cyl(0.045, 0.055, 0.22, STEEL, 0, -0.11, 0.18, { r: FRONT, seg: 14, ...S }); k.cyl(0.08, 0.06, 0.04, DARK, 0, -0.02, 0.265, { r: FRONT, seg: 16 }); k.ball(0.165, '#ff3b30', 0, 0, 0.385, { seg: 22, rows: 16, ...S }); k.ball(0.03, '#ffd9d3', -0.06, 0.07, 0.52, { seg: 8, rows: 6 });
  },
  propeller(k) {
    for (const s of [0, PI]) k.add(loft([[0.05, 0.035, 0.014], [0.16, 0.075, 0.012], [0.4, 0.06, 0.009], [0.56, 0.03, 0.007], [0.6, 0.01, 0.003]], { seg: 10 }), '#3a3f52', { r: [PI / 2, 0.16, s] }); for (const s of [-1, 1]) k.box(0.055, 0.02, 0.05, '#ff5d47', 0, -0.01, s * 0.52, { r: [0, 0, s * 0.16] });
    k.cyl(0.06, 0.075, 0.09, GOLD, 0, -0.045, 0, { seg: 14, ...S }); k.ball(0.045, STEEL, 0, 0.045, 0, { s: [1, 0.7, 1], seg: 10, rows: 7, ...S });
  },
  battery(k) {
    k.box(0.5, 0.36, 0.34, '#1fae7a', 0, -0.21, 0, { round: 0.04, seg: 2 }); for (const x of [-0.17, 0, 0.17]) for (const s of [-1, 1]) k.box(0.03, 0.28, 0.02, '#178a60', x, -0.17, s * 0.168); k.box(0.53, 0.05, 0.37, DARK, 0, -0.23, 0, { round: 0.02 }); k.box(0.53, 0.09, 0.37, DARK, 0, 0.13, 0, { round: 0.03 });
    for (const [x, c, m] of [[-0.15, '#ff3b30', 1], [0.15, '#2e9bff', 0]]) { k.cyl(0.05, 0.055, 0.03, c, x, 0.215, 0.06, { seg: 14 }); k.cyl(0.03, 0.034, 0.05, GOLD, x, 0.235, 0.06, { seg: 12, ...S }); k.box(0.05, 0.012, 0.012, '#ffffff', x, 0.17, 0.187); if (m) k.box(0.012, 0.05, 0.012, '#ffffff', x, 0.151, 0.187); }
    k.add(tube([[-0.16, 0.2, -0.08], [-0.15, 0.3, -0.08], [0.15, 0.3, -0.08], [0.16, 0.2, -0.08]], 0.018, { seg: 14, sides: 7 }), '#59617c'); k.box(0.27, 0.2, 0.012, '#fff3d6', 0.075, -0.13, 0.17); k.add(new THREE.ConeGeometry(0.045, 0.1, 3), '#ff8a1f', { p: [0.045, 0.005, 0.18], r: [0, 0, 0.3], s: [1, 1, 0.2] }); k.add(new THREE.ConeGeometry(0.045, 0.1, 3), '#ff8a1f', { p: [0.075, -0.055, 0.18], r: [0, 0, PI + 0.3], s: [1, 1, 0.2] });
    for (let i = 0; i < 3; i++) k.box(0.05, 0.035, 0.012, i < 2 ? '#8dff6a' : '#eaf7d8', -0.17, -0.12 + i * 0.055, 0.17, N);
  },
};

// ---------- the things themselves ----------
// p is the painted part, k everything else. `part` says which piece goes missing and where it sits.
const ITEM = {
  boombox(p, k) {
    p.box(2.6, 1.35, 0.7, '#ffffff', 0, -0.68, 0, { round: 0.14, seg: 4 }); p.box(2.3, 0.1, 0.5, '#ffffff', 0, 0.62, 0, { round: 0.04 });
    k.box(2.36, 1.08, 0.05, '#2b2f3d', 0, -0.56, 0.335, { round: 0.02 }); k.box(2.4, 0.025, 0.03, STEEL, 0, 0.53, 0.35, S); k.box(2.4, 0.025, 0.03, STEEL, 0, -0.59, 0.35, S);
    k.put([-0.8, -0.1, 0.37], PART.speaker); k.cyl(0.39, 0.39, 0.05, '#14151d', 0.8, -0.125, 0.35, { r: [PI / 2, 0, 0], seg: 30 });
    for (const x of [-0.8, 0.8]) {
      k.cyl(0.1, 0.1, 0.03, '#14151d', x + Math.sign(x) * 0.27, 0.36, 0.36, { r: [PI / 2, 0, 0], seg: 18 }); k.ball(0.05, STEEL, x + Math.sign(x) * 0.27, 0.375, 0.372, { s: [1, 1, 0.6], ...S }); k.torus(0.1, 0.014, STEEL, x + Math.sign(x) * 0.27, 0.375, 0.376, { seg: 18, rows: 6, ...S });
    }
    // The tape deck, with a window and two reels.
    k.box(0.66, 0.46, 0.05, '#454b60', 0, -0.4, 0.355, { round: 0.03 }); k.box(0.54, 0.28, 0.02, '#0f1118', 0, -0.33, 0.377); k.box(0.44, 0.2, 0.012, '#f3ead9', 0, -0.29, 0.386); k.box(0.44, 0.05, 0.014, '#ff5d47', 0, -0.13, 0.386); for (const x of [-0.1, 0.1]) { k.torus(0.04, 0.014, NAVY, x, -0.215, 0.394, { seg: 14, rows: 5 }); ring(3, (a) => k.box(0.012, 0.03, 0.008, '#ffffff', x + Math.cos(a) * 0.022, -0.23 + Math.sin(a) * 0.022, 0.396)); }
    for (let i = 0; i < 5; i++) k.box(0.1, 0.075, 0.07, i === 0 ? '#ff4a3d' : '#e8ebf2', -0.24 + i * 0.12, -0.53, 0.37, { round: 0.018 });
    // Tuner, needle, level lights, sliders and dials.
    k.box(0.98, 0.17, 0.04, '#0f1118', 0, 0.29, 0.355, { round: 0.015 }); k.box(0.92, 0.12, 0.015, '#bff3ff', 0, 0.315, 0.372, { g: 'neon' }); for (let i = 0; i < 15; i++) k.box(0.008, i % 3 ? 0.03 : 0.06, 0.01, NAVY, -0.42 + i * 0.06, 0.325, 0.38); k.box(0.014, 0.12, 0.014, '#ff3b30', 0.13, 0.315, 0.384);
    for (let i = 0; i < 9; i++) k.box(0.045, 0.045, 0.02, i < 5 ? '#8dff6a' : i < 7 ? GOLD : '#ff4a3d', -0.25 + i * 0.062, 0.16, 0.365, { g: 'neon' }); for (const x of [-0.36, 0.38]) { k.cyl(0.062, 0.07, 0.07, STEEL, x, 0.15, 0.385, { r: [PI / 2, 0, 0], seg: 18, ...S }); k.box(0.012, 0.045, 0.01, '#ff5d47', x, 0.19, 0.422); }
    // Handle with a grip, and an antenna in three pieces.
    k.add(tube([[-1.02, 0.6, 0], [-1.03, 0.88, 0], [-0.9, 1.05, 0], [0, 1.08, 0], [0.9, 1.05, 0], [1.03, 0.88, 0], [1.02, 0.6, 0]], 0.055, { seg: 36, sides: 10 }), STEEL, S); k.add(tube([[-0.6, 1.075, 0], [0, 1.082, 0], [0.6, 1.075, 0]], 0.085, { seg: 14, sides: 12 }), DARK); for (let i = 0; i < 11; i++) k.torus(0.085, 0.011, '#3a3f52', -0.5 + i * 0.1, 1.081, 0, { r: [0, PI / 2, 0], seg: 14, rows: 5 }); for (const x of [-1.02, 1.02]) k.cyl(0.1, 0.12, 0.06, DARK, x, 0.63, 0, { seg: 16 });
    k.add(tube([[1.0, 0.68, -0.24], [1.22, 1.1, -0.24]], 0.024, { seg: 1, sides: 8 }), STEEL, S); k.add(tube([[1.22, 1.1, -0.24], [1.44, 1.52, -0.24]], 0.016, { seg: 1, sides: 8 }), STEEL, S); k.ball(0.036, STEEL, 1.45, 1.54, -0.24, { seg: 10, rows: 8, ...S }); for (const x of [-1, 1]) for (const z of [-0.2, 0.2]) k.cyl(0.09, 0.08, 0.05, DARK, x, -0.72, z, { seg: 14 });
  },
  skateboard(p, k) {
    // A bent deck: the shape is flat first, then the nose and the tail go up and the middle dips.
    const bend = (g, y) => { g.rotateX(-PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = Math.abs(a.getZ(i)); const x = a.getX(i); a.setY(i, a.getY(i) + y + Math.max(0, z - 1.12) ** 1.35 * 0.62 + x * x * 0.2); } g.computeVertexNormals(); return g; };
    const slab = (w, l, d, y, bevel = 0.015) => { const g = new THREE.ExtrudeGeometry(pill(w, l, w * 0.5), { depth: d, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: isCoarse() ? 1 : 2, curveSegments: isCoarse() ? 5 : 14 }); return bend(cut(g), y); };
    p.add(slab(0.88, 3.34, 0.05, -0.005), '#ffffff'); k.add(slab(0.885, 3.345, 0.022, 0.052, 0.008), '#d99a5e'); k.add(slab(0.89, 3.35, 0.012, 0.082, 0.004), '#ff5d47'); k.add(slab(0.86, 3.32, 0.012, 0.1, 0.004), '#23262f');
    for (const [z, c, w] of [[0.28, GOLD, 0.62], [0.05, '#ffffff', 0.62], [-0.18, '#2e9bff', 0.62]]) for (const s of [-1, 1]) k.box(w / 2 + 0.06, 0.012, 0.13, c, s * w * 0.21, 0.125, z, { r: [0, s * 0.62, 0] });
    k.put([0, -0.22, -0.85], PART.wheels, { r: [0, PI, 0] }); for (const z of [-0.85, 0.85]) for (const x of [-0.11, 0.11]) for (const w of [-0.14, 0.14]) k.cyl(0.024, 0.024, 0.02, STEEL, x, 0.115, z + w, { seg: 8, ...S });
  },
  bike(p, k) {
    const t = (pts, r = 0.045, kit = p, c = '#ffffff', o = {}) => kit.add(tube(pts, r, { seg: Math.max(1, (pts.length - 1) * 5), sides: 9 }), c, o);
    const BB = [-0.32, -0.32, 0]; const R = [-1.05, -0.25]; const F = [0.98, -0.25];
    t([BB, [-0.52, 0.52, 0]], 0.05); t([[-0.48, 0.38, 0], [0.56, 0.52, 0]], 0.055); t([BB, [0.62, 0.36, 0]], 0.066); t([[0.53, 0.62, 0], [0.65, 0.28, 0]], 0.07);
    for (const s of [-1, 1]) { t([[BB[0], BB[1], s * 0.05], [R[0], R[1], s * 0.1]], 0.028); t([[-0.48, 0.4, s * 0.03], [R[0], R[1], s * 0.1]], 0.024); t([[0.65, 0.3, s * 0.085], [0.8, 0.06, s * 0.095], [F[0], F[1], s * 0.1]], 0.034); }
    k.box(0.1, 0.05, 0.22, STEEL, 0.655, 0.27, 0, S); p.box(0.36, 0.045, 0.012, '#ffffff', 0.05, 0.42, 0.055);
    // Saddle, handlebar with grips and brakes, bell and light.
    t([[-0.5, 0.5, 0], [-0.55, 0.7, 0]], 0.034, k, STEEL, S); k.add(loft([[-0.3, 0.02, 0.018], [-0.24, 0.05, 0.04], [0.0, 0.06, 0.045], [0.18, 0.13, 0.055], [0.29, 0.14, 0.045], [0.33, 0.08, 0.02]], { seg: 16 }), '#2a2d38', { p: [-0.56, 0.76, 0], r: [PI / 2, 0, PI / 2] }); k.box(0.3, 0.012, 0.02, '#ff5d47', -0.52, 0.8, 0);
    t([[0.54, 0.6, 0], [0.5, 0.72, 0], [0.62, 0.8, 0]], 0.04, k, DARK); t([[0.44, 0.88, -0.56], [0.56, 0.87, -0.34], [0.64, 0.8, -0.1], [0.64, 0.8, 0.1], [0.56, 0.87, 0.34], [0.44, 0.88, 0.56]], 0.03, k, STEEL, S);
    for (const s of [-1, 1]) { t([[0.51, 0.875, s * 0.4], [0.43, 0.88, s * 0.6]], 0.047, k, '#2a2d38'); k.ball(0.047, '#ff5d47', 0.43, 0.88, s * 0.6, { seg: 10, rows: 7 }); t([[0.58, 0.85, s * 0.3], [0.63, 0.82, s * 0.38], [0.56, 0.8, s * 0.52]], 0.013, k, STEEL, S); t([[0.6, 0.83, s * 0.28], [0.78, 0.7, s * 0.16], [0.7, 0.34, s * 0.07]], 0.01, k, DARK); }
    k.ball(0.055, GOLD, 0.6, 0.89, -0.2, { s: [1, 0.75, 1], seg: 12, rows: 8, ...S }); k.cyl(0.055, 0.04, 0.09, DARK, 0.76, 0.62, 0, { r: [0, 0, -PI / 2], seg: 14 }); k.ball(0.05, '#fff6c9', 0.8, 0.665, 0, { s: [0.5, 1, 1], g: 'neon', seg: 12, rows: 8 }); k.box(0.03, 0.09, 0.07, '#ff3b30', -0.62, 0.48, 0, { round: 0.01, g: 'neon' });
    // Bottle, chain, cranks and pedals.
    k.cyl(0.062, 0.062, 0.26, '#8fe3ff', 0.18, -0.02, 0, { r: [0, 0, -0.95], seg: 14 }); k.cyl(0.035, 0.045, 0.06, DARK, 0.325, 0.18, 0, { r: [0, 0, -0.95], seg: 12 }); k.torus(0.07, 0.011, STEEL, 0.17, 0.1, 0, { r: [PI / 2, -0.62, 0], seg: 16, rows: 5, ...S });
    k.torus(0.155, 0.018, STEEL, BB[0], BB[1], 0.1, { seg: 26, rows: 5, ...S }); ring(18, (a) => k.box(0.018, 0.03, 0.014, STEEL, BB[0] + Math.cos(a) * 0.178, BB[1] - 0.015 + Math.sin(a) * 0.178, 0.1, { r: [0, 0, a - PI / 2] })); ring(5, (a) => k.box(0.026, 0.13, 0.014, STEEL, BB[0] + Math.sin(a) * 0.08, BB[1] - 0.065 + Math.cos(a) * 0.08, 0.1, { r: [0, 0, -a] }));
    t([[BB[0], BB[1] + 0.18, 0.1], [R[0], R[1] + 0.07, 0.1]], 0.012, k, '#3a3f52'); t([[BB[0], BB[1] - 0.18, 0.1], [R[0], R[1] - 0.07, 0.1]], 0.012, k, '#3a3f52'); for (let i = 0; i < 4; i++) k.cyl(0.085 - i * 0.014, 0.085 - i * 0.014, 0.014, i % 2 ? '#8b98b5' : STEEL, R[0], R[1] - 0.007, 0.1 - i * 0.018, { r: [PI / 2, 0, 0], seg: 14, ...S });
    for (const s of [-1, 1]) { t([[BB[0], BB[1], s * 0.13], [BB[0] + s * 0.17, BB[1] - s * 0.17, s * 0.15]], 0.024, k, STEEL, S); k.box(0.17, 0.045, 0.13, DARK, BB[0] + s * 0.18, BB[1] - s * 0.18 - 0.02, s * 0.23, { round: 0.015 }); for (const q of [-1, 1]) k.box(0.02, 0.025, 0.1, '#ff8a1f', BB[0] + s * 0.18 + q * 0.087, BB[1] - s * 0.18 - 0.01, s * 0.23, { g: 'neon' }); }
    k.put([R[0], R[1], 0], PART.bikewheel);
  },
  drone(p, k) {
    p.add(loft([[-0.72, 0.2, 0.08, 0, 0.03], [-0.6, 0.38, 0.17, 0, 0.01], [-0.2, 0.52, 0.22], [0.3, 0.5, 0.215], [0.62, 0.34, 0.16, 0, 0.02], [0.74, 0.18, 0.09, 0, 0.04]], { seg: 24, n: 2.8 }), '#ffffff', { r: [PI / 2, 0, 0] });
    // A darker lid with vents, lights along the side and a stripe.
    k.add(loft([[-0.48, 0.2, 0.05], [-0.4, 0.27, 0.09], [0.2, 0.28, 0.1], [0.38, 0.16, 0.05]], { seg: 18, n: 3 }), '#2b2f3d', { p: [0, 0.155, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) k.box(0.3, 0.02, 0.03, '#59617c', 0, 0.245, -0.32 + i * 0.075); k.cyl(0.055, 0.055, 0.03, STEEL, 0, 0.235, 0.16, { seg: 16, ...S }); k.torus(0.07, 0.01, '#38e8ff', 0, 0.258, 0.16, { r: [PI / 2, 0, 0], seg: 18, rows: 5, g: 'neon' }); for (const s of [-1, 1]) k.box(0.012, 0.03, 0.5, '#38e8ff', s * 0.523, 0, 0, { g: 'neon' });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const a = Math.atan2(x, z); p.add(loft([[0.35, 0.13, 0.085], [0.8, 0.075, 0.055], [1.42, 0.085, 0.06]], { seg: 12, n: 2.6 }), '#ffffff', { r: [PI / 2, 0, -a] }); k.box(0.05, 0.02, 0.5, '#2b2f3d', x * 0.68, 0.045, z * 0.68, { r: [0, a, 0] });
      p.cyl(0.17, 0.15, 0.12, '#ffffff', x, -0.09, z, { seg: 20 }); k.cyl(0.13, 0.15, 0.15, '#30343f', x, 0.03, z, { seg: 18 }); ring(8, (q) => k.box(0.02, 0.1, 0.02, STEEL, x + Math.cos(q) * 0.14, 0.05, z + Math.sin(q) * 0.14, S)); k.torus(0.15, 0.016, GOLD, x, 0.045, z, { r: [PI / 2, 0, 0], seg: 18, rows: 5, ...S }); k.ball(0.03, z > 0 ? '#8dff6a' : '#ff3b30', x * 1.13, -0.03, z * 1.13, { g: 'neon', seg: 8, rows: 6 });
      if (x < 0 || z < 0) k.put([x, 0.225, z], PART.propeller, { r: [0, x + z * 0.6, 0] }); k.torus(0.63, 0.018, '#59617c', x, 0.16, z, { r: [PI / 2, 0, 0], seg: 36, rows: 6 }); for (let i = 0; i < 3; i++) k.box(0.025, 0.02, 0.52, '#59617c', x + Math.sin(a + (i - 1) * 2.1) * 0.38, 0.14, z + Math.cos(a + (i - 1) * 2.1) * 0.38, { r: [0, a + (i - 1) * 2.1, 0] });
    }
    // Camera on its holder, and the legs.
    k.box(0.12, 0.12, 0.12, '#59617c', 0, -0.3, 0.5, { round: 0.03 }); for (const s of [-1, 1]) k.box(0.03, 0.24, 0.1, '#59617c', s * 0.17, -0.46, 0.58, { round: 0.012 }); k.box(0.3, 0.24, 0.26, DARK, 0, -0.46, 0.6, { round: 0.06, seg: 3 }); k.cyl(0.1, 0.105, 0.08, '#30343f', 0, -0.38, 0.75, { r: [PI / 2, 0, 0], seg: 20 }); k.torus(0.095, 0.014, STEEL, 0, -0.34, 0.79, { seg: 20, rows: 6, ...S }); k.ball(0.078, '#12283f', 0, -0.34, 0.775, { s: [1, 1, 0.45], seg: 16, rows: 10, ...S }); k.ball(0.018, '#cfeaff', -0.028, -0.31, 0.808, { seg: 8, rows: 6, g: 'neon' }); k.ball(0.014, '#ff3b30', 0.11, -0.26, 0.73, { seg: 6, rows: 5, g: 'neon' });
    for (const s of [-1, 1]) { k.add(tube([[s * 0.62, -0.62, -0.72], [s * 0.6, -0.68, -0.6], [s * 0.6, -0.68, 0.6], [s * 0.62, -0.62, 0.72]], 0.032, { seg: 14, sides: 8 }), '#30343f'); for (const z of [-0.35, 0.35]) k.add(tube([[s * 0.36, -0.14, z * 0.8], [s * 0.52, -0.42, z], [s * 0.6, -0.67, z]], 0.028, { seg: 8, sides: 8 }), '#30343f'); for (const z of [-0.45, 0.45]) k.cyl(0.043, 0.043, 0.16, '#ff5d47', s * 0.6, -0.76, z, { r: [PI / 2, 0, 0], seg: 10 }); }
  },
  console(p, k) {
    // A small arcade machine for on the table: a sloping desk with the controls, and the screen behind it.
    const side = new THREE.Shape(); [[0.98, -0.36], [1.0, -0.2], [0.94, -0.08], [-0.1, 0.12], [-0.22, 0.24], [-0.38, 1.16], [-0.3, 1.36], [-0.42, 1.48], [-0.7, 1.46], [-0.78, 1.34], [-0.78, -0.36]].forEach(([z, y], i) => side[i ? 'lineTo' : 'moveTo'](z, y));
    p.add(new THREE.ExtrudeGeometry(side, { depth: 2.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), '#ffffff', { p: [1.05, 0, 0], r: [0, -PI / 2, 0] }); for (const s of [-1, 1]) p.add(new THREE.ExtrudeGeometry(side, { depth: 0.09, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.02, bevelSegments: 2 }), '#ffffff', { p: [s * 1.13 + 0.045, 0, 0], r: [0, -PI / 2, 0] });
    // The screen, tilted back a little, with a frame, a small game on it and the lit name above.
    k.put([0, 0.7, -0.25], (q) => {
      q.box(1.9, 0.98, 0.07, '#14151d', 0, -0.49, 0, { round: 0.03 }); q.box(1.68, 0.8, 0.03, '#0b1030', 0, -0.4, 0.03, { round: 0.012 }); for (const y of [-0.42, 0.41]) q.box(1.74, 0.02, 0.02, '#59617c', 0, y, 0.04);
      const bug = ['0100010', '0111110', '1101011', '1111111', '0101010']; [['#8dff6a', -0.52], ['#ff4fa3', 0], ['#38e8ff', 0.52]].forEach(([c, x]) => bug.forEach((l, i) => { let from = -1; [...l, '0'].forEach((v, j) => { if (v === '1' && from < 0) from = j; if (v === '0' && from >= 0) { q.box((j - from) * 0.045, 0.045, 0.012, c, x + ((from + j) / 2 - 3.5) * 0.045, 0.2 - i * 0.045, 0.05, N); from = -1; } }); }));
      for (const [x, y] of [[-0.6, -0.12], [-0.2, -0.05], [0.34, -0.14], [0.66, 0.0]]) q.box(0.016, 0.06, 0.012, '#ffffff', x, y, 0.05, N); q.box(0.2, 0.045, 0.012, GOLD, 0.1, -0.33, 0.05, N); q.box(0.05, 0.05, 0.012, GOLD, 0.1, -0.29, 0.05, N); q.box(0.014, 0.09, 0.012, '#ffffff', 0.1, -0.2, 0.05, N); for (let i = 0; i < 3; i++) q.box(0.05, 0.035, 0.012, '#ff3b5c', -0.75 + i * 0.075, 0.31, 0.05, N); q.box(0.26, 0.03, 0.012, '#ffffff', 0.62, 0.315, 0.05, N);
    }, { r: [-0.17, 0, 0] });
    k.put([0, 1.27, -0.27], (q) => { q.box(1.98, 0.2, 0.05, DARK, 0, -0.1, 0, { round: 0.02 }); q.box(1.9, 0.14, 0.02, '#ffe9a8', 0, -0.07, 0.025, N); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) q.box(0.085, 0.022, 0.012, i === 2 ? '#ff5d47' : NAVY, (i - 2) * 0.3 + s * 0.028, -0.012, 0.04, { r: [0, 0, -s * 0.75] }); }, { r: [-0.3, 0, 0] });
    // The controls: a dark plate, six buttons, two small ones and the coin slot in front.
    k.put([0, 0.035, 0.42], (q) => {
      q.box(2.02, 0.03, 0.88, '#23262f', 0, 0, 0, { round: 0.012 }); for (const s of [-1, 1]) q.box(0.03, 0.012, 0.8, GOLD, s * 0.97, 0.028, 0); q.torus(0.31, 0.012, GOLD, -0.55, 0.033, 0.0, { r: FRONT, seg: 26, rows: 5 }); q.cyl(0.24, 0.24, 0.012, '#0f1118', -0.55, 0.025, 0, { seg: 20 });
      ['#ff3b30', GOLD, '#22c58b', '#2e9bff', '#ff4fa3', '#8b5cf6'].forEach((c, i) => { const x = 0.16 + (i % 3) * 0.27; const z = -0.12 + Math.floor(i / 3) * 0.27 - (i % 3 === 1 ? 0.05 : 0); q.cyl(0.108, 0.115, 0.035, '#0f1118', x, 0.028, z, { seg: 18 }); q.cyl(0.082, 0.088, 0.055, c, x, 0.045, z, { seg: 18, ...S }); q.ball(0.078, c, x, 0.096, z, { s: [1, 0.25, 1], seg: 16, rows: 6, ...S }); }); for (const x of [-0.12, -0.0]) { q.cyl(0.035, 0.038, 0.035, '#ffffff', x + 0.02, 0.028, -0.33, { seg: 12 }); }
      for (const [x, z] of [[-0.93, -0.36], [0.93, -0.36], [-0.93, 0.36], [0.93, 0.36]]) q.cyl(0.02, 0.02, 0.012, STEEL, x, 0.028, z, { seg: 6, ...S });
    }, { r: [0.19, 0, 0] });
    k.box(0.42, 0.13, 0.02, DARK, 0.45, -0.3, 1.02, { round: 0.008 }); for (const x of [0.35, 0.55]) { k.box(0.1, 0.09, 0.015, '#ff8a1f', x, -0.28, 1.03, N); k.box(0.012, 0.05, 0.012, DARK, x, -0.26, 1.04); } for (let i = 0; i < 6; i++) k.box(0.03, 0.1, 0.016, DARK, -0.72 + i * 0.075, -0.29, 1.022);
    for (const s of [-1, 1]) { k.box(0.02, 0.07, 1.4, '#ffffff', s * 1.215, -0.18, 0.12); k.box(0.02, 0.045, 1.4, '#ff5d47', s * 1.215, -0.08, 0.1); for (const z of [-0.6, 0.75]) k.cyl(0.09, 0.1, 0.06, DARK, s * 0.95, -0.44, z, { seg: 14 }); for (const q of [-1, 1]) k.box(0.02, 0.07, 0.24, '#ffffff', s * 1.215, 0.4, -0.5 + q * 0.08, { r: [q * 0.75, 0, 0] }); }
  },
  moped(p, k) {
    const lay = { r: FRONT }; const w = (z) => { // a wheel with a tyre, a rim and a brake disc
      k.torus(0.3, 0.105, '#22242e', 0, -0.42, z, { r: [0, PI / 2, 0], seg: 28, rows: 9 }); ring(22, (a) => k.box(0.17, 0.02, 0.03, '#14151d', 0, -0.43 + Math.cos(a) * 0.4, z + Math.sin(a) * 0.4, { r: [a, 0, 0] })); k.torus(0.2, 0.03, STEEL, 0, -0.42, z, { r: [0, PI / 2, 0], seg: 24, rows: 6, s: [1, 1, 2.2], ...S }); k.cyl(0.07, 0.07, 0.22, STEEL, 0, -0.53, z, { r: SIDE, seg: 12, ...S }); ring(5, (a) => k.box(0.05, 0.2, 0.045, STEEL, 0, -0.52 + Math.cos(a) * 0.12, z + Math.sin(a) * 0.12, { r: [a, 0, 0], ...S })); k.cyl(0.13, 0.13, 0.015, '#8b98b5', 0.085, -0.4275, z, { r: SIDE, seg: 18, ...S });
    };
    w(-0.95); w(1.12);
    // Body: the round back, the floor, the shield in front of your legs and the mudguard.
    p.add(loft([[-1.42, 0.1, 0.1, 0, -0.42], [-1.36, 0.2, 0.2, 0, -0.38], [-1.1, 0.285, 0.31, 0, -0.32], [-0.75, 0.3, 0.33, 0, -0.29], [-0.4, 0.27, 0.32, 0, -0.27], [-0.2, 0.22, 0.28, 0, -0.24], [-0.12, 0.14, 0.18, 0, -0.2]], { seg: 24, n: 2.7 }), '#ffffff', lay);
    p.add(loft([[-0.3, 0.22, 0.07, 0, 0.0], [0.3, 0.27, 0.07, 0, 0.01], [0.62, 0.25, 0.07, 0, -0.03]], { seg: 20, n: 4 }), '#ffffff', lay);
    p.add(loft([[-0.04, 0.27, 0.045, 0, 0.66], [0.15, 0.33, 0.055, 0, 0.72], [0.45, 0.35, 0.06, 0, 0.68], [0.75, 0.29, 0.06, 0, 0.6], [0.95, 0.13, 0.055, 0, 0.54], [0.99, 0.05, 0.03, 0, 0.53]], { seg: 24, n: 2.4, lift: null }), '#ffffff');
    p.add(loft([[-0.52, 0.13, 0.02], [-0.3, 0.16, 0.03], [0, 0.165, 0.035], [0.3, 0.15, 0.03], [0.5, 0.1, 0.02]].map(([z, a, b]) => [z, a, b + 0.05, 0, -(Math.cos(z * 2.1) * 0.52 - 0.47)]), { seg: 16, steps: 3, n: 2.2 }), '#ffffff', { p: [0, -0.02, 1.12], r: FRONT });
    p.add(loft([[0.8, 0.1, 0.1, 0, 0.52], [0.98, 0.15, 0.13, 0, 0.52], [1.1, 0.14, 0.13, 0, 0.53], [1.17, 0.07, 0.07, 0, 0.52]], { seg: 18 }), '#ffffff');
    k.add(tube([[0, 0.45, 0.66], [0, 0.1, 0.88], [0, -0.1, 0.98]], 0.06, { seg: 8, sides: 9 }), STEEL, S); for (const s of [-1, 1]) { k.add(tube([[s * 0.02, -0.05, 0.96], [s * 0.15, -0.12, 1.0], [s * 0.15, -0.42, 1.12]], 0.032, { seg: 10, sides: 7 }), STEEL, S); k.cyl(0.04, 0.04, 0.03, DARK, s * 0.165, -0.435, 1.12, { r: SIDE, seg: 10 }); }
    // Saddle with piping, a rack at the back and a small top case.
    k.add(loft([[-1.25, 0.14, 0.05, 0, -0.68], [-1.18, 0.22, 0.08, 0, -0.68], [-0.85, 0.24, 0.085, 0, -0.67], [-0.6, 0.23, 0.075, 0, -0.65], [-0.3, 0.17, 0.07, 0, -0.65], [-0.2, 0.09, 0.03, 0, -0.63]], { seg: 20, n: 2.8 }), '#4a2c20', lay); k.add(tube([[0.12, 0.625, -0.2], [0.23, 0.625, -0.55], [0.26, 0.63, -0.9], [0.17, 0.63, -1.24], [-0.17, 0.63, -1.24], [-0.26, 0.63, -0.9], [-0.23, 0.625, -0.55], [-0.12, 0.625, -0.2]], 0.014, { seg: 30, sides: 5, closed: true }), '#f3ead9'); k.box(0.42, 0.012, 0.02, '#f3ead9', 0, 0.75, -0.72);
    for (const x of [-0.12, 0, 0.12]) k.add(tube([[x, 0.58, -1.2], [x, 0.66, -1.35], [x, 0.66, -1.62]], 0.016, { seg: 8, sides: 6 }), STEEL, S); k.box(0.44, 0.3, 0.34, '#b97a45', 0, 0.68, -1.5, { round: 0.05, seg: 2 }); for (const x of [-0.12, 0.12]) k.box(0.05, 0.32, 0.36, '#4a2c20', x, 0.67, -1.5, { round: 0.02 }); k.box(0.07, 0.05, 0.02, GOLD, 0.12, 0.8, -1.31, S); k.box(0.07, 0.05, 0.02, GOLD, -0.12, 0.8, -1.31, S);
    // Handlebar: grips, brake levers, mirrors, the big lamp and the dial.
    k.add(tube([[-0.56, 0.98, 0.36], [-0.34, 1.05, 0.47], [0, 1.06, 0.52], [0.34, 1.05, 0.47], [0.56, 0.98, 0.36]], 0.03, { seg: 16, sides: 8 }), STEEL, S);
    for (const s of [-1, 1]) { k.add(tube([[s * 0.38, 1.04, 0.455], [s * 0.6, 0.965, 0.34]], 0.048, { seg: 1, sides: 10 }), DARK); k.ball(0.05, STEEL, s * 0.605, 0.963, 0.338, { seg: 10, rows: 7, ...S }); k.add(tube([[s * 0.32, 1.05, 0.52], [s * 0.45, 1.03, 0.52], [s * 0.57, 0.98, 0.43]], 0.013, { seg: 8, sides: 6 }), STEEL, S); k.add(tube([[s * 0.28, 1.07, 0.49], [s * 0.34, 1.22, 0.5], [s * 0.42, 1.32, 0.46]], 0.012, { seg: 8, sides: 6 }), STEEL, S); k.cyl(0.095, 0.095, 0.03, DARK, s * 0.44, 1.35, 0.45, { r: FRONT, seg: 20 }); k.cyl(0.082, 0.082, 0.012, '#cfe8f5', s * 0.44, 1.359, 0.433, { r: FRONT, seg: 20, ...S }); k.ball(0.04, '#ff8a1f', s * 0.27, 0.62, 0.72, { s: [1, 1, 0.8], seg: 12, rows: 8, ...N }); k.ball(0.035, '#ff8a1f', s * 0.2, 0.33, -1.36, { seg: 10, rows: 7, ...N }); }
    k.torus(0.115, 0.02, STEEL, 0, 1.0, 0.655, { seg: 26, rows: 7, ...S }); k.ball(0.11, '#fff6c9', 0, 1.0, 0.635, { s: [1, 1, 0.45], seg: 18, rows: 10, ...N }); k.cyl(0.075, 0.075, 0.02, '#0f1118', 0, 1.14, 0.44, { r: [-0.5, 0, 0], seg: 18 }); k.torus(0.075, 0.01, STEEL, 0, 1.16, 0.435, { r: [PI / 2 - 0.5, 0, 0], seg: 18, rows: 5, ...S }); k.box(0.01, 0.008, 0.06, '#ff3b30', 0.015, 1.165, 0.44, { r: [-0.5, 0.5, 0] });
    // Small things: badge, grille, floor mat, tail light, plate, exhaust and stand.
    k.box(0.018, 0.3, 0.02, STEEL, 0, 0.42, 0.75, { r: [-0.08, 0, 0], ...S }); for (let i = 0; i < 5; i++) k.box(0.16 - i * 0.012, 0.018, 0.02, DARK, 0, 0.12 + i * 0.045, 0.776); for (let i = 0; i < 5; i++) k.box(0.4, 0.014, 0.035, DARK, 0, 0.068, -0.02 + i * 0.12); k.box(0.2, 0.08, 0.04, '#ff3b30', 0, 0.42, -1.4, { round: 0.02, ...N }); k.box(0.22, 0.14, 0.015, '#ffffff', 0, 0.17, -1.425, { r: [0.25, 0, 0] }); for (let i = 0; i < 4; i++) k.box(0.022, 0.05, 0.012, NAVY, -0.06 + i * 0.04, 0.215, -1.432, { r: [0.25, 0, 0] });
    for (const s of [-1, 1]) { k.add(tube([[s * 0.285, 0.33, -0.35], [s * 0.315, 0.35, -0.8], [s * 0.25, 0.36, -1.2]], 0.014, { seg: 10, sides: 5 }), STEEL, S); for (let i = 0; i < 4; i++) k.box(0.012, 0.09, 0.025, DARK, s * 0.302, 0.17, -0.62 - i * 0.06, { r: [0.3, 0, 0] }); } k.add(loft([[-0.42, 0.05, 0.05], [-0.38, 0.08, 0.075], [0.1, 0.075, 0.07], [0.22, 0.035, 0.035], [0.5, 0.03, 0.03]], { seg: 14 }), STEEL, { p: [0.25, -0.33, -1.0], r: [PI / 2 - 0.1, 0, 0], ...S }); k.cyl(0.035, 0.035, 0.03, DARK, 0.25, -0.31, -1.42, { r: FRONT, seg: 10 }); k.add(tube([[-0.18, -0.08, -0.1], [-0.36, -0.68, -0.2]], 0.022, { seg: 1, sides: 6 }), '#59617c');
    k.box(0.4, 0.05, 0.3, '#14151d', 0, 0.045, 0.2, { round: 0.02 });
  },
  // A little round car from long ago.
  car(p, k) {
    const lay = { r: FRONT }; const W = '#ffffff';
    p.add(loft([[-1.53, 0.3, 0.08, 0, 0.0], [-1.47, 0.52, 0.2, 0, -0.02], [-1.22, 0.65, 0.31, 0, -0.05], [-0.6, 0.71, 0.33, 0, -0.04], [0, 0.72, 0.32, 0, -0.03], [0.6, 0.7, 0.33, 0, -0.04], [1.1, 0.62, 0.32, 0, -0.03], [1.38, 0.5, 0.25, 0, 0.0], [1.48, 0.32, 0.12, 0, 0.02]], { seg: 32, n: 2.9 }), W, lay);
    k.add(loft([[0.2, 0.67, 0.98, 0, -0.34], [0.45, 0.62, 0.86, 0, -0.35], [0.7, 0.55, 0.72, 0, -0.37], [0.82, 0.5, 0.6, 0, -0.38]], { seg: 32, n: 3.6 }), '#22384d', S);
    p.add(loft([[0.72, 0.565, 0.735, 0, -0.37], [0.8, 0.555, 0.71, 0, -0.375], [0.87, 0.46, 0.58, 0, -0.38], [0.9, 0.26, 0.34, 0, -0.38], [0.905, 0.05, 0.05, 0, -0.38]], { seg: 32, n: 3.4 }), W);
    for (const s of [-1, 1]) {
      p.add(tube([[s * 0.56, 0.25, 0.5], [s * 0.515, 0.5, 0.38], [s * 0.465, 0.76, 0.22]], 0.042, { seg: 6, sides: 8 }), W); p.add(tube([[s * 0.54, 0.22, -1.12], [s * 0.5, 0.5, -1.02], [s * 0.44, 0.76, -0.9]], 0.07, { seg: 6, sides: 8 }), W); p.add(tube([[s * 0.675, 0.25, -0.38], [s * 0.625, 0.5, -0.38], [s * 0.565, 0.76, -0.38]], 0.032, { seg: 6, sides: 8 }), W);
      // Mudguards, running board, chrome strip, door lines and handle.
      for (const z of [-0.95, 0.95]) p.add(loft([[-0.4, 0.05, 0.02], [-0.33, 0.13, 0.05], [0, 0.15, 0.07], [0.33, 0.13, 0.05], [0.4, 0.05, 0.02]].map(([u, a, b]) => [u, a, b, 0, -Math.cos(u * 3.4) * 0.3 - 0.06]), { seg: 14, steps: 4 }), W, { p: [s * 0.62, -0.34, z], ...lay });
      k.box(0.14, 0.05, 1.05, DARK, s * 0.68, -0.33, 0, { round: 0.02 }); k.add(tube([[s * 0.5, 0.14, 1.28], [s * 0.655, 0.15, 0.9], [s * 0.722, 0.15, 0], [s * 0.69, 0.15, -0.8], [s * 0.5, 0.14, -1.42]], 0.014, { seg: 24, sides: 5 }), STEEL, S);
      for (const [z, x] of [[0.42, 0.712], [-0.42, 0.722]]) k.box(0.012, 0.42, 0.014, '#30343f', s * x, -0.22, z); k.box(0.03, 0.03, 0.15, STEEL, s * 0.725, 0.08, -0.3, { round: 0.01, ...S });
      k.add(tube([[s * 0.62, 0.28, 0.46], [s * 0.76, 0.36, 0.46]], 0.014, { seg: 1, sides: 6 }), STEEL, S); k.ball(0.075, STEEL, s * 0.79, 0.39, 0.46, { s: [1, 1, 0.5], seg: 14, rows: 9, ...S }); k.cyl(0.06, 0.06, 0.01, '#cfe8f5', s * 0.79, 0.385, 0.42, { r: FRONT, seg: 16, ...S });
      // Eyes at the front, small red lights at the back.
      k.torus(0.13, 0.026, STEEL, s * 0.42, 0.1, 1.4, { r: [-0.12, s * 0.2, 0], seg: 26, rows: 7, ...S }); k.ball(0.125, '#fff6c9', s * 0.42, 0.1, 1.4, { s: [1, 1, 0.5], r: [-0.12, s * 0.2, 0], seg: 18, rows: 10, ...N }); k.ball(0.042, '#ff8a1f', s * 0.44, -0.09, 1.42, { seg: 10, rows: 7, ...N }); k.ball(0.07, '#ff3b30', s * 0.45, 0.06, -1.44, { s: [1, 1.4, 0.5], seg: 12, rows: 8, ...N });
      for (const z of [-1, 1]) k.box(0.05, 0.12, 0.06, STEEL, s * 0.3, -0.24, z > 0 ? 1.52 : -1.56, { round: 0.02, ...S });
      k.add(tube([[s * 0.25, -0.3, -1.2], [s * 0.25, -0.31, -1.58]], 0.035, { seg: 1, sides: 9 }), STEEL, S); k.add(tube([[s * 0.1, 0.265, 0.62], [s * 0.34, 0.46, 0.47]], 0.01, { seg: 1, sides: 5 }), DARK);
    }
    // Bumpers, grille, badge, bonnet line, plates and what lies on the roof.
    k.add(tube([[-0.64, -0.18, 1.2], [-0.5, -0.18, 1.45], [0, -0.18, 1.56], [0.5, -0.18, 1.45], [0.64, -0.18, 1.2]], 0.04, { seg: 24, sides: 8 }), STEEL, S); k.add(tube([[-0.62, -0.18, -1.28], [-0.5, -0.18, -1.52], [0, -0.18, -1.6], [0.5, -0.18, -1.52], [0.62, -0.18, -1.28]], 0.04, { seg: 24, sides: 8 }), STEEL, S);
    for (let i = 0; i < 4; i++) k.box(0.36 - i * 0.04, 0.016, 0.03, STEEL, 0, 0.0 - i * 0.045, 1.475 - i * 0.004, S); k.cyl(0.055, 0.055, 0.03, GOLD, 0, 0.14, 1.44, { r: [PI / 2 - 0.5, 0, 0], seg: 18, ...S });
    k.box(0.32, 0.12, 0.02, '#ffffff', 0, -0.17, -1.655, { round: 0.008 }); k.box(0.3, 0.1, 0.02, '#ffffff', 0, -0.2, 1.61, { round: 0.008 }); for (let i = 0; i < 4; i++) { k.box(0.03, 0.05, 0.01, NAVY, -0.09 + i * 0.06, -0.175, 1.622); k.box(0.03, 0.05, 0.01, NAVY, -0.09 + i * 0.06, -0.14, -1.667); }
    for (const z of [-0.12, -0.64]) { k.add(tube([[-0.47, 0.86, z], [-0.45, 0.97, z], [0.45, 0.97, z], [0.47, 0.86, z]], 0.018, { seg: 14, sides: 6 }), STEEL, S); } for (let i = 0; i < 4; i++) k.box(0.05, 0.022, 0.8, '#c98a4e', -0.33 + i * 0.22, 0.98, -0.38, { round: 0.008 });
    k.box(0.62, 0.22, 0.42, '#8a4b2a', -0.02, 1.0, -0.42, { round: 0.045, seg: 2 }); for (const x of [-0.2, 0.16]) k.box(0.05, 0.235, 0.435, '#5a2f1a', x, 0.996, -0.42, { round: 0.015 }); k.box(0.16, 0.035, 0.03, GOLD, -0.02, 1.1, -0.2, { round: 0.01, ...S });
    k.box(0.95, 0.06, 2.3, DARK, 0, -0.4, 0, { round: 0.03 }); for (const [x, z] of [[-0.62, 0.95], [-0.62, -0.95], [0.62, -0.95]]) k.put([x, -0.35, z], PART.carwheel);
  },
  // A small plane with two pairs of wings.
  plane(p, k) {
    const lay = { r: FRONT }; const W = '#ffffff';
    p.add(loft([[-1.6, 0.03, 0.06, 0, -0.16], [-1.3, 0.09, 0.12, 0, -0.13], [-0.7, 0.2, 0.22, 0, -0.06], [-0.1, 0.28, 0.3, 0, -0.03], [0.5, 0.31, 0.32, 0, 0], [0.9, 0.31, 0.31, 0, 0], [1.05, 0.29, 0.29, 0, 0]], { seg: 28, n: 2.3 }), W, lay);
    const wing = (b, y, z, x, w, c, t = 0.035) => b.add(loft([[-x, 0.008, w * 0.5], [-x + 0.07, t * 0.8, w * 0.8], [-x + 0.2, t, w], [x - 0.2, t, w], [x - 0.07, t * 0.8, w * 0.8], [x, 0.008, w * 0.5]], { seg: 18, steps: 2 }), c, { p: [0, y, z], r: SIDE });
    wing(p, 0.72, 0.4, 1.75, 0.34, W); wing(p, -0.2, 0.3, 1.6, 0.32, W); wing(p, 0.18, -1.38, 0.62, 0.2, W, 0.022);
    p.add(loft([[0.1, 0.022, 0.24, 0, -1.4], [0.35, 0.024, 0.22, 0, -1.46], [0.55, 0.02, 0.14, 0, -1.52], [0.62, 0.008, 0.05, 0, -1.54]], { seg: 16 }), W);
    // White tips and stripes, the line of the rudder and a star on the tail.
    for (const s of [-1, 1]) { for (const [y, z, x, w] of [[0.72, 0.4, 1.35, 0.342], [-0.2, 0.3, 1.2, 0.322]]) { k.add(loft([[-0.09, 0.037, w], [0.09, 0.037, w]], { seg: 18, steps: 1, out: 0.003 }), '#ffffff', { p: [s * x, y, z], r: SIDE }); k.box(0.62, 0.004, 0.012, '#59617c', s * (x - 0.35), y + 0.028, z - w * 0.55); } k.box(0.004, 0.42, 0.012, '#59617c', s * 0.025, 0.14, -1.5);
      const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2; const r = i % 2 ? 0.045 : 0.105; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } k.add(new THREE.ExtrudeGeometry(star, { depth: 0.006, bevelEnabled: false }), GOLD, { p: [s * 0.027, 0.36, -1.44], r: [0, s * PI / 2, 0] });
      // Struts and wires between the wings.
      for (const z of [0.18, 0.6]) { k.add(tube([[s * 1.05, -0.17, z - 0.09], [s * 1.12, 0.7, z]], 0.02, { seg: 1, sides: 7 }), '#c98a4e'); k.add(tube([[s * 0.24, 0.22, z], [s * 0.36, 0.7, z]], 0.018, { seg: 1, sides: 7 }), '#c98a4e'); } k.add(tube([[s * 0.36, 0.69, 0.4], [s * 1.05, -0.17, 0.3]], 0.006, { seg: 1, sides: 4 }), STEEL, S); k.add(tube([[s * 0.3, -0.12, 0.3], [s * 1.12, 0.69, 0.4]], 0.006, { seg: 1, sides: 4 }), STEEL, S);
      // Wheels with their legs.
      k.add(tube([[s * 0.2, -0.24, 0.62], [s * 0.42, -0.62, 0.72]], 0.026, { seg: 1, sides: 7 }), STEEL, S); k.add(tube([[s * 0.2, -0.24, 0.3], [s * 0.42, -0.62, 0.72]], 0.02, { seg: 1, sides: 7 }), STEEL, S); k.torus(0.15, 0.06, '#22242e', s * 0.48, -0.62, 0.72, { r: [0, PI / 2, 0], seg: 24, rows: 9 }); k.cyl(0.12, 0.12, 0.06, '#fff6e6', s * 0.48, -0.65, 0.72, { r: SIDE, seg: 20 }); k.ball(0.05, STEEL, s * 0.515, -0.62, 0.72, { s: [0.5, 1, 1], seg: 12, rows: 8, ...S });
    }
    k.cyl(0.018, 0.018, 0.96, STEEL, 0, -1.1, 0.72, { r: SIDE, seg: 8 }); k.add(tube([[0, 0.03, -1.35], [0, -0.1, -1.5]], 0.018, { seg: 1, sides: 6 }), STEEL, S); k.ball(0.055, '#22242e', 0, -0.12, -1.52, { s: [0.5, 1, 1], seg: 12, rows: 8 });
    // The open cockpit: padded rim, seat, stick and windscreen.
    k.ball(1, '#17181f', 0, 0.265, -0.18, { s: [0.2, 0.035, 0.29], seg: 22, rows: 8 }); k.torus(1, 0.13, '#6b3a20', 0, 0.285, -0.18, { r: [PI / 2, 0, 0], s: [0.205, 0.295, 0.25], seg: 28, rows: 7 }); k.box(0.26, 0.26, 0.07, '#8a4b2a', 0, 0.24, -0.36, { round: 0.03, seg: 2, r: [-0.2, 0, 0] }); k.cyl(0.012, 0.012, 0.14, STEEL, 0, 0.27, -0.08, { seg: 6 }); k.ball(0.028, '#ff3b30', 0, 0.42, -0.08, { seg: 10, rows: 7 });
    k.box(0.32, 0.17, 0.012, '#a9dcf5', 0, 0.3, 0.13, { r: [-0.45, 0, 0], round: 0.005, ...S }); k.add(tube([[-0.165, 0.29, 0.16], [-0.155, 0.47, 0.08], [0.155, 0.47, 0.08], [0.165, 0.29, 0.16]], 0.012, { seg: 16, sides: 6 }), STEEL, S);
    // The engine: a dark ring with nine cylinders and exhaust pipes.
    k.cyl(0.27, 0.29, 0.1, '#30343f', 0, -0.05, 1.08, { r: FRONT, seg: 28 }); ring(9, (a) => { k.cyl(0.05, 0.055, 0.17, '#8b98b5', Math.sin(a) * 0.25, Math.cos(a) * 0.25 - 0.085, 1.16, { r: [0, 0, -a], seg: 12, ...S }); for (const q of [0.2, 0.25, 0.3]) k.cyl(0.066, 0.066, 0.012, '#59617c', Math.sin(a) * q, Math.cos(a) * q - 0.006, 1.16, { r: [0, 0, -a], seg: 12 }); }); k.cyl(0.13, 0.17, 0.16, STEEL, 0, -0.08, 1.18, { r: FRONT, seg: 20, ...S }); k.torus(0.31, 0.022, GOLD, 0, 0, 1.03, { seg: 30, rows: 7, ...S }); for (const s of [-1, 1]) k.add(tube([[s * 0.24, -0.16, 1.08], [s * 0.31, -0.2, 0.9], [s * 0.31, -0.19, 0.62]], 0.03, { seg: 8, sides: 8 }), '#59617c', S);
  },
};
const AT = { car: ['carwheel', [0.62, -0.35, 0.95]], plane: ['bigprop', [0, 0, 1.3], [0, 0, 0.55]], skateboard: ['wheels', [0, -0.22, 0.85]], boombox: ['speaker', [0.8, -0.1, 0.37]], bike: ['bikewheel', [0.98, -0.25, 0]], console: ['stick', [-0.55, 0.06, 0.44], [-PI / 2 + 0.19, 0, 0]], drone: ['propeller', [1, 0.225, 1]], moped: ['battery', [0, 0.3, 0.2]] };
// Cuts long triangles into short ones along z, so that a flat shape can be bent.
function cut(g) {
  const src = (g.index ? g.toNonIndexed() : g).attributes.position; let tris = []; for (let i = 0; i < src.count; i += 3) tris.push([0, 1, 2].map((j) => [src.getX(i + j), src.getY(i + j), src.getZ(i + j)]));
  for (let r = 0; r < 7; r++) { const next = []; let more = false; for (const t of tris) { let e = 0; let best = 0; for (let i = 0; i < 3; i++) { const d = Math.abs(t[i][1] - t[(i + 1) % 3][1]); if (d > best) { best = d; e = i; } } if (best < (isCoarse() ? 0.7 : 0.34)) { next.push(t); continue; } more = true; const a = t[e]; const b = t[(e + 1) % 3]; const c = t[(e + 2) % 3]; const m = a.map((v, i) => (v + b[i]) / 2); next.push([a, m, c], [m, b, c]); } tris = next; if (!more) break; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3)); return out;
}
// Draws one in a colour, inside another model.
export function drawItem(k, type, color) { const p = new Fine(); p.base = k.base; ITEM[type](p, k); p.recolor(color).into(k); const [id, at, r] = AT[type]; k.put(at, PART[id], { r }); }
export function makePart(id) { const k = new Fine(); PART[id](k); return k.build(); }
// `paint` is the mesh that changes colour, and `part` the piece that can be missing.
export function makeItem(type, color = '#a9a294') {
  const root = new THREE.Group(); const p = new Fine(); const k = new Fine(); ITEM[type](p, k); const [id, at, turn = [0, 0, 0]] = AT[type];
  const paint = p.build({ materials: { solid: new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.1 }) } }).children[0]; paint.userData.ownMaterial = true;
  const part = makePart(id); part.position.set(...at); part.rotation.set(...turn); root.add(paint, k.build(), part); root.userData = { paint, part }; return root;
}
