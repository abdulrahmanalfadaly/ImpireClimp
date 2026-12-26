// The present of every real day, and plants that grow in real hours.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { PRESENT_AT, WEEK, PLANT_MAX, growTime, RIPE, stageOf, WATER } from '../../public_html/play-online/js/net/plant-rules.js';
import { PET_MAX } from '../../public_html/play-online/js/net/rules.js';
import { plotAt, gardenSpot } from '../../public_html/play-online/js/net/homes-rules.js';

const DAY = 864e5; const HOUR = 36e5;
function town(...names) {
  const w = { t: DAY * 20000 + HOUR, sent: [] }; const c = new City(null, { send: (id, m) => w.sent.push([id, m]), now: () => w.t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; });
  return Object.assign(w, { c, r, act: (x, name, ...a) => { x.last = 0; return c.act(x.id, name, a); }, stand: (x, a, b) => { c.on.get(x.id).pos = { x: a, z: b, f: 0 }; } });
}
test('one present every real day, and a missed day never starts the week again', () => {
  const w = town('Lina'); const [r] = w.r; assert.ok(w.act(r, 'present').err, 'too far'); w.stand(r, PRESENT_AT[0], PRESENT_AT[1] + 2); const money = r.funds(); const a = w.act(r, 'present'); assert.equal(a.step, 0); assert.ok(a.pay > 0 && r.funds() > money); assert.ok(w.act(r, 'present').err, 'twice');
  w.t += DAY; const t = r.s.tickets; assert.equal(w.act(r, 'present').step, 1); assert.equal(r.s.tickets, t + WEEK[1].tickets); w.t += DAY * 5; const b = w.act(r, 'present'); assert.equal(b.step, 2); assert.ok(r.s.home.store.includes('berry'));
  for (let i = 3; i < 6; i++) { w.t += DAY; assert.equal(w.act(r, 'present').step, i); } w.t += DAY; const pals = r.s.pals.length; const g = w.act(r, 'present'); assert.equal(g.egg, 'egg'); assert.equal(r.s.pals.length, pals + 1); w.t += DAY; assert.equal(w.act(r, 'present').step, 0, 'a new week');
});
test('an egg that has no place to sleep is paid instead', () => {
  const w = town('Lina'); const [r] = w.r; w.stand(r, ...PRESENT_AT); r.s.present = { day: 1, n: 6 }; while (r.s.pals.length < PET_MAX) r.s.pals.push({ uid: ++r.s.uid, kind: 'cat', name: 'Mo', xp: 0, did: {} }); const g = w.act(r, 'present'); assert.equal(g.egg, null); assert.ok(g.pay >= 400); assert.equal(r.s.pals.length, PET_MAX);
});
function garden() {
  const w = town('Lina', 'Omar'); const [r, o] = w.r; r.put(1e5); assert.ok(!w.act(r, 'buyPlot', 'h00').err); r.s.home.store.push('berry', 'berry', 'pumpkin'); assert.ok(!w.act(r, 'garden', { garden: [{ id: 'berry', x: 0, z: 0, r: 0 }], store: [...r.s.home.store].filter((x, i) => i !== r.s.home.store.indexOf('berry')) }).bad); const it = r.s.house.garden[0]; const p = plotAt('h00'); const q = gardenSpot(it); return { w, r, o, it: () => r.s.house.garden.find((i) => i.id === 'berry'), at: [p.x + q.x, p.z + q.z] };
}
test('a plant grows while nobody is there, is picked once, and grows again', () => {
  const { w, r, o, it, at } = garden(); assert.equal(it().t, w.t); w.stand(r, ...at); assert.ok(w.act(r, 'pick', 0, 0).err, 'not ready'); w.c.leave?.(r.id); w.t += growTime('berry'); assert.equal(stageOf(it(), w.t), RIPE); if (!w.c.on.has(r.id)) w.c.connect(r); w.stand(r, 80, 80); assert.ok(w.act(r, 'pick', 0, 0).err, 'too far'); w.stand(r, ...at); w.stand(o, ...at); assert.ok(w.act(o, 'pick', 0, 0).err, 'not yours');
  const had = r.funds(); assert.ok(w.act(r, 'pick', 0, 0).pay > 0); assert.ok(r.funds() > had); assert.ok(w.act(r, 'pick', 0, 0).err); assert.equal(stageOf(it(), w.t), 0);
});
test('moving a plant does not start it again, and nobody can write their own time', () => {
  const { w, r, it } = garden(); const t = it().t; w.t += HOUR; const store = r.s.home.store; assert.ok(!w.act(r, 'garden', { garden: [{ id: 'berry', x: 3, z: 2, r: 1, t: 1, w: true }], store }).bad); assert.equal(it().x, 3); assert.equal(it().t, t); assert.equal(it().w, undefined);
  const more = Array.from({ length: PLANT_MAX }, () => 'berry'); r.s.home.store.push(...more); const all = [...Array(4).keys()].flatMap((x) => [0, 1].map((z) => ({ id: 'berry', x, z, r: 0 }))); assert.ok(w.act(r, 'garden', { garden: all.slice(0, PLANT_MAX + 1), store: ['pumpkin', 'berry'] }).bad, 'too many'); assert.ok(!w.act(r, 'garden', { garden: all.slice(0, PLANT_MAX), store: ['pumpkin', 'berry', 'berry'] }).bad);
});
test('a visitor waters a plant once, and then it is ready sooner', () => {
  const { w, r, o, it, at } = garden(); const t = it().t; w.stand(o, ...at); w.stand(r, ...at); assert.ok(w.act(r, 'water', r.id, 0, 0).err, 'your own'); const n = o.s.tickets; assert.ok(!w.act(o, 'water', r.id, 0, 0).err); assert.ok(o.s.tickets > n); assert.equal(it().t, t - growTime('berry') * WATER); assert.ok(w.act(o, 'water', r.id, 0, 0).err, 'twice'); assert.ok(w.sent.some(([id, m]) => id === r.id && m.type === 'watered'));
  assert.ok(w.act(o, 'water', 'nobody', 0, 0).err); assert.ok(w.act(o, 'water', r.id, '0', {}).err); const feed = w.c.all && w.c; assert.ok(feed);
});
