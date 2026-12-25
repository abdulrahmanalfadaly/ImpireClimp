// Now and then a building in the city burns, and everybody puts it out together. The fire crew comes when nobody does, so the owner never loses anything.
import { no, near, has, pick, rand } from '../tools.js';
import { nice, JOB_PAY } from '../../public_html/play-online/js/net/homes-rules.js';
import { BIZ, nameOf as companyName } from '../../public_html/play-online/js/net/company-rules.js';
import { PLACES, HYDRANTS, SLOTS, START, HOT, HOTTEST, JOIN, GROW, RECENT, AREA, ALONE, HELPED, MORE, CREW, EVERY, BUCKET, THROW_WAIT, REACH, FILL, FEW, placeAt, tapsOf, spotsOf, shareFor, xpFor } from '../../public_html/play-online/js/net/fire-rules.js';

const seen = (c) => { c.fresh.fire = true; }; const nameOf = (c, id) => c.people[id]?.s.player.name; const secs = (c, t) => c.now() + t * 1000; const wait = () => rand(...EVERY);
// What people call the place. A name the owner chose stays exactly as it is.
const placeName = (c, id) => { const own = BIZ[id] && c.shops[id]?.name; if (own) return own; const n = BIZ[id] ? companyName(id, c.shops[id]) : PLACES[id].name; return BIZ[id] ? `the ${n.replace(/^The /, '')}` : n; };
const tell = (c, type, data) => { const [x, z] = placeAt(c.fire.place); for (const [id, o] of c.on) if (Math.hypot(o.pos.x - x, o.pos.z - z) < 70) c.send(id, { t: 'fx', type, data }); };
const left = (f) => f.flames.reduce((a, n) => a + n, 0); const helping = (c, f) => f.ids.filter((id) => c.now() - (f.last[id] || 0) < RECENT * 1000).length;
// Not where people are in the middle of a shift, and not the same place twice in a row.
const free = (c) => Object.keys(PLACES).filter((id) => id !== c.lastFire && !c.yards?.[id]);
const shuffle = (l) => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

// Starts it, for the timer or from the dashboard. Answers false when there is no place for one.
export function openFire(c, place = null) {
  const id = place || pick(free(c)); if (!id || !has(PLACES, id)) return false; const flames = Array(SLOTS).fill(0); for (const i of shuffle([...flames.keys()]).slice(0, START)) flames[i] = HOT;
  c.fire = { id: `f${c.nextId++}`, place: id, phase: 'burn', since: c.now(), until: secs(c, ALONE), flames, grow: secs(c, GROW), ids: [], came: [], hold: {}, pts: {}, last: {}, drain: 0 }; c.lastFire = id;
  c.news('fire', `Fire at ${placeName(c, id)}! Grab a bucket at a hydrant and help put it out.`, null, placeAt(id)); seen(c); return true;
}
export function stopFire(c) { if (!c.fire) return; c.fire = null; c.nextFire = wait(); seen(c); c.fresh.people = true; }

// More people make it bigger: first some new flames, then the ones that burn already.
function feed(f, n) { while (n > 0) { const dead = f.flames.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (dead.length) { const m = Math.min(HOT, n); f.flames[pick(dead)] = m; n -= m; continue; } const l = f.flames.map((v, i) => (v < HOTTEST ? i : -1)).filter((i) => i >= 0); if (!l.length) return; f.flames[pick(l)]++; n--; } }
function grow(c, f) {
  const n = helping(c, f); f.grow = secs(c, GROW / (1 + 0.9 * Math.max(0, n - 1))); if (!n || left(f) <= HOT) return; // it waits for people, and the last flame never comes back to life
  const dead = f.flames.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); const weak = f.flames.map((v, i) => (v && v < HOTTEST ? i : -1)).filter((i) => i >= 0);
  if (dead.length && SLOTS - dead.length > 2 && Math.random() < 0.3) f.flames[pick(dead)] = 1; else if (weak.length) f.flames[pick(weak)]++; else return; seen(c);
}
// It is out. Everybody who hit something is paid, also when the crew did the rest.
function done(c, crew) {
  const f = c.fire; const at = placeName(c, f.place); const l = Object.keys(f.pts).filter((id) => f.pts[id] > 0 && c.folkById(id)).sort((a, b) => f.pts[b] - f.pts[a]); const s = Math.round((c.now() - f.since) / 1000); const top = l.slice(0, 5).map((id) => [nameOf(c, id), f.pts[id]]); c.fires++;
  for (const id of l) {
    const r = c.people[id]; const n = f.pts[id]; r.link(); const pay = Math.max(1, nice(JOB_PAY[r.topRank()] * shareFor(n))); const xp = xpFor(n); r.earn(pay, 'event'); if (n >= FEW) { c.did(r, 'shift'); c.did(r, 'fire'); } r.gainXp(xp); r.changed(); c.push(r); c.dirty = true;
    c.send(id, { t: 'fx', type: 'fireEnd', data: { pay, xp, n, crew, at, s, top, people: l.length } });
  }
  const names = l.map((id) => nameOf(c, id)); const who = names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  c.news('fire', crew ? `The fire crew put out the fire at ${at}${who ? `, with help from ${who}` : ''}.` : `${who} put out the fire at ${at}!`, l.length === 1 ? l[0] : null); stopFire(c);
}
function drop(c, id) { const f = c.fire; if (!f || !f.ids.includes(id)) return; f.ids = f.ids.filter((x) => x !== id); delete f.hold[id]; seen(c); c.fresh.people = true; }

