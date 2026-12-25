// Robbery: grabbing a bag of somebody's cash, the chase to the hideout, and Sly the raccoon who tries the same.
// No money is made or lost between players. A bag stays the victim's until the thief is home with it, so nothing can go missing.
import { no, near, pick, rand } from '../tools.js';
import { cents, fmt, petStage } from '../../public_html/play-online/js/net/rules.js';
import { nice, JOB_PAY, PLOTS } from '../../public_html/play-online/js/net/homes-rules.js';
import { CITY_DAY, GRAB, WARN, REACH, RUN, HEAD_START, TOUCH, AGAIN, FINE, HIDE_R, SLY, atBank, atmAt, bagFrom, behind, hideoutFrom, robFrom, keptOf, ROB_LEVEL, GUARD, CAME, SMOKE } from '../../public_html/play-online/js/net/money-rules.js';

const name = (r) => r.s.player.name; const posOf = (c, id) => c.on.get(id)?.pos; const tell = (c, id, type, data = {}) => c.send(id, { t: 'fx', type, data });
const seen = (c) => { c.fresh.rob = c.fresh.people = c.dirty = true; }; const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const atHome = (p) => PLOTS.some((q) => Math.abs(p.x - q.x) < 6.5 && p.z > q.z - 6 && p.z < q.z + 10.5);
const part = (c, r) => (r.home() === 'homeless' ? Math.max(c.rules.share, c.rules.poor) : c.rules.share); // without a home there is nowhere to put it
const bag = (c, r) => bagFrom(r.s, r.topRank(), part(c, r), c.rules.keep);
const guarded = (c, id) => (c.crime.safe[id] || 0) > c.now();
const running = (c, id) => c.runs.some((q) => q.thief === id && q.state === 'run'); const robbed = (c, id) => c.runs.some((q) => q.victim === id);
// Why nobody can take this person's cash right now, or null when they can. A thief reads this on the screen, so it is short.
function safeFrom(c, r) {
  const o = c.on.get(r.id); const p = o?.pos; if (!p) return 'They are not here.'; const n = name(r);
  if (r.s.level < ROB_LEVEL) return `${n} is not level ${ROB_LEVEL} yet, so nobody can rob them.`; if (guarded(c, r.id)) return `${n} was robbed not long ago. Try again later.`;
  if (atHome(p)) return 'Nobody can be robbed at their house.'; if (atBank(p.x, p.z) || atmAt(p.x, p.z)) return 'Nobody can be robbed at the bank or a cash machine.';
  if (o.away) return `${n} does not have the game on their screen.`; if (c.tradeOf(r.id)?.state === 'open') return `${n} is trading right now.`; if (c.boats[r.id] || (p.m === 2 && (!r.s.ride || p.v > 1))) return `${n} is driving. Wait until they stop.`; if (o.busy || p.m === 3) return `${n} is busy in a menu or a game.`; if (c.now() - (r.tmp.came || 0) < CAME) return `${n} just came in. Wait a few seconds.`; if (robbed(c, r.id) || running(c, r.id)) return 'Somebody else was quicker.';
  return bag(c, r) ? null : `${n} carries too little cash. It takes ${fmt(robFrom(r.s, part(c, r), c.rules.keep))} or more.`;
}
// Why this thief cannot rob this person right now, wherever they stand. Null when they can.
function whyNot(c, r, v) {
  const t = c.now(); const p = posOf(c, r.id); if (r.s.level < ROB_LEVEL) return `You need level ${ROB_LEVEL} to rob somebody.`; if (c.runs.some((x) => x.thief === r.id)) return 'One at a time.'; if (c.boats[r.id] || p.m === 3 || (p.m > 0 && (!r.s.ride || p.v > 2))) return 'Stop first. You cannot rob somebody from there.'; // your own ride is fine: you hop off
  return safeFrom(c, v) || ((c.crime.pairs[`${r.id}>${v.id}`] || 0) > t ? `You already got ${name(v)}. Leave them alone for a few days.` : t < (r.tmp.robAt || 0) ? 'Wait a moment. They are looking around.' : null);
}

