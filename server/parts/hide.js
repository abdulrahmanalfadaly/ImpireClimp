// Hide and seek at Market Square. Whoever stands in the gold ring plays. Most of them turn into a bush, a bin or a bench, and the others look for them.
import { no, near, pick, rand } from '../tools.js';
import { winTickets } from '../../public_html/play-online/js/net/park-rules.js';
import { RING, inRing, inArea, KINDS, HIDE_WAIT, HIDE_TIME, SEEK_TIME, SHOW_TIME, ROUNDS, LEAST, LOOK, HIT, MISS_WAIT, GIGGLE, GIGGLE_WAIT, PTS, EVERY, SPOTS, seekersFor, layThings } from '../../public_html/play-online/js/net/hide-rules.js';

const seen = (c) => { c.fresh.hide = true; }; const nameOf = (c, id) => c.people[id]?.s.player.name; const posOf = (c, id) => c.on.get(id)?.pos; const secs = (c, t) => c.now() + t * 1000;
const tell = (c, type, data) => { for (const id of c.hide.ids) c.send(id, { t: 'fx', type, data }); };
const FOLK = ['the baker', 'the postman', 'the fire chief', 'the farmer', 'the museum guard', 'the pizza cook', 'the fisherman', 'the bus driver'];
const hidden = (h) => Object.keys(h.kinds).filter((id) => !h.found.includes(id)); const botsLeft = (h) => h.bots.filter((b) => !b.out);

// Starts it, for the timer or from the dashboard. It begins half a minute later, so everybody can come.
export function openHide(c) { c.hide = { phase: 'wait', until: secs(c, HIDE_WAIT), round: 0, rounds: 0, ids: [], seekers: [], first: [], kinds: {}, found: [], bots: [], things: [], score: {}, turns: {} }; c.news('star', 'Hide and seek starts soon! Stand in the gold ring at Market Square to play.', null, [RING.x, RING.z]); seen(c); }
export function stopHide(c) { if (!c.hide) return; c.hide = null; c.nextHide = rand(900, 1300); seen(c); c.fresh.people = true; }

function begin(c) {
  const h = c.hide; h.ids = [...c.on].filter(([id, o]) => inRing(o.pos.x, o.pos.z) && o.pos.m !== 3 && !o.away && !c.carrying(id) && !c.tradeOf(id) && !c.boats[id]).map(([id]) => id); if (!h.ids.length) { stopHide(c); return; }
  h.rounds = Math.min(ROUNDS, h.ids.length); for (const id of h.ids) { h.score[id] = 0; h.turns[id] = 0; } c.fresh.people = true; newRound(c);
}
// Everybody gets a turn to look: whoever did it the least goes first.
function newRound(c) {
  const h = c.hide; h.round++; const order = [...h.ids].sort(() => Math.random() - 0.5).sort((a, b) => h.turns[a] - h.turns[b]); h.seekers = order.slice(0, seekersFor(h.ids.length)); h.first = [...h.seekers]; for (const id of h.seekers) h.turns[id]++;
  h.kinds = Object.fromEntries(h.ids.filter((id) => !h.seekers.includes(id)).map((id) => [id, pick(Object.keys(KINDS))])); h.found = []; const n = Math.max(0, LEAST - Object.keys(h.kinds).length); const { bots, things } = layThings(n); const who = [...FOLK].sort(() => Math.random() - 0.5);
  h.bots = bots.map((b, i) => ({ ...b, id: `b${h.round}-${i}`, name: who[i], look: Math.floor(Math.random() * 8), out: false, move: 0 })); h.things = things; h.phase = 'hide'; h.until = secs(c, HIDE_TIME); seen(c);
}
function seek(c) { const h = c.hide; h.phase = 'seek'; h.until = secs(c, SEEK_TIME); h.paid = secs(c, EVERY); for (const b of h.bots) b.move = secs(c, rand(12, 24)); seen(c); }
function endRound(c) { const h = c.hide; const fair = h.phase === 'seek'; h.phase = 'show'; h.until = secs(c, SHOW_TIME); if (fair) for (const id of hidden(h)) h.score[id] += PTS.last; seen(c); }
// The round is over when nobody hides any more, or when the ones who had to look have all gone.
const check = (c) => { const h = c.hide; if ((h?.phase === 'seek' && !hidden(h).length && !botsLeft(h).length) || ((h?.phase === 'seek' || h?.phase === 'hide') && !h.seekers.length)) endRound(c); };
function endGame(c) {
  const h = c.hide; const l = h.ids.map((id) => [id, h.score[id]]).sort((a, b) => b[1] - a[1]); const n = l.length; const top = l.slice(0, 5).map(([id, s]) => [nameOf(c, id), s]);
  for (const [id, s] of l) {
    const r = c.people[id]; const place = 1 + l.filter((x) => x[1] > s).length; const tickets = n > 1 ? winTickets(place, n) : Math.min(8, s ? 2 + Math.floor(s / PTS.find) * 2 : 0); if (place === 1 && n > 1 && s) c.did(r, 'win');
    r.s.tickets += tickets; r.gainXp(place === 1 && n > 1 ? 20 : 10); r.changed(); c.push(r); c.dirty = true; c.send(id, { t: 'fx', type: 'hideEnd', data: { place, n, score: s, tickets, top } });
  }
  if (n > 1 && l[0][1] > l[1][1]) c.news('trophy', `${nameOf(c, l[0][0])} won hide and seek`, l[0][0]); stopHide(c);
}
function drop(c, id) { const h = c.hide; if (!h || !h.ids.includes(id)) return; for (const k of ['ids', 'seekers', 'first', 'found']) h[k] = h[k].filter((x) => x !== id); delete h.kinds[id]; c.fresh.people = true; seen(c); if (!h.ids.length) stopHide(c); else check(c); }
// Townspeople do not sit still for the whole round either. They change places when nobody who looks is close.
function wander(c, b) {
  const h = c.hide; b.move = secs(c, rand(12, 24)); const far = (x, z) => h.seekers.every((id) => { const p = posOf(c, id); return !p || Math.hypot(p.x - x, p.z - z) > 9; }); if (!far(b.x, b.z)) return;
  const to = SPOTS.filter(([x, z]) => { const d = Math.hypot(x - b.x, z - b.z); return d > 3 && d < 9 && far(x, z) && ![...h.things, ...h.bots].some((q) => Math.hypot(q.x - x, q.z - z) < 1.8); }); if (!to.length) return; const [x, z] = pick(to); b.f = Math.round(Math.atan2(x - b.x, z - b.z) * 100) / 100; b.x = x; b.z = z; seen(c);
}

