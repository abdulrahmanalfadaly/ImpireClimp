// The terminal: keys, clicks, commands and what is on the screen, without a real screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Terminal } from '../terminal/ui.js';
import { width, clean, cut, wrap, paint } from '../terminal/text.js';

const city = (more) => ({ name: 'Climb City', link: 'http://192.168.1.20:8090/?city=ABC234', wifi: true, people: ['Omar'], total: 3, plan: null, run: 'a', ...more });
const news = (phase = 'open', more = {}) => ({ phase, for: 65000, problem: null, city: ['open'].includes(phase) ? city() : null, set: { auto: true, again: true, copies: false }, news: { list: [] }, lines: [], ...more });
function make(v = news(), size = {}) {
  const did = []; let t = 1e6; const ui = new Terminal({ cols: 100, rows: 30, ...size, now: () => t, press: async (...a) => { did.push(a); return a[0] === 'look' ? { err: 'No internet' } : {}; }, leave: () => did.push(['leave']), copy: (x) => did.push(['copy', x]), window: () => did.push(['window']) }); ui.state(v);
  const text = () => ui.frame().lines.map((l) => l.map(([x]) => x).join('')).join('\n');
  const click = (words, off) => { const rows = text().split('\n'); const y = rows.findIndex((r) => r.includes(words)); assert.ok(y >= 0, `${words} is not there:\n${rows.join('\n')}`); const x = width(rows[y].slice(0, rows[y].indexOf(words))) + 2; ui.feed(`\x1b[<0;${x};${y + 1}M`); if (off) ui.feed(`\x1b[<32;1;1M\x1b[<0;1;1m`); else ui.feed(`\x1b[<0;${x};${y + 1}m`); };
  return { ui, did, text, click, later: (ms) => { t += ms; } };
}

test('text: width, cutting, wrapping, and nothing that can take over the screen', () => {
  assert.equal(width('سامي'), 4); assert.equal(width('👑a'), 3); assert.equal(width('漢字'), 4); assert.equal(cut('Bigger boats', 7), 'Bigger…'); assert.deepEqual(wrap('one two three', 7), ['one two', 'three']); assert.deepEqual(wrap('abcdefgh', 3), ['abc', 'def', 'gh']); assert.deepEqual(wrap('', 5), ['']);
  assert.equal(clean('\x1b[2J\x1b]0;x\x07Om\x07ar\r\n\u202e'), 'Omar'); assert.ok(!/[\r\n]/.test(paint([['a', 'gold']])));
});

test('every size fits the screen, whatever is going on', () => {
  const long = Array.from({ length: 30 }, (_, i) => ({ n: i, at: 1e6, text: `Line ${i} `.repeat(12), kind: ['did', 'who', 'bad', ''][i % 4] })); const all = [news(), news('closed', { problem: 'SyntaxError: no\nmore' }), news('elsewhere'), news('opening'), news('open', { city: city({ plan: { in: 30000, words: 'Boats' }, people: ['سامي', '漢字', 'A👑'] }), news: { list: ['One', 'Two'] } })];
  for (const cols of [20, 40, 57, 100, 180]) for (const rows of [5, 12, 18, 26, 50]) for (const v of all) for (const type of ['', '/', 'hello', '/restart', '/close\r', '/settings\r', '/qr\r', '/help\r']) { const { ui } = make({ ...v, lines: long }, { cols, rows }); ui.feed(type); const f = ui.frame(); const what = `${cols}x${rows} ${v.phase} ${type.trim()}`; assert.ok(f.lines.length <= rows, `${what}: ${f.lines.length} lines`); for (const l of f.lines) assert.ok(width(l.map(([x]) => x).join('')) <= cols, `${what}: ${l.map(([x]) => x).join('')}`); if (f.cursor) assert.ok(f.cursor.x < cols && f.cursor.y < f.lines.length, what); }
});

