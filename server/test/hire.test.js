import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { wageChoices, NEW_BONUS } from '../../public_html/play-online/js/net/rules.js';

const town = () => {
  let t = 1e12; const sent = []; const c = new City(null, { now: () => t, send: (id, m) => sent.push([id, m]) });
  const join = (name) => { const { r } = c.enter({ code: c.code, name, look: {} }); c.connect(r); return r; };
  const boss = join('Boss'); const kid = join('Kid'); c.shops.lemon.slices = { [boss.id]: 6 }; c.shops.lemon.open = true; boss.s.cash = 500;
  return { c, sent, join, boss, kid, act: (r, n, ...a) => c.act(r.id, n, a), skip: (ms) => { t += ms; } };
};
test('only the boss can hire, and nobody works without a sign', () => {
  const w = town(); assert.ok(w.act(w.kid, 'setHelp', 'lemon', 0, 3).err); assert.match(w.act(w.kid, 'startJob', 'lemon').err, /hiring/); assert.ok(!w.act(w.boss, 'startJob', 'lemon').err); assert.ok(w.act(w.boss, 'invite', 'lemon', w.kid.id).err);
  assert.ok(!w.act(w.boss, 'setHelp', 'lemon', 1, 2).err); assert.equal(w.c.shops.lemon.help.wage, wageChoices('lemon')[1]); assert.ok(!w.act(w.boss, 'invite', 'lemon', w.kid.id).err); assert.ok(w.sent.some(([id, m]) => id === w.kid.id && m.type === 'invited')); assert.ok(w.act(w.boss, 'setHelp', 'lemon', 99, 2) && w.c.shops.lemon.help === null);
});
test('a good shift pays the wage from the shop, a newcomer gets extra, and the tip comes from the boss', () => {
  const w = town(); w.act(w.boss, 'setHelp', 'lemon', 2, 2); const wage = wageChoices('lemon')[2]; const before = w.kid.s.savings; assert.ok(!w.act(w.kid, 'startJob', 'lemon').err); assert.equal(w.c.shops.lemon.help.left, 1); w.skip(30000);
  const r = w.act(w.kid, 'finishJob', 'lemon', { q: 1, money: 99999, bonus: 99999, score: 10, log: {} }); assert.equal(r.boss, 'Boss'); const base = Math.round(wage * 1.25); assert.equal(r.pay, Math.round(base * NEW_BONUS)); assert.equal(w.c.shops.lemon.wages, base / 2); assert.equal(w.c.shops.lemon.staffed, true); assert.ok(w.kid.s.savings - before >= r.pay, 'wages go to the card');
  const [x] = w.c.shifts; assert.ok(w.act(w.kid, 'rate', x.id, 2).err); const c0 = w.boss.s.cash; const k0 = w.kid.s.cash; const { tip } = w.act(w.boss, 'rate', x.id, 2); assert.equal(tip, Math.round(wage / 2)); assert.equal(w.boss.s.cash, c0 - tip); assert.equal(w.kid.s.cash, k0 + tip); assert.ok(w.act(w.boss, 'rate', x.id, 2).err); assert.equal(w.kid.s.work.great, 1);
  w.c.shops.lemon.sales = 200; w.c.closeShops(); assert.equal(w.c.shops.lemon.last.shifts, base / 2); assert.equal(w.c.shops.lemon.wages, 0); assert.equal(w.c.shops.lemon.help.left, 2);
});
test('a shift that was not finished goes back on the sign, and shifts run out', () => {
  const w = town(); w.act(w.boss, 'setHelp', 'lemon', 0, 1); w.act(w.kid, 'startJob', 'lemon'); const b = w.join('Ben'); assert.match(w.act(b, 'startJob', 'lemon').err, /taken/); w.c.leave(w.kid.id); assert.equal(w.c.shops.lemon.help.left, 1); assert.ok(!w.act(b, 'startJob', 'lemon').err); assert.ok(w.act(b, 'finishJob', 'lemon', { q: 1 }).err); assert.equal(w.c.shops.lemon.help.left, 1); assert.equal(w.c.shifts.length, 0);
});
test('a shift still pays when the boss is removed from the city while somebody works', () => {
  const w = town(); w.act(w.boss, 'setHelp', 'lemon', 2, 1); w.act(w.kid, 'startJob', 'lemon'); w.skip(9000); w.c.forget(w.c.people[w.boss.id]); const had = w.kid.funds(); const r = w.act(w.kid, 'finishJob', 'lemon', { q: 1 });
  assert.ok(!r.err); assert.ok(r.pay > 0); assert.equal(r.boss, undefined); assert.ok(w.kid.funds() > had); assert.equal(w.c.shifts.length, 0);
});
test('hiring a newcomer earns the shop more than it costs, and the city does not help pay veterans', () => {
  const day = (hire, level = 1) => { const w = town(); w.c.weather = w.c.forecast = 'sunny'; w.kid.s.level = level; if (hire) { w.act(w.boss, 'setHelp', 'lemon', 1, 1); w.act(w.kid, 'startJob', 'lemon'); w.skip(9000); w.act(w.kid, 'finishJob', 'lemon', { q: 0.8 }); } while (w.c.day === 1) w.c.tick(0.5); return w.c.shops.lemon.last; };
  const alone = day(false); const kid = day(true); const pro = day(true, 9); console.log('# profit alone', alone.profit, 'with a newcomer', kid.profit, 'with a veteran', pro.profit); assert.ok(kid.profit > alone.profit); assert.equal(pro.shifts, kid.shifts * 2);
});
test('asking somebody keeps a shift for them', () => {
  const w = town(); w.act(w.boss, 'setHelp', 'lemon', 0, 1); assert.ok(!w.act(w.boss, 'invite', 'lemon', w.kid.id).err); const b = w.join('Ben'); assert.match(w.act(b, 'startJob', 'lemon').err, /taken/); w.skip(9000); assert.match(w.act(w.boss, 'invite', 'lemon', b.id).err, /taken/); assert.ok(!w.act(w.kid, 'startJob', 'lemon').err); assert.deepEqual(w.c.shops.lemon.help.kept, {});
});
test('events stay off unless asked for, and shifts survive a restart', () => {
  const w = town(); for (let i = 0; i < 400; i++) w.c.tick(0.5); assert.equal(w.c.live, null); w.act(w.boss, 'setHelp', 'lemon', 0, 3); w.act(w.kid, 'startJob', 'lemon'); w.skip(9000); w.act(w.kid, 'finishJob', 'lemon', { q: 0.6 }); const again = new City(JSON.parse(JSON.stringify(w.c.pack()))); assert.equal(again.shifts.length, 1); assert.equal(again.people[w.kid.id].s.work.shifts, 1);
});
