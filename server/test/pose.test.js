// Posing for a photo: friends see the pose, those who are near hear about it, and nothing of it is saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';
import { POSES } from '../../public_html/play-online/js/net/pose-rules.js';

function pair() {
  const w = { t: Date.UTC(2026, 11, 26, 9), sent: [] }; const c = new City(null, { send: (id, m) => w.sent.push([id, m]), now: () => w.t }); const [a, b] = ['Lina', 'Omar'].map((name) => { const { r } = c.enter({ code: c.code, name, look: {} }); c.connect(r); return r; });
  const put = (r, x, z, m = 0) => Object.assign(c.on.get(r.id).pos, { x, z, m }); put(a, 0, 20); put(b, 3, 20); return Object.assign(w, { c, a, b, put, heard: () => w.sent.filter(([id, m]) => id === b.id && m.type === 'photo').length });
}
test('a friend who is near hears about the photo, but not again and again', () => {
  const w = pair(); const { c, a } = w; assert.ok(!c.act(a.id, 'pose', ['hero']).err); assert.equal(w.heard(), 1); c.act(a.id, 'pose', ['jump']); c.act(a.id, 'pose', [null]); c.act(a.id, 'pose', ['wave']); assert.equal(w.heard(), 1);
  c.act(a.id, 'pose', [null]); w.t += 61e3; w.put(w.b, 60, 20); c.act(a.id, 'pose', ['wave']); assert.equal(w.heard(), 1, 'too far away');
});
test('everybody sees the pose until the photo is done or the player leaves', () => {
  const w = pair(); const { c, a } = w; const pose = () => c.profile(a).pose; for (const id of Object.keys(POSES)) { c.act(a.id, 'pose', [id]); assert.equal(pose(), id); } c.act(a.id, 'pose', [null]); assert.equal(pose(), undefined);
  for (const bad of ['fly', 'constructor', 7, {}, undefined]) assert.ok(c.act(a.id, 'pose', [bad]).err); assert.equal(pose(), undefined);
  c.act(a.id, 'pose', ['sit']); assert.ok(!JSON.stringify(c.pack()).includes('"pose"')); c.leave(a.id); c.connect(a); assert.equal(pose(), undefined);
});
