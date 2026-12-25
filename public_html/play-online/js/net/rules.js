// The rules of the shared city. The server runs them for real; the browser uses the same file to show prices and sums.
// Nothing in here draws anything, so it also runs in Node.
import { Game, nice, fmt } from '../state.js';
import { RIDES, DAY_START, DAY_END, BIZ, BIZ_ORDER, LEVELS, ITEMS, CONDITIONS, FLOORS, PAINTS } from '../data.js';
import { VALUES } from './values.js';
import { isEgg, hatch, HATCH } from './pets-rules.js';
import { JOB_PAY, RUSH, STYLE, FURNITURE, FISH, PETS, PROJECTS, WALLS, FLOORINGS } from '../content.js';
import { MISSIONS } from '../missions.js';
import { POCKET } from './money-rules.js';
import { HOUSES, charm, houseWorth, letsWorth } from './homes-rules.js';

export const DAY_SECONDS = 480; // one city day is eight real minutes
export const MINUTE_RATE = (DAY_END - DAY_START) / DAY_SECONDS;
export const SLICES = 10; // every shop is cut into ten slices
export const MAX_SLICES = 6; // nobody can own more than this, so there is always room for someone else
export const NEED_SLICES = 5; // a shop can be fixed up once this many are sold
export const SELL_BACK = 0.8;
export const SAVINGS_CAP = 10000; // interest is only paid on this much, so money keeps moving
export const INTEREST = 0.02;
export const SHOW_MAX = 3; // things on your stand
export const STALL_MAX = 4; // things you can have for sale at the market
export const AWAY_DAYS = 3; // days of shop money kept for you while you are not playing
export const HAIR_LIST = ['short', 'long', 'curly', 'cap', 'hijab'];
export const PHRASES = ['Hi!', 'Follow me!', 'Want to trade?', 'Nice one!', 'Help me fix a shop?', 'Look at my stand!', 'Good game!', 'Thank you!', 'Race you!', 'Brb'];
export const EMOTES = { wave: 'Wave', dance: 'Dance', cheer: 'Cheer', spin: 'Spin', love: 'Heart', laugh: 'Laugh' };

// Rare finishes. `x` is how much more the item is worth.
export const FINISH = {
  gold: { name: 'Golden', x: VALUES.finishes.gold, hex: '#ffc83d' },
  crystal: { name: 'Crystal', x: VALUES.finishes.crystal, hex: '#9ff3ff' },
  galaxy: { name: 'Galaxy', x: VALUES.finishes.galaxy, hex: '#8b5cf6' },
};
export const itemName = (it) => (it.finish ? `${FINISH[it.finish].name} ${ITEMS[it.type].name.toLowerCase()}` : ITEMS[it.type].name);
export const itemThumb = (it) => (it.finish ? `item-${it.type}-${it.finish}` : it.paint ? `item-${it.type}-${it.paint}` : `item-${it.type}`);
export const itemNote = (it) => [it.no ? `No. ${it.no} in the city` : it.stars ? '' : 'Not fixed yet', it.by ? `made by ${it.by}` : ''].filter(Boolean).join(', ');
export const cents = (n) => Math.round(n * 100) / 100;

