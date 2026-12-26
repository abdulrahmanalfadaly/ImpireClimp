// How somebody stands for a photo. A pose is put on top of posePerson in every frame, until `restPose` takes it off again.
import { posePerson } from '../models.js';
import { poseEmote, restEmote } from './others.js';

const EMOTE = new Set(['wave', 'cheer', 'laugh', 'dance']); const L = ['L', 'R'];
const clean = (u) => { for (const q of L) { u[`elbow${q}`].rotation.y = u[`elbow${q}`].rotation.z = 0; u[`leg${q}`].rotation.z = 0; u[`arm${q}`].rotation.y = 0; } u.head.rotation.set(0, 0, 0); };
// `arm(side, x, z, fold, turn)`: forward, out to the side, how far the elbow bends, and which way.
const HOLD = {
  stand() {},
  hero(u, arm, p, t) { for (const s of [-1, 1]) { arm(s, 0.28, 0.92, -0.35, -1.5); u[s < 0 ? 'legL' : 'legR'].rotation.z = s * 0.16; } u.head.rotation.x = -0.1; p.rotation.y = Math.sin(t * 0.8) * 0.04; },
  cool(u, arm, p) { arm(-1, -0.72, 0.2, -1.05, -1.35); arm(1, -0.95, 0.2, -0.95, -1.4); u.head.rotation.z = 0.1; p.rotation.z = -0.03; },
  jump(u, arm, p, t) { p.position.y += 0.55 + Math.sin(t * 2) * 0.03; arm(-1, -2.7, 0.45, -0.25, 0); arm(1, -2.7, 0.45, -0.25, 0); u.legL.rotation.x = -0.9; u.kneeL.rotation.x = 1.5; u.legR.rotation.x = 0.35; u.kneeR.rotation.x = 1.25; },
  point(u, arm) { arm(1, -1.45, 0.1, -0.05, 0); arm(-1, 0.28, 0.92, -0.35, -1.5); u.head.rotation.z = -0.08; },
  // Both hands behind the head.
  relax(u, arm, p, t) { arm(-1, -3.0, 0.72, -0.1, -1.5); arm(1, -3.0, 0.72, -0.1, -1.5); u.head.rotation.z = Math.sin(t * 1.4) * 0.08; p.rotation.z = Math.sin(t * 1.4) * 0.03; },
  think(u, arm) { arm(1, -0.95, 0.02, -1.95, -0.62); arm(-1, -0.62, 0.15, -0.95, -1.35); u.head.rotation.x = -0.12; u.head.rotation.z = 0.14; },
  sit(u, arm, p, t) { posePerson(p, t, 0, 'sit'); p.position.y -= 0.36; u.legL.rotation.x = u.legR.rotation.x = -1.5; u.kneeL.rotation.x = u.kneeR.rotation.x = 0.1; arm(-1, 0.55, 0.25, -0.05, 0); arm(1, 0.55, 0.25, -0.05, 0); u.head.rotation.z = Math.sin(t) * 0.05; },
};
// `ride` is what somebody is on. There they only move their arms.
export function holdPose(person, id, t, ride) {
  const u = person.userData; restEmote(person, ride); clean(u); if (EMOTE.has(id)) { poseEmote(person, { e: id, until: t + 9 }, t); return; } if (ride && (id === 'sit' || id === 'jump')) return;
  HOLD[id]?.(u, (s, x, z, fold, turn) => { const q = s < 0 ? 'L' : 'R'; u[`arm${q}`].rotation.x = x; u[`arm${q}`].rotation.z = s * z; u[`elbow${q}`].rotation.x = fold; u[`elbow${q}`].rotation.z = s * turn; }, person, t);
}
export function restPose(person, ride) { clean(person.userData); restEmote(person, ride); }
