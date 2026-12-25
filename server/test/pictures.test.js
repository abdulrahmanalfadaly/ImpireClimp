// The stored pictures on the buttons. A picture that is missing would be drawn while somebody plays, and that stops the game for a moment.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BIZ_ORDER, LEVELS } from '../../public_html/play-online/js/data.js';

const DIR = new URL('../../public_html/play-online/tex/t/', import.meta.url);
const list = JSON.parse(fs.readFileSync(new URL('list.json', DIR)));

test('the list of pictures names exactly the files that are there', () => {
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)); assert.deepEqual([...list].sort(), files.sort());
});
test('every company has its building at every level and the face of whoever runs it', () => {
  for (const id of BIZ_ORDER) for (const p of [`boss-${id}`, ...LEVELS.map((_, i) => `place-${id}-${i + 1}`)]) assert.ok(list.includes(p), p);
});
test('nothing is left of the lemonade cart and the flats', () => { assert.deepEqual(list.filter((p) => /^(place|boss)-(lemon|flats)/.test(p)), []); });