// ---- shops everyone shares ----
export const newShop = () => ({ slices: {}, fixed: 0, open: false, level: 1, price: 0, manager: false, keep: 20, pot: 0, sold: 0, sales: 0, supplies: 0, acc: 0, broken: false, buzz: null, last: null, tries: [], help: null, staffed: false, wages: 0 });
// ---- hiring ----
export const NEW_LEVEL = 6; // below this level you are a newcomer, and the city adds a quarter to your wages
export const NEW_BONUS = 1.25;
export const NEW_HELP = 0.5; // the city pays this part of a newcomer's wage, so hiring one is a good deal for the shop
export const SHIFTS_MAX = 3;
export const wageChoices = (id) => [0.75, 1, 1.5].map((x) => nice(JOB_PAY[BIZ_ORDER.indexOf(id)] * x));
export const TIPS = [0, 0.25, 0.5]; // fine, good, great
export const tipFor = (wage, i) => (TIPS[i] ? Math.max(1, Math.round(wage * TIPS[i])) : 0);
export const sold = (shop) => Object.values(shop.slices).reduce((a, n) => a + n, 0);
export const slicePrice = (id, shop) => {
  let v = BIZ[id].cost;
  for (let l = 1; l < shop.level; l++) v += BIZ[id].cost * LEVELS[l].cost * 0.6;
  return nice(v / SLICES);
};
export const upgradeCost = (id, shop) => (shop.level < 3 ? nice(BIZ[id].cost * LEVELS[shop.level].cost) : null);
export const repairCost = (id, perks = []) => nice(BIZ[id].cost * 0.03 * (perks.includes('handy') ? 0.5 : 1));
export const topPrice = (id, shop) => BIZ[id].top * LEVELS[shop.level - 1].top;
export const unitCost = (id, perks = []) => BIZ[id].unit * (perks.includes('supplies') ? 0.9 : 1);
export const wageOf = (id, perks = []) => Math.round(BIZ[id].wage * (perks.includes('boss') ? 0.9 : 1));
// How many people would buy over a whole day at this price.
export function demand(id, shop, { weather = 'sunny', built = 0, perks = [] } = {}, price = shop.price) {
  const d = BIZ[id];
  const want = Math.max(0, 1 - price / topPrice(id, shop));
  return d.base * LEVELS[shop.level - 1].base * want * d.weather[weather] * (shop.manager || shop.staffed ? 1 : 0.62) * (shop.broken ? 0.5 : 1)
    * (shop.buzz ? shop.buzz.x : 1) * (1 + built * 0.04) * (perks.includes('regulars') ? 1.08 : 1);
}
// How many floors the city's tower has. Everybody's best net worth counts towards it.
export const towerFloors = (total) => FLOORS.filter((f) => total >= f * 4).length;
export const towerNext = (total) => { const f = FLOORS.find((x) => total < x * 4); return f ? f * 4 : null; };

// ---- first steps for someone new. They show in the bar at the top and then get out of the way. ----
export const STEPS = [
  { title: 'Buy something broken', hint: 'The scrapyard sells it cheap. Broken is where the money hides.', spot: 'scrap', test: (r) => r.s.shelf.length > 0 || r.s.stats.flips > 0 },
  { title: 'Fix it at the garage', hint: 'Clean it, bolt it, paint it. Better work sells for more.', spot: 'garage', test: (r) => r.s.shelf.some((i) => i.stars > 0) || r.s.stats.flips > 0 },
  { title: 'Sell it for a profit', hint: 'You do not have to take the first offer.', spot: 'garage', test: (r) => r.s.stats.flips > 0, reward: 10 },
  { title: 'Say hello to the city', hint: 'Press the speech button, write something and press Enter.', test: (r) => r.s.said > 0, reward: 5 },
  { title: 'Buy a slice of a shop', hint: 'Every shop has ten slices. When five are sold, fix it up. Then each slice pays every night.', spot: 'lemon', test: (r) => r.s.stats.slices > 0, reward: 15 },
  { title: 'Show off your best work', hint: 'Fix something well and put it on show, on the avenue by the tower.', spot: 'avenue', test: (r) => r.s.show.length > 0, reward: 25 },
  { title: 'Work a shift with others', hint: 'Work Town is in the north east. Friends make a shift pay more.', spot: 'work', test: (r) => (r.s.did.shift || 0) > 0, reward: 40 },
  { title: 'Catch a fish', hint: 'Borrow a boat at the harbor and look for jumping fish. Friends can come along.', spot: 'sea', test: (r) => (r.s.did.fish || 0) > 0, reward: 40 },
  { title: 'Move into your own house', hint: 'Walk west along Climb Street to the houses. Buy a free place, or rent one.', spot: 'homes', test: (r) => !!r.s.house, reward: 50 },
  { title: 'Open a market stand', hint: 'Market Square is behind the tower. Take a free stand and sell things there.', spot: 'square', test: (r) => !!r.s.stand, reward: 40 },
  { title: 'Find a hidden star', hint: 'Ten gold stars are hidden in the city every day. Your phone keeps count, under Today.', test: (r) => (r.s.did.star || 0) > 0, reward: 40 },
];

