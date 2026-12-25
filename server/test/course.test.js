// Jumping courses: building with pieces that fit, running them with a real jump, paying, best times, and nobody cheating.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import * as R from '../../public_html/play-online/js/net/course-rules.js';
import { newJump, press, rise } from '../../public_html/play-online/js/net/jump.js';
import { float, seaSpot, BERTHS } from '../../public_html/play-online/js/net/sea-rules.js';

const FRAME = 1 / 60; const { SITES, KINDS, START, READY, GATE, SITE_COST } = R;
// Somebody who runs and jumps exactly like a player in the browser does. `mv` is a direction, `hop` a press of the button.
class Runner {
  constructor(p, t) { this.p = p; this.t = t; this.x = 9; this.z = 1.5; this.j = { ...newJump(), y: 1 }; this.vx = this.vz = 0; this.i = -1; this.hit = false; this.shaky = new Map(); }
  copy() { return Object.assign(Object.create(Runner.prototype), this, { j: { ...this.j }, shaky: new Map(this.shaky) }); }
  step(mx, mz, hop) {
    const was = this.t; this.t += FRAME * 1000; const k = Math.min(1, FRAME * 11); this.vx += (mx * R.SPEED - this.vx) * k; this.vz += (mz * R.SPEED - this.vz) * k; this.x += this.vx * FRAME; this.z += this.vz * FRAME; const on = this.p[this.i]; if (!this.j.up && on?.k === 'slide') { const a = R.slip(on, was); const b = R.slip(on, this.t); this.x += b[0] - a[0]; this.z += b[1] - a[1]; }
    if (hop) press(this.j); const gone = (i) => { const s = this.shaky.get(i); return s !== undefined && this.t - s > R.SHAKE * 1000 && this.t - s < R.GONE * 1000 + R.SHAKE * 1000; }; const what = rise(this.j, FRAME, (y) => R.standOn(this.p, this.x, this.z, y, this.t, gone));
    if (!this.j.up) { this.i = this.j.on.i; if (this.p[this.i]?.k === 'shaky' && !this.shaky.has(this.i)) this.shaky.set(this.i, this.t); } else if (what === 'bounce') this.i = R.standOn(this.p, this.x, this.z, this.j.y + 0.1, this.t)?.i ?? this.i; for (const q of this.p) if (R.barHit(q, this.x, this.z, this.j.y, this.t)) this.hit = true; return what;
  }
  get wet() { return this.j.y < -0.6 || this.hit; }
}
// Finds a way to the next piece: how long to wait, and when to jump. Answers the steps, or nothing.
function leap(r, to) {
  for (let wait = 0; wait < 380; wait += 6) for (const jump of [6, 12, 18, 24, 32, 40, 50, 60, 72, 0]) for (const twice of [0, 1]) {
    const q = r.copy(); const steps = []; let left = 0; let okay = false;
    for (let n = 0; n < wait + 190; n++) { const go = n >= wait; const s = R.spotOf(q.p[to]); const [u, v] = R.slip(q.p[to], q.t + 250); const dx = s.x + u - q.x; const dz = s.z + v - q.z; const d = Math.hypot(dx, dz); const f = go ? Math.min(1, d / 0.5) : 0; const hop = jump > 0 && (n === wait + jump || (twice && n === wait + jump + 47)); const m = [(dx / (d || 1)) * f, (dz / (d || 1)) * f, hop]; steps.push(m); q.step(...m); if (q.wet) break; if (!q.j.up && q.i === to && (++left > 6 || q.p[to].k === 'shaky')) { okay = true; break; } if (KINDS[q.p[to].k].bounce && q.i === to) { okay = true; break; } }
    if (okay) return { q, steps };
  } return null;
}
function runAll(p, t) { let r = new Runner(p, t); const all = []; for (let i = 0; i < p.length; i++) { const l = leap(r, i); if (!l) return { at: i }; all.push(...l.steps); r = l.q; } return { r, all }; }

