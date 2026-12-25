// Work Town: four yards where people do one job together. The rules here run on the server, and the browser asks them what you could do next.
export const WAIT = 10; export const SHIFT = 100; export const TEAM = 6; // seconds, seconds, people
const D = -64;
export const YARDS = { pizza: { x: 48.5, z: D }, toys: { x: 71, z: D }, fire: { x: 106, z: D }, farm: { x: 127.4, z: D } };
export const HALF = [10, 9]; export const BOARD = [0, 10.6]; // where a shift starts, seen from the middle of a yard
export const lotOf = (job) => ({ x: YARDS[job].x, z: YARDS[job].z - 16, w: 18, d: 10 }); // the building behind the yard
export const boardAt = (job) => [YARDS[job].x + BOARD[0], YARDS[job].z + BOARD[1]];
export const TOPS = ['cheese', 'pep', 'mush']; export const TOP_NAMES = { cheese: 'Cheese', pep: 'Pepperoni', mush: 'Mushroom' };
export const PARTS = ['box', 'wheel', 'paint', 'cell']; export const PART_NAMES = { box: 'body', wheel: 'wheels', paint: 'paint', cell: 'battery' };
export const TOYS = { car: ['box', 'wheel', 'paint'], robot: ['box', 'cell', 'paint'], train: ['box', 'wheel', 'cell'], ufo: ['cell', 'paint', 'box'] };
export const CROPS = ['carrot', 'pumpkin', 'berry'];
export const JOBS = {
  pizza: { name: 'Pizza Kitchen', thing: 'pizza', things: 'pizzas', base: 10, more: 0.45, lesson: 'A burned pizza still costs you the dough and the cheese. Waste eats profit.' },
  toys: { name: 'Toy Factory', thing: 'toy', things: 'toys', base: 6, more: 0.9, lesson: 'When everyone brings one part, toys are ready much faster. That is how factories make things cheap.' },
  farm: { name: 'City Farm', thing: 'crop', things: 'crops', base: 15, more: 0.45, lesson: 'You put in seeds and water first and get paid later. That is what an investment is.' },
  fire: { name: 'Fire Yard', thing: 'fire', things: 'fires', base: 18, more: 0.75, lesson: 'Nobody buys a fire crew. Everyone pays a little tax, so it is there when someone needs it.' },
};
export const goalFor = (job, n) => Math.round(JOBS[job].base * (1 + JOBS[job].more * (Math.max(1, n) - 1)));
const BEDS = Array.from({ length: 12 }, (_, i) => [`bed${i}`, -5.4 + (i % 4) * 3.6, -5 + Math.floor(i / 4) * 3.5]);
const FIRES = [[-4.6, -3.4], [-4.6, 0.6], [-2.2, 3.4], [2.2, 3.4], [4.6, 0.6], [4.6, -3.4], [2.2, -6], [-2.2, -6]];
const PLAN = {
  pizza: [['dough', -7.6, 3.4], ['cheese', -6, -5.6], ['pep', -2, -5.6], ['mush', 2, -5.6], ['oven0', 7.4, -4.6], ['oven1', 7.4, -1], ['oven2', 7.4, 2.6], ['till', 0.6, 5], ['bin', -7.6, -1]],
  toys: [['box', -7.8, -5], ['wheel', -7.8, -1.6], ['paint', -7.8, 1.8], ['cell', -7.8, 5.2], ['mach0', 0, -4], ['mach1', 0, 2.6], ['truck', 7.2, 0]],
  farm: [['seeds', -8.4, 5.6], ['well', 8.2, 5.4], ...BEDS, ['crate', 0, 6.4]],
  fire: [['tap0', -8.2, -1.4], ['tap1', 8.2, -1.4], ...FIRES.map(([x, z], i) => [`fire${i}`, x, z]), ['cat', -7, 6], ['safe', 2, 7.4]],
};
export const STATIONS = Object.fromEntries(Object.entries(PLAN).map(([job, l]) => [job, l.map(([id, x, z]) => ({ id, x: YARDS[job].x + x, z: YARDS[job].z + z }))]));
export const REACH = 1.45; const BAKE = 5; const BURN = 17; const ORDER_FOR = 45; const GROW = 7; const BUILD = 1.5;
export const TIMES = { BAKE, BURN, GROW, BUILD };
const pick = (l) => l[Math.floor(Math.random() * l.length)]; const kind = (h) => (h ? h.split(':')[0] : ''); const what = (h) => (h ? h.split(':')[1] : '');
const held = (s, k) => Object.values(s.hold).filter((h) => h === k).length;
export const newToy = () => { const k = pick(Object.keys(TOYS)); return { k, got: [], at: 0 }; };

