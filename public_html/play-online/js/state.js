// The whole economy, with no graphics in it. It can run in Node, which is how the balance gets tested.
import {
  DAY_START, RANKS, FLOORS, ITEMS, CONDITIONS, PAINTS, RIDES, NAMES,
} from './data.js';
import {
  JOB_PAY, JOB_SLOTS, JOBS, JOB_ORDER, PERKS, BOSS_PERKS, xpFor, GOALS, FURNITURE, roomSize, STYLE, PETS, FISH, MURALS,
} from './content.js';
import { CASH_IN, CASH_OUT, feeOf } from './net/money-rules.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rand = (a, b) => a + Math.random() * (b - a);
export const cents = (n) => Math.round(n * 100) / 100;

export function fmt(n) {
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (a >= 1e6) return `${sign}$${+(a / 1e6).toFixed(2)}M`;
  if (a >= 1e5) return `${sign}$${+(a / 1e3).toFixed(1)}k`;
  if (a >= 100 || Number.isInteger(cents(a))) return `${sign}$${Math.round(a).toLocaleString('en-US')}`;
  return `${sign}$${a.toFixed(2)}`;
}
// Rounds to a number a person would actually write on a price tag.
export function nice(n) {
  if (n < 20) return Math.max(1, Math.round(n));
  const m = 10 ** (Math.floor(Math.log10(n)) - 1);
  return Math.round(n / m) * m;
}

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
    this.s.best = Math.max(this.s.best, ...this.s.history.map((h) => h.net));
    if (!this.s.goals.length) this.newGoals();
    if (!this.s.offers.length) this.s.offers = [this.makeOffer('skateboard', 'used'), this.makeOffer('boombox'), this.makeOffer('skateboard')];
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
  // A bill you cannot refuse: your card first, then your cash, then an automatic loan, but never past the debt limit. What is left after that is let go.
  bill(amt, cat) {
    const s = this.s; const have = Math.min(this.funds(), amt); const borrowed = cents(Math.max(0, Math.min(amt - have, this.debtMax() - s.loan)));
    this.draw(have); s.loan = cents(s.loan + borrowed);
    if (have + borrowed > 0) this.book('out', cat, cents(have + borrowed));
    this.changed();
    return { borrowed, paid: cents(have + borrowed) };
  }
  net() { const s = this.s; return cents(s.cash + s.savings - s.loan + s.shelf.reduce((a, it) => a + it.paid, 0)); }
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
  // The most this person may owe the bank. Bills stop there too, so nobody comes back to a debt they cannot climb out of.
  debtMax() { return RANKS[this.topRank()].debt; }
  loanLimit() { return Math.max(0, nice(Math.min(this.debtMax(), Math.max(60, this.net() * 0.6))) - Math.round(this.s.loan)); }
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
  // How many companies this person runs. The city knows, see net/rules.js.
  runs() { return 0; }
  // The same three choices until one is picked, so there is nothing to gain by closing the window.
  perkChoices() {
    const run = this.runs() > 0; const left = Object.keys(PERKS).filter((k) => !this.has(k) && (run || !BOSS_PERKS.includes(k)));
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
  jobSlots() { return JOB_SLOTS + (this.has('early') ? 1 : 0); }
  jobLeft(id) { return this.jobSlots() - (this.s.jobs.used[id] || 0); }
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
    else if (pay < 0) { this.draw(Math.min(-pay, this.funds())); this.book('out', 'lots', -pay); }
    if (JOBS[id] && stars > 0) this.learn(JOBS[id].lesson); else if (stars > 0) this.learn('service');
    this.count('jobs');
    if (stars === 3) this.count('jobstar');
    const before = s.level;
    const xp = 6 + stars * 9;
    this.gainXp(xp);
    this.changed();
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
  trust(d) { this.s.trust = Math.max(0, Math.min(100, this.s.trust + d * (d > 0 && this.has('name') ? 1.5 : 1))); }

  // ---- progress ----
  learn(id) {
    if (this.s.lessons.includes(id)) return;
    this.s.lessons.push(id);
    this.gainXp(10);
    this.emit('lesson', id);
  }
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
    this.emit(quiet ? 'tickchange' : 'change');
  }
}
