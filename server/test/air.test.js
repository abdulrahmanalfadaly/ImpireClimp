// Being in the air: how high somebody is goes to everybody, only while they are not on the ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { City } from '../city.js';

test('the height is sent while you are in the air, and gone when you are back on the ground', () => {
  const c = new City(null); const { r } = c.enter({ code: c.code, name: 'Ana', look: {} }); c.connect(r); const at = (...p) => { c.move(r.id, p); return c.positions()[0]; };
  assert.deepEqual(at(1, 2, 0, 0, 0, 0), [r.id, 1, 2, 0, 0, 0]); assert.deepEqual(at(1, 2, 0, 0, 0, 1, 12.345), [r.id, 1, 2, 0, 0, 0, 12.35]); assert.deepEqual(at(1, 2, 0, 0, 0, 1, 1e6), [r.id, 1, 2, 0, 0, 0, 60]); assert.deepEqual(at(1, 2, 0, 0, 0, 1, -5), [r.id, 1, 2, 0, 0, 0, 0]); assert.deepEqual(at(1, 2, 0, 0, 0, 0), [r.id, 1, 2, 0, 0, 0]);
});
