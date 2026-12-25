// Everything beyond fixing and shops: jobs, perks, goals, investing, home, pets, city projects and the street ladder.
// Like data.js, this file holds only content and numbers. The rules that use them are in state.js.

// What a good (2 star) job pays, by the best rank you have reached. Better clients call as you climb.
export const JOB_PAY = [14, 26, 62, 175, 470, 900, 2000, 4500, 10000];
export const JOB_SLOTS = 2; // bookings per job per day, so a day is something you plan

export const JOBS = {
  delivery: {
    name: 'Delivery Dash', place: 'depot', hours: 2, x: 1, skill: 'Plan your route',
    pitch: 'Grab the parcels and get them all delivered before the clock runs out.',
    how: ['Every parcel has a glowing drop-off. You choose the order.', 'Ride over coins for extra pay and over arrows for a speed boost.', 'Finish early for more stars.'],
    unlock: 'Sell your first repair', open: (g) => g.s.stats.flips > 0, lesson: 'time',
  },
  wash: {
    name: 'Bubble Wash', place: 'wash', hours: 2, x: 1.05, skill: 'Take your time',
    pitch: 'Blast years of dirt off the walls of Climb Street. There is a hidden mural under every one.',
    how: ['Drag to spray. Wide cleans quickly, Jet cuts through the dark, stubborn spots.', 'Clean it all to add the mural to your album.', 'Missed a bit? Press Show dirt.'],
    unlock: 'Reach a net worth of $100', open: (g) => g.best() >= 100, lesson: 'finish',
  },
  fishing: {
    name: 'Pier Fishing', place: 'pier', hours: 2, x: 0.95, skill: 'Be patient',
    pitch: 'Sea air, big sky, and a cafe that buys everything you catch.',
    how: ['Hold to cast. Longer casts reach rarer fish.', 'Wait for the float to go right under, then tap.', 'Hold to lift the net and let go to drop it. Keep the fish inside.'],
    unlock: 'Reach a net worth of $150', open: (g) => g.best() >= 150, lesson: 'patience',
  },
  auction: {
    name: 'Locker Auction', place: 'auction', hours: 1.5, x: 1, skill: 'Know your limit',
    pitch: 'The door opens for a few seconds. Add up what is inside, then bid against the room.',
    how: ['Look quickly and add up what the things are worth.', 'Choose the most you will pay before the bidding starts.', 'Win it for less than it is worth and you keep the difference.'],
    unlock: 'Reach a net worth of $500', open: (g) => g.best() >= 500, lesson: 'limit',
  },
  crane: {
    name: 'Tower Crane', place: 'site', hours: 2, x: 1.1, skill: 'Stay steady',
    pitch: 'Drop each floor on the one below. Sloppy edges get sliced off.',
    how: ['Tap, click or press Space to drop the floor.', 'Line it up perfectly to build a streak and win width back.', 'The higher you go, the faster the crane swings.'],
    unlock: 'Reach a net worth of $1,000', open: (g) => g.best() >= 1000, lesson: 'base',
  },
};
export const JOB_ORDER = ['delivery', 'wash', 'fishing', 'auction', 'crane'];

