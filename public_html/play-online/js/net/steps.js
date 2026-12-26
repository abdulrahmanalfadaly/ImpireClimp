// What you hear while you walk through the city: which area has which music, and the footsteps of you and whoever is close.
import { ROADS, WALKS, SQUARE } from './land.js';

// The area of a place. Each one has its own tune in audio.js.
export const areaAt = (x, z) => (z > 26 ? 'sea' : x < -67 ? 'homes' : z < -46 ? (x > 46 ? 'work' : 'square') : x > 78 ? 'park' : 'street');
const hard = [...ROADS, ...WALKS, SQUARE, [-67, -9.5, 71, 9.5]];
// What the ground is made of there: a pier, sand, pavement or grass.
export const soilAt = (x, z, pads = []) => (pads.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) ? 'wood' : z > 27 ? 'sand' : hard.some(([a, b, c, d]) => x > a && x < c && z > b && z < d) ? 'stone' : 'grass');
const EAR = 11; // how far away you hear somebody walk, in metres

export class Steps {
  constructor(snd) { this.snd = snd; this.feet = new Map(); this.area = null; this.wait = 0; }
  // One person who walks. A foot comes down whenever the legs are furthest apart, just like posePerson moves them.
  walk(id, t, v, soil, loud = 1) {
    const f = this.feet.get(id) || { side: 0, last: -1 }; this.feet.set(id, f); if (v < 0.7) { f.side = 0; return; }
    const side = Math.cos(t * (6 + v * 0.75)) > 0 ? 1 : -1; if (side !== f.side && t - f.last > 0.17) { if (f.side) this.snd.step(soil(), loud * Math.min(1, 0.55 + v * 0.08), side); f.last = t; } f.side = side;
  }
  // The street, every frame. `quiet` is on while something else covers the screen.
  street(dt, world, others, quiet) {
    const p = world.player; if (!p || world.cine) return; const { x, z } = p.root.position; const on = (a, b) => () => soilAt(a, b, world.pads);
    // The music only changes when you stay in the new area for a moment, so it does not jump at the border.
    const now = areaAt(x, z); if (now === this.area) this.wait = 0; else if (!this.area || (this.wait += dt) > 1.2) { this.area = this.snd.area = now; this.wait = 0; }
    if (quiet) return; if (!p.rideId && !p.jump.up && !world.fly && !world.sitting) this.walk('me', world.t, p.speed || 0, on(x, z));
    for (const o of others.who.values()) { const d = Math.hypot(o.x - x, o.z - z); if (d > EAR || !o.root?.visible || o.p.ride || o.p.aboard || o.to?.y !== null || o.masked) { this.feet.delete(o.id); continue; } this.walk(o.id, others.t + o.tick, o.v, on(o.x, o.z), 0.55 * (1 - d / EAR)); }
  }
}