export default {
  name: 'hide',
  load(c) { c.hide = null; c.nextHide = 480; },
  // While you play you are on foot and your pet waits at home, or it would show where you are.
  profile(c, r) { const h = c.hide; return h && h.phase !== 'wait' && h.ids.includes(r.id) ? { ride: null, pet: null } : {}; },
  feed(c) {
    const h = c.hide; if (!h) return { game: null };
    return { game: { phase: h.phase, left: Math.max(0, (h.until - c.now()) / 1000), round: h.round, rounds: h.rounds, ids: h.ids.map((id) => ({ id, name: nameOf(c, id), s: h.score[id] })), seekers: h.seekers, kinds: h.kinds, found: h.found, things: h.things, bots: h.bots.map(({ id, kind, x, z, f, out }) => ({ id, kind, x, z, f, out })) } };
  },
  tick(c, dt) {
    const h = c.hide; const t = c.now(); if (!h) { if (c.events && c.rules.hide && c.on.size > 1 && (c.nextHide -= dt) <= 0) openHide(c); return; }
    if (h.phase === 'wait') { if (t >= h.until) begin(c); return; }
    // Somebody who was brought somewhere else does not play any more.
    for (const id of [...h.ids]) { const p = posOf(c, id); if (!p || !inArea(p.x, p.z, 4)) drop(c, id); } if (c.hide !== h) return;
    if (h.phase === 'seek') { while (t >= h.paid && h.paid <= h.until) { h.paid += EVERY * 1000; for (const id of hidden(h)) h.score[id]++; seen(c); } for (const b of botsLeft(h)) if (t >= b.move) wander(c, b); }
    if (t < h.until) return; if (h.phase === 'hide') seek(c); else if (h.phase === 'seek') endRound(c); else if (h.round >= Math.min(h.rounds, h.ids.length)) endGame(c); else newRound(c);
  },
  leave(c, r) { drop(c, r.id); },
  quiet: ['hideAs', 'hideLook', 'hideGiggle', 'hideLeave'],
  actions: {
    hideLeave(c, r) { drop(c, r.id); return {}; },
    hideAs(c, r, kind) { const h = c.hide; if (h?.phase !== 'hide' || !Object.hasOwn(h.kinds, r.id)) return no('Too late'); if (typeof kind !== 'string' || !Object.hasOwn(KINDS, kind)) return no('You cannot turn into that.'); h.kinds[r.id] = kind; seen(c); return {}; },
    // Looking in the thing at x, z. A wrong guess makes you wait a moment, so trying everything takes too long.
    hideLook(c, r, x, z) {
      const h = c.hide; const t = c.now(); if (h?.phase !== 'seek' || !h.seekers.includes(r.id) || !Number.isFinite(x) || !Number.isFinite(z)) return no('Not now'); if (t < (r.tmp.lookAt || 0)) return no('Wait'); if (!near(c, r, x, z, LOOK + 1)) return no('Too far');
      const l = [...hidden(h).map((id) => ({ id, name: nameOf(c, id), kind: h.kinds[id], ...posOf(c, id) })), ...botsLeft(h).map((b) => ({ ...b, bot: b }))].map((q) => ({ ...q, d: Math.hypot(q.x - x, q.z - z) })).filter((q) => q.d < HIT).sort((a, b) => a.d - b.d); const q = l[0];
      if (!q) { r.tmp.lookAt = t + MISS_WAIT * 1000; tell(c, 'hideMiss', { x, z, by: r.id }); return { miss: true }; }
      // Whoever is found helps to look for the others.
      r.tmp.lookAt = t + 500; h.score[r.id] += PTS.find; if (q.bot) q.bot.out = true; else { h.found.push(q.id); h.seekers.push(q.id); } tell(c, 'hideFound', { id: q.id, name: q.name, bot: !!q.bot, look: q.look, kind: q.kind, x: q.x, z: q.z, by: r.id, byName: nameOf(c, r.id) }); seen(c); check(c); return { found: q.name };
    },
    hideGiggle(c, r) {
      const h = c.hide; const t = c.now(); if (h?.phase !== 'seek' || !hidden(h).includes(r.id)) return no('Not now'); if (t < (r.tmp.giggleAt || 0)) return no('Wait'); r.tmp.giggleAt = t + GIGGLE_WAIT * 1000; const p = posOf(c, r.id); const point = h.seekers.some((id) => { const q = posOf(c, id); return q && Math.hypot(p.x - q.x, p.z - q.z) < GIGGLE; });
      if (point) { h.score[r.id] += PTS.giggle; seen(c); } tell(c, 'hideGiggle', { id: r.id, x: p.x, z: p.z }); return { point };
    },
  },
};
