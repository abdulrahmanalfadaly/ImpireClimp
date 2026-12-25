// The glider itself, and how somebody hangs under it. It is the same for you and for everybody else in the air.
import * as THREE from 'three';
import { free } from '../kit.js';
import { drawTwice, sheet, tube } from '../loft.js';

const PI = Math.PI; const COLORS = ['#ff5d47', '#ffb938', '#22c58b', '#2e9bff']; const NAVY = '#1b2747'; const HALF = 3.7; // from the middle to a wing tip
const nose = (u) => 1.55 - 1.95 * u; const tail = (u) => -0.6 - 0.42 * u + Math.sin(((u * 4) % 1) * PI) * 0.1; const rise = (u, v) => 0.1 + 0.16 * u + Math.sin(v * PI) * 0.2 * (1 - u * 0.6);
// The keel of the wing is at height 0, and the bar to hold on to hangs below it.
export const makeGlider = () => drawTwice(0.03, (k) => {
  for (const s of [-1, 1]) {
    COLORS.forEach((c, i) => k.add(sheet((a, v) => { const u = Math.min(1, (i + a) / 4); const w = Math.min(u, 0.999); return [s * u * HALF, rise(u, v), nose(u) + (tail(w) - nose(u)) * v]; }, 4, 5, { both: true, flip: s > 0 }), c, { keep: true }));
    k.add(tube([0, 0.33, 0.67, 1].map((u) => [s * u * HALF, rise(u, 0) - 0.01, nose(u)]), 0.045, { seg: 8, sides: 6 }), '#ffffff', { keep: true });
    for (const u of [0.25, 0.5, 0.75]) k.add(tube([0, 0.5, 1].map((v) => [s * u * HALF, rise(u, v) + 0.012, nose(u) + (tail(u) - nose(u)) * v]), 0.018, { seg: 5, sides: 4 }), '#ffffff');
    k.add(tube([[0, 0, 0.35], [s * 1.7, 0.1, 0.05]], 0.03, { seg: 1, sides: 5 }), NAVY); k.add(tube([[s * 0.04, 0, 0.38], [s * 0.56, -1.22, 0.62]], 0.034, { seg: 1, sides: 6 }), NAVY, { keep: true }); k.add(tube([[s * 0.56, -1.22, 0.62], [s * 1.8, 0.12, 0.1]], 0.009, { seg: 1, sides: 3 }), NAVY);
  }
  k.add(tube([[0, 0.02, 1.5], [0, 0, 0.4], [0, 0.02, -0.75]], 0.036, { seg: 3, sides: 6 }), NAVY, { keep: true }); k.add(tube([[-0.62, -1.22, 0.62], [0.62, -1.22, 0.62]], 0.036, { seg: 1, sides: 6 }), NAVY, { keep: true });
});

// `lie` goes from 0, standing with the wing held up, to 1, lying in the air. `roll` leans to a side, and `nod` is how steep it goes down.
export function poseGlide(root, person, wing, { lie, roll = 0, nod = 0, t = 0 }) {
  const u = person.userData; root.rotation.order = 'YXZ'; root.rotation.x = nod * lie; root.rotation.z = -roll * 0.62 * lie; const sway = Math.sin(t * 2.2) * 0.03 * lie;
  person.rotation.set(1.36 * lie, 0, -roll * 0.16 * lie + sway); person.position.set(roll * 0.1 * lie, 0.16 * lie, -0.86 * lie); wing.position.set(0, 2.13 - lie * 0.72, 0.1 * lie); wing.rotation.set(-0.06 + sway * 0.6, 0, 0);
  const arm = -1.02 - lie * 0.98; u.armL.rotation.x = u.armR.rotation.x = arm; u.armL.rotation.z = -0.3 * lie - 0.16; u.armR.rotation.z = 0.3 * lie + 0.16; if (u.elbowL) u.elbowL.rotation.x = u.elbowR.rotation.x = -0.12; const kick = Math.sin(t * 3.1) * 0.05 * lie;
  if (lie > 0.05) { u.legL.rotation.x = (0.1 + kick) * lie; u.legR.rotation.x = (0.16 - kick) * lie; if (u.kneeL) { u.kneeL.rotation.x = 0.16 * lie; u.kneeR.rotation.x = 0.42 * lie; } u.body.rotation.x = 0; } u.head.rotation.x = -0.72 * lie;
}
// Back on their feet.
export function standUp(root, person) { root.rotation.x = root.rotation.z = 0; person.rotation.set(0, 0, 0); person.position.set(0, 0, 0); person.userData.head.rotation.x = 0; person.userData.armL.rotation.z = -0.11; person.userData.armR.rotation.z = 0.11; }

// Somebody else in the air. How far they lean is seen from how fast they turn.
export function flyOther(o, dt, t, turned, ground) {
  if (!o.p.glide) { if (o.wing) { if (o.wing.parent === o.root) standUp(o.root, o.person); free(o.wing); o.wing = null; o.gliding = false; } return; }
  if (!o.wing) { o.wing = makeGlider(); o.lie = 0; o.roll = 0; o.gliding = true; } if (o.wing.parent !== o.root) { o.root.add(o.wing); o.root.userData.simple = undefined; o.shade = undefined; }
  const up = o.y - ground; const k = Math.min(1, dt * 4); o.lie += ((up > 1.6 && o.v > 3 ? 1 : 0) - o.lie) * k; o.roll += (Math.max(-1, Math.min(1, -turned / Math.max(dt, 0.001) / 1.3)) - o.roll) * k; poseGlide(o.root, o.person, o.wing, { lie: o.lie, roll: o.roll, nod: 0.08, t });
}
