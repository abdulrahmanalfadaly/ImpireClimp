// The way up: deeds for the highest ranks, the news when somebody reaches a rank, and the party for whoever gets to the top.
import { RANKS } from '../../public_html/play-online/js/data.js';
import { DEEDS, freshDeeds, LEGEND, PARTY, PARTY_AT, SPOTS } from '../../public_html/play-online/js/net/climb-rules.js';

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
