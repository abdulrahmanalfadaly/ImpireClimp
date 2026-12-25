// What the whole city does together: hidden stars, busy hours, the city goal, titles, crews and lending to friends.
import { no, has, near, amt, pick } from '../tools.js';
import { saneText } from '../../public_html/play-online/js/net/rules.js';
import { nice, JOB_PAY } from '../../public_html/play-online/js/net/homes-rules.js';
import { fmt } from '../../public_html/play-online/js/state.js';
import { BIZ } from '../../public_html/play-online/js/data.js';
import { started, TEAMS } from '../../public_html/play-online/js/net/company-rules.js';
import { STAR_SPOTS, STARS, dayOf, starsOf, streakTickets, BUSY, BUSY_TIME, GOALS_CITY, GOAL_TICKETS, hasTitle, titleName, TITLES, POINTS, CREW_MAX, CREW_COST, CREW_COLORS, CREW_GOAL, CUP_TICKETS, crewPoints, crewSize, goalFor, weekEnd, weekPart, seasonOf, seasonEnd, seasonName, CUPS, STAR_CUP, SEASON_TOP, LEND_EXTRA, LEND_PARTS, LEND_MIN, LEND_MOST, lendLimit } from '../../public_html/play-online/js/net/together-rules.js';

const cents = (n) => Math.round(n * 100) / 100; const seen = (c) => { c.fresh.club = true; c.dirty = true; }; const name = (r) => r.s.player.name; const base = (r) => JOB_PAY[r.topRank()]; const crewOf = (c, id) => Object.values(c.crews).find((w) => w.ids.includes(id)) || null; const tell = (c, id, type, data) => c.send(id, { t: 'fx', type, data }); const show = (c) => { c.fresh.people = true; };
// Shifts need a company that somebody owns and where people can work.
const canWork = (c, team = false) => Object.entries(c.shops).some(([id, sh]) => BIZ[id]?.pay && started(sh) && (!team || TEAMS.includes(id)));
function newGoal(c, last, key) { const l = GOALS_CITY.filter((g) => (key ? g.key === key : g.key !== last && (g.key !== 'shift' || canWork(c)))); const g = l[Math.floor(Math.random() * l.length)]; const here = Object.values(c.people).filter((r) => !r.out && c.now() - r.seen < 7 * 864e5).length; c.goal = { key: g.key, n: 0, max: g.each * Math.min(20, Math.max(1, here)), by: {} }; }
// Somebody did something worth counting: for their titles, their crew and the city goal.
function did(c, r, key, n = 1) {
  if (!r?.s || !(n > 0)) return; const d = r.s.did; const was = d[key] || 0; d[key] = was + n; for (const [id, title, k, need] of TITLES) if (k === key && was < need && d[key] >= need) { tell(c, r.id, 'title', { id, title }); if (!r.s.title) { r.s.title = id; show(c); } }
  if (POINTS[key]) season(c, r, POINTS[key] * n); const w = POINTS[key] && crewOf(c, r.id); if (w) score(c, r, w, POINTS[key] * n); const g = c.goal; if (g?.key === key) { g.n += n; g.by[r.id] = (g.by[r.id] || 0) + n; seen(c); if (g.n >= g.max) goalDone(c); } r.changed();
}
// Points for this month. Each cup is handed over the moment somebody has enough points for it.
function season(c, r, n) {
  const s = r.s; if (s.season?.id !== c.season) s.season = { id: c.season, n: 0, cups: 0 }; const q = s.season; q.n += n; seen(c);
  while (q.cups < CUPS.length && q.n >= CUPS[q.cups][1]) { const [cup, , tickets, fur] = CUPS[q.cups++]; s.tickets += tickets; s.home.store.push(fur); tell(c, r.id, 'cupWon', { cup, tickets, fur, month: seasonName(c.season) }); c.push(r); if (cup === 'Gold') c.news('trophy', `${name(r)} won the gold cup of ${seasonName(c.season)}`, r.id); }
}
const ranking = (c) => c.folk().filter((r) => r.s.season?.id === c.season && r.s.season.n > 0).sort((a, b) => b.s.season.n - a.s.season.n);
// A new month. Whoever is in front wins the star cup, as long as they really played.
function newSeason(c, id) {
  const l = ranking(c); const top = l[0]; const month = seasonName(c.season); if (top && l.length > 1 && top.s.season.n >= CUPS[0][1]) { top.s.home.store.push(STAR_CUP); did(c, top, 'season'); top.changed(); c.push(top); tell(c, top.id, 'cupWon', { cup: 'Star', tickets: 0, fur: STAR_CUP, month }); c.champ = { name: name(top), id: top.id, n: top.s.season.n, month }; c.news('trophy', `${name(top)} won the ${month} season with ${top.s.season.n} points!`); }
  c.season = id; seen(c);
}
function goalDone(c) { const g = c.goal; newGoal(c, g.key); const l = Object.keys(g.by).filter((id) => c.folkById(id)); for (const id of l) { const r = c.people[id]; const pay = nice(base(r) * 1.5); r.s.tickets += GOAL_TICKETS; r.earn(pay, 'event'); did(c, r, 'goal'); r.changed(); c.push(r); tell(c, id, 'goalDone', { pay, tickets: GOAL_TICKETS, n: l.length, mine: g.by[id] }); } c.news('trophy', `The city reached its goal! ${l.length === 1 ? 'One person' : `${l.length} people`} helped and got a prize.`); seen(c); }
// ---- crews. Each one has a goal for the week, and gets the cup the moment it is reached. ----
const goalOf = (c, w) => w.done || goalFor(w.size, c.crewEach);
// Everybody gets the cup once a week, also somebody who changes crews.
function prize(c, w, id) { if (c.cupGot.includes(id)) return; c.cupGot.push(id); const r = c.people[id]; r.s.tickets += CUP_TICKETS; did(c, r, 'cup'); r.changed(); c.push(r); tell(c, id, 'cup', { crew: w.name, n: w.done, row: w.row, tickets: CUP_TICKETS }); }
// Members without points get their cup as soon as they give some, in the same week. `all` is for the dashboard: then everybody gets it.
function reach(c, w, all = false) {
  w.done = goalOf(c, w); w.row++; w.wins++; c.cup = { id: w.id, name: w.name, color: w.color, n: w.done }; w.late = all ? [] : w.ids.filter((id) => !(w.pts[id] > 0)); for (const id of w.ids) if (!w.late.includes(id)) prize(c, w, id);
  c.news('trophy', `${w.name} reached their goal of ${w.done} points together${w.row > 1 ? `, ${w.row} weeks in a row` : ''}!`); seen(c);
}
function score(c, r, w, n) { w.pts[r.id] = (w.pts[r.id] || 0) + n; seen(c); if (!w.done) { if (crewPoints(w) >= goalOf(c, w)) reach(c, w); } else if (w.late.includes(r.id)) { w.late = w.late.filter((x) => x !== r.id); prize(c, w, r.id); } }
// The dashboard can set the points of a crew. More go to the leader, fewer are taken from whoever has the most.
function setPoints(c, w, n) { let d = n - crewPoints(w); if (d > 0) w.pts[w.owner] = (w.pts[w.owner] || 0) + d; else { const less = Math.min(w.rest, -d); w.rest -= less; d += less; for (const id of [...w.ids].sort((a, b) => (w.pts[b] || 0) - (w.pts[a] || 0))) { const x = Math.min(w.pts[id] || 0, -d); if (x > 0) { w.pts[id] -= x; d += x; } } } seen(c); }
const fresh = (w) => Object.assign(w, { pts: {}, rest: 0, done: 0, late: [], size: crewSize(w.ids.length), in: [...w.ids] });
// Monday, or when the dashboard says so. Weeks in a row end when a week was missed, also when nobody played at all.
function newWeek(c, now = false) { const next = now || c.week === c.cupWeek + 1; c.cupWeek = c.week; c.cupGot = []; for (const w of Object.values(c.crews)) { if (!w.done || !next) w.row = 0; fresh(w); for (const id of w.ids) tell(c, id, 'crewNote', { text: `A new week! The goal of ${w.name} is ${goalOf(c, w)} points.` }); } seen(c); }
// The goal of this week and the points somebody gave stay when they leave, so taking people out never makes it easier or harder.
function quitCrew(c, id) { const w = crewOf(c, id); if (!w) return; w.ids = w.ids.filter((x) => x !== id); w.late = w.late.filter((x) => x !== id); if (w.pts[id] > 0) w.rest += w.pts[id]; else w.in = w.in.filter((x) => x !== id); delete w.pts[id]; if (!w.ids.length) delete c.crews[w.id]; else if (w.owner === id) { w.owner = w.ids[0]; tell(c, w.owner, 'crewNote', { text: `You lead ${w.name} now.` }); } seen(c); show(c); }
function join(c, r, w) {
  if (w.ids.length >= CREW_MAX) return no('That crew is full.'); w.ids.push(r.id); w.asked = w.asked.filter((x) => x !== r.id); if (!w.in.includes(r.id)) { w.in.push(r.id); if (w.in.length > Math.ceil(w.size)) w.size += weekPart(c.week, c.now()); }
  for (const id of w.ids) if (id !== r.id) tell(c, id, 'crewNote', { text: `${name(r)} joined ${w.name}.` }); seen(c); show(c); return {};
}
// A crew from a saved city. Older ones have no goal yet.
const openCrew = (id, w, ids) => ({ id, name: w.name, color: w.color, owner: ids.includes(w.owner) ? w.owner : ids[0], ids, pts: w.pts || {}, rest: w.rest || 0, open: !!w.open, wins: w.wins || 0, asked: w.asked || [], size: w.size || crewSize(ids.length), in: w.in || [...ids], done: w.done || 0, late: w.late || [], row: w.row || 0 });

