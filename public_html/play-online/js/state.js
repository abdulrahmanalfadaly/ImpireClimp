// The whole economy, with no graphics in it. It can run in Node, which is how the balance gets tested.
import {
  DAY_START, DAY_END, RANKS, FLOORS, ITEMS, CONDITIONS, PAINTS, BIZ, BIZ_ORDER, LEVELS, RIDES, WEATHER, NAMES,
} from './data.js';
import { EVENTS, LATER } from './events.js';
import { MISSIONS, OLD_MISSIONS } from './missions.js';
import {
  JOB_PAY, JOB_SLOTS, JOBS, JOB_ORDER, RUSH, PERKS, xpFor, GOALS, STOCKS, STOCK_ORDER, TRADE_FEE, FURNITURE, roomSize, STYLE, PETS, FISH, MURALS, PROJECTS,
} from './content.js';
import { CASH_IN, CASH_OUT, feeOf } from './net/money-rules.js';

export const SAVE_KEY = 'empire-climb-v2';
const OLD_KEY = 'empire-climb-v1'; // the first version's save, read once and never changed
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
const cents = (n) => Math.round(n * 100) / 100;

export function fmt(n) {
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e5) return `${sign}$${(a / 1e3).toFixed(1)}k`;
  if (a >= 100 || Number.isInteger(cents(a))) return `${sign}$${Math.round(a).toLocaleString('en-US')}`;
  return `${sign}$${a.toFixed(2)}`;
}
// Rounds to a number a person would actually write on a price tag.
export function nice(n) {
  if (n < 20) return Math.max(1, Math.round(n));
  const m = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / m) * m;
}

const gauss = () => { let t = 0; for (let i = 0; i < 6; i++) t += Math.random(); return (t - 3) / 0.71; };
const emptyLedger = () => ({ in: {}, out: {}, invested: 0 });

function fresh() {
  return {
    v: 2, player: null, day: 1, minute: DAY_START, cash: 50, savings: 0, autosave: 0, loan: 0, trust: 60,
    weather: 'sunny', forecast: 'sunny', trend: 'mint', offers: [], shelf: [], uid: 1,
    biz: {}, rides: [], ride: null, subs: [], insured: 0, effects: [], pending: [], seen: {},
    mission: 0, lessons: [], floors: 0, history: [{ day: 0, net: 50 }], ledger: emptyLedger(),
    stats: { flips: 0, bestFlip: 0, sold: 0, saved: 0, interest: 0 }, settings: { music: true, sfx: true }, won: false, phase: 'day',
    best: 50, xp: 0, level: 1, perks: [], picks: 0, today: {}, goals: [], jobs: { used: {}, best: {}, stars: {}, done: 0 }, told: [],
    market: null, home: { items: [{ id: 'mattress', x: 0, z: 0, r: 0 }], store: [], wall: 0, floor: 0 },
    style: [], wear: {}, pets: [], pet: null, projects: [], fish: {}, murals: [], orders: [],
  };
}

export class Game {
  constructor(save) {
    this.s = save ? { ...fresh(), ...save } : fresh();
    this.handlers = {};
    if (!this.s.market) this.s.market = this.newMarket();
    this.s.best = Math.max(this.s.best, ...this.s.history.map((h) => h.net));
    if (!this.s.goals.length) this.newGoals();
    if (!this.s.offers.length) this.s.offers = [this.makeOffer('skateboard', 'used'), this.makeOffer('boombox'), this.makeOffer('skateboard')];
  }

