// The collection book: what is on each page, when a page is full and what a full page gives. Used by the server and by the browser.
import { ITEMS } from '../data.js';
import { PETS, STYLE, FISH, MURALS } from '../content.js';
import { FINISH } from './rules.js';

// name, icon, everything on the page, the trophy, tickets, and money compared with a street job.
export const PAGES = {
  fish: { name: 'Fish', icon: 'fish', ids: Object.keys(FISH), trophy: 'trophyfish', tickets: 40, x: 6 },
  murals: { name: 'Murals', icon: 'brush', ids: MURALS.map((_, i) => String(i)), trophy: 'trophymural', tickets: 40, x: 6 },
  wear: { name: 'Outfits', icon: 'shirt', ids: Object.keys(STYLE), trophy: 'trophyhat', tickets: 100, x: 15 },
  pets: { name: 'Pets', icon: 'paw', ids: Object.keys(PETS).filter((id) => !PETS[id].egg), trophy: 'trophypet', tickets: 120, x: 20 },
  rare: { name: 'Rare', icon: 'star', ids: Object.keys(ITEMS).flatMap((t) => Object.keys(FINISH).map((f) => `${t}-${f}`)), trophy: 'trophygem', tickets: 150, x: 25 },
};
export const PAGE_IDS = Object.keys(PAGES);
// Pets of one season can only be found in that season, so a page is full without them.
export const extra = (page, id) => page === 'pets' && !!PETS[id].home;
// Things you had once stay in the book, also after you sold them or gave them away. Fish and murals are counted already.
export const fresh = () => ({ wear: [], pets: [], rare: [], won: [] });
export const hasIt = (s, page, id) => (page === 'fish' ? !!s.fish[id] : page === 'murals' ? s.murals.includes(+id) : !!s.found?.[page].includes(id));
export const pageOf = (s, page) => { const need = PAGES[page].ids.filter((id) => !extra(page, id)); const n = need.filter((id) => hasIt(s, page, id)).length; return { n, of: need.length, full: n === need.length, won: !!s.found?.won.includes(page) }; };
// What somebody has right now that belongs in the book.
export const holds = (s) => ({ wear: s.style, pets: s.pals.map((p) => p.kind).filter((k) => !PETS[k].egg), rare: [...s.shelf, ...(s.show || []), ...(s.lent || [])].filter((i) => i.finish).map((i) => `${i.type}-${i.finish}`) });
