// Things the whole city shares: hidden stars, busy hours, the city goal, titles, crews and lending to friends.
// Used by the server and by the browser.
import { nice } from '../state.js';

// ---- ten stars are hidden every day, in the same places for everybody ----
export const STAR_SPOTS = [[-138, 24], [-106, 26], [-76, 24], [-62, 26], [-40, 25], [24, 24], [48, 26], [66, 25], [82, 20], [116, 25], [-94.5, -31], [-66, -30], [-100, -44], [-58, -44], [-146, -75], [-100, -82], [-66.5, -75], [-40, -52], [0, -51.5], [40, -52], [-36, -86], [0, -87], [36, -86], [-6, -71], [60, -52], [88, -52], [122, -52], [60.2, -80], [88, -86], [74, -31], [82, -31], [136, -23.6], [72, -8], [94, -8], [121, -8], [88, 40], [88, 51], [0, 44], [30, 6.5], [-30, 6.5]];
export const STARS = 10;
export const dayOf = (t) => Math.floor(t / 864e5);
export function starsOf(day) { let a = (day * 2654435761) >>> 0; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const l = STAR_SPOTS.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, STARS); }
export const streakTickets = (n) => 10 + 5 * Math.min(7, Math.max(1, n));

// ---- now and then one place pays more for a while ----
export const BUSY = {
  work: { x: 1.5, name: 'Rush hour in Work Town', note: 'Every shift pays half more', at: [60, -52], icon: 'job' },
  sea: { x: 2, name: 'Golden tide', note: 'Every fish pays double', at: [88, 29.4], icon: 'anchor' },
  park: { x: 2, name: 'Party in the Fun Park', note: 'Twice as many tickets', at: [108, -7], icon: 'flag' },
};
export const BUSY_TIME = 240;

// ---- one goal for the whole city ----
export const GOALS_CITY = [
  { key: 'fish', each: 18, name: (n) => `Catch ${n} fish together`, at: [88, 29.4] }, { key: 'shift', each: 4, name: (n) => `Work ${n} shifts in companies or put out fires`, at: null },
  { key: 'sold', each: 8, name: (n) => `Fix and sell ${n} things`, at: null }, { key: 'star', each: 14, name: (n) => `Find ${n} hidden stars`, at: null }, { key: 'race', each: 4, name: (n) => `Finish ${n} kart races`, at: [99, 8.6] },
];
export const GOAL_TICKETS = 20;

// ---- titles: what somebody did, shown under their name ----
export const TITLES = [
  ['angler', 'Angler', 'fish', 25, 'Catch 25 fish'], ['captain', 'Sea captain', 'fish', 200, 'Catch 200 fish'], ['team', 'Team player', 'shift', 10, 'Work 10 shifts in companies or put out fires'], ['leader', 'Shift leader', 'shift', 40, 'Work 40 shifts in companies or put out fires'],
  ['fixer', 'Fixer', 'sold', 25, 'Fix and sell 25 things'], ['master', 'Master fixer', 'sold', 200, 'Fix and sell 200 things'], ['racer', 'Racer', 'race', 10, 'Finish 10 kart races'], ['fast', 'Speedster', 'win', 5, 'Beat other people 5 times in the Fun Park'],
  ['quiz', 'Money brain', 'quiz', 8, 'Score in 8 money quizzes'], ['stars', 'Star finder', 'star', 30, 'Find 30 hidden stars'], ['sky', 'Star collector', 'star', 200, 'Find 200 hidden stars'], ['treasure', 'Treasure hunter', 'chest', 5, 'Open 5 treasure chests'],
  ['season', 'Season star', 'season', 1, 'Finish a season in first place'],
  ['giant', 'Giant catcher', 'giant', 3, 'Pull up 3 giant fish'], ['kind', 'Kind heart', 'gift', 10, 'Send 10 presents'], ['trader', 'Trader', 'trade', 10, 'Make 10 trades'], ['helper', 'City builder', 'goal', 3, 'Help with 3 city goals'], ['champ', 'Champion', 'cup', 1, 'Reach the weekly goal with your crew'],
];
export const hasTitle = (did, id) => { const t = TITLES.find((x) => x[0] === id); return !!t && (did?.[t[2]] || 0) >= t[3]; };
export const titleName = (id) => TITLES.find((x) => x[0] === id)?.[1] || null;

// ---- crews: two or three people who reach a goal together every week. They do not race other crews. ----
export const POINTS = { fish: 1, sold: 3, star: 3, quiz: 3, race: 4, win: 4, shift: 6, giant: 8, chest: 10 };
export const CREW_MAX = 3; export let CREW_COST = 100; export const setCrewCost = (n) => { CREW_COST = n; }; export const CUP_TICKETS = 40;
export const CREW_COLORS = ['#ff5d47', '#2e7bff', '#12a871', '#8b5cf6', '#e0559b', '#c9731f', '#0e8fa8', '#1b2747'];
export const CREW_GOAL = 150; export const CREW_GOAL_MIN = 10; export const CREW_GOAL_MAX = 2000; // points for each member, every week. The number can be changed on the dashboard.
export const CREW_LEAST = 2; // somebody who is alone in a crew still has a goal for two
// Points of somebody who left stay with the crew, in `rest`.
export const crewPoints = (w) => Object.values(w.pts).reduce((a, n) => a + n, w.rest || 0);
// `size` is how many people the goal is made for. Somebody who joins in the middle of the week counts for what is left of it.
export const crewSize = (n) => Math.max(CREW_LEAST, n);
export const goalFor = (size, each) => Math.max(5, Math.round((size * each) / 5) * 5);
export const weekEnd = (week) => (week * 7 + 4) * 864e5; // Monday, 0:00 UTC
export const weekPart = (week, t) => Math.min(1, Math.max(0.1, (weekEnd(week) - t) / 6048e5));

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
