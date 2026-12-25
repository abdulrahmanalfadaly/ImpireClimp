// Hide and seek: who plays, taking turns, looking and hiding, points, and that it never gets stuck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { control, view } from '../control.js';
import { winTickets } from '../../public_html/play-online/js/net/park-rules.js';
import { RING, AREA, SPOTS, REAL, THINGS, LEAST, KINDS, HIDE_WAIT, HIDE_TIME, SEEK_TIME, SHOW_TIME, ROUNDS, PTS, inArea, layThings, seekersFor } from '../../public_html/play-online/js/net/hide-rules.js';

const OWNER = { owner: true, dash: true, can: [], name: 'Owner' };
const town = (names, events = false) => { let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t, events }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; }); return { c, r, sent, run: (s) => { for (let i = 0; i < s * 4; i++) { t += 250; c.tick(0.25); } }, fx: (id, type) => sent.filter(([i, m]) => i === id && m.t === 'fx' && m.type === type).map(([, m]) => m.data) }; };
const put = (c, r, x, z, m = 0) => c.move(r.id, [x, z, 0, 0, m, 1]); const start = (c) => assert.ok(!control(c, OWNER, 'hide').err);
const inside = (names) => { const g = town(names); start(g.c); for (const r of g.r) put(g.c, r, RING.x, RING.z); g.run(HIDE_WAIT + 0.5); return g; };
const find = (c, s, x, z) => { put(c, s, x, z); return c.act(s.id, 'hideLook', [x, z]); };

