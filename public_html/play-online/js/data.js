// All the game's content and balance numbers live here, so tuning the game never means touching the engine.

export const DAY_START = 8 * 60;
export const DAY_END = 22 * 60;
export const MINUTES_PER_SECOND = 4.2; // one game day is about 200 real seconds

// `living` is what a house owner pays every city day, and `debt` is the most the bank lets somebody owe.
export const RANKS = [
  { at: 0, name: 'Dreamer', living: 10, debt: 100 },
  { at: 1000, name: 'Hustler', living: 45, debt: 1000 },
  { at: 50000, name: 'Boss', living: 600, debt: 20000 },
  // From here on, money is not enough. The deeds are in net/climb-rules.js.
  { at: 500000, name: 'Leader', living: 3500, debt: 150000, deeds: ['companies', 'grown'] },
  { at: 2000000, name: 'Legend', living: 10000, debt: 500000, deeds: ['villa', 'cup', 'upgraded'] },
  { at: 10000000, name: 'The GOAT', living: 25000, debt: 2000000, deeds: ['projects', 'star', 'rare'] },
];

// Your tower gains one floor each time your net worth passes one of these for the first time.
export const FLOORS = [75, 150, 300, 600, 1200, 2500, 5000, 10000, 25000, 60000, 120000, 250000];

export const ITEMS = {
  skateboard: { name: 'Skateboard', ask: [10, 16], parts: 3, value: 38, unlock: 0, part: 'wheels', decoys: ['battery', 'speaker'] },
  boombox: { name: 'Boombox', ask: [18, 27], parts: 5, value: 60, unlock: 0, part: 'speaker', decoys: ['wheels', 'propeller'] },
  bike: { name: 'Bike', ask: [38, 54], parts: 9, value: 118, unlock: 100, part: 'bikewheel', decoys: ['battery', 'stick'] },
  console: { name: 'Game console', ask: [75, 105], parts: 16, value: 225, unlock: 400, part: 'stick', decoys: ['speaker', 'propeller'] },
  drone: { name: 'Drone', ask: [170, 230], parts: 34, value: 490, unlock: 1500, part: 'propeller', decoys: ['bikewheel', 'battery'] },
  moped: { name: 'Moped', ask: [480, 640], parts: 80, value: 1380, unlock: 6000, part: 'battery', decoys: ['wheels', 'stick'] },
  car: { name: 'Classic car', ask: [3000, 4000], parts: 500, value: 8200, unlock: 120000, part: 'carwheel', decoys: ['bikewheel', 'battery'] },
  plane: { name: 'Small plane', ask: [14000, 18000], parts: 2200, value: 37000, unlock: 700000, part: 'bigprop', decoys: ['propeller', 'carwheel'] },
};
export const PART_NAMES = { wheels: 'Wheels', battery: 'Battery', speaker: 'Speaker', propeller: 'Propeller', bikewheel: 'Bike wheel', stick: 'Joystick', carwheel: 'Car wheel', bigprop: 'Plane propeller' };
export const CONDITIONS = {
  rough: { name: 'Rough', value: 0.88, parts: 1.8, ask: 0.8, grime: 9 },
  used: { name: 'Used', value: 1, parts: 1, ask: 1, grime: 7 },
  solid: { name: 'Solid', value: 1.12, parts: 0.6, ask: 1.2, grime: 5 },
};
export const PAINTS = [
  { id: 'coral', name: 'Coral', hex: '#ff5d47' },
  { id: 'gold', name: 'Gold', hex: '#ffc02e' },
  { id: 'mint', name: 'Mint', hex: '#22c58b' },
  { id: 'sky', name: 'Sky', hex: '#2e9bff' },
  { id: 'grape', name: 'Grape', hex: '#8b5cf6' },
];

