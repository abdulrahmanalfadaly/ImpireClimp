// Going into a company: what stands there, where you can put things, and what it sells. Used by the server and by the browser.
import { FURNITURE } from '../content.js';
import { BIZ } from '../data.js';

export const INSIDE = 12; // metres, and squares, from wall to wall
export const GUESTS = 9; // the most customers you see at the same time
export const THINGS_MAX = 60; // things in one company, with what is put away
const MARK = 'co:'; // the rooms of companies are called co:coffee and so on, next to the homes, which have the name of who lives there
export const roomFor = (id) => MARK + id;
export const companyIn = (room) => (typeof room === 'string' && room.startsWith(MARK) && Object.hasOwn(BIZ, room.slice(3)) ? room.slice(3) : null);

// ---- the room ----
// Where the till is, in metres from the middle, and how far the counter reaches. Customers queue in front of it.
export const TILL = { coffee: 0.6, pizza: 1.1, hotel: 1.3, farm: 1.5, bikes: 1.2, toys: 1.4, arcade: 0.5, studio: 3.4 };
export const FRONT = -2.5; export const QUEUE = 3; export const queueAt = (id, i) => ({ x: TILL[id], z: FRONT + i * 0.78, f: Math.PI });
// Squares that belong to the building, as [x, z, wide, deep] from the back left corner. Some only fill up with an upgrade.
const BACK = [0, 0, INSIDE, 3]; const BOARD = [11, 3, 1, 1];
const FIXED = {
  coffee: () => [BACK], pizza: (l) => [BACK, BOARD, ...(l > 2 ? [[10, 4, 2, 1]] : [])], hotel: () => [BACK, BOARD], farm: (l) => [BACK, BOARD, ...(l > 2 ? [[0, 9, 3, 3]] : [])], bikes: (l) => [BACK, BOARD, ...(l > 1 ? [[0, 8, 3, 4]] : [])],
  toys: () => [BACK, BOARD], arcade: (l) => [[5, 0, 7, 3], BOARD, ...(l > 1 ? [[0, 9, 3, 3]] : [])], studio: () => [BACK, BOARD],
};
export const fixed = (id, level) => FIXED[id](level);
// Squares where nothing solid may stand, so that people can always come in and queue.
const clear = (id) => [[9, 10, 3, 2], [Math.floor(TILL[id] + INSIDE / 2 - 0.5), 3, 2, 2]];
const area = (it) => { const [w, d] = FURNITURE[it.id].size; return it.r % 2 ? [it.x, it.z, d, w] : [it.x, it.z, w, d]; }; const meet = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
export function fitsInside(id, level, items, it, skip = null) {
  const a = area(it); if (a[0] < 0 || a[1] < 0 || a[0] + a[2] > INSIDE || a[1] + a[3] > INSIDE || fixed(id, level).some((b) => meet(a, b))) return false; if (FURNITURE[it.id].flat) return true;
  return !clear(id).some((b) => meet(a, b)) && !items.some((o) => o !== skip && o !== it && !FURNITURE[o.id].flat && meet(a, area(o)));
}
// What a company can buy for its room. A bed is for a home.
export const forCompany = (id) => { const f = FURNITURE[id]; return !!f && f.cost > 0 && !f.out && !f.gift && !f.tix && !f.chest && id !== 'bed'; };
// How every company looks until its boss moves something.
const t = (x, z, r = 0) => ({ id: 'guests', x, z, r }); const put = (id, x, z, r = 0) => ({ id, x, z, r });
const START = {
  coffee: [t(1, 4), t(1, 8), t(4, 9), t(5, 6), put('plant', 0, 11), put('plant', 0, 3), put('jukebox', 0, 6, 3), put('rug', 8, 7), put('sofa', 10, 7, 1), put('lamp', 11, 6)],
  pizza: [t(1, 5), t(1, 9), t(4, 10), t(5, 7), t(8, 8), put('plant', 0, 11), put('plant', 0, 3), put('plant', 11, 6)],
  hotel: [put('sofa', 0, 5, 3), put('sofa', 5, 5, 1), put('rug', 2, 5), put('plant', 0, 4), put('plant', 0, 9), t(1, 10), put('lamp', 5, 8), put('plant', 11, 6)],
  farm: [put('hay', 4, 4), put('hay', 0, 5), t(1, 7), t(5, 9), put('crate', 11, 6), put('crate', 11, 7), put('plant', 11, 8), put('plant', 0, 3)],
  bikes: [put('sofa', 0, 4, 3), put('plant', 0, 3), put('crate', 2, 5), put('rug', 4, 6), t(5, 9), t(8, 8), put('plant', 11, 6), put('lamp', 0, 7)],
  toys: [put('rug', 1, 6), put('beanbag', 0, 9), put('beanbag', 3, 10), t(5, 7), t(8, 8), put('crate', 0, 4), put('plant', 11, 6), put('lamp', 0, 11)],
  arcade: [put('cabinet', 0, 1, 3), put('cabinet', 0, 2, 3), put('cabinet', 0, 4, 3), put('cabinet', 0, 5, 3), put('cabinet', 4, 6), put('cabinet', 5, 6), put('cabinet', 7, 6), put('cabinet', 8, 6), put('beanbag', 4, 10), put('plant', 11, 6)],
  studio: [t(8, 8), put('beanbag', 1, 5), put('beanbag', 4, 6), put('beanbag', 2, 8), put('sofa', 5, 9, 2), put('rug', 5, 6), put('plant', 0, 11), put('plant', 11, 6), put('lamp', 0, 4)],
};
export const startItems = (id) => START[id].map((i) => ({ ...i })); const cache = {}; // the same list again and again, because a room compares it with what it knows
export const itemsOf = (id, sh) => sh.items || (cache[id] ||= startItems(id));