const town = (names) => { let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); e.r.s.savings += 1000; return e.r; }); return { c, r, sent, wait: (ms) => { t += ms; }, now: () => t, run: (s) => { for (let i = 0; i < s * 4; i++) { t += 250; c.tick(0.25); } }, fx: (id, type) => sent.filter(([i, m]) => i === id && m.t === 'fx' && m.type === type).map(([, m]) => m.data) }; };
const put = (c, r, site, x, z, y) => { const [a, b] = R.toCity(site, x, z); c.move(r.id, [a, b, 0, 0, 0, 1, y]); }; const gate = (c, r, s) => c.move(r.id, [s.x, GATE, 0, 0, 0, 0]);
const EASY = [{ k: 'block', x: 8, z: 5, y: 1.5, r: 0, c: 0 }, { k: 'rest', x: 8, z: 9, y: 2, r: 0, c: 1 }, { k: 'finish', x: 8, z: 14, y: 2, r: 0, c: 2 }];
// Plays a whole course through the city, with a position ten times a second like the browser sends them.
function play(g, r, site, p, o = {}) { const { all, at } = runAll(p, g.now()); assert.ok(all, `stuck at piece ${at}`); const q = new Runner(p, g.now()); let n = 0; let t0 = 0; for (const s of all) { q.step(...s); if (!t0 && q.i !== -1) t0 = g.now(); g.wait(FRAME * 1000); if (n++ % 6 === 0) put(g.c, r, site, q.x, q.z, Math.max(0, q.j.y)); } put(g.c, r, site, q.x, q.z, q.j.y); return g.c.act(r.id, 'courseFinish', [o.ms ?? null]); }

test('pieces fit in the place and do not run into each other', () => {
  const b = { k: 'block', x: 8, z: 5, y: 1, r: 0, c: 0 }; assert.ok(R.fits([], b)); assert.ok(!R.fits([], { ...b, z: 2 }), 'on the start'); assert.ok(!R.fits([], { ...b, x: 17 })); assert.ok(!R.fits([b], { ...b, x: 9, y: 2 })); assert.ok(R.fits([b], { ...b, y: 4 })); assert.ok(!R.fits([], { ...b, k: 'slide', x: 1 }), 'it needs room to slide'); assert.ok(R.fits([], { ...b, k: 'slide', x: 1, r: 1, z: 6 }));
  assert.equal(R.saneCourse(READY).length, READY.length); assert.equal(R.saneCourse([{ ...b, y: 1.2 }]), null); assert.equal(R.saneCourse([{ ...b, k: 'constructor' }]), null); assert.equal(R.saneCourse('x'), null); assert.equal(R.saneCourse([null]), null); assert.equal(R.saneCourse(Array(31).fill(b)), null); assert.equal(R.saneCourse([{ ...EASY[2] }, { ...EASY[2], x: 1 }]), null, 'one finish'); assert.deepEqual(Object.keys(R.saneCourse([{ ...b, extra: 1 }])[0]), ['k', 'x', 'z', 'y', 'r', 'c']);
});
test('a new piece always lands one jump further, until the place is full', () => {
  for (const kinds of [Object.keys(KINDS), ['block', 'step', 'beam'], ['slide', 'spin', 'bounce']]) { const p = []; for (let i = 0; i < 16; i++) { const q = R.nextSpot(p, kinds[i % kinds.length]); if (!q || (KINDS[q.k].once && p.some((o) => o.k === q.k))) continue; assert.ok(R.fits(p, q)); p.push(q); } assert.ok(p.length >= 8, `${p.length}`); assert.ok(R.reach(p).size >= p.length - 2, `${R.reach(p).size} of ${p.length}`); }
});
test('the hint knows what is too far and too high', () => { const p = structuredClone(EASY); assert.equal(R.reach(p).size, 3); p[2].z = 24; assert.ok(!R.reach(p).has(2)); p[2].z = 14; p[2].y = 4; assert.ok(!R.reach(p).has(2)); p[1].k = 'bounce'; assert.ok(R.reach(p).has(2)); });
test('the ready-made course can be done, from any moment you start', () => { assert.equal(R.reach(READY).size, READY.length); for (const t of [0, 1300, 3100, 4700]) { const g = runAll(READY, 1.7e12 + t); assert.ok(g.all, `stuck at piece ${g.at}`); } });
test('boats, fish and bottles stay away from the courses', () => { for (let i = 0; i < 400; i++) { const s = seaSpot(); assert.ok(s.x < R.ZONE.x0 || s.x > R.ZONE.x1 || s.z > R.ZONE.z); const p = { x: Math.random() * 260 - 130, z: 40 + Math.random() * 60 }; float(p); float(p); assert.ok(p.x <= R.ZONE.x0 || p.x >= R.ZONE.x1 || p.z >= R.ZONE.z, JSON.stringify(p)); } for (const [x, z] of BERTHS) { const p = { x, z }; float(p, 1); assert.ok(Math.hypot(p.x - x, p.z - z) < 0.1); } });