// The eight companies. Each one is a building that is bought once, and then belongs to whoever has its shares.
// Demand is a straight line: the higher the price, the fewer people buy. `top` is the price where nobody buys.
// `wage` is what its own staff costs every day, and `pay` is what a player gets for one normal shift there.
// `fee` is what a room costs for a night until the owner of the hotel changes it.
// `job` is the work inside: 'rush' at the counter, 'team' in a yard, 'fix' with tools, 'show' on stage, or 'stay' for the hotel, where guests are what workers are elsewhere.
export const BIZ = {
  coffee: {
    name: 'Corner Cafe', kind: 'Cafe', what: 'coffee', cost: 3000, base: 120, top: 10, unit: 2, step: 0.5, start: 5, wage: 40, pay: 45, job: 'rush', color: '#1f9e8f',
    weather: { sunny: 1, hot: 0.8, cloudy: 1.1, rain: 1.25 }, boss: 'Theo',
    pitch: 'The first real company for most people. Cold, wet days are busy days.',
    upgrades: ['Pastry shelf', 'Second espresso machine'],
  },
  pizza: {
    name: 'Pizza Kitchen', kind: 'Pizza kitchen', what: 'pizza', cost: 10000, base: 170, top: 24, unit: 6, step: 1, start: 12, wage: 120, pay: 130, job: 'team', color: '#12a871',
    weather: { sunny: 1, hot: 0.85, cloudy: 1.05, rain: 1.2 }, boss: 'Nadia',
    pitch: 'Everybody likes pizza. A good team makes it much faster.',
    upgrades: ['A bigger oven', 'Pizza delivery'],
  },
  hotel: {
    name: 'Sunset Hotel', kind: 'Hotel', what: 'night', cost: 10000, base: 22, top: 120, unit: 20, step: 5, start: 60, wage: 100, pay: 0, fee: 15, job: 'stay', color: '#ff8a4c',
    weather: { sunny: 1.05, hot: 1.05, cloudy: 0.95, rain: 0.95 }, boss: 'Marisol',
    pitch: 'Players without a house can stay here. The more of them, the more it earns.',
    upgrades: ['Rooftop garden', 'New lifts and balconies'],
  },
  farm: {
    name: 'City Farm', kind: 'Farm', what: 'basket', cost: 25000, base: 195, top: 40, unit: 8, step: 1, start: 20, wage: 240, pay: 260, job: 'team', color: '#d6402b',
    weather: { sunny: 1.1, hot: 0.9, cloudy: 1, rain: 1.05 }, boss: 'Ama',
    pitch: 'Fresh vegetables for the whole city. Seeds first, money later.',
    upgrades: ['A greenhouse', 'A new tractor'],
  },
  bikes: {
    name: 'Wheel House', kind: 'Bike shop', what: 'repair', cost: 50000, base: 100, top: 140, unit: 35, step: 5, start: 75, wage: 370, pay: 420, job: 'fix', color: '#2e9bff',
    weather: { sunny: 1.1, hot: 1, cloudy: 1, rain: 0.8 }, boss: 'Ines',
    pitch: 'Your fixing skills, turned into a real shop that works without you.',
    upgrades: ['Test track out front', 'Custom paint booth'],
  },
  toys: {
    name: 'Toy Factory', kind: 'Toy factory', what: 'toy', cost: 100000, base: 370, top: 60, unit: 14, step: 2, start: 30, wage: 560, pay: 700, job: 'team', color: '#ffc83d',
    weather: { sunny: 1, hot: 1, cloudy: 1, rain: 1 }, boss: 'Bo',
    pitch: 'Every toy needs three parts, and every team gets quicker.',
    upgrades: ['Faster machines', 'A robot packer'],
  },
  arcade: {
    name: 'Neon Arcade', kind: 'Arcade', what: 'day pass', cost: 250000, base: 690, top: 50, unit: 6, step: 1, start: 24, wage: 1080, pay: 1400, job: 'rush', color: '#8b5cf6',
    weather: { sunny: 0.95, hot: 0.95, cloudy: 1.05, rain: 1.3 }, boss: 'Kofi',
    pitch: 'Everyone runs inside when it rains.',
    upgrades: ['VR room', 'Weekly tournaments'],
  },
  studio: {
    name: 'Skyline Studio', kind: 'Studio', what: 'ticket', cost: 2000000, base: 455, top: 400, unit: 60, step: 10, start: 200, wage: 4900, pay: 6500, job: 'show', color: '#e0559b',
    weather: { sunny: 1, hot: 0.95, cloudy: 1, rain: 1 }, boss: 'Jun',
    pitch: 'Live shows, streams and big nights. The top of the climb.',
    upgrades: ['Giant LED stage', 'World tour partners'],
  },
};
export const BIZ_ORDER = Object.keys(BIZ);
export const LEVELS = [
  { base: 1, top: 1 },
  { base: 1.5, top: 1.1, cost: 0.7 },
  { base: 2.2, top: 1.22, cost: 1.5 },
];
export const BREAKS = {
  coffee: 'Leaky machine', pizza: 'Cold oven', hotel: 'Burst pipe', farm: 'Dry well', bikes: 'Broken lift', toys: 'Stuck machine', arcade: 'Dead cabinet', studio: 'Blown speaker',
};
// Colours an owner can give a company.
export const COMPANY_COLORS = ['#ff5d47', '#ff8a4c', '#ffc83d', '#12a871', '#1f9e8f', '#2e9bff', '#2e7bff', '#8b5cf6', '#e0559b', '#d6402b', '#1b2747', '#7a4f2e'];