// Working the counter yourself at a shop you own. Orders are made from these.
export const RUSH = {
  lemon: { name: 'Lemonade Rush', holder: 'glass', base: ['lemonade', 'pink', 'lime'], extras: ['ice', 'mint', 'berry', 'straw'] },
  coffee: { name: 'Coffee Rush', holder: 'mug', base: ['espresso', 'matcha', 'cocoa'], extras: ['milk', 'cream', 'marsh', 'cinnamon'] },
  arcade: { name: 'Snack Bar Rush', holder: 'plate', base: ['patty', 'chicken', 'veggie'], extras: ['cheese', 'lettuce', 'tomato', 'topbun'] },
};
export const INGREDIENTS = {
  lemonade: ['Lemon', '#ffe04d'], pink: ['Pink', '#ff8fb1'], lime: ['Lime', '#a6e052'], ice: ['Ice', '#dff6ff'], mint: ['Mint', '#2fae62'], berry: ['Berry', '#e8344e'], straw: ['Straw', '#ff5d47'],
  espresso: ['Coffee', '#5b3420'], matcha: ['Matcha', '#8dbb4e'], cocoa: ['Cocoa', '#8a4f33'], milk: ['Milk', '#fff7ea'], cream: ['Cream', '#ffffff'], marsh: ['Mallow', '#ffd3e0'], cinnamon: ['Cinnamon', '#b5651d'],
  patty: ['Beef', '#6e3b22'], chicken: ['Chicken', '#d99a4a'], veggie: ['Veggie', '#7a9a3d'], cheese: ['Cheese', '#ffc02e'], lettuce: ['Lettuce', '#6cc24a'], tomato: ['Tomato', '#e8443a'], topbun: ['Sesame', '#f3e2b5'],
};

// Pick one each time you level up. They last forever.
export const PERKS = {
  tongue: ['Silver tongue', 'Buyers say yes to a higher price more often.'],
  hands: ['Neat hands', 'Everything you repair sells for 8% more.'],
  legs: ['Quick legs', 'Walk and ride 15% faster.'],
  regulars: ['Regulars', '8% more customers in every shop.'],
  supplies: ['Smart shopper', 'Shop supplies cost 10% less.'],
  early: ['Early bird', 'You get 3 of each street job a day instead of 2.'],
  shelf: ['Bigger shelf', 'Keep 9 things in your garage instead of 6.'],
  tips: ['Tip magnet', 'Jobs pay 15% more.'],
  eye: ['Eagle eye', 'Overpriced deals at the scrapyard get a warning.'],
  handy: ['Handyman', 'Your shops break half as often, and repairs cost half.'],
  name: ['Good name', 'You get more special orders, and they pay 10% more.'],
  deals: ['Inside contact', 'The scrapyard always saves you a fourth deal.'],
  boss: ['Fair boss', 'Managers ask for 10% less.'],
  learner: ['Quick learner', 'Earn 15% more experience.'],
};
export const xpFor = (level) => 50 + level * 35;

// Three small goals every game day. `n` can depend on how big you are.
export const GOALS = {
  flips: { key: 'flips', n: () => 2, text: (n) => `Fix and sell ${n} things` },
  star3: { key: 'star3', n: () => 1, text: () => 'Do a perfect 3 star repair' },
  hot: { key: 'hot', n: () => 1, text: () => 'Paint something in the hot colour' },
  haggle: { key: 'haggles', n: () => 1, text: () => 'Talk a buyer into a better price' },
  jobs: { key: 'jobs', n: () => 2, text: (n) => `Finish ${n} jobs`, when: (g) => g.jobOpen('delivery') },
  jobstar: { key: 'jobstar', n: () => 1, text: () => 'Get 3 stars on any job', when: (g) => g.jobOpen('delivery') },
  parcels: { key: 'parcels', n: () => 4, text: (n) => `Deliver ${n} parcels`, when: (g) => g.jobOpen('delivery') },
  fish: { key: 'fish', n: () => 3, text: (n) => `Catch ${n} fish`, when: (g) => g.jobOpen('fishing') },
  mural: { key: 'mural', n: () => 1, text: () => 'Wash a whole wall clean', when: (g) => g.jobOpen('wash') },
  floors: { key: 'floors', n: () => 12, text: (n) => `Stack ${n} floors with the crane`, when: (g) => g.jobOpen('crane') },
  served: { key: 'served', n: () => 8, text: (n) => `Serve ${n} people yourself`, when: (g) => g.counters().length > 0 },
  sales: { key: 'sales', n: (g) => Math.max(10, Math.round((g.crowd() * 0.4) / 5) * 5), text: (n) => `Sell ${n} things in your shops`, when: (g) => g.crowd() > 20 },
  save: { key: 'saved', money: true, n: (g) => g.scale(0.05, 5), text: (n) => `Put ${n} on your card` },
  coins: { key: 'coins', n: () => 12, text: (n) => `Ride over ${n} coins on deliveries`, when: (g) => g.jobOpen('delivery') },
};

