// Companies: eight buildings that are bought once and then belong to whoever has their shares. Used by the server and by the browser.
import { nice, cents } from '../state.js';
import { BIZ, BIZ_ORDER, LEVELS, RANKS } from '../data.js';
import { menuBrings } from './inside-rules.js';

export { BIZ, BIZ_ORDER };
export const SHARES = 100; // every company has a hundred shares, so one share is one percent
export const CITY = 'city'; // shares nobody has, after somebody was taken out of the city for good. The city sells them.
export const NIGHTS = 10; // how many nights a company earns, and a house costs money, while its owner is not playing
export const LEAVE_DAYS = 7; // real days without playing before somebody's shares go up for sale
export const WARN_DAYS = 5;
export const ASK_TIME = 3 * 864e5; // a question to buy in waits this long
export const CITY_PAYS = 0.75; // what the city gives for a whole company, compared with its worth
export const HALF = 0.5; // the part of a night's profit that goes to an upgrade until it is paid
export const GUESTS_MAX = 8; // more players than this in the hotel bring no extra
export const GUEST_EXTRA = 0.3; // what one player in the hotel brings, compared with a normal day
export const FEE_MAX = 200;
export const WORK_BRINGS = 1.6; // a normal shift brings the company this many times the normal wage
export const NAME_MAX = 20;

export const newShop = (id) => ({ shares: {}, boss: null, name: null, color: null, level: 1, price: BIZ[id].start, sold: 0, sales: 0, supplies: 0, wages: 0, extra: 0, acc: 0, debt: 0, broken: false, last: null, tries: [], help: null, up: null, perf: 1, hist: [], late: 0, sale: {}, gone: {}, asks: [], pool: {}, fee: BIZ.hotel.fee, items: null, store: [], menu: null }); // things inside stay as they came until the boss moves something

// ---- who has it ----
export const started = (sh) => Object.keys(sh.shares).length > 0; // somebody owns it
export const nameOf = (id, sh) => sh?.name || BIZ[id].name;
export const called = (id, sh) => sh?.name || `the ${BIZ[id].name}`; // in the middle of a sentence: a name somebody chose needs no "the"
export const colorOf = (id, sh) => sh?.color || BIZ[id].color;
export const sharesOf = (sh, pid) => sh.shares[pid] || 0;
// Whoever has the most shares is the boss. When two have the same, whoever was the boss stays it.
export function bossOf(shares, was, ok = () => true) {
  const list = Object.keys(shares).filter((k) => k !== CITY && ok(k)); if (!list.length) return null;
  const most = Math.max(...list.map((k) => shares[k])); return shares[was] === most && list.includes(was) ? was : list.find((k) => shares[k] === most);
}
// Would this person still be the boss after giving `n` shares away, one buyer taking them all?
export const losesBoss = (sh, pid, n, to = null) => { if (sh.boss !== pid) return false; const s = { ...sh.shares }; s[pid] -= n; const buyer = to || 'someone'; s[buyer] = (s[buyer] || 0) + n; if (s[pid] <= 0) delete s[pid]; return bossOf(s, pid) !== pid; };
// Splits `n` whole shares over people in proportion to `parts`, so it always adds up. `max` is the most each one can take.
export function split(n, parts, max = null) {
  const ids = Object.keys(parts); const all = ids.reduce((a, k) => a + parts[k], 0); const out = {}; if (!all) return out;
  const room = (k) => (max ? max[k] : Infinity) - out[k]; for (const k of ids) out[k] = Math.min(max ? max[k] : Infinity, Math.floor((n * parts[k]) / all));
  const rest = (k) => (n * parts[k]) / all - out[k]; let left = n - ids.reduce((a, k) => a + out[k], 0);
  while (left > 0) { const k = ids.filter((x) => room(x) > 0).sort((a, b) => rest(b) - rest(a))[0]; if (!k) break; out[k]++; left--; } return out;
}
// Somebody buys in: everybody else gives some shares, in proportion, and always keeps at least one.
export const others = (sh, pid) => Object.fromEntries(Object.entries(sh.shares).filter(([k]) => k !== pid));
export const mostNew = (sh, pid) => Object.values(others(sh, pid)).reduce((a, n) => a + n - 1, 0);
export const givers = (sh, pid, n) => { const o = others(sh, pid); return split(n, o, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v - 1]))); };
export const afterAsk = (sh, pid, n) => { const s = { ...sh.shares }; const g = givers(sh, pid, n); for (const k in g) s[k] -= g[k]; s[pid] = (s[pid] || 0) + n; return s; };
export const poolSum = (sh) => cents(Object.values(sh.pool).reduce((a, n) => a + n, 0));
export const forSale = (sh, not = null) => Object.entries(sh.sale).reduce((a, [k, n]) => a + (k === not ? 0 : n), 0);
export const companiesMax = (rank) => rank + 1; // one company at first, and one more with each rank
export const noMore = (rank) => rank >= RANKS.length - 1; // at the top there is no next rank to wait for

