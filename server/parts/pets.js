// Pets: what they wish for, making shining pets, and which ones play in their garden.
import { no } from '../tools.js';
import { PETS, JOB_PAY } from '../../public_html/play-online/js/content.js';
import { nice, petStage, petTitle, petValue } from '../../public_html/play-online/js/net/rules.js';
import { WISHES, WISH_NEAR, WISH_WAIT, MIX, isEgg } from '../../public_html/play-online/js/net/pets-rules.js';

export const WISH_DAY = 4; // wishes a pet has in one city day
// The pets that stay at home: up to four, the ones that are not out with their owner.
export const penOf = (r) => r.s.pals.filter((p) => p.uid !== r.s.pal).sort((a, b) => petValue(b) - petValue(a)).slice(0, 4).map((p) => [p.kind, petStage(p)]);
const keys = Object.keys(WISHES);

export default {
  name: 'pets',
  join(c, r) { r.tmp.wishAt = c.now() + 25e3; },
  tick(c, dt) {
    c.petWait = (c.petWait || 0) + dt; if (c.petWait < 0.5) return; c.petWait = 0; const now = c.now();
    for (const [id, o] of c.on) {
      const r = c.people[id]; const s = r.s; const p = s.pals.find((x) => x.uid === s.pal); if (s.wish && (!p || s.wish.pal !== p.uid || !WISHES[s.wish.at])) { s.wish = null; r.tmp.wishAt = now + 15e3; c.push(r); }
      if (!p || isEgg(p.kind)) continue;
      if (!s.wish) { const n = p.did.wish?.[0] === c.day ? p.did.wish[1] : 0; if (n >= WISH_DAY || now < (r.tmp.wishAt || 0)) continue; const far = keys.filter((k) => k !== r.tmp.lastWish && Math.hypot(WISHES[k].at[0] - o.pos.x, WISHES[k].at[1] - o.pos.z) > 18); const at = far[Math.floor(Math.random() * far.length)]; s.wish = { at, pal: p.uid }; c.push(r); c.send(id, { t: 'fx', type: 'wish', data: { name: p.name, at } }); continue; }
      const [x, z] = WISHES[s.wish.at].at; if (Math.hypot(x - o.pos.x, z - o.pos.z) > WISH_NEAR) continue;
      const n = p.did.wish?.[0] === c.day ? p.did.wish[1] : 0; p.did.wish = [c.day, n + 1]; r.tmp.lastWish = s.wish.at; r.tmp.wishAt = now + WISH_WAIT * 1e3; s.wish = null; const was = petStage(p); p.xp++; const pay = nice(JOB_PAY[r.topRank()] * 0.12); r.link(); r.earn(pay, 'event'); r.gainXp(4); r.changed(); c.send(id, { t: 'fx', type: 'wished', data: { name: p.name, pay } }); if (petStage(p) > was) c.grew(r, p, { stage: petStage(p) }); c.push(r); c.dirty = true;
    }
    // Pets in the gardens are part of what Homes shows.
    for (const r of c.folk()) if (r.s.house) { const sig = JSON.stringify(penOf(r)); if (r.tmp.pen !== undefined && r.tmp.pen !== sig) c.fresh.homes = true; r.tmp.pen = sig; }
  },
  actions: {
    // Four star pets of one kind become one shining pet. The one that stays keeps its name.
    mixPets(c, r, uid) {
      const p = r.s.pals.find((x) => x.uid === uid); if (!p || isEgg(p.kind) || petStage(p) !== 3) return no('Only star pets can do this.'); const rest = r.s.pals.filter((x) => x !== p && x.kind === p.kind && petStage(x) === 3).slice(0, MIX - 1); if (rest.length < MIX - 1) return no(`You need ${MIX} star pets of the same kind.`);
      r.s.pals = r.s.pals.filter((x) => !rest.includes(x)); p.glow = true; r.s.pal = p.uid; r.syncPets(); r.gainXp(60); r.changed(); c.fresh.people = true; c.news('paw', `${r.s.player.name} has a shining ${PETS[p.kind].kind.toLowerCase()} now!`, r.id); return { name: petTitle(p) };
    },
  },
};
