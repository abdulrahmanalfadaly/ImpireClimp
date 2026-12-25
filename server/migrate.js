// Turns a city from before companies existed into one with companies. Money, houses and things stay. It changes the saved data before anything is loaded from it.
import { GOALS } from '../public_html/play-online/js/content.js';

export const PLAN = 2; // cities saved with this number do not need it any more
const cents = (n) => Math.round(n * 100) / 100;
// What a house cost back then. It keeps that worth, so nobody gets rich or poor because prices changed.
const STREETS = { h0: 450, h1: 300, h2: 300, h3: 900 }; const SIZES = [['cabin', 0], ['family', 1500], ['villa', 12000], ['mansion', 60000]];
const placeCost = (plot) => STREETS[String(plot).slice(0, 2)] || 300;
const DEEDS = ['bosses', 'shifts']; // these two tasks are gone, and the new ones about companies start from nothing, like all companies
const GONE = ['market', 'biz', 'mission', 'effects', 'pending', 'subs', 'insured', 'autosave', 'lets', 'phase', 'won'];

export function migrate(data) {
  const { city } = data; const prices = city.market?.p || {}; const last = (id) => prices[id]?.at(-1) || 0;
  for (const rec of Object.values(data.people || {})) {
    const s = rec.s; const own = s.market?.own || {}; let back = 0;
    for (const id in own) back += (own[id].n || 0) * last(id); // the bank buys all investments back at today's price
    for (const l of s.lets || []) back += placeCost(l.plot); // houses somebody rented out are bought back too
    if (back > 0) s.savings = cents((s.savings || 0) + back);
    if (s.house?.rent) { (s.home ||= { items: [], store: [], wall: 0, floor: 0 }).store.push(...(s.house.garden || []).map((i) => i.id)); s.house = null; } // nobody rents any more
    if (s.house) { s.house.paid ??= placeCost(s.house.plot) + SIZES.slice(0, SIZES.findIndex(([k]) => k === s.house.size) + 1).reduce((a, [, n]) => a + n, 0); }
    s.deeds = (s.deeds || []).filter((d) => !DEEDS.includes(d)); s.peak = null; s.away = null;
    // `changed` shows them a page about what is new, until they have read it.
    // The first steps are different now. Whoever was past the quick ones goes on with the big goals.
    s.step = s.jobs?.done > 0 || s.step > 5 ? 5 : Math.min(s.step || 0, 4); if (s.step === 5 && (s.rides || []).includes('truck')) s.step = 6;
    s.goals = (s.goals || []).filter((g) => GOALS[g.id]); s.robbed ??= 0; s.changed = { back }; for (const k of GONE) delete s[k];
  }
  delete city.market; delete city.shops; city.shifts = []; city.plan = PLAN; return data;
}
