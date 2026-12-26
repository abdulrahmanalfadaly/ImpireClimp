// Homes: where the houses stand, what they cost, and what fits in a garden. Used by the server and by the browser.
import { nice } from '../state.js';
import { JOB_PAY, FURNITURE } from '../content.js';
import { isPlant, plantsIn, PLANT_MAX } from './plant-rules.js';

// Four streets of five houses each. z is the middle of the house; the garden lies in front of it, towards +z.
// What a place on each street costs. It can be changed on the dashboard, so it is always read from here.
export const STREETS = { climb: { name: 'Climb Street', z: -18, cost: 6500 }, maple: { name: 'Maple Lane', z: -90.5, cost: 5000 }, north: { name: 'North Street', z: -61, cost: 5000 }, beach: { name: 'Beach Lane', z: 13, cost: 9000 } };
export const PLOT_X = [-141, -127, -113, -86, -72];
export const PLOTS = Object.values(STREETS).flatMap((st, r) => PLOT_X.map((x, i) => ({ id: `h${r}${i}`, no: i + 1, street: st.name, x, z: st.z, get price() { return st.cost; } })));
export const plotAt = (id) => PLOTS.find((p) => p.id === id);
export const plotName = (p) => `${p.no} ${p.street}`;
export const gateOf = (p) => [p.x, p.z + 11.3];
// `room` is how much bigger your room gets, in squares each way.
export const HOUSES = {
  cabin: { name: 'Cozy cabin', cost: 0, room: 0 }, family: { name: 'Family house', cost: 25000, room: 1 }, villa: { name: 'Villa', cost: 220000, room: 2 }, mansion: { name: 'Mansion', cost: 750000, room: 4 },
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
  if (isPlant(it.id) && plantsIn(items.filter((o) => o !== skip && o !== it)) >= PLANT_MAX) return false; return !items.some((o) => { if (o === skip || o === it) return false; const [a, b] = box(o); return it.x < o.x + a && it.x + w > o.x && it.z < o.z + b && it.z + d > o.z; });
}
// Where a garden thing stands, seen from the middle of the house.
export const gardenSpot = (it) => { const [w, d] = FURNITURE[it.id].size; const [a, b] = it.r % 2 ? [d, w] : [w, d]; return { x: it.x + a / 2 - GARDEN.w / 2, z: it.z + b / 2 + 3.9, a, b }; };
export const charm = (house) => (house?.garden || []).reduce((a, i) => a + FURNITURE[i.id].comfort, 0);
// Takes over a garden somebody arranged in their browser, but only if it holds exactly the things they own.
// Plants go on growing, also when they are moved. Only what comes out of storage starts from the beginning.
export function saneGarden(r, raw, now) {
  const h = r.s.house; if (!h || !raw || !Array.isArray(raw.garden) || !Array.isArray(raw.store) || raw.garden.length > 72) return false; const ids = (g, s) => JSON.stringify([...g.map((i) => String(i?.id)), ...s.map(String)].sort());
  const next = raw.garden.map((i) => ({ id: String(i?.id), x: Math.round(+i?.x) || 0, z: Math.round(+i?.z) || 0, r: ((Math.round(+i?.r) || 0) % 4 + 4) % 4 })); if (ids(next, raw.store) !== ids(h.garden, r.s.home.store) || !next.every((i) => gardenFits(next, i, i))) return false;
  const old = h.garden.filter((i) => isPlant(i.id)); const take = (ok) => { const k = old.findIndex(ok); return k < 0 ? null : old.splice(k, 1)[0]; }; const plants = next.filter((i) => isPlant(i.id)); const grow = (i, o) => { if (o) { i.t = o.t; if (o.w) i.w = true; } };
  for (const i of plants) grow(i, take((o) => o.id === i.id && o.x === i.x && o.z === i.z)); for (const i of plants) { if (!i.t) grow(i, take((o) => o.id === i.id)); i.t ||= now; } h.garden = next; r.s.home.store = raw.store.map(String); return true;
}
// ---- where you live: without a home, in the hotel, or in a house of your own ----
export const FEES = { move: 60, tired: 10, rested: 10 }; // the moving van in dollars, and how many percent less and more you earn
export const homeOf = (s) => (s.house ? 'house' : s.hotel ? 'hotel' : 'homeless');
export const HOME_NAMES = { homeless: 'Homeless', hotel: 'Hotel guest', house: 'House owner' };
export const workX = (s) => ({ homeless: 1 - FEES.tired / 100, hotel: 1 + FEES.rested / 100, house: 1 })[homeOf(s)];
// ---- what a house is worth: what was paid for it. A house is money you still have, just not in your pocket ----
export const SELL_BACK = 0.9;
export const houseWorth = (h) => (h ? h.paid || 0 : 0);
export const houseBack = (h) => Math.round(houseWorth(h) * SELL_BACK);
// What moving costs. A cheaper street gives part of the difference back, so the answer can be below zero. `worth` is what the house is worth afterwards.
export function moving(h, to) {
  const from = plotAt(h.plot); if (to.price >= from.price) return { cost: FEES.move + to.price - from.price, worth: h.paid + to.price - from.price };
  const less = Math.max(0, Math.min(from.price - to.price, h.paid - to.price)); return { cost: FEES.move - Math.round(less * SELL_BACK), worth: h.paid - less };
}
export { nice, JOB_PAY };
