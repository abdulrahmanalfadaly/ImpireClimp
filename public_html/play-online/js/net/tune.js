// Every price in the game that can be changed on the dashboard. The numbers live where they are used, in data.js, content.js and the rules.
// This is a list of where to find them. What the owner changes is kept with the city, sent to every browser, and put in place there.
import { RANKS, ITEMS, BIZ, BIZ_ORDER, RIDES } from '../data.js';
import { JOB_PAY, JOBS, JOB_ORDER, STYLE, FURNITURE, PETS, PROJECTS } from '../content.js';
import { STREETS, HOUSES, FEES } from './homes-rules.js';
import { FAIR } from './truck-rules.js';

const MOST = 1e9; const one = (key, label, obj, prop, lo = 0, hi = MOST, unit = '$') => ({ key, label, obj, prop, lo, hi, unit });
const costs = (what, list, name = (k) => list[k].name) => Object.keys(list).filter((k) => list[k].cost > 0).map((k) => one(`${what}.${k}`, name(k), list[k], 'cost', 1));
// title, what it is for, and rows of numbers. A row with more than one number is a table, and `heads` names its columns.
export const GROUPS = {
  companies: { title: 'Companies', icon: 'shop', note: 'What each company costs, and how it earns. A new price counts for whoever buys next, and share prices move with it.', heads: ['Costs', 'Best price ends at', 'Goods cost', 'Staff a day', 'A shift pays', 'Customers a day'],
    rows: BIZ_ORDER.map((id) => ({ label: BIZ[id].name, cells: [['cost', 'Price', 1], ['top', 'Highest price anybody pays', 2], ['unit', 'What one sale costs', 0], ['wage', 'Its own staff, a day', 0], ...(BIZ[id].pay ? [['pay', 'What a shift pays', 1]] : [null]), ['base', 'Customers on a normal day', 1, 1e5, '']].map((c) => c && one(`biz.${id}.${c[0]}`, `${BIZ[id].name}: ${c[1].toLowerCase()}`, BIZ[id], c[0], c[2], c[3], c[4])) })) },
  homes: { title: 'Houses', icon: 'home', note: 'The first price is for the place with a small cabin. The bigger houses cost this on top.', rows: [...Object.keys(STREETS).map((k) => one(`street.${k}`, `A house on ${STREETS[k].name}`, STREETS[k], 'cost', 1)), ...['family', 'villa', 'mansion'].map((k) => one(`house.${k}`, `Make it a ${HOUSES[k].name.toLowerCase()}`, HOUSES[k], 'cost', 1)), one('fee.move', 'The moving van', FEES, 'move'), one('fee.tired', 'Homeless people earn less', FEES, 'tired', 0, 90, '%'), one('fee.rested', 'Hotel guests earn more', FEES, 'rested', 0, 200, '%')] },
  ranks: { title: 'Ranks', icon: 'trophy', note: 'What it takes to reach a rank, what a house costs every day at that rank, the most debt somebody can have, and what a street job and a truck meal pay.', heads: ['Reached at', 'Living costs a day', 'Most debt', 'A street job pays', 'A truck meal costs'],
    rows: RANKS.map((r, i) => ({ label: r.name, cells: [i ? one(`rank.${i}.at`, `${r.name}: reached at`, r, 'at', 1, 1e12) : null, one(`rank.${i}.living`, `${r.name}: living costs a day`, r, 'living'), one(`rank.${i}.debt`, `${r.name}: most debt`, r, 'debt'), one(`rank.${i}.job`, `${r.name}: a street job`, JOB_PAY, i, 1), one(`rank.${i}.meal`, `${r.name}: a truck meal`, FAIR, i, 1)] })) },
  jobs: { title: 'Street jobs', icon: 'job', note: 'How much of the normal job pay each job brings. 1 is normal.', rows: JOB_ORDER.map((k) => one(`job.${k}`, JOBS[k].name, JOBS[k], 'x', 0.1, 20, '×')) },
  rides: { title: 'Food truck, cars and boats', icon: 'car', rows: costs('ride', RIDES) },
  items: { title: 'Things to fix', icon: 'wrench', note: 'What people pay for a well repaired one. What the scrapyard asks follows it.', rows: Object.keys(ITEMS).map((k) => one(`item.${k}`, ITEMS[k].name, ITEMS[k], 'value', 1)) },
  pets: { title: 'Pets', icon: 'paw', rows: costs('pet', PETS, (k) => `${PETS[k].name}, ${PETS[k].kind.toLowerCase()}`) },
  style: { title: 'Outfits', icon: 'shirt', rows: costs('style', STYLE) },
  furniture: { title: 'Furniture', icon: 'home', rows: costs('fur', FURNITURE) },
  projects: { title: 'City projects', icon: 'flag', rows: costs('project', PROJECTS) },
};
export const ENTRIES = Object.fromEntries(Object.entries(GROUPS).flatMap(([g, { rows }]) => rows.flatMap((r) => r.cells || [r]).filter(Boolean).map((e) => [e.key, { ...e, group: g, normal: e.obj[e.prop] }])));
const ASK = Object.fromEntries(Object.keys(ITEMS).map((k) => [k, { ask: ITEMS[k].ask, parts: ITEMS[k].parts, value: ITEMS[k].value }]));
// Keeps only numbers we know, inside their limits, and only where they differ from normal.
export function saneTune(raw) {
  const out = {}; if (!raw || typeof raw !== 'object') return out;
  for (const key in ENTRIES) { const e = ENTRIES[key]; if (!Object.hasOwn(raw, key) || typeof raw[key] !== 'number' || !Number.isFinite(raw[key])) continue; const n = Math.max(e.lo, Math.min(e.hi, Math.round(raw[key] * 100) / 100)); if (n !== e.normal) out[key] = n; }
  // The ranks have to stay in order, or somebody could never get past one.
  for (let i = 1; i < RANKS.length; i++) { const at = (j) => (j ? out[`rank.${j}.at`] ?? ENTRIES[`rank.${j}.at`].normal : 0); if (at(i) <= at(i - 1)) for (let j = 1; j < RANKS.length; j++) delete out[`rank.${j}.at`]; }
  // Nobody would buy anything if it cost more to make than people pay.
  for (const id of BIZ_ORDER) { const v = (k) => out[`biz.${id}.${k}`] ?? ENTRIES[`biz.${id}.${k}`].normal; if (v('top') < v('unit') + 1) { delete out[`biz.${id}.top`]; delete out[`biz.${id}.unit`]; } }
  return out;
}
export function useTune(raw) {
  const t = saneTune(raw); for (const key in ENTRIES) { const e = ENTRIES[key]; e.obj[e.prop] = t[key] ?? e.normal; }
  for (const k in ITEMS) { const x = ITEMS[k].value / ASK[k].value; ITEMS[k].ask = ASK[k].ask.map((n) => n * x); ITEMS[k].parts = Math.max(1, Math.round(ASK[k].parts * x)); }
  return t;
}