export function openShift(job, t) {
  const s = { job, phase: 'wait', until: t + WAIT * 1000, ids: [], pts: {}, hold: {}, good: 0, bad: 0, most: 0 };
  if (job === 'pizza') Object.assign(s, { ovens: [null, null, null], orders: [], shelf: [], next: 0 }); if (job === 'toys') s.mach = [newToy(), newToy()]; if (job === 'farm') s.beds = BEDS.map(() => ({ s: 0 })); if (job === 'fire') Object.assign(s, { fires: FIRES.map(() => 0), next: 0, grow: 0, cat: false, catAt: t + 24000 }); return s;
}
// What using a station would do for this person. With `go` it happens. Answers null when there is nothing to do there.
export function use(s, id, st, t, go = false) {
  const h = s.hold[id] || null; const n = +st.replace(/\D/g, ''); const age = (o) => (t - o.at) / 1000; const did = (p, text, f, pts = 1) => { if (go) { f(); s.pts[id] = (s.pts[id] || 0) + pts; } return { p, text }; }; const take = (v) => { if (v) s.hold[id] = v; else delete s.hold[id]; }; const less = () => { const left = +what(h) - 1; take(left > 0 ? `${kind(h)}:${left}` : null); };
  if (s.job === 'pizza') {
    if (st === 'dough') return h ? null : did(s.ovens.filter(Boolean).length + Object.values(s.hold).length < Math.max(3, s.orders.length + 1) ? 2 : 0.5, 'Take some dough', () => take('dough'), 0);
    if (TOPS.includes(st)) { if (h !== 'dough') return null; const made = s.ovens.filter((o) => o?.k === st).length + held(s, `raw:${st}`) + held(s, `hot:${st}`) + s.shelf.filter((k) => k === st).length; return did(s.orders.filter((o) => o.k === st).length > made ? 3 : 1, `Put on the ${TOP_NAMES[st].toLowerCase()}`, () => take(`raw:${st}`)); }
    if (st.startsWith('oven')) { const o = s.ovens[n]; if (kind(h) === 'raw' && !o) return did(3, 'Put it in an oven', () => { s.ovens[n] = { k: what(h), at: t }; take(null); }); if (kind(h) === 'raw' && o && age(o) >= BAKE) return did(3.5, 'Swap it for the ready pizza', () => { const burnt = age(o) > BURN; take(burnt ? 'burnt' : `hot:${o.k}`); if (burnt) s.bad++; s.ovens[n] = { k: what(h), at: t }; }); if (!h && o && age(o) >= BAKE) return did(4, age(o) > BURN ? 'Clear out the burned pizza' : 'Take the pizza out', () => { take(age(o) > BURN ? 'burnt' : `hot:${o.k}`); if (age(o) > BURN) s.bad++; s.ovens[n] = null; }); return null; }
    if (st === 'till') { if (kind(h) !== 'hot') return null; const i = s.orders.findIndex((o) => o.k === what(h)); return did(4, i < 0 ? 'Put it on the counter' : 'Hand over the pizza', () => { if (i < 0) s.shelf.push(what(h)); else { s.orders.splice(i, 1); s.good++; } take(null); }, 2); }
    return h === 'burnt' ? did(3, 'Throw it in the bin', () => take(null), 0) : null;
  }
  if (s.job === 'toys') {
    const short = (k) => s.mach.filter((m) => TOYS[m.k].includes(k) && !m.got.includes(k)).length;
    if (PARTS.includes(st)) { if (!h && short(st) > held(s, st)) return did(2, `Fetch the ${PART_NAMES[st]}`, () => take(st), 0); if (h === st && !short(st)) return did(1, `Put the ${PART_NAMES[st]} back`, () => take(null), 0); return null; }
    if (st.startsWith('mach')) { const m = s.mach[n]; if (h && TOYS[m.k].includes(h) && !m.got.includes(h)) return did(3, `Put the ${PART_NAMES[h]} in the machine`, () => { m.got.push(h); take(null); if (m.got.length === 3) m.at = t; }); if (!h && m.at && age(m) >= BUILD) return did(4, 'Take the new toy', () => { take(`toy:${m.k}`); s.mach[n] = newToy(); }); return null; }
    return kind(h) === 'toy' ? did(4, 'Load it on the truck', () => { s.good++; take(null); }, 2) : null;
  }
  if (s.job === 'farm') {
    const count = (q) => s.beds.filter((b) => b.s === q).length; const ripe = (b) => b.s === 2 && age(b) >= GROW;
    if (st === 'seeds') { if (!h && count(0)) return did(count(0) > 2 ? 2 : 0.5, 'Take some seeds', () => take('seed:3'), 0); return kind(h) === 'seed' && !count(0) ? did(1, 'Put the seeds back', () => take(null), 0) : null; }
    if (st === 'well') { if (!h && count(1)) return did(2.5, 'Fetch water', () => take('water:3'), 0); return kind(h) === 'water' && !count(1) ? did(1, 'Pour the water back', () => take(null), 0) : null; }
    if (st.startsWith('bed')) { const b = s.beds[n]; if (kind(h) === 'seed' && b.s === 0) return did(3, 'Plant the seeds', () => { s.beds[n] = { s: 1, k: pick(CROPS) }; less(); }); if (kind(h) === 'water' && b.s === 1) return did(3, 'Water the dry beds', () => { b.s = 2; b.at = t; less(); }); if (ripe(b) && (!h || (kind(h) === 'crop' && +what(h) < 3))) return did(4, 'Pick what is ripe', () => { take(`crop:${(h ? +what(h) : 0) + 1}`); s.beds[n] = { s: 0 }; }); return null; }
    return kind(h) === 'crop' ? did(+what(h) > 2 || !s.beds.some(ripe) ? 5 : 2, 'Bring them to the crate', () => { s.good += +what(h); take(null); }, 2) : null;
  }
  if (st.startsWith('tap')) return h ? null : did(s.fires.some(Boolean) ? 2 : 1, 'Fill a bucket', () => take('water:1'), 0);
  if (st.startsWith('fire')) return h === 'water:1' && s.fires[n] ? did(3 + s.fires[n] / 10, 'Throw it on a fire', () => { s.fires[n]--; take(null); if (!s.fires[n]) s.good++; }) : null;
  if (st === 'cat') return !h && s.cat ? did(4, 'Catch the cat', () => { s.cat = false; take('cat'); }) : null; return h === 'cat' ? did(5, 'Bring the cat to the blanket', () => { s.good += 2; take(null); }, 3) : null;
}
// Things that happen by themselves. Answers true when something changed.
export function runShift(s, t) {
  const n = Math.max(1, s.ids.length); let ch = false;
  if (s.job === 'pizza') { const keep = s.orders.filter((o) => t - o.at < ORDER_FOR * 1000); if (keep.length !== s.orders.length) { s.bad += s.orders.length - keep.length; s.orders = keep; ch = true; } if (t >= s.next && s.orders.length < 6) { const k = pick(TOPS); const i = s.shelf.indexOf(k); if (i < 0) s.orders.push({ k, at: t }); else { s.shelf.splice(i, 1); s.good++; } s.next = t + (s.orders.length < 2 ? 1500 : 7600 / (1 + 0.55 * (n - 1))); ch = true; } }
  if (s.job === 'fire') { if (t >= s.next) { const free = s.fires.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0); if (free.length) { s.fires[pick(free)] = 1; ch = true; } s.next = t + 4600 / (1 + 0.5 * (n - 1)); } if (t >= s.grow) { if (s.grow) { const i = pick(s.fires.map((f, j) => (f && f < 3 ? j : -1)).filter((j) => j >= 0)); if (i !== undefined) { s.fires[i]++; ch = true; } } s.grow = t + 7500 / (1 + 0.5 * (n - 1)); } if (!s.cat && t >= s.catAt) { s.cat = true; s.catAt = t + 30000; ch = true; } }
  return ch;
}
// The best thing to do next: the most useful station, and the closest of those.
export function nextFor(s, id, t, x, z) { let best = null; for (const q of STATIONS[s.job]) { const u = use(s, id, q.id, t); if (!u) continue; const d = Math.hypot(q.x - x, q.z - z); const v = u.p * 100 - d; if (!best || v > best.v) best = { ...q, text: u.text, d, v }; } return best; }
// How a shift is paid: how well the team did, how much you did, and a little extra for every teammate.
export const teamBonus = (n) => Math.min(0.5, 0.1 * (n - 1));
export function shareOf(s, id) { const all = s.ids.reduce((a, i) => a + (s.pts[i] || 0), 0); const mine = s.pts[id] || 0; const n = s.ids.length; if (mine < 3) return 0; return 0.5 + 0.5 * Math.min(1.2, (mine * n) / all); }
export function rate(s) { const n = Math.max(1, s.most); const goal = goalFor(s.job, n); const q = Math.max(0, Math.min(1, (s.good - s.bad * 0.5) / goal)); return { goal, q, stars: q >= 0.95 ? 3 : q >= 0.6 ? 2 : q >= 0.2 ? 1 : 0 }; }
