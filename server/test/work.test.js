// Work Town: one person can reach the goal, a team does more, nobody gets stuck, and only people who work are paid.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { JOBS, STATIONS, SHIFT, boardAt, openShift, runShift, nextFor, use, rate, REACH } from '../../public_html/play-online/js/net/work-rules.js';

const ok = (x) => { assert.ok(!x.err, x.err); return x; };
// Plays a whole shift with people who follow the hints on the screen, at walking speed, with a short stop at every station.
function play(job, n, { slow = 0.45 } = {}) {
  let t = 1e12; const s = openShift(job, t); s.phase = 'go'; s.most = n; const p = Array.from({ length: n }, (_, i) => { s.ids.push(`p${i}`); s.pts[`p${i}`] = 0; return { id: `p${i}`, x: boardAt(job)[0] + i, z: boardAt(job)[1], wait: 0 }; }); let idle = 0; let worst = 0;
  for (let k = 0; k < SHIFT * 10; k++) { t += 100; runShift(s, t); let any = false; for (const q of p) { const a = nextFor(s, q.id, t, q.x, q.z); if (!a) continue; any = true; if (a.d < REACH) { q.wait += 0.1; if (q.wait >= slow) { use(s, q.id, a.id, t, true); q.wait = 0; } } else { const m = Math.min(a.d, 0.6); q.x += ((a.x - q.x) / a.d) * m; q.z += ((a.z - q.z) / a.d) * m; q.wait = 0; } } idle = any ? 0 : idle + 0.1; worst = Math.max(worst, idle); }
  return { s, worst, ...rate(s) };
}
const mean = (job, n, o) => { const l = Array.from({ length: 12 }, () => play(job, n, o)); return { good: l.reduce((a, x) => a + x.good, 0) || l.reduce((a, x) => a + x.s.good, 0) / 12, q: l.reduce((a, x) => a + x.q, 0) / 12, bad: l.reduce((a, x) => a + x.s.bad, 0) / 12, worst: Math.max(...l.map((x) => x.worst)) }; };
for (const job in JOBS) test(`${job}: the goal can be reached, and nobody gets stuck`, (q) => {
  const one = mean(job, 1); const three = mean(job, 3); const lazy = mean(job, 1, { slow: 2.2 }); q.diagnostic(`${job} alone ${one.good.toFixed(1)} (${one.q.toFixed(2)}, bad ${one.bad.toFixed(1)}), three ${three.good.toFixed(1)} (${three.q.toFixed(2)}), slow ${lazy.good.toFixed(1)} (${lazy.q.toFixed(2)}), idle ${one.worst.toFixed(1)}`);
  assert.ok(one.q > 0.75, `alone ${one.q}`); assert.ok(three.q > 0.75, `three ${three.q}`); assert.ok(three.good > one.good * 1.5, 'a team does more'); assert.ok(lazy.q < 0.8, `slow ${lazy.q}`); assert.ok(one.worst < 9, `idle ${one.worst}`);
});
test('stations stand apart, so you never use two at once', () => { for (const job in STATIONS) for (const a of STATIONS[job]) for (const b of STATIONS[job]) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > REACH * 2 - 0.35, `${job} ${a.id} ${b.id}`); });
test('a shift in the city pays the people who worked', () => {
  let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const [a, b, d] = ['Ana', 'Ben', 'Dan'].map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; }); const go = (r, x, z) => c.move(r.id, [x, z, 0, 0, 0]); const run = (n) => { for (let i = 0; i < n * 10; i++) { t += 100; c.tick(0.1); } };
  assert.ok(c.act(a.id, 'workJoin', ['constructor']).err); for (const r of [a, b, d]) go(r, ...boardAt('toys')); assert.match(c.act(a.id, 'workJoin', ['toys']).err, /owns/); d.s.savings = 1e5; ok(c.act(d.id, 'buyCompany', ['toys'])); assert.match(c.act(a.id, 'workJoin', ['toys']).err, /hiring/); ok(c.act(d.id, 'setHelp', ['toys', 1, 3])); go(a, 0, 0); assert.ok(c.act(a.id, 'workJoin', ['toys']).err, 'too far'); for (const r of [a, b, d]) go(r, ...boardAt('toys')); for (const r of [a, b]) assert.ok(!c.act(r.id, 'workJoin', ['toys']).err); assert.ok(c.act(a.id, 'workUse', ['box']).err); run(10.2); assert.equal(c.yards.toys.phase, 'go'); assert.ok(!c.act(d.id, 'workJoin', ['toys']).err); go(d, 0, 0); run(0.2); assert.ok(!c.yards.toys.ids.includes(d.id)); assert.ok(c.act(a.id, 'workUse', ['truck']).err);
  const cash = [a.s.savings, b.s.savings]; for (let i = 0; i < 180; i++) { const s = c.yards.toys; if (!s) break; const p = c.on.get(a.id).pos; const q = nextFor(s, a.id, t, p.x, p.z); if (q) { go(a, q.x, q.z); assert.ok(!c.act(a.id, 'workUse', [q.id]).err); } run(0.5); } run(30); assert.ok(!c.yards.toys); const end = sent.filter(([i, m]) => i === a.id && m.type === 'workEnd').map(([, m]) => m.data)[0]; assert.ok(end.pay > 0 && end.good > 5); assert.ok(a.s.savings >= cash[0] + end.pay - 0.01); assert.equal(b.s.savings, cash[1]); assert.equal(c.workBest.toys.n, end.good); const e = new City(JSON.parse(JSON.stringify(c.pack()))); assert.equal(e.workBest.toys.n, end.good);
});
test('leaving and going offline ends an empty shift', () => { const c = new City(null, {}); const { r } = c.enter({ code: c.code, name: 'Ana', look: {} }); c.connect(r); r.s.savings = 25000; ok(c.act(r.id, 'buyCompany', ['farm'])); c.move(r.id, [...boardAt('farm'), 0, 0, 0]); c.act(r.id, 'workJoin', ['farm']); assert.ok(c.yards.farm); c.leave(r.id); assert.ok(!c.yards.farm); });