// The bag is packed: the money leaves the victim's pocket, but it is still theirs until the thief gets home.
function snatch(c, run) {
  const v = c.people[run.victim]; const n = bag(c, v); if (!n) { stopGrab(c, run, 'There was nothing to take.'); return; } const t = c.now(); const p = run.thief === 'sly' ? c.sly : posOf(c, run.thief);
  v.s.cash = cents(v.s.cash - n); v.s.taken = n; const h = run.thief === 'sly' ? slyHome(p) : hideoutFrom(p.x, p.z); Object.assign(run, { state: 'run', bag: n, since: t, until: t + RUN, touch: t + HEAD_START, hide: h, last: { x: p.x, z: p.z } }); c.crime.safe[v.id] = t + GUARD; c.all({ t: 'emote', id: v.id, e: 'shock' });
  tell(c, v.id, 'robbed', { name: who(c, run), bag: n, hide: h.name });
  if (run.thief !== 'sly') { const r = c.people[run.thief]; r.s.ride = null; c.crime.wanted[r.id] = t + CITY_DAY; delete c.crime.safe[r.id]; c.crime.pairs[`${r.id}>${v.id}`] = t + AGAIN * CITY_DAY; c.push(r); c.news('shield', `${name(r)} grabbed ${name(v)}'s cash and runs to ${h.name}!`, r.id); } else c.news('shield', `Sly the raccoon grabbed ${name(v)}'s cash! Catch him!`, null, 'sly');
  v.changed(); c.push(v); seen(c);
}
const who = (c, run) => (run.thief === 'sly' ? 'Sly' : name(c.people[run.thief]));
function stopGrab(c, run, why) { c.runs = c.runs.filter((q) => q !== run); if (run.thief !== 'sly') { tell(c, run.thief, 'grabOff', { why }); const r = c.people[run.thief]; if (r) r.tmp.robAt = c.now() + 4000; } if (run.told) tell(c, run.victim, 'grabSafe', { name: who(c, run) }); c.fresh.rob = true; }
// How it ended: 'caught' by somebody, 'away' with what is still in the bag, or 'dropped'. The victim always gets back what the thief does not keep.
function end(c, run, how, by = null) {
  c.runs = c.runs.filter((q) => q !== run); const v = c.people[run.victim]; const sly = run.thief === 'sly'; const r = sly ? null : c.people[run.thief]; const lost = how === 'away' ? (sly ? cents(Math.floor(run.bag * 50) / 100) : keptOf(run.bag, c.now() - run.since)) : 0; let fine = 0; let prize = 0; const first = !!v && !v.s.robbed; if (v) v.s.robbed = (v.s.robbed || 0) + 1;
  if (v) { v.s.taken = 0; v.put(cents(run.bag - lost), 'cash'); if (lost) v.book('out', 'stolen', lost); v.changed(); c.push(v); }
  if (lost && r) { r.link(); r.earn(lost, 'loot', 'cash'); }
  if (by) { by.link(); if (r) { fine = Math.min(nice(Math.max(1, run.bag * FINE)), Math.floor(r.funds())); if (fine > 0) { r.spend(fine, 'fine'); by.earn(fine, 'tipped'); } } else { prize = nice(Math.max(2, JOB_PAY[by.topRank()] * 0.25)); by.earn(prize, 'event'); } by.gainXp(10); by.changed(); c.push(by); }
  if (r) { r.changed(); c.push(r); } const n = who(c, run); const vn = v ? name(v) : 'Somebody';
  c.crime.list.push({ id: `b${c.nextId++}`, at: c.now(), thief: sly ? null : run.thief, thiefName: n, victim: run.victim, victimName: vn, bag: run.bag, lost, how, by: by && name(by) }); if (c.crime.list.length > 80) c.crime.list.shift(); if (r && v) c.note({ kind: 'rob', from: v.id, to: r.id, value: lost, bag: run.bag, how });
  const data = { thief: run.thief, victim: run.victim, name: n, victimName: vn, bag: run.bag, lost, how, by: by?.id || null, byName: by && name(by), fine, prize }; for (const id of new Set([run.thief, run.victim, by?.id])) if (id && id !== 'sly') tell(c, id, 'robEnd', { ...data, first: first && id === run.victim });
  if (how === 'caught') c.news('shield', by === v ? `${name(by)} caught ${n} and got everything back!` : `${name(by)} caught ${n}! ${vn} got everything back.`, by.id); else if (how === 'away') c.news('shield', `${n} got away with ${fmt(lost)}.${lost < run.bag ? ` ${fmt(run.bag - lost)} fell out of the bag.` : ''}`, run.thief); else c.news('shield', `${n} lost the bag. ${vn} got everything back.`, run.victim); seen(c);
}
// Looks at one run again, whenever somebody moved and twice a second.
function check(c, run) {
  const t = c.now(); const sly = run.thief === 'sly'; const p = sly ? c.sly : posOf(c, run.thief); const v = c.people[run.victim]; if (!p) { if (run.state === 'run') end(c, run, 'dropped'); else stopGrab(c, run, ''); return; }
  if (run.state === 'grab') {
    const q = posOf(c, run.victim); if (!q || !v) return stopGrab(c, run, 'They left.'); if (dist(p, q) > REACH + 1) return stopGrab(c, run, `${name(v)} walked off.`); if (!behind(q, p.x, p.z)) return stopGrab(c, run, `${name(v)} turned round and saw you.`);
    if (!run.told && t >= run.start + run.warn) { run.told = true; tell(c, run.victim, 'grabbed', { name: who(c, run), left: Math.max(0, run.start + run.time - t) / 1000 }); } if (t >= run.start + run.time) snatch(c, run); return;
  }
  // Hiding somewhere, sitting in a car, or jumping across the city are not ways to get home.
  if (!sly && (p.m > 0 || dist(p, run.last) > 16)) { end(c, run, 'dropped'); return; } run.last = { x: p.x, z: p.z };
  if (t >= run.touch) for (const [id, o] of c.on) { if (id === run.thief || o.pos.m !== 0 || o.pos.y > 2.5 /* flying over the thief */ || (o.busy && id !== run.victim) || dist(o.pos, p) > TOUCH) continue; end(c, run, 'caught', c.people[id]); return; }
  if (Math.hypot(p.x - run.hide.at[0], p.z - run.hide.at[1]) < HIDE_R) end(c, run, 'away'); else if (t > run.until) end(c, run, 'dropped');
}

