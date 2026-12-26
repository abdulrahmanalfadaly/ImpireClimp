// The evening event: once every real day, at a time the owner picks, one big event starts for everybody, and it ends with a party at the fountain.
import { RING } from './hide-rules.js';
import { SPOT } from './park-rules.js';
import { BOATHOUSE } from './sea-rules.js';

export const EVENING_AT = '20:00'; // on the clock of the computer that runs the city
export const MIX = 'mix'; // another one every day
// name, icon, what it is, and where to be. Without a place it is everywhere.
export const EVENINGS = {
  rain: ['Coin storm', 'coin', 'Three times as many coins as in a normal coin rain', [0, 3]],
  hide: ['Hide and seek', 'star', 'Stand in the gold ring at Market Square', [RING.x, RING.z]],
  race: ['Street race', 'flag', 'Everybody runs from the fountain through the glowing gates', [0, 9]],
  giant: ['Giant fish', 'anchor', 'Take a boat and pull it up together', BOATHOUSE],
  kart: ['Kart race', 'flag', 'Get a kart in the Fun Park', SPOT.karts],
  fire: ['City fire', 'fire', 'Something burns, and everybody helps to put it out', null],
};
export const SOON = 600; export const LATE = 1800; // seconds: how early everybody hears about it, and how much later it still starts when nobody was there
export const LONGEST = 480; // then the party starts anyway
export const EVENING_TICKETS = 30; export const EVENING_PAY = 2; // for everybody who is there at the party, compared with a street job
export const okTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s));
// When it starts on the day of `t`, and the name of that day.
export const startOn = (t, at) => { const [h, m] = at.split(':').map(Number); const d = new Date(t); d.setHours(h, m, 0, 0); return d.getTime(); };
export const dayName = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export const whichOn = (t, what) => (what !== MIX ? what : Object.keys(EVENINGS)[Math.floor((t - new Date(t).getTimezoneOffset() * 6e4) / 864e5) % Object.keys(EVENINGS).length]);
