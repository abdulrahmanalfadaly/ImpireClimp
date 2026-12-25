// What the terminal looks like and how it reacts to keys and clicks. It knows nothing about the real screen:
// feed() gets what was typed, state() gets the news from window.js, and frame() gives the lines to show.
import { letters, width, clean, cut, wrap } from './text.js';
import { pixels } from '../window/art.js';
import { qr } from '../window/qr.js';

const some = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`; const names = (l) => (l.length > 4 ? `${l.slice(0, 3).join(', ')} and ${l.length - 3} others` : l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
const long = (ms) => { const m = Math.floor(ms / 6e4); return m < 1 ? 'less than a minute' : m < 60 ? some(m, 'minute') : m < 2880 ? some(Math.floor(m / 60), 'hour') : some(Math.floor(m / 1440), 'day'); };
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }; const time = (at) => clean(new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
// Two rows of squares fit in one line of text.
const half = (rows) => Array.from({ length: Math.ceil(rows.length / 2) }, (_, y) => rows[0].map((_x, x) => { const a = rows[y * 2][x]; const b = rows[y * 2 + 1]?.[x]; return a && b ? '█' : a ? '▀' : b ? '▄' : ' '; }).join(''));
const NAME = half(pixels('EMPIRE CLIMB')); const LIMIT = 500;
const ROUND = { tl: '╭', tr: '╮', bl: '╰', br: '╯', at: '❯' }; const SQUARE = { tl: '┌', tr: '┐', bl: '└', br: '┘', at: '>' };

const COMMANDS = [
  ['open', 'Open the city'], ['restart', 'Restart with the newest version. Or: /restart 30 New boats!'], ['close', 'Close the city, after asking you'], ['cancel', 'Call off a restart'], ['update', 'Get the updates that are ready'], ['check', 'Look for updates'],
  ['play', 'Open the game'], ['dashboard', 'Open your dashboard'], ['link', 'Copy the link for other people'], ['qr', 'Show the code that phones can scan'], ['who', 'See who is playing'],
  ['window', 'Go to the window'], ['settings', 'Change how the city opens'], ['password', 'I forgot my dashboard password'], ['clear', 'Empty this screen'], ['help', 'Show every command'], ['exit', 'Leave the terminal. The city stays open'],
];
const SETTINGS = [['auto', 'Open the city when I double-click Empire Climb'], ['again', 'Open it again by itself if it crashes'], ['copies', 'Keep a copy of the city for each of the last 14 days']];

export class Terminal {
  // press(button, ...) presses a button of window.js and gives { err } back. leave, copy and window happen on this computer.
  constructor({ cols = 100, rows = 30, square = false, press, leave, copy, window, now = Date.now }) { Object.assign(this, { cols, rows, press, leave, copy, window, now, g: square ? SQUARE : ROUND, v: null, got: 0, lost: false, log: [], text: [], at: 0, pick: 0, focus: -1, hover: null, down: null, ask: null, up: 0, past: [], back: 0, buf: '', armed: 0, hits: [], drew: 0 }); }

  // ---- news from window.js ----
  state(v) { const old = this.drew; this.v = v; this.got = this.now(); this.lost = false; for (const l of v.lines || []) this.add(l.text, l.kind, l.at); if (this.up && this.drew !== old) this.up += this.drew - old; if (this.focus >= this.buttons().length) this.focus = -1; if (this.ask?.while && !this.ask.while.includes(v.phase)) this.ask = null; }
  add(text, kind = '', at = this.now()) { this.log.push({ text: clean(text), kind, at }); this.drew++; if (this.log.length > LIMIT) this.log.shift(); }
  say(text, bad) { this.up = 0; this.add(text, bad ? 'bad' : 'out'); }
  get phase() { return this.lost || !this.v ? 'wait' : this.v.phase === 'open' && this.v.city?.plan ? 'plan' : this.v.phase; }
  left() { return this.v.city.plan.in - (this.now() - this.got); }
  async do(...a) { const r = await this.press(...a); if (r?.err) this.say(r.err, true); return !r?.err; }

  title() {
    const c = this.v?.city; const name = c && clean(c.name);
    switch (this.phase) {
      case 'open': return ['good', 'The city is open', `${name}. Open for ${long(this.v.for)}.`]; case 'plan': return ['wait', this.left() > 500 ? `Restarting in ${clock(this.left())}` : 'Restarting', c.plan.words ? `Players see: ${clean(c.plan.words)}` : 'Players see the same countdown.'];
      case 'opening': return ['wait', 'Opening the city', 'This takes a few seconds.']; case 'updating': return ['wait', 'Getting the newest version', 'The city opens again in a moment. Players are waiting.']; case 'closing': return ['wait', 'Closing the city', 'Everything is being saved.'];
      case 'elsewhere': return ['wait', 'The city is open in another window', 'Bring it over to get the buttons. Players wait a few seconds.']; case 'closed': return ['stop', 'The city is closed', this.v.problem ? 'It stopped because something went wrong.' : 'Nobody can join until you open it. Everything is saved.']; default: return ['wait', 'One moment', this.lost ? 'Finding the city again.' : ''];
    }
  }
  buttons() {
    const go = (name) => () => this.run(name); const news = this.v?.news?.list.length; const win = ['Window', 'b', go('window')];
    switch (this.phase) {
      case 'open': return [['Play', 'bGold', go('play')], ['Dashboard', 'b', go('dashboard')], [news ? 'Update and restart' : 'Restart', news ? 'bMint' : 'b', go('restart')], ['Close the city', 'bCoral', go('close')], win];
      case 'plan': return [['Call it off', 'bGold', go('cancel')], ['Play', 'b', go('play')], ['Dashboard', 'b', go('dashboard')], ['Close the city', 'bCoral', go('close')], win];
      case 'closed': return [['Open the city', 'bGold', go('open')], ...(news ? [['Update and open', 'bMint', go('update')]] : []), win]; case 'elsewhere': return [['Move it here', 'bGold', () => this.do('move')], win]; default: return [win];
    }
  }

  // ---- commands ----
  menu() { const t = this.text.join(''); if (this.ask || !/^\/\S*$/.test(t)) return []; const k = t.slice(1).toLowerCase(); const l = COMMANDS.filter(([n]) => n.startsWith(k)); return l.length ? l : COMMANDS.filter(([n, w]) => n.includes(k) || w.toLowerCase().includes(k)); }
  type(line) { const t = line.trim(); if (!t) return; if (this.past.at(-1) !== t) this.past.push(t); this.back = this.past.length; this.up = 0; const [, k, rest] = /^\/?(\S*)\s*(.*)$/.exec(t); this.add(t, 'me'); this.run(k.toLowerCase(), rest); }
  run(k, rest = '') {
    const c = this.v?.city; const on = ['open', 'plan'].includes(this.phase); if (!this.v && !['exit', 'help', 'clear'].includes(k)) return this.say('One moment, the city is not here yet.', true); const news = this.v?.news.list || [];
    switch (k) {
      case 'open': return this.phase === 'elsewhere' ? this.do('move') : this.do('open'); case 'cancel': return this.do('restartOff'); case 'play': return this.do('play'); case 'dashboard': return this.do('board');
      case 'close': if (!on) return this.say('The city is not open.', true); this.ask = { while: ['open', 'plan'], title: 'Close the city?', text: [c.people.length ? `${names(c.people.map(clean))} ${c.people.length === 1 ? 'is' : 'are'} playing right now and will be sent out. Everything is saved.` : 'Nobody is playing right now. Everything is saved.'], sel: 0, options: [['Keep it open'], ['Close the city', () => this.do('close')]] }; return undefined;
      case 'restart': {
        if (this.phase !== 'open') return this.say(on ? 'It is already going to restart. Type /cancel to call it off.' : 'The city is not open.', true); const m = /^(\d+)\s*(.*)$/.exec(rest); if (rest && !m) return this.say('Start with the seconds, like this: /restart 30 New boats!', true); if (m) return this.do('restart', Number(m[1]), m[2]);
        const at = (label, s) => [label, () => this.do('restart', s, '')]; const busy = c.people.length; this.ask = { while: ['open', 'plan'], title: 'Restart the city?', text: ['It gets the newest version and is back in a few seconds. Players go back in by themselves.', ...news.slice(0, 5).map((n) => `+ ${clean(n)}`), ...(busy ? ['To tell the players something, type it like this: /restart 30 New boats!'] : [])], sel: 0, options: busy ? [at('Restart in 30 seconds', 30), at('In 1 minute', 60), at('In 5 minutes', 300), at('Right now', 0), ['Not now']] : [at('Restart now', 0), ['Not now']] }; return undefined;
      }
      case 'update': if (!news.length) return this.say('You have the newest version.'); return this.phase === 'closed' ? this.do('update') : this.run('restart');
      case 'check': return this.do('look').then((ok) => { const n = this.v.news.list.length; if (ok) this.say(n ? `${some(n, 'update')} ready. Type /update to get ${n === 1 ? 'it' : 'them'}.` : 'You have the newest version.'); });
      case 'link': if (!c) return this.say('The city is not open.', true); this.copy(c.link); return this.say(`Copied: ${c.link}`);
      case 'qr': { if (!c) return this.say('The city is not open.', true); const m = qr(c.link); const n = m.length + 4; const box = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_x, x) => !!m[y - 2]?.[x - 2])); if (this.rows < 27 || this.cols < 44) return this.say('Make the terminal a bit bigger first, so the code fits.', true); this.ask = { title: 'Scan this with a phone on your home Wi-Fi', text: [], art: half(box), sel: 0, options: [['Done']] }; return undefined; }
      case 'who': return this.say(!c ? 'The city is not open.' : c.people.length ? `Playing now: ${c.people.map(clean).join(', ')}` : `Nobody is playing right now. ${some(c.total, 'player')} ${c.total === 1 ? 'lives' : 'live'} here.`);
      case 'settings': this.ask = { title: 'Settings', text: [], sel: 0, stay: true, options: () => [...SETTINGS.map(([s, w]) => [`${this.v.set[s] ? '[on] ' : '[off]'} ${w}`, async () => { const to = !this.v.set[s]; if (await this.do('set', s, to) && s === 'copies' && this.v.city) this.say('The copies start or stop the next time the city opens.'); }]), ['Done', null]] }; return undefined;
      case 'password': this.ask = { title: 'Choose a new dashboard password?', text: ['Your old password stops working. Then open the dashboard on this computer, and it asks you for a new one.'], sel: 0, options: [['Keep the old one'], ['Forget the old one', async () => { if (await this.do('password')) this.say('Done. Type /dashboard to choose a new one.'); }]] }; return undefined;
      case 'window': return this.window(); case 'exit': case 'quit': return this.leave(); case 'clear': this.log = []; this.up = 0; return undefined;
      case 'help': this.up = 0; for (const [n, w] of COMMANDS) this.add(`/${n.padEnd(11)}${w}`, 'cmd'); return undefined; default: return this.say(`There is no command "${k}". Type / to see them all.`, true);
    }
  }

  // ---- keys and clicks ----
  feed(chunk) {
    this.buf += chunk;
    while (this.buf) {
      let m; const b = this.buf; const take = (n) => { this.buf = b.slice(n); };
      if (b.startsWith('\x1b[200~')) { const end = b.indexOf('\x1b[201~'); if (end < 0) return; take(end + 6); this.insert(clean(b.slice(6, end).replace(/[\r\n]+/g, ' '))); continue; } // pasting never presses Enter
      if ((m = /^\x1b\[<(\d+);(\d+);(\d+)([Mm])/.exec(b))) { take(m[0].length); this.mouse(Number(m[1]), Number(m[2]), Number(m[3]), m[4] === 'M'); continue; }
      if ((m = /^\x1b(?:\[([0-9;]*)|O)([A-Za-z~])/.exec(b))) { take(m[0].length); this.key(m[2] === '~' ? m[1].split(';')[0] : m[2]); continue; }
      if (/^\x1b(\[[<0-9;]*|O)?$/.test(b)) return; // the rest is still on its way, or it is the Esc key: see flush
      if (b[0] === '\x1b') { take(b[1] === '\x1b' ? 1 : 1 + [...b.slice(1)][0].length); if (b[1] === '\x1b') this.key('esc'); continue; }
      const c = String.fromCodePoint(b.codePointAt(0)); take(c.length); const k = { '\r': 'enter', '\n': 'enter', '\t': 'tab', '\x7f': 'del', '\b': 'del', '\x03': 'stop', '\x04': 'stop', '\x01': 'H', '\x05': 'F', '\x15': 'empty', '\x17': 'word', '\x0c': 'redraw' }[c]; if (k) this.key(k); else if (c >= ' ') this.insert(c);
    }
  }
  flush() { if (this.buf.startsWith('\x1b[200~')) return; const b = this.buf; this.buf = ''; if (b === '\x1b') this.key('esc'); }
  insert(t) {
    if (this.ask) { const o = this.options(); const n = Number(t); if (/^[1-9]$/.test(t) && n <= o.length) this.choose(n - 1); return; }
    if (this.text.length > 200) return; this.focus = -1; const l = letters(this.text.slice(0, this.at).join('') + t); const after = this.text.slice(this.at); this.text = letters(l.join('') + after.join('')); this.at = l.length; this.pick = 0;
  }
  put(t) { this.text = letters(t); this.at = this.text.length; this.pick = 0; }
  options() { return typeof this.ask.options === 'function' ? this.ask.options() : this.ask.options; }
  choose(i) { const a = this.ask; const [, fn] = this.options()[i]; a.sel = i; if (!a.stay || !fn) this.ask = null; fn?.(); }
  key(k) {
    if (k !== 'stop') this.armed = 0; const page = Math.max(3, Math.floor(this.rows / 2)); if (k === '5') { this.up += page; return; } if (k === '6') { this.up = Math.max(0, this.up - page); return; }
    if (this.ask) { const n = this.options().length; if (k === 'A' || k === 'Z') this.ask.sel = (this.ask.sel + n - 1) % n; else if (k === 'B' || k === 'tab') this.ask.sel = (this.ask.sel + 1) % n; else if (k === 'enter') this.choose(this.ask.sel); else if (k === 'esc' || k === 'stop') this.ask = null; return; }
    const menu = this.menu(); const n = this.buttons().length;
    switch (k) {
      case 'enter': {
        if (this.focus >= 0) { const b = this.buttons()[this.focus]; this.focus = -1; b[2](); return; }
        const t = menu.length ? `/${menu[Math.min(this.pick, menu.length - 1)][0]}` : this.text.join(''); this.put(''); this.type(t); return;
      }
      case 'tab': if (menu.length) this.put(`/${menu[this.pick][0]} `); else if (!this.text.length) this.focus = this.focus >= n - 1 ? -1 : this.focus + 1; return; case 'Z': if (!this.text.length) this.focus = this.focus < 0 ? n - 1 : this.focus - 1; return;
      case 'A': case 'B': { const d = k === 'A' ? -1 : 1; if (menu.length) this.pick = (this.pick + menu.length + d) % menu.length; else { this.back = Math.max(0, Math.min(this.past.length, this.back + d)); this.put(this.past[this.back] || ''); } return; }
      case 'C': if (this.focus >= 0) this.focus = Math.min(n - 1, this.focus + 1); else this.at = Math.min(this.text.length, this.at + 1); return; case 'D': if (this.focus >= 0) this.focus--; else this.at = Math.max(0, this.at - 1); return; case 'H': case '1': this.at = 0; return; case 'F': case '4': this.at = this.text.length; return;
      case 'del': if (this.at) { this.text.splice(--this.at, 1); this.pick = 0; } return; case '3': this.text.splice(this.at, 1); this.pick = 0; return; case 'empty': this.put(''); return; case 'word': { const s = this.text.slice(0, this.at).join('').replace(/\S+\s*$/, ''); const after = this.text.slice(this.at); this.text = [...letters(s), ...after]; this.at = letters(s).length; this.pick = 0; return; }
      case 'esc': this.put(''); this.focus = -1; this.up = 0; return; case 'redraw': this.fresh = true; return;
      case 'stop': if (this.text.length) this.put(''); else if (this.now() - this.armed < 3000) this.leave(); else this.armed = this.now(); return; default:
    }
  }
  mouse(b, x, y, press) {
    if (b & 64) { this.up = Math.max(0, this.up + (b & 1 ? -3 : 3)); return; } const hit = this.hits.find((h) => h.y === y - 1 && x - 1 >= h.x && x - 1 < h.to) || null; this.hover = hit?.id ?? null; if (b & 32 || b & 3) return;
    // Only pressing and letting go on the same thing counts, so sliding off a button is a way out.
    if (press) this.down = hit?.id ?? null; else { const same = hit && hit.id === this.down; this.down = null; if (same) { this.armed = 0; this.focus = -1; hit.fn(); } }
  }

  // ---- drawing ----
  frame() {
    const { cols: W, rows: H, g } = this; this.hits = []; const [tone, head, sub] = this.title(); const c = this.v?.city; const line = '─'.repeat(Math.max(0, W - 2));
    if (W < 40 || H < 12) return { lines: [[[cut(head, W), tone]], [[cut('Make this window a bit bigger.', W), 'dim']]].slice(0, H), cursor: null };
    const box = (parts) => { let n = 0; const out = []; for (const [t, s] of parts) { const k = cut(t, W - 4 - n); n += width(k); out.push([k, s]); } return [['│ ', 'edge'], ...out, [' '.repeat(Math.max(0, W - 4 - n)), ''], [' │', 'edge']]; };
    const top = []; const link = (y) => { if (c) this.hits.push({ id: 'link', y, x: 2, to: 2 + width(c.link), fn: () => this.run('link') }); };
    top.push([[`${g.tl}${line}${g.tr}`, 'edge']]); if (H >= 26 && W >= 56) { for (const r of NAME) top.push(box([[r, 'gold']])); top.push(box([])); } top.push(box([[`● ${head}`, tone], ['  '], [sub, 'dim']]));
    if (H >= 18) { link(top.length); top.push(box(c ? [[c.link, this.hover === 'link' ? 'strong' : ''], ['  '], [c.wifi ? 'for everybody on your home Wi-Fi' : 'only for this computer, because it is not on a network', 'dim']] : [['The link for other people shows here when the city is open.', 'dim']])); } top.push([[`${g.bl}${line}${g.br}`, 'edge']]);

    const low = []; let cursor = null; const later = []; // places to click in the lower part, known once its height is
    const chip = (row, x, label, id, style, fn) => { later.push({ id, y: row, x, to: x + width(label) + 2, fn }); return [` ${label} `, this.hover === id ? 'bOn' : style]; };
    if (this.ask) {
      const a = this.ask; low.push([['─'.repeat(W), 'gold']], [[` ${cut(a.title, W - 2)}`, 'title']]); const text = a.text.flatMap((t) => wrap(t, W - 3).map((r) => [[` ${r}`, t.startsWith('+ ') ? 'mint' : '']])); low.push(...text.slice(0, Math.max(0, H - 6 - this.options().length))); for (const r of a.art || []) low.push([[' '], [r, 'qr']]); low.push([]);
      this.options().forEach(([label], i) => { const on = a.sel === i; const t = cut(`${on ? g.at : ' '} ${i + 1}. ${label}`, W - 2); later.push({ id: `o${i}`, y: low.length, x: 0, to: W, fn: () => this.choose(i) }); low.push([[` ${t}`, on || this.hover === `o${i}` ? 'title' : '']]); }); low.push([], [[cut(' Click one, or use the arrow keys and Enter. Esc goes back.', W), 'dim']]);
    } else {
      const n = this.v?.news; if (n?.list.length && this.phase !== 'wait') low.push([[cut(` ${some(n.list.length, 'update')} ready: ${n.list.map(clean).join(', ')}`, W - 1), 'mint']]);
      let row = [[' ']]; let x = 1; this.buttons().forEach(([label, style, fn], i) => { const w = width(label) + 2; if (x + w > W - 1 && x > 1) { low.push(row); low.push([]); row = [[' ']]; x = 1; } row.push(chip(low.length, x, label, `b${i}`, this.focus === i ? 'bOn' : style, fn), ['  ']); x += w + 2; }); low.push(row);
      // Only the part of the text around the cursor shows when it is longer than the box.
      const room = W - 7; let from = 0; while (width(this.text.slice(from, this.at).join('')) > room) from++; let shown = ''; for (const l of this.text.slice(from)) { if (width(shown + l) > room) break; shown += l; } const tint = this.focus < 0 ? 'gold' : 'edge'; low.push([[`${g.tl}${line}${g.tr}`, tint]]); if (this.focus < 0) cursor = { x: 4 + width(this.text.slice(from, this.at).join('')), y: low.length };
      const say = shown || 'Type / to see what you can do'; const s = cut(say, W - 6); low.push([['│ ', tint], [`${g.at} `, 'gold'], [s, shown ? '' : 'dim'], [' '.repeat(Math.max(0, W - 6 - width(s)))], [' │', tint]]); low.push([[`${g.bl}${line}${g.br}`, tint]]);
      const menu = this.menu(); const max = Math.min(menu.length, Math.max(3, Math.min(9, H - top.length - low.length - 3))); if (menu.length) { this.pick = Math.min(this.pick, menu.length - 1); const first = Math.max(0, Math.min(this.pick - Math.floor(max / 2), menu.length - max)); menu.slice(first, first + max).forEach(([k, what], i) => { const id = `m${first + i}`; const on = this.pick === first + i || this.hover === id; later.push({ id, y: low.length, x: 0, to: W, fn: () => { this.put(''); this.type(`/${k}`); } }); low.push([[`  ${`/${k}`.padEnd(13)}`, on ? 'title' : ''], [cut(what, W - 16), on ? '' : 'dim']]); }); } else {
        const right = c ? (c.people.length ? `${c.people.length} playing` : 'nobody playing') : ''; const left = this.now() - this.armed < 3000 ? 'Press Ctrl+C again to leave. The city stays open.' : this.up ? 'Scrolled up. Press Esc to go back down.' : 'You can close this terminal. The city stays open.'; const l = cut(left, W - 4 - width(right)); low.push([[`  ${l}`, this.armed || this.up ? 'gold' : 'dim'], [' '.repeat(Math.max(1, W - 3 - width(l) - width(right)))], [right, c?.people.length ? 'mint' : 'dim']]);
      }
    }
    const free = Math.max(0, H - top.length - low.length); if (top.length + low.length > H) top.length = Math.max(0, H - low.length);

    // The list of what happened. Every entry takes as many lines as it needs, newest at the bottom.
    const rows = []; const room = W - 14; for (const l of [...(this.v?.problem ? [{ text: 'Why it stopped:', kind: 'bad', at: 0 }, ...this.v.problem.split('\n').map((t) => ({ text: clean(t), kind: 'bad', at: 0 }))].reverse() : []), ...[...this.log].reverse()]) {
      if (rows.length > free + this.up) break; const mark = l.kind === 'me' ? `${g.at} ` : ''; const style = { me: 'gold', did: 'strong', who: 'mint', bad: 'coral', cmd: 'dim' }[l.kind] || ''; const part = wrap(l.text, room - mark.length).map((t, i) => [[` ${(i || !l.at || l.kind === 'cmd' || l.kind === 'out' ? '' : time(l.at)).padEnd(10)}  `, 'dim'], [i ? ' '.repeat(mark.length) + t : mark + t, style]]); rows.push(...part.reverse());
      if (l.kind === 'me') rows.push([]);
    }
    this.up = Math.min(this.up, Math.max(0, rows.length - free)); const list = rows.slice(this.up, this.up + Math.max(0, free - 2)).reverse(); const mid = free > 1 ? [[], ...list, ...Array(Math.max(0, free - 1 - list.length)).fill([])] : Array(free).fill([]);
    const at = top.length + mid.length; for (const h of later) this.hits.push({ ...h, y: h.y + at }); return { lines: [...top, ...mid, ...low], cursor: cursor && { x: cursor.x, y: cursor.y + at } };
  }
}
