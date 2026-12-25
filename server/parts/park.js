// Fun Park: kart races, the colour floor, the quiz, and tickets for prizes.
import { no, near } from '../tools.js';
import { RIDES } from '../../public_html/play-online/js/data.js';
import { PETS } from '../../public_html/play-online/js/content.js';
import { PET_MAX } from '../../public_html/play-online/js/net/rules.js';
import { SPOT, LAPS, GATES, RACE_MAX, RACE_WAIT, RACE_TIME, gateAt, FLOOR_WAIT, pickTime, DROP_TIME, onFloor, standsOn, layFloor, QUIZ_WAIT, QUIZ_ROUNDS, ASK_TIME, SHOW_TIME, askOne, PRIZES, winTickets } from '../../public_html/play-online/js/net/park-rules.js';

const seen = (c) => { c.fresh.park = true; }; const nameOf = (c, id) => c.people[id]?.s.player.name; const ALL = LAPS * GATES;
const left = (c, t) => Math.max(0, (t - c.now()) / 1000);
function pay(c, id, n, xp = 10) { const r = c.people[id]; if (!r || !c.on.has(id)) return; r.s.tickets += n; r.gainXp(xp); r.changed(); c.push(r); c.dirty = true; }
const kart = (c, id, on) => { const r = c.people[id]; if (r) { r.tmp.kart = on; c.fresh.people = true; } };

function endRace(c) { const e = c.race; if (!e) return; for (const id of e.ids) kart(c, id, false); c.race = null; seen(c); }
function dropRacer(c, id) { const e = c.race; if (!e || !e.ids.includes(id)) return; e.ids = e.ids.filter((x) => x !== id); delete e.at[id]; kart(c, id, false); if (!e.ids.length || (e.phase === 'go' && e.ids.every((x) => e.done.includes(x)))) endRace(c); seen(c); }
function dropFloor(c, id) { const f = c.floor; if (!f || !f.ids.includes(id)) return; f.ids = f.ids.filter((x) => x !== id); f.out.push(id); seen(c); }
function dropQuiz(c, id) { const q = c.quiz; if (!q || !(id in q.score)) return; delete q.score[id]; delete q.said[id]; if (!Object.keys(q.score).length) c.quiz = null; seen(c); }

function floorEnd(c) {
  const f = c.floor; const n = f.n; const order = [...f.ids, ...[...f.out].reverse()]; const win = f.ids[0] || null;
  if (n === 1) { const t = tix(c, Math.min(8, Math.floor(f.round / 2) + 1)); pay(c, order[0], t); c.send(order[0], { t: 'fx', type: 'floorEnd', data: { place: 1, n, rounds: f.round, tickets: t } }); } else order.forEach((id, i) => { const t = tix(c, winTickets(i + 1, n)); if (!i) c.did(c.people[id], 'win'); pay(c, id, t, i ? 10 : 20); c.send(id, { t: 'fx', type: 'floorEnd', data: { place: i + 1, n, rounds: f.round, tickets: t } }); });
  if (win && n > 1) c.news('trophy', `${nameOf(c, win)} was the last one standing on the colour floor`, win); c.floor = null; seen(c);
}
function floorRound(c) { const f = c.floor; f.round++; Object.assign(f, layFloor(f.round), { phase: 'pick', until: c.now() + pickTime(f.round) * 1000 }); seen(c); }
function quizAsk(c) { const q = c.quiz; q.round++; const o = askOne(q.last); q.last = o.k; q.now = o; q.said = {}; q.phase = 'ask'; q.until = c.now() + ASK_TIME * 1000; seen(c); }
function quizShow(c) { const q = c.quiz; q.phase = 'show'; q.until = c.now() + SHOW_TIME * 1000; for (const id in q.said) { const [i, t] = q.said[id]; if (i === q.now.right) q.score[id] += 100 + Math.round((t / ASK_TIME) * 50); } seen(c); }
function quizEnd(c) { const q = c.quiz; const l = Object.entries(q.score).sort((a, b) => b[1] - a[1]); l.forEach(([id, s], i) => { const t = s ? tix(c, l.length === 1 ? Math.min(8, Math.floor(s / 100)) : winTickets(i + 1, l.length)) : 0; if (s) c.did(c.people[id], 'quiz'); if (s && !i && l.length > 1) c.did(c.people[id], 'win'); if (t) pay(c, id, t, i ? 10 : 20); c.send(id, { t: 'fx', type: 'quizEnd', data: { place: i + 1, n: l.length, score: s, tickets: t, top: l.slice(0, 3).map(([x, y]) => [nameOf(c, x), y]) } }); }); if (l.length > 1 && l[0][1]) c.news('trophy', `${nameOf(c, l[0][0])} won the money quiz`, l[0][0]); c.quiz = null; seen(c); }

