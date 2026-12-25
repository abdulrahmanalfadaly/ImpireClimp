// The rules of the food truck: what it sells, where people are hungry, what they pay and what they order. Used by the server and by the browser.
import { RUSH } from '../content.js';
import { onRoad } from './land.js';

// ---- what a truck looks like and cooks ----
export const COLORS = { teal: ['Teal', '#14a69a'], red: ['Red', '#ff5d47'], blue: ['Blue', '#2e7bff'], yellow: ['Yellow', '#ffb81f'], pink: ['Pink', '#ff7eb6'], purple: ['Purple', '#8b5cf6'], green: ['Green', '#3aaf5c'], night: ['Night', '#2b3a63'] };
export const FOODS = { arcade: ['Burgers', 'BURGERS', 'a burger'], lemon: ['Lemonade', 'LEMONADE', 'a lemonade'], coffee: ['Coffee', 'COFFEE', 'a coffee'] };
export const NAME_MAX = 20;
export const NEW_TRUCK = { name: '', color: 'teal', food: 'arcade', price: 0 };
export const menuOf = (food) => [...RUSH[food].base, ...RUSH[food].extras];

// ---- places in the truck, seen from its middle: [right of the driver's view, forward]. The window is on the +x side ----
export const WINDOW = [1.05, -0.45]; // where the counter is
export const SPOTS = [[2.3, -1.95], [2.3, -0.45], [2.3, 1.05], [4, -1.2], [4, 0.3], [4, -2.7]]; // three at the counter, three behind them
export const COUNTER = 3;
export const LONG = 2.55; export const WIDE = 1.15;
export const placeAt = ({ x, z, f }, [a, b]) => [x + Math.cos(f) * a + Math.sin(f) * b, z - Math.sin(f) * a + Math.cos(f) * b];
// Where the middle of a parked truck stands, and where its customers do. All of it has to be off the street.
export const footprint = (at) => [...[-LONG, -1.3, 0, 1.3, LONG].flatMap((b) => [-WIDE, WIDE].map((a) => placeAt(at, [a, b]))), ...SPOTS.map((s) => placeAt(at, s))];
export const offRoad = (at) => footprint(at).every(([x, z]) => !onRoad(x, z));

// ---- where people are hungry ----
// `hot`, `rain` and so on say how much the weather changes how many people come by.
export const PLACES = [
  { id: 'beach', name: 'the beach', at: [-26, 28.5], in: [-67, 22.5, 70, 175], n: 1.1, sunny: 1.15, hot: 1.45, rain: 0.35 },
  { id: 'park', name: 'the Fun Park', at: [110, 14.5], in: [92, -40, 140, 33], n: 1.1, rain: 0.6 },
  { id: 'square', name: 'Market Square', at: [-14, -71], in: [-39, -94, 39, -49], n: 1 },
  { id: 'work', name: 'Work Town', at: [58, -52], in: [39, -100, 140, -40], n: 0.95 },
  { id: 'street', name: 'Climb Street', at: [22, 8.5], in: [-67, -40, 84, 22.5], n: 1 },
  { id: 'homes', name: 'Homes', at: [-93, 8.5], in: [-151, -105, -67, 23], n: 0.85 },
  { id: 'harbor', name: 'the harbor', at: [84, 29], in: [70, 23, 140, 40], n: 0.9, rain: 0.6 },
];
export const placeOf = (x, z) => PLACES.find(({ in: [a, b, c, d] }) => x >= a && x <= c && z >= b && z <= d) || { id: 'quiet', name: 'a quiet spot', n: 0.35 };
export const HUNGRY = 240; export const HUNGRY_X = 1.6; // now and then one place gets very hungry, for this many seconds
const TASTE = { lemon: { hot: 1.35, sunny: 1.1, cloudy: 0.9, rain: 0.6 }, coffee: { hot: 0.6, sunny: 0.95, cloudy: 1.15, rain: 1.6 }, arcade: {} };
// ---- the price ----
export const FAIR = [3, 14, 90, 200, 450, 1000]; // by rank
export const fairPrice = (rank) => FAIR[rank] ?? FAIR[0];
export const maxPrice = (rank) => fairPrice(rank) * 4;
export const costOf = (rank) => Math.round(fairPrice(rank) * 30) / 100; // what goes into one order
export const wants = (price, fair) => Math.max(0, Math.min(1.6, 1.9 - (0.9 * price) / fair)); // 1 at the usual price
// How busy it gets here: 1 is a normal day.
export const busy = ({ place, weather, food, hungry }) => place.n * (place[weather] ?? 1) * (TASTE[food]?.[weather] ?? 1) * (hungry === place.id ? HUNGRY_X : 1);
export const busyWord = (n) => (n >= 1.5 ? 'Very hungry' : n >= 1.05 ? 'Hungry' : n >= 0.7 ? 'Normal' : 'Quiet');
export const EVERY = 6; export const LEAST = 1.7; // seconds between customers on a normal day, and at the busiest
export const PATIENCE = 24; export const SHORTEST = 15; export const WALK = 1.6; export const WRONG = 2.5; export const COOK = 350; // seconds, and the shortest time between two orders in ms
export const FRIENDS = 2; export const FRIEND_WAIT = 60; export const FRIEND_R = 6; // real people who can order at once, how long they wait, and how far they can walk away
export const TREAT = 40; export const TREAT_X = 1.2; // good food makes you quicker on your feet for a while
// What somebody orders. The longer the truck is open, the more they want on it.
export function orderFor(food, served, rnd = Math.random) { const { base, extras } = RUSH[food]; const l = [...extras]; const n = 1 + Math.floor(rnd() * Math.min(3, 1 + Math.floor(served / 6))); const out = [base[Math.floor(rnd() * base.length)]]; for (let i = 0; i < n; i++) out.push(...l.splice(Math.floor(rnd() * l.length), 1)); return out; }
export const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
// An order somebody put together on their own: one base and up to four extras, each once.
export const goodOrder = (food, l) => Array.isArray(l) && l.length <= 5 && new Set(l).size === l.length && l.every((x) => menuOf(food).includes(x)) && l.filter((x) => RUSH[food].base.includes(x)).length === 1;
export const tipOf = (price, left, streak) => Math.round(price * 30 * left * (1 + Math.min(4, streak - 1) * 0.12)) / 100;
// What to try next time, said at the end.
export const advice = ({ served, lost, price, fair, turned }) => (!served && !lost ? 'Nobody came by. Try a place with more people, or a lower price.' : lost > served / 2 ? 'Many people got tired of waiting. A higher price brings fewer people, and more for each one.' : price > fair * 1.35 && turned > 1 ? 'Some people looked at the price and walked on. A lower price may earn you more.' : price < fair * 0.8 ? 'Everybody loved the price. You could ask for a bit more.' : 'Good work. Look for the hungry place on your map next time.');