export const RIDES = {
  board: { name: 'Skateboard', cost: 60, speed: 1.4, note: 'Get around faster, so you fit more deals into a day.' },
  scooter: { name: 'E-scooter', cost: 400, speed: 1.8, note: 'Zips across town. No petrol, no parking.' },
  car: { name: 'Sports car', cost: 9000, speed: 2.5, upkeep: 90, get note() { return `Looks amazing. Costs $${this.upkeep.toLocaleString('en-US')} a day to run, and it earns nothing.`; } },
  truck: { name: 'Food truck', cost: 600, speed: 1.9, food: true, note: 'Drive it anywhere, park, and sell food to everybody who walks by.' },
  // Prizes from the Fun Park, never sold in a shop.
  hover: { name: 'Hoverboard', cost: 4500, speed: 2, tix: 380, note: 'Floats a hand above the ground.' },
  kart: { name: 'Go-kart', cost: 11000, speed: 2.3, tix: 900, note: 'Low, loud and very quick.' },
  // Boats. `sits` holds where everybody sits: up, right, forward. The captain is first.
  row: { name: 'Rowing boat', cost: 300, speed: 1.25, sea: true, seats: 2, wide: 1.1, sits: [[0.2, 0, -0.55], [0.2, 0, 0.75]], note: 'Old and slow, but anyone may borrow it.' },
  sail: { name: 'Sailing boat', cost: 2600, speed: 1.75, sea: true, seats: 3, wide: 1.3, sits: [[0.35, 0, -1.3], [0.35, -0.45, 0.2], [0.35, 0.45, 0.2]], note: 'Quiet and quick.' },
  fisher: { name: 'Fishing boat', cost: 9500, speed: 1.9, sea: true, seats: 4, wide: 1.6, luck: 0.12, sits: [[0.55, 0, -1.9], [0.55, -0.6, 1], [0.55, 0.6, 1], [0.55, 0, 2]], note: 'Finds rarer fish.' },
  speeder: { name: 'Speedboat', cost: 28000, speed: 3, sea: true, seats: 4, wide: 1.4, sits: [[0.4, 0, 0.1], [0.4, -0.45, -1], [0.4, 0.45, -1], [0.4, 0, -1.9]], note: 'The fastest thing on the water.' },
  pirate: { name: 'Pirate ship', cost: 90000, speed: 2.3, sea: true, chest: true, seats: 6, wide: 2.1, luck: 0.15, sits: [[1.75, 0, -2.9], [1.05, -0.8, -1.4], [1.05, 0.8, -1.4], [1.05, -0.8, 0.6], [1.05, 0.8, 0.6], [1.05, 0, 2.7]], note: 'Sleeps at the bottom of a chest.' },
};

export const WEATHER = {
  sunny: { name: 'Sunny', w: 4 },
  hot: { name: 'Heatwave', w: 2 },
  cloudy: { name: 'Cloudy', w: 3 },
  rain: { name: 'Rainy', w: 2.4 },
};

import { MORE_LESSONS } from './content.js';
export const LESSONS = {
  flip: ['Buy low, add value, sell high', 'You are not paid for the item. You are paid for the work you put into it. Profit is the sale price minus everything you spent.'],
  profit: ['Sales are not profit', 'A busy shop can still lose money. Take away supplies and wages before you celebrate.'],
  payself: ['Pay yourself first', 'Save a slice the moment money comes in. If you wait to save what is left, there is usually nothing left.'],
  compound: ['Interest earns interest', 'The bank pays you on your savings, then pays you on that payment too. Time does the heavy lifting.'],
  cushion: ['Keep a cushion', 'Things break. Savings turn a disaster into a boring Tuesday.'],
  price: ['Price is a balancing act', 'Too cheap and you work for nothing. Too high and nobody comes. Try prices, watch the profit, adjust.'],
  delegate: ['You cannot be everywhere', 'People who work for you cost money, but the company keeps earning while you build the next thing.'],
  debt: ['Debt is a tool with teeth', 'Borrowing to buy something that earns can work. Borrowing for something that does not earn makes you poorer every day.'],
  scam: ['If they cannot explain it, walk away', 'Guaranteed returns and pressure to hurry are the two biggest signs of a scam.'],
  want: ['Wants can wait a day', 'If you still want it tomorrow, it may be worth it. Most of the time the feeling passes.'],
  lend: ['Only lend what you can lose', 'Helping a friend is good. Decide first that you would be fine if it never came back.'],
  trust: ['Trust is worth money', 'Doing the right thing when nobody is looking brings customers back for years.'],
  insure: ['Insurance swaps a big risk for a small bill', 'You pay a little so one bad day cannot wipe you out. It is worth it when the bad day would really hurt.'],
  subs: ['Free trials remember. You forget.', 'Small daily charges are easy to miss. Check what you are paying for and cancel what you do not use.'],
  bulk: ['Bulk is only cheap if you use it', 'A discount saves money when you would have bought it anyway.'],
  invest: ['Money that makes money', 'Spending on a company is different from spending on a treat. One pays you back every day.'],
  networth: ['Net worth is the real score', 'Everything you own minus everything you owe. Cash in your pocket is only part of it.'],
  people: ['Good people are worth paying for', 'Losing someone who knows the job often costs more than a fair raise.'],
  rival: ['Do not race to the bottom', 'If you only win by being cheapest, someone can always go cheaper. Be better instead.'],
  ...MORE_LESSONS,
};

// Two names for each of the eight neighbours in models.js.
export const NAMES = [['Zoe', 'Lina'], ['Aisha', 'Dina'], ['Finn', 'Kai'], ['Mateo', 'Tariq'], ['Kwame', 'Sami'], ['Priya', 'Ruby'], ['Noah', 'Rico'], ['Omar', 'Leo']];