// Starting a game, for somebody who wants to play or from the dashboard. `who` is the player, or nobody.
export const openRace = (c, who) => { c.race = { phase: 'count', until: c.now() + RACE_WAIT * 1000, ids: [], at: {}, last: {}, time: {}, done: [] }; c.news('flag', who ? `${who.s.player.name} wants to race karts. Come to the Fun Park!` : 'A kart race starts soon. Come to the Fun Park!', who?.id, SPOT.karts); seen(c); };
export const openFloor = (c, who) => { c.floor = { phase: 'wait', until: c.now() + FLOOR_WAIT * 1000, round: 0, ids: [], out: [], n: 0, tiles: null, color: null }; c.news('star', who ? `${who.s.player.name} starts the colour floor. Stand on it in the Fun Park to play!` : 'The colour floor starts soon. Stand on it in the Fun Park to play!', who?.id, SPOT.floor); seen(c); };
export const openQuiz = (c, who) => { c.quiz = { phase: 'wait', until: c.now() + QUIZ_WAIT * 1000, round: 0, last: -1, score: {}, said: {}, now: null }; c.news('star', who ? `${who.s.player.name} starts the money quiz in the Game Arena. Join in!` : 'The money quiz starts soon in the Game Arena. Join in!', who?.id, SPOT.quiz); seen(c); };
export const stopPark = (c, what) => { if (what === 'race') endRace(c); else c[what] = null; seen(c); };
const tix = (c, n) => Math.max(1, Math.round(n * c.boost('park')));

