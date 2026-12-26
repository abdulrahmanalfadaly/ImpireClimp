// The collection book: what it remembers, when a page is full, and its prize.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { PAGES, PAGE_IDS, extra, pageOf } from '../../public_html/play-online/js/net/book-rules.js';
import { FURNITURE } from '../../public_html/play-online/js/content.js';

function town(data) {
  const w = { sent: [] }; const c = new City(data || null, { send: (id, m) => w.sent.push([id, m]) }); w.c = c; w.act = (x, name, ...a) => { x.last = 0; return c.act(x.id, name, a); }; w.tick = () => { for (let i = 0; i < 6; i++) c.tick(0.25); }; w.found = () => w.sent.filter(([, m]) => m.type === 'found').map(([, m]) => m.data); return w;
}
const move = (w, name) => { const e = w.c.enter({ code: w.c.code, name, look: {} }); w.c.connect(e.r); return e.r; };

test('things stay in the book after you sold them', () => {
  const w = town(); const r = move(w, 'Lina'); w.tick(); assert.equal(w.found().length, 0); const it = w.c.rare('bike', 'gold'); r.s.shelf.push(it); r.put(1e4); assert.ok(!w.act(r, 'buyStyle', 'beanie').err); w.tick();
  assert.deepEqual(w.found()[0].got.sort(), [['rare', 'bike-gold'], ['wear', 'beanie']]); r.s.shelf.splice(r.s.shelf.indexOf(it), 1); w.tick(); assert.equal(pageOf(r.s, 'rare').n, 1); assert.equal(w.found().length, 1);
  const again = town(JSON.parse(JSON.stringify(w.c.pack()))); const o = again.c.people[r.id]; again.c.connect(o); assert.equal(pageOf(o.s, 'rare').n, 1); again.tick(); assert.equal(again.found().length, 0, 'old things are not news');
});
test('an egg is not a pet yet', () => { const w = town(); const r = move(w, 'Lina'); r.s.pals.push({ uid: 9, kind: 'egg', name: 'City egg', xp: 0, did: {} }); w.tick(); assert.equal(pageOf(r.s, 'pets').n, 0); r.s.pals[0].kind = 'panda'; w.tick(); assert.equal(pageOf(r.s, 'pets').n, 1); });
test('a full page gives its prize once, and says so once', () => {
  const w = town(); const r = move(w, 'Lina'); assert.ok(w.act(r, 'page', 'murals').err); assert.ok(w.act(r, 'page', 'nothing').err); r.s.murals = PAGES.murals.ids.map(Number); w.tick(); w.tick(); assert.deepEqual(w.found().map((d) => d.full), [['murals']]);
  const money = r.funds(); const t = r.s.tickets; const got = w.act(r, 'page', 'murals'); assert.ok(got.pay > 0); assert.ok(r.funds() > money); assert.equal(r.s.tickets, t + PAGES.murals.tickets); assert.ok(r.s.home.store.includes('trophymural')); assert.ok(w.act(r, 'page', 'murals').err); assert.equal(r.s.home.store.filter((x) => x === 'trophymural').length, 1);
});
test('every page can be filled, and the pets of the seasons are extra', () => {
  for (const p of PAGE_IDS) { assert.ok(FURNITURE[PAGES[p].trophy].won, p); assert.equal(new Set(PAGES[p].ids).size, PAGES[p].ids.length); }
  const w = town(); const r = move(w, 'Lina'); r.s.found.pets = PAGES.pets.ids.filter((id) => !extra('pets', id)); r.s.found.rare = [...PAGES.rare.ids]; r.s.found.wear = [...PAGES.wear.ids]; for (const id of PAGES.fish.ids) r.s.fish[id] = 1; for (const p of ['pets', 'rare', 'wear', 'fish']) assert.ok(w.act(r, 'page', p).trophy, p); assert.equal(PAGES.pets.ids.filter((id) => extra('pets', id)).length, 4);
});
test('nobody can buy a trophy', () => { const w = town(); const r = move(w, 'Lina'); r.put(1e6); for (const p of PAGE_IDS) assert.ok(w.act(r, 'buyFur', PAGES[p].trophy).err); });
