// The highest ranks: money and deeds, the statues and the party.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { control, view } from '../control.js';
import { RANKS, ITEMS, PART_NAMES } from '../../public_html/play-online/js/data.js';
import { JOB_PAY, JOBS, PROJECTS } from '../../public_html/play-online/js/content.js';
import { nice } from '../../public_html/play-online/js/state.js';
import { VALUES } from '../../public_html/play-online/js/net/values.js';
import { fairPrice } from '../../public_html/play-online/js/net/truck-rules.js';
import { DEEDS, LEGEND, PARTY, SPOTS, RANK_LEVEL, deedsFor, deedsUpTo, helpFor, worthFor } from '../../public_html/play-online/js/net/climb-rules.js';

const town = (...names) => { let t = 1.7e12; const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), now: () => t }); const r = names.map((name) => { const e = c.enter({ code: c.code, name, look: {} }); c.connect(e.r); return e.r; }); return { c, r, sent, wait: (ms) => { t += ms; c.tick(1); }, fx: (id, type) => sent.filter(([i, m]) => i === id && m.t === 'fx' && m.type === type).map(([, m]) => m.data), news: () => sent.filter(([, m]) => m.t === 'news').map(([, m]) => m) }; };
const ok = (x) => { assert.ok(!x.err, x.err); return x; };
const rich = (r, n) => { r.s.savings = n; r.changed(); };