// Loans between two people. What each of them sees is worked out from one list, so it always adds up.
function sums(c, ...ids) { for (const id of ids) { const r = c.people[id]; if (!r) continue; const l = c.loans.filter((x) => x.from === id || x.to === id); r.s.debts = l.map((x) => { const mine = x.from === id; const o = c.people[mine ? x.to : x.from]; return { id: x.id, mine, who: o ? name(o) : 'Someone', left: x.left, pay: x.pay }; }); r.s.due = cents(l.filter((x) => x.from === id).reduce((a, x) => a + x.left, 0)); r.s.owe = cents(l.filter((x) => x.to === id).reduce((a, x) => a + x.left, 0)); r.changed(); c.push(r); } }
function payPart(c, x, n) { const a = c.people[x.from]; const b = c.people[x.to]; n = cents(Math.min(n, x.left, b.funds())); if (n <= 0) return 0; b.spend(n, 'paid'); a.earn(n, 'back'); x.left = cents(x.left - n); if (x.left < 0.01) { c.loans = c.loans.filter((q) => q !== x); tell(c, x.from, 'loanDone', { who: name(b), mine: true }); tell(c, x.to, 'loanDone', { who: name(a), mine: false }); } sums(c, x.from, x.to); c.dirty = true; return n; }

export { newGoal, goalDone, reach, newWeek, setPoints, goalOf, crewOf, quitCrew, ranking, newSeason, season, sums, did };
export default {
  name: 'club',
  load(c, d) {
    c.did = (r, key, n) => did(c, r, key, n); c.boost = (id) => (c.busy?.id === id && c.now() < c.busy.until ? BUSY[id].x : 1) * (c.speeds?.[id] ?? 1); c.season = d?.season ?? seasonOf(c.now()); c.champ = d?.champ || null; c.busy = null; c.nextBusy = c.now() + 180e3; c.asks = [];
    c.crews = {}; for (const [id, w] of Object.entries(d?.crews || {})) { const ids = (w.ids || []).filter((x) => c.people[x]); if (ids.length) c.crews[id] = openCrew(id, w, ids); } c.crewId = d?.crewId || 0; c.cup = d?.cup || null; c.cupWeek = d?.cupWeek ?? c.week; c.cupGot = d?.cupGot || []; c.crewEach = d?.crewEach || CREW_GOAL; c.loans = (d?.loans || []).filter((x) => c.people[x.from] && c.people[x.to]); if (d?.goal && GOALS_CITY.some((g) => g.key === d.goal.key) && (d.goal.key !== 'shift' || canWork(c))) c.goal = d.goal; else newGoal(c);
  },
  pack(c) { return { crews: c.crews, crewId: c.crewId, cup: c.cup, cupWeek: c.cupWeek, cupGot: c.cupGot, crewEach: c.crewEach, season: c.season, champ: c.champ, loans: c.loans, goal: c.goal }; },
  profile(c, r) { const w = crewOf(c, r.id); return { title: titleName(r.s.title), crew: w && { id: w.id, name: w.name, color: w.color } }; },
  feed(c) { const t = c.now(); return { day: dayOf(t), busy: c.busy && { id: c.busy.id, left: (c.busy.until - t) / 1000 }, goal: c.goal, cup: c.cup, season: { id: c.season, left: (seasonEnd(c.season) - t) / 1000, n: ranking(c).length, top: ranking(c).slice(0, SEASON_TOP).map((r) => [r.id, r.s.season.n]), champ: c.champ }, each: c.crewEach, week: (weekEnd(c.week) - t) / 1000, crews: Object.values(c.crews).map(({ size, in: _, ...w }) => ({ ...w, n: crewPoints(w), goal: goalOf(c, c.crews[w.id]) })) }; },
  tick(c) {
    const t = c.now(); if (c.cupWeek !== c.week) newWeek(c); for (const w of Object.values(c.crews)) if (!w.done && crewPoints(w) >= goalOf(c, w)) reach(c, w); if (c.season !== seasonOf(t)) newSeason(c, seasonOf(t)); if (c.busy && t >= c.busy.until) { c.busy = null; c.nextBusy = t + (300 + Math.random() * 180) * 1000; seen(c); } if (!c.busy && c.events && c.rules.busy && t >= c.nextBusy && c.on.size) { c.busy = { id: pick(Object.keys(BUSY).filter((k) => k !== c.lastBusy && (k !== 'work' || canWork(c, true)))), until: t + BUSY_TIME * 1000 }; c.lastBusy = c.busy.id; seen(c); }
    c.starDay ??= dayOf(t); if (c.starDay !== dayOf(t)) { c.starDay = dayOf(t); seen(c); } c.asks = c.asks.filter((x) => t < x.until);
  },
  day(c) { for (const x of [...c.loans]) if (c.on.has(x.to)) payPart(c, x, x.pay); },
  leave(c, r) { c.asks = c.asks.filter((x) => x.to !== r.id && x.from !== r.id); },
  gone(c, r) { quitCrew(c, r.id); c.cupGot = c.cupGot.filter((x) => x !== r.id); for (const w of Object.values(c.crews)) w.in = w.in.filter((x) => x !== r.id); const l = c.loans.filter((x) => x.from === r.id || x.to === r.id); c.loans = c.loans.filter((x) => !l.includes(x)); sums(c, ...new Set(l.flatMap((x) => [x.from, x.to]))); },
  actions: {
    star(c, r, i) {
      const day = dayOf(c.now()); const l = starsOf(day); if (!Number.isInteger(i) || !l.includes(i)) return no('No star here'); const s = r.s; if (s.hunt?.day !== day) s.hunt = { day, got: [], streak: s.hunt?.streak || 0, last: s.hunt?.last || 0 }; const h = s.hunt; if (h.got.includes(i)) return no('You have that one.'); if (!near(c, r, ...STAR_SPOTS[i], 5)) return no('Too far');
      h.got.push(i); const pay = Math.max(2, nice(base(r) * 0.3)); r.earn(pay, 'event'); s.tickets++; r.gainXp(4); let tickets = 1; const all = h.got.length === STARS; if (all) { if (h.last !== day) h.streak = h.last === day - 1 ? h.streak + 1 : 1; h.last = day; const more = streakTickets(h.streak); s.tickets += more; tickets += more; c.news('star', `${name(r)} found all ${STARS} hidden stars today`, r.id); } did(c, r, 'star'); r.changed(); c.dirty = true; return { pay, tickets, n: h.got.length, all, streak: h.streak };
    },
    title(c, r, id) { if (id && !(typeof id === 'string' && hasTitle(r.s.did, id))) return no('You do not have that title yet.'); r.s.title = id || null; r.changed(); show(c); return {}; },
    crewMake(c, r, text, color) {
      if (crewOf(c, r.id)) return no('Leave your crew first.'); const n = saneText(text, 16); if (n.length < 3) return no('Pick a name with at least 3 letters.'); if (Object.values(c.crews).some((w) => w.name.toLowerCase() === n.toLowerCase())) return no('There is already a crew with that name.'); if (!CREW_COLORS.includes(color)) return no('Pick a colour.'); if (!r.spend(CREW_COST, 'home')) return no(`Starting a crew costs ${fmt(CREW_COST)}.`);
      const id = `c${++c.crewId}`; c.crews[id] = fresh({ id, name: n, color, owner: r.id, ids: [r.id], open: true, wins: 0, asked: [], row: 0 }); c.news('people', `${name(r)} started a crew: ${n}`, r.id); seen(c); show(c); return {};
    },
    crewJoin(c, r, id) { const w = has(c.crews, id) && c.crews[id]; if (!w) return no('That crew is gone.'); if (crewOf(c, r.id)) return no('Leave your crew first.'); if (!w.open && !w.asked.includes(r.id)) return no('This crew only takes people it invites.'); return join(c, r, w); },
    crewAsk(c, r, id) { const w = crewOf(c, r.id); const o = c.folkById(id); if (!w || !o) return no('Start a crew first.'); if (crewOf(c, id)) return no(`${name(o)} is already in a crew.`); if (w.ids.length >= CREW_MAX) return no('Your crew is full.'); if (!w.asked.includes(id)) w.asked = [...w.asked, id].slice(-20); tell(c, id, 'crewAsk', { id: w.id, crew: w.name, who: name(r) }); seen(c); return {}; },
    crewLeave(c, r) { if (!crewOf(c, r.id)) return no('You are not in a crew.'); quitCrew(c, r.id); return {}; },
    crewOut(c, r, id) { const w = crewOf(c, r.id); if (!w || w.owner !== r.id || id === r.id || !w.ids.includes(id)) return no('Only the leader can do that.'); quitCrew(c, id); tell(c, id, 'crewNote', { text: `You are no longer in ${w.name}.` }); return {}; },
    crewOpen(c, r, on) { const w = crewOf(c, r.id); if (!w || w.owner !== r.id) return no('Only the leader can do that.'); w.open = !!on; seen(c); return {}; },
    loan(c, r, id, n) {
      const o = c.folkById(id); n = Math.floor(amt(n)); if (!o || o === r || !c.on.has(id)) return no('They are not here right now.'); if (n < LEND_MIN) return no(`Lend at least ${fmt(LEND_MIN)}.`); if (n > r.own()) return no('You can only lend money that is really yours.'); if (c.loans.some((x) => x.to === id)) return no(`${name(o)} is still paying back another loan.`); if (c.loans.filter((x) => x.from === r.id).length >= LEND_MOST) return no(`You can have ${LEND_MOST} loans out at a time.`); const lim = lendLimit(o); if (n > lim) return no(`${name(o)} could have trouble paying that back. Lend ${fmt(lim)} at most.`);
      c.asks = c.asks.filter((x) => x.from !== r.id || x.to !== id); const q = { id: `a${c.nextId++}`, from: r.id, to: id, n, until: c.now() + 120e3 }; c.asks.push(q); const all = cents(n * (1 + LEND_EXTRA)); tell(c, id, 'loanAsk', { id: q.id, who: name(r), n, all, pay: cents(all / LEND_PARTS) }); return {};
    },
    loanYes(c, r, id) {
      const q = c.asks.find((x) => x.id === id && x.to === r.id); if (!q) return no('That offer is gone.'); c.asks = c.asks.filter((x) => x !== q); const a = c.people[q.from]; if (c.loans.some((x) => x.to === r.id)) return no('Pay back your other loan first.'); if (q.n > a.own() || c.loans.filter((x) => x.from === a.id).length >= LEND_MOST) return no(`${name(a)} can not lend that any more.`); const left = cents(q.n * (1 + LEND_EXTRA)); const x = { id: `l${c.nextId++}`, from: a.id, to: r.id, n: q.n, left, pay: cents(Math.ceil((left / LEND_PARTS) * 100) / 100) }; c.loans.push(x); sums(c, a.id, r.id); a.spend(q.n, 'lent'); r.earn(q.n, 'borrowed'); sums(c, a.id, r.id); c.note({ kind: 'loan', from: a.id, to: r.id, value: q.n, cash: q.n }); tell(c, a.id, 'lent', { who: name(r), n: q.n }); c.dirty = true; return {};
    },
    loanNo(c, r, id) { const q = c.asks.find((x) => x.id === id && x.to === r.id); if (q) { c.asks = c.asks.filter((x) => x !== q); tell(c, q.from, 'crewNote', { text: `${name(r)} does not need a loan.` }); } return {}; },
    payBack(c, r, id) { const x = c.loans.find((q) => q.id === id && q.to === r.id); if (!x) return no('That loan is gone.'); if (!r.canPay(x.left)) return no('Not enough money yet.'); payPart(c, x, x.left); return {}; },
  },
};
