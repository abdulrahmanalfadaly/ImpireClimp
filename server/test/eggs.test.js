import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { PETS } from '../../public_html/play-online/js/content.js';
import { petStage, petValue, petTitle, valueOf, PET_MAX } from '../../public_html/play-online/js/net/rules.js';
import { odds, hatch, isEgg, forSale, seasonOf, seasonEnds, RARITY, WISHES } from '../../public_html/play-online/js/net/pets-rules.js';

const town = (...names) => { let t = Date.UTC(2027, 0, 10); const sent = []; const c = new City(null, { send: (id, m) => sent.push([id, m]), events: false, now: () => t }); return { c, sent, wait: (ms) => { t += ms; }, r: names.map((n) => { const { r } = c.enter({ code: c.code, name: n, look: {} }); c.connect(r); r.s.cash = 1e5; return r; }) }; };
test('the odds of every egg add up and are worth less than the egg costs', () => { for (const id of Object.keys(PETS).filter(isEgg)) { const l = odds(id); assert.ok(Math.abs(l.reduce((a, [, c]) => a + c, 0) - 1) < 1e-9, id); assert.ok(l.every(([k]) => !isEgg(k))); assert.ok(l.reduce((a, [k, c]) => a + c * valueOf('pets', k), 0) < PETS[id].cost, id); assert.ok(hatch(id, 0.999999999) in PETS); } for (const id in PETS) assert.ok(isEgg(id) || RARITY[PETS[id].rarity], id); });
test('every pet can be found somewhere', () => { const all = new Set(Object.keys(PETS).filter((id) => !PETS[id].only)); for (const e of Object.keys(PETS).filter(isEgg)) odds(e).forEach(([k]) => all.add(k)); assert.equal(all.size, Object.keys(PETS).length); });
test('seasons follow the calendar', () => { const at = (m, d = 15) => new Date(2027, m, d).getTime(); assert.deepEqual([0, 2, 5, 8, 11].map((m) => seasonOf(at(m))), ['winter', 'spring', 'summer', 'autumn', 'winter']); assert.equal(new Date(seasonEnds(at(11))).getMonth(), 2); assert.equal(new Date(seasonEnds(at(0))).getMonth(), 2); assert.ok(forSale('winteregg', at(0)) && !forSale('winteregg', at(5)) && !forSale('dragon', at(0))); });
test('an egg opens after three kinds of care', () => {
  const { c, sent, r: [a] } = town('Ana'); assert.ok(c.act(a.id, 'adopt', ['dragon']).err); assert.ok(c.act(a.id, 'adopt', ['summeregg']).err); const { pet } = c.act(a.id, 'adopt', ['egg']); assert.equal(a.s.cash, 1e5 - 400); assert.equal(petTitle(pet), 'City egg'); assert.ok(c.act(a.id, 'namePet', [pet.uid, 'Eggy']).err); c.act(a.id, 'care', [pet.uid, 'feed']); assert.ok(c.act(a.id, 'care', [pet.uid, 'feed']).err); c.act(a.id, 'care', [pet.uid, 'play']); assert.ok(isEgg(a.s.pals[0].kind)); let x = -40; for (let i = 0; i < 130; i++) { x += i % 100 < 50 ? 1 : -1; c.move(a.id, [x, 7, 0, 6, 0]); }
  const p = a.s.pals[0]; assert.ok(!isEgg(p.kind)); assert.equal(p.xp, 0); assert.equal(a.s.pet, p.kind); assert.ok(sent.some(([, m]) => m.type === 'hatched'));
});
test('eggs can be traded like pets', () => { const { c, r: [a, b] } = town('Ana', 'Ben'); const { pet } = c.act(a.id, 'adopt', ['egg']); assert.equal(petValue(pet), 400); assert.ok(!c.act(a.id, 'gift', [b.id, { pets: [pet.uid] }, '']).err); const g = c.gifts[0]; assert.ok(!c.act(b.id, 'openGift', [g.id]).err); assert.equal(b.s.pals[0].kind, 'egg'); });
test('four stars make one shining pet', () => {
  const { c, r: [a] } = town('Ana'); for (let i = 0; i < 4; i++) c.act(a.id, 'adopt', ['pup']); const [p, ...rest] = a.s.pals; assert.ok(c.act(a.id, 'mixPets', [p.uid]).err); a.s.pals.forEach((x) => { x.xp = 28; }); const four = a.s.pals.reduce((s, x) => s + petValue(x), 0); c.act(a.id, 'mixPets', [p.uid]); assert.equal(a.s.pals.length, 1); assert.equal(petStage(p), 4); assert.ok(petValue(p) > four); assert.ok(c.act(a.id, 'mixPets', [p.uid]).err); assert.equal(rest.length, 3);
  const d = new City(JSON.parse(JSON.stringify(c.pack()))); assert.equal(petStage(d.people[a.id].s.pals[0]), 4); assert.equal(PET_MAX, 8);
});
test('a wish comes true when you go there', () => {
  const { c, sent, wait, r: [a] } = town('Ana'); c.act(a.id, 'adopt', ['pup']); c.tick(0.6); assert.equal(a.s.wish, null); wait(3e4); c.tick(0.6); assert.ok(WISHES[a.s.wish.at]); const [x, z] = WISHES[a.s.wish.at].at; const cash = a.s.cash; c.move(a.id, [x, z, 0, 0, 0]); c.tick(0.6); assert.equal(a.s.wish, null); assert.equal(a.s.pals[0].xp, 1); assert.ok(a.s.cash > cash); assert.ok(sent.some(([, m]) => m.type === 'wished'));
  let n = 1; for (let i = 0; i < 20; i++) { wait(1e5); c.tick(0.6); if (!a.s.wish) continue; c.move(a.id, [...WISHES[a.s.wish.at].at, 0, 0, 0]); c.tick(0.6); n++; } assert.equal(n, 4); c.act(a.id, 'pet', [0]); c.tick(0.6); assert.equal(a.s.wish, null);
});
