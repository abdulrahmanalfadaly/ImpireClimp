// The evening event: one big event for everybody at a set time, every real day. When it is over there is a party at the fountain, with something for everybody who is there.
import { nice, JOB_PAY } from '../../public_html/play-online/js/net/homes-rules.js';
import { EVENING_AT, MIX, EVENINGS, SOON, LATE, LONGEST, EVENING_TICKETS, EVENING_PAY, okTime, startOn, dayName, whichOn } from '../../public_html/play-online/js/net/evening-rules.js';
import { openHide } from './hide.js';
import { openFire } from './fire.js';
import { openRace } from './park.js';
import { giant } from './sea.js';
import { startParty } from './climb.js';

const seen = (c) => { c.fresh.evening = true; c.dirty = true; };
// How each one starts, and what is there while it goes on.
const RUN = { rain: [(c) => c.startLive('rain', true), (c) => c.live], race: [(c) => c.startLive('race'), (c) => c.live], hide: [openHide, (c) => c.hide], giant: [giant, (c) => c.big], kart: [(c) => openRace(c), (c) => c.race], fire: [openFire, (c) => c.fire] };
const what = (c) => c.eve?.id || whichOn(nextOf(c), c.eveWhat);
// The next start: today, or tomorrow when today is done.
const nextOf = (c) => { const t = c.now(); const at = startOn(t, c.eveAt); return c.eveDone === dayName(t) || t > at + LATE * 1000 ? startOn(at + 26 * 36e5, c.eveAt) : at; };
export function startEvening(c, today = true) {
  const id = what(c); const [begin, on] = RUN[id]; if (on(c)) return null; begin(c); if (!on(c)) return null; if (today) c.eveDone = dayName(c.now()); c.eve = { id, until: c.now() + LONGEST * 1000 }; c.eveTold = 0; seen(c); return EVENINGS[id][0];
}
// Everybody who is playing gets something, and the fireworks start.
function finish(c) {
  const { id } = c.eve; c.eve = null; seen(c); if (!c.on.size) return; if (!c.party) startParty(c);
  for (const q of c.on.keys()) { const r = c.people[q]; const pay = nice(JOB_PAY[r.topRank()] * EVENING_PAY); r.earn(pay, 'event'); r.s.tickets += EVENING_TICKETS; r.gainXp(15); r.changed(); c.push(r); c.send(q, { t: 'fx', type: 'evening', data: { id, pay, tickets: EVENING_TICKETS } }); }
}
export function setEvening(c, at, id) { c.eveAt = at; c.eveWhat = id; c.eveTold = 0; if (startOn(c.now(), at) > c.now()) c.eveDone = null; /* a later time today still counts for today */ seen(c); }
export const eveningNow = (c) => ({ at: c.eveAt, what: c.eveWhat, next: nextOf(c), on: c.eve?.id || null });

export default {
  name: 'evening',
  load(c, d) { const e = d?.evening || {}; c.eveAt = okTime(e.at) ? e.at : EVENING_AT; c.eveWhat = EVENINGS[e.what] ? e.what : MIX; c.eveDone = e.done || null; c.eve = null; c.eveTold = 0; c.eveT = 0; },
  pack(c) { return { evening: { at: c.eveAt, what: c.eveWhat, done: c.eveDone } }; },
  feed(c) { return { id: what(c), left: (nextOf(c) - c.now()) / 1000, on: !!c.eve, off: !c.rules.evening || !c.events }; },
  tick(c, dt) {
    if ((c.eveT -= dt) > 0) return; c.eveT = 1; const t = c.now();
    if (c.eve) { if (!RUN[c.eve.id][1](c) || t > c.eve.until) finish(c); return; }
    const off = !c.rules.evening || !c.events; const next = nextOf(c); const key = `${off}${next}${c.eveWhat}`; if (key !== c.eveKey) { c.eveKey = key; seen(c); } if (off || !c.on.size) return;
    const left = (next - t) / 1000; const [name, icon, note, at] = EVENINGS[what(c)]; if (left <= 0) { startEvening(c); return; }
    // Everybody hears about it ten minutes before, and once more in the last minute.
    const n = left <= 60 ? 2 : left <= SOON ? 1 : 0; if (n > c.eveTold) { c.eveTold = n; const m = Math.max(1, Math.round(left / 60)); c.news(icon, `${name} for everybody in ${m === 1 ? 'one minute' : `${m} minutes`}! ${note}.`, null, at); }
  },
};
