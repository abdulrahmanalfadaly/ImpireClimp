// The wardrobe: changing your look, and keeping outfits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { OUTFITS, saneLook, withHair } from '../../public_html/play-online/js/net/look-rules.js';

const town = () => { const c = new City(null, { send() {}, now: () => 1.7e12 }); const { r } = c.enter({ code: c.code, name: 'Lina', look: {} }); c.connect(r); return { c, r, act: (...a) => c.act(r.id, a[0], a.slice(1)) }; };

test('a look is changed at any time, and nonsense becomes something normal', () => {
  const { r, act } = town(); assert.ok(!act('look', { skin: 3, shirt: '#22c58b', hair: 'curly', hairColor: '#7a3cff', pants: '#c8a676', shoes: '#ff5d47', evil: 1 }).err);
  assert.deepEqual(r.s.player.look, { skin: 3, shirt: '#22c58b', hair: 'curly', hairColor: '#7a3cff', pants: '#c8a676', shoes: '#ff5d47' });
  act('look', { skin: 99, shirt: 'red"><b>', hair: '__proto__', pants: ['#ffffff'] }); assert.deepEqual(r.s.player.look, saneLook({ skin: 4 })); act('look'); assert.deepEqual(r.s.player.look, saneLook({}));
});
test('a cap gets its own colour, and hair keeps its colour', () => {
  const purple = { ...saneLook({}), hairColor: '#7a3cff' }; assert.equal(withHair(purple, 'long').hairColor, '#7a3cff'); const cap = withHair(purple, 'cap'); assert.equal(cap.hairColor, '#2e9bff'); assert.equal(withHair(cap, 'short').hairColor, '#3a2417');
});
test('outfits are saved, worn again and removed, without what you gave away', () => {
  const { r, act } = town(); r.s.style.push('shades', 'beanie'); act('wear', 'shades'); act('wear', 'beanie'); act('look', { skin: 2, shirt: '#22c58b' }); assert.ok(!act('outfitSave').err); assert.ok(act('outfitSave').err, 'the same outfit twice');
  act('wear', 'beanie'); act('look', { skin: 0, shirt: '#ff5d47' }); r.s.style = ['shades']; assert.ok(!act('outfitWear', 0).err); assert.equal(r.s.player.look.shirt, '#22c58b'); assert.equal(r.s.player.look.skin, 0, 'your skin stays'); assert.deepEqual(r.s.wear, { face: 'shades' });
  for (const i of [5, -1, 'length', '0', null]) { assert.ok(act('outfitWear', i).err); assert.ok(act('outfitDrop', i).err); }
  for (let i = 1; i < OUTFITS; i++) { act('look', { shirt: `#00000${i}` }); assert.ok(!act('outfitSave').err); } act('look', { shirt: '#123456' }); assert.ok(act('outfitSave').err, 'full'); assert.ok(!act('outfitDrop', 0).err); assert.equal(r.s.outfits.length, OUTFITS - 1);
});
