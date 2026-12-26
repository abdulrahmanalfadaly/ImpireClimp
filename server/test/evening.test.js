// The evening event: it starts on time, once a day, and ends with a party and a prize.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { control, view } from '../control.js';
import { PERMS } from '../../public_html/play-online/js/net/control-rules.js';
import { EVENINGS, whichOn, startOn, dayName, EVENING_TICKETS } from '../../public_html/play-online/js/net/evening-rules.js';

const OWNER = { id: 'owner', name: 'Sami', owner: true, dash: true, can: Object.keys(PERMS) };
function town(clock = [19, 0], what = 'rain') {
  const d = new Date(2026, 11, 26, ...clock); const w = { t: d.getTime(), sent: [] }; const c = new City(null, { send: (id, m) => w.sent.push([id, m]), now: () => w.t, events: true }); const { r } = c.enter({ code: c.code, name: 'Lina', look: {} }); c.connect(r); c.rules.rain = c.rules.hide = c.rules.fires = c.rules.busy = false; c.eveWhat = what;
  const run = (sec, step = 1) => { for (let i = 0; i < sec; i += step) { w.t += step * 1000; c.tick(step); } }; return Object.assign(w, { c, r, run, news: () => c.feed.map((f) => f.text).join('\n') });
}
test('it is announced, starts on time, happens once a day and ends with a party', () => {
  const w = town([19, 45]); w.run(200); assert.ok(!/Coin storm/.test(w.news())); w.run(200); assert.match(w.news(), /Coin storm for everybody in \d+ minutes/); const c = w.c; assert.equal(c.eve, null); w.run(520); assert.equal(c.eve.id, 'rain'); assert.ok(c.live.big && c.live.coins.length === 120); const n = w.r.s.tickets; w.run(120); assert.equal(c.eve, null); assert.ok(c.party); assert.equal(w.r.s.tickets, n + EVENING_TICKETS); assert.ok(w.sent.some(([, m]) => m.type === 'evening'));
  w.run(3000, 5); assert.equal(c.eve, null, 'only once'); assert.equal(c.eveDone, dayName(w.t));
});
test('when nobody is there it waits for a while, and a restart does not repeat it', () => {
  const w = town([19, 58]); w.c.leave(w.r.id); w.run(300); assert.equal(w.c.eve, null); w.c.connect(w.r); w.run(3); assert.ok(w.c.eve); const saved = JSON.parse(JSON.stringify(w.c.pack())); const c2 = new City(saved, { send() {}, now: () => w.t, events: true }); const r2 = Object.values(c2.people)[0]; c2.connect(r2); c2.tick(1); c2.tick(1); assert.equal(c2.eve, null);
  const late = town([20, 40]); late.run(30); assert.equal(late.c.eve, null, 'far too late');
});
test('every kind of evening can start and come to an end', () => {
  for (const id of Object.keys(EVENINGS)) { const w = town([19, 59], id); w.run(65); assert.equal(w.c.eve?.id, id, id); w.run(700); assert.equal(w.c.eve, null, `${id} ends`); assert.ok(w.r.s.tickets >= EVENING_TICKETS); }
  const day = startOn(new Date(2026, 11, 26).getTime(), '20:00'); assert.equal(new Set(Object.keys(EVENINGS).map((_, i) => whichOn(day + i * 864e5, 'mix'))).size, Object.keys(EVENINGS).length);
});
test('the owner picks the time and the event, or starts it right away', () => {
  const w = town([19, 0]); const own = (...a) => control(w.c, OWNER, a[0], a.slice(1)); assert.ok(own('evening', '25:00', 'mix').err); assert.ok(own('evening', '19:02', 'party').err); assert.ok(own('evening', '19:02', 'hide').ok); w.run(125); assert.equal(w.c.eve.id, 'hide'); const v = view(w.c, OWNER, 'events'); assert.ok(JSON.stringify(v).includes('"evening"'));
  const x = town([12, 0]); assert.ok(control(x.c, OWNER, 'eveningNow', []).ok); assert.ok(x.c.eve); x.run(200); assert.equal(x.c.eve, null); assert.equal(x.c.eveDone, null, 'the evening itself still comes'); x.c.rules.evening = false; x.run(8 * 3600 + 60, 20); assert.equal(x.c.eve, null);
});
