// Jumping courses at the beach: renting a place, building, proving that it can be done, and other people who pay to try it.
import { no, near, pick, rand } from '../tools.js';
import { JOB_PAY } from '../../public_html/play-online/js/net/homes-rules.js';
import { SITES, SITE_COST, PRICE_MAX, GATE, CYCLE, TRY_TIME, TRACK_MAX, GUESTS_DAY, READY, START, siteOf, toCourse, saneCourse, sameWay, touches, overStart, spotOf, ticketsFor, hardness, guestPays, guestComes } from '../../public_html/play-online/js/net/course-rules.js';

const seen = (c) => { c.fresh.course = true; }; const nameOf = (c, id) => c.people[id]?.s.player.name; const mine = (c, id) => SITES.find((s) => c.courses[s.id]?.by === id)?.id || null;
const fresh = (by, p = []) => ({ by, p, price: 5, proven: false, open: false, times: {}, track: null, phase: 0, tries: 0, wins: 0, falls: 0, total: 0, today: { day: 0, sum: 0, guests: 0, won: [] } });
const today = (c, co) => { if (co.today.day !== c.day) co.today = { day: c.day, sum: 0, guests: 0, won: [] }; return co.today; };
const best = (c, co) => Object.entries(co.times).filter(([id]) => c.people[id] && !c.people[id].out).sort((a, b) => a[1] - b[1]);
const runners = (c, id) => [...c.on.keys()].filter((k) => c.people[k].tmp.course?.id === id);
// Another way through means the old times and the proof do not count any more.
const wipe = (co) => { Object.assign(co, { proven: false, open: false, times: {}, track: null, tries: 0, wins: 0, falls: 0 }); };
const pay = (c, co, n) => { const o = c.people[co.by]; if (!o || n <= 0) return; o.link(); o.earn(n, 'course'); co.total += n; today(c, co).sum += n; o.changed(); c.push(o); c.dirty = true; };
const newRun = (c, id, r) => ({ id, own: c.courses[id].by === r.id, began: c.now(), t0: 0, rest: -1, falls: 0, bad: false, here: false, last: null, room: 6, at: c.now(), touch: c.now(), on: -1, track: [] });
const drop = (c, r) => { if (r.tmp.course) { r.tmp.course = null; c.fresh.people = true; seen(c); } if (r.tmp.building) { r.tmp.building = null; seen(c); } };

// Follows somebody over a course. Whoever moves faster than people can, or flies, does not get a time.
function follow(c, r, run) {
  const co = c.courses[run.id]; const pos = c.on.get(r.id).pos; const t = c.now(); if (pos.y === null || pos.y === undefined) return; const [x, z] = toCourse(siteOf(run.id), pos.x, pos.z); const y = pos.y; const from = run.rest < 0 ? START : co.p[run.rest];
  if (!run.here) { const s = spotOf(from); if (Math.hypot(x - s.x, z - s.z) > 3.5) { if (t - run.at > 4000) run.bad = true; return; } run.here = true; run.last = null; run.touch = t; }
  if (run.last) { run.room = Math.min(7, run.room + ((t - run.at) / 1000) * 10.5); run.room -= Math.hypot(x - run.last[0], z - run.last[1]); if (run.room < 0) run.bad = true; } run.at = t; run.last = [x, z];
  const q = touches(co.p, x, z, y, t); if (q) { run.touch = t; run.on = q.i; if (q.k === 'rest') run.rest = q.i; } else if (t - run.touch > 3400) run.bad = true;
  if (!run.t0) { if (overStart(x, z)) return; run.t0 = t; } if (run.track.length < TRACK_MAX * 4) run.track.push(t - run.t0, ...[x, z, y].map((v) => Math.round(v * 100) / 100));
}

function guest(c, id, co) {
  const o = c.people[co.by]; const d = today(c, co); const t = c.now(); co.next = t + rand(35, 75) * 1000; if (!co.open || !co.track || d.guests >= GUESTS_DAY || c.guests.some((g) => g.id === id)) return; const fair = o ? guestPays(JOB_PAY[o.topRank()]) : 1; const long = Math.min(1, 0.3 + co.p.length / 14);
  if (o && Math.random() > guestComes(co.price, fair) * long) return; d.guests++; let fail = null; const air = []; for (let i = 0; i < co.track.length; i += 4) if (!touches(co.p, co.track[i + 1], co.track[i + 2], co.track[i + 3], 0)) air.push(co.track[i]); if (air.length && Math.random() < 0.4) fail = pick(air);
  // They start at the same moment of the moving pieces as the run they repeat.
  const at = t + 1500 + ((((co.phase - t - 1500) % CYCLE) + CYCLE) % CYCLE); c.guests.push({ n: ++c.guestN, id, at, fail, look: Math.floor(Math.random() * 8), until: at + (fail ?? co.track.at(-4)) + 3500 }); if (o) { pay(c, co, co.price); c.send(o.id, { t: 'fx', type: 'coursePaid', data: { id, n: co.price } }); } seen(c);
}

