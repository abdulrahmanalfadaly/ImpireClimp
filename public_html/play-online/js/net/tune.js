// Every price in the game that can be changed on the dashboard. The numbers live where they are used, in data.js, content.js and the rules.
// This is a list of where to find them. What the owner changes is kept with the city, sent to every browser, and put in place there.
import { RANKS, ITEMS, BIZ, BIZ_ORDER, RIDES, LEVELS } from '../data.js';
import { JOB_PAY, JOBS, JOB_ORDER, STYLE, FURNITURE, PETS, PROJECTS, FISH } from '../content.js';
import { STREETS, HOUSES, FEES } from './homes-rules.js';
import { FAIR } from './truck-rules.js';
import { RATES } from './money-rules.js';
import { PRIZES } from './park-rules.js';
import { SITE_COST, setSiteCost } from './course-rules.js';
import { LOT_FEE, setLotFee } from './square-rules.js';
import { MENU } from './inside-rules.js';
import * as club from './together-rules.js';

const MOST = 1e9; const TIMES = '×';
// One price: its key, what it is called, the thing it belongs to, the lowest and highest it can be, and '$', '%', '×' or a word after the number.
const one = (key, label, obj, prop, lo = 0, hi = MOST, unit = '$') => ({ key, label, obj, prop, lo, hi, unit });
const times = (key, label, obj, prop) => one(key, label, obj, prop, 0.01, 50, TIMES);
const held = (get, set) => ({ get n() { return get(); }, set n(v) { set(v); } }); // for a number that is not inside a thing
const costs = (what, list, ok = () => true, name = (k) => list[k].name) => Object.keys(list).filter((k) => list[k].cost > 0 && ok(list[k])).map((k) => one(`${what}.${k}`, name(k), list[k], 'cost', 1));
const sold = (x) => !x.tix && !x.chest && !x.won; // the rest is won, so what it "costs" is only what it is worth in a trade
const PRIZE = { style: STYLE, fur: FURNITURE, ride: RIDES, pet: PETS };
const OF = { cost: ['Price', 1], top: ['Highest price anybody pays', 1], unit: ['What one sale costs', 0], wage: ['Its own staff, a day', 0], pay: ['What a shift pays', 1], base: ['Customers on a normal day', 1, 1e5, ''] };

