// A fire in the city: where it burns, putting it out alone and together, the crew, the pay, and that it never gets stuck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { control, view } from '../control.js';
import { openFire } from '../parts/fire.js';
import { JOB_PAY } from '../../public_html/play-online/js/content.js';
import { BIZ_ORDER } from '../../public_html/play-online/js/data.js';
import { onRoad, BOUNDS } from '../../public_html/play-online/js/net/land.js';
import { PLACES, HYDRANTS, SLOTS, START, HOT, ALONE, HELPED, CREW, AREA, BUCKET, REACH, REWARD, THROW_WAIT, placeAt, tapsOf, spotsOf, shareFor } from '../../public_html/play-online/js/net/fire-rules.js';

const OWNER = { owner: true, dash: true, can: [], name: 'Owner' };
const town = (names, events = false) => { let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t, events }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; }); return { c, r, sent, run: (s) => { for (let i = 0; i < Math.round(s * 10); i++) { t += 100; c.tick(0.1); } }, fx: (id, type) => sent.filter(([i, m]) => i === id && m.t === 'fx' && m.type === type).map(([, m]) => m.data), news: () => sent.filter(([, m]) => m.t === 'news').map(([, m]) => m) }; };
const put = (c, r, [x, z], m = 0) => c.move(r.id, [x, z, 0, 0, m, 1]);
const sum = (c) => c.fire.flames.reduce((a, n) => a + n, 0);
const fill = (c, r, i = tapsOf(c.fire.place)[0]) => { put(c, r, HYDRANTS[i]); return c.act(r.id, 'fireFill', [i]); };
// People who run to the closest hydrant and then throw at whatever burns closest to them, a little slower than they could.
function play(n, place, { slow = 0.65, from = 14 } = {}) {
  const g = town(Array.from({ length: n }, (_, i) => `Pat${i}`)); const { c, r, run } = g; openFire(c, place); const [px, pz] = placeAt(place); const p = r.map((q, i) => ({ q, x: px + from + i, z: pz, wait: 0 })); let s = 0;
  while (c.fire && s < 400) {
    run(0.1); s += 0.1; if (!c.fire) break; const f = c.fire;
    for (const m of p) {
      if (!c.fire) break; const dry = !f.hold[m.q.id]; const spots = spotsOf(place).map((o, i) => ({ i, x: o.at[0], z: o.at[1] })).filter((o) => f.flames[o.i]); const l = dry ? tapsOf(place).map((i) => ({ i, x: HYDRANTS[i][0], z: HYDRANTS[i][1] })) : spots; const d = (o) => Math.hypot(o.x - m.x, o.z - m.z); const to = l.sort((a, b) => d(a) - d(b))[0]; if (!to) continue; m.wait -= 0.1;
      if (d(to) > (dry ? 1.6 : REACH - 1)) { const k = 0.6 / d(to); m.x += (to.x - m.x) * k; m.z += (to.z - m.z) * k; put(c, m.q, [m.x, m.z]); } else if (m.wait <= 0) { put(c, m.q, [m.x, m.z]); assert.ok(!c.act(m.q.id, dry ? 'fireFill' : 'fireThrow', [to.i]).err); m.wait = slow; }
    }
  }
  return { ...g, s };
}