export default {
  name: 'park',
  load(c, d) { c.race = null; c.floor = null; c.quiz = null; c.lap = d?.lap && typeof d.lap.s === 'number' ? { name: String(d.lap.name), s: d.lap.s } : null; },
  pack(c) { return { lap: c.lap }; },
  profile(c, r) { return r.tmp?.kart ? { ride: 'kart' } : {}; },
  feed(c) {
    const { race: e, floor: f, quiz: q } = c; const who = (id) => ({ id, name: nameOf(c, id) });
    return { best: c.lap, race: e && { phase: e.phase, left: left(c, e.until), ids: e.ids.map((id) => ({ ...who(id), at: e.at[id] || 0 })), done: e.done.map((id) => [nameOf(c, id), e.time[id]]) }, floor: f && { phase: f.phase, left: left(c, f.until), round: f.round, ids: f.ids, n: f.n, tiles: f.tiles, color: f.color },
      quiz: q && { phase: q.phase, left: left(c, q.until), round: q.round, list: Object.entries(q.score).map(([id, s]) => ({ ...who(id), s, said: id in q.said })), q: q.now && { q: q.now.q, pic: q.now.pic, opts: q.now.opts, ...(q.phase === 'show' ? { right: q.now.right, why: q.now.why, said: Object.fromEntries(Object.entries(q.said).map(([id, x]) => [id, x[0]])) } : {}) } } };
  },
  tick(c) {
    const t = c.now(); const e = c.race; const f = c.floor; const q = c.quiz;
    if (e && t >= e.until) { if (e.phase === 'count' && e.ids.length) { e.phase = 'go'; e.t0 = t; e.until = t + RACE_TIME * 1000; e.n = e.ids.length; for (const id of e.ids) { e.at[id] = 0; e.last[id] = t; } seen(c); } else endRace(c); }
    if (f && f.phase === 'pick' && t >= f.until) { const out = f.ids.filter((id) => { const p = c.on.get(id)?.pos; return !p || !standsOn(f.tiles, f.color, p.x, p.z); }); // if it would be everyone at once, nobody goes
      if (out.length === f.ids.length && f.n > 1 && f.ids.length > 1) { f.phase = 'drop'; f.until = t + DROP_TIME * 1000; seen(c); return; } for (const id of out) { dropFloor(c, id); c.send(id, { t: 'fx', type: 'floorOut', data: { round: f.round } }); } f.phase = 'drop'; f.until = t + DROP_TIME * 1000; seen(c); } else if (f && t >= f.until) {
      if (f.phase === 'wait') { f.ids = [...c.on].filter(([, o]) => onFloor(o.pos.x, o.pos.z, 0.3) && o.pos.m !== 3).map(([id]) => id); f.n = f.ids.length; if (!f.n) { c.floor = null; seen(c); } else floorRound(c); } else if (f.ids.length <= (f.n > 1 ? 1 : 0) || f.round >= 25) floorEnd(c); else floorRound(c);
    }
    if (q && (t >= q.until || (q.phase === 'ask' && Object.keys(q.score).every((id) => id in q.said)))) { if (!Object.keys(q.score).length) { if (t >= q.until) { c.quiz = null; seen(c); } } else if (q.phase === 'wait') quizAsk(c); else if (q.phase === 'ask') quizShow(c); else if (q.round >= QUIZ_ROUNDS) quizEnd(c); else quizAsk(c); }
  },
  leave(c, r) { dropRacer(c, r.id); dropFloor(c, r.id); dropQuiz(c, r.id); },
  quiet: ['kartGate', 'answer', 'kartLeave', 'quizLeave'],
  actions: {
    kartJoin(c, r) {
      if (!near(c, r, ...SPOT.karts, 12)) return no('Come to the kart stand first.'); if (c.race?.phase === 'go') return no('A race is on. Join the next one in a moment.'); if (c.floor?.ids.includes(r.id) || (c.quiz && r.id in c.quiz.score)) return no('Finish your other game first.');
      if (!c.race) openRace(c, r); const e = c.race; if (e.ids.includes(r.id)) return { i: e.ids.indexOf(r.id) }; if (e.ids.length >= RACE_MAX) return no('All the karts are taken. Join the next race.'); e.ids.push(r.id); kart(c, r.id, true); seen(c); return { i: e.ids.length - 1 };
    },
    kartLeave(c, r) { dropRacer(c, r.id); return {}; },
    // Gates are passed in order, and nobody is faster than a kart with a boost.
    kartGate(c, r, n) {
      const e = c.race; const t = c.now(); if (e?.phase !== 'go' || !e.ids.includes(r.id) || e.done.includes(r.id)) return no('No race'); if (n !== e.at[r.id] + 1) return no('Wrong gate'); const [x, z] = gateAt(n); if (!near(c, r, x, z, 8)) return no('Too far'); const [a, b] = gateAt(n - 1); if ((t - e.last[r.id]) / 1000 < (Math.hypot(a - x, b - z) - 7) / 30) return no('Too quick');
      e.at[r.id] = n; e.last[r.id] = t; seen(c); if (n < ALL) return {}; if ((t - e.t0) / 1000 < 12) return no('Too quick'); e.done.push(r.id); const s = Math.round((t - e.t0) / 100) / 10; e.time[r.id] = s; const place = e.done.length; const best = !c.lap || s < c.lap.s; const tickets = tix(c, e.n === 1 ? (best ? 8 : 5) : winTickets(place, e.n)); c.did(r, 'race'); if (place === 1 && e.n > 1) c.did(r, 'win'); if (best) { c.lap = { name: r.s.player.name, s }; c.news('trophy', `${r.s.player.name} has the new kart record: ${s.toFixed(1)} seconds`, r.id); } else if (place === 1 && e.n > 1) c.news('trophy', `${r.s.player.name} won the kart race`, r.id); pay(c, r.id, tickets, place === 1 && e.n > 1 ? 20 : 12); if (e.ids.every((id) => e.done.includes(id))) e.until = Math.min(e.until, t + 4000); else if (place === 1) e.until = Math.min(e.until, t + 40e3); return { place, n: e.n, s, best, tickets };
    },
    floorStart(c, r) { if (c.floor) return no('A round is already on.'); if (!near(c, r, ...SPOT.floor, 16)) return no('Come to the colour floor first.'); openFloor(c, r); return {}; },
    quizJoin(c, r) { if (!near(c, r, ...SPOT.quiz, 12)) return no('Come to the Game Arena first.'); if (c.race?.ids.includes(r.id)) return no('Finish your race first.'); if (!c.quiz) openQuiz(c, r); else if (c.quiz.phase !== 'wait' && !(r.id in c.quiz.score)) return no('A quiz is on. Join the next one in a moment.'); c.quiz.score[r.id] ??= 0; seen(c); return {}; },
    quizLeave(c, r) { dropQuiz(c, r.id); return {}; },
    answer(c, r, i) { const q = c.quiz; if (q?.phase !== 'ask' || !(r.id in q.score) || r.id in q.said || !Number.isInteger(i) || i < 0 || i > 3) return no('Too late'); q.said[r.id] = [i, left(c, q.until)]; seen(c); return {}; },
    prize(c, r, kind, id) {
      const p = PRIZES.find((x) => x[0] === kind && x[1] === id); const s = r.s; if (!p) return no('There is no such prize.'); if (s.tickets < p[2]) return no(`You need ${p[2] - s.tickets} more tickets.`); if (kind === 'style' && s.style.includes(id)) return no('You already have that.'); if (kind === 'ride' && s.rides.includes(id)) return no('You already have that.'); if (kind === 'pet' && s.pals.length >= PET_MAX) return no('You have no room for another pet.');
      s.tickets -= p[2]; if (kind === 'style') s.style.push(id); if (kind === 'fur') s.home.store.push(id); if (kind === 'ride') s.rides.push(id); if (kind === 'pet') { s.pals.push({ uid: ++s.uid, kind: id, name: PETS[id].name, xp: 0, did: {} }); r.syncPets(); } r.changed(); if (p[2] >= 300) c.news('gift', `${s.player.name} won a ${(RIDES[id]?.name || 'big prize').toLowerCase()} at the Fun Park`, r.id); return {};
    },
  },
};