const count = (list) => list.reduce((o, id) => { o[id] = (o[id] || 0) + 1; return o; }, {});

// One person's game. It is the old single player rules with the shared parts taken from the city.
export class Resident extends Game {
  constructor(save, city) {
    super(save);
    const s = this.s;
    Object.assign(s, { said: 0, step: 0, show: [], hearts: 0, given: 0, week: 0, stars3: 0, hold: 0, taken: 0, pockets: 1, away: null, statement: null, pals: [], pal: null, work: { shifts: 0, great: 0 }, house: null, stand: null, lent: [], wish: null, tickets: 0, maps: 0, dig: null, chests: 0, did: {}, hunt: null, title: null, due: 0, owe: 0, debts: [], lets: [], season: null, truck: null, deeds: [], peak: null, ...pickKeys(save, ['deeds', 'peak', 'lets', 'truck', 'season', 'did', 'hunt', 'title', 'due', 'owe', 'debts', 'house', 'tickets', 'maps', 'dig', 'chests', 'wish', 'stand', 'lent', 'said', 'step', 'show', 'hearts', 'given', 'week', 'stars3', 'hold', 'taken', 'pockets', 'away', 'statement', 'pals', 'pal', 'work']) });
    // The first time somebody plays with a bank card, what they carry moves onto it, except for some pocket money.
    if (save && !save.pockets) this.toCard();
    s.stats.slices ||= 0;
    s.biz = {}; s.mission = MISSIONS.length; s.projects = [];
    this.city = city;
    this.link();
  }
  // The clock, the weather and the market belong to the city, not to one person.
  link() {
    const c = this.city; if (!c) return;
    Object.assign(this.s, { day: c.day, minute: c.minute, weather: c.weather, forecast: c.forecast, trend: c.trend, projects: Object.keys(c.projects).filter((id) => c.projects[id].built) });
    this.s.market = { p: c.market.p, news: c.market.news, own: this.s.market.own };
  }
  toCard() { const s = this.s; const n = cents(s.cash - POCKET); s.pockets = 1; if (n > 0) { s.cash = POCKET; s.savings = cents(s.savings + n); } }
  // What gets stored: everything except the shared parts.
  pack() { const { market, projects, day, minute, weather, forecast, trend, biz, ...s } = this.s; return { ...s, market: { own: market.own } }; }

