import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { balance, petStage, petValue, emptyOffer, offerValue, PET_MAX } from '../../public_html/play-online/js/net/rules.js';

const town = () => {
  let t = 1e12; const sent = []; const c = new City(null, { now: () => t, send: (id, m) => sent.push([id, m]) });
  const join = (name) => { const { r } = c.enter({ code: c.code, name, look: {} }); c.connect(r); return r; };
  return { c, sent, join, skip: (ms) => { t += ms; } };
};
const deal = (w, a, b, mine, theirs) => { w.c.act(a.id, 'tradeAsk', [b.id]); const [id] = [...w.c.trades.keys()]; w.c.act(b.id, 'tradeAnswer', [id, true]); w.c.act(a.id, 'tradeSet', [id, { ...emptyOffer(), ...mine }]); w.c.act(b.id, 'tradeSet', [id, { ...emptyOffer(), ...theirs }]); w.skip(2500); const { ver } = w.c.trades.get(id); const x = w.c.act(a.id, 'tradeOk', [id, ver]); return x.err ? x : w.c.act(b.id, 'tradeOk', [id, ver]); };

test('a pet grows with care, and each kind of care counts once a day', () => {
  const w = town(); const a = w.join('Ana'); a.s.cash = 1000; const { pet } = w.c.act(a.id, 'adopt', ['pup']); assert.equal(petStage(pet), 0); const baby = petValue(pet);
  assert.ok(!w.c.act(a.id, 'care', [pet.uid, 'feed']).err); assert.ok(w.c.act(a.id, 'care', [pet.uid, 'feed']).err); assert.ok(!w.c.act(a.id, 'care', [pet.uid, 'play']).err); assert.ok(w.c.act(a.id, 'care', [pet.uid, 'walk']).err);
  let x = -40; for (let i = 0; i < 130; i++) { x += i % 100 < 50 ? 1 : -1; w.c.move(a.id, [x, 7, 0, 6, 0]); } const p = a.s.pals[0]; assert.equal(p.xp, 3); for (let i = 0; i < 130; i++) { x += i % 100 < 50 ? 1 : -1; w.c.move(a.id, [x, 7, 0, 6, 0]); } assert.equal(p.xp, 3);
  for (let d = 0; d < 12; d++) { w.c.day++; a.link(); w.c.act(a.id, 'care', [p.uid, 'feed']); w.c.act(a.id, 'care', [p.uid, 'play']); } assert.equal(petStage(p), 2); assert.ok(petValue(p) > baby * 2); assert.ok(w.sent.some(([, m]) => m.t === 'fx' && m.type === 'grown'));
});
test('jumping across the map is not a walk', () => { const w = town(); const a = w.join('Ana'); a.s.cash = 500; w.c.act(a.id, 'adopt', ['cat']); for (let i = 0; i < 40; i++) w.c.move(a.id, [i % 2 ? -40 : 40, 7, 0, 6, 0]); assert.equal(a.s.pals[0].xp, 0); });
test('pets and rides move to the other person in a trade, with their age and name', () => {
  const w = town(); const a = w.join('Ana'); const b = w.join('Ben'); a.s.cash = 2000; b.s.cash = 5000; const { pet } = w.c.act(a.id, 'adopt', ['fox']); w.c.act(a.id, 'namePet', [pet.uid, 'Rusty']); a.s.pals[0].xp = 14; b.s.rides.push('scooter'); w.c.act(b.id, 'ride', ['scooter']);
  const r = deal(w, a, b, { pets: [pet.uid] }, { cash: 500, rides: ['scooter'] }); assert.ok(r.done, JSON.stringify(r)); assert.equal(a.s.pals.length, 0); assert.equal(a.s.pet, null); assert.equal(b.s.pals[0].name, 'Rusty'); assert.equal(petStage(b.s.pals[0]), 2); assert.deepEqual(a.s.rides, ['scooter']); assert.equal(b.s.ride, null);
});
test('nobody can end up with too many pets or two of the same ride', () => {
  const w = town(); const a = w.join('Ana'); const b = w.join('Ben'); a.s.cash = b.s.cash = 5000; const { pet } = w.c.act(a.id, 'adopt', ['duck']); for (let i = 0; i < PET_MAX; i++) w.c.act(b.id, 'adopt', ['pup']); assert.ok(w.c.act(b.id, 'adopt', ['pup']).err); assert.match(deal(w, a, b, { pets: [pet.uid] }, {}).err, /no room/); w.c.trades.clear(); a.s.rides.push('board'); b.s.rides.push('board'); assert.match(deal(w, a, b, { rides: ['board'] }, {}).err, /already has/);
});
test('a pet can be a present', () => { const w = town(); const a = w.join('Ana'); const b = w.join('Ben'); a.s.cash = 500; const { pet } = w.c.act(a.id, 'adopt', ['pup']); assert.ok(w.c.act(a.id, 'gift', [b.id, { pets: [pet.uid] }, 'hi']).value > 0); assert.equal(a.s.pals.length, 0); const r = w.c.act(b.id, 'openGift', [w.c.gifts[0].id]); assert.ok(!r.err); assert.equal(b.s.pals[0].uid, pet.uid); });
test('every offer has a value, and the balance says who gives more', () => {
  const w = town(); const a = w.join('Ana'); a.s.cash = 500; const { pet } = w.c.act(a.id, 'adopt', ['pup']); assert.equal(offerValue(a, { ...emptyOffer(), cash: 10, pets: [pet.uid] }), 100); assert.equal(balance(100, 100).side, 0); assert.equal(balance(105, 100).side, 0); assert.equal(balance(200, 100).side, 1); assert.equal(balance(100, 200).side, -1); assert.equal(balance(0, 0).side, 0); assert.equal(balance(200, 100).gap, 100);
});