// Made-up companies. `vol` is how wild the price is, `drift` how much it tends to grow each day.
export const STOCKS = {
  fund: { name: 'Street Fund', note: 'A small slice of every company here. Slow, steady, spread out.', color: '#2e7bff' },
  solar: { name: 'BrightSide Solar', note: 'Panels for every roof. Grows steadily.', drift: 0.026, vol: 0.045, color: '#f0a500', up: 'BrightSide wins a big school contract', down: 'A cloudy month slows BrightSide down' },
  foods: { name: 'Harbour Foods', note: 'Everyone has to eat. Rarely exciting.', drift: 0.018, vol: 0.025, color: '#12a871', up: 'Harbour Foods opens two new bakeries', down: 'Flour prices squeeze Harbour Foods' },
  pets: { name: 'RoboPets', note: 'Robot puppies. Loved one week, forgotten the next.', drift: 0.03, vol: 0.095, color: '#8b5cf6', up: 'RoboPets teases a new robot kitten', down: 'RoboPets has to recall a barking fault' },
  games: { name: 'Moonrocket Games', note: 'One hit makes a fortune, one flop loses it.', drift: 0.032, vol: 0.13, color: '#ff5d47', up: 'Moonrocket trailer gets 90 million views', down: 'Moonrocket delays its next game' },
  kicks: { name: 'Cloud Kicks', note: 'Shoes people queue for, until they do not.', drift: 0.024, vol: 0.075, color: '#e0559b', up: 'A pop star wears Cloud Kicks on stage', down: 'Cloud Kicks are out of fashion at school' },
};
export const STOCK_ORDER = ['fund', 'foods', 'solar', 'kicks', 'pets', 'games'];
export const TRADE_FEE = 0.01;