test('renting, building, proving, and only then others can pay', () => {
  const g = town(['Ana', 'Ben']); const { c, r: [a, b] } = g; const s = SITES[1]; const act = (r, ...x) => c.act(r.id, x[0], x.slice(1)); assert.ok(act(a, 'courseRent', 'city').err); assert.ok(act(a, 'courseRent', 'toString').err); const card = a.s.savings; assert.ok(!act(a, 'courseRent', s.id).err); assert.equal(a.s.savings, card - SITE_COST); assert.ok(act(b, 'courseRent', s.id).err); assert.ok(act(a, 'courseRent', SITES[2].id).err, 'one each');
  assert.ok(act(a, 'courseSave', EASY).err, 'not building'); assert.ok(act(a, 'courseBuild', true).err, 'too far away'); gate(c, a, s); gate(c, b, s); assert.ok(!act(a, 'courseBuild', true).err); assert.ok(act(a, 'courseSave', [{ ...EASY[0], x: 99 }]).err); assert.ok(!act(a, 'courseSave', EASY).err); assert.ok(act(a, 'courseStart', s.id).err, 'still building'); act(a, 'courseBuild', false); assert.ok(act(b, 'courseStart', s.id, 5).err, 'not proven'); assert.ok(act(a, 'courseOpen', true).err);
  assert.ok(!act(a, 'courseStart', s.id).err); const x = play(g, a, s, EASY); assert.ok(!x.err, x.err); assert.ok(x.opened && x.ms > 1000 && x.ms < 9000, JSON.stringify(x)); assert.equal(x.tickets, 0); act(a, 'courseLeave');
  assert.ok(act(a, 'coursePrice', 501).err); assert.ok(act(a, 'coursePrice', 'x').err); assert.ok(!act(a, 'coursePrice', 40).err); assert.ok(act(b, 'courseStart', s.id, 5).err, 'the price they saw has changed'); const [ca, cb] = [a.s.savings, b.s.savings]; gate(c, b, s); assert.ok(!act(b, 'courseStart', s.id, 40).err); assert.equal(b.s.savings, cb - 40); assert.equal(a.s.savings, ca + 40); assert.equal(c.feeds().course.list[s.id].today, 40);
  assert.ok(act(a, 'courseBuild', true).err, 'somebody is on it'); assert.ok(act(a, 'courseEnd').err); const y = play(g, b, s, EASY); assert.ok(!y.err, y.err); assert.ok(y.tickets >= 3); act(b, 'courseAgain'); const z = play(g, b, s, EASY); assert.ok(!z.err); assert.ok(z.tickets === 0 || z.record, 'once a day'); assert.equal(b.s.savings, cb - 40, 'you pay once'); act(b, 'courseLeave');
  gate(c, a, s); act(a, 'courseBuild', true); act(a, 'courseSave', EASY.map((q) => ({ ...q, c: 5 }))); assert.ok(c.courses[s.id].open, 'a colour changes nothing'); act(a, 'courseSave', EASY.slice(0, 2)); assert.ok(!c.courses[s.id].open && !c.courses[s.id].proven); assert.deepEqual(c.courses[s.id].times, {}); act(a, 'courseBuild', false); const before = a.s.savings; assert.ok(!act(a, 'courseEnd').err); assert.equal(a.s.savings, before + SITE_COST / 2); assert.ok(!c.courses[s.id]);
});
test('flying, teleporting and walking to the finish do not count', () => {
  const { c, r: [a], wait } = town(['Ana']); const s = SITES[0]; const act = (...x) => c.act(a.id, x[0], x.slice(1)); const go = () => { gate(c, a, s); assert.ok(!act('courseStart', 'city', 0).err); put(c, a, s, 9, 1.5, 1); wait(100); }; go(); put(c, a, s, 2.5, 9.5, 7.5); wait(100); put(c, a, s, 2.5, 9.5, 7.5); assert.ok(act('courseFinish', 100).err);
  act('courseAgain'); put(c, a, s, 9, 1.5, 1); for (let i = 0; i < 60; i++) { wait(100); put(c, a, s, 9 - i * 0.11, 1.5 + i * 0.14, 12); } put(c, a, s, 2.5, 9.5, 7.5); assert.ok(act('courseFinish', 5000).err, 'six seconds in the air'); act('courseLeave'); assert.ok(act('courseFinish', 1).err); assert.ok(act('courseFall').err);
  go(); wait(100); put(c, a, s, 9, 6, 1.5); wait(400); put(c, a, s, 10, 10, 2); act('courseFall'); wait(300); put(c, a, s, 2.5, 9.5, 7.5); wait(4100); put(c, a, s, 2.5, 9.5, 7.5); assert.ok(act('courseFinish', 1000).err, 'after a fall you start where you should');
});
test('best times, the run that others see, and saving it all', () => {
  const g = town(['Ana', 'Ben']); const { c, r: [a, b] } = g; const s = SITES[0]; gate(c, a, s); c.act(a.id, 'courseStart', ['city', 0]); assert.ok(c.act(a.id, 'courseTrack', ['city']).err); const x = play(g, a, s, READY); assert.ok(!x.err, x.err); assert.equal(x.place, 1); const { track, phase } = c.act(b.id, 'courseTrack', ['city']); assert.ok(track.length > 200 && track.length % 4 === 0 && phase >= 0 && phase < R.CYCLE); const end = R.along(track, 1e9); assert.ok(Math.abs(end.x - 2.5) < 2 && Math.abs(end.y - 7.5) < 0.6); assert.ok(R.along(track, 0).z < 6);
  const again = new City(JSON.parse(JSON.stringify(c.pack())), {}); assert.equal(again.courses.city.track.length, track.length); assert.equal(again.feeds().course.list.city.best[0][1], 'Ana'); c.putOut(a); assert.equal(c.feeds().course.list.city.best.length, 0);
});
test('townspeople come, pay a fair price, and stay away from a greedy one', () => {
  const visits = (price) => { const g = town(['Ana']); const { c, r: [a] } = g; const s = SITES[1]; c.act(a.id, 'courseRent', [s.id]); gate(c, a, s); c.act(a.id, 'courseBuild', [true]); c.act(a.id, 'courseSave', [EASY]); c.act(a.id, 'courseBuild', [false]); c.act(a.id, 'courseStart', [s.id]); assert.ok(!play(g, a, s, EASY).err); c.act(a.id, 'courseLeave', []); c.act(a.id, 'coursePrice', [price]); const was = a.s.savings; for (let d = 0; d < 6; d++) { c.day++; g.run(480); } return { n: g.fx(a.id, 'coursePaid').length, made: a.s.savings - was, guests: c.guests }; };
  const low = visits(3); const high = visits(500); assert.ok(low.n > 5 && low.n <= 6 * R.GUESTS_DAY, `${low.n}`); assert.equal(high.n, 0);
});
test('somebody who leaves or is removed does not block a course', () => { const { c, r: [a, b] } = town(['Ana', 'Ben']); const s = SITES[1]; c.act(a.id, 'courseRent', [s.id]); gate(c, a, s); c.act(a.id, 'courseBuild', [true]); assert.ok(c.feeds().course.list[s.id].build); c.leave(a.id); assert.ok(!c.feeds().course.list[s.id].build); c.putOut(a); assert.ok(!c.courses[s.id]); assert.ok(!c.act(b.id, 'courseRent', [s.id]).err); });
