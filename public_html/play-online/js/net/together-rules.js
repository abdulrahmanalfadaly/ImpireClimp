// Things the whole city shares: hidden stars, busy hours, the city goal, titles, crews and lending to friends.
// Used by the server and by the browser.
import { nice } from '../state.js';

// ---- ten stars are hidden every day, in the same places for everybody ----
export const STAR_SPOTS = [[-150, 24], [-118, 26], [-88, 24], [-66, 26], [-40, 25], [24, 24], [48, 26], [66, 25], [112, 26], [140, 25], [-112, -30], [-79, -30], [-112, -62], [-70, -64], [-160, -96], [-112, -98], [-72, -98], [-40, -70], [0, -72], [40, -72], [-36, -106], [0, -107], [36, -106], [-6, -91], [70, -72], [112, -72], [146, -72], [73, -106], [110, -106], [78, -36], [108, -34], [150, -34], [72, -8], [118, -8], [152, -8], [94, 40], [94, 51], [0, 44], [30, 6.5], [-30, 6.5]];
export const STARS = 10;
export const dayOf = (t) => Math.floor(t / 864e5);
export function starsOf(day) { let a = (day * 2654435761) >>> 0; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const l = STAR_SPOTS.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, STARS); }
export const streakTickets = (n) => 10 + 5 * Math.min(7, Math.max(1, n));

// ---- now and then one place pays more for a while ----
export const BUSY = {
  work: { x: 1.5, name: 'Rush hour in Work Town', note: 'Every shift pays half more', at: [73, -72], icon: 'job' },
  sea: { x: 2, name: 'Golden tide', note: 'Every fish pays double', at: [94, 29.4], icon: 'anchor' },
  park: { x: 2, name: 'Party in the Fun Park', note: 'Twice as many tickets', at: [73, -36], icon: 'flag' },
};
export const BUSY_TIME = 240;

// ---- one goal for the whole city ----
export const GOALS_CITY = [
  { key: 'fish', each: 18, name: (n) => `Catch ${n} fish together`, at: [94, 29.4] }, { key: 'shift', each: 5, name: (n) => `Finish ${n} team shifts`, at: [73, -72] },
  { key: 'sold', each: 8, name: (n) => `Fix and sell ${n} things`, at: null }, { key: 'star', each: 14, name: (n) => `Find ${n} hidden stars`, at: null }, { key: 'race', each: 4, name: (n) => `Finish ${n} kart races`, at: [73, -36] },
];
export const GOAL_TICKETS = 20;

// ---- titles: what somebody did, shown under their name ----
export const TITLES = [
  ['angler', 'Angler', 'fish', 25, 'Catch 25 fish'], ['captain', 'Sea captain', 'fish', 200, 'Catch 200 fish'], ['team', 'Team player', 'shift', 10, 'Finish 10 team shifts'], ['leader', 'Shift leader', 'shift', 60, 'Finish 60 team shifts'],
  ['fixer', 'Fixer', 'sold', 25, 'Fix and sell 25 things'], ['master', 'Master fixer', 'sold', 200, 'Fix and sell 200 things'], ['racer', 'Racer', 'race', 10, 'Finish 10 kart races'], ['fast', 'Speedster', 'win', 5, 'Beat other people 5 times in the Fun Park'],
  ['quiz', 'Money brain', 'quiz', 8, 'Score in 8 money quizzes'], ['stars', 'Star finder', 'star', 30, 'Find 30 hidden stars'], ['sky', 'Star collector', 'star', 200, 'Find 200 hidden stars'], ['treasure', 'Treasure hunter', 'chest', 5, 'Open 5 treasure chests'],
  ['season', 'Season star', 'season', 1, 'Finish a season in first place'],
  ['giant', 'Giant catcher', 'giant', 3, 'Pull up 3 giant fish'], ['kind', 'Kind heart', 'gift', 10, 'Send 10 presents'], ['trader', 'Trader', 'trade', 10, 'Make 10 trades'], ['helper', 'City builder', 'goal', 3, 'Help with 3 city goals'], ['champ', 'Champion', 'cup', 1, 'Win the weekly cup with your crew'],
];
export const hasTitle = (did, id) => { const t = TITLES.find((x) => x[0] === id); return !!t && (did?.[t[2]] || 0) >= t[3]; };
export const titleName = (id) => TITLES.find((x) => x[0] === id)?.[1] || null;

// ---- crews ----
export const POINTS = { fish: 1, sold: 3, star: 3, quiz: 3, race: 4, win: 4, shift: 6, giant: 8, chest: 10 };
export const CREW_MAX = 8; export const CREW_COST = 100; export const CUP_TICKETS = 40;
export const CREW_COLORS = ['#ff5d47', '#2e7bff', '#12a871', '#8b5cf6', '#e0559b', '#c9731f', '#0e8fa8', '#1b2747'];
export const crewPoints = (w) => Object.values(w.pts).reduce((a, n) => a + n, 0);

// ---- a season is a month. Everyone starts at zero, and the same things that help your crew count for you. ----
export const seasonOf = (t) => { const d = new Date(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const seasonEnd = (id) => Date.UTC(Math.floor(id / 12), (id % 12) + 1, 1);
export const seasonName = (id) => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][id % 12];
// name, points, tickets, the cup for your room
export const CUPS = [['Bronze', 40, 10, 'cupbronze'], ['Silver', 150, 25, 'cupsilver'], ['Gold', 400, 60, 'cupgold']];
export const STAR_CUP = 'cupstar'; export const SEASON_TOP = 10;

// ---- lending to a friend: they pay a tenth more, in five parts, one each city day ----
export const LEND_EXTRA = 0.1; export const LEND_PARTS = 5; export const LEND_MIN = 10; export const LEND_MOST = 3;
export const lendLimit = (r) => nice(Math.max(60, r.net() * 0.5));