// size is width by depth in floor squares.
export const FURNITURE = {
  mattress: { name: 'Old mattress', cost: 0, size: [2, 3], comfort: 1 },
  crate: { name: 'Fruit crate table', cost: 8, size: [1, 1], comfort: 1 },
  plant: { name: 'Leafy plant', cost: 15, size: [1, 1], comfort: 2 },
  rug: { name: 'Round rug', cost: 25, size: [3, 3], comfort: 2, flat: true },
  lamp: { name: 'Floor lamp', cost: 30, size: [1, 1], comfort: 2 },
  beanbag: { name: 'Beanbag', cost: 45, size: [2, 2], comfort: 3 },
  easel: { name: 'Mural print', cost: 60, size: [2, 1], comfort: 3, note: 'Shows a mural you uncovered.' },
  shelf: { name: 'Bookshelf', cost: 80, size: [2, 1], comfort: 3 },
  desk: { name: 'Desk and chair', cost: 110, size: [2, 2], comfort: 3 },
  bed: { name: 'Proper bed', cost: 180, size: [2, 3], comfort: 6 },
  sofa: { name: 'Big sofa', cost: 260, size: [3, 2], comfort: 5 },
  tank: { name: 'Fish tank', cost: 350, size: [2, 1], comfort: 5, note: 'Fills up with the fish you have caught.' },
  tv: { name: 'Giant TV', cost: 600, size: [3, 1], comfort: 5 },
  setup: { name: 'Gaming setup', cost: 900, size: [2, 2], comfort: 7 },
  drums: { name: 'Drum kit', cost: 1200, size: [3, 2], comfort: 6 },
  neon: { name: 'Neon climb sign', cost: 1500, size: [2, 1], comfort: 6 },
  cabinet: { name: 'Arcade cabinet', cost: 2400, size: [1, 1], comfort: 7 },
  scope: { name: 'Telescope', cost: 3200, size: [1, 1], comfort: 6 },
  jukebox: { name: 'Jukebox', cost: 4500, size: [1, 1], comfort: 8 },
  piano: { name: 'Grand piano', cost: 9000, size: [3, 3], comfort: 10 },
  hottub: { name: 'Hot tub', cost: 16000, size: [3, 3], comfort: 12 },
  robot: { name: 'Robot butler', cost: 30000, size: [1, 1], comfort: 14 },
  statue: { name: 'Golden you', cost: 75000, size: [1, 1], comfort: 18, note: 'A solid gold statue of the boss.' },
  // From the gift shop. `gift` means you can only buy them for somebody else.
  bouquet: { name: 'Flower bouquet', cost: 20, size: [1, 1], comfort: 2, gift: true },
  balloons: { name: 'Bunch of balloons', cost: 30, size: [1, 1], comfort: 2, gift: true },
  cake: { name: 'Party cake', cost: 45, size: [1, 1], comfort: 3, gift: true },
  teddy: { name: 'Big teddy bear', cost: 80, size: [1, 1], comfort: 4, gift: true },
  globe: { name: 'Snow globe', cost: 150, size: [1, 1], comfort: 4, gift: true },
  friendcup: { name: 'Best friend cup', cost: 500, size: [1, 1], comfort: 6, gift: true },
  musicbox: { name: 'Music box', cost: 1200, size: [1, 1], comfort: 7, gift: true },
  bigheart: { name: 'Glowing heart', cost: 3500, size: [1, 1], comfort: 9, gift: true },
  // Prizes from the Fun Park, for tickets.
  dino: { name: 'Plush dinosaur', cost: 500, size: [1, 1], comfort: 5, tix: 40 }, lava: { name: 'Lava lamp', cost: 900, size: [1, 1], comfort: 6, tix: 75 }, gumball: { name: 'Gumball machine', cost: 1800, size: [1, 1], comfort: 8, tix: 150 }, minwheel: { name: 'Tiny big wheel', cost: 3400, size: [1, 1], comfort: 10, tix: 280 }, pinball: { name: 'Pinball table', cost: 7000, size: [1, 2], comfort: 14, tix: 550 },
  // Cups for playing in a season. They say how far you came that month.
  cupbronze: { name: 'Bronze cup', cost: 150, size: [1, 1], comfort: 4, chest: true, won: true }, cupsilver: { name: 'Silver cup', cost: 500, size: [1, 1], comfort: 7, chest: true, won: true }, cupgold: { name: 'Gold cup', cost: 1500, size: [1, 1], comfort: 11, chest: true, won: true }, cupstar: { name: 'Star cup', cost: 4000, size: [1, 1], comfort: 16, chest: true, won: true },
  // Only found in treasure chests.
  chestbox: { name: 'Treasure chest', cost: 1500, size: [1, 1], comfort: 7, chest: true }, anchor: { name: 'Golden anchor', cost: 2400, size: [1, 1], comfort: 8, chest: true }, shipwheel: { name: 'Ship wheel', cost: 3200, size: [1, 1], comfort: 9, chest: true }, pearl: { name: 'Giant pearl', cost: 8000, size: [1, 1], comfort: 13, chest: true },
  // Things for the garden. `out` means they only go outside.
  tulips: { name: 'Tulips', cost: 6, size: [1, 1], comfort: 1, out: true },
  bush: { name: 'Round bush', cost: 12, size: [1, 1], comfort: 1, out: true },
  gnome: { name: 'Garden gnome', cost: 28, size: [1, 1], comfort: 2, out: true },
  bench: { name: 'Garden bench', cost: 35, size: [2, 1], comfort: 2, out: true },
  apple: { name: 'Apple tree', cost: 55, size: [2, 2], comfort: 3, out: true },
  lantern: { name: 'Garden lantern', cost: 70, size: [1, 1], comfort: 2, out: true },
  sandbox: { name: 'Sandbox', cost: 90, size: [2, 2], comfort: 3, out: true },
  kennel: { name: 'Pet house', cost: 160, size: [2, 2], comfort: 4, out: true },
  grill: { name: 'Barbecue', cost: 190, size: [2, 1], comfort: 4, out: true },
  swing: { name: 'Swing set', cost: 320, size: [3, 2], comfort: 5, out: true },
  trampoline: { name: 'Trampoline', cost: 650, size: [3, 3], comfort: 6, out: true },
  goldfish: { name: 'Goldfish pond', cost: 1400, size: [3, 2], comfort: 7, out: true },
  fountain: { name: 'Stone fountain', cost: 2800, size: [2, 2], comfort: 8, out: true },
  pool: { name: 'Swimming pool', cost: 6500, size: [5, 3], comfort: 11, out: true },
  treehouse: { name: 'Tree house', cost: 14000, size: [3, 3], comfort: 13, out: true },
  rocket: { name: 'Space rocket', cost: 48000, size: [3, 3], comfort: 17, out: true },
};
export const WALLS = ['#f6ead8', '#bfe3ff', '#ffd2c7', '#cfeedd', '#ddd0fb', '#2b3a67'];
export const FLOORINGS = ['#d9a56c', '#8a5a3b', '#cfd6e2', '#6b7390', '#f0c9a0', '#3f5b52'];
// The room gets bigger as your tower grows.
export const roomSize = (floors) => (floors >= 9 ? 12 : floors >= 6 ? 10 : floors >= 3 ? 8 : 6);

