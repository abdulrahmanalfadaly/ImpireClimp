// The guided path. `spot` is where the arrow at the player's feet points.
// A `side` mission steps aside after three days, so nobody gets stuck on something they do not enjoy.
import { BIZ } from './data.js';
import { fmt } from './state.js';

const own = (id) => (g) => !!g.s.biz[id];
const open = (id) => (g) => !!g.s.biz[id]?.open;
const buy = (id) => ({ id: `buy-${id}`, title: `Buy the ${BIZ[id].name}`, hint: () => `It costs ${fmt(BIZ[id].cost)}. Save up, or grow the shops you have.`, spot: id, test: own(id) });
const fix = (id) => ({ id: `fix-${id}`, title: `Fix up the ${BIZ[id].name}`, hint: () => 'Hold at each glowing spot until it is done.', spot: id, test: open(id) });

// Mission ids as they were in the first version, so old saves land in the right place.
export const OLD_MISSIONS = ['first-buy', 'first-fix', 'first-sell', 'first-save', 'five-flips', 'buy-lemon', 'fix-lemon', 'price', 'hire', 'buy-coffee', 'fix-coffee', 'cushion', 'upgrade', 'buy-bikes', 'fix-bikes', 'buy-arcade', 'fix-arcade', 'buy-flats', 'fix-flats', 'buy-studio', 'fix-studio'];

export const MISSIONS = [
  { id: 'first-buy', title: 'Buy something broken', hint: () => 'The scrapyard sells it cheap. Broken is where the money hides.', spot: 'scrap', test: (g) => g.s.shelf.length > 0 || g.s.stats.flips > 0 },
  { id: 'first-fix', title: 'Fix it at your garage', hint: () => 'Clean it, bolt it, finish it. Better work sells for more.', spot: 'garage', test: (g) => g.s.shelf.some((i) => i.stars > 0) || g.s.stats.flips > 0 },
  { id: 'first-sell', title: 'Sell it for a profit', hint: () => 'You do not have to take the first offer.', spot: 'garage', test: (g) => g.s.stats.flips > 0, reward: 10 },
  { id: 'first-save', title: 'Put $15 in the bank', hint: () => 'Pay yourself first. Savings grow a little every night.', spot: 'bank', test: (g) => g.s.stats.saved >= 15 },
  { id: 'first-job', side: true, title: 'Do a delivery run', hint: () => 'The depot in the park pays you for your time. No stock to buy.', spot: 'depot', test: (g) => g.s.jobs.done > 0, reward: 5 },
  { id: 'five-flips', title: 'Sell 3 fixed things', hint: (g) => `${Math.min(3, g.s.stats.flips)} of 3 sold. Check the sums before you buy.`, spot: 'scrap', test: (g) => g.s.stats.flips >= 3 || !!g.s.biz.lemon },
  buy('lemon'), fix('lemon'),
  { id: 'price', title: 'Try a new lemonade price', hint: () => 'Open the cart and move the price. Then watch what customers do.', spot: 'lemon', test: (g) => g.s.biz.lemon && g.s.biz.lemon.price !== BIZ.lemon.start },
  { id: 'rush', side: true, title: 'Work the counter yourself', hint: () => 'Open the cart and start a Lemonade Rush. Good service brings people back.', spot: 'lemon', test: (g) => !!g.s.jobs.stars.lemon || !!g.s.jobs.stars.coffee || !!g.s.jobs.stars.arcade },
  { id: 'hire', title: 'Hire your first manager', hint: () => 'The cart runs at full speed without you, so you can go and build.', spot: 'lemon', test: (g) => Object.values(g.s.biz).some((b) => b.manager), reward: 25 },
  buy('coffee'), fix('coffee'),
  { id: 'home', side: true, title: 'Make your room feel like home', hint: () => 'Go up your tower and put one new thing in your room.', spot: 'tower', test: (g) => g.s.home.items.length + g.s.home.store.length > 1 },
  { id: 'cushion', title: 'Build a $200 cushion', hint: (g) => `${fmt(Math.min(200, g.s.savings))} of $200 in savings. Something always breaks.`, spot: 'bank', test: (g) => { const ok = g.s.savings >= 200; if (ok) g.learn('cushion'); return ok; }, reward: 50 },
  { id: 'upgrade', title: 'Upgrade any shop', hint: () => 'Upgrades bring more customers who will pay a little more.', spot: 'coffee', test: (g) => Object.values(g.s.biz).some((b) => b.level > 1) },
  { id: 'invest', side: true, title: 'Own a slice of a company', hint: () => 'The bank has a market now. Start small and spread it out.', spot: 'bank', test: (g) => Object.keys(g.s.market.own).length > 0 },
  buy('bikes'), fix('bikes'),
  { id: 'project', side: true, title: 'Give something to the street', hint: () => 'Build the Skate Park. Every shop gets more customers.', spot: 'skate', test: (g) => g.s.projects.length > 0 },
  buy('arcade'), fix('arcade'),
  buy('flats'), fix('flats'),
  buy('studio'), fix('studio'),
];
