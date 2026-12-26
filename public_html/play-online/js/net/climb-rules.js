// The way up: what the highest ranks ask for besides money, and what happens when somebody gets to the very top.
import { RANKS, BIZ_ORDER, LEVELS } from '../data.js';
import { JOB_PAY, PROJECTS } from '../content.js';
import { fmt } from '../state.js';
import { petStage, PET_STAGES, companiesMax } from './rules.js';
import { HOUSE_ORDER } from './homes-rules.js';
import { CUPS, STAR_CUP } from './together-rules.js';

export const LEGEND = RANKS.length - 1;
export const HELP = 0.05; // you helped with a city project once you gave this part of what it costs
export const helpFor = (id) => PROJECTS[id].cost * HELP;
export const helped = (r, id) => (r.city?.projects[id]?.by[r.id] || 0) + 0.001 >= helpFor(id);
const mine = (r) => (r.city?.shops ? BIZ_ORDER.map((id) => r.city.shops[id]).filter((sh) => sh.boss === r.id) : []);
const PRIZES = new Set([...CUPS.map((c) => c[3]), STAR_CUP]);

// name, how many, how many so far, and where to start. A deed that is done stays done, whatever you sell later.
export const DEEDS = {
  companies: ['Own two companies', 2, (r) => mine(r).length, 'You own a company when you have the most shares of it.'],
  grown: ['Raise a pet to Grown', 1, (r) => (r.s.pals.some((p) => petStage(p) >= 2) ? 1 : 0), 'Feed it, play with it and walk it every day.'],
  villa: ['Live in a villa', 1, (r) => (HOUSE_ORDER.indexOf(r.s.house?.size) >= HOUSE_ORDER.indexOf('villa') ? 1 : 0), 'Buy a house and make it bigger, twice.'],
  cup: ['Win a cup', 1, (r) => (r.s.did.cup > 0 || r.s.season?.cups > 0 || [...r.s.home.store, ...r.s.home.items.map((i) => i.id)].some((id) => PRIZES.has(id)) ? 1 : 0), 'Reach the weekly goal with your crew, or get enough points in the season. See Crews and Leaders on your phone.'],
  upgraded: ['Fully upgrade one company', 1, (r) => (mine(r).some((sh) => sh.level >= LEVELS.length) ? 1 : 0), 'As the boss you choose the upgrades. Half of the profit pays for them.'],
  projects: ['Help with all four city projects', 4, (r) => Object.keys(PROJECTS).filter((id) => helped(r, id)).length, 'Give at least 5% of what each one costs. You can still help after it is built.'],
  star: ['Raise a star pet', 1, (r) => (r.s.pals.some((p) => petStage(p) >= 3) ? 1 : 0), 'A Grown pet becomes a star when you keep caring for it.'],
  rare: ['Own a rare item', 1, (r) => ([...r.s.shelf, ...r.s.show, ...r.s.lent].some((it) => it.finish) ? 1 : 0), 'Golden, Crystal or Galaxy. Try the auction, treasure or a trade.'],
};
export const deedOf = (r, id) => { const [name, need, count, how] = DEEDS[id]; const done = r.s.deeds.includes(id); return { id, name, how, need, done, n: done ? need : Math.min(need, count(r)), now: (id === 'grown' || id === 'star') && r.s.pals.length ? PET_STAGES[Math.max(...r.s.pals.map(petStage))][0] : null }; };
export const deedsFor = (r, rank) => (RANKS[rank].deeds || []).map((id) => deedOf(r, id));
// Deeds that were just done. Which rank they are for does not matter, so nobody has to do one twice.
export const freshDeeds = (r) => Object.keys(DEEDS).filter((id) => !r.s.deeds.includes(id) && DEEDS[id][2](r) >= DEEDS[id][1]);
// What gets better at a rank.
export const gainOf = (rank) => `A job pays about ${fmt(JOB_PAY[rank])}, and you can run ${companiesMax(rank)} companies.${{ 3: ' Classic cars turn up at the scrapyard on the way.', 4: ' Small planes turn up at the scrapyard on the way.', 5: ' The city throws a party, and you get a golden statue by the fountain.' }[rank] || ''}`;

// ---- the golden statues and the party ----
export const FOUNTAIN = [0, 18];
export const SPOTS = [[-6.9, 14.2], [6.9, 14.2], [-10.2, 20.8], [10.2, 20.8], [-7, 29.8]]; // one place stays free for whoever is next, until all are taken
export const BASE = 2; // how wide a statue stands, from the middle
export const PARTY = 150; // seconds
export const PARTY_AT = [4.1, 22.4]; // where Teleport brings you: between the pier sign and the crew cup, with the present on the other side
export const isLegend = (r) => r.topRank() >= LEGEND;

// ---- moving somebody up from the dashboard ----
export const RANK_LEVEL = [1, 3, 6, 10, 15, 20]; // the level that goes with a rank. At 15 there is a choice for every perk.
export const deedsUpTo = (rank) => RANKS.slice(0, rank + 1).flatMap((r) => r.deeds || []);
// What somebody at this rank should be worth: a bit more than it takes, so the first bills do not cost them the rank again, but not enough for the next one.
export const worthFor = (rank) => { const { at } = RANKS[rank]; const next = RANKS[rank + 1]?.at ?? Infinity; return Math.ceil(Math.min(at * 1.2, (at + next) / 2)); };