export const STYLE = {
  beanie: { name: 'Beanie', cost: 20, slot: 'hat' }, shades: { name: 'Shades', cost: 35, slot: 'face' }, flower: { name: 'Flower crown', cost: 40, slot: 'hat' }, pack: { name: 'Backpack', cost: 60, slot: 'back' },
  phones: { name: 'Headphones', cost: 120, slot: 'hat' }, round: { name: 'Round glasses', cost: 50, slot: 'face' }, cape: { name: 'Hero cape', cost: 450, slot: 'back' }, helmet: { name: 'Space helmet', cost: 2500, slot: 'hat' }, wings: { name: 'Gold wings', cost: 12000, slot: 'back' }, crown: { name: 'Crown', cost: 40000, slot: 'hat' },
  party: { name: 'Party hat', cost: 400, slot: 'hat', tix: 35 }, spinner: { name: 'Propeller cap', cost: 1300, slot: 'hat', tix: 110 }, stars: { name: 'Star glasses', cost: 2200, slot: 'face', tix: 180 }, jet: { name: 'Jetpack', cost: 9000, slot: 'back', tix: 700 },
  patch: { name: 'Eye patch', cost: 900, slot: 'face', chest: true }, pirate: { name: 'Pirate hat', cost: 5000, slot: 'hat', chest: true },
  zip: { name: 'Zip wallet', cost: 150, slot: 'waist', note: 'Thieves leave your last $200 alone.' },
};
export const PETS = {
  // `only` pets come out of eggs, `home` is the season of the egg they live in, and `egg` says how likely each rarity is.
  pup: { name: 'Biscuit', kind: 'Puppy', rarity: 'common', cost: 90, food: 2, note: 'Follows you everywhere. Very proud of you.' },
  cat: { name: 'Mochi', kind: 'Cat', rarity: 'common', cost: 90, food: 2, note: 'Pretends not to care. Cares a lot.' },
  duck: { name: 'Captain', kind: 'Duck', rarity: 'uncommon', cost: 240, food: 3, note: 'Runs on tiny legs and never gives up.' },
  fox: { name: 'Ember', kind: 'Fox', rarity: 'rare', cost: 1800, food: 8, note: 'Quick, clever and extremely fluffy.' },
  robo: { name: 'Bolt', kind: 'Robot dog', rarity: 'legendary', cost: 12000, food: 0, note: 'No food needed. Dreams of electric bones.' },
  bunny: { name: 'Clover', kind: 'Bunny', rarity: 'common', only: true, cost: 110, food: 2, note: 'Hops first and thinks later.' },
  turtle: { name: 'Pebble', kind: 'Turtle', rarity: 'common', only: true, cost: 130, food: 2, note: 'Slow and steady, like good savings.' },
  penguin: { name: 'Waddle', kind: 'Penguin', rarity: 'uncommon', only: true, cost: 320, food: 4, note: 'Always dressed for a meeting.' },
  panda: { name: 'Bamboo', kind: 'Panda', rarity: 'uncommon', only: true, cost: 450, food: 5, note: 'Eats, naps, repeats.' },
  unicorn: { name: 'Sparkle', kind: 'Unicorn', rarity: 'rare', only: true, cost: 2600, food: 8, note: 'Some businesses are called this too.' },
  dragon: { name: 'Cinder', kind: 'Dragon', rarity: 'legendary', only: true, cost: 15000, food: 15, note: 'Small, but very sure of itself.' },
  comet: { name: 'Nova', kind: 'Comet cat', rarity: 'legendary', only: true, cost: 22000, food: 10, note: 'Fell from the sky and landed on its feet.' },
  deer: { name: 'Jingle', kind: 'Reindeer', rarity: 'rare', only: true, home: 'winter', cost: 2200, food: 6, note: 'The nose lights up the street.' },
  bee: { name: 'Buzz', kind: 'Honey bee', rarity: 'rare', only: true, home: 'spring', cost: 2200, food: 6, note: 'The hardest worker in the city.' },
  crab: { name: 'Pinch', kind: 'Beach crab', rarity: 'rare', only: true, home: 'summer', cost: 2200, food: 6, note: 'Walks sideways past every problem.' },
  bat: { name: 'Echo', kind: 'Little bat', rarity: 'rare', only: true, home: 'autumn', cost: 2200, food: 6, note: 'Wide awake when the shops close.' },
  egg: { name: 'City egg', kind: 'Egg', cost: 400, food: 0, egg: { common: 0.7, uncommon: 0.23, rare: 0.065, legendary: 0.005 }, note: 'Mostly everyday friends, sometimes a surprise.' },
  skyegg: { name: 'Sky egg', kind: 'Egg', cost: 3000, food: 0, egg: { uncommon: 0.48, rare: 0.42, legendary: 0.1 }, note: 'No common pets in this one.' },
  winteregg: { name: 'Winter egg', kind: 'Egg', cost: 750, food: 0, season: 'winter', egg: { common: 0.45, uncommon: 0.3, rare: 0.25 }, note: 'The only way to get a reindeer.' },
  springegg: { name: 'Spring egg', kind: 'Egg', cost: 750, food: 0, season: 'spring', egg: { common: 0.45, uncommon: 0.3, rare: 0.25 }, note: 'The only way to get a honey bee.' },
  summeregg: { name: 'Summer egg', kind: 'Egg', cost: 750, food: 0, season: 'summer', egg: { common: 0.45, uncommon: 0.3, rare: 0.25 }, note: 'The only way to get a beach crab.' },
  autumnegg: { name: 'Autumn egg', kind: 'Egg', cost: 750, food: 0, season: 'autumn', egg: { common: 0.45, uncommon: 0.3, rare: 0.25 }, note: 'The only way to get a little bat.' },
};

