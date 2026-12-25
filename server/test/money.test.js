// Cash and card, cash machines, sending money, robbery and Sly. The one rule: nobody's money is ever lost or copied.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import rob, { callSly } from '../parts/rob.js';
import { ATMS, atmSpot, BANK, CITY_DAY, GRAB, HEAD_START, RUN, bagFrom, hideoutFrom, HIDEOUTS, FAR, SLY, GUARD, SMOKE, keptOf } from '../../public_html/play-online/js/net/money-rules.js';
import { JOB_PAY } from '../../public_html/play-online/js/content.js';
import { PLOTS } from '../../public_html/play-online/js/net/homes-rules.js';

const town = (...names) => {
  let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); e.r.s.level = 8; e.r.s.goals = []; e.r.s.step = 99; e.r.s.best = 1000; e.r.s.house = { plot: 'h00', size: 'cabin', garden: [], likes: 0, notes: [], paid: 0 }; return e.r; }); t += 30e3;
  const go = (x, a, b, f = 0, m = 0, busy = 0) => c.move(x.id, [a, b, f, 0, m, busy]);
  const run = (ms) => { for (let i = 0; i < ms; i += 500) { t += 500; for (const q of [rob]) q.tick(c, 0.5); } };
  return { c, r, go, run, wait: (ms) => { t += ms; }, now: () => t, fx: (id, type) => sent.filter(([i, m]) => i === id && m.t === 'fx' && m.type === type).map(([, m]) => m.data) };
};
const ok = (x) => { assert.ok(!x.err, x.err); return x; }; const round = (n) => Math.round(n * 100) / 100; const all = (...l) => round(l.reduce((a, r) => a + r.s.cash + r.s.savings + r.s.hold + r.s.taken, 0));
// The victim stands at (50, 7) and looks north; the thief stands behind.
const ambush = (w, cash = 400) => { const [v, t] = w.r; v.s.cash = cash; t.s.cash = 100; w.go(v, 50, 7, Math.PI); w.go(t, 50, 8.4, Math.PI); };

test('a saved game from before the cards keeps every dollar, and most of it moves to the card, once', () => {
  const { c, r: [a] } = town('Ana'); a.s.cash = 5230.55; a.s.savings = 1200; a.s.autosave = 20; const p = JSON.parse(JSON.stringify(c.pack())); delete p.people[a.id].s.pockets; const e = new City(p); const b = e.people[a.id]; assert.equal(b.s.cash, 200); assert.equal(b.s.savings, 6230.55); assert.equal(b.net(), a.net());
  b.s.cash = 900; const again = new City(JSON.parse(JSON.stringify(e.pack()))); assert.equal(again.people[a.id].s.cash, 900, 'only the first time');
  const q = JSON.parse(JSON.stringify(c.pack())); delete q.people[a.id].s.pockets; q.people[a.id].s.cash = 50; assert.equal(new City(q).people[a.id].s.cash, 50);
});
test('the card pays at places, cash covers the rest, and people only take cash', () => {
  const { r: [a] } = town('Ana'); a.s.cash = 30; a.s.savings = 100; assert.ok(a.spend(110, 'home')); assert.equal(a.s.savings, 0); assert.equal(a.s.cash, 20); a.s.savings = 500; assert.ok(!a.spend(25, 'stock')); assert.ok(!a.canPay(25, 'tips')); assert.ok(a.spend(20, 'stock')); assert.equal(a.s.savings, 500);
  a.earn(10, 'flips'); a.earn(7, 'jobs'); a.earn(5, 'shops'); assert.equal(a.s.cash, 10); assert.equal(a.s.savings, 512); a.bill(600, 'living'); assert.equal(a.s.cash, 0); assert.equal(a.s.savings, 0); assert.equal(a.s.loan, 78);
});
test('cash comes from the bank for free, from a machine with a small fee, and from nowhere else', () => {
  const { c, r: [a], go } = town('Ana'); a.s.cash = 0; a.s.savings = 1000; go(a, 0, 7); assert.ok(c.act(a.id, 'withdraw', [100]).err); go(a, ...BANK); assert.equal(ok(c.act(a.id, 'withdraw', [100])).fee, 0); assert.equal(a.s.cash, 100); assert.equal(a.s.savings, 900);
  for (const m of ATMS) { go(a, ...atmSpot(m)); a.s.cash = 0; a.s.savings = 1000; const f = c.fund; const x = ok(c.act(a.id, 'withdraw', [200])); assert.equal(x.got, 200); assert.equal(x.fee, 4); assert.equal(a.s.savings, 796); assert.equal(round(c.fund - f), 4); ok(c.act(a.id, 'deposit', [200])); assert.equal(a.s.savings, 996); assert.equal(a.s.cash, 0); }
  a.s.savings = 100; const x = ok(c.act(a.id, 'withdraw', [1e9])); assert.ok(x.got > 98 && x.got < 98.1); assert.ok(a.s.savings >= 0 && a.s.savings < 0.02); for (const bad of [-5, 'x', NaN, null, {}]) assert.equal(c.act(a.id, 'withdraw', [bad]).got, 0); c.rules.fee = 0; a.s.savings = 50; assert.equal(ok(c.act(a.id, 'withdraw', [50])).fee, 0);
});
test('sending by phone: card to card, with a fee, and never borrowed money', () => {
  const { c, r: [a, b], fx } = town('Ana', 'Ben'); a.s.cash = 0; b.s.cash = 0; a.s.savings = 500; const f = c.fund; ok(c.act(a.id, 'send', [b.id, 100])); assert.equal(b.s.savings, 100); assert.equal(a.s.savings, 398); assert.equal(round(c.fund - f), 2); assert.equal(fx(b.id, 'sent')[0].n, 100); assert.ok(c.act(a.id, 'send', [b.id, 398]).err, 'no room for the fee'); assert.ok(c.act(a.id, 'send', [a.id, 5]).err); assert.ok(c.act(a.id, 'send', ['toString', 5]).err); assert.ok(c.act(a.id, 'send', [b.id, -5]).err);
  a.s.loan = 390; assert.ok(c.act(a.id, 'send', [b.id, 50]).err, 'owes the bank'); a.s.loan = 0; a.noTrade = true; assert.ok(c.act(a.id, 'send', [b.id, 5]).err); a.noTrade = false; c.rules.sending = false; assert.ok(c.act(a.id, 'send', [b.id, 5]).err);
});