// title, what it is for, and rows of numbers. A row with `cells` is part of a table, and `heads` names its columns. An empty cell has no number.
export const GROUPS = {
  companies: { title: 'Companies', note: 'What each company costs, and how it earns. A new price counts for whoever buys next, and share prices move with it.', heads: ['Costs', 'Nobody pays more than', 'One sale costs', 'Staff a day', 'A shift pays', 'Customers a day'],
    rows: BIZ_ORDER.map((id) => ({ id, label: BIZ[id].name, cells: Object.keys(OF).map((k) => { const [t, lo, hi, unit] = OF[k]; return k === 'pay' && !BIZ[id].pay ? null : one(`biz.${id}.${k}`, `${BIZ[id].name}: ${t.toLowerCase()}`, BIZ[id], k, lo, hi, unit); }) })) },
  levels: { title: 'Company upgrades', note: 'Compared with the same company at level 1. An upgrade that costs 0.7 is 70% of the price of the company.', heads: ['Costs', 'Customers', 'Highest price'],
    rows: LEVELS.slice(1).map((l, i) => ({ label: `Level ${i + 2}`, cells: [['cost', 'costs'], ['base', 'customers'], ['top', 'highest price']].map(([k, t]) => times(`level.${i + 2}.${k}`, `Level ${i + 2}: ${t}`, l, k)) })) },
  homes: { title: 'Houses and hotel', note: 'A house on a street comes with a small cabin. A bigger house costs its own price on top.', rows: [...Object.keys(STREETS).map((k) => one(`street.${k}`, `A house on ${STREETS[k].name}`, STREETS[k], 'cost', 1)), ...['family', 'villa', 'mansion'].map((k) => one(`house.${k}`, `Upgrade to a ${HOUSES[k].name.toLowerCase()}`, HOUSES[k], 'cost', 1)), one('fee.move', 'The moving van', FEES, 'move'),
    one('hotel.fee', 'A night in the hotel, until its owner changes it', BIZ.hotel, 'fee', 1, 200), one('fee.tired', 'Homeless people earn less', FEES, 'tired', 0, 90, '%'), one('fee.rested', 'Hotel guests earn more', FEES, 'rested', 0, 200, '%')] },
  ranks: { title: 'Ranks and pay', note: 'What it takes to reach a rank, what a house costs every day at that rank, the most somebody can owe, and what a street job and a truck meal bring.', heads: ['Reached at', 'Living costs a day', 'Most debt', 'A street job pays', 'A truck meal costs'],
    rows: RANKS.map((r, i) => ({ label: r.name, cells: [i ? one(`rank.${i}.at`, `${r.name}: reached at`, r, 'at', 1, 1e12) : null, one(`rank.${i}.living`, `${r.name}: living costs a day`, r, 'living'), one(`rank.${i}.debt`, `${r.name}: most debt`, r, 'debt'), one(`rank.${i}.job`, `${r.name}: a street job`, JOB_PAY, i, 1), one(`rank.${i}.meal`, `${r.name}: a truck meal`, FAIR, i, 1)] })) },
  jobs: { title: 'Street jobs', note: 'How much of the normal job pay each job brings. 1 is the normal pay of your rank.', rows: JOB_ORDER.map((k) => times(`job.${k}`, JOBS[k].name, JOBS[k], 'x')) },
  rides: { title: 'Food truck, cars, boats', rows: [...costs('ride', RIDES, sold), one('ride.car.upkeep', 'Sports car, every day', RIDES.car, 'upkeep')] },
  items: { title: 'Things to fix', note: 'What people pay for a well repaired one. What the scrapyard asks for it moves along.', rows: Object.keys(ITEMS).map((k) => one(`item.${k}`, ITEMS[k].name, ITEMS[k], 'value', 1)) },
  fish: { title: 'Fish', note: 'What a fish brings, compared with a normal street job. 0.5 is half of it.', rows: Object.keys(FISH).map((k) => times(`fish.${k}`, FISH[k].name, FISH[k], 'v')) },
  pets: { title: 'Pets', note: 'Pets with no price are not sold. They come out of an egg.', heads: ['Costs', 'Food a day'], rows: Object.keys(PETS).map((k) => ({ label: PETS[k].egg ? PETS[k].name : PETS[k].kind, cells: [PETS[k].only ? null : one(`pet.${k}`, PETS[k].egg ? PETS[k].name : `${PETS[k].kind}: price`, PETS[k], 'cost', 1), PETS[k].food ? one(`food.${k}`, `${PETS[k].kind}: food a day`, PETS[k], 'food') : null] })).filter((r) => r.cells.some(Boolean)) },
  style: { title: 'Outfits', rows: costs('style', STYLE, sold) },
  furniture: { title: 'Furniture', rows: costs('fur', FURNITURE, (f) => sold(f) && !f.out && !f.gift) },
  garden: { title: 'Garden', rows: costs('fur', FURNITURE, (f) => sold(f) && f.out) },
  gifts: { title: 'Gift shop', rows: costs('fur', FURNITURE, (f) => sold(f) && f.gift) },
  prizes: { title: 'Fun Park prizes', note: 'These are paid with tickets, not with money.', rows: PRIZES.map((p) => one(`tix.${p[1]}`, PRIZE[p[0]][p[1]].name, p, 2, 1, 1e6, 'tickets')) },
  projects: { title: 'City projects', rows: costs('project', PROJECTS) },
  other: { title: 'Bank and other fees', rows: [one('menu.best', 'A company sells something that fits today\'s weather: more customers', MENU, 'best', 0, 50, '%'), one('menu.daily', 'A company sells something that is good every day: more customers', MENU, 'daily', 0, 50, '%'), one('bank.saving', 'Savings grow every night, up to $10,000', RATES, 'saving', 0, 20, '%'), one('bank.loan', 'A bank loan costs every night', RATES, 'loan', 0, 50, '%'), one('fee.lot', 'The auction house keeps', held(() => Math.round(LOT_FEE * 1e4) / 100, (n) => setLotFee(n / 100)), 'n', 0, 50, '%'), one('fee.course', 'Your own jumping course', held(() => SITE_COST, setSiteCost), 'n', 1), ...(club.setCrewCost ? [one('fee.crew', 'Starting a crew', held(() => club.CREW_COST, club.setCrewCost), 'n', 1)] : [])] },
};
export const ENTRIES = Object.fromEntries(Object.entries(GROUPS).flatMap(([g, { rows }]) => rows.flatMap((r) => r.cells || [r]).filter(Boolean).map((e) => [e.key, Object.assign(e, { group: g, normal: e.obj[e.prop] })])));
const ASK = Object.fromEntries(Object.keys(ITEMS).map((k) => [k, { ask: ITEMS[k].ask, parts: ITEMS[k].parts, value: ITEMS[k].value }]));
const FIRST = Object.fromEntries(BIZ_ORDER.map((id) => [id, { start: BIZ[id].start, top: BIZ[id].top }]));
export const sayPrice = (e, n) => { const t = n.toLocaleString('en-US', { maximumFractionDigits: 2 }); return e.unit === '$' ? `$${t}` : e.unit.length > 1 ? `${t} ${e.unit}` : `${t}${e.unit}`; };