  save() {}
  tick() {}
  pass() {}
  worth(it) { return super.worth(it) * (it.finish ? FINISH[it.finish].x : 1); }
  itemWorth(it) { return it.stars ? Math.round(this.worth(it) * [0, 0.8, 1, 1.2][it.stars] * 0.8) : it.paid || 0; }
  slicesValue() { const c = this.city; if (!c) return 0; return BIZ_ORDER.reduce((a, id) => a + (c.shops[id].slices[this.id] || 0) * slicePrice(id, c.shops[id]) * SELL_BACK, 0); }
  net() {
    const s = this.s;
    if (!this.city) return super.net();
    return cents(s.cash + s.savings + (s.hold || 0) + (s.taken || 0) - s.loan + (s.due || 0) - (s.owe || 0) + [...s.shelf, ...s.show, ...s.lent].reduce((a, it) => a + this.itemWorth(it), 0) + houseWorth(s.house) + letsWorth(s.lets) + this.slicesValue() + this.stocksValue());
  }
  // A bigger house has a bigger room in it, on top of what the tower gives.
  roomSize() { return super.roomSize() + (this.s.house ? HOUSES[this.s.house.size].room : 0); }
  charm() { return charm(this.s.house); }
  shelfMax() { return this.has('shelf') ? 9 : 6; }
  // The shops belong to the city, so the daily goals about them look there. A new person gets goals before there is a city.
  counters() { return Object.keys(RUSH).filter((id) => this.city?.shops[id].open && this.city.boss?.(id) === this); }
  crowd() { const c = this.city; return c ? BIZ_ORDER.filter((id) => c.shops[id].open && c.shops[id].slices[this.id]).reduce((a, id) => a + demand(id, c.shops[id], { weather: c.weather }), 0) : 0; }
  jobBlocked(id) { return this.jobLeft(id) < 1 ? 'Fully booked for today. New bookings every morning.' : null; }
  jobPay(id) { return RUSH[id] ? nice(JOB_PAY[this.topRank()] * (this.has('tips') ? 1.15 : 1)) : super.jobPay(id); }
  projectsOpen() { return true; }
  makeOffer(type, cond) { return super.makeOffer(type, cond); }
  // Pets are raised, so each one is its own animal with a name and an age.
  adopt(kind) { const s = this.s; if (s.pals.length >= PET_MAX || !this.spend(PETS[kind].cost, 'pet')) return null; const p = { uid: ++s.uid, kind, name: PETS[kind].name, xp: 0, did: {} }; s.pals.push(p); s.pal = p.uid; this.syncPets(); return p; }
  syncPets() { const s = this.s; if (!s.pals.some((p) => p.uid === s.pal)) s.pal = null; s.pet = s.pals.find((p) => p.uid === s.pal)?.kind || null; s.pets = [...new Set(s.pals.map((p) => p.kind))]; }
  // Each kind of care counts once a day. Returns the new stage when the pet grew, true when it only got closer.
  care(uid, what) { const s = this.s; const p = s.pals.find((x) => x.uid === uid); if (!p || !PET_CARE[what] || p.did[what] === s.day) return false; const cost = what === 'feed' ? PETS[p.kind].food : 0; if (cost && !this.spend(cost, 'pet')) return false; const was = petStage(p); p.did[what] = s.day; p.xp++; this.changed(); if (isEgg(p.kind)) { if (p.xp < HATCH) return true; const from = p.kind; const kind = hatch(from); Object.assign(p, { kind, name: PETS[kind].name, xp: 0, did: {} }); this.syncPets(); return { hatched: true, from }; } return petStage(p) > was ? { stage: petStage(p) } : true; }
  // What you could give away today: all your money, minus what you owe. Borrowed money is not yours to give.
  own() { return Math.max(0, Math.floor(this.s.cash + this.s.savings - this.s.loan - (this.s.owe || 0))); }
  spare() { return Math.max(0, Math.min(this.own(), Math.floor(this.s.cash))); } // from hand to hand
  spareCard() { return Math.max(0, Math.min(this.own(), Math.floor(this.s.savings))); } // by phone
  step() { return STEPS[this.s.step] || null; }
  checkSteps() {
    const done = [];
    let st;
    while ((st = this.step()) && st.test(this)) { this.s.step++; if (st.reward) this.earn(st.reward, 'gifts'); done.push({ title: st.title, reward: st.reward || 0 }); }
    return done;
  }

