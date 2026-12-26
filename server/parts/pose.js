// Posing for photos. Everybody sees how you stand, so friends can take one together. Nothing of this is saved.
import { has, no } from '../tools.js';
import { POSES, PHOTO_NEAR } from '../../public_html/play-online/js/net/pose-rules.js';

const WAIT = 60e3; // friends hear about your photos at most this often
export default {
  name: 'pose', quiet: ['pose'],
  profile(c, r) { return r.tmp.pose ? { pose: r.tmp.pose } : {}; },
  actions: {
    pose(c, r, id) {
      if (id !== null && !has(POSES, id)) return no('There is no such pose.'); const was = r.tmp.pose || null; if (id === was) return {}; r.tmp.pose = id; c.fresh.people = true; if (was || !id) return {};
      const t = c.now(); if (t - (r.tmp.photoAt || 0) < WAIT) return {}; r.tmp.photoAt = t; const me = c.on.get(r.id); if (!me || me.pos.m === 3) return {};
      for (const [q, o] of c.on) if (q !== r.id && o.pos.m !== 3 && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) < PHOTO_NEAR) c.send(q, { t: 'fx', type: 'photo', data: { name: r.s.player.name } });
      return {};
    },
  },
};