test('a robbery that works: a quarter in the bag, what falls out comes back, and no money appears', () => {
  const w = town('Ana', 'Ben'); const { c, r: [v, t], go, run, fx } = w; ambush(w); t.s.cash = 0; const sum = all(v, t); const net = v.net(); ok(c.act(t.id, 'rob', [v.id])); run(500); assert.equal(fx(v.id, 'grabbed').length, 0, 'not at once'); run(500); assert.equal(fx(v.id, 'grabbed').length, 1); assert.equal(v.s.cash, 400); run(GRAB);
  assert.equal(v.s.cash, 400 - v.s.taken); assert.equal(v.net(), net, 'still theirs'); const bag = v.s.taken; assert.equal(bag, bagFrom({ ...v.s, cash: 400 }, v.topRank())); assert.ok(c.carrying(t.id) && c.isWanted(t.id)); assert.equal(all(v, t), sum); const q = c.feeds().rob.runs[0]; assert.equal(q.hide.id, 'scrap'); assert.equal(q.bag, bag); go(v, 60, 7);
  for (const no of ['ride', 'buyCompany', 'deposit', 'gift', 'sail', 'tradeAsk']) assert.ok(c.act(t.id, no, []).err, no); for (let x = 50; x > -31; x -= 4) { go(t, x, 0); run(500); } go(t, ...HIDEOUTS[0].at); assert.equal(c.runs.length, 0); const got = t.s.cash; assert.ok(got < bag && got > bag / 2, 'some of it fell out'); assert.equal(v.s.cash, 400 - got); assert.equal(v.s.taken, 0); assert.equal(all(v, t), sum); assert.equal(fx(v.id, 'robEnd')[0].how, 'away');
  assert.equal(c.crime.list[0].lost, got); ambush(w); assert.ok(c.act(t.id, 'rob', [v.id]).err, 'protected now'); w.wait(GUARD + 1000); run(500); assert.match(c.act(t.id, 'rob', [v.id]).err, /already got/); w.wait(CITY_DAY); run(500); ok(c.act(t.id, 'rob', [v.id]));
});
test('a robbery that fails: turning round, walking off, letting go, or being caught', () => {
  const w = town('Ana', 'Ben', 'Dan'); const { c, r: [v, t, d], go, run, fx, wait } = w; go(d, 0, 0); ambush(w); ok(c.act(t.id, 'rob', [v.id])); run(1000); go(v, 50, 7, 0); assert.equal(c.runs.length, 0); assert.match(fx(t.id, 'grabOff')[0].why, /saw you/); assert.equal(fx(v.id, 'grabSafe').length, 1); assert.equal(v.s.cash, 400); assert.ok(!c.isWanted(t.id)); ambush(w); assert.ok(c.act(t.id, 'rob', [v.id]).err, 'wait a little');
  wait(9000); ok(c.act(t.id, 'rob', [v.id])); go(v, 50, 2, Math.PI); assert.equal(c.runs.length, 0); wait(9000); ambush(w); ok(c.act(t.id, 'rob', [v.id])); c.act(t.id, 'robStop', []); assert.equal(c.runs.length, 0); wait(9000); ambush(w); ok(c.act(t.id, 'rob', [v.id])); run(GRAB + 500); assert.ok(v.s.taken > 0);
  const sum = all(v, t, d); go(v, 50, 8.4); assert.equal(c.runs.length, 1, 'a head start'); go(t, 40, 5); run(HEAD_START); go(d, 40, 5, 0, 2); assert.equal(c.runs.length, 1, 'not from a car'); const cash = d.s.cash; go(d, 40.5, 5); assert.equal(c.runs.length, 0); assert.equal(v.s.cash, 400); assert.ok(d.s.cash > cash, 'the thief pays a fine'); assert.equal(all(v, t, d), sum); assert.ok(c.isWanted(t.id));
  go(t, ...atmSpot(ATMS[0])); assert.match(c.act(t.id, 'withdraw', [5]).err, /wanted/); go(t, ...BANK); ok(c.act(t.id, 'deposit', [5]));
});
test('a bag is never lost: time runs out, somebody leaves, jumps away, is removed, or the city restarts', () => {
  for (const how of ['time', 'thief', 'victim', 'jump', 'car', 'remove', 'removeVictim', 'restart', 'off']) {
    const w = town('Ana', 'Ben'); const { c, r: [v, t], go, run, fx } = w; ambush(w); const sum = all(v, t); ok(c.act(t.id, 'rob', [v.id])); run(GRAB + 500); assert.ok(v.s.taken, how); go(v, 65, 7); go(t, 44, 0);
    if (how === 'time') for (let i = 0; i < RUN + 1000; i += 500) { go(t, 44, i % 1000 ? 0 : 1); run(500); } if (how === 'thief') c.leave(t.id); if (how === 'jump') go(t, 0, 0); if (how === 'car') go(t, 43, 0, 0, 2); if (how === 'remove') c.putOut(t); if (how === 'removeVictim') c.putOut(v); if (how === 'off') { t.role = 'owner'; ok(c.act(t.id, 'control', ['rule', 'robbery', false])); }
    if (how === 'victim') { c.leave(v.id); assert.equal(c.runs.length, 1, 'the chase goes on'); go(t, 34, 0); go(t, 22, 0); go(t, 10, 0); go(t, -4, 0); go(t, -18, 0); go(t, -31, -6); assert.equal(c.runs.length, 0); assert.ok(v.s.cash < 400); assert.equal(all(v, t), sum); continue; }
    if (how === 'restart') { const e = new City(JSON.parse(JSON.stringify(c.pack())), { now: w.now }); assert.equal(e.people[v.id].s.cash, 400); assert.equal(e.people[v.id].s.taken, 0); assert.ok(e.isWanted(t.id)); continue; } assert.equal(c.runs.length, 0, how); assert.equal(v.s.cash, 400, how); assert.equal(v.s.taken, 0); assert.equal(all(v, t), sum, how); assert.ok(fx(t.id, 'robEnd').length === 1 || how === 'thief');
  }
});
test('who is safe: new people, the bank, machines, homes, menus, trades, poor pockets and yourself', () => {
  const w = town('Ana', 'Ben'); const { c, r: [v, t], go } = w; const fails = (why) => { const x = c.act(t.id, 'rob', [v.id]); assert.ok(x.err, why); }; ambush(w); v.s.level = 2; fails('new'); v.s.level = 8; t.s.level = 2; fails('a new thief'); t.s.level = 8; v.s.cash = 24; fails('poor'); v.s.cash = 400; assert.ok(c.act(v.id, 'rob', [v.id]).err);
  const at = (x, z) => { go(v, x, z, Math.PI); go(t, x, z + 1.4, Math.PI); }; at(...BANK); fails('bank'); at(...atmSpot(ATMS[1])); fails('machine'); at(PLOTS[4].x, PLOTS[4].z + 5); fails('home'); at(50, 7); go(v, 50, 7, Math.PI, 0, 1); fails('menu'); go(v, 50, 7, Math.PI, 3); fails('inside'); go(v, 50, 7, 0); fails('in front'); go(v, 50, 7, Math.PI); go(t, 50, 12); fails('far'); go(t, 50, 8.4); t.noTrade = true; fails('not allowed'); t.noTrade = false;
  c.act(t.id, 'tradeAsk', [v.id]); c.act(v.id, 'tradeAnswer', [c.tradeOf(v.id).id, true]); fails('trading'); c.endTrade(c.tradeOf(v.id)); c.rules.robbery = false; fails('switched off'); c.rules.robbery = true; ok(c.act(t.id, 'rob', [v.id]));
});
test('a thief is told why it does not work, and it works as soon as the reason is gone', () => {
  const w = town('Ana', 'Ben'); const { c, r: [v, t], go } = w; ambush(w, 20); const why = () => ok(c.act(t.id, 'robLook', [v.id])).why; t.s.level = v.s.level = 1; assert.match(why(), /You need level 3/); t.s.level = 3; assert.match(why(), /Ana is not level 3/); v.s.level = 3; assert.match(why(), /too little cash. It takes \$25 or more/); v.s.cash = 24; assert.ok(why()); v.s.cash = 25; assert.equal(why(), null);
  v.s.wear.waist = 'zip'; assert.match(why(), /\$205/); delete v.s.wear.waist; go(v, 50, 7, Math.PI, 0, 2); assert.match(why(), /on their screen/); go(v, 50, 7, Math.PI, 0, 1); assert.match(why(), /menu/); go(v, 50, 7, Math.PI, 2); assert.match(why(), /driving/, 'a kart from the park'); v.s.ride = 'kart'; assert.equal(why(), null, 'their own, standing still'); v.s.ride = null; go(v, 50, 7, Math.PI); t.s.ride = 'board'; go(t, 50, 8.4, Math.PI, 1); assert.equal(why(), null); assert.ok(c.act(t.id, 'robLook', ['nobody']).err); ok(c.act(t.id, 'rob', [v.id])); assert.equal(t.s.ride, null, 'you hop off');
});
test('one smoke bomb: nobody can touch the thief for a moment, and only in a chase', () => {
  const w = town('Ana', 'Ben'); const { c, r: [v, t], go, run } = w; ambush(w); assert.ok(c.act(t.id, 'robSmoke', []).err); ok(c.act(t.id, 'rob', [v.id])); assert.ok(c.act(t.id, 'robSmoke', []).err, 'not while grabbing'); run(GRAB + 500); go(t, 40, 5); run(HEAD_START); ok(c.act(t.id, 'robSmoke', [])); assert.ok(c.feeds().rob.runs[0].smoke); go(v, 40, 5.5); assert.equal(c.runs.length, 1); assert.ok(c.act(t.id, 'robSmoke', []).err, 'only one'); run(SMOKE + 500); assert.equal(c.runs.length, 0); assert.equal(v.s.taken, 0); assert.ok(v.s.cash >= 400);
});
test('a city from before gets the easier number once, and keeps what its owner picks later', () => {
  const { c } = town('Ana'); const d = JSON.parse(JSON.stringify(c.pack())); d.city.rules.keep = 50; assert.equal(new City(JSON.parse(JSON.stringify(d))).rules.keep, 50); delete d.city.eased; assert.equal(new City(JSON.parse(JSON.stringify(d))).rules.keep, 20); d.city.rules.keep = 100; assert.equal(new City(d).rules.keep, 100);
});
test('cash is easier to steal from somebody without a home, but not from a hotel guest', () => { const took = (home) => { const w = town('Ana', 'Ben'); const { c, r: [v, t], run } = w; if (home !== 'house') v.s.house = null; if (home === 'hotel') v.s.hotel = { paid: true }; ambush(w); ok(c.act(t.id, 'rob', [v.id])); run(GRAB + 500); return v.s.taken; }; assert.equal(took('house'), 100); assert.equal(took('hotel'), 100); assert.equal(took('homeless'), 160); });
test('limits: the bag is a quarter, never the last 50 or 200, and never more than two shifts', () => {
  const s = (cash, zip) => ({ cash, house: {}, wear: zip ? { waist: 'zip' } : {} }); assert.equal(bagFrom(s(145), 2), 36); assert.equal(bagFrom(s(60), 2), 15); assert.equal(bagFrom(s(25), 2), 5); assert.equal(bagFrom(s(24), 2), 0); assert.equal(keptOf(40, 0), 40); assert.equal(keptOf(40, 5000), 40); assert.equal(keptOf(40, 20000), 30); assert.equal(keptOf(40, 9e9), 20); assert.equal(keptOf(5, 9e9), 2); assert.equal(bagFrom(s(210, true), 2), 10); assert.equal(bagFrom(s(200, true), 2), 0); for (let i = 0; i < JOB_PAY.length; i++) assert.equal(bagFrom(s(1e6), i), JOB_PAY[i] * 2);
  for (let x = -150; x < 140; x += 5) for (let z = -100; z < 36; z += 5) { const h = hideoutFrom(x, z); assert.ok(Math.hypot(h.at[0] - x, h.at[1] - z) >= FAR); }
});
test('a grown pet warns straight away', () => { const w = town('Ana', 'Ben'); const { c, r: [v, t], fx } = w; ambush(w); v.s.pals = [{ uid: 1, kind: 'pup', name: 'Rex', xp: 20, did: {} }]; v.s.pal = 1; ok(c.act(t.id, 'rob', [v.id])); assert.ok(fx(v.id, 'grabbed')[0].left > 1.5); });
test('Sly sneaks up, grabs, runs, and is caught or gets away with half', () => {
  for (const how of ['look', 'away', 'caught']) {
    const w = town('Ana'); const { c, r: [v], go, run, fx } = w; v.s.cash = 400; go(v, 0, 2, Math.PI / 2); assert.ok(callSly(c)); assert.ok(!callSly(c)); assert.ok(c.sly.x < 0); if (how === 'look') { run(2000); go(v, 0, 2, -Math.PI / 2); for (let i = 0; i < 60 && c.sly?.state !== 'flee' && c.sly; i++) run(500); assert.equal(v.s.cash, 400); assert.equal(fx(v.id, 'slyGone')[0].text.includes('saw'), true); run(8000); assert.equal(c.sly, null); continue; }
    for (let i = 0; i < 40 && !v.s.taken; i++) run(500); const bag = v.s.taken; assert.ok(bag > 0); assert.equal(fx(v.id, 'grabbed').length, 1); if (how === 'caught') { run(HEAD_START); const was = v.s.cash; go(v, c.sly.x, c.sly.z); assert.equal(v.s.taken, 0); assert.ok(v.s.cash > was + bag, 'and a small reward'); } else { go(v, 20, 20); run(40e3); assert.equal(v.s.cash, 400 - bag / 2); assert.equal(c.sly, null); } assert.ok(c.crime.safe[v.id] > w.now()); assert.ok(!callSly(c), 'protected');
  }
  assert.ok(SLY.from < 30);
});
test('the owner sees robberies, gives money back, and changes the limits', () => {
  const w = town('Ana', 'Ben', 'Own'); const { c, r: [v, t, o], go, run } = w; o.role = 'owner'; go(o, 0, 18); ambush(w); ok(c.act(t.id, 'rob', [v.id])); run(GRAB + 500); go(v, 65, 7); for (let x = 46; x > -31; x -= 6) { go(t, x, 0); run(500); } go(t, -31, -6); const sum = all(v, t); const page = c.act(o.id, 'panel', ['money']); const [x] = page.robs; assert.ok(x.lost > 0); assert.equal(page.limits.share, 25);
  ok(c.act(o.id, 'control', ['robBack', x.id])); assert.equal(v.s.cash, 400); assert.equal(all(v, t), sum); assert.ok(c.act(o.id, 'control', ['robBack', x.id]).err); assert.ok(c.act(v.id, 'control', ['robBack', x.id]).err); ok(c.act(o.id, 'control', ['limit', 'fee', 5])); assert.equal(c.view().money.fee, 5); assert.ok(c.act(o.id, 'control', ['limit', 'fee', 90]).err); assert.ok(c.act(o.id, 'control', ['limit', 'toString', 1]).err); assert.equal(new City(JSON.parse(JSON.stringify(c.pack()))).rules.fee, 5); assert.ok(c.act(o.id, 'panel', ['chat']).log.some((l) => /robbed/.test(l.text)));
});