export default {
  name: 'course',
  load(c, d) { c.courses = {}; c.guests = []; c.guestN = 0; for (const s of SITES) { const q = d.courses?.[s.id]; if (q) c.courses[s.id] = { ...fresh(q.by), ...q, next: 0 }; } const q = (c.courses.city ||= fresh(null)); if (!q.p.length || !sameWay(q.p, READY)) { wipe(q); q.p = READY; } q.proven = q.open = true; q.price = 0; },
  pack(c) { return { courses: Object.fromEntries(Object.entries(c.courses).map(([id, { next, ...co }]) => [id, co])) }; },
  feed(c) {
    const out = {}; for (const [id, co] of Object.entries(c.courses)) { const b = best(c, co); out[id] = { by: co.by, name: nameOf(c, co.by) || null, p: co.p, price: co.price, proven: co.proven, open: co.open, best: b.slice(0, 5).map(([k, ms]) => [k, nameOf(c, k), ms]), tries: co.tries, hard: hardness(co), today: co.today.day === c.day ? Math.round(co.today.sum) : 0, total: Math.round(co.total), on: runners(c, id), build: !!c.people[co.by]?.tmp.building }; }
    return { now: c.now(), list: out, guests: c.guests.map(({ n, id, at, fail, look }) => ({ n, id, at, fail, look })) };
  },
  // On a course you are on foot, and your pet waits on the beach.
  profile(c, r) { return r.tmp.course ? { ride: null, pet: null } : {}; },
  tick(c) {
    const t = c.now(); if (c.guests.some((g) => t > g.until)) { c.guests = c.guests.filter((g) => t <= g.until); seen(c); }
    for (const [id, co] of Object.entries(c.courses)) { if (!co.next) co.next = t + rand(15, 50) * 1000; else if (t > co.next) guest(c, id, co); }
    for (const id of c.on.keys()) { const run = c.people[id].tmp.course; if (run && t - run.began > TRY_TIME) { drop(c, c.people[id]); c.send(id, { t: 'fx', type: 'courseOff', data: { text: 'You were on the course for a long time, so somebody helped you down.' } }); } }
  },
  moved(c, id) { const r = c.people[id]; if (r.tmp.course) follow(c, r, r.tmp.course); },
  leave(c, r) { drop(c, r); },
  gone(c, r) { const id = mine(c, r.id); if (id) { for (const k of runners(c, id)) { drop(c, c.people[k]); c.send(k, { t: 'fx', type: 'courseOff', data: { text: 'This course is closed now.' } }); } c.guests = c.guests.filter((g) => g.id !== id); delete c.courses[id]; } for (const co of Object.values(c.courses)) delete co.times[r.id]; seen(c); },
  quiet: ['courseSave', 'courseBuild', 'courseFall', 'courseAgain', 'courseLeave', 'courseTrack'],
  actions: {
    courseRent(c, r, id) {
      if (!siteOf(id) || id === 'city' || c.courses[id]) return no('Somebody has this place already.'); if (mine(c, r.id)) return no('You already have a course.'); if (!r.spend(SITE_COST, 'course')) return no('Not enough money on your card.');
      c.courses[id] = fresh(r.id); seen(c); return {};
    },
    // Giving the place back. Half of the money comes back.
    courseEnd(c, r) { const id = mine(c, r.id); if (!id) return no('You have no course.'); if (runners(c, id).some((k) => k !== r.id)) return no('Somebody is on it right now.'); drop(c, r); c.guests = c.guests.filter((g) => g.id !== id); delete c.courses[id]; r.earn(SITE_COST / 2, 'course'); seen(c); return { back: SITE_COST / 2 }; },
    courseBuild(c, r, on) { const id = mine(c, r.id); if (!id) return no('You have no course.'); if (!on) { drop(c, r); return {}; } if (!near(c, r, siteOf(id).x, GATE, 9)) return no('Go to your course first.'); if (runners(c, id).length) return no('Somebody is on it right now. Wait until they are done.'); r.tmp.building = id; c.guests = c.guests.filter((g) => g.id !== id); seen(c); return { p: c.courses[id].p, proven: c.courses[id].proven }; },
    courseSave(c, r, raw) { const id = r.tmp.building; const co = c.courses[id]; const p = co && saneCourse(raw); if (!p) return no('That could not be saved.'); if (!sameWay(p, co.p)) wipe(co); co.p = p; seen(c); return {}; },
    coursePrice(c, r, n) { const co = c.courses[mine(c, r.id)]; const v = Math.round(Number(n)); if (!co || !Number.isFinite(v) || v < 0 || v > PRICE_MAX) return no(`The price can be up to $${PRICE_MAX}.`); co.price = v; seen(c); return {}; },
    courseOpen(c, r, on) { const co = c.courses[mine(c, r.id)]; if (!co) return no('You have no course.'); if (on && !co.proven) return no('Finish it yourself first.'); co.open = !!on; seen(c); return {}; },
    // You pay once, and then you can try as often as you like until you leave. Your own course is free.
    courseStart(c, r, id, price) {
      const s = siteOf(id); const co = s && c.courses[id]; if (!co) return no('There is no course here yet.'); const own = co.by === r.id; if (!near(c, r, s.x, GATE, 7)) return no('Go to the gate first.'); if (c.tradeOf(r.id) || c.boats[r.id]) return no('Finish what you are doing first.'); if (!own && !co.open) return no('This course is closed right now.');
      if (c.people[co.by]?.tmp.building) return no(own ? 'Finish building first.' : 'Somebody is building here right now.'); if (!co.p.length) return no('There is nothing to jump on yet.'); if (!own && co.price) { if (price !== co.price) return no('The price has changed. Look again.'); if (!r.spend(co.price, 'course')) return no('Not enough money on your card.'); pay(c, co, co.price); }
      if (!own) { co.tries++; if (co.by) c.send(co.by, { t: 'fx', type: 'courseGuest', data: { name: r.s.player.name, n: co.price } }); } r.tmp.course = newRun(c, id, r); c.fresh.people = true; seen(c); return {};
    },
    courseAgain(c, r) { const run = r.tmp.course; if (!run) return no('Not now'); r.tmp.course = { ...newRun(c, run.id, r), began: run.began }; return {}; },
    courseFall(c, r) { const run = r.tmp.course; if (!run) return no('Not now'); run.falls++; run.here = false; run.at = c.now(); if (!run.own) c.courses[run.id].falls++; return {}; },
    courseLeave(c, r) { drop(c, r); return {}; },
    courseFinish(c, r, ms) {
      const run = r.tmp.course; const t = c.now(); if (!run) return no('Not now'); const co = c.courses[run.id]; const at = c.on.get(r.id).pos; const [x, z] = toCourse(siteOf(run.id), at.x, at.z); const q = touches(co.p, x, z, at.y ?? 0, t);
      if (run.bad || !run.t0 || q?.k !== 'finish') { r.tmp.course = { ...newRun(c, run.id, r), began: run.began }; return no('That run did not count. Try again.'); }
      const own = t - run.t0; const time = Math.max(500, Math.round(Number.isFinite(ms) && Math.abs(ms - own) < 700 ? ms : own)); const was = best(c, co); const old = co.times[r.id] ?? null; const top = was[0]; const record = !top || time < top[1]; const d = today(c, co); const first = !d.won.includes(r.id); const opened = run.own && !co.proven; let tickets = 0;
      if (old === null || time < old) co.times[r.id] = time; if (record || opened) { co.track = run.track; co.phase = run.t0 % CYCLE; } if (!run.own) co.wins++;
      if (first) { d.won.push(r.id); r.gainXp(run.own ? 8 : 12); if (!run.own) tickets += ticketsFor(co.p); } if (record && top && top[0] !== r.id) { tickets += 5; c.news('trophy', `${r.s.player.name} has the best time on ${co.by ? `${co.by === r.id ? 'their own' : `${nameOf(c, co.by)}'s`} jumping course` : 'the city\'s jumping course'}`, r.id, [siteOf(run.id).x, GATE]); }
      if (opened) { co.proven = co.open = true; if (co.said !== c.day) { co.said = c.day; c.news('flag', `${r.s.player.name} opened a jumping course at the beach`, r.id, [siteOf(run.id).x, GATE]); } } r.s.tickets += tickets; r.changed(); c.dirty = true; c.fresh.people = true;
      const place = best(c, co).findIndex(([k]) => k === r.id) + 1; const { falls } = run; r.tmp.course = { ...newRun(c, run.id, r), began: run.began }; seen(c); return { ms: time, old, place, record: record && !!top, tickets, falls, opened };
    },
    courseTrack(c, r, id) { const co = siteOf(id) && c.courses[id]; return co?.track ? { track: co.track, phase: co.phase } : no('Nobody has finished it yet.'); },
  },
};
