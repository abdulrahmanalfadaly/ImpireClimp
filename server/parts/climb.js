// The way up: deeds for the highest ranks, the news when somebody reaches a rank, and the party for whoever gets to the top.
import { RANKS } from '../../public_html/play-online/js/data.js';
import { PERKS } from '../../public_html/play-online/js/content.js';
import { STEPS, cents } from '../../public_html/play-online/js/net/rules.js';
import { DEEDS, freshDeeds, LEGEND, PARTY, PARTY_AT, SPOTS, RANK_LEVEL, deedsUpTo, worthFor } from '../../public_html/play-online/js/net/climb-rules.js';

const seen = (c) => { c.fresh.climb = true; c.dirty = true; }; const tell = (c, r, type, data) => c.send(r.id, { t: 'fx', type, data });
// Everybody in the city sees it. `r` is the new legend, or nobody when it is just a party.
export function startParty(c, r = null) { c.party = { id: r?.id || null, name: r?.s.player.name || null, until: c.now() + PARTY * 1000 }; c.news('trophy', r ? `${r.s.player.name} is The GOAT! Everybody is invited to the party at the fountain.` : 'There is a party at the fountain!', r?.id || null, PARTY_AT); seen(c); }
export function stopParty(c) { c.party = null; seen(c); }
// Looks whether somebody did something new for their climb, and tells everybody about a new rank.
function look(c, r) {
  const done = freshDeeds(r); if (done.length) { r.s.deeds.push(...done); for (const id of done) tell(c, r, 'deed', { id, name: DEEDS[id][0] }); c.dirty = true; }
  const rank = r.topRank(); if (r.s.peak === null) { r.s.peak = rank; return done.length > 0; } if (rank <= r.s.peak) return done.length > 0;
  r.s.peak = rank; tell(c, r, 'ranked', { rank }); if (rank === LEGEND) { c.legends.push(r.id); startParty(c, r); } else c.news('up', `${r.s.player.name} is now ${/^[AEIOU]/.test(RANKS[rank].name) ? 'an' : 'a'} ${RANKS[rank].name}`, r.id); c.fresh.people = true; return true;
}

// The dashboard moves somebody up. They get what is missing for that rank: money on their card, the level, and the deeds of every rank on the way.
// The news, the statue and the party come by themselves, from look(). Returns what is needed to take it back.
export function lift(r, rank) {
  const { s } = r; const net = r.net(); const was = { best: s.best, step: s.step, floors: s.floors }; const cash = net < RANKS[rank].at ? cents(worthFor(rank) - net) : 0; const deeds = deedsUpTo(rank).filter((id) => !s.deeds.includes(id));
  const levels = Math.max(0, RANK_LEVEL[rank] - s.level); const picks = Math.min(levels, Math.max(0, Object.keys(PERKS).length - s.perks.length - s.picks));
  r.put(cash); s.deeds.push(...deeds); if (levels) { s.level += levels; s.xp = 0; s.picks += picks; }
  s.step = Math.max(s.step, STEPS.findIndex((x) => x.big)); /* the first small steps are for somebody new */ return { cash, deeds, levels, picks, ...was };
}
// Takes it back, and returns how much of the money was already gone. What they did themselves since then stays theirs.
export function unlift(c, r, u) {
  const { s } = r; const a = Math.min(Math.max(0, s.savings), u.cash); s.savings = cents(s.savings - a); const b = Math.min(Math.max(0, s.cash), cents(u.cash - a)); s.cash = cents(s.cash - b);
  s.deeds = s.deeds.filter((id) => !u.deeds.includes(id)); s.deeds.push(...freshDeeds(r)); s.level = Math.max(1, s.level - u.levels); s.picks = Math.max(0, s.picks - u.picks); if (u.levels) s.xp = 0; if (s.step === STEPS.findIndex((x) => x.big)) s.step = u.step;
  s.best = Math.max(u.best, r.net()); s.floors = u.floors; for (const h of s.history) h.net = Math.min(h.net, s.best); /* the best is read from these too */ s.peak = r.topRank();
  if (s.peak < LEGEND && c.legends.includes(r.id)) { c.legends = c.legends.filter((id) => id !== r.id); if (c.party?.id === r.id) c.party = null; } seen(c); return cents(u.cash - a - b);
}

export default {
  name: 'climb',
  load(c, d) {
    c.party = null; c.climbed = (r) => look(c, r); c.climbT = 0; c.legends = (Array.isArray(d?.legends) ? d.legends : []).filter((id) => c.people[id]);
    // Whoever was here before this existed keeps their rank without any news about it.
    for (const r of Object.values(c.people)) r.s.peak ??= r.topRank();
  },
  pack(c) { return { legends: c.legends }; },
  // The newest statues, when there are more legends than places.
  feed(c) { return { legends: c.legends.filter((id) => c.folkById(id)).slice(-SPOTS.length), party: c.party && { id: c.party.id, name: c.party.name, left: (c.party.until - c.now()) / 1000 } }; },
  tick(c, dt) {
    if (c.party && c.now() >= c.party.until) stopParty(c); if ((c.climbT -= dt) > 0) return; c.climbT = 1;
    for (const id of c.on.keys()) { const r = c.people[id]; if (look(c, r)) c.push(r); }
  },
  join(c, r) { r.s.peak ??= r.topRank(); },
  gone(c) { seen(c); },
  back(c) { seen(c); },
};