test('things get places where nothing is in the way', () => {
  assert.ok(SPOTS.length > THINGS + LEAST + 30, String(SPOTS.length)); for (let i = 0; i < 50; i++) { const { bots, things } = layThings(3); assert.equal(bots.length, 3); assert.equal(things.length, THINGS); const all = [...bots, ...things]; for (const q of all) { assert.ok(inArea(q.x, q.z)); assert.ok(q.kind in KINDS); } for (let a = 0; a < all.length; a++) for (let b = 0; b < a; b++) assert.ok(Math.hypot(all[a].x - all[b].x, all[a].z - all[b].z) > 1.9); }
  for (const [kind, x, z] of REAL) { assert.ok(kind in KINDS && inArea(x, z)); assert.ok(SPOTS.every(([a, b]) => Math.hypot(a - x, b - z) > 2)); } assert.equal(seekersFor(2), 1); assert.equal(seekersFor(5), 1); assert.equal(seekersFor(8), 2);
});
test('the announcement brings people to the ring, and only who stands there plays', () => {
  const { c, r: [a, b, d], sent, run } = town(['Ana', 'Ben', 'Dan']); start(c); assert.ok(control(c, OWNER, 'hide').err); const n = sent.map(([, m]) => m).find((m) => m.t === 'news' && /Hide and seek/.test(m.text)) || c.feed.at(-1); assert.match(n.text, /gold ring/); put(c, a, RING.x, RING.z); put(c, b, RING.x + 5, RING.z); put(c, d, RING.x, RING.z + 9); run(HIDE_WAIT + 0.5);
  assert.deepEqual([...c.hide.ids].sort(), [a.id, b.id].sort()); assert.equal(c.hide.rounds, 2); assert.equal(c.profile(a).ride, null); assert.equal(Object.keys(c.hide.kinds).length + c.hide.bots.length, LEAST);
  assert.deepEqual(view(c, OWNER, 'events').now.map((x) => x.name), ['Hide and seek']); assert.ok(!control(c, OWNER, 'end', ['hide']).err); assert.equal(c.hide, null);
});
test('nobody in the ring means no game', () => { const { c, run } = town(['Ana']); start(c); run(HIDE_WAIT + 1); assert.equal(c.hide, null); });
test('a whole game with two: both look once, and points become tickets', () => {
  const { c, r, run, fx } = inside(['Ana', 'Ben']); const by = (id) => r.find((q) => q.id === id); const looked = [];
  for (let n = 1; n <= 2; n++) {
    const h = c.hide; assert.equal(h.phase, 'hide'); assert.equal(h.round, n); const s = by(h.seekers[0]); looked.push(s.id); const o = r.find((q) => q !== s); assert.ok(!c.act(o.id, 'hideAs', ['bin']).err); assert.ok(c.act(o.id, 'hideAs', ['tower']).err); assert.ok(c.act(o.id, 'hideAs', ['constructor']).err); assert.ok(c.act(s.id, 'hideAs', ['bin']).err); assert.ok(find(c, s, o.x || 0, -80).err, 'not while they hide'); put(c, o, 20, -71); run(HIDE_TIME + 0.5); assert.equal(h.phase, 'seek'); assert.ok(c.act(o.id, 'hideAs', ['bush']).err); assert.ok(c.act(o.id, 'hideLook', [20, -71]).err);
    const free = SPOTS.find(([x, z]) => Math.hypot(x - 20, z + 71) > 6 && h.bots.every((b) => Math.hypot(b.x - x, b.z - z) > 3)); assert.ok(find(c, s, ...free).miss); assert.ok(find(c, s, 20, -71).err, 'a wrong guess makes you wait'); run(3); put(c, s, -20, -71); assert.ok(c.act(s.id, 'hideLook', [20, -71]).err, 'too far'); assert.ok(c.act(s.id, 'hideLook', ['x', null]).err);
    if (n === 1) { assert.equal(find(c, s, 20.8, -70.6).found, o.s.player.name); assert.ok(h.seekers.includes(o.id), 'whoever is found helps'); run(1); for (const b of h.bots) { assert.equal(find(c, o, b.x, b.z).found, b.name); run(1); } assert.equal(h.phase, 'show'); assert.equal(h.score[s.id], PTS.find); assert.equal(h.score[o.id], 2 * PTS.find); } else {
      assert.ok(!c.act(o.id, 'hideGiggle').point); assert.ok(c.act(o.id, 'hideGiggle').err); run(7); put(c, s, 12, -71); const was = h.score[o.id]; assert.ok(c.act(o.id, 'hideGiggle').point); assert.equal(h.score[o.id], was + PTS.giggle); run(SEEK_TIME - 9); assert.equal(h.phase, 'show'); assert.equal(h.score[o.id], PTS.find + 7 + PTS.giggle + PTS.last); }
    run(SHOW_TIME + 0.5);
  }
  assert.equal(new Set(looked).size, 2); assert.equal(c.hide, null); const [x, y] = r.map((q) => fx(q.id, 'hideEnd')[0]).sort((p, q) => p.place - q.place); assert.deepEqual([x.place, y.place, x.tickets, y.tickets], [1, 2, winTickets(1, 2), winTickets(2, 2)]); assert.ok(r.every((q) => q.s.tickets > 0));
});
test('one person alone looks for townspeople', () => { const { c, r: [a], run, fx } = inside(['Ana']); const h = c.hide; assert.deepEqual(h.seekers, [a.id]); assert.equal(h.bots.length, LEAST); run(HIDE_TIME + 0.5); for (const b of h.bots) { assert.ok(find(c, a, b.x, b.z).found); run(1); } run(SHOW_TIME + 1); assert.equal(c.hide, null); assert.equal(fx(a.id, 'hideEnd')[0].tickets, 8); });
test('many players: more of them look, and at most a few rounds', () => { const { c, run, fx, r } = inside(Array.from({ length: 9 }, (_, i) => `Pat${i}`)); const h = c.hide; assert.equal(h.seekers.length, 2); assert.equal(h.bots.length, 0); assert.equal(h.rounds, ROUNDS); const first = new Set(); for (let i = 0; i < ROUNDS; i++) { h.first.forEach((id) => first.add(id)); run(HIDE_TIME + SEEK_TIME + SHOW_TIME + 0.75); } assert.equal(first.size, 2 * ROUNDS, 'nobody looks twice before the others'); assert.equal(c.hide, null); assert.equal(fx(r[0].id, 'hideEnd').length, 1); });
test('leaving never leaves it stuck', () => {
  { const { c, r, run } = inside(['Ana', 'Ben', 'Dan']); const s = c.hide.seekers[0]; c.leave(s); assert.equal(c.hide.phase, 'show'); run(SHOW_TIME + 0.5); assert.equal(c.hide.round, 2); for (const q of r) if (q.id !== s) c.act(q.id, 'hideLeave'); assert.equal(c.hide, null); }
  { const { c, r, run } = inside(['Ana', 'Ben']); const o = r.find((q) => !c.hide.seekers.includes(q.id)); run(HIDE_TIME + 1); put(c, o, 0, 18); run(0.5); assert.deepEqual(c.hide.ids, c.hide.seekers); assert.equal(c.profile(o).ride, o.s.ride); run(400); assert.equal(c.hide, null); }
});
test('people who are in the middle of something are not pulled in', () => { const { c, r: [a, b, d], run } = town(['Ana', 'Ben', 'Dan']); start(c); put(c, a, RING.x, RING.z); put(c, b, RING.x, RING.z, 3); c.move(d.id, [RING.x, RING.z, 0, 0, 0, 2]); run(HIDE_WAIT + 0.5); assert.deepEqual(c.hide.ids, [a.id]); });
test('townspeople change places, but never next to somebody who looks', () => { const { c, r: [a], run } = inside(['Ana']); const h = c.hide; const was = h.bots.map((b) => [b.x, b.z]); put(c, a, h.bots[0].x, h.bots[0].z); run(HIDE_TIME + 60); assert.deepEqual([h.bots[0].x, h.bots[0].z], was[0]); assert.ok(h.bots.some((b, i) => b.x !== was[i][0]) || h.bots.slice(1).every((b) => Math.hypot(b.x - h.bots[0].x, b.z - h.bots[0].z) < 10)); for (const b of h.bots) assert.ok(inArea(b.x, b.z)); });
test('it starts by itself when two people play, and the dashboard can switch that off', () => {
  { const { c, run } = town(['Ana'], true); run(700); assert.equal(c.hide, null); } { const { c, run } = town(['Ana', 'Ben'], true); assert.ok(!control(c, OWNER, 'rule', ['hide', false]).err); run(700); assert.equal(c.hide, null); control(c, OWNER, 'rule', ['hide', true]); let on = false; for (let i = 0; i < 700 && !on; i++) { run(1); on = !!c.hide; } assert.ok(on); run(HIDE_WAIT + 1); assert.equal(c.hide, null); assert.ok(c.nextHide > 800); }
});
