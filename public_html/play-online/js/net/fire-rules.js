// A fire in the city, shared by the server and the browser: which buildings can burn, where the flames and the hydrants are, and what helping pays.

// Buildings that can burn: the middle of the front, where the front wall is, how wide the flames spread, and how high the highest ones are.
// `name` is only for places that are not a company, because a company can have a name of its own.
export const PLACES = {
  coffee: { x: 14, front: 16.5, w: 7.6, h: 3.3 }, bikes: { x: 14.8, front: -10.5, w: 10.6, h: 6 }, arcade: { x: 30.4, front: -10.5, w: 11.4, h: 7.6 }, hotel: { x: 46.4, front: -10.5, w: 10.8, h: 7.6 }, studio: { x: 62.4, front: -10.5, w: 11.4, h: 7.6 },
  pizza: { x: 48.5, front: -74.9, w: 11, h: 7.6 }, toys: { x: 71, front: -74.9, w: 11, h: 7.6 }, farm: { x: 127.4, front: -74.9, w: 11, h: 6.5 },
  bank: { x: -14.8, front: -10.5, w: 10.8, h: 7, name: 'the bank' }, garage: { x: -47, front: -10.5, w: 10.4, h: 5, name: 'the garage' }, style: { x: -60, front: 16.5, w: 6.8, h: 3.3, name: 'Threads & Paws' },
};
// Hydrants always stand there, two within a few steps of every place.
export const HYDRANTS = [[-55, -6.4], [-39, -6.4], [-22.6, -6.4], [-6.8, -6.4], [6.8, -6.4], [22.6, -6.4], [38.4, -6.4], [54.4, -6.4], [70.4, -6.4], [-65.6, 18.4], [-54.2, 18.4], [7.8, 18.4], [20.4, 18.4], ...['pizza', 'toys', 'farm'].flatMap((id) => [-8.2, 8.2].map((s) => [PLACES[id].x + s, -73.2]))];
export const placeAt = (id) => [PLACES[id].x, PLACES[id].front + 3]; // where you arrive
const far = ([a, b], [x, z]) => Math.hypot(a - x, b - z);
export const tapsOf = (id) => HYDRANTS.map((h, i) => [i, far(h, placeAt(id))]).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([i]) => i);

// Ten places for a flame: low ones against the wall, some halfway up and some at the top. You throw from the ground, so every one also has a place below it.
const SPREAD = [[-0.44, 0], [-0.16, 0], [0.18, 0], [0.45, 0], [-0.32, 1], [0.02, 1], [0.33, 1], [-0.4, 2], [-0.04, 2], [0.38, 2]];
export const SLOTS = SPREAD.length;
export const spotsOf = (id) => { const { x, front, w, h } = PLACES[id]; return SPREAD.map(([u, up]) => ({ x: x + u * w, y: [0.14, Math.min(h * 0.62, 4.3), h][up], z: front + [0.75, h < 5 ? 1.5 : 1, h < 5 ? -0.6 : 0.1][up], at: [x + u * w, front + 2.1] })); };

export const REACH = 4.2; // how far away you can throw from, measured on the ground
export const FILL = 1.9; // how close to a hydrant your bucket fills
export const BUCKET = 3; export const THROW_WAIT = 0.42; // splashes in a bucket, and seconds between two of them
export const START = 6; export const HOT = 5; export const HOTTEST = 12; // flames at the start, how strong each one is, and the most one can grow to
export const JOIN = 22; // everybody who comes to help after the first makes it this much bigger, so it stays exciting
export const GROW = 6; export const RECENT = 12; // seconds until something grows back when one person helps, and how long somebody still counts as helping
export const AREA = 26; // further away than this you are not helping any more
export const ALONE = 150; export const HELPED = 100; export const MORE = 45; export const CREW = 8; // seconds until the fire crew comes when nobody helps, the least you get once you do, what everybody who joins adds, and how long the crew needs
export const EVERY = [720, 1080]; // seconds between two fires

export const REWARD = { least: 0.8, most: 1.5, full: 25 }; // times the normal job pay, and how many splashes that hit earn the most
export const FEW = BUCKET; // less than one bucket is only paid in part
export const shareFor = (n) => (n <= 0 ? 0 : n < FEW ? (REWARD.least * n) / FEW : REWARD.least + (REWARD.most - REWARD.least) * Math.min(1, (n - FEW) / (REWARD.full - FEW)));
export const xpFor = (n) => 8 + Math.min(20, n);

// The fire station in Work Town. Nobody works there. It is where the crew lives.
export const STATION = { x: 106, z: -64, at: [106, -55.6] };