  static load() {
    try {
      const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (raw && raw.v === 2 && raw.player) return raw;
      return Game.upgradeSave(JSON.parse(localStorage.getItem(OLD_KEY)));
    } catch { return null; }
  }
  // Brings a save from the first version forward: same money, same shops, same place in the story.
  static upgradeSave(old) {
    if (!old || old.v !== 1 || !old.player) return null;
    const id = OLD_MISSIONS[old.mission];
    const at = MISSIONS.findIndex((m) => m.id === id);
    return { ...old, v: 2, mission: at < 0 ? MISSIONS.length : at, told: [] };
  }
  save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.s)); } catch { /* private mode: play on without saving */ }
  }

  on(type, fn) { (this.handlers[type] ||= []).push(fn); }
  emit(type, data) { (this.handlers[type] || []).forEach((f) => f(data)); }

  // ---- money ----
  book(side, cat, amt) { this.s.ledger[side][cat] = cents((this.s.ledger[side][cat] || 0) + amt); }
  // Money has two pockets: `cash` is what you carry, `savings` is what is on your bank card.
  put(amt, to = 'card') { const k = to === 'cash' ? 'cash' : 'savings'; this.s[k] = cents(this.s[k] + amt); }
  // Where it goes depends on what it is for, unless `to` says so.
  earn(amt, cat, to = CASH_IN.has(cat) ? 'cash' : 'card') {
    this.put(amt, to);
    this.book('in', cat, amt);
    this.changed();
  }
  // What you could pay with. People and the scrapyard only take cash, places take your card and then your cash.
  funds(cat) { const s = this.s; return CASH_OUT.has(cat) ? s.cash : cents(Math.max(0, s.savings) + Math.max(0, s.cash)); }
  canPay(amt, cat) { return this.funds(cat) + 0.001 >= amt; }
  // Takes money out without writing down what it was for.
  draw(amt, cat) {
    const s = this.s; const card = CASH_OUT.has(cat) ? 0 : Math.min(Math.max(0, s.savings), amt);
    s.savings = cents(s.savings - card); s.cash = cents(s.cash - (amt - card));
  }
  spend(amt, cat) {
    if (!this.canPay(amt, cat)) return false;
    this.draw(amt, cat);
    if (cat === 'invest') this.s.ledger.invested = cents(this.s.ledger.invested + amt);
    else this.book('out', cat, amt);
    this.changed();
    return true;
  }
  // A bill you cannot refuse: your card first, then your cash, then an expensive automatic loan.
  bill(amt, cat) {
    const s = this.s; const have = Math.min(this.funds(), amt); const borrowed = cents(amt - have);
    this.draw(have); s.loan = cents(s.loan + borrowed);
    this.book('out', cat, amt);
    this.changed();
    return { borrowed };
  }
  // Pays back cash that a losing sale pushed below zero: savings first, then the loan.
  cover() {
    const s = this.s;
    if (s.cash >= 0) return;
    const owed = -s.cash;
    const saved = Math.min(s.savings, owed);
    s.cash = 0;
    s.savings = cents(s.savings - saved);
    s.loan = cents(s.loan + owed - saved);
  }
  bizValue(id) {
    const b = this.s.biz[id];
    if (!b) return 0;
    let v = BIZ[id].cost * 0.8;
    for (let l = 1; l < b.level; l++) v += BIZ[id].cost * LEVELS[l].cost * 0.6;
    return v;
  }
  net() {
    const s = this.s;
    let n = s.cash + s.savings - s.loan;
    for (const id in s.biz) n += this.bizValue(id) + s.biz[id].till;
    for (const it of s.shelf) n += it.paid;
    return cents(n + this.stocksValue());
  }
  rankIndex() {
    return this.rankAt(this.net());
  }
  // How far this much money gets you. The highest ranks also ask for deeds, and no rank can be skipped.
  rankAt(n) { let i = 0; while (RANKS[i + 1] && n >= RANKS[i + 1].at && (RANKS[i + 1].deeds || []).every((d) => this.s.deeds?.includes(d))) i++; return i; }
  best() { return this.s.best; }
  // The best rank ever reached. A bad week never sends your clients away.
  topRank() { return this.rankAt(this.s.best); }
  has(perk) { return this.s.perks.includes(perk); }
  rank() { return RANKS[this.rankIndex()]; }
  // Event prices scale with how rich you are, so a choice still matters late in the game.
  scale(pct, min) { return nice(Math.max(min, this.net() * pct)); }

  deposit(amt) {
    amt = Math.min(amt, this.s.cash);
    if (amt <= 0) return 0;
    this.s.cash = cents(this.s.cash - amt);
    this.s.savings = cents(this.s.savings + amt);
    this.s.stats.saved += amt;
    this.count('saved', amt);
    this.changed();
    return amt;
  }
  // `percent` is what it costs, on top of what you get. Taking out everything leaves the fee out of what you get.
  withdraw(amt, percent = 0) {
    const s = this.s; amt = Math.min(amt, Math.floor((s.savings / (1 + percent / 100)) * 100) / 100);
    if (amt <= 0) return 0;
    const fee = Math.min(cents(s.savings - amt), feeOf(amt, percent));
    s.savings = cents(s.savings - amt - fee);
    s.cash = cents(s.cash + amt);
    if (fee > 0) this.book('out', 'fees', fee);
    this.changed();
    return amt;
  }
  loanLimit() { return Math.max(0, nice(Math.max(60, this.net() * 0.6)) - Math.round(this.s.loan)); }
  borrow(amt) {
    amt = Math.min(amt, this.loanLimit());
    if (amt <= 0) return 0;
    this.s.loan = cents(this.s.loan + amt);
    this.put(amt);
    this.learn('debt');
    this.changed();
    return amt;
  }
  repay(amt) {
    amt = Math.min(amt, this.s.loan, this.funds());
    if (amt <= 0) return 0;
    this.s.loan = cents(this.s.loan - amt);
    this.draw(amt);
    this.changed();
    return amt;
  }

  // ---- fixing and flipping ----
  unlockedItems() {
    const best = Math.max(this.net(), this.s.best);
    return Object.keys(ITEMS).filter((k) => best >= ITEMS[k].unlock);
  }
  makeOffer(type, cond) {
    const list = this.unlockedItems();
    type ||= list[Math.max(0, list.length - 1 - Math.floor(Math.random() ** 1.4 * Math.min(3, list.length)))];
    cond ||= pick(['rough', 'used', 'used', 'solid']);
    const t = ITEMS[type];
    const c = CONDITIONS[cond];
    // About one in six sellers asks too much. Spotting them is the skill.
    const greedy = Math.random() < 0.16 ? rand(1.7, 2.1) : 1;
    return { uid: this.s.uid++, type, cond, greedy: greedy > 1, ask: nice(rand(...t.ask) * c.ask * greedy), parts: Math.max(1, Math.round(t.parts * c.parts)) };
  }
  worth(it) { return ITEMS[it.type].value * CONDITIONS[it.cond].value; }
  shelfMax() { return this.has('shelf') ? 5 : 3; }
  buyOffer(uid) {
    const s = this.s;
    const i = s.offers.findIndex((o) => o.uid === uid);
    const o = s.offers[i];
    if (!o || s.shelf.length >= this.shelfMax()) return null;
    const cost = o.ask + o.parts;
    if (!this.spend(cost, 'stock')) return null;
    const it = { uid: o.uid, type: o.type, cond: o.cond, paid: cost, stars: 0, paint: null };
    s.shelf.push(it);
    s.offers[i] = this.makeOffer();
    // Always leave one deal the player can afford, so nobody gets stuck.
    if (!s.offers.some((x) => x.ask + x.parts <= Math.max(this.funds(), 14))) {
      s.offers[i] = { ...this.makeOffer('skateboard', 'rough'), ask: 6, parts: 3 };
    }
    this.changed();
    return it;
  }
  ensureAffordable() {
    const s = this.s;
    if (!s.shelf.length && !s.offers.some((x) => x.ask + x.parts <= this.funds())) {
      const free = this.funds() < 9;
      s.offers[0] = { ...this.makeOffer('skateboard', 'rough'), ask: free ? 0 : 6, parts: free ? 0 : 3, free };
    }
  }
  finishFix(uid, stars, paint) {
    const it = this.s.shelf.find((x) => x.uid === uid);
    if (!it) return null;
    it.stars = stars;
    it.paint = paint;
    if (stars === 3) this.count('star3');
    if (paint === this.s.trend) this.count('hot');
    this.gainXp(stars * 7);
    this.changed();
    return it;
  }
  itemValue(it) {
    return this.worth(it) * [0, 0.8, 1, 1.2][it.stars] * (it.paint === this.s.trend ? 1.12 : 1) * (this.has('hands') ? 1.08 : 1);
  }
  buyer(it) {
    const v = this.itemValue(it);
    const look = Math.floor(Math.random() * 8);
    return { name: pick(NAMES[look]), look, offer: nice(v * rand(0.76, 1.12)), haggled: false };
  }
  haggle(it, buyer) {
    const v = this.itemValue(it);
    const chance = 0.3 + it.stars * 0.13 + (buyer.offer < v * 0.9 ? 0.2 : 0) + (this.has('tongue') ? 0.16 : 0);
    buyer.haggled = true;
    if (Math.random() < chance) {
      buyer.offer = Math.max(buyer.offer + 1, nice(buyer.offer * rand(1.1, 1.22)));
      this.count('haggles');
      return true;
    }
    return false;
  }
  sell(uid, price) {
    const s = this.s;
    const i = s.shelf.findIndex((x) => x.uid === uid);
    if (i < 0) return null;
    const [it] = s.shelf.splice(i, 1);
    this.earn(price, 'flips');
    const profit = price - it.paid;
    s.stats.flips++;
    s.stats.bestFlip = Math.max(s.stats.bestFlip, profit);
    this.count('flips');
    this.gainXp(8);
    this.learn('flip');
    this.changed();
    return { it, profit };
  }

  // ---- shops ----
  buyBiz(id) {
    const d = BIZ[id];
    if (this.s.biz[id] || !this.spend(d.cost, 'invest')) return false;
    this.s.biz[id] = { level: 1, price: d.start, fixed: 0, open: false, manager: false, wage: this.has('boss') ? Math.round(d.wage * 0.9) : d.wage, till: 0, acc: 0, sold: 0, sales: 0, supplies: 0, missed: 0, broken: false, tries: [] };
    this.learn('invest');
    this.changed();
    return true;
  }
  fixStep(id) {
    const b = this.s.biz[id];
    if (!b) return;
    if (b.broken) {
      const cost = this.repairCost(id);
      if (this.s.insured > 0) this.emit('note', 'Insurance paid for this repair.');
      else this.bill(cost, 'repairs');
      b.broken = false;
      this.changed();
      return;
    }
    b.fixed++;
    if (b.fixed >= 4 && !b.open) { b.open = true; this.gainXp(40); this.emit('opened', id); }
    this.changed();
  }
  repairCost(id) { return nice(BIZ[id].cost * 0.04 * (this.has('handy') ? 0.5 : 1)); }
  upgradeCost(id) {
    const b = this.s.biz[id];
    return b && b.level < 3 ? nice(BIZ[id].cost * LEVELS[b.level].cost) : null;
  }
  upgrade(id) {
    const c = this.upgradeCost(id);
    if (c === null || !this.spend(c, 'invest')) return false;
    this.s.biz[id].level++;
    this.changed();
    return true;
  }
  hire(id, on) {
    const b = this.s.biz[id];
    b.manager = on;
    if (on) { this.collect(id); this.learn('delegate'); }
    this.changed();
  }
  topPrice(id) { return BIZ[id].top * LEVELS[this.s.biz[id].level - 1].top; }
  effect(kind, id) {
    return this.s.effects.filter((e) => e.kind === kind && (!e.id || e.id === id)).reduce((m, e) => m * e.x, 1);
  }
  unitCost(id) { return BIZ[id].unit * this.effect('unit', id) * (this.has('supplies') ? 0.9 : 1); }
  boost() { return (this.has('regulars') ? 1.08 : 1) * (1 + this.s.projects.length * 0.04); }
  counters() { return Object.keys(RUSH).filter((id) => this.s.biz[id]?.open); }
  crowd() { return Object.keys(this.s.biz).filter((id) => this.s.biz[id].open).reduce((a, id) => a + this.demand(id), 0); }
  // Customers who would buy over a full day at this price.
  demand(id, price = this.s.biz[id].price) {
    const b = this.s.biz[id];
    const d = BIZ[id];
    const want = Math.max(0, 1 - price / this.topPrice(id));
    return d.base * LEVELS[b.level - 1].base * want * d.weather[this.s.weather] * (0.8 + this.s.trust / 300)
      * (b.broken ? 0.5 : 1) * this.effect('demand', id) * this.boost();
  }
  tillCap(id) {
    const d = BIZ[id];
    const b = this.s.biz[id];
    return nice(d.base * LEVELS[b.level - 1].base * 0.42 * (d.top * 0.42) * 0.38);
  }
  collect(id) {
    const b = this.s.biz[id];
    const amt = b.till;
    if (amt <= 0) return 0;
    b.till = 0;
    this.s.cash = cents(this.s.cash + amt);
    this.changed();
    return amt;
  }
  tick(min) {
    const s = this.s;
    min = Math.min(min, DAY_END - s.minute); // the shops are shut once the day is over
    if (min <= 0) return;
    s.minute += min;
    for (const id in s.biz) {
      const b = s.biz[id];
      if (!b.open) continue;
      const cap = this.tillCap(id);
      if (!b.manager && b.till >= cap) continue;
      b.acc += (this.demand(id) * (b.manager ? 1 : 0.62) * min) / (DAY_END - DAY_START);
      const n = Math.floor(b.acc);
      if (n < 1) continue;
      b.acc -= n;
      const cost = n * this.unitCost(id);
      const sale = n * b.price;
      b.sold += n;
      s.stats.sold += n;
      this.count('sales', n, true);
      b.sales = cents(b.sales + sale);
      b.supplies = cents(b.supplies + cost);
      this.book('in', 'shops', sale);
      this.book('out', 'supplies', cost);
      if (b.manager) { s.cash = cents(s.cash + sale - cost); this.cover(); }
      else b.till = cents(b.till + sale - cost);
      this.emit('sale', { id, n, amount: sale });
      this.changed(true);
    }
  }

  buyRide(id) {
    if (!this.spend(RIDES[id].cost, 'treats')) return false;
    this.s.rides.push(id);
    this.s.ride = id;
    if (id === 'car') this.learn('want');
    this.changed();
    return true;
  }
  speed() { return (this.s.ride ? RIDES[this.s.ride].speed : 1) * (this.has('legs') ? 1.15 : 1); }

  // ---- levels, perks and daily goals ----
  gainXp(n) {
    if (this.practice) return;
    const s = this.s;
    s.xp += Math.round(n * (1 + Math.min(0.2, this.comfort() * 0.002)) * (this.has('learner') ? 1.15 : 1));
    while (s.xp >= xpFor(s.level)) {
      s.xp -= xpFor(s.level);
      s.level++;
      if (s.perks.length + s.picks < Object.keys(PERKS).length) s.picks++;
      this.emit('level', s.level);
    }
  }
  // The same three choices until one is picked, so there is nothing to gain by closing the window.
  perkChoices() {
    const left = Object.keys(PERKS).filter((k) => !this.has(k));
    const at = (this.s.perks.length * 5 + this.s.player?.name.length || 0) % Math.max(1, left.length);
    const gap = Math.max(1, Math.floor(left.length / 3));
    return [0, 1, 2].map((i) => left[(at + i * gap) % left.length]).filter((k, i, a) => k && a.indexOf(k) === i);
  }
  takePerk(id) {
    if (!this.s.picks || this.has(id) || !PERKS[id]) return false;
    this.s.picks--;
    this.s.perks.push(id);
    if (id === 'name') this.s.trust = Math.min(100, this.s.trust + 15);
    if (id === 'deals') this.s.offers.push(this.makeOffer());
    if (id === 'boss') for (const k in this.s.biz) this.s.biz[k].wage = Math.round(this.s.biz[k].wage * 0.9);
    this.learn('self');
    this.changed();
    return true;
  }
  newGoals() {
    const pool = Object.keys(GOALS).filter((k) => !GOALS[k].when || GOALS[k].when(this));
    const out = [];
    while (out.length < 3 && pool.length) {
      const id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      out.push({ id, n: GOALS[id].n(this), done: false });
    }
    this.s.goals = out;
  }
  goalText(o) { const t = GOALS[o.id]; return t.text(t.money ? fmt(o.n) : o.n); }
  goalPay() { return nice(JOB_PAY[this.topRank()] * 0.4); }
  count(key, n = 1, quiet = false) {
    if (this.practice) return;
    const s = this.s;
    s.today[key] = cents((s.today[key] || 0) + n);
    for (const o of s.goals) {
      if (o.done || GOALS[o.id].key !== key || s.today[key] < o.n) continue;
      o.done = true;
      const pay = this.goalPay();
      s.cash = cents(s.cash + pay);
      this.book('in', 'gifts', pay);
      this.gainXp(18);
      this.emit('goal', { text: this.goalText(o), pay, all: s.goals.every((x) => x.done) });
    }
    if (!quiet) this.emit('change');
  }

  // ---- jobs ----
  jobOpen(id) { return JOBS[id].open(this); }
  jobHours(id) { return RUSH[id] ? 1.5 : JOBS[id].hours; }
  jobSlots() { return JOB_SLOTS + (this.has('early') ? 1 : 0); }
  jobLeft(id) { return this.jobSlots() - (this.s.jobs.used[id] || 0); }
  // Why a job cannot start right now, or null when it can.
  jobBlocked(id) {
    if (this.jobLeft(id) < 1) return 'Fully booked for today. Come back tomorrow.';
    if (this.s.minute + this.jobHours(id) * 60 > DAY_END + 15) return 'Too late to start this today.';
    return null;
  }
  jobPay(id) {
    const x = this.has('tips') ? 1.15 : 1;
    if (RUSH[id]) return nice(Math.max(8, this.tillCap(id) * 0.4) * x);
    return nice(JOB_PAY[this.topRank()] * JOBS[id].x * x);
  }
  // Time passes in small steps, so the shops keep trading properly while you work.
  pass(min) { for (let m = min; m > 0; m -= 10) this.tick(Math.min(10, m)); }
  // `q` is how well it went, from 0 to 1. `money` replaces the usual pay for jobs that set their own.
  finishJob(id, q, { money = null, bonus = 0, score = 0 } = {}) {
    const s = this.s;
    q = Math.max(0, Math.min(1, q));
    const stars = q >= 0.85 ? 3 : q >= 0.55 ? 2 : q >= 0.2 ? 1 : 0;
    const pay = money === null ? Math.round(this.jobPay(id) * (q < 0.05 ? 0 : 0.25 + q) + bonus) : Math.round(money);
    s.jobs.used[id] = (s.jobs.used[id] || 0) + 1;
    s.jobs.done++;
    const record = score > (s.jobs.best[id] || 0);
    if (record) s.jobs.best[id] = score;
    s.jobs.stars[id] = Math.max(s.jobs.stars[id] || 0, stars);
    if (pay > 0) this.earn(pay, id === 'fishing' ? 'fish' : 'jobs');
    else if (pay < 0) this.bill(-pay, 'lots');
    if (RUSH[id] && stars > 0) {
      // Good service is remembered today and tomorrow. Only the best turn counts, so it does not pile up.
      const old = s.effects.find((e) => e.rush && e.id === id);
      const fx = { kind: 'demand', id, rush: true, x: Math.max(1 + stars * 0.1, old?.x || 1), days: 2, name: 'People loved your service' };
      s.effects = [...s.effects.filter((e) => e !== old), fx];
      if (stars === 3) this.trust(2);
      this.learn('service');
    } else if (JOBS[id] && stars > 0) this.learn(JOBS[id].lesson);
    this.count('jobs');
    if (stars === 3) this.count('jobstar');
    const before = s.level;
    const xp = 6 + stars * 9;
    this.gainXp(xp);
    this.pass(this.jobHours(id) * 60);
    this.changed();
    this.save();
    return { id, stars, pay, xp, record, score, levelled: s.level > before };
  }
  catchFish(id) {
    const s = this.s;
    const first = !s.fish[id];
    if (this.practice) return { first: false, value: Math.max(1, Math.round(this.jobPay('fishing') * FISH[id].v)) };
    s.fish[id] = (s.fish[id] || 0) + 1;
    if (first) this.gainXp(10);
    this.count('fish');
    return { first, value: Math.max(1, Math.round(this.jobPay('fishing') * FISH[id].v)) };
  }
  addMural(i) {
    const first = !this.s.murals.includes(i);
    if (this.practice) return first;
    if (first) { this.s.murals.push(i); this.gainXp(10); }
    this.count('mural');
    return first;
  }
  nextMural() {
    const left = MURALS.map((_, i) => i).filter((i) => !this.s.murals.includes(i));
    return left.length ? left[0] : Math.floor(Math.random() * MURALS.length);
  }

  // ---- special orders: someone wants exactly this, and pays extra for it ----
  newOrders() {
    const s = this.s;
    s.orders = s.orders.filter((o) => o.until >= s.day);
    const known = this.has('name');
    if (s.stats.flips < 3 || s.orders.length >= (known ? 3 : 2) || (!known && Math.random() < 0.35)) return;
    const types = this.unlockedItems().slice(-3).filter((t) => !s.orders.some((o) => o.type === t));
    if (!types.length) return;
    const type = pick(types);
    const look = Math.floor(Math.random() * 8);
    const stars = Math.random() < 0.6 ? 3 : 2;
    s.orders.push({ uid: s.uid++, type, paint: pick(PAINTS).id, stars, look, name: pick(NAMES[look]), pay: nice(ITEMS[type].value * (stars === 3 ? 1.75 : 1.5) * (known ? 1.1 : 1)), until: s.day + 3 });
  }
  orderMatch(o) { return this.s.shelf.find((i) => i.type === o.type && i.paint === o.paint && i.stars >= o.stars); }
  fillOrder(uid) {
    const o = this.s.orders.find((x) => x.uid === uid);
    const it = o && this.orderMatch(o);
    if (!it) return null;
    this.s.orders = this.s.orders.filter((x) => x !== o);
    this.gainXp(15);
    this.trust(3);
    return { ...this.sell(it.uid, o.pay), order: o };
  }

  // ---- investing ----
  newMarket() {
    const m = { p: {}, own: {}, news: null };
    for (const id of STOCK_ORDER) if (id !== 'fund') m.p[id] = [rand(18, 60)];
    m.p.fund = [];
    for (let i = 0; i < 12; i++) this.stepMarket(m, 0.6);
    m.p.fund = m.p.fund.slice(-12);
    m.news = this.makeNews();
    return m;
  }
  stepMarket(m, calm = 1) {
    let sum = 0;
    let k = 0;
    for (const id of STOCK_ORDER) {
      if (id === 'fund') continue;
      const d = STOCKS[id];
      const h = m.p[id];
      let r = d.drift + d.vol * gauss() * calm;
      if (m.news?.id === id) r += (Math.random() < 0.72 ? 1 : -0.6) * (m.news.good ? 1 : -1) * d.vol * 1.1;
      // No single day may be more extreme than this.
      r = Math.max(-0.32, Math.min(0.34, r));
      h.push(Math.max(1, cents(h[h.length - 1] * (1 + r))));
      if (h.length > 24) h.shift();
      sum += h[h.length - 1] / h[h.length - 2];
      k++;
    }
    const f = m.p.fund;
    f.push(cents((f[f.length - 1] || 25) * (sum / k)));
    if (f.length > 24) f.shift();
  }
  makeNews() {
    if (Math.random() < 0.3) return null;
    const id = pick(STOCK_ORDER.filter((x) => x !== 'fund'));
    const good = Math.random() < 0.55;
    return { id, good, text: good ? STOCKS[id].up : STOCKS[id].down };
  }
  moveMarket() { this.stepMarket(this.s.market); this.s.market.news = this.makeNews(); }
  marketOpen() { return this.s.best >= 600; }
  price(id) { const h = this.s.market.p[id]; return h[h.length - 1]; }
  holding(id) { const o = this.s.market.own[id]; return o ? cents(o.n * this.price(id)) : 0; }
  stocksValue() { const m = this.s.market; return m ? cents(Object.keys(m.own).reduce((a, id) => a + this.holding(id), 0)) : 0; }
  buyStock(id, amt) {
    amt = Math.min(amt, this.funds());
    if (amt < 1 || !this.marketOpen()) return false;
    const fee = cents(amt * TRADE_FEE);
    this.draw(amt);
    this.book('out', 'fees', fee);
    const o = (this.s.market.own[id] ||= { n: 0, cost: 0 });
    o.n += (amt - fee) / this.price(id);
    o.cost = cents(o.cost + amt);
    if (id === 'fund' || Object.keys(this.s.market.own).length >= 3) this.learn('spread');
    this.changed();
    return true;
  }
  sellStock(id, part = 1) {
    const o = this.s.market.own[id];
    if (!o) return null;
    const got = cents(o.n * part * this.price(id));
    const paid = cents(o.cost * part);
    this.put(got);
    o.n -= o.n * part;
    o.cost = cents(o.cost - paid);
    if (part === 1 || o.n * this.price(id) < 0.5) delete this.s.market.own[id];
    const gain = cents(got - paid);
    this.book(gain >= 0 ? 'in' : 'out', 'shares', Math.abs(gain));
    if (gain < 0) this.learn('hold');
    this.changed();
    return { got, gain };
  }

  // ---- home, style, pets and the city ----
  roomSize() { return roomSize(this.s.floors); }
  comfort() { return (this.s.home?.items || []).reduce((a, i) => a + FURNITURE[i.id].comfort, 0); }
  buyFurniture(id) {
    if (!this.spend(FURNITURE[id].cost, 'home')) return false;
    this.s.home.store.push(id);
    this.learn('want');
    this.changed();
    return true;
  }
  // `it` is what is being placed. It must fit in the room and not overlap anything solid.
  fits(it, skip = null) {
    const size = this.roomSize();
    const box = (o) => { const [w, d] = FURNITURE[o.id].size; return o.r % 2 ? [d, w] : [w, d]; };
    const [w, d] = box(it);
    if (it.x < 0 || it.z < 0 || it.x + w > size || it.z + d > size) return false;
    if (FURNITURE[it.id].flat) return true;
    return !this.s.home.items.some((o) => {
      if (o === skip || o === it || FURNITURE[o.id].flat) return false;
      const [ow, od] = box(o);
      return it.x < o.x + ow && it.x + w > o.x && it.z < o.z + od && it.z + d > o.z;
    });
  }
  sellFurniture(id) {
    const i = this.s.home.store.indexOf(id);
    if (i < 0) return 0;
    this.s.home.store.splice(i, 1);
    const got = Math.round(FURNITURE[id].cost * 0.5);
    if (got) this.earn(got, 'gifts', 'card');
    this.learn('resale');
    return got;
  }
  buyStyle(id) {
    if (this.s.style.includes(id) || !this.spend(STYLE[id].cost, 'treats')) return false;
    this.s.style.push(id);
    this.s.wear[STYLE[id].slot] = id;
    this.changed();
    return true;
  }
  adopt(id) {
    if (this.s.pets.includes(id) || !this.spend(PETS[id].cost, 'pet')) return false;
    this.s.pets.push(id);
    this.s.pet = id;
    this.gainXp(15);
    this.changed();
    return true;
  }
  projectsOpen() { return Object.values(this.s.biz).filter((b) => b.open).length >= 2; }
  buildProject(id) {
    if (this.s.projects.includes(id) || !this.spend(PROJECTS[id].cost, 'city')) return false;
    this.s.projects.push(id);
    this.trust(12);
    this.gainXp(60);
    this.learn('city');
    this.changed();
    return true;
  }

  // ---- the end of a day ----
  endDay() {
    const s = this.s;
    s.phase = 'night';
    const shops = [];
    for (const id in s.biz) {
      const b = s.biz[id];
      if (b.till > 0) this.collect(id);
      else if (b.till < 0) { s.cash = cents(s.cash + b.till); b.till = 0; this.cover(); }
      if (!b.open) continue;
      const wage = b.manager ? b.wage : 0;
      if (wage) this.bill(wage, 'wages');
      this.bill(BIZ[id].rent, 'rent');
      const profit = cents(b.sales - b.supplies - wage - BIZ[id].rent);
      shops.push({ id, price: b.price, sold: b.sold, sales: b.sales, profit });
      b.last = { price: b.price, sold: b.sold, profit, weather: s.weather };
      b.tries = [...b.tries, { p: b.price, profit, w: s.weather }].slice(-12);
      b.sold = b.sales = b.supplies = 0;
    }
    this.bill(this.rank().living, 'living');
    if (s.rides.includes('car')) this.bill(RIDES.car.upkeep, 'treats');
    if (s.pet && PETS[s.pet].food) this.bill(PETS[s.pet].food, 'pet');
    for (const sub of s.subs) if (!(sub.from > s.day)) this.bill(sub.cost, 'subs');
    if (s.insured > 0) s.insured--;

    let interestPaid = 0;
    let repaid = 0;
    if (s.loan > 0) {
      interestPaid = cents(s.loan * 0.04);
      this.bill(interestPaid, 'interest');
      repaid = this.repay(cents(Math.min(s.loan, Math.max(5, s.loan * 0.1))));
    }
    const interest = cents(s.savings * 0.02);
    if (interest > 0) {
      s.savings = cents(s.savings + interest);
      s.stats.interest = cents(s.stats.interest + interest);
      this.book('in', 'interest', interest);
      if (s.stats.interest > 1) this.learn('compound');
    }
    const sum = (o) => cents(Object.values(o).reduce((a, b) => a + b, 0));
    const profit = cents(sum(s.ledger.in) - sum(s.ledger.out));
    let autosaved = 0;
    if (s.autosave > 0 && profit > 0) autosaved = this.deposit(Math.floor((profit * s.autosave) / 100));
    if (shops.length) this.learn('profit');
    s.history.push({ day: s.day, net: this.net(), profit });
    const receipt = { day: s.day, in: { ...s.ledger.in }, out: { ...s.ledger.out }, invested: s.ledger.invested, profit, autosaved, repaid, shops, net: this.net(), forecast: s.forecast };
    s.lastProfit = profit;
    this.changed();
    this.save();
    return receipt;
  }

  startDay() {
    const s = this.s;
    s.day++;
    s.minute = DAY_START;
    s.phase = 'day';
    s.ledger = emptyLedger();
    s.weather = Math.random() < 0.85 ? s.forecast : this.rollWeather();
    s.forecast = this.rollWeather();
    s.effects = s.effects.map((e) => ({ ...e, days: e.days - 1 })).filter((e) => e.days > 0);
    if (s.day % 3 === 0) s.trend = pick(PAINTS.filter((p) => p.id !== s.trend)).id;
    s.jobs.used = {};
    s.today = {};
    s.missionDay ??= s.day;
    if (this.mission()?.side && s.day - s.missionDay >= 3) { s.mission++; s.missionDay = s.day; }
    this.newGoals();
    this.moveMarket();
    this.newOrders();
    s.offers = Array.from({ length: this.has('deals') ? 4 : 3 }, () => this.makeOffer());
    const wanted = s.orders.find((o) => !s.shelf.some((i) => i.type === o.type));
    if (wanted && Math.random() < 0.75) s.offers[0] = this.makeOffer(wanted.type);
    this.ensureAffordable();

    const news = [];
    const due = s.pending.filter((p) => p.day <= s.day);
    s.pending = s.pending.filter((p) => p.day > s.day);
    for (const p of due) {
      const r = LATER[p.type](this, p);
      if (r) { news.push(r); if (r.lesson) this.learn(r.lesson); }
    }
    for (const id in s.biz) {
      const b = s.biz[id];
      if (b.open && !b.broken && s.day > 4 && Math.random() < (this.has('handy') ? 0.065 : 0.13)) b.broken = true;
    }
    const event = s.day === 2 ? null : this.pickEvent();
    this.changed();
    this.save();
    return { news, event };
  }
  rollWeather() {
    const total = Object.values(WEATHER).reduce((a, w) => a + w.w, 0);
    let r = Math.random() * total;
    for (const k in WEATHER) { r -= WEATHER[k].w; if (r <= 0) return k; }
    return 'sunny';
  }
  pickEvent() {
    const s = this.s;
    const ok = Object.keys(EVENTS).filter((k) => {
      const last = s.seen[k];
      return (last === undefined || (!EVENTS[k].once && s.day - last > 9)) && (!EVENTS[k].when || EVENTS[k].when(this));
    });
    if (!ok.length) return null;
    const unseen = ok.filter((k) => s.seen[k] === undefined);
    const id = pick(unseen.length ? unseen : ok);
    s.seen[id] = s.day;
    return { id, ...EVENTS[id].make(this) };
  }
  choose(choice) {
    const r = choice.do(this);
    if (r.lesson) this.learn(r.lesson);
    this.changed();
    this.save();
    return r;
  }
  later(days, type, data = {}) { this.s.pending.push({ day: this.s.day + days, type, ...data }); }
  trust(d) { this.s.trust = Math.max(0, Math.min(100, this.s.trust + d * (d > 0 && this.has('name') ? 1.5 : 1))); }

  // ---- progress ----
  learn(id) {
    if (this.s.lessons.includes(id)) return;
    this.s.lessons.push(id);
    this.gainXp(10);
    this.emit('lesson', id);
  }
  mission() { return MISSIONS[this.s.mission] || null; }
  changed(quiet) {
    const s = this.s;
    const n = this.net();
    s.best = Math.max(s.best, n);
    for (const id of JOB_ORDER) if (!s.told.includes(id) && this.jobOpen(id)) { s.told.push(id); this.emit('unlock', id); }
    let grew = false;
    while (s.floors < FLOORS.length && n >= FLOORS[s.floors]) {
      s.floors++;
      grew = true;
    }
    if (grew) {
      if (s.floors >= 3) this.learn('networth');
      this.emit('floor', s.floors);
    }
    let m;
    while ((m = MISSIONS[s.mission]) && m.test(this)) {
      s.mission++;
      s.missionDay = s.day;
      if (m.reward) { s.cash = cents(s.cash + m.reward); this.book('in', 'gifts', m.reward); }
      this.emit('mission', m);
    }
    if (!s.won && BIZ_ORDER.every((id) => s.biz[id]?.open)) { s.won = true; this.emit('won'); }
    this.emit(quiet ? 'tickchange' : 'change');
  }
}