export default {
  name: 'fire',
  load(c, d) { c.fire = null; c.nextFire = rand(360, 600); c.lastFire = null; c.fires = Number.isInteger(d?.fires) && d.fires > 0 ? d.fires : 0; },
  pack(c) { return { fires: c.fires }; },
  // Whoever helps is on foot, because nobody can carry a bucket on a ride.
  profile(c, r) { return c.fire?.ids.includes(r.id) ? { ride: null } : {}; },
  feed(c) { const f = c.fire; return { total: c.fires, fire: f && { id: f.id, place: f.place, name: placeName(c, f.place), phase: f.phase, left: Math.max(0, (f.until - c.now()) / 1000), flames: f.flames, hold: f.hold, ids: f.ids, pts: f.pts } }; },
  tick(c, dt) {
    const f = c.fire; const t = c.now(); if (!f) { if (c.events && c.rules.fires && c.on.size && (c.nextFire -= dt) <= 0 && !c.live && !c.party && !c.hide) openFire(c); return; }
    const [x, z] = placeAt(f.place); for (const id of [...f.ids]) { const p = c.on.get(id)?.pos; if (!p || p.m === 3 || Math.hypot(p.x - x, p.z - z) > AREA + 2) drop(c, id); }
    if (f.phase === 'burn') { if (t >= f.until) { f.phase = 'crew'; f.until = secs(c, CREW); f.drain = secs(c, 2.6); seen(c); } else if (t >= f.grow) grow(c, f); return; }
    // The crew throws so much water that everything is out by the time it leaves.
    if (t >= f.drain) { f.drain = secs(c, 0.8); const more = Math.max(1, Math.ceil((f.until - t) / 800) - 1); f.flames = f.flames.map((n) => n - Math.ceil(n / more)); seen(c); } if (t >= f.until) done(c, true);
  },
  leave(c, r) { drop(c, r.id); },
  gone(c, r) { if (c.fire) delete c.fire.pts[r.id]; },
  quiet: ['fireFill', 'fireThrow', 'fireLeave'],
  actions: {
    // Filling a bucket is also how you start to help.
    fireFill(c, r, i) {
      const f = c.fire; const p = c.on.get(r.id)?.pos; if (!f || f.phase !== 'burn') return no('There is no fire any more.'); if (!Number.isInteger(i) || !tapsOf(f.place).includes(i) || !p || p.m === 3 || !near(c, r, ...HYDRANTS[i], FILL + 1.4)) return no('Too far'); if (f.hold[r.id] >= BUCKET) return no('Your bucket is full.');
      if (c.tradeOf(r.id) || c.boats?.[r.id] || c.flights?.has(r.id) || c.trucks?.[r.id] || c.runs?.some((q) => q.thief === r.id)) return no('Finish what you are doing first.');
      if (!f.ids.includes(r.id)) { f.ids.push(r.id); c.fresh.people = true; if (!f.came.includes(r.id)) { const first = !f.came.length; f.came.push(r.id); if (!first) feed(f, JOIN); f.until = Math.min(f.since + 6e5, Math.max(f.until + (first ? 0 : MORE * 1000), secs(c, HELPED))); } }
      f.hold[r.id] = BUCKET; f.last[r.id] = c.now(); seen(c); return {};
    },
    fireThrow(c, r, i) {
      const f = c.fire; const t = c.now(); if (!f || !f.ids.includes(r.id)) return no('Not now'); if (!f.hold[r.id]) return no('Your bucket is empty.'); if (t - (r.tmp.splash || 0) < THROW_WAIT * 800) return no('Wait'); if (!Number.isInteger(i) || !(f.flames[i] > 0)) return no('That one is out.');
      const q = spotsOf(f.place)[i]; if (!near(c, r, ...q.at, REACH + 1.4)) return no('Too far'); r.tmp.splash = t; f.hold[r.id]--; f.flames[i]--; f.pts[r.id] = (f.pts[r.id] || 0) + 1; f.last[r.id] = t; const p = c.on.get(r.id).pos;
      tell(c, 'fireThrow', { id: r.id, i, x: p.x, z: p.z, out: !f.flames[i] }); seen(c); if (!left(f)) done(c, false); return {};
    },
    fireLeave(c, r) { drop(c, r.id); return {}; },
  },
};