test('nothing closes the city by accident', () => {
  const { ui, did, text, click, later } = make(); ui.feed('\r\r\r'); assert.deepEqual(did, []);
  // Closing always asks, and Enter keeps it open.
  click('Close the city'); assert.match(text(), /Omar is playing right now/); ui.feed('\r'); assert.deepEqual(did, []); ui.feed('/close\r'); assert.match(text(), /Keep it open/); ui.feed('\x1b'); ui.flush(); assert.doesNotMatch(text(), /Keep it open/); assert.deepEqual(did, []);
  // Sliding off a button is a way out, and so is a right click.
  click('Play', true); assert.deepEqual(did, []); click('Close the city', true); assert.doesNotMatch(text(), /Keep it open/);
  // Pasting never presses Enter. Ctrl+C has to be pressed twice, and only leaves the terminal.
  ui.feed('\x1b[200~close\rclose\r\x1b[201~'); assert.match(text(), /close close/); ui.feed('\x03'); assert.doesNotMatch(text(), /close close/); ui.feed('\x03'); assert.match(text(), /again to leave/); later(5000); ui.feed('\x03'); assert.deepEqual(did, []); ui.feed('\x03'); assert.deepEqual(did, [['leave']]);
  click('Close the city'); click('2. Close the city'); assert.deepEqual(did.at(-1), ['close']);
});

test('buttons, commands and the list', async () => {
  const { ui, did, text, click } = make(); click('Play'); click('Dashboard'); ui.feed('\t\t\r'); assert.deepEqual(did, [['play'], ['board'], ['board']]); did.length = 0;
  ui.feed('/'); assert.match(text(), /\/restart/); ui.feed('da'); assert.match(text(), /\/dashboard/); assert.doesNotMatch(text(), /\/restart/); ui.feed('\r'); ui.feed('play\r'); ui.feed('/restart 30 New boats!\r'); assert.deepEqual(did, [['board'], ['play'], ['restart', 30, 'New boats!']]); did.length = 0;
  ui.feed('/'); click('/link'); assert.deepEqual(did, [['copy', city().link]]); did.length = 0; ui.feed('/constructor\r'); assert.match(text(), /no command "constructor"/); ui.feed('/restart soon\r'); assert.match(text(), /Start with the seconds/); ui.feed('/window\r'); assert.deepEqual(did, [['window']]); did.length = 0;
  ui.feed('/restart\r'); ui.feed('4'); assert.deepEqual(did, [['restart', 0, '']]); did.length = 0; ui.feed('/check\r'); await null; await null; assert.match(text(), /No internet/); ui.feed('/settings\r'); ui.feed('3'); await null; assert.deepEqual(did.at(-1), ['set', 'copies', true]); assert.match(text(), /4\. Done/); ui.feed('4'); assert.doesNotMatch(text(), /4\. Done/);
});

test('typing: editing, history, and keys that arrive in pieces', () => {
  const { ui, text } = make(); ui.feed('helo\x1b['); ui.feed('Dl'); ui.feed('\x1b[H'); ui.feed('x\x1b[3~h\x1b[F!\x7f'); assert.match(text(), /❯ xhello?/); ui.feed('\x15'); ui.feed('who\rlink\r'); ui.feed('\x1b[A\x1b[A'); assert.equal(ui.text.join(''), 'who'); ui.feed('\x1b[B'); assert.equal(ui.text.join(''), 'link'); ui.feed('\x15سامي 👑\x7f'); assert.equal(ui.text.join(''), 'سامي '); ui.feed('\x1bx\x1b[1;5C\x1bOP'); assert.equal(ui.text.join(''), 'سامي ');
  const s = make(news(), { square: true }); assert.match(s.text(), /┌─/); assert.doesNotMatch(s.text(), /[╭❯]/);
});

test('each moment has its own buttons, and an open question goes away when it no longer fits', () => {
  const { ui, text, did, click } = make(); click('Close the city'); ui.state(news('closed')); assert.doesNotMatch(text(), /Keep it open/); assert.match(text(), /The city is closed/); click('Open the city'); assert.deepEqual(did, [['open']]); ui.state(news('closed', { news: { list: ['Boats'] } })); click('Update and open'); assert.deepEqual(did.at(-1), ['update']);
  ui.state(news('elsewhere')); click('Move it here'); assert.deepEqual(did.at(-1), ['move']); ui.state(news('open', { city: city({ plan: { in: 24000, words: '' } }) })); assert.match(text(), /Restarting in 0:24/); click('Call it off'); assert.deepEqual(did.at(-1), ['restartOff']); ui.lost = true; assert.match(text(), /One moment/);
});