test('every rank has everything that goes by rank', () => {
  assert.equal(JOB_PAY.length, RANKS.length); RANKS.forEach((r, i) => { assert.ok(fairPrice(i) > (i ? fairPrice(i - 1) : 0)); if (i) { assert.ok(r.at > RANKS[i - 1].at); assert.ok(r.living > RANKS[i - 1].living); assert.ok(JOB_PAY[i] > JOB_PAY[i - 1]); } for (const d of r.deeds || []) assert.ok(DEEDS[d]); });
  for (const id in ITEMS) { assert.equal(VALUES.items[id], ITEMS[id].value); for (const p of [ITEMS[id].part, ...ITEMS[id].decoys]) assert.ok(PART_NAMES[p]); assert.ok(!ITEMS[id].decoys.includes(ITEMS[id].part)); }
});
test('money alone stops at Boss, and deeds open the way', () => {
  const { c, r: [a], wait, fx, news } = town('Ana'); rich(a, 2e7); wait(1000); assert.equal(RANKS[a.topRank()].name, 'Boss'); assert.equal(RANKS[a.rankIndex()].name, 'Boss'); assert.ok(news().some((m) => m.text === 'Ana is now a Boss'));
  for (const id of ['coffee', 'pizza']) ok(c.act(a.id, 'buyCompany', [id])); wait(1000); assert.deepEqual(a.s.deeds, ['companies']); assert.equal(a.topRank(), 2);
  a.s.pals.push({ uid: 9, kind: 'pup', name: 'Bo', xp: 14, did: {} }); wait(1000); assert.equal(RANKS[a.topRank()].name, 'Leader'); assert.equal(fx(a.id, 'ranked').at(-1).rank, 3);
  a.s.pals = []; ok(c.act(a.id, 'sellCompany', ['pizza'])); wait(1000); assert.equal(a.topRank(), 3, 'a deed stays done'); assert.ok(deedsFor(a, 3).every((d) => d.done)); assert.equal(fx(a.id, 'deed').length, 2);
});
test('all six ranks can be reached, one after the other', () => { assert.deepEqual(RANKS.map((r) => [r.name, r.at]), [['Dreamer', 0], ['Hustler', 1000], ['Boss', 50000], ['Leader', 500000], ['Legend', 2e6], ['The GOAT', 1e7]]); const { r: [a], wait } = town('Ana'); const seen = []; for (const { at } of RANKS) { a.s.deeds = Object.keys(DEEDS); rich(a, at + 5); wait(1000); seen.push(a.topRank()); } assert.deepEqual(seen, [0, 1, 2, 3, 4, 5]); });
test('somebody who was rich before the new ranks keeps their rank, without news', () => {
  const { c, r: [a] } = town('Ana'); rich(a, 3e6); const d = JSON.parse(JSON.stringify(c.pack())); for (const p of Object.values(d.people)) { delete p.s.peak; delete p.s.deeds; } delete d.city.legends;
  const sent = []; const e = new City(d, { send: (id, m) => sent.push(m) }); const b = e.people[a.id]; assert.equal(b.topRank(), 2); assert.deepEqual(b.s.deeds, []); e.connect(b); e.tick(1); assert.ok(!sent.some((m) => m.t === 'news' || (m.t === 'fx' && m.type === 'ranked')));
});
test('The GOAT gets a party and a statue, and both are kept or end as they should', () => {
  const { c, r: [a, b], wait, news, sent } = town('Ana', 'Ben'); a.s.deeds = Object.keys(DEEDS); rich(a, 9999000); wait(1000); assert.equal(a.topRank(), LEGEND - 1); assert.equal(c.party, null); rich(a, 1e7 + 5); wait(1000);
  assert.deepEqual(c.legends, [a.id]); assert.equal(c.party.name, 'Ana'); const m = news().find((x) => /The GOAT/.test(x.text)); assert.ok(m.go); const f = sent.filter(([i, x]) => i === b.id && x.t === 'part' && x.name === 'climb').at(-1)[1].data; assert.deepEqual(f.legends, [a.id]); assert.ok(f.party.left > PARTY - 5);
  rich(a, 100); wait(1000); rich(a, 1.2e7); wait(1000); assert.deepEqual(c.legends, [a.id], 'only once'); wait(PARTY * 1000); assert.equal(c.party, null);
  const e = new City(JSON.parse(JSON.stringify(c.pack()))); assert.deepEqual(e.legends, [a.id]); e.putOut(e.people[a.id]); const part = e.feeds().climb; assert.deepEqual(part.legends, []); e.letBack(e.people[a.id]); assert.deepEqual(e.feeds().climb.legends, [a.id]); e.forget(e.people[a.id]); assert.deepEqual(e.feeds().climb.legends, []); assert.ok(!new City(JSON.parse(JSON.stringify(e.pack()))).legends.length); assert.ok(SPOTS.length >= 3);
});
test('a city project can still be helped after it is built, up to what counts as help', () => {
  const { c, r: [a] } = town('Ana'); rich(a, 50000); c.projects.skate.built = true; c.projects.skate.raised = PROJECTS.skate.cost; const fund = c.fund; assert.equal(ok(c.act(a.id, 'chip', ['skate', 5000])).n, helpFor('skate')); assert.equal(c.fund, fund + helpFor('skate')); assert.equal(c.projects.skate.raised, PROJECTS.skate.cost); assert.ok(c.act(a.id, 'chip', ['skate', 100]).err); assert.equal(deedsFor(a, LEGEND)[0].n, 1);
  ok(c.act(a.id, 'chip', ['garden', 10])); assert.equal(deedsFor(a, LEGEND)[0].n, 1, 'ten dollars is not enough'); for (const id of ['garden', 'stage', 'light']) ok(c.act(a.id, 'chip', [id, helpFor(id)])); assert.ok(a.s.deeds.includes('projects'));
});
test('the dashboard can start and stop a party', () => { const { c, r: [a] } = town('Ana'); const by = { name: 'Boss', owner: true }; const x = control(c, by, 'party', []); assert.ok(!x.err, x.err); assert.ok(c.party); assert.ok(control(c, by, 'party', []).err); assert.ok(!control(c, by, 'end', ['party']).err); assert.equal(c.party, null); assert.ok(a); });
const OWNER = { id: 'owner', name: 'Sami', owner: true, dash: true, can: [] }; const own = (c, name, ...a) => control(c, OWNER, name, a); const seenOn = (c, r) => view(c, OWNER, 'person', r.id);
test('the dashboard moves somebody up to any rank in one click, and everything goes with it', () => {
  for (let n = 1; n <= LEGEND; n++) {
    const { c, r: [a, b], wait, fx } = town('Ana', 'Ben'); wait(1000); const x = ok(own(c, 'rankUp', a.id, n)); assert.match(x.did, new RegExp(`moved Ana up to ${RANKS[n].name}`)); assert.equal(a.rankIndex(), n); assert.equal(a.topRank(), n); assert.equal(seenOn(c, a).rank, RANKS[n].name);
    assert.ok(a.net() >= RANKS[n].at && a.net() < (RANKS[n + 1]?.at ?? Infinity)); assert.equal(a.s.level, RANK_LEVEL[n]); assert.ok(a.s.picks <= 14); assert.deepEqual([...a.s.deeds].sort(), deedsUpTo(n).sort()); assert.equal(a.jobPay('delivery'), nice(JOB_PAY[n] * (JOBS.delivery.x || 1) * a.rested())); assert.equal(a.s.cash, 50, 'the money is on the card, so nobody can steal it'); assert.equal(a.s.week, 0);
    wait(1000); assert.deepEqual(fx(a.id, 'ranked').map((d) => d.rank), [n], 'one message, for the rank they got'); assert.equal(fx(a.id, 'deed').length, 0); assert.equal(b.rankIndex(), 0); assert.deepEqual(c.legends, n === LEGEND ? [a.id] : []); assert.equal(!!c.party, n === LEGEND);
    assert.match(own(c, 'rankUp', a.id, n).err, /already/); const e = new City(JSON.parse(JSON.stringify(c.pack()))); assert.equal(e.people[a.id].topRank(), n);
  }
});
test('moving up can be taken back, newest first, and leaves what somebody did themselves', () => {
  const { c, r: [a], wait } = town('Ana'); wait(1000); const start = JSON.stringify([a.net(), a.topRank(), a.s.level, a.s.picks, a.s.deeds, a.s.step, a.s.floors, a.s.cash]); const now = () => JSON.stringify([a.net(), a.topRank(), a.s.level, a.s.picks, a.s.deeds, a.s.step, a.s.floors, a.s.cash]);
  ok(own(c, 'rankUp', a.id, 1)); const one = seenOn(c, a).lifted.at; wait(1000); const mid = now(); ok(own(c, 'rankUp', a.id, LEGEND)); const two = seenOn(c, a).lifted.at; wait(1000); assert.ok(c.party); a.s.history.push({ day: 1, net: a.net(), profit: 0 });
  assert.match(own(c, 'undo', one).err, /newest/); ok(own(c, 'undo', two)); assert.equal(now(), mid); assert.deepEqual(c.legends, []); assert.equal(c.party, null); assert.equal(new City(JSON.parse(JSON.stringify(c.pack()))).people[a.id].topRank(), 1, 'also after a restart'); ok(own(c, 'undo', one)); assert.equal(now(), start); assert.equal(seenOn(c, a).lifted, null); wait(1000); assert.equal(now(), start);
  // Money that was spent on a company stays in the company, and a deed they really did stays done.
  ok(own(c, 'rankUp', a.id, 3)); for (const id of ['coffee', 'pizza']) ok(c.act(a.id, 'buyCompany', [id])); const x = ok(own(c, 'undo', seenOn(c, a).lifted.at)); assert.match(x.more, /already spent/); assert.deepEqual(a.s.deeds, ['companies']); assert.ok(a.s.savings >= 0 && a.s.cash >= 0 && a.topRank() < 3);
});
test('somebody who is away, owes money or is rich already can be moved up too', () => {
  const { c, r: [a, b, d], wait, fx } = town('Ana', 'Ben', 'Dan'); a.s.loan = 90; c.leave(a.id); assert.match(ok(own(c, 'rankUp', a.id, 2)).more, /come back/); assert.equal(a.rankIndex(), 2); c.connect(a); wait(1000); assert.equal(fx(a.id, 'ranked').at(-1).rank, 2);
  rich(b, 3e6); wait(1000); assert.equal(b.topRank(), 2); const net = b.net(); ok(own(c, 'rankUp', b.id, 4)); assert.equal(b.net(), net, 'no money for somebody who has enough'); assert.equal(b.rankIndex(), 4); RANKS.forEach((r, i) => assert.ok(!i || worthFor(i) > r.at)); for (const bad of [0, 6, 'x', null, undefined]) assert.ok(own(c, 'rankUp', d.id, bad).err); c.putOut(d); assert.ok(own(c, 'rankUp', d.id, 1).err);
});