test('every company can burn, and every place has hydrants and room to stand', () => {
  for (const id of BIZ_ORDER) assert.ok(PLACES[id] && !PLACES[id].name, id);
  for (const [x, z] of HYDRANTS) { assert.ok(!onRoad(x, z), `${x} ${z}`); assert.ok(x > BOUNDS.x0 && x < BOUNDS.x1 && z > BOUNDS.z0 && z < BOUNDS.z1); }
  for (const id in PLACES) {
    const taps = tapsOf(id); const [px, pz] = placeAt(id); assert.equal(new Set(taps).size, 2); assert.ok(taps.some((i) => HYDRANTS[i][0] < px) && taps.some((i) => HYDRANTS[i][0] > px), `${id}: one on each side`);
    for (const i of taps) assert.ok(Math.hypot(HYDRANTS[i][0] - px, HYDRANTS[i][1] - pz) < 10, id); const l = spotsOf(id); assert.equal(l.length, SLOTS); for (const q of l) { assert.ok(Math.hypot(q.at[0] - px, q.at[1] - pz) < AREA / 2); assert.ok(q.y > 0 && Math.abs(q.x - PLACES[id].x) <= PLACES[id].w / 2); }
  }
});
test('somebody alone puts it out in about a minute, and a group has about as long', (q) => {
  for (const place of ['bikes', 'coffee', 'farm']) for (const n of [1, 2, 4, 8]) { const l = Array.from({ length: 6 }, () => play(n, place)); const s = l.reduce((a, g) => a + g.s, 0) / l.length; const most = Math.max(...l.map((g) => g.s)); q.diagnostic(`${place}, ${n}: ${s.toFixed(0)} seconds, at most ${most.toFixed(0)}`); assert.ok(s > 15 && most < 95, `${place} ${n}: ${s}`); assert.ok(l.every((g) => g.fx(g.r[0].id, 'fireEnd').length === 1 && !g.fx(g.r[0].id, 'fireEnd')[0].crew)); }
  const l = Array.from({ length: 6 }, () => play(1, 'arcade', { slow: 1.6 })); q.diagnostic(`slow player: ${l.map((g) => g.s.toFixed(0))}`); assert.ok(l.every((g) => g.fx(g.r[0].id, 'fireEnd')[0].pay > 0), 'somebody slow is paid as well');
});
test('everybody who helped is paid, more for doing more, and once', () => {
  assert.equal(shareFor(0), 0); assert.ok(shareFor(1) < REWARD.least); assert.equal(shareFor(BUCKET), REWARD.least); assert.equal(shareFor(500), REWARD.most); for (let n = 1; n < 40; n++) assert.ok(shareFor(n) >= shareFor(n - 1));
  const { c, r: [a, b, d], fx, run, news } = town(['Ana', 'Ben', 'Dan']); const cash = [a, b, d].map((r) => r.funds()); assert.ok(openFire(c, 'bikes')); assert.ok(!fill(c, a).err); assert.ok(!fill(c, b).err); const q = spotsOf('bikes');
  const i = c.fire.flames.findIndex(Boolean); put(c, b, q[i].at); assert.ok(!c.act(b.id, 'fireThrow', [i]).err); c.fire.flames = c.fire.flames.map((_, k) => (k === 0 ? 4 : 0)); for (let k = 0; k < 4; k++) { if (!c.fire.hold[a.id]) fill(c, a); put(c, a, q[0].at); assert.ok(!c.act(a.id, 'fireThrow', [0]).err); if (c.fire) run(0.5); }
  assert.equal(c.fire, null); const [x] = fx(a.id, 'fireEnd'); const [y] = fx(b.id, 'fireEnd'); assert.equal(fx(d.id, 'fireEnd').length, 0); assert.ok(x.pay > y.pay && y.pay > 0); assert.ok(x.pay <= Math.ceil(JOB_PAY[0] * REWARD.most)); assert.equal(Math.round(a.funds() - cash[0]), x.pay); assert.equal(d.funds(), cash[2]); assert.deepEqual(x.top, [['Ana', 4], ['Ben', 1]]);
  assert.equal(a.s.did.shift, 1); assert.equal(a.s.did.fire, 1); assert.ok(!b.s.did.shift, 'one splash is not a shift'); assert.match(news().at(-1).text, /Ana and Ben put out the fire at the Wheel House/); assert.equal(c.fires, 1); assert.equal(new City(JSON.parse(JSON.stringify(c.pack()))).fires, 1);
});
test('nobody comes: it waits, then the crew does it, and nothing happens to the owner', () => {
  const { c, r: [a], run, fx, news } = town(['Ana']); openFire(c, 'arcade'); const was = JSON.stringify(c.shops.arcade); run(ALONE - 1); assert.equal(c.fire.phase, 'burn'); assert.equal(sum(c), START * HOT); run(2); assert.equal(c.fire.phase, 'crew'); assert.ok(fill(c, a).err); run(CREW + 1); assert.equal(c.fire, null); assert.match(news().at(-1).text, /fire crew put out/); assert.equal(fx(a.id, 'fireEnd').length, 0); assert.equal(JSON.stringify({ ...c.shops.arcade }), was); assert.ok(c.nextFire > 700);
});
test('coming late still leaves time, and the crew finishes with a thank-you for whoever helped', () => {
  const { c, r: [a], run, fx, news } = town(['Ana']); openFire(c, 'studio'); run(ALONE - 5); assert.ok(!fill(c, a).err); const i = c.fire.flames.findIndex(Boolean); put(c, a, spotsOf('studio')[i].at); assert.ok(!c.act(a.id, 'fireThrow', [i]).err); run(HELPED - 5); assert.equal(c.fire.phase, 'burn'); run(CREW + 10); assert.equal(c.fire, null); const [x] = fx(a.id, 'fireEnd'); assert.ok(x.crew && x.pay > 0); assert.match(news().at(-1).text, /with help from Ana/);
});
test('the server checks everything a browser asks for', () => {
  const { c, r: [a, b], run } = town(['Ana', 'Ben']); assert.ok(c.act(a.id, 'fireFill', [4]).err); assert.ok(c.act(a.id, 'fireThrow', [0]).err); openFire(c, 'bikes'); const [tap] = tapsOf('bikes'); const other = tapsOf('farm')[0];
  put(c, a, [0, 0]); for (const v of [tap, null, 'x', -1, 1.5, 999]) assert.ok(c.act(a.id, 'fireFill', [v]).err, String(v)); put(c, a, HYDRANTS[other]); assert.ok(c.act(a.id, 'fireFill', [other]).err, 'a hydrant somewhere else'); assert.ok(c.act(a.id, 'fireThrow', [0]).err, 'no bucket'); assert.ok(!fill(c, a).err); assert.ok(fill(c, a).err, 'already full');
  const i = c.fire.flames.findIndex(Boolean); const dead = c.fire.flames.indexOf(0); put(c, a, spotsOf('bikes')[i].at); for (const v of [dead, null, 'length', -1, 99, 0.5]) assert.ok(c.act(a.id, 'fireThrow', [v]).err, String(v)); const n = sum(c); assert.ok(!c.act(a.id, 'fireThrow', [i]).err); assert.ok(c.act(a.id, 'fireThrow', [i]).err, 'too quick'); assert.equal(sum(c), n - 1); run(THROW_WAIT); put(c, a, [PLACES.bikes.x, 14]); assert.ok(c.act(a.id, 'fireThrow', [i]).err, 'too far');
  put(c, b, HYDRANTS[tap], 3); assert.ok(c.act(b.id, 'fireFill', [tap]).err, 'not from inside a room'); assert.ok(!openFire(c, 'nowhere')); assert.ok(!openFire(c, 'constructor'));
});
test('walking away and leaving never leave it stuck, and what you did still counts', () => {
  const { c, r: [a, b], run, fx } = town(['Ana', 'Ben']); a.s.rides.push('scooter'); a.s.ride = 'scooter'; openFire(c, 'pizza'); fill(c, a); assert.equal(c.profile(a).ride, null); fill(c, b); const n = sum(c); assert.ok(n > START * HOT, 'it gets bigger when more people help'); put(c, b, [0, 0]); run(0.2); assert.deepEqual(c.fire.ids, [a.id]); fill(c, b); assert.ok(sum(c) <= n + 1, 'coming back does not make it bigger again');
  const i = c.fire.flames.findIndex(Boolean); put(c, a, spotsOf('pizza')[i].at); assert.ok(!c.act(a.id, 'fireThrow', [i]).err); c.act(a.id, 'fireLeave'); assert.equal(c.profile(a).ride, 'scooter'); c.leave(b.id); assert.deepEqual(c.fire.ids, []); assert.deepEqual(c.fire.hold, {}); run(ALONE + HELPED + CREW); assert.equal(c.fire, null); assert.equal(fx(a.id, 'fireEnd').length, 1);
  const g = town(['Ana', 'Ben']); openFire(g.c, 'bank'); fill(g.c, g.r[0]); g.c.putOut(g.r[0]); g.run(ALONE + HELPED + CREW + 1); assert.equal(g.c.fire, null);
});
test('it starts by itself, the news has a place, and the dashboard can start, stop and switch it off', () => {
  { const { c, r: [a], news } = town(['Ana']); assert.ok(!control(c, OWNER, 'fire').err); assert.ok(control(c, OWNER, 'fire').err); assert.deepEqual(news().at(-1).go, placeAt(c.fire.place)); assert.deepEqual(view(c, OWNER, 'events').now.map((x) => x.name), ['City fire']); assert.ok(view(c, OWNER, 'events').now[0].left > 100); assert.ok(!control(c, OWNER, 'end', ['fire']).err); assert.equal(c.fire, null); assert.ok(a); assert.ok(control(c, { id: 'x', name: 'x', owner: false, dash: false, can: ['say'] }, 'fire').err); }
  { const { c, run, news } = town(['Ana'], true); assert.ok(!control(c, OWNER, 'rule', ['fires', false]).err); run(700); assert.equal(c.fire, null); assert.ok(!news().some((n) => n.icon === 'fire')); control(c, OWNER, 'rule', ['fires', true]); let on = 0; for (let i = 0; i < 700 && !on; i++) { run(1); on = c.fire ? 1 : 0; } assert.ok(on); const first = c.fire.place; run(ALONE + CREW + 1); assert.equal(c.fire, null); for (let i = 0; i < 20; i++) { openFire(c); assert.ok(c.fire.place !== first || i); const last = c.fire.place; control(c, OWNER, 'end', ['fire']); openFire(c); assert.notEqual(c.fire.place, last); control(c, OWNER, 'end', ['fire']); } }
});
test('it never breaks out where people are working, and a company goes by its own name', () => {
  const { c, r: [a] } = town(['Ana']); c.shops.bikes.name = 'Spin City'; openFire(c, 'bikes'); assert.match(c.feed.at(-1).text, /Fire at Spin City!/); control(c, OWNER, 'end', ['fire']); c.yards.toys = { ids: [a.id] }; for (let i = 0; i < 60; i++) { openFire(c); assert.notEqual(c.fire.place, 'toys'); control(c, OWNER, 'end', ['fire']); }
});
