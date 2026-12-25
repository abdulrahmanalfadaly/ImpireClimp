// What the whole city does together: hidden stars, busy hours, the city goal, titles, crews and lending to friends.
import { no, has, near, amt, pick } from '../tools.js';
import { saneText } from '../../public_html/play-online/js/net/rules.js';
import { nice, JOB_PAY } from '../../public_html/play-online/js/net/homes-rules.js';
import { fmt } from '../../public_html/play-online/js/state.js';
import { STAR_SPOTS, STARS, dayOf, starsOf, streakTickets, BUSY, BUSY_TIME, GOALS_CITY, GOAL_TICKETS, hasTitle, titleName, TITLES, POINTS, CREW_MAX, CREW_COST, CREW_COLORS, CUP_TICKETS, crewPoints, seasonOf, seasonEnd, seasonName, CUPS, STAR_CUP, SEASON_TOP, LEND_EXTRA, LEND_PARTS, LEND_MIN, LEND_MOST, lendLimit } from '../../public_html/play-online/js/net/together-rules.js';

const cents = (n) => Math.round(n * 100) / 100; const seen = (c) => { c.fresh.club = true; c.dirty = true; }; const name = (r) => r.s.player.name; const base = (r) => JOB_PAY[r.topRank()]; const crewOf = (c, id) => Object.values(c.crews).find((w) => w.ids.includes(id)) || null; const tell = (c, id, type, data) => c.send(id, { t: 'fx', type, data }); const show = (c) => { c.fresh.people = true; };
function newGoal(c, last, key) { const l = GOALS_CITY.filter((g) => (key ? g.key === key : g.key !== last)); const g = l[Math.floor(Math.random() * l.length)]; const here = Object.values(c.people).filter((r) => !r.out && c.now() - r.seen < 7 * 864e5).length; c.goal = { key: g.key, n: 0, max: g.each * Math.min(20, Math.max(1, here)), by: {} }; }
// Somebody did something worth counting: for their titles, their crew and the city goal.
function did(c, r, key, n = 1) {
  if (!r?.s || !(n > 0)) return; const d = r.s.did; const was = d[key] || 0; d[key] = was + n; for (const [id, title, k, need] of TITLES) if (k === key && was < need && d[key] >= need) { tell(c, r.id, 'title', { id, title }); if (!r.s.title) { r.s.title = id; show(c); } }
  if (POINTS[key]) season(c, r, POINTS[key] * n); const w = POINTS[key] && crewOf(c, r.id); if (w) { w.pts[r.id] = (w.pts[r.id] || 0) + POINTS[key] * n; seen(c); } const g = c.goal; if (g?.key === key) { g.n += n; g.by[r.id] = (g.by[r.id] || 0) + n; seen(c); if (g.n >= g.max) goalDone(c); } r.changed();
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
function cup(c) {
  c.cupWeek = c.week; const l = Object.values(c.crews).map((w) => [w, crewPoints(w)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]); if (l[0]) { const [w, n] = l[0]; c.cup = { id: w.id, name: w.name, color: w.color, n }; w.wins++; for (const id of w.ids) if (w.pts[id]) { const r = c.people[id]; r.s.tickets += CUP_TICKETS; did(c, r, 'cup'); r.changed(); c.push(r); tell(c, id, 'cup', { crew: w.name, n, tickets: CUP_TICKETS }); } c.news('trophy', `${w.name} won the crew cup with ${n} points${l[1] ? `, ahead of ${l[1][0].name}` : ''}!`); }
  for (const w of Object.values(c.crews)) w.pts = {}; seen(c);
}
function quitCrew(c, id) { const w = crewOf(c, id); if (!w) return; w.ids = w.ids.filter((x) => x !== id); delete w.pts[id]; if (!w.ids.length) delete c.crews[w.id]; else if (w.owner === id) { w.owner = w.ids[0]; tell(c, w.owner, 'crewNote', { text: `You lead ${w.name} now.` }); } seen(c); show(c); }
function join(c, r, w) { if (w.ids.length >= CREW_MAX) return no('That crew is full.'); w.ids.push(r.id); w.asked = w.asked.filter((x) => x !== r.id); for (const id of w.ids) if (id !== r.id) tell(c, id, 'crewNote', { text: `${name(r)} joined ${w.name}.` }); seen(c); show(c); return {}; }

// Loans between two people. What each of them sees is worked out from one list, so it always adds up.
function sums(c, ...ids) { for (const id of ids) { const r = c.people[id]; if (!r) continue; const l = c.loans.filter((x) => x.from === id || x.to === id); r.s.debts = l.map((x) => { const mine = x.from === id; const o = c.people[mine ? x.to : x.from]; return { id: x.id, mine, who: o ? name(o) : 'Someone', left: x.left, pay: x.pay }; }); r.s.due = cents(l.filter((x) => x.from === id).reduce((a, x) => a + x.left, 0)); r.s.owe = cents(l.filter((x) => x.to === id).reduce((a, x) => a + x.left, 0)); r.changed(); c.push(r); } }
function payPart(c, x, n) { const a = c.people[x.from]; const b = c.people[x.to]; n = cents(Math.min(n, x.left, Math.max(0, b.s.cash))); if (n <= 0) return 0; b.spend(n, 'paid'); a.earn(n, 'back'); x.left = cents(x.left - n); if (x.left < 0.01) { c.loans = c.loans.filter((q) => q !== x); tell(c, x.from, 'loanDone', { who: name(b), mine: true }); tell(c, x.to, 'loanDone', { who: name(a), mine: false }); } sums(c, x.from, x.to); c.dirty = true; return n; }

export { newGoal, goalDone, cup, crewOf, quitCrew, ranking, newSeason, season, sums, did };
export default {
  name: 'club',
  load(c, d) {
    c.did = (r, key, n) => did(c, r, key, n); c.boost = (id) => (c.busy?.id === id && c.now() < c.busy.until ? BUSY[id].x : 1) * (c.speeds?.[id] ?? 1); c.season = d?.season ?? seasonOf(c.now()); c.champ = d?.champ || null; c.busy = null; c.nextBusy = c.now() + 180e3; c.asks = [];
    c.crews = {}; for (const [id, w] of Object.entries(d?.crews || {})) { const ids = (w.ids || []).filter((x) => c.people[x]); if (ids.length) c.crews[id] = { id, name: w.name, color: w.color, owner: ids.includes(w.owner) ? w.owner : ids[0], ids, pts: w.pts || {}, open: !!w.open, wins: w.wins || 0, asked: w.asked || [] }; } c.crewId = d?.crewId || 0; c.cup = d?.cup || null; c.cupWeek = d?.cupWeek ?? c.week; c.loans = (d?.loans || []).filter((x) => c.people[x.from] && c.people[x.to]); if (d?.goal && GOALS_CITY.some((g) => g.key === d.goal.key)) c.goal = d.goal; else newGoal(c);
  },
  pack(c) { return { crews: c.crews, crewId: c.crewId, cup: c.cup, cupWeek: c.cupWeek, season: c.season, champ: c.champ, loans: c.loans, goal: c.goal }; },
  profile(c, r) { const w = crewOf(c, r.id); return { title: titleName(r.s.title), crew: w && { id: w.id, name: w.name, color: w.color } }; },
  feed(c) { const t = c.now(); return { day: dayOf(t), busy: c.busy && { id: c.busy.id, left: (c.busy.until - t) / 1000 }, goal: c.goal, cup: c.cup, season: { id: c.season, left: (seasonEnd(c.season) - t) / 1000, n: ranking(c).length, top: ranking(c).slice(0, SEASON_TOP).map((r) => [r.id, r.s.season.n]), champ: c.champ }, crews: Object.values(c.crews).map(({ asked, ...w }) => ({ ...w, asked, n: crewPoints(w) })) }; },
  tick(c) {
    const t = c.now(); if (c.cupWeek !== c.week) cup(c); if (c.season !== seasonOf(t)) newSeason(c, seasonOf(t)); if (c.busy && t >= c.busy.until) { c.busy = null; c.nextBusy = t + (300 + Math.random() * 180) * 1000; seen(c); } if (!c.busy && c.events && c.rules.busy && t >= c.nextBusy && c.on.size) { c.busy = { id: pick(Object.keys(BUSY).filter((k) => k !== c.lastBusy)), until: t + BUSY_TIME * 1000 }; c.lastBusy = c.busy.id; seen(c); }
    c.starDay ??= dayOf(t); if (c.starDay !== dayOf(t)) { c.starDay = dayOf(t); seen(c); } c.asks = c.asks.filter((x) => t < x.until);
  },
  day(c) { for (const x of [...c.loans]) if (c.on.has(x.to)) payPart(c, x, x.pay); },
  leave(c, r) { c.asks = c.asks.filter((x) => x.to !== r.id && x.from !== r.id); },
  gone(c, r) { quitCrew(c, r.id); const l = c.loans.filter((x) => x.from === r.id || x.to === r.id); c.loans = c.loans.filter((x) => !l.includes(x)); sums(c, ...new Set(l.flatMap((x) => [x.from, x.to]))); },
  actions: {
    star(c, r, i) {
      const day = dayOf(c.now()); const l = starsOf(day); if (!Number.isInteger(i) || !l.includes(i)) return no('No star here'); const s = r.s; if (s.hunt?.day !== day) s.hunt = { day, got: [], streak: s.hunt?.streak || 0, last: s.hunt?.last || 0 }; const h = s.hunt; if (h.got.includes(i)) return no('You have that one.'); if (!near(c, r, ...STAR_SPOTS[i], 5)) return no('Too far');
      h.got.push(i); const pay = Math.max(2, nice(base(r) * 0.3)); r.earn(pay, 'event'); s.tickets++; r.gainXp(4); let tickets = 1; const all = h.got.length === STARS; if (all) { if (h.last !== day) h.streak = h.last === day - 1 ? h.streak + 1 : 1; h.last = day; const more = streakTickets(h.streak); s.tickets += more; tickets += more; c.news('star', `${name(r)} found all ${STARS} hidden stars today`, r.id); } did(c, r, 'star'); r.changed(); c.dirty = true; return { pay, tickets, n: h.got.length, all, streak: h.streak };
    },
    title(c, r, id) { if (id && !(typeof id === 'string' && hasTitle(r.s.did, id))) return no('You do not have that title yet.'); r.s.title = id || null; r.changed(); show(c); return {}; },
    crewMake(c, r, text, color) {
      if (crewOf(c, r.id)) return no('Leave your crew first.'); const n = saneText(text, 16); if (n.length < 3) return no('Pick a name with at least 3 letters.'); if (Object.values(c.crews).some((w) => w.name.toLowerCase() === n.toLowerCase())) return no('There is already a crew with that name.'); if (!CREW_COLORS.includes(color)) return no('Pick a colour.'); if (!r.spend(CREW_COST, 'home')) return no(`Starting a crew costs ${fmt(CREW_COST)}.`);
      const id = `c${++c.crewId}`; c.crews[id] = { id, name: n, color, owner: r.id, ids: [r.id], pts: {}, open: true, wins: 0, asked: [] }; c.news('people', `${name(r)} started a crew: ${n}`, r.id); seen(c); show(c); return {};
    },
    crewJoin(c, r, id) { const w = has(c.crews, id) && c.crews[id]; if (!w) return no('That crew is gone.'); if (crewOf(c, r.id)) return no('Leave your crew first.'); if (!w.open && !w.asked.includes(r.id)) return no('This crew only takes people it invites.'); return join(c, r, w); },
    crewAsk(c, r, id) { const w = crewOf(c, r.id); const o = c.folkById(id); if (!w || !o) return no('Start a crew first.'); if (crewOf(c, id)) return no(`${name(o)} is already in a crew.`); if (w.ids.length >= CREW_MAX) return no('Your crew is full.'); if (!w.asked.includes(id)) w.asked = [...w.asked, id].slice(-20); tell(c, id, 'crewAsk', { id: w.id, crew: w.name, who: name(r) }); seen(c); return {}; },
    crewLeave(c, r) { if (!crewOf(c, r.id)) return no('You are not in a crew.'); quitCrew(c, r.id); return {}; },
    crewOut(c, r, id) { const w = crewOf(c, r.id); if (!w || w.owner !== r.id || id === r.id || !w.ids.includes(id)) return no('Only the leader can do that.'); quitCrew(c, id); tell(c, id, 'crewNote', { text: `You are no longer in ${w.name}.` }); return {}; },
    crewOpen(c, r, on) { const w = crewOf(c, r.id); if (!w || w.owner !== r.id) return no('Only the leader can do that.'); w.open = !!on; seen(c); return {}; },
    loan(c, r, id, n) {
      const o = c.folkById(id); n = Math.floor(amt(n)); if (!o || o === r || !c.on.has(id)) return no('They are not here right now.'); if (n < LEND_MIN) return no(`Lend at least ${fmt(LEND_MIN)}.`); if (n > r.spare()) return no('You can only lend money that is really yours.'); if (c.loans.some((x) => x.to === id)) return no(`${name(o)} is still paying back another loan.`); if (c.loans.filter((x) => x.from === r.id).length >= LEND_MOST) return no(`You can have ${LEND_MOST} loans out at a time.`); const lim = lendLimit(o); if (n > lim) return no(`${name(o)} could have trouble paying that back. Lend ${fmt(lim)} at most.`);
      c.asks = c.asks.filter((x) => x.from !== r.id || x.to !== id); const q = { id: `a${c.nextId++}`, from: r.id, to: id, n, until: c.now() + 120e3 }; c.asks.push(q); const all = cents(n * (1 + LEND_EXTRA)); tell(c, id, 'loanAsk', { id: q.id, who: name(r), n, all, pay: cents(all / LEND_PARTS) }); return {};
    },
    loanYes(c, r, id) {
      const q = c.asks.find((x) => x.id === id && x.to === r.id); if (!q) return no('That offer is gone.'); c.asks = c.asks.filter((x) => x !== q); const a = c.people[q.from]; if (c.loans.some((x) => x.to === r.id)) return no('Pay back your other loan first.'); if (q.n > a.spare() || c.loans.filter((x) => x.from === a.id).length >= LEND_MOST) return no(`${name(a)} can not lend that any more.`); const left = cents(q.n * (1 + LEND_EXTRA)); const x = { id: `l${c.nextId++}`, from: a.id, to: r.id, n: q.n, left, pay: cents(Math.ceil((left / LEND_PARTS) * 100) / 100) }; c.loans.push(x); sums(c, a.id, r.id); a.spend(q.n, 'lent'); r.earn(q.n, 'borrowed'); sums(c, a.id, r.id); c.note({ kind: 'loan', from: a.id, to: r.id, value: q.n, cash: q.n }); tell(c, a.id, 'lent', { who: name(r), n: q.n }); c.dirty = true; return {};
    },
    loanNo(c, r, id) { const q = c.asks.find((x) => x.id === id && x.to === r.id); if (q) { c.asks = c.asks.filter((x) => x !== q); tell(c, q.from, 'crewNote', { text: `${name(r)} does not need a loan.` }); } return {}; },
    payBack(c, r, id) { const x = c.loans.find((q) => q.id === id && q.to === r.id); if (!x) return no('That loan is gone.'); if (r.s.cash < x.left) return no('Not enough cash yet.'); payPart(c, x, x.left); return {}; },
  },
};