// ---- numbers that cannot work together ----
const at = (list, key) => list[key] ?? ENTRIES[key].normal;
// What a company earns on a normal day at the best price, with the numbers in this list.
export function earns(list, id, level = 1) {
  const v = (k) => at(list, `biz.${id}.${k}`); const x = (k) => (level > 1 ? at(list, `level.${level}.${k}`) : 1); const top = v('top') * x('top');
  return top <= v('unit') ? -v('wage') : (v('base') * x('base') * (top - v('unit')) ** 2) / (4 * top) - v('wage');
}
const ALL = LEVELS.map((l, i) => i + 1);
const fails = (list, id) => ALL.find((l) => !(earns(list, id, l) >= 1)); // the first level at which it earns nothing
const tooLow = (list, id) => at(list, `biz.${id}.top`) < BIZ[id].step * 2; // the owner could not pick any price that people pay
const badRank = (list) => RANKS.findIndex((r, i) => i > 1 && at(list, `rank.${i}.at`) <= at(list, `rank.${i - 1}.at`));
// Says in words what is wrong with a list, and which price to look at. Nothing is wrong when it is empty.
export function wrongWith(list) {
  const out = []; for (const id of BIZ_ORDER) {
    if (tooLow(list, id)) out.push({ key: `biz.${id}.top`, text: `The highest price at the ${BIZ[id].name} has to be at least $${BIZ[id].step * 2}.` });
    else { const l = fails(list, id); if (l) out.push({ key: l > 1 && fails(list, id) !== 1 ? `level.${l}.base` : `biz.${id}.top`, text: `The ${BIZ[id].name} would lose money every day${l > 1 ? ` at level ${l}` : ''}. Give it more customers or a higher price, or make goods and staff cheaper.` }); }
  }
  const i = badRank(list); if (i > 0) out.push({ key: `rank.${i}.at`, text: `${RANKS[i].name} has to be reached at more than ${RANKS[i - 1].name}.` }); return out;
}
export const tidyNumber = (e, n) => Math.max(e.lo, Math.min(e.hi, Math.round(n * 100) / 100));
// Keeps only numbers we know, inside their limits, and only where they differ from normal. What cannot work goes back to normal.
export function saneTune(raw) {
  const out = {}; if (!raw || typeof raw !== 'object') return out;
  for (const key in ENTRIES) { const e = ENTRIES[key]; if (!Object.hasOwn(raw, key) || typeof raw[key] !== 'number' || !Number.isFinite(raw[key])) continue; const n = tidyNumber(e, raw[key]); if (n !== e.normal) out[key] = n; }
  const drop = (start) => { for (const k in out) if (k.startsWith(start)) delete out[k]; }; const first = Object.fromEntries(Object.entries(out).filter(([k]) => !k.startsWith('level.')));
  for (const id of BIZ_ORDER) if (tooLow(first, id) || fails(first, id)) drop(`biz.${id}.`); if (BIZ_ORDER.some((id) => fails(out, id))) drop('level.');
  // The ranks have to stay in order, or somebody could never get past one.
  if (badRank(out) > 0) for (let i = 1; i < RANKS.length; i++) delete out[`rank.${i}.at`]; return out;
}
export function useTune(raw) {
  const t = saneTune(raw); for (const key in ENTRIES) { const e = ENTRIES[key]; e.obj[e.prop] = t[key] ?? e.normal; }
  for (const k in ITEMS) { const x = ITEMS[k].value / ASK[k].value; ITEMS[k].ask = ASK[k].ask.map((n) => n * x); ITEMS[k].parts = Math.max(1, Math.round(ASK[k].parts * x)); }
  for (const id of BIZ_ORDER) { const d = BIZ[id]; d.start = Math.max(d.step, Math.round((FIRST[id].start * d.top) / FIRST[id].top / d.step) * d.step); } // the price a new company starts with
  return t;
}