// ---- Sly. He only works on Climb Street, where he can run in a straight line. ----
const slyHome = (p) => (p.x - SLY.x0 > 60 ? { id: 'west', name: 'the west end of Climb Street', at: [SLY.x0, 3] } : { id: 'east', name: 'the east end of Climb Street', at: [SLY.x1, 3] });
const onStreet = (p) => p.x > SLY.x0 && p.x < SLY.x1 && p.z > SLY.z0 && p.z < SLY.z1;
export function callSly(c, id) {
  if (c.sly) return false; const l = [...c.on.keys()].filter((q) => (!id || q === id) && onStreet(posOf(c, q)) && !safeFrom(c, c.people[q]) && c.people[q].s.cash >= SLY.min); if (!l.length) return false;
  const target = pick(l); const p = posOf(c, target); let side = -Math.sign(Math.sin(p.f)) || 1; if (p.x + side * SLY.from < SLY.x0 || p.x + side * SLY.from > SLY.x1) side = -side; c.sly = { x: p.x + side * SLY.from, z: Math.max(-4, Math.min(4, p.z)), f: 0, v: 0, state: 'sneak', target, until: c.now() + SLY.time }; c.fresh.rob = true; return true;
}
function slyGo(s, x, z, v, dt) { const d = Math.hypot(x - s.x, z - s.z); const step = Math.min(d, v * dt); if (d > 0.05) { s.f = Math.atan2(x - s.x, z - s.z); s.x += ((x - s.x) / d) * step; s.z += ((z - s.z) / d) * step; } s.v = step / dt; return d - step; }
function slyLeave(c, text) { const s = c.sly; if (text && s.target) tell(c, s.target, 'slyGone', { text }); s.state = 'flee'; s.until = c.now() + 6000; c.fresh.rob = true; }
function stepSly(c, dt) {
  const s = c.sly; const t = c.now(); let run = c.runs.find((q) => q.thief === 'sly');
  if (s.state === 'sneak') {
    const v = c.people[s.target]; const p = posOf(c, s.target); if (!p || !v || t > s.until || !onStreet(p) || safeFrom(c, v)) slyLeave(c); else { const gx = p.x - Math.sin(p.f) * 1.1; const gz = p.z - Math.cos(p.f) * 1.1; const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < 6 && !behind(p, s.x, s.z)) slyLeave(c, 'Sly saw you looking and ran off.'); else { slyGo(s, gx, gz, SLY.sneak, dt); if (Math.hypot(p.x - s.x, p.z - s.z) < 1.8) { s.state = 'grab'; s.v = 0; run = { id: `r${c.nextId++}`, thief: 'sly', victim: s.target, state: 'grab', start: t, time: SLY.hold, warn: 0 }; c.runs.push(run); check(c, run); } } }
  } else if (s.state === 'grab') { if (!run) slyLeave(c); else if (run.state === 'run') s.state = 'run'; }
  if (s.state === 'run') { run = c.runs.find((q) => q.thief === 'sly'); if (!run) { slyLeave(c); s.until = t + 2500; } else { slyGo(s, ...run.hide.at, SLY.run, dt); check(c, run); } } else if (s.state === 'flee') { slyGo(s, s.x < 4 ? SLY.x0 - 6 : SLY.x1 + 6, s.z, SLY.run * 1.3, dt); if (t > s.until) { c.sly = null; c.nextSly = rand(240, 420); c.fresh.rob = true; } }
  c.all({ t: 'fx', type: 'sly', data: c.sly && { x: Math.round(s.x * 100) / 100, z: Math.round(s.z * 100) / 100, f: Math.round(s.f * 100) / 100, v: Math.round(s.v * 10) / 10, state: s.state } });
}