// ---- what it is worth ----
export const assets = (id, level) => { let v = BIZ[id].cost; for (let l = 1; l < level; l++) v += BIZ[id].cost * LEVELS[l].cost; return v; };
export const worthOf = (id, sh) => cents(assets(id, sh.level) * (0.55 + 0.45 * sh.perf));
export const sharePrice = (id, sh) => { const p = worthOf(id, sh) / SHARES; return p < 1000 ? cents(p) : Math.round(p); };
export const cityPrice = (id, sh) => Math.round(Math.min(worthOf(id, sh), assets(id, sh.level)) * CITY_PAYS);
export const upgradeCost = (id, sh) => (sh.level < LEVELS.length ? nice(BIZ[id].cost * LEVELS[sh.level].cost) : null);

// ---- a day of business ----
export const repairCost = (id, perks = []) => nice(BIZ[id].wage * (perks.includes('handy') ? 0.5 : 1));
export const topPrice = (id, sh) => BIZ[id].top * LEVELS[sh.level - 1].top;
export const unitCost = (id, perks = []) => cents(BIZ[id].unit * (perks.includes('supplies') ? 0.9 : 1));
export const wageOf = (id, perks = []) => Math.round(BIZ[id].wage * (perks.includes('boss') ? 0.9 : 1));
// How many people would buy over a whole day at this price.
export function demand(id, sh, { weather = 'sunny', built = 0, perks = [] } = {}, price = sh.price) {
  const d = BIZ[id]; return d.base * LEVELS[sh.level - 1].base * Math.max(0, 1 - price / topPrice(id, sh)) * d.weather[weather] * (sh.broken ? 0.5 : 1) * (1 + built * 0.04) * (perks.includes('regulars') ? 1.08 : 1) * (1 + menuBrings(id, sh.menu, weather) / 100);
}
// The price that earns the most, and what a well run company of this size earns on a normal day.
export const bestPrice = (id, sh, perks = []) => (topPrice(id, sh) + unitCost(id, perks)) / 2;
export const normalProfit = (id, sh) => { const top = topPrice(id, sh); return (BIZ[id].base * LEVELS[sh.level - 1].base * (top - BIZ[id].unit) ** 2) / (4 * top) - BIZ[id].wage; };
// What it earned tonight changes what it is worth, slowly, so one bad day is not a disaster.
export const nextPerf = (perf, profit, normal) => Math.round((perf + 0.15 * (Math.max(0, Math.min(2, profit / normal)) - perf)) * 1e4) / 1e4;
// The hotel hires nobody. Every player who stays there does for it what a worker does elsewhere.
export const guestsBring = (sh, guests) => Math.round(Math.min(GUESTS_MAX, guests) * GUEST_EXTRA * normalProfit('hotel', sh));

// ---- working there ----
export const NEW_LEVEL = 6; // below this level you are a newcomer, and the city adds a quarter to your wages
export const NEW_BONUS = 1.25;
export const NEW_HELP = 0.5; // the city pays this part of a newcomer's wage, so hiring one is a good deal for the company
export const SHIFTS_MAX = 5;
export const WAGES = ['Low', 'Normal', 'High'];
export const wageChoices = (id) => [0.75, 1, 1.5].map((x) => nice(BIZ[id].pay * x));
export const TIPS = [0, 0.25, 0.5]; // fine, good, great
export const tipFor = (wage, i) => (TIPS[i] ? Math.max(1, Math.round(wage * TIPS[i])) : 0);
export const paidFor = (q) => (q < 0.05 ? 0 : 0.25 + q); // a good shift pays a quarter more than the normal wage
export const workBrings = (id, q) => Math.round(BIZ[id].pay * WORK_BRINGS * paidFor(q));
export const TEAMS = BIZ_ORDER.filter((id) => BIZ[id].job === 'team'); // played together in a yard
export const DESKS = BIZ_ORDER.filter((id) => ['rush', 'fix', 'show'].includes(BIZ[id].job)); // played alone
