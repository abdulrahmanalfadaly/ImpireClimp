// Homes: where the houses stand, what they cost, and what fits in a garden. Used by the server and by the browser.
import { nice } from '../state.js';
import { JOB_PAY, FURNITURE } from '../content.js';

// Four streets of five houses each. z is the middle of the house; the garden lies in front of it, towards +z.
const ROWS = [['Climb Street', -18, 450], ['Maple Lane', -90.5, 300], ['North Street', -61, 300], ['Beach Lane', 13, 900]];
export const PLOT_X = [-141, -127, -113, -86, -72];
export const PLOTS = ROWS.flatMap(([street, z, price], r) => PLOT_X.map((x, i) => ({ id: `h${r}${i}`, no: i + 1, street, x, z, price })));
export const plotAt = (id) => PLOTS.find((p) => p.id === id);
export const plotName = (p) => `${p.no} ${p.street}`;
export const gateOf = (p) => [p.x, p.z + 11.3];
export const MOVE_FEE = 60;
// `room` is how much bigger your room gets, in squares each way.
export const HOUSES = {
  cabin: { name: 'Cozy cabin', cost: 0, room: 0 }, family: { name: 'Family house', cost: 1500, room: 1 }, villa: { name: 'Villa', cost: 12000, room: 2 }, mansion: { name: 'Mansion', cost: 60000, room: 4 },
};
export const HOUSE_ORDER = Object.keys(HOUSES);
export const HOUSE_WALLS = ['#ffe0a8', '#ffc2d6', '#bfe3ff', '#fff3df', '#d9ccff', '#c9f0d4', '#ffb99a', '#8fa8d6'];
export const HOUSE_ROOFS = ['#ff5d47', '#8b5cf6', '#2e7bff', '#12a871', '#e0559b', '#c9731f', '#1b2747', '#ffc83d'];
export const HOUSE_DOORS = ['#7a4a2c', '#ff5d47', '#2e7bff', '#12a871', '#ffc83d', '#ffffff'];
export const HOUSE_NOTES = ['Lovely garden!', 'So cozy!', 'Wow, look at that!', 'Best house on the street!', 'Can I move in?', 'Great colours!'];
// The garden is twelve squares wide and six deep, with a path to the door in the middle.
export const GARDEN = { w: 12, d: 6, path: [5, 7] };
const box = (o) => { const [w, d] = FURNITURE[o.id].size; return o.r % 2 ? [d, w] : [w, d]; };
export function gardenFits(items, it, skip = null) {
  const [w, d] = box(it); if (!FURNITURE[it.id].out || it.x < 0 || it.z < 0 || it.x + w > GARDEN.w || it.z + d > GARDEN.d || (it.x < GARDEN.path[1] && it.x + w > GARDEN.path[0])) return false;
  return !items.some((o) => { if (o === skip || o === it) return false; const [a, b] = box(o); return it.x < o.x + a && it.x + w > o.x && it.z < o.z + b && it.z + d > o.z; });
}
export const charm = (house) => (house?.garden || []).reduce((a, i) => a + FURNITURE[i.id].comfort, 0);
// Takes over a garden somebody arranged in their browser, but only if it holds exactly the things they own.
export function saneGarden(r, raw) {
  const h = r.s.house; if (!h || !raw || !Array.isArray(raw.garden) || !Array.isArray(raw.store) || raw.garden.length > 72) return false; const ids = (g, s) => JSON.stringify([...g.map((i) => String(i?.id)), ...s.map(String)].sort());
  const next = raw.garden.map((i) => ({ id: String(i?.id), x: Math.round(+i?.x) || 0, z: Math.round(+i?.z) || 0, r: ((Math.round(+i?.r) || 0) % 4 + 4) % 4 })); if (ids(next, raw.store) !== ids(h.garden, r.s.home.store) || !next.every((i) => gardenFits(next, i, i))) return false;
  h.garden = next; r.s.home.store = raw.store.map(String); return true;
}
// ---- renting out: a second house earns money when somebody else lives in it ----
export const LETS_MAX = 2; export const KEEP_FREE = 4; export const RENT_LATE = 2; export const SELL_BACK = 0.9;
export const RENTS = [['Low rent', 0.03], ['Fair rent', 0.05], ['High rent', 0.08]];
export const rentOf = (p, i) => Math.max(5, Math.round(p.price * RENTS[i][1]));
export const letsWorth = (lets) => (lets || []).reduce((a, l) => a + (plotAt(l.plot)?.price || 0), 0);
export { nice, JOB_PAY };
// What a house is worth: the place and everything spent on making it bigger. A house is money you still have, just not in your pocket.
// What moving costs. A cheaper street gives part of the difference back, so the answer can be below zero.
export const moveCost = (from, to) => MOVE_FEE + (to.price < from.price ? -Math.round((from.price - to.price) * SELL_BACK) : to.price - from.price);
export const houseWorth = (h) => (h && !h.rent ? (PLOTS.find((p) => p.id === h.plot)?.price || 0) + HOUSE_ORDER.slice(0, HOUSE_ORDER.indexOf(h.size) + 1).reduce((a, k) => a + HOUSES[k].cost, 0) : 0);
