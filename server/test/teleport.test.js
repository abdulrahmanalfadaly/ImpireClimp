// The Teleport button on announcements: every event says where it is, and the button is no way out of a game, a trade or a chase.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { control } from '../control.js';
import { PERMS } from '../../public_html/play-online/js/net/control-rules.js';
import { SPOT } from '../../public_html/play-online/js/net/park-rules.js';
import { BOATHOUSE } from '../../public_html/play-online/js/net/sea-rules.js';
import { boardAt } from '../../public_html/play-online/js/net/work-rules.js';
import { PLOTS, gateOf } from '../../public_html/play-online/js/net/homes-rules.js';
import { SLY } from '../../public_html/play-online/js/net/money-rules.js';
import { openBig } from '../parts/sea.js';
import { Teleport } from '../../public_html/play-online/js/net/teleport.js';

const OWNER = { id: 'owner', name: 'Sami', owner: true, dash: true, can: Object.keys(PERMS) };
function town(...names) {
  let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); e.r.s.cash = 1e5; return e.r; });
  return { c, r, news: (id) => sent.filter(([i, m]) => i === id && m.t === 'news').at(-1)?.[1] };
}

test('events started from the dashboard say where they are', () => {
  for (const [name, at] of [['kart', SPOT.karts], ['floor', SPOT.floor], ['quiz', SPOT.quiz], ['giant', BOATHOUSE]]) { const { c, r: [a], news } = town('Ana'); assert.ok(control(c, OWNER, name, []).ok, name); assert.deepEqual(news(a.id).go, at, name); }
});
test('events started by a player say where they are, close enough to join from there', () => {
  const { c, r: [a, b], news } = town('Ana', 'Ben'); const put = (r, [x, z]) => c.move(r.id, [x, z, 0, 0, 0]); const ok = (x) => assert.ok(!x.err, x.err); a.s.savings = 2e5; a.topRank = () => 5; ok(c.act(a.id, 'buyCompany', ['toys'])); ok(c.act(a.id, 'setHelp', ['toys', 1, 5]));
  for (const [at, act, ...x] of [[SPOT.karts, 'kartJoin'], [SPOT.quiz, 'quizJoin'], [boardAt('toys'), 'workJoin', 'toys']]) { put(a, at); ok(c.act(a.id, act, x)); assert.deepEqual(news(b.id).go, at, act); put(b, news(b.id).go); ok(c.act(b.id, act, x)); for (const r of [a, b]) for (const q of ['kartLeave', 'quizLeave', 'workLeave']) c.act(r.id, q); }
  put(a, SPOT.floor); ok(c.act(a.id, 'floorStart')); assert.deepEqual(news(b.id).go, SPOT.floor); ok(c.act(a.id, 'buyPlot', ['h10'])); ok(c.act(a.id, 'openHouse')); assert.deepEqual(news(b.id).go, gateOf(PLOTS.find((p) => p.id === 'h10')));
});
test('news without a place has no button, and neither has a fish that somebody else is already pulling', () => {
  const { c, r: [a, b], news } = town('Ana', 'Ben'); c.news('star', 'Something happened'); assert.ok(!('go' in news(a.id))); openBig(c, 60, 90, a.id); assert.ok(!('go' in news(b.id)));
});

const make = (o = {}) => { const did = { no: [], jump: [], free: 0 }; const s = { p: { x: 0, z: 0 }, tied: null, free: true, sly: null, ...o }; return { s, did, t: new Teleport({ where: () => s.p, tied: () => s.tied, free: () => { did.free++; return s.free; }, sly: () => s.sly, jump: (...a) => did.jump.push(a), no: (x) => did.no.push(x) }) }; };
test('the button shows only for a place, and only when you are not there yet', () => {
  const { t, s } = make(); assert.equal(t.to(undefined), null); assert.equal(t.to(null), null); assert.equal(t.to([3, 4]), null); assert.equal(t.to([100, 8]).label, 'Teleport'); s.p = null; assert.ok(t.to([3, 4]));
});
test('it says why when you cannot leave, and closes nothing', () => {
  const { t, did } = make({ tied: 'Finish your trade first.' }); assert.equal(t.to([100, 8]).go(), false); assert.deepEqual(did, { no: ['Finish your trade first.'], jump: [], free: 0 }); const b = make({ free: false }); assert.equal(b.t.go([100, 8]), false); assert.equal(b.did.jump.length, 0);
});
test('for Sly you arrive behind him on the street, wherever he is by then', () => {
  const { t, s, did } = make(); const { go } = t.to('sly'); assert.equal(go(), false); assert.equal(did.no.length, 1);
  for (const [x, f] of [[20, Math.PI / 2], [20, -Math.PI / 2], [SLY.x1 - 1, -Math.PI / 2], [SLY.x0 + 1, Math.PI / 2]]) { s.sly = { x, z: 2, f }; assert.ok(go()); const [a, b] = did.jump.at(-1); assert.ok(a >= SLY.x0 && a <= SLY.x1 && Math.abs(b) <= 4, `${a} ${b}`); assert.ok((a - x) * Math.sin(f) <= 0, 'never in front of him'); }
});
