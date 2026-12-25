// Jumping: how high it goes, and that you always land on something.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newJump, press, rise, airTime, TOP, STEP } from '../../public_html/play-online/js/net/jump.js';

const fly = (j, floor, dt, s) => { let top = j.y; const said = []; for (let t = 0; t < s; t += dt) { const w = rise(j, dt, floor); if (w) said.push(w); top = Math.max(top, j.y); } return { top, said }; };
const on = (h) => (y) => (h <= y ? { y: h } : null);

test('a jump is the same on a fast and on a slow computer', () => { for (const dt of [1 / 144, 1 / 60, 1 / 30, 1 / 20]) { const j = { ...newJump(), y: 0.14 }; press(j); const { top, said } = fly(j, on(0.14), dt, 1.5); assert.ok(Math.abs(top - 0.14 - TOP) < 0.08, `${dt}: ${top}`); assert.deepEqual(said, ['jump', 'land']); assert.equal(j.up, false); assert.equal(j.y, 0.14); } });
test('one press is one jump, and there is no jumping in the air', () => { const j = { ...newJump(), y: 0 }; press(j); fly(j, on(0), 1 / 60, 0.3); const v = j.vy; press(j); rise(j, 1 / 60, on(0)); assert.ok(j.vy < v); });
test('you land on what you reach, and fall past what is too high', () => { for (const [h, ok] of [[1.5, true], [1.8, false]]) { const j = { ...newJump(), y: 0 }; let t = 0; press(j); const f = (y) => (t > 0.1 && h <= y ? { y: h } : 0 <= y ? { y: 0 } : null); for (; t < 1.5; t += 1 / 60) rise(j, 1 / 60, f); assert.equal(j.y, ok ? h : 0); } });
test('a kerb is no jump, and walking off an edge is a fall', () => { const j = { ...newJump(), y: 0.14 }; assert.deepEqual(fly(j, on(0), 1 / 60, 1).said, []); assert.ok(j.y < 0.01 && STEP > 0.14); const k = { ...newJump(), y: 3 }; assert.deepEqual(fly(k, on(0), 1 / 60, 2).said, ['land']); assert.equal(k.y, 0); });
test('higher places leave less time in the air', () => { assert.ok(airTime(0) > airTime(1) && airTime(1) > airTime(1.5) && airTime(1.5) > 0); assert.equal(airTime(2), 0); });