  // The end of a city day for someone who was here for it.
  settle() {
    const s = this.s;
    this.bill(this.rank().living, 'living');
    if (s.rides.includes('car')) this.bill(90, 'treats');
    let repaid = 0;
    if (s.loan > 0) {
      this.bill(cents(s.loan * 0.04), 'interest');
      repaid = this.repay(cents(Math.min(s.loan, Math.max(5, s.loan * 0.1))));
    }
    const interest = cents(Math.min(s.savings, SAVINGS_CAP) * INTEREST);
    if (interest > 0) { s.savings = cents(s.savings + interest); s.stats.interest = cents(s.stats.interest + interest); this.book('in', 'interest', interest); if (s.stats.interest > 1) this.learn('compound'); }
    const sum = (o) => cents(Object.values(o).reduce((a, b) => a + b, 0));
    const profit = cents(sum(s.ledger.in) - sum(s.ledger.out));
    s.history = [...s.history, { day: s.day, net: this.net(), profit }].slice(-30);
    s.statement = { day: s.day, in: { ...s.ledger.in }, out: { ...s.ledger.out }, invested: s.ledger.invested, profit, repaid, net: this.net(), forecast: s.forecast };
    s.lastProfit = profit;
    return s.statement;
  }
  // A fresh morning: new deals, new goals, new bookings.
  morning() {
    const s = this.s;
    s.ledger = { in: {}, out: {}, invested: 0 };
    s.jobs.used = {}; s.today = {};
    this.newGoals(); this.newOrders();
    s.offers = Array.from({ length: this.has('deals') ? 4 : 3 }, () => this.makeOffer());
    const wanted = s.orders.find((o) => !s.shelf.some((i) => i.type === o.type));
    if (wanted && Math.random() < 0.75) s.offers[0] = this.makeOffer(wanted.type);
    this.ensureAffordable();
  }
}
function pickKeys(o, keys) { const out = {}; if (o) for (const k of keys) if (o[k] !== undefined) out[k] = o[k]; return out; }

