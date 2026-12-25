// The small Teleport button on announcements. It takes you to the event, unless you are in the middle of something you cannot just leave.
import { SLY } from './money-rules.js';

const BEHIND = 8; // Sly runs, so you arrive this far behind him and still have to catch him
export class Teleport {
  // where() is where you stand, or nothing while you are not in the street. tied() says why you cannot leave now. free() closes what is open, and says whether that worked. jump(x, z) brings you there.
  constructor({ where, tied, free, jump, sly, no }) { Object.assign(this, { where, tied, free, jump, sly, no }); }
  // Whether you are already there, so a button makes no sense.
  here([x, z], r = 14) { const p = this.where(); return !!p && Math.hypot(p.x - x, p.z - z) < r; }
  // What an announcement needs for its button. `at` is a place, or 'sly' for wherever he is when you press it.
  to(at) { return !at || (at !== 'sly' && this.here(at)) ? null : { label: 'Teleport', go: () => this.go(at) }; }
  // Answers true when you are on your way.
  go(at) {
    const why = this.tied(); if (why) { this.no(why); return false; }
    if (at === 'sly') { const s = this.sly(); if (!s) { this.no('Sly is gone already.'); return false; } at = [Math.max(SLY.x0, Math.min(SLY.x1, s.x - Math.sin(s.f) * BEHIND)), Math.max(-4, Math.min(4, s.z - Math.cos(s.f) * BEHIND))]; }
    if (!this.free()) return false; this.jump(...at); return true;
  }
}