export const FISH = {
  sardine: { name: 'Sardine', far: 0, v: 0.12, c: ['#9fb8cf', '#dfe9f2'], size: 0.7 },
  mackerel: { name: 'Mackerel', far: 0, v: 0.16, c: ['#3f7fa6', '#d8e6ee'], size: 0.9 },
  crab: { name: 'Lost trainer', far: 0, v: 0.04, c: ['#ff7eb6', '#ffffff'], size: 0.8, shoe: true },
  bream: { name: 'Sea bream', far: 0.25, v: 0.22, c: ['#f0a08a', '#ffe1d6'], size: 1 },
  clown: { name: 'Clownfish', far: 0.3, v: 0.3, c: ['#ff8a1f', '#ffffff'], size: 0.7 },
  bass: { name: 'Sea bass', far: 0.4, v: 0.3, c: ['#6f7f8c', '#cfd8de'], size: 1.2 },
  puffer: { name: 'Pufferfish', far: 0.5, v: 0.42, c: ['#ffd24a', '#fff6d8'], size: 0.9, round: true },
  tang: { name: 'Blue tang', far: 0.55, v: 0.48, c: ['#2458ff', '#ffd400'], size: 0.8 },
  tuna: { name: 'Tuna', far: 0.7, v: 0.62, c: ['#27406e', '#b9c7dc'], size: 1.6 },
  angler: { name: 'Lantern fish', far: 0.72, v: 0.8, c: ['#3a2a55', '#9ef7ff'], size: 1.1, night: true },
  rainbow: { name: 'Rainbow fish', far: 0.8, v: 0.95, c: ['#8b5cf6', '#5ff0c8'], size: 1, rain: true },
  golden: { name: 'Golden king', far: 0.88, v: 1.6, c: ['#ffc83d', '#fff1b8'], size: 1.7 },
};

