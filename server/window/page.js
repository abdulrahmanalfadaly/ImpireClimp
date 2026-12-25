// What the server window shows. It asks window.js every second what is going on, and tells it which button was pressed.
import { qr } from './qr.js';

const $ = (id) => document.getElementById(id); const KEY = document.querySelector('meta[name=key]').content; const ID = Math.random().toString(36).slice(2);
let v = null; let last = 0; let hi = true; let misses = 0; let got = 0; const all = [];
const text = (el, t) => { if (el.textContent !== t) el.textContent = t; }; const some = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
const people = (n) => (n === 1 ? '1 person' : `${n} people`); const names = (l) => (l.length > 4 ? `${l.slice(0, 3).join(', ')} and ${l.length - 3} others` : l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0]);
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const long = (ms) => { const m = Math.floor(ms / 6e4); return m < 1 ? 'less than a minute' : m < 60 ? some(m, 'minute') : m < 2880 ? some(Math.floor(m / 60), 'hour') : some(Math.floor(m / 1440), 'day'); };
let hide; function toast(t, bad) { clearTimeout(hide); const el = $('toast'); el.textContent = t; el.className = bad ? 'on bad' : 'on'; hide = setTimeout(() => { el.className = ''; }, bad ? 6000 : 2500); }

// What a button or a command has to say: a line in the terminal, or a short message at the bottom.
const term = () => document.body.classList.contains('term'); const say = (t, bad) => (term() ? print(t, bad ? 'bad' : '') : toast(t, bad));
async function tell(what, ...a) {
  const from = last; let r; try { r = await fetch('/do', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Key': KEY }, body: JSON.stringify({ do: what, a, from, id: ID, hi }), signal: AbortSignal.timeout(what === 'look' ? 70000 : 8000) }); } catch { if (++misses > 3) draw(); if (what) say('That did not get through. Try again.', true); return false; }
  if (r.status === 403) { location.reload(); return false; } // a newer window program took over, with a new key
  const m = await r.json(); misses = 0; hi = false; if (m.phase) { v = m; got = Date.now(); for (const l of m.lines) if (l.n > last) { all.push(l); addLine(l); last = l.n; } if (m.old) { away(); return false; } draw(); } if (m.err) say(m.err, true); return !m.err;
}
// Double-clicking the start file again opens a new window, and this older one goes away.
let gone = false; function away() { gone = true; window.close(); v = null; draw(); }

// The list stays at the newest line, unless somebody scrolled up to read.
let low = true; $('lines').onscroll = (e) => { const b = e.target; low = b.scrollHeight - b.scrollTop - b.clientHeight < 30; };
function addLine(l) {
  const box = $('lines'); const li = document.createElement('li'); li.className = l.kind; const t = document.createElement('time'); t.textContent = new Date(l.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); const p = document.createElement('span'); p.textContent = l.text; li.append(t, p); box.append(li); while (box.children.length > 400) box.firstChild.remove();
}
function list(el, items) { const k = JSON.stringify(items); if (el.dataset.k === k) return; el.dataset.k = k; el.replaceChildren(...items.map((t) => { const li = document.createElement('li'); li.textContent = t; return li; })); }
let drawn = null; function code(link) {
  if (drawn === link) return; drawn = link; const m = link && qr(link); const el = $('qr'); el.toggleAttribute('hidden', !m); if (!m) return; const n = m.length; el.setAttribute('viewBox', `-2 -2 ${n + 4} ${n + 4}`); el.setAttribute('shape-rendering', 'crispEdges');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', m.map((r, y) => r.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('')); p.setAttribute('fill', '#1b2747'); el.replaceChildren(p);
}

const SAY = {
  open: (c) => ['The city is open', `${c.name}. Open for ${long(v.for)}.`], opening: () => ['Opening the city', 'This takes a few seconds.'], updating: () => ['Getting the newest version', 'The city opens again in a moment. Players are waiting.'], closing: () => ['Closing the city', 'Everything is being saved.'],
  closed: () => ['The city is closed', 'Nobody can join until you open it. Everything is saved.'], elsewhere: () => ['The city is open in another window', 'It is still in the old black window. Move it here to get the buttons. Players wait a few seconds.'],
  plan: (c) => [c.plan.in - (Date.now() - got) > 500 ? `Restarting in ${clock(c.plan.in - (Date.now() - got))}` : 'Restarting', c.plan.words ? `Players see: ${c.plan.words}` : 'Players see the same countdown.'], lost: () => (gone ? ['This window is old', 'There is a newer one. You can close this one.'] : ['This window lost its connection', 'Double-click Empire Climb on your desktop to get it back.']), wait: () => ['One moment', ''],
};
const SHOWS = { open: ['closed'], move: ['elsewhere'], callOff: ['plan'], play: ['open', 'plan'], board: ['open', 'plan'], restart: ['open'], close: ['open', 'plan'], safe: ['open', 'plan'] };
function draw() {
  const lost = gone || misses > 3; const c = v?.city; const phase = lost ? 'lost' : !v ? 'wait' : v.phase === 'open' && c.plan ? 'plan' : v.phase; const [title, sub] = SAY[phase](c); text($('title'), title); text($('sub'), sub); $('top').dataset.phase = phase; for (const k in SHOWS) $(k).hidden = !SHOWS[k].includes(phase); document.title = { open: 'Empire Climb is open', closed: 'Empire Climb is closed' }[phase] || 'Empire Climb'; document.querySelector('main').inert = lost; if (!v || lost) return;
  $('oops').hidden = !v.problem; if (v.problem) { text($('oopsTitle'), v.phase === 'elsewhere' ? 'That did not work' : v.phase === 'closed' ? 'The city stopped because something went wrong' : 'The city stopped because something went wrong, and was opened again'); text($('oopsText'), v.problem); }
  for (const e of document.querySelectorAll('#invite .inv')) e.hidden = !c; $('noInvite').hidden = !!c; if (c) { code(c.link); text($('link'), c.link); text($('inviteText'), c.wifi ? 'Anybody on your home Wi-Fi can scan this or open the link.' : 'This computer is not on a home network, so only this computer can join.'); }
  const l = c?.people || []; list($('people'), l); text($('howMany'), l.length ? String(l.length) : ''); $('nobody').hidden = !!l.length; text($('nobody'), c ? `Nobody is playing right now. ${people(c.total)} ${c.total === 1 ? 'lives' : 'live'} here.` : 'The city is closed.');
  for (const k of ['auto', 'again', 'copies']) $(`set-${k}`).checked = v.set[k]; look(v.set.terminal); $('copiesNote').hidden = !(copiesTouched && c);
  const n = v.news; const how = c?.how === 'back' ? 'The newest version did not start, so the city went back to the one before it.' : c?.how === 'failed' ? 'The newest version could not be fetched, so the city has the one before it.' : null;
  text($('newsText'), n.busy ? 'Looking for updates...' : n.list.length ? `${how ? `${how} ` : ''}${some(n.list.length, 'update')} ready:` : how || (n.failed ? 'GitHub could not be reached, so there may be something newer.' : n.ago === null ? 'Not checked yet.' : `You have the newest version. Checked ${n.ago < 6e4 ? 'just now' : `${long(n.ago)} ago`}.`));
  list($('news'), n.list); $('look').disabled = n.busy; $('update').hidden = !n.list.length || !['open', 'closed'].includes(phase); text($('update'), phase === 'closed' ? 'Update and open' : 'Update and restart'); if (low) $('lines').scrollTop = $('lines').scrollHeight;
}

// ---- buttons ----
let copiesTouched = false; const yes = {}; const sure = (id, fn) => { yes[id] = fn; $(id).showModal(); };
for (const d of document.querySelectorAll('dialog')) { d.querySelector('[data-no]').onclick = () => d.close(); d.querySelector('[data-yes]').onclick = () => { d.close(); yes[d.id](); }; d.onclick = (e) => { if (e.target === d) { const b = d.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) d.close(); } }; }
const press = (id, fn) => { const b = $(id); b.onclick = async () => { b.disabled = true; try { await fn(); } finally { b.disabled = false; } }; };
for (const k of ['open', 'move', 'play', 'board']) press(k, () => tell(k)); press('callOff', () => tell('restartOff')); press('look', async () => { if (await tell('look') && !v.news.list.length) say('You have the newest version.'); });
$('close').onclick = () => { const l = v.city?.people || []; text($('closeText'), l.length ? `${names(l)} ${l.length === 1 ? 'is' : 'are'} playing right now and will be sent out. Everything is saved.` : 'Nobody is playing right now. Everything is saved.'); sure('dlgClose', () => tell('close')); };
const restart = () => { const l = v.city?.people || []; $('warn').hidden = !l.length; document.querySelector(`[name=secs][value="${l.length ? 30 : 0}"]`).checked = true; sure('dlgRestart', () => tell('restart', Number(document.querySelector('[name=secs]:checked').value), $('words').value)); };
$('restart').onclick = restart; press('update', async () => { if (v.phase === 'closed') await tell('update'); else restart(); });
$('words').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); $('dlgRestart').querySelector('[data-yes]').click(); } };
$('password').onclick = () => sure('dlgPassword', async () => { if (await tell('password')) say(v.city ? 'Done. Press Dashboard to choose a new one.' : 'Done. Open the city, then press Dashboard to choose a new one.'); });
for (const k of ['auto', 'again', 'copies']) $(`set-${k}`).onchange = (e) => { if (k === 'copies') copiesTouched = e.target.checked; tell('set', k, e.target.checked); };
const copy = (what, done) => navigator.clipboard.writeText(what).then(() => say(done), () => say('Copying did not work. Select the text and copy it yourself.', true));
$('copy').onclick = () => copy($('link').textContent, 'Link copied.'); $('copyLines').onclick = () => copy(all.map((l) => `${new Date(l.at).toLocaleTimeString()}  ${l.text}`).join('\n'), 'Copied.');

