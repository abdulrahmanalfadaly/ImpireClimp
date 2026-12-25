// All the game's content and balance numbers live here, so tuning the game never means touching the engine.

export const DAY_START = 8 * 60;
export const DAY_END = 22 * 60;
export const MINUTES_PER_SECOND = 4.2; // one game day is about 200 real seconds

export const RANKS = [
  { at: 0, name: 'Dreamer', living: 8 },
  { at: 150, name: 'Hustler', living: 10 },
  { at: 750, name: 'Shopkeeper', living: 18 },
  { at: 4000, name: 'Boss', living: 50 },
  { at: 20000, name: 'Mogul', living: 180 },
  { at: 100000, name: 'Empire Builder', living: 600 },
  // From here on, money is not enough. The deeds are in net/climb-rules.js.
  { at: 500000, name: 'Tycoon', living: 1500, deeds: ['bosses', 'grown'] },
  { at: 2000000, name: 'Magnate', living: 4000, deeds: ['villa', 'cup', 'shifts'] },
  { at: 10000000, name: 'City Legend', living: 10000, deeds: ['projects', 'star', 'rare'] },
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

// Demand is a straight line: the higher the price, the fewer people buy. `top` is the price where nobody buys.
export const BIZ = {
  lemon: {
    name: 'Lemonade Cart', what: 'cup', cost: 150, base: 80, top: 6, unit: 1, step: 0.5, start: 2, wage: 18, rent: 4,
    weather: { sunny: 1.1, hot: 1.5, cloudy: 0.85, rain: 0.45 }, boss: 'Nadia',
    pitch: 'Cheap to start and people love it on hot days. Rain is bad news.',
    upgrades: ['Bigger jugs and a new umbrella', 'String lights and a second counter'],
  },
  coffee: {
    name: 'Coffee Truck', what: 'coffee', cost: 600, base: 124, top: 10, unit: 2, step: 0.5, start: 4, wage: 42, rent: 11,
    weather: { sunny: 1, hot: 0.72, cloudy: 1.1, rain: 1.35 }, boss: 'Theo',
    pitch: 'The opposite of lemonade. Cold, wet days are busy days.',
    upgrades: ['Pastry shelf', 'Second espresso machine'],
  },
  bikes: {
    name: 'Wheel House', what: 'repair', cost: 2000, base: 55, top: 60, unit: 15, step: 2.5, start: 25, wage: 99, rent: 27,
    weather: { sunny: 1.1, hot: 1, cloudy: 1, rain: 0.7 }, boss: 'Ines',
    pitch: 'Your fixing skills, turned into a real shop that works without you.',
    upgrades: ['Test track out front', 'Custom paint booth'],
  },
  arcade: {
    name: 'Neon Arcade', what: 'day pass', cost: 6000, base: 135, top: 40, unit: 5, step: 2.5, start: 15, wage: 216, rent: 54,
    weather: { sunny: 0.95, hot: 0.95, cloudy: 1.05, rain: 1.4 }, boss: 'Kofi',
    pitch: 'Everyone runs inside when it rains.',
    upgrades: ['VR room', 'Weekly tournaments'],
  },
  flats: {
    name: 'Sunset Flats', what: 'night', cost: 18000, base: 28, top: 400, unit: 40, step: 10, start: 140, wage: 455, rent: 133,
    weather: { sunny: 1, hot: 1, cloudy: 1, rain: 1 }, boss: 'Marisol',
    pitch: 'Property. Steady money, whatever the weather does.',
    upgrades: ['Rooftop garden', 'New lifts and balconies'],
  },
  studio: {
    name: 'Skyline Studio', what: 'ticket', cost: 55000, base: 104, top: 300, unit: 50, step: 5, start: 100, wage: 1064, rent: 308,
    weather: { sunny: 1, hot: 0.95, cloudy: 1, rain: 1 }, boss: 'Jun',
    pitch: 'Live shows, streams and big nights. The top of the climb.',
    upgrades: ['Giant LED stage', 'World tour partners'],
  },
};
export const BIZ_ORDER = ['lemon', 'coffee', 'bikes', 'arcade', 'flats', 'studio'];
export const LEVELS = [
  { base: 1, top: 1 },
  { base: 1.5, top: 1.1, cost: 0.7 },
  { base: 2.2, top: 1.22, cost: 1.5 },
];
export const BREAKS = {
  lemon: 'Squeezer jammed', coffee: 'Leaky machine', bikes: 'Broken lift', arcade: 'Dead cabinet', flats: 'Burst pipe', studio: 'Blown speaker',
};

export const RIDES = {
  board: { name: 'Skateboard', cost: 60, speed: 1.4, note: 'Get around faster, so you fit more deals into a day.' },
  scooter: { name: 'E-scooter', cost: 400, speed: 1.8, note: 'Zips across town. No petrol, no parking.' },
  car: { name: 'Sports car', cost: 9000, speed: 2.5, note: 'Looks amazing. Costs $90 a day to run, and it earns nothing.', upkeep: 90 },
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
  profit: ['Sales are not profit', 'A busy shop can still lose money. Take away supplies, wages and rent before you celebrate.'],
  payself: ['Pay yourself first', 'Save a slice the moment money comes in. If you wait to save what is left, there is usually nothing left.'],
  compound: ['Interest earns interest', 'The bank pays you on your savings, then pays you on that payment too. Time does the heavy lifting.'],
  cushion: ['Keep a cushion', 'Things break. Savings turn a disaster into a boring Tuesday.'],
  price: ['Price is a balancing act', 'Too cheap and you work for nothing. Too high and nobody comes. Try prices, watch the profit, adjust.'],
  delegate: ['You cannot be everywhere', 'A manager costs money every day, but the shop runs at full speed while you build the next thing.'],
  debt: ['Debt is a tool with teeth', 'Borrowing to buy something that earns can work. Borrowing for something that does not earn makes you poorer every day.'],
  scam: ['If they cannot explain it, walk away', 'Guaranteed returns and pressure to hurry are the two biggest signs of a scam.'],
  want: ['Wants can wait a day', 'If you still want it tomorrow, it may be worth it. Most of the time the feeling passes.'],
  lend: ['Only lend what you can lose', 'Helping a friend is good. Decide first that you would be fine if it never came back.'],
  trust: ['Trust is worth money', 'Doing the right thing when nobody is looking brings customers back for years.'],
  insure: ['Insurance swaps a big risk for a small bill', 'You pay a little so one bad day cannot wipe you out. It is worth it when the bad day would really hurt.'],
  subs: ['Free trials remember. You forget.', 'Small daily charges are easy to miss. Check what you are paying for and cancel what you do not use.'],
  bulk: ['Bulk is only cheap if you use it', 'A discount saves money when you would have bought it anyway.'],
  invest: ['Money that makes money', 'Spending on a shop is different from spending on a treat. One pays you back every day.'],
  networth: ['Net worth is the real score', 'Everything you own minus everything you owe. Cash in your pocket is only part of it.'],
  people: ['Good people are worth paying for', 'Losing someone who knows the job often costs more than a fair raise.'],
  rival: ['Do not race to the bottom', 'If you only win by being cheapest, someone can always go cheaper. Be better instead.'],
  ...MORE_LESSONS,
};

// Two names for each of the eight neighbours in models.js.
export const NAMES = [['Zoe', 'Lina'], ['Aisha', 'Dina'], ['Finn', 'Kai'], ['Mateo', 'Tariq'], ['Kwame', 'Sami'], ['Priya', 'Ruby'], ['Noah', 'Rico'], ['Omar', 'Leo']];
