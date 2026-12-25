// Telling open pages about new files: only when they are all there, and never when the city itself has to restart for them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Fresh, loads } from '../fresh.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

test('the city knows which files it uses itself', () => {
  const used = loads(path.join(root, 'server/server.js')).map((f) => path.relative(root, f).replaceAll(path.sep, '/'));
  for (const f of ['server/server.js', 'server/city.js', 'server/parts/rob.js', 'public_html/play-online/js/net/rules.js', 'public_html/play-online/js/net/money-rules.js']) assert.ok(used.includes(f), f);
  for (const f of ['public_html/play-online/js/main.js', 'public_html/play-online/js/net/nametag.js']) assert.ok(!used.includes(f), f);
});

test('open pages hear about new files at the right moment', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fresh-')); t.after(() => fs.rmSync(dir, { recursive: true, force: true })); const web = path.join(dir, 'web'); fs.mkdirSync(path.join(web, 'js'), { recursive: true }); const put = (f, text) => fs.writeFileSync(path.join(dir, f), text);
  put('main.js', "import { a } from './web/js/rules.js';\n"); put('web/js/rules.js', 'export const a = 1;\n'); put('web/js/look.js', 'one'); const told = []; const f = await new Fresh({ web, main: path.join(dir, 'main.js'), tell: (b) => told.push(b) }).start(1e8); t.after(() => clearInterval(f.timer)); const first = f.build;
  await f.look(); assert.equal(told.length, 0);
  put('web/js/look.js', 'two!'); await f.look(); assert.equal(told.length, 0, 'more files may still be on their way'); put('web/js/more.js', 'new'); await f.look(); assert.equal(told.length, 0); await f.look(); assert.deepEqual(told, [f.build]); assert.notEqual(f.build, first); await f.look(); assert.equal(told.length, 1);
  put('web/js/rules.js', 'export const a = 200;\n'); put('web/js/look.js', 'three'); for (let i = 0; i < 3; i++) await f.look(); assert.equal(told.length, 1, 'the city has to restart for this one');
});