// ---- trading. An offer is { cash, items: [uid], slices: { shop: n }, style: [id], fur: [id] } ----
// ---- raising pets ----
export const PET_MAX = 8;
export const PET_CARE = { feed: 'Feed', play: 'Play', walk: 'Walk' };
// name, care needed to get there, size
export const PET_STAGES = [['Baby', 0, 0.62], ['Young', 5, 0.8], ['Grown', 14, 1], ['Star', 28, 1.12], ['Shining', Infinity, 1.22]];
// What to call a pet or an egg: 'Star puppy', 'City egg'.
export const petKind = (p) => (isEgg(p.kind) ? PETS[p.kind].name : `${PET_STAGES[petStage(p)][0]} ${PETS[p.kind].kind.toLowerCase()}`);
export const petTitle = (p) => (isEgg(p.kind) ? PETS[p.kind].name : `${p.name} the ${petKind(p).toLowerCase()}`);
// The city's own values, set on the dashboard, kept as { kind: { id: value } }. Anything not in there has its normal value.
let changed = {};
export const VALUE_KINDS = { items: ITEMS, finishes: VALUES.finishes, pets: PETS, style: STYLE, rides: RIDES, furniture: FURNITURE };
export const normalValue = (kind, id) => VALUES[kind][id] ?? VALUE_KINDS[kind][id]?.value ?? VALUE_KINDS[kind][id]?.cost;
export const valueOf = (kind, id) => changed[kind]?.[id] ?? normalValue(kind, id);
// Keeps only real things with sensible numbers, and only where they differ from normal.
export function saneValues(raw) {
  const out = {}; for (const kind in VALUE_KINDS) for (const id in VALUE_KINDS[kind]) { const v = raw?.[kind]; if (!v || typeof v !== 'object' || !Object.hasOwn(v, id) || typeof v[id] !== 'number' || !Number.isFinite(v[id])) continue; const n = kind === 'finishes' ? Math.max(1, Math.min(100, Math.round(v[id] * 10) / 10)) : Math.max(1, Math.min(1e7, Math.round(v[id]))); if (n !== normalValue(kind, id)) (out[kind] ||= {})[id] = n; }
  return out;
}
export const useValues = (v) => { changed = saneValues(v); return changed; };
export const petStage = (p) => (p.glow ? 4 : isEgg(p.kind) ? 0 : PET_STAGES.reduce((a, [, need], i) => (p.xp >= need ? i : a), 0));
export const petValue = (p, stage = petStage(p)) => Math.round(valueOf('pets', p.kind) * VALUES.petStages[stage]);
// ---- what things are worth when people swap them ----
export const thingValue = (it) => Math.round(valueOf('items', it.type) * (it.stars ? [0, 0.8, 1, 1.2][it.stars] * (it.finish ? valueOf('finishes', it.finish) : 1) : 0.4));
export const styleValue = (id) => valueOf('style', id);
export const furValue = (id) => valueOf('furniture', id);
export const rideValue = (id) => valueOf('rides', id);
// How a trade leans. `side` is 1 when you give more, -1 when you get more and 0 when it is fair; `tilt` runs from -1 to 1.
export function balance(give, get) { const all = give + get; if (!all) return { side: 0, tilt: 0, gap: 0 }; const tilt = (give - get) / all; return { tilt, gap: Math.abs(give - get), side: Math.abs(tilt) < 0.1 ? 0 : Math.sign(tilt) }; }
export const emptyOffer = () => ({ cash: 0, items: [], slices: {}, style: [], fur: [], pets: [], rides: [] });
export const offerCount = (o) => (o.cash > 0 ? 1 : 0) + o.items.length + o.style.length + o.fur.length + o.pets.length + o.rides.length + Object.values(o.slices).reduce((a, n) => a + n, 0);
// Tidies whatever arrived and throws away anything this person does not really have.
export function cleanOffer(r, raw) {
  const o = emptyOffer(); const s = r.s; const shops = r.city.shops;
  if (!raw || typeof raw !== 'object') return o;
  o.cash = Math.max(0, Math.min(r.spare(), Math.floor(Number(raw.cash) || 0)));
  if (Array.isArray(raw.items)) o.items = [...new Set(raw.items)].filter((u) => s.shelf.some((i) => i.uid === u)).slice(0, 12);
  if (raw.slices && typeof raw.slices === 'object') for (const id of BIZ_ORDER) { const n = Math.min(Math.floor(Number(raw.slices[id]) || 0), shops[id].slices[r.id] || 0); if (n > 0) o.slices[id] = n; }
  if (Array.isArray(raw.style)) o.style = [...new Set(raw.style)].filter((id) => s.style.includes(id));
  if (Array.isArray(raw.fur)) { const have = count(s.home.store); for (const id of raw.fur.slice(0, 20)) if (have[id] > 0 && FURNITURE[id]?.cost && !FURNITURE[id].won) { have[id]--; o.fur.push(id); } }
  if (Array.isArray(raw.rides)) o.rides = [...new Set(raw.rides)].filter((id) => s.rides.includes(id));
  if (Array.isArray(raw.pets)) o.pets = [...new Set(raw.pets)].filter((u) => s.pals.some((p) => p.uid === u));
  return o;
}
export function offerValue(r, o) {
  let v = o.cash;
  for (const u of o.items) { const it = r.s.shelf.find((i) => i.uid === u); if (it) v += thingValue(it); }
  for (const id in o.slices) v += o.slices[id] * slicePrice(id, r.city.shops[id]);
  for (const id of o.style) v += styleValue(id);
  for (const id of o.fur) v += furValue(id);
  for (const id of o.rides) v += rideValue(id);
  for (const u of o.pets) { const p = r.s.pals.find((x) => x.uid === u); if (p) v += petValue(p); }
  return Math.round(v);
}
// Things that already changed hands, such as a market listing: { items, style, fur, pets, rides } with the real things in it.
export const goodsCount = (g) => ['items', 'style', 'fur', 'pets', 'rides'].reduce((a, k) => a + (g[k]?.length || 0), 0);
export function goodsValue(g) { const sum = (l, f) => (l || []).reduce((a, x) => a + f(x), 0); return Math.round(sum(g.items, thingValue) + sum(g.pets, (p) => petValue(p)) + sum(g.style, styleValue) + sum(g.fur, furValue) + sum(g.rides, rideValue)); }
export function goodsName(g) { const n = goodsCount(g); const one = g.items?.length ? itemName(g.items[0]) : g.pets?.length ? petTitle(g.pets[0]) : g.rides?.length ? RIDES[g.rides[0]].name : g.style?.length ? STYLE[g.style[0]].name : g.fur?.length ? FURNITURE[g.fur[0]].name : 'Nothing'; return n > 1 ? `${one} and ${n - 1} more` : one; }
// The same name inside a sentence: "a bike", "an eye patch and 2 more". Pets keep their own name, and things like "shades" need no word in front.
export const inWords = (name) => (/ the /.test(name) ? name : /s$/.test(name.split(' and ')[0]) ? name.toLowerCase() : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name.toLowerCase()}`);
// Why this person cannot take what is offered, or null when they can.
export function cannotTake(to, give, get) {
  const s = to.s;
  if (s.shelf.length - give.items.length + get.items.length > to.shelfMax()) return `${s.player.name} has no room on the shelf`;
  if (s.pals.length - give.pets.length + get.pets.length > PET_MAX) return `${s.player.name} has no room for another pet`;
  for (const id of get.rides) if (s.rides.includes(id) && !give.rides.includes(id)) return `${s.player.name} already has a ${RIDES[id].name.toLowerCase()}`;
  for (const id of get.style) if (s.style.includes(id) && !give.style.includes(id)) return `${s.player.name} already has the ${STYLE[id].name.toLowerCase()}`;
  for (const id in get.slices) if ((to.city.shops[id].slices[to.id] || 0) - (give.slices[id] || 0) + get.slices[id] > MAX_SLICES) return `Nobody can own more than ${MAX_SLICES} slices of the ${BIZ[id].name}`;
  return null;
}

// ---- checks on what a mini game reports. The browser plays it, so the server only believes sensible numbers. ----
export function sanePayout(r, id, res) {
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(+v) ? +v : 0));
  const base = r.jobPay(id);
  const out = { q: num(res.q, 0, 1), score: Math.round(num(res.score, 0, 1e7)), bonus: Math.round(num(res.bonus, 0, base * 0.6)), money: null };
  if (id === 'fishing') out.money = Math.round(num(res.money, 0, base * 5));
  if (id === 'auction') out.money = Math.round(num(res.money, -Math.min(r.funds(), base * 6), base * 6));
  if (id === 'fishing' || id === 'auction') out.score = Math.round(num(res.score, 0, base * 6));
  const log = res.log || {}; out.counts = {};
  for (const k of ['parcels', 'coins', 'floors', 'served']) if (log[k]) out.counts[k] = Math.round(num(log[k], 0, 60));
  out.fish = Array.isArray(log.fish) ? log.fish.filter((f) => FISH[f]).slice(0, 10) : [];
  out.murals = Array.isArray(log.murals) ? log.murals.filter((m) => Number.isInteger(m) && m >= 0 && m < 10).slice(0, 2) : [];
  return out;
}
export function saneHome(r, h) {
  if (!h || !Array.isArray(h.items) || !Array.isArray(h.store) || h.items.length > 200) return null;
  const old = r.s.home; const all = (x) => JSON.stringify([...x.items.map((i) => i.id), ...x.store].sort());
  const items = h.items.map((i) => ({ id: String(i.id), x: Math.round(+i.x) || 0, z: Math.round(+i.z) || 0, r: ((Math.round(+i.r) || 0) % 4 + 4) % 4 }));
  const next = { items, store: h.store.map(String), wall: Math.abs(Math.round(+h.wall) || 0) % WALLS.length, floor: Math.abs(Math.round(+h.floor) || 0) % FLOORINGS.length };
  if (all(next) !== all(old)) return null;
  r.s.home = next;
  const ok = items.every((i) => !FURNITURE[i.id].out && r.fits(i, i));
  if (!ok) { r.s.home = old; return null; }
  return next;
}
export function saneLook(l) {
  const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);
  return { skin: Math.max(0, Math.min(4, Math.round(+l?.skin) || 0)), shirt: hex(l?.shirt, '#ff5d47'), hair: HAIR_LIST.includes(l?.hair) ? l.hair : 'short', hairColor: hex(l?.hairColor, '#3a2417') };
}
export const saneText = (t, n) => String(t ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const paintOk = (id) => PAINTS.some((p) => p.id === id);
export { fmt, nice, BIZ, BIZ_ORDER, ITEMS, CONDITIONS, PROJECTS, DAY_START, DAY_END };
