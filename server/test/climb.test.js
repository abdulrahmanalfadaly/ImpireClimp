// The highest ranks: money and deeds, the statues and the party.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { control } from '../control.js';
import { RANKS, ITEMS, PART_NAMES, BIZ, BIZ_ORDER } from '../../public_html/play-online/js/data.js';
import { JOB_PAY, PROJECTS } from '../../public_html/play-online/js/content.js';
import { VALUES } from '../../public_html/play-online/js/net/values.js';
import { fairPrice } from '../../public_html/play-online/js/net/truck-rules.js';
import { DEEDS, LEGEND, PARTY, SPOTS, deedsFor, helpFor } from '../../public_html/play-online/js/net/climb-rules.js';

const town = (...names) => { let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; }); return { c, r, sent, wait: (ms) => { t += ms; c.tick(1); }, fx: (id, type) => sent.filter(([i, m]) => i === id && m.t === 'fx' && m.type === type).map(([, m]) => m.data), news: () => sent.filter(([, m]) => m.t === 'news').map(([, m]) => m) }; };
const ok = (x) => { assert.ok(!x.err, x.err); return x; };
const rich = (r, n) => { r.s.savings = n; r.changed(); };

test('every rank has everything that goes by rank', () => {
  assert.equal(JOB_PAY.length, RANKS.length); RANKS.forEach((r, i) => { assert.ok(fairPrice(i) > (i ? fairPrice(i - 1) : 0)); if (i) { assert.ok(r.at > RANKS[i - 1].at); assert.ok(r.living > RANKS[i - 1].living); assert.ok(JOB_PAY[i] > JOB_PAY[i - 1]); } for (const d of r.deeds || []) assert.ok(DEEDS[d]); });
  for (const id in ITEMS) { assert.equal(VALUES.items[id], ITEMS[id].value); for (const p of [ITEMS[id].part, ...ITEMS[id].decoys]) assert.ok(PART_NAMES[p]); assert.ok(!ITEMS[id].decoys.includes(ITEMS[id].part)); }
});
test('money alone stops at Empire Builder, and deeds open the way', () => {
  const { c, r: [a], wait, fx, news } = town('Ana'); rich(a, 2e7); wait(1000); assert.equal(RANKS[a.topRank()].name, 'Empire Builder'); assert.equal(RANKS[a.rankIndex()].name, 'Empire Builder'); assert.ok(news().some((m) => m.text === 'Ana is now an Empire Builder'));
  for (const id of ['lemon', 'coffee']) { c.shops[id].slices = { [a.id]: 6 }; c.shops[id].open = true; } wait(1000); assert.deepEqual(a.s.deeds, ['bosses']); assert.equal(a.topRank(), 5);
  a.s.pals.push({ uid: 9, kind: 'pup', name: 'Bo', xp: 14, did: {} }); wait(1000); assert.equal(RANKS[a.topRank()].name, 'Tycoon'); assert.deepEqual(fx(a.id, 'ranked').map((d) => d.rank), [5, 6]);
  a.s.pals = []; c.shops.lemon.slices = {}; wait(1000); assert.equal(a.topRank(), 6, 'a deed stays done'); assert.ok(deedsFor(a, 6).every((d) => d.done)); assert.equal(fx(a.id, 'deed').length, 2);
});
test('somebody who was rich before the new ranks keeps their rank, without news', () => {
  const { c, r: [a] } = town('Ana'); rich(a, 3e6); const d = JSON.parse(JSON.stringify(c.pack())); for (const p of Object.values(d.people)) { delete p.s.peak; delete p.s.deeds; } delete d.city.legends;
  const sent = []; const e = new City(d, { send: (id, m) => sent.push(m) }); const b = e.people[a.id]; assert.equal(b.topRank(), 5); assert.deepEqual(b.s.deeds, []); e.connect(b); e.tick(1); assert.ok(!sent.some((m) => m.t === 'news' || (m.t === 'fx' && m.type === 'ranked')));
});
test('a City Legend gets a party and a statue, and both are kept or end as they should', () => {
  const { c, r: [a, b], wait, news, sent } = town('Ana', 'Ben'); a.s.deeds = Object.keys(DEEDS); rich(a, 9999000); wait(1000); assert.equal(a.topRank(), LEGEND - 1); assert.equal(c.party, null); rich(a, 1e7 + 5); wait(1000);
  assert.deepEqual(c.legends, [a.id]); assert.equal(c.party.name, 'Ana'); const m = news().find((x) => /City Legend/.test(x.text)); assert.ok(m.go); const f = sent.filter(([i, x]) => i === b.id && x.t === 'part' && x.name === 'climb').at(-1)[1].data; assert.deepEqual(f.legends, [a.id]); assert.ok(f.party.left > PARTY - 5);
  rich(a, 100); wait(1000); rich(a, 1.2e7); wait(1000); assert.deepEqual(c.legends, [a.id], 'only once'); wait(PARTY * 1000); assert.equal(c.party, null);
  const e = new City(JSON.parse(JSON.stringify(c.pack()))); assert.deepEqual(e.legends, [a.id]); e.putOut(e.people[a.id]); const part = e.feeds().climb; assert.deepEqual(part.legends, []); e.letBack(e.people[a.id]); assert.deepEqual(e.feeds().climb.legends, [a.id]); e.forget(e.people[a.id]); assert.deepEqual(e.feeds().climb.legends, []); assert.ok(!new City(JSON.parse(JSON.stringify(e.pack()))).legends.length); assert.ok(SPOTS.length >= 3);
});
test('a city project can still be helped after it is built, up to what counts as help', () => {
  const { c, r: [a] } = town('Ana'); rich(a, 50000); c.projects.skate.built = true; c.projects.skate.raised = PROJECTS.skate.cost; const fund = c.fund; assert.equal(ok(c.act(a.id, 'chip', ['skate', 5000])).n, helpFor('skate')); assert.equal(c.fund, fund + helpFor('skate')); assert.equal(c.projects.skate.raised, PROJECTS.skate.cost); assert.ok(c.act(a.id, 'chip', ['skate', 100]).err); assert.equal(deedsFor(a, LEGEND)[0].n, 1);
  ok(c.act(a.id, 'chip', ['garden', 10])); assert.equal(deedsFor(a, LEGEND)[0].n, 1, 'ten dollars is not enough'); for (const id of ['garden', 'stage', 'light']) ok(c.act(a.id, 'chip', [id, helpFor(id)])); assert.ok(a.s.deeds.includes('projects'));
});
test('every shop still earns its owners money, and the first one the same as always', () => {
  assert.equal(BIZ.lemon.base, 80); const { c, r: [a] } = town('Ana'); c.weather = 'cloudy'; for (const id of BIZ_ORDER) { const sh = c.shops[id]; sh.slices = { [a.id]: 6 }; sh.open = true; sh.manager = true; } c.trade(840); c.closeShops();
  for (const id of BIZ_ORDER) { const l = c.shops[id].last; assert.ok(l.profit > 0, id); const nights = BIZ[id].cost / l.profit; assert.ok(nights < 30, `${id} takes ${nights} nights`); }
});
test('the dashboard can start and stop a party', () => { const { c, r: [a] } = town('Ana'); const by = { name: 'Boss', owner: true }; const x = control(c, by, 'party', []); assert.ok(!x.err, x.err); assert.ok(c.party); assert.ok(control(c, by, 'party', []).err); assert.ok(!control(c, by, 'end', ['party']).err); assert.equal(c.party, null); assert.ok(a); });
