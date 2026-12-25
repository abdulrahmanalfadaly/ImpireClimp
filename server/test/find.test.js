// The search on the map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { find } from '../../public_html/play-online/js/net/find.js';

const LIST = [['Climb Bank', 'Downtown', 'money savings'], ['Bubble Wash', 'Downtown', 'car job'], ['City Museum', 'Market Square', 'rare things'], ['Gift Shop', 'Market Square', 'presents'], ['Colour floor', 'Fun Park', 'game'], ['Big wheel', 'Fun Park', 'ferris ride'], ['Karts', 'Fun Park', 'race cars'], ['Fun Park', '', 'rides'], ['Threads & Paws', 'Downtown', 'clothes pets'], ["Zaid's house", 'Homes', '']].map(([name, area, words]) => ({ name, area, find: words }));
const first = (q) => find(LIST, q)[0]?.name;

test('a place is found by its name, half of it, or with a mistake in it', () => {
  for (const [q, name] of [['Climb Bank', 'Climb Bank'], ['bank', 'Climb Bank'], ['the bank', 'Climb Bank'], ['  CITY mus', 'City Museum'], ['musuem', 'City Museum'], ['bubbel', 'Bubble Wash'], ['color floor', 'Colour floor'], ['threads and paws', 'Threads & Paws'], ['zaids', "Zaid's house"], ['k', 'Karts']]) assert.equal(first(q), name, q);
});
test('a place is found by what you do there and by its area', () => {
  assert.equal(first('ferris wheel'), 'Big wheel'); assert.equal(first('clothes'), 'Threads & Paws'); assert.equal(first('fun park'), 'Fun Park'); assert.deepEqual(find(LIST, 'market square').map((p) => p.name).sort(), ['City Museum', 'Gift Shop']);
});
test('nothing is made up', () => {
  for (const q of ['', '   ', '!!', 'zzzz', 'bank zzzz']) assert.deepEqual(find(LIST, q), [], q); assert.ok(find(LIST, 'a', 3).length <= 3);
});