// ---- the two looks ----
function look(on) { if (swapping || document.body.classList.contains('term') === on) return; document.body.classList.toggle('term', on); dress(); }
function dress() { text($('swap'), term() ? 'Switch to window' : 'Switch to terminal'); $('lines').scrollTop = $('lines').scrollHeight; low = true; if (term()) $('cmd').focus(); }
let swapping = false; async function swap() { document.body.classList.toggle('term'); dress(); swapping = true; try { await tell('set', 'terminal', term()); } finally { swapping = false; } }
$('swap').onclick = swap;

// ---- typing in the terminal ----
let mine = 0; function print(t, kind = '') { const l = { n: `m${++mine}`, at: Date.now(), text: t, kind }; all.push(l); addLine(l); $('lines').scrollTop = $('lines').scrollHeight; }
const COMMANDS = {
  open: ['open the city', () => tell('open')], close: ['close the city, after asking you', () => (v.city ? $('close').onclick() : print('The city is not open.', 'bad'))],
  restart: ['restart with the newest version. "restart 30 New boats!" waits 30 seconds and tells the players', (rest) => { const m = /^(\d+)\s*(.*)$/.exec(rest); if (v.phase !== 'open') return print('The city is not open.', 'bad'); if (rest && !m) return print('Start with the seconds, like this: restart 30 New boats!', 'bad'); return m ? tell('restart', Number(m[1]), m[2]) : restart(); }],
  cancel: ['call off a restart', () => tell('restartOff')], play: ['open the game', () => tell('play')], dashboard: ['open your dashboard', () => tell('board')],
  link: ['copy the link for other people', () => { if (!v.city) return print('The city is not open.', 'bad'); print(v.city.link); return $('copy').onclick(); }], who: ['see who is playing', () => print(v.city?.people.length ? names(v.city.people) : 'Nobody is playing right now.')],
  check: ['look for updates', async () => { if (await tell('look')) print(v.news.list.length ? `${some(v.news.list.length, 'update')} ready. Type update to get ${v.news.list.length === 1 ? 'it' : 'them'}.` : 'You have the newest version.'); }], update: ['get the updates', () => (v.news.list.length ? $('update').onclick() : print('You have the newest version.'))],
  clear: ['empty this list', () => { all.length = 0; $('lines').replaceChildren(); }], window: ['go to the window look', swap], help: ['show this list', help],
};
function help() { for (const [k, [what]] of Object.entries(COMMANDS)) { print('', 'help'); const b = document.createElement('button'); b.textContent = k; b.onclick = () => type(k); $('lines').lastChild.lastChild.append(b, what); all.at(-1).text = `${k}: ${what}`; } $('lines').scrollTop = $('lines').scrollHeight; }
const past = []; let back = 0; function type(line) { const t = line.trim(); if (!t || !v || gone) return; if (past.at(-1) !== t) past.push(t); back = past.length; print(`> ${t}`, 'me'); const [, k, rest] = /^(\S+)\s*(.*)$/.exec(t); const c = Object.hasOwn(COMMANDS, k.toLowerCase()) && COMMANDS[k.toLowerCase()]; if (c) c[1](rest); else print(`There is no command "${k}". Type help to see them all.`, 'bad'); }
$('prompt').onsubmit = (e) => { e.preventDefault(); const t = $('cmd').value; $('cmd').value = ''; type(t); };
$('cmd').onkeydown = (e) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); back = Math.max(0, Math.min(past.length, back + d)); $('cmd').value = past[back] || ''; };
// Clicking the empty part of the terminal goes back to typing, unless somebody is selecting text.
$('lines').onclick = (e) => { if (term() && !e.target.closest('button') && getSelection().isCollapsed) $('cmd').focus(); };
// Typing always lands in the terminal, and a button that was clicked is not pressed again by Enter.
const typing = () => { if (term() && !document.querySelector('dialog[open]')) $('cmd').focus(); }; document.addEventListener('click', (e) => { if (e.target.closest('button') && !e.target.closest('dialog')) typing(); }); for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', typing);
document.addEventListener('keydown', (e) => { if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.altKey && !e.metaKey) typing(); });

// The name at the top of the terminal, in big square letters.
const LETTERS = { E: '111 100 110 100 111', M: '10001 11011 10101 10001 10001', P: '111 101 111 100 100', I: '1 1 1 1 1', R: '110 101 110 101 101', C: '111 100 100 100 111', L: '100 100 100 100 111', B: '110 101 110 101 110', ' ': '0 0 0 0 0' };
{ let x = 0; let d = ''; for (const c of 'EMPIRE CLIMB') { const rows = LETTERS[c].split(' '); rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') d += `M${x + i} ${y}h1v1h-1z`; }); x += rows[0].length + 1; } const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); $('art').setAttribute('viewBox', `0 0 ${x - 1} 5`); $('art').setAttribute('preserveAspectRatio', 'xMinYMid meet'); $('art').setAttribute('shape-rendering', 'crispEdges'); $('art').append(p); }
dress();

(async () => { for (;;) { if (gone) return; await tell(); await new Promise((ok) => { setTimeout(ok, 1000); }); } })(); setInterval(() => { if (v?.city?.plan) draw(); }, 250);