const obj = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => Number.isFinite(v)));
export { end as endRun };
export default {
  name: 'rob',
  load(c, d) { const q = d?.crime || {}; Object.assign(c, { runs: [], sly: null, nextSly: 150, crime: { safe: obj(q.safe), wanted: obj(q.wanted), pairs: obj(q.pairs), list: Array.isArray(q.list) ? q.list : [] } }); c.isWanted = (id) => (c.crime.wanted[id] || 0) > c.now(); c.carrying = (id) => running(c, id); c.stopRuns = (sly) => { for (const q of [...c.runs]) if (sly === undefined || (q.thief === 'sly') === sly) { if (q.state === 'run') end(c, q, 'dropped'); else stopGrab(c, q, 'It was stopped.'); } if (sly !== false && c.sly) slyLeave(c); }; },
  pack(c) { return { crime: c.crime }; },
  feed(c) { const t = c.now(); return { runs: c.runs.filter((q) => q.state === 'run').map((q) => ({ id: q.id, thief: q.thief, victim: q.victim, name: who(c, q), bag: q.bag, left: (q.until - t) / 1000, head: Math.max(0, q.touch - t) / 1000, smoke: !!q.smoke, hide: q.hide })), sly: !!c.sly }; },
  // Who is wanted, and who is protected.
  profile(c, r) { return { wanted: c.isWanted(r.id), guarded: guarded(c, r.id) }; },
  join(c, r) { r.tmp.came = c.now(); },
  leave(c, r) { for (const q of [...c.runs]) if (q.thief === r.id || (q.victim === r.id && q.state === 'grab')) { if (q.state === 'run') end(c, q, 'dropped'); else stopGrab(c, q, 'They left.'); } },
  gone(c, r) { for (const q of [...c.runs]) if (q.victim === r.id || q.thief === r.id) { if (q.state === 'run') end(c, q, 'dropped'); else stopGrab(c, q, ''); } for (const k of ['safe', 'wanted']) delete c.crime[k][r.id]; for (const k in c.crime.pairs) if (k.split('>').includes(r.id)) delete c.crime.pairs[k]; },
  moved(c, id) { for (const q of [...c.runs]) if (c.runs.includes(q) && (q.thief === id || q.victim === id || (q.state === 'run' && q.thief !== 'sly'))) check(c, q); },
  tick(c, dt) {
    const t = c.now(); for (const q of [...c.runs]) if (c.runs.includes(q)) check(c, q);
    for (const k of ['safe', 'wanted', 'pairs']) for (const id in c.crime[k]) if (c.crime[k][id] <= t) { delete c.crime[k][id]; if (k !== 'pairs') c.fresh.people = c.dirty = true; }
    if (c.sly) stepSly(c, dt); else if (c.events && c.rules.sly) { c.nextSly -= dt; if (c.nextSly <= 0) c.nextSly = callSly(c) ? rand(240, 420) : 20; }
  },
  quiet: ['rob', 'robStop', 'robLook', 'robSmoke'],
  actions: {
    rob(c, r, id) {
      const v = c.folkById(id); const p = posOf(c, r.id); const q = v && posOf(c, id); if (!v || v === r || !p || !q) return no('They are not here.'); const t = c.now(); const why = whyNot(c, r, v); if (why) return no(why);
      if (!near(c, r, q.x, q.z, REACH + 0.4)) return no('Get closer first.'); if (!behind(q, p.x, p.z)) return no('They can see you. Get behind them.');
      const pal = v.s.pals.find((x) => x.uid === v.s.pal); const run = { id: `r${c.nextId++}`, thief: r.id, victim: id, state: 'grab', start: t, time: GRAB, warn: pal && petStage(pal) >= 2 ? 0 : WARN }; if (r.s.ride) { r.s.ride = null; p.m = 0; c.push(r); c.fresh.people = true; } c.runs.push(run); c.all({ t: 'emote', id: r.id, e: 'sneak' }); check(c, run); return { time: GRAB / 1000 };
    },
    // Asked while somebody stands behind another person, so the button can say what is wrong before they try.
    robLook(c, r, id) { const v = c.folkById(id); if (!v || v === r || !posOf(c, r.id)) return no('They are not here.'); return { why: whyNot(c, r, v) }; },
    // One smoke bomb for every chase. For a moment nobody can touch the thief.
    robSmoke(c, r) { const q = c.runs.find((x) => x.thief === r.id && x.state === 'run'); if (!q) return no('There is nobody to hide from.'); if (q.smoke) return no('You only had one.'); q.smoke = true; q.touch = Math.max(q.touch, c.now() + SMOKE); const p = posOf(c, r.id); c.all({ t: 'fx', type: 'smoke', data: { id: r.id, x: p.x, z: p.z } }); c.fresh.rob = true; return {}; },
    robStop(c, r) { const q = c.runs.find((x) => x.thief === r.id && x.state === 'grab'); if (q) stopGrab(c, q, ''); return {}; },
  },
};
