// The show in Skyline Studio: the songs can be played, hits are judged fairly, and a shift there is paid like any other.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { SONGS, LANES, PERFECT, GOOD, SLIP, chart, judge, meant, quality, times, points, pitch } from '../../public_html/play-online/js/show-rules.js';
import { BIZ } from '../../public_html/play-online/js/data.js';
import { DESKS } from '../../public_html/play-online/js/net/company-rules.js';

const play = (song, tap) => { const c = chart(song); let slips = 0; const hit = (lane, t) => { const n = meant(c.notes, t, lane); const h = n ? judge(n.t - t) : 0; if (h) { n.hit = h; if (n.hold) n.held = 1; } else if (!n) slips++; }; tap(c, hit); return quality(c.notes, slips); };

test('every song is a playable minute', () => {
  assert.equal(new Set(SONGS.map((s) => s.id)).size, SONGS.length);
  for (const s of SONGS) {
    assert.ok(s.bars.every((b) => /^[0-3a-f.-]{8}$/.test(b)), s.id); assert.ok([s.kick, s.snare].every((d) => d.length === 8)); const { notes, end, step } = chart(s); assert.ok(end >= 44 && end <= 58, `${s.id} takes ${end}`); assert.ok(notes.length > 60 && notes.length < 110, `${s.id} has ${notes.length} notes`);
    assert.ok(notes[0].t >= 1.9, 'time to see the first note coming'); assert.deepEqual([...new Set(notes.map((n) => n.lane))].sort(), [0, 1, 2, 3]);
    for (let i = 1; i < notes.length; i++) { const [a, b] = [notes[i - 1], notes[i]]; assert.ok(b.t >= a.t); if (a.lane === b.lane) assert.ok(b.t - a.t > 2 * GOOD || b.t - a.t >= step * 0.99); if (a.t !== b.t) { assert.ok(b.t - a.t > 0.2, 'never faster than a thumb'); assert.ok(a.t + a.hold < b.t, 'a long note ends before the next one'); } } assert.ok(notes.at(-1).t + notes.at(-1).hold <= end);
    for (const c of s.chords) for (let l = 1; l < LANES; l++) assert.ok(pitch(c, l) > pitch(c, l - 1), 'lanes go from low to high');
  }
});
test('hits are judged by how close they are', () => {
  assert.deepEqual([0, PERFECT, -PERFECT, 0.1, -GOOD, 0.16, -0.2].map(judge), [2, 2, 2, 1, 1, 0, 0]); const n = [{ t: 1, lane: 0 }, { t: 1.3, lane: 0 }, { t: 1.3, lane: 2 }]; assert.equal(meant(n, 1.05, 0), n[0]); assert.equal(meant(n, 1.2, 0), n[1]); assert.equal(meant(n, 1.3, 2), n[2]); assert.equal(meant(n, 1.3, 1), null); assert.equal(meant(n, 0.6, 0), null); n[0].hit = 2; assert.equal(meant(n, 1.02, 0), n[1]);
  assert.deepEqual([0, 9, 10, 29, 30, 200].map(times), [1, 1, 2, 3, 4, 4]); assert.equal(points(2, 0), 100); assert.equal(points(1, 30), 240);
});
test('stars: perfect play gets all, decent play two, and hammering on everything gets nothing', () => {
  for (const s of SONGS) {
    assert.equal(play(s, (c, hit) => c.notes.forEach((n) => hit(n.lane, n.t + 0.03))), 1); assert.equal(play(s, () => {}), 0);
    const good = play(s, (c, hit) => c.notes.forEach((n, i) => { if (i % 6) hit(n.lane, n.t + (i % 2 ? 0.05 : 0.11)); })); assert.ok(good > 0.6 && good < 0.85, `${s.id} ${good}`); const half = play(s, (c, hit) => c.notes.slice(0, c.notes.length / 2).forEach((n) => hit(n.lane, n.t))); assert.ok(half > 0.35 && half < 0.6, 'stopping early counts what was played');
    for (const every of [0.1, 0.2, 0.3]) assert.ok(play(s, (c, hit) => { for (let t = 2; t < c.end; t += every) for (let l = 0; l < LANES; l++) hit(l, t); }) < 0.2, `${s.id} hammering`);
  } assert.equal(quality([], 0), 0); assert.ok(SLIP > 0);
});
test('a show is a paid shift in the studio', () => {
  assert.equal(BIZ.studio.job, 'show'); assert.ok(DESKS.includes('studio')); let t = 1.7e12; const c = new City(null, { now: () => t, send() {}, events: false }); const [a, b] = ['Ana', 'Ben'].map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; });
  a.s.savings = 3e6; const bought = c.act(a.id, 'buyCompany', ['studio']); assert.ok(!bought.err, bought.err); assert.ok(!c.act(a.id, 'startJob', ['studio']).err); assert.ok(c.act(a.id, 'finishJob', ['studio', { q: 1, score: 9000 }]).err, 'too quick'); assert.ok(!c.act(a.id, 'startJob', ['studio']).err); t += 52000; const cash = a.funds(); const out = c.act(a.id, 'finishJob', ['studio', { q: 0.9, score: 12345, bonus: 0 }]); assert.ok(!out.err, out.err); assert.equal(out.stars, 3); assert.equal(out.score, 12345); assert.ok(out.pay > 0 && a.funds() > cash); assert.ok(c.act(b.id, 'startJob', ['studio']).err, 'nobody hired Ben');
});
