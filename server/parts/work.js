// Work Town: the companies where people work as a team, and what a shift pays. The boss works there, and whoever is hired.
import { no, has, near } from '../tools.js';
import { nameOf } from '../../public_html/play-online/js/net/rules.js';
import { JOBS, YARDS, STATIONS, SHIFT, TEAM, boardAt, openShift, runShift, use, rate, shareOf, teamBonus } from '../../public_html/play-online/js/net/work-rules.js';
import { takeShift, giveBack, shiftPay, shiftDone } from './companies.js';

const seen = (c) => { c.fresh.work = true; }; const of = (c, id) => Object.values(c.yards).find((s) => s.ids.includes(id));
function quit(c, id) { const s = of(c, id); if (!s) return; s.ids = s.ids.filter((x) => x !== id); if (s.phase === 'wait') giveBack(c, s.job, s.hire[id]); delete s.hire[id]; delete s.hold[id]; if (!s.ids.length) delete c.yards[s.job]; seen(c); }
function close(c, s) {
  const { goal, q, stars } = rate(s); const n = s.ids.length; const names = s.ids.map((id) => c.people[id].s.player.name); const best = s.good > (c.workBest[s.job]?.n || 0) && stars > 0; if (best) c.workBest[s.job] = { n: s.good, by: names }; const j = JOBS[s.job];
  for (const id of s.ids) { const r = c.people[id]; const share = shareOf(s, id); const pay = share ? shiftPay(c, r, s.job, s.hire[id], q, { team: share * (1 + teamBonus(n)), more: c.boost('work') }) : 0; r.s.jobs.used[s.job] = (r.s.jobs.used[s.job] || 0) + 1; if (pay) { shiftDone(c, r, s.job, s.hire[id], stars); c.did(r, 'shift'); r.earn(pay, 'jobs'); r.s.jobs.done++; r.count('jobs'); if (stars === 3) r.count('jobstar'); r.gainXp(6 + stars * 9); r.changed(); c.push(r); c.dirty = true; } c.send(id, { t: 'fx', type: 'workEnd', data: { job: s.job, good: s.good, bad: s.bad, goal, stars, n, pay, best, bonus: Math.round(teamBonus(n) * 100), list: s.ids.map((i, k) => [names[k], s.pts[i] || 0]).sort((a, b) => b[1] - a[1]) } }); }
  if (best && s.good > 3) c.news('trophy', `New record in the ${j.name}: ${s.good} ${j.things} by ${names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ')}`); delete c.yards[s.job]; seen(c);
}

export default {
  name: 'work',
  load(c, d) { c.yards = {}; c.workBest = {}; for (const k in JOBS) { const b = d?.best?.[k]; if (b && Number.isFinite(b.n) && Array.isArray(b.by)) c.workBest[k] = { n: b.n, by: b.by.map(String).slice(0, TEAM) }; } },
  pack(c) { return { best: c.workBest }; },
  feed(c) { return { now: c.now(), best: c.workBest, on: c.yards, names: Object.fromEntries(Object.values(c.yards).flatMap((s) => s.ids.map((id) => [id, c.people[id].s.player.name]))) }; },
  tick(c) {
    const t = c.now(); for (const s of Object.values(c.yards)) {
      for (const id of [...s.ids]) { const p = c.on.get(id)?.pos; const y = YARDS[s.job]; if (!p || Math.hypot(p.x - y.x, p.z - y.z) > 34) quit(c, id); } if (!c.yards[s.job]) continue; s.most = Math.max(s.most, s.ids.length);
      if (t >= s.until) { if (s.phase === 'go') { close(c, s); continue; } s.phase = 'go'; s.until = t + SHIFT * 1000; seen(c); } if (s.phase === 'go' && runShift(s, t)) seen(c);
    }
  },
  leave(c, r) { quit(c, r.id); },
  quiet: ['workUse', 'workLeave'],
  actions: {
    workJoin(c, r, job) {
      if (!has(JOBS, job)) return no('There is no such job.'); if (!near(c, r, ...boardAt(job), 14)) return no('Come to the building first.'); const now = of(c, r.id); if (now) return now.job === job ? {} : no('Finish your other shift first.'); let s = c.yards[job]; if (s && s.ids.length >= TEAM) return no('This team is full. Start the next shift with them.'); if (s?.phase === 'go' && s.until - c.now() < 15000) return no('This shift is almost over. Start the next one with them.');
      const x = takeShift(c, r, job); if (x.err) return x; if (!s) { s = c.yards[job] = openShift(job, c.now()); s.hire = {}; c.news('job', `${r.s.player.name} is starting a shift in the ${nameOf(job, c.shops[job]).replace(/^The /, '')}`, r.id, boardAt(job)); } s.hire[r.id] = x.hire; s.ids.push(r.id); s.pts[r.id] = 0; seen(c); return {};
    },
    workLeave(c, r) { quit(c, r.id); return {}; },
    workUse(c, r, st) { const s = of(c, r.id); if (s?.phase !== 'go') return no('No shift'); const q = STATIONS[s.job].find((x) => x.id === st); if (!q || !near(c, r, q.x, q.z, 3.2)) return no('Too far'); const t = c.now(); if (t - (r.tmp?.used || 0) < 180) return no('Slow down'); const u = use(s, r.id, st, t, true); if (!u) return no('Nothing to do'); r.tmp.used = t; seen(c); return {}; },
  },
};