// ---- what it sells ----
export const PICKS = 3;
export const MENU = { best: 6, daily: 2 }; // how many percent more customers something brings that fits today's weather, and something that is good every day
// Six things each. `best` is the weather in which people want it; without it, it is good every day.
const all = (...l) => l.map(([id, name, best = null]) => ({ id, name, best }));
export const SELLS = {
  coffee: all(['coffee', 'Coffee'], ['cake', 'Cupcake'], ['cocoa', 'Hot chocolate', 'rain'], ['lemon', 'Iced lemonade', 'hot'], ['croissant', 'Croissant', 'cloudy'], ['sandwich', 'Sandwich', 'sunny']),
  pizza: all(['margherita', 'Margherita'], ['garlic', 'Garlic bread'], ['soup', 'Tomato soup', 'rain'], ['salad', 'Fresh salad', 'hot'], ['pasta', 'Spaghetti', 'cloudy'], ['veggie', 'Veggie pizza', 'sunny']),
  hotel: all(['breakfast', 'Breakfast'], ['towels', 'Fluffy towels'], ['umbrella', 'Umbrellas', 'rain'], ['cooler', 'Cold drinks', 'hot'], ['game', 'Board games', 'cloudy'], ['sunhat', 'Sun hats', 'sunny']),
  farm: all(['carrots', 'Carrots'], ['eggs', 'Fresh eggs'], ['gourd', 'Pumpkins', 'rain'], ['melon', 'Watermelons', 'hot'], ['corn', 'Sweet corn', 'cloudy'], ['berries', 'Strawberries', 'sunny']),
  bikes: all(['helmet', 'Helmets'], ['bell', 'Bells'], ['cape', 'Rain capes', 'rain'], ['bottle', 'Water bottles', 'hot'], ['light', 'Bike lights', 'cloudy'], ['basket', 'Baskets', 'sunny']),
  toys: all(['teddy', 'Teddy bears'], ['toybot', 'Toy robots'], ['puzzle', 'Puzzles', 'rain'], ['beachball', 'Beach balls', 'hot'], ['train', 'Toy trains', 'cloudy'], ['kite', 'Kites', 'sunny']),
  arcade: all(['popcorn', 'Popcorn'], ['tickets', 'Prize tickets'], ['nachos', 'Hot nachos', 'rain'], ['slush', 'Slushies', 'hot'], ['hotdog', 'Hot dogs', 'cloudy'], ['shades', 'Sunglasses', 'sunny']),
  studio: all(['shirt', 'T-shirts'], ['record', 'Records'], ['umbrella', 'Umbrellas', 'rain'], ['fan', 'Paper fans', 'hot'], ['scarf', 'Scarves', 'cloudy'], ['cap', 'Caps', 'sunny']),
};
export const SELL_IDS = [...new Set(Object.values(SELLS).flatMap((l) => l.map((s) => s.id)))];
export const WHEN = { rain: 'when it rains', hot: 'on hot days', cloudy: 'on cloudy days', sunny: 'when it is sunny' };
export const PRICED = ['coffee', 'pizza', 'farm', 'toys']; // where the price of the company is the price of one of these
export const menuOf = (id, sh) => sh.menu || SELLS[id].slice(0, PICKS).map((s) => s.id);
export const saneMenu = (id, menu) => (Array.isArray(menu) && menu.length === PICKS && new Set(menu).size === PICKS && menu.every((m) => SELLS[id].some((s) => s.id === m)) ? [...menu] : null);
// How many percent more customers come with these things in this weather. A company whose boss never chose anything sells what it always sold.
export const menuBrings = (id, menu, weather) => (menu ? SELLS[id].reduce((a, s) => a + (!menu.includes(s.id) ? 0 : !s.best ? MENU.daily : s.best === weather ? MENU.best : 0), 0) : 0);
export const bestMenu = (id, weather) => [...SELLS[id]].sort((a, b) => (b.best === weather) - (a.best === weather) || !a.best * -1 + !b.best * 1).slice(0, PICKS).map((s) => s.id);
