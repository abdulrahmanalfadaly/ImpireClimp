// Eggs, rarity and what pets wish for. Used by the server and by the browser.
import { PETS } from '../content.js';

export const RARITY = { common: ['Common', '#6b7a99'], uncommon: ['Uncommon', '#12a871'], rare: ['Rare', '#2e7bff'], legendary: ['Legendary', '#c77d00'] };
export const RARE_ORDER = Object.keys(RARITY);
export const HATCH = 3; // kinds of care until an egg opens
export const MIX = 4; // star pets of one kind that make one shining pet
// Seasons follow the real calendar, three months each.
export const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
export const seasonOf = (t) => SEASONS[Math.floor(((new Date(t).getMonth() + 1) % 12) / 3)];
export const seasonEnds = (t) => { const d = new Date(t); const left = 3 - ((d.getMonth() + 1) % 3); return new Date(d.getFullYear(), d.getMonth() + left, 1).getTime(); };
export const isEgg = (id) => !!PETS[id]?.egg;
// Pets you can get straight away as a baby, and eggs you can buy today.
export const forSale = (id, t) => !PETS[id].only && (!PETS[id].season || PETS[id].season === seasonOf(t));
// [kind, chance] for everything that can come out of an egg.
export function odds(id) { const { egg, season } = PETS[id]; const out = []; for (const r in egg) { const l = Object.keys(PETS).filter((k) => !PETS[k].egg && PETS[k].rarity === r && (PETS[k].home ? PETS[k].home === season : !(season && r === 'rare'))); for (const k of l) out.push([k, egg[r] / l.length]); } return out; }
export function hatch(id, x = Math.random()) { const l = odds(id); for (const [k, c] of l) { x -= c; if (x < 0) return k; } return l[0][0]; }
// Places a pet likes to visit: where, and how it is said.
export const WISHES = {
  fountain: { at: [0, -71.5], name: 'the fountain', say: 'wants to splash in the fountain' }, sea: { at: [0, 34.5], name: 'the pier', say: 'wants to watch the sea' }, wash: { at: [31, 18.4], name: 'the car wash', say: 'wants a good wash' },
  flowers: { at: [38, 23.6], name: 'the garden plot', say: 'wants to smell the flowers' }, treat: { at: [-62, 18.4], name: 'Threads & Paws', say: 'smells treats at Threads & Paws' }, sniff: { at: [-31, -8.6], name: 'the scrapyard', say: 'wants to sniff around the scrapyard' }, houses: { at: [-97, -6.8], name: 'Homes', say: 'wants to run around in Homes' },
};
export const WISH_NEAR = 7; export const WISH_WAIT = 75; // seconds between two wishes