export const MURALS = ['Morning climb', 'The whale', 'Lift off', 'Night cat', 'Big city', 'Garden wall', 'Hello robot', 'Koi pond', 'Desert drive', 'Deep sea'];

export const PROJECTS = {
  skate: { name: 'Skate Park', cost: 1200, note: 'Ramps for everyone. Half the school turns up.' },
  garden: { name: 'Community Garden', cost: 5000, note: 'Free vegetables, new friends, and a lot of bees.' },
  stage: { name: 'Beach Stage', cost: 16000, note: 'Free concerts every weekend.' },
  light: { name: 'The Lighthouse', cost: 60000, note: 'You can see it from every window in the city.' },
};

// Other people on the street, each with a money habit. Net worth on a given day: start, growth and a wobble.
export const RIVALS = [
  { name: 'Nadia', look: 1, habit: 'Saves a slice of everything', at: (d) => 70 * 1.24 ** Math.min(d, 34) },
  { name: 'Rico', look: 6, habit: 'Shows off, saves nothing', at: (d) => 620 + 420 * Math.sin(d * 1.3) + 140 * Math.sin(d * 0.4) },
  { name: 'Theo', look: 4, habit: 'Opens one shop at a time', at: (d) => 260 * 1.17 ** Math.min(d, 34) },
  { name: 'Priya', look: 5, habit: 'Invests, then leaves it alone', at: (d) => 110 * (1.215 + 0.004 * Math.sin(d)) ** Math.min(d, 34) },
  { name: 'Finn', look: 2, habit: 'Borrows for treats', at: (d) => Math.max(-900, 420 - d * 34) },
  { name: 'Ms. Okoye', look: 3, habit: 'Owns the whole next street', at: (d) => 90000 + d * 900 },
];

export const MORE_LESSONS = {
  time: ['Time is money you can plan', 'A day only has so many hours. Doing the best thing first beats doing everything quickly.'],
  finish: ['The last ten percent gets you hired again', 'Most people stop at good enough. Finishing properly is what clients remember.'],
  patience: ['Slow money is still money', 'Rushing often costs more than waiting. Good things come to people who can sit still.'],
  limit: ['Set your limit before you start', 'Decide the most you will pay while you are calm. In the heat of the moment, everything looks worth one more bid.'],
  base: ['A wide base carries a tall tower', 'Small mistakes at the bottom get bigger as you climb. Get the basics right first.'],
  service: ['Look after people and they come back', 'Being quick, friendly and right earns tips today and regulars tomorrow.'],
  spread: ['Do not put all your eggs in one basket', 'One company can have a terrible week. Owning a little of many means no single one can sink you.'],
  hold: ['Prices wobble. Plans should not.', 'Selling in a panic turns a dip into a real loss. Only invest money you will not need soon.'],
  self: ['Invest in yourself', 'A skill keeps paying you for life, and nobody can take it away.'],
  resale: ['Most things lose value the day you buy them', 'You rarely get back what you paid. Enjoy the treats you choose, and choose them on purpose.'],
  city: ['What helps your street helps you', 'Good neighbours, safe places and busy parks bring life to every business around them.'],
};
