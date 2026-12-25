// The shared city. This is the only place where money, shops and things really change hands.
// It knows nothing about sockets: it is given `send(id, message)` and calls it, so it can be tested without a network.
import { randomBytes } from 'node:crypto';
import {
  Resident, STEPS, MINUTE_RATE, SLICES, MAX_SLICES, NEED_SLICES, SELL_BACK, SHOW_MAX, STALL_MAX, AWAY_DAYS, PHRASES, EMOTES, FINISH,
  newShop, sold, slicePrice, upgradeCost, repairCost, topPrice, unitCost, wageOf, demand, towerFloors, towerNext,
  cleanOffer, offerCount, offerValue, thingValue, wageChoices, tipFor, NEW_LEVEL, NEW_BONUS, NEW_HELP, SHIFTS_MAX, petStage, petValue, PET_MAX, cannotTake, useValues, emptyOffer, goodsName, inWords, goodsValue, sanePayout, saneHome, saneLook, saneText, paintOk, itemName, cents,
  fmt, nice, BIZ, BIZ_ORDER, ITEMS, PROJECTS, DAY_START, DAY_END,
} from '../public_html/play-online/js/net/rules.js';
import { WEATHER, PAINTS, RIDES } from '../public_html/play-online/js/data.js';
import { has, pick, rand, no, amt, near, code, hash, tidyCode } from './tools.js';
import { PARTS } from './parts/index.js';
import { gate, tidyWords, badName, roleOf, control, view } from './control.js';
import { parcel } from './parts/square.js';
import { STAND_EXTRA } from '../public_html/play-online/js/net/square-rules.js';
import { helped, helpFor } from '../public_html/play-online/js/net/climb-rules.js';
import { isEgg, forSale } from '../public_html/play-online/js/net/pets-rules.js';
import { JOB_PAY, JOBS, RUSH, STOCKS, STOCK_ORDER, STYLE, FURNITURE, PETS, PERKS } from '../public_html/play-online/js/content.js';

const gauss = () => { let t = 0; for (let i = 0; i < 6; i++) t += Math.random(); return (t - 3) / 0.71; };
const SKY = 60; // nobody can be higher than this, in metres
const weekOf = (t) => Math.floor((t / 864e5 + 3) / 7); // a new week starts on Monday
const MOVERS = PARTS.filter((p) => p.moved);
// What counts for the weekly board. Selling to other people does not, or two friends could sell one thing back and forth.
const EARNED = new Set(['flips', 'fish', 'tipped', 'jobs', 'shops', 'event', 'museum', 'truck']);
const BASE = { solar: 40, foods: 30, pets: 35, games: 45, kicks: 38 };
// Places a race can pass and coins can land, all on open ground.
const GATES = [[-52, 7.2], [-38, -7.2], [-22, 7.2], [-15, -7.2], [15, -7.2], [22, 7.2], [30, -7.2], [40, 7.2], [47, -7.2], [58, 7.2], [6, -16], [-10.5, -23], [30, -26], [-7.5, 26], [8, 26], [-46, 3], [36, 3]];

export class City {
  constructor(data, { send = () => {}, drop = () => {}, now = Date.now, events = false } = {}) {
    this.send = send; this.drop = drop; this.now = now; this.events = events; // coin rain, street races and busy hours
    this.people = {}; this.on = new Map(); this.trades = new Map(); this.moves = new Map(); this.chat = [];
    this.dirty = false; this.fresh = { city: true, people: true }; this.sales = {}; this.beat = 0; this.nextLive = 60; this.liveCount = 0; this.live = null;
    const c = data?.city || {};
    Object.assign(this, {
      name: c.name || 'Climb City', code: c.code || code(6), day: c.day || 1, minute: c.minute || DAY_START, weather: c.weather || 'sunny', forecast: c.forecast || 'cloudy', trend: c.trend || 'mint',
      market: c.market || this.newMarket(), shops: {}, projects: {}, fund: c.fund || 0, stall: (c.stall || []).map(({ it, ...x }) => (it ? { ...x, goods: { cash: 0, items: [it], style: [], fur: [], pets: [], rides: [] } } : x)), gifts: c.gifts || [], shifts: c.shifts || [], feed: c.feed || [], serial: c.serial || {}, week: c.week || weekOf(this.now()), nextId: c.nextId || 1, log: c.log || [], values: useValues(c.values),
    });
    for (const id of BIZ_ORDER) this.shops[id] = { ...newShop(), price: BIZ[id].start, ...(c.shops?.[id] || {}) };
    for (const id in PROJECTS) this.projects[id] = { raised: 0, by: {}, built: false, ...(c.projects?.[id] || {}) };
    for (const id in data?.people || {}) this.load(data.people[id]);
    for (const p of PARTS) { if (p.feed) this.fresh[p.name] = true; p.load?.(this, c); }
  }

  // ---- people ----
  load(rec) {
    const r = new Resident({ ...rec.s, market: { ...this.market, own: rec.s.market?.own || {} } }, this);
    // Money held for a bid when the server stopped goes back on the card, and a bag somebody was running off with goes back to its owner.
    if (r.s.hold) { r.put(r.s.hold); r.s.hold = 0; } if (r.s.taken) { r.put(r.s.taken, 'cash'); r.s.taken = 0; }
    return this.add(r, rec);
  }
  add(r, rec) {
    r.id = rec.id; r.keys = rec.keys || []; r.joined = rec.joined; r.seen = rec.seen; r.hearted = rec.hearted || {}; r.liked = rec.liked || {}; r.out = rec.out || null; r.role = rec.role || null; r.mute = rec.mute || 0; r.rest = rec.rest || 0; r.noTrade = !!rec.noTrade; r.tmp = {}; this.people[r.id] = r;
    for (const type of ['level', 'goal', 'lesson', 'unlock', 'floor']) r.on(type, (data) => this.send(r.id, { t: 'fx', type, data }));
    const earn = r.earn.bind(r); r.earn = (n, cat, to) => { if (EARNED.has(cat)) r.s.week = cents(r.s.week + n); earn(n, cat, to); }; const count = r.count.bind(r); r.count = (k, n = 1, quiet) => { count(k, n, quiet); const key = { flips: 'sold', fish: 'fish' }[k]; if (key) this.did?.(r, key, n); };
    const gain = r.gainXp.bind(r); r.gainXp = (n) => gain(n * (this.speeds?.levels ?? 1));
    return r;
  }
  pack() {
    const { name, code: c, day, minute, weather, forecast, trend, market, shops, projects, fund, stall, gifts, shifts, feed, serial, week, nextId, log, values } = this;
    const people = {}; for (const id in this.people) { const r = this.people[id]; people[id] = { id, keys: r.keys, joined: r.joined, seen: r.seen, hearted: r.hearted, liked: r.liked, out: r.out, role: r.role || undefined, mute: r.mute || undefined, rest: r.rest || undefined, noTrade: r.noTrade || undefined, s: r.pack() }; }
    return { v: 1, city: { name, code: c, day, minute, weather, forecast, trend, market, shops, projects, fund, stall, gifts, shifts, feed, serial, week, nextId, log, values, ...Object.assign({}, ...PARTS.map((p) => p.pack?.(this))) }, people };
  }
  byKey(key) { if (typeof key !== 'string' || key.length < 20) return null; const h = hash(key); return Object.values(this.people).find((r) => r.keys.includes(h)) || null; }
  newKey(r) { const key = randomBytes(24).toString('hex'); r.keys = [...r.keys, hash(key)].slice(-5); this.dirty = true; return key; }
  byName(name) { const n = String(name).trim().toLowerCase(); return Object.values(this.people).find((p) => p.s.player.name.toLowerCase() === n) || null; }
  // Somebody who was removed keeps everything they own, but nobody sees them and they cannot come in.
  folk() { return Object.values(this.people).filter((r) => !r.out); }
  folkById(id) { return has(this.people, id) && !this.people[id].out ? this.people[id] : null; }
  // Finds or makes the person behind a new connection. Returns { r, key } or { err }.
  enter({ key, code: c, move, name, look }) {
    if (move) { const c2 = this.signCode(move); if (c2) return this.letIn(c2.r) || (c2.use(), { r: c2.r, key: this.newKey(c2.r) }); const m = this.moves.get(String(move).toUpperCase().trim()); if (!m || m.until < this.now()) return no('That code does not work any more. Ask for a new one on your other device.'); this.moves.delete(String(move).toUpperCase().trim()); return this.letIn(this.people[m.id]) || { r: this.people[m.id], key: this.newKey(this.people[m.id]) }; }
    const known = this.byKey(key); if (known) return this.letIn(known) || { r: known, key };
    if (String(c || '').toUpperCase().trim() !== this.code) return { err: 'You need an invite to join this city.', need: 'code' };
    if (this.rules.closed) return { err: CLOSED, need: 'out' }; if (!this.rules.join) return { err: 'No new people can join this city right now.', need: 'out' };
    const why = this.nameTaken(name); if (why) return { err: why, need: 'name' }; if (Object.keys(this.people).length >= this.rules.max) return { err: 'This city is full.', need: 'name' };
    const r = this.newPerson(name, look); return { r, key: this.newKey(r), isNew: true };
  }
  // Why somebody who already plays cannot come in right now, or nothing when they can.
  letIn(r) { if (r.out) return { err: OUT, need: 'out' }; if (r.rest > this.now()) return { err: `You are taking a break from this city. You can come back in ${minutes(r.rest - this.now())}.`, need: 'out' }; if (this.rules.closed && !r.role) return { err: CLOSED, need: 'out' }; return null; }
  // A sign-in code from the dashboard. It works once, and opens that person's character on a new device.
  signCode(text) { const h = hash(tidyCode(text)); const x = this.codes.find((q) => q.h === h && q.until > this.now() && this.people[q.id]); return x && { r: this.people[x.id], use: () => { this.codes = this.codes.filter((q) => q !== x); this.dirty = true; } }; }
  newSignCode(r, days = 7) { const k = code(8); this.codes = [...this.codes.filter((q) => q.id !== r.id && q.until > this.now()), { h: hash(k), id: r.id, until: this.now() + days * 864e5 }]; this.dirty = true; return k; }
  nameTaken(name, me = null) {
    const n = saneText(name, 14); if (n.length < 2) return 'Pick a name with at least 2 letters.'; if (badName(this, n)) return 'Please pick another name.'; const o = this.byName(n); return o && o !== me ? `Someone here is already called ${n}. Try another name.` : null;
  }
  newPerson(name, look) {
    const n = saneText(name, 14); const id = `p${this.nextId++}`; const r = new Resident(null, this);
    r.s.player = { name: n, look: saneLook(look) }; r.s.cash = this.rules.start; r.toCard(); r.s.uid = this.nextId * 1e7;
    r.s.offers = [r.makeOffer('skateboard', 'used'), r.makeOffer('boombox'), r.makeOffer('skateboard')];
    this.add(r, { id, joined: this.now(), seen: this.now() }); this.news('flag', `${n} moved to the city`, id); this.dirty = true;
    return r;
  }
  // Somebody leaves the city and cannot come back until they are let in again. What they had out in the city goes back to them.
  putOut(o) {
    o.link(); for (let i = this.stall.length - 1; i >= 0; i--) if (this.stall[i].by === o.id) this.hand(o, this.stall.splice(i, 1)[0].goods, 'The market', 'Back from the market.');
    for (const [k, m] of this.moves) if (m.id === o.id) this.moves.delete(k); this.codes = this.codes.filter((q) => q.id !== o.id); o.out = this.now(); this.kick(o); for (const p of PARTS) p.gone?.(this, o);
    // The old invite stops working, so they cannot come back under another name.
    this.newInvite(); this.fresh.city = this.fresh.people = this.dirty = true;
  }
  letBack(o) { o.out = null; o.rest = 0; for (const p of PARTS) p.back?.(this, o); this.fresh.city = this.fresh.people = this.dirty = true; }
  newInvite(text) { this.code = text || code(6); this.all({ t: 'invite', code: this.code }); this.dirty = true; }
  // Closes somebody's game right now. The text is what they see.
  kick(o, text = OUT) { if (!this.on.has(o.id)) return; this.send(o.id, { t: 'removed', text }); this.leave(o.id); this.drop(o.id); }
  // Takes somebody out of the city for good, with everything they owned.
  forget(o) {
    const { id } = o; if (!o.out) this.putOut(o); for (const s of Object.values(this.shops)) { delete s.slices[id]; if (s.boss === id) s.boss = null; if (s.help) delete s.help.kept[id]; }
    this.gifts = this.gifts.filter((g) => g.to !== id); for (const g of this.gifts) if (g.from === id) g.from = null; this.shifts = this.shifts.filter((x) => x.by !== id && x.boss !== id); for (const p of Object.values(this.projects)) delete p.by[id];
    for (const r of Object.values(this.people)) { delete r.hearted[id]; delete r.liked[id]; } if (this.goal) delete this.goal.by[id]; for (const w of Object.values(this.crews)) w.asked = w.asked.filter((x) => x !== id); if (this.champ?.id === id) this.champ.id = null;
    this.chat = this.chat.filter((m) => m.id !== id); this.all({ t: 'chat', chat: this.chat }); for (const f of this.feed) if (f.who === id) f.who = null; delete this.people[id]; this.fresh.city = this.fresh.people = this.fresh.club = this.fresh.square = this.dirty = true;
  }
  connect(r) {
    this.on.set(r.id, { pos: { x: -42, z: -5.6, f: 0, v: 0, m: 0 }, moved: false }); r.link(); r.seen = this.now(); let back = null;
    if (r.s.away?.amount > 0) { back = { ...r.s.away }; r.earn(back.amount, 'shops'); } r.s.away = null;
    for (const p of PARTS) p.join?.(this, r); this.fresh.people = true; this.dirty = true; return back;
  }
  leave(id) {
    const r = this.people[id]; if (!r || !this.on.has(id)) return; this.dropShift(r); this.on.delete(id); r.seen = this.now(); for (const p of PARTS) p.leave?.(this, r); r.tmp = {};
    for (const t of this.trades.values()) if (t.a === id || t.b === id) this.endTrade(t, `${r.s.player.name} left`);
    this.fresh.people = true; this.dirty = true;
  }
  profile(r) {
    const s = r.s; return { id: r.id, name: s.player.name, look: s.player.look, wear: s.wear, ride: s.ride, pet: s.pet, petStage: palOf(r), petName: s.pals.find((p) => p.uid === s.pal)?.name || null, worth: Math.round(r.net()), rank: r.rankIndex(), level: s.level, online: this.on.has(r.id), hearts: s.hearts, given: Math.max(0, Math.round(s.given)), week: Math.round(s.week), stars3: s.stars3, role: roleOf(this, r)?.tag, work: s.work, show: s.show, floors: s.floors, seen: r.seen, ...Object.assign({}, ...PARTS.map((p) => p.profile?.(this, r))) };
  }
  total() { return Object.values(this.people).reduce((a, r) => a + r.s.best, 0); }
  view() {
    const total = this.total(); const floors = towerFloors(total);
    const shops = {}; for (const id of BIZ_ORDER) { const { acc, ...rest } = this.shops[id]; shops[id] = { ...rest, boss: this.boss(id)?.id || null }; }
    return { name: this.name, day: this.day, minute: this.minute, paused: this.rules.pause, off: Object.keys(this.rules).filter((k) => this.rules[k] === false), money: { fee: this.rules.fee, share: this.rules.share, keep: this.rules.keep }, weather: this.weather, forecast: this.forecast, trend: this.trend, market: this.market, shops, projects: this.projects, fund: Math.round(this.fund), stall: this.stall, feed: this.feed.slice(-30), tower: { floors, total: Math.round(total), next: towerNext(total) } };
  }
  // What each part wants everybody to know, by name.
  feeds() { return Object.fromEntries(PARTS.filter((p) => p.feed).map((p) => [p.name, p.feed(this)])); }
  all(msg, except) { for (const id of this.on.keys()) if (id !== except) this.send(id, msg); }
  push(r) { if (this.on.has(r.id)) this.send(r.id, { t: 'me', s: r.pack(), gifts: this.gifts.filter((g) => g.to === r.id), shifts: this.shifts.filter((x) => x.boss === r.id) }); }
  // `go` is where it happens, for the Teleport button: [x, z], or 'sly' for wherever he is.
  news(icon, text, who = null, go = null) { this.feed.push({ icon, text, who, day: this.day, at: this.now() }); if (this.feed.length > 60) this.feed.shift(); this.all({ t: 'news', icon, text, who, ...(go && { go }) }); this.fresh.city = true; this.dirty = true; }
  // A plain record of who gave what to whom, so a mix-up can be looked up later.
  note(line) { this.log.push({ at: new Date(this.now()).toISOString(), ...line }); if (this.log.length > 800) this.log.shift(); }

  // ---- shops ----
  boss(id) {
    const sh = this.shops[id]; const ok = Object.keys(sh.slices).filter((k) => this.people[k] && !this.people[k].out); if (!ok.length) return null;
    const live = ok.filter((k) => this.on.has(k) || this.now() - this.people[k].seen < 7 * 864e5); const list = live.length ? live : ok; const most = Math.max(...list.map((k) => sh.slices[k]));
    if (!list.includes(sh.boss) || sh.slices[sh.boss] < most) sh.boss = list.find((k) => sh.slices[k] === most); return this.people[sh.boss];
  }
  perksOf(id) { return this.boss(id)?.s.perks || []; }
  around() { return { weather: this.weather, built: Object.values(this.projects).filter((p) => p.built).length }; }
  trade(min) {
    for (const id of BIZ_ORDER) {
      const sh = this.shops[id]; if (!sh.open) continue; const perks = this.perksOf(id);
      sh.acc += (demand(id, sh, { ...this.around(), perks }) * min) / (DAY_END - DAY_START); const n = Math.floor(sh.acc); if (n < 1) continue; sh.acc -= n;
      const sale = n * sh.price; sh.sold += n; sh.sales = cents(sh.sales + sale); sh.supplies = cents(sh.supplies + n * unitCost(id, perks)); const q = (this.sales[id] ||= { n: 0, amount: 0 }); q.n += n; q.amount += sale;
      for (const k in sh.slices) if (this.on.has(k)) { const r = this.people[k]; const done = () => r.s.goals.filter((o) => o.done).length; const was = done(); r.count('sales', n, true); if (done() > was) { this.push(r); this.dirty = true; } }
    }
  }
  // Night: every shop pays its bills first, then keeps a little for the next upgrade, then pays each slice the same.
  closeShops() {
    const paid = {};
    for (const id of BIZ_ORDER) {
      const sh = this.shops[id]; if (!sh.open) continue; const perks = this.perksOf(id); const wage = sh.manager ? wageOf(id, perks) : 0; const profit = cents(sh.sales - sh.supplies - wage - sh.wages - BIZ[id].rent);
      let share = 0; let kept = 0; const up = upgradeCost(id, sh);
      if (profit > 0) { kept = up ? Math.min(cents((profit * sh.keep) / 100), Math.max(0, up - sh.pot)) : 0; sh.pot = cents(sh.pot + kept); share = Math.floor(((profit - kept) / SLICES) * 100) / 100; } else sh.pot = Math.max(0, cents(sh.pot + profit));
      for (const k in sh.slices) { const r = this.people[k]; const pay = cents(share * sh.slices[k]); if (!r || pay <= 0) continue; (paid[k] ||= []).push({ id, slices: sh.slices[k], pay }); }
      this.fund = cents(this.fund + share * (SLICES - sold(sh)));
      sh.last = { price: sh.price, sold: sh.sold, sales: sh.sales, supplies: sh.supplies, wage, shifts: sh.wages, rent: BIZ[id].rent, profit, kept, share, weather: this.weather }; sh.tries = [...sh.tries, { p: sh.price, profit, w: this.weather }].slice(-12);
      sh.sold = sh.sales = sh.supplies = sh.wages = 0; sh.staffed = false; if (sh.help) { sh.help.left = sh.help.n; sh.help.kept = {}; } if (sh.buzz && --sh.buzz.days <= 0) sh.buzz = null;
      if (up && sh.pot >= up) { sh.pot = cents(sh.pot - up); sh.level++; this.news('up', `The ${BIZ[id].name} saved up and grew to level ${sh.level}`); }
      if (!sh.broken && Math.random() < (perks.includes('handy') ? 0.06 : 0.12)) sh.broken = true;
    }
    return paid;
  }
  checkProjects() {
    for (const id in PROJECTS) { const p = this.projects[id]; if (!p.built && p.raised + 0.001 >= PROJECTS[id].cost) { p.built = true; this.news('flag', `The city built the ${PROJECTS[id].name.replace(/^The /, '')}. Every shop gets more customers!`); this.all({ t: 'built', id }); } }
  }
  rollDay() {
    const paid = this.closeShops(); const last = this.day;
    // What the unsold slices earned goes into the next city project.
    const next = Object.keys(PROJECTS).find((id) => !this.projects[id].built); if (next && this.fund >= 1) { const give = Math.min(this.fund, PROJECTS[next].cost - this.projects[next].raised); this.projects[next].raised = cents(this.projects[next].raised + give); this.fund = cents(this.fund - give); this.checkProjects(); }
    this.moveMarket();
    for (const id in this.people) {
      const r = this.people[id]; const mine = paid[id] || []; const total = cents(mine.reduce((a, p) => a + p.pay, 0));
      if (!this.on.has(id)) { if (total > 0) { const a = r.s.away || { days: 0, amount: 0 }; if (a.days < AWAY_DAYS) r.s.away = { days: a.days + 1, amount: cents(a.amount + total) }; } continue; }
      if (total > 0) { r.earn(total, 'shops'); r.learn('profit'); }
      const st = r.settle(); st.shops = mine; r.tmp.job = r.tmp.job || null;
    }
    this.day++; this.shifts = this.shifts.filter((x) => this.day - x.day < 3); this.minute = DAY_START; this.weather = Math.random() < 0.85 ? this.forecast : this.rollWeather(); this.forecast = this.rollWeather(); if (this.day % 3 === 0) this.trend = pick(PAINTS.filter((p) => p.id !== this.trend)).id;
    const w = weekOf(this.now());
    if (w !== this.week) { this.week = w; const top = this.folk().sort((a, b) => b.s.week - a.s.week)[0]; if (top?.s.week > 0) { top.s.wins = (top.s.wins || 0) + 1; this.news('trophy', `${top.s.player.name} earned the most last week: ${fmt(top.s.week)}`, top.id); } for (const id in this.people) this.people[id].s.week = 0; }
    for (const id in this.people) { const r = this.people[id]; r.link(); if (this.on.has(id)) r.morning(); } for (const p of PARTS) p.day?.(this);
    for (const id of this.on.keys()) { const r = this.people[id]; this.send(id, { t: 'day', day: last, statement: r.s.statement }); this.push(r); }
    this.fresh.city = this.fresh.people = this.dirty = true;
  }
  rollWeather() { const t = Object.values(WEATHER).reduce((a, w) => a + w.w, 0); let r = Math.random() * t; for (const k in WEATHER) { r -= WEATHER[k].w; if (r <= 0) return k; } return 'sunny'; }

  // ---- the market. Prices wander but are pulled back towards a fair value, so no company grows forever. ----
  newMarket() { const m = { p: { fund: [30] }, news: null }; for (const id of STOCK_ORDER) if (id !== 'fund') m.p[id] = [cents(BASE[id] * rand(0.8, 1.2))]; this.market = m; for (let i = 0; i < 12; i++) this.stepMarket(m); m.news = this.makeNews(); return m; }
  stepMarket(m) {
    let sum = 0; let k = 0;
    for (const id of STOCK_ORDER) {
      if (id === 'fund') continue; const h = m.p[id]; const at = h[h.length - 1]; let r = STOCKS[id].vol * gauss() - 0.09 * Math.log(at / BASE[id]) + 0.004;
      if (m.news?.id === id) r += (Math.random() < 0.72 ? 1 : -0.6) * (m.news.good ? 1 : -1) * STOCKS[id].vol * 1.1;
      r = Math.max(-0.32, Math.min(0.34, r)); h.push(Math.max(1, cents(at * (1 + r)))); if (h.length > 24) h.shift(); sum += h[h.length - 1] / BASE[id]; k++;
    }
    m.p.fund.push(cents((sum / k) * 30)); if (m.p.fund.length > 24) m.p.fund.shift();
  }
  makeNews() { if (Math.random() < 0.3) return null; const id = pick(STOCK_ORDER.filter((x) => x !== 'fund')); const good = Math.random() < 0.55; return { id, good, text: good ? STOCKS[id].up : STOCKS[id].down }; }
  moveMarket() { this.stepMarket(this.market); this.market.news = this.makeNews(); }

  // ---- the heartbeat. The city only moves while someone is in it. ----
  tick(dt) {
    if (!this.on.size) { if (this.live) this.endLive(true); this.nextLive = Math.max(this.nextLive, 45); return; }
    const min = this.rules.pause ? 0 : dt * MINUTE_RATE; this.minute += min; this.trade(min);
    if (this.minute >= DAY_END) this.rollDay();
    if (this.live) this.stepLive(); else if (this.events && this.rules.rain) { this.nextLive -= dt; if (this.nextLive <= 0) this.startLive(); }
    for (const t of this.trades.values()) if (t.state === 'ask' && this.now() > t.until) this.endTrade(t, 'No answer');
    for (const p of PARTS) p.tick?.(this, dt);
    this.beat += dt;
    if (this.beat >= 2) { this.beat = 0; const shops = {}; for (const id of BIZ_ORDER) { const sh = this.shops[id]; if (sh.open) shops[id] = [sh.sold, sh.sales, sh.supplies]; } this.all({ t: 'clock', minute: this.minute, shops, sales: this.sales }); this.sales = {}; }
    this.flush();
  }
  flush() {
    if (this.fresh.city) { this.fresh.city = false; this.all({ t: 'city', city: this.view() }); }
    if (this.fresh.people) { this.fresh.people = false; this.all({ t: 'people', people: this.folk().map((r) => this.profile(r)) }); }
    for (const p of PARTS) if (p.feed && this.fresh[p.name]) { this.fresh[p.name] = false; this.all({ t: 'part', name: p.name, data: p.feed(this) }); }
  }
  // Where everybody is, sent ten times a second but only for people who moved.
  positions() { const list = []; for (const [id, o] of this.on) if (o.moved) { o.moved = false; list.push(this.where(id, o)); } return list; }
  // One person's place. The height is only there while they are in the air.
  where(id, { pos: p }) { return [id, p.x, p.z, p.f, p.v, p.m, ...(p.y === null || p.y === undefined ? [] : [p.y])]; }
  move(id, p) {
    const o = this.on.get(id); if (!o || !Array.isArray(p)) return; const n = p.map(Number); const from = o.pos; if (n.length < 5 || n.some((v) => !Number.isFinite(v))) return; const r2 = (v) => Math.round(v * 100) / 100;
    o.pos = { x: r2(Math.max(-165, Math.min(165, n[0]))), z: r2(Math.max(-130, Math.min(175, n[1]))), f: r2(n[2] % 6.2832), v: r2(Math.max(0, Math.min(30, n[3]))), m: Math.max(0, Math.min(3, Math.round(n[4]))), y: n.length > 6 ? r2(Math.max(0, Math.min(SKY, n[6]))) : null }; o.moved = true; o.busy = n[5] === 1 || n[5] === 2; o.away = n[5] === 2; // 2 is a game that is not on the screen
    // Walking your pet counts once a day, after about a block and a half. Jumps such as the bus do not count.
    const r = this.people[id]; const pal = r.s.pal && r.s.pals.find((x) => x.uid === r.s.pal); if (pal && pal.did.walk !== this.day && !this.flights.has(id)) { const step = Math.hypot(o.pos.x - from.x, o.pos.z - from.z); if (step < 3) o.far = (o.far || 0) + step; if (o.far > 120) { o.far = 0; r.link(); const x = r.care(pal.uid, 'walk'); if (x) { this.send(id, { t: 'fx', type: 'walked', data: { name: pal.name } }); this.grew(r, pal, x); this.push(r); this.dirty = true; } } }
    for (const p of MOVERS) p.moved(this, id);
  }

  // ---- things happening for everyone at once ----
  startLive(kind) {
    const list = ['rain', 'race']; kind ||= list[this.liveCount++ % 2]; const t = this.now(); const on = [...this.on.keys()].map((id) => this.people[id]); if (!on.length) return;
    if (kind === 'rain') {
      const zone = [[-55, 60, -4.2, 4.2], [-55, 60, 6, 8], [-9, 9, 22.5, 27]]; const share = Object.values(this.projects).every((p) => p.built) ? Math.floor(this.fund / 40) : 0; if (share) this.fund = cents(this.fund - share * 40);
      const coins = Array.from({ length: 40 }, (_, i) => { const z = zone[i % 4 === 3 ? 2 : i % 2]; return [Math.round(rand(z[0], z[1]) * 10) / 10, Math.round(rand(z[2], z[3]) * 10) / 10, i % 10 === 0 ? 1 : 0]; });
      this.live = { kind, start: t + 5000, end: t + 50000, coins, taken: {}, got: {}, share };
    } else if (kind === 'auction') {
      const who = pick(on); const type = pick(who.unlockedItems().slice(-3)); const u = Math.random(); const finish = u < 0.62 ? 'gold' : u < 0.92 ? 'crystal' : 'galaxy'; const value = nice(ITEMS[type].value * 1.12 * 1.2 * FINISH[finish].x);
      this.live = { kind, start: t, end: t + 45000, lot: { type, finish }, value, bid: nice(value * 0.25), top: null, topName: null, limit: value * rand(0.3, 0.75), rival: t + rand(6000, 12000), bids: 0 };
    } else {
      const pts = [[0, 7.2]]; const pool = [...GATES].sort(() => Math.random() - 0.5); for (const g of pool) { const a = pts[pts.length - 1]; const d = Math.hypot(a[0] - g[0], a[1] - g[1]); if (pts.length < 6 && d > 14 && d < 48) pts.push(g); }
      this.live = { kind, start: t + 15000, end: t + 100000, gates: pts, at: {}, times: {}, done: [] };
    }
    this.all({ t: 'live', live: this.liveView() });
  }
  // Times are sent as seconds from now, because the clock on every device is a little different.
  liveView() { const l = this.live; if (!l) return null; const t = this.now(); const { limit, rival, times, taken, ...rest } = l; return { ...rest, taken: taken && Object.keys(taken).map(Number), start: (l.start - t) / 1000, end: (l.end - t) / 1000 }; }
  stepLive() {
    const l = this.live; const t = this.now();
    if (l.kind === 'auction' && t > l.rival && t < l.end - 1500) { l.rival = t + rand(2500, 6000); const b = this.nextBid(); if (l.top !== 'npc' && b <= l.limit) this.placeBid('npc', 'Ms. Okoye', b); }
    const over = t >= l.end || (l.kind === 'rain' && Object.keys(l.taken).length >= l.coins.length) || (l.kind === 'race' && l.done.length && t > l.start && [...this.on.keys()].every((id) => !l.at[id] || l.done.includes(id)) && t > (l.last || 0) + 4000);
    if (over) this.endLive();
  }
  nextBid() { const l = this.live; return l.top ? Math.max(l.bid + 1, nice(l.bid * 1.1)) : l.bid; }
  placeBid(id, name, bid) {
    const l = this.live; this.refund(); l.bid = bid; l.top = id; l.topName = name; l.bids++; const t = this.now(); if (l.end - t < 8000) l.end = t + 8000; if (id !== 'npc') l.rival = Math.max(l.rival, t + rand(2000, 4500)); this.all({ t: 'live', live: this.liveView() });
  }
  refund() { const l = this.live; const r = l.top && this.people[l.top]; if (r) { r.put(l.bid); r.s.hold = Math.max(0, cents(r.s.hold - l.bid)); this.push(r); } }
  endLive(quiet) {
    const l = this.live; this.live = null; this.nextLive = rand(280, 400); this.dirty = true; const name = (id) => this.people[id]?.s.player.name; let win = null;
    if (l.kind === 'auction') {
      const r = l.top && this.people[l.top];
      if (r) { r.s.hold = Math.max(0, cents(r.s.hold - l.bid)); r.book('out', 'stall', l.bid); const it = this.rare(l.lot.type, l.lot.finish, l.bid); this.hand(r, { ...emptyOffer(), items: [it] }, 'The auction house', 'Your shelf was full, so we kept it safe for you.', l.bid); r.learn('limit'); r.changed(); this.push(r); win = r.id; this.news('star', `${name(r.id)} won a ${itemName(it).toLowerCase()} for ${fmt(l.bid)}`, r.id); } else if (l.top === 'npc' && !quiet) this.news('star', `Ms. Okoye took the ${FINISH[l.lot.finish].name.toLowerCase()} ${ITEMS[l.lot.type].name.toLowerCase()} for ${fmt(l.bid)}`);
    } else if (l.kind === 'rain') { const best = Object.entries(l.got).sort((a, b) => b[1].n - a[1].n)[0]; if (best && !quiet) { win = best[0]; this.news('coin', `${name(best[0])} caught the most coins: ${best[1].n}`, best[0]); } } else if (l.done.length && !quiet) { [win] = l.done; this.news('trophy', `${name(win)} won the street race`, win); }
    this.all({ t: 'live', live: null, was: { kind: l.kind, win, got: l.got, done: l.done?.map((id) => ({ id, name: name(id) })), lot: l.lot, bid: l.bid, topName: l.topName } }); this.fresh.people = true;
  }
  rare(type, finish, paid = 0) { const k = `${finish}-${type}`; this.serial[k] = (this.serial[k] || 0) + 1; return { uid: this.nextId++ * 1e7 + 5e6, type, cond: 'solid', paid, stars: 3, paint: 'gold', finish, no: this.serial[k] }; }

  // A shift somebody took but never finished goes back on the sign.
  dropShift(r) { const j = r.tmp.job; if (j?.hire && j.day === this.day) { const h = this.shops[j.id].help; if (h) { h.left = Math.min(h.n, h.left + 1); this.fresh.city = true; } } r.tmp.job = null; }

  grew(r, p, x) { if (x.hatched) { const f = PETS[p.kind]; this.send(r.id, { t: 'fx', type: 'hatched', data: { name: p.name, kind: p.kind, value: petValue(p) } }); this.news('paw', `${r.s.player.name}'s egg opened: ${f.rarity === 'uncommon' ? 'an' : 'a'} ${f.rarity} ${f.kind.toLowerCase()}!`, r.id); this.fresh.people = true; return; } if (!x.stage) return; this.send(r.id, { t: 'fx', type: 'grown', data: { name: p.name, stage: x.stage, value: petValue(p) } }); if (x.stage === 3) this.news('paw', `${r.s.player.name} raised ${p.name} into a star pet`, r.id); this.fresh.people = true; }

  // ---- trading ----
  tradeOf(id) { for (const t of this.trades.values()) if (t.a === id || t.b === id) return t; return null; }
  describe(r, o) { return { ...o, things: o.items.map((u) => r.s.shelf.find((i) => i.uid === u)).filter(Boolean).map((it) => ({ ...it, v: thingValue(it) })), pals: o.pets.map((u) => r.s.pals.find((p) => p.uid === u)).filter(Boolean), value: offerValue(r, o) }; }
  sendTrade(t) {
    for (const [me, you] of [[t.a, t.b], [t.b, t.a]]) this.send(me, { t: 'trade', trade: { id: t.id, state: t.state, asked: t.a === me, with: you, name: this.people[you].s.player.name, ver: t.ver, mine: this.describe(this.people[me], t.offer[me]), theirs: this.describe(this.people[you], t.offer[you]), okMine: t.ok[me], okTheirs: t.ok[you], wait: Math.max(0, t.lock - this.now()) / 1000 } });
  }
  endTrade(t, why, done = false) { this.trades.delete(t.id); for (const id of [t.a, t.b]) this.send(id, { t: 'trade', trade: null, why, done }); }
  take(r, o, cat) {
    const s = r.s; const goods = { cash: o.cash, items: [], slices: { ...o.slices }, style: [...o.style], fur: [...o.fur], rides: [...o.rides], pets: s.pals.filter((p) => o.pets.includes(p.uid)) }; s.pals = s.pals.filter((p) => !o.pets.includes(p.uid)); r.syncPets(); s.rides = s.rides.filter((x) => !o.rides.includes(x)); if (o.rides.includes(s.ride)) s.ride = null; if (o.cash) { s.cash = cents(s.cash - o.cash); r.book('out', cat, o.cash); }
    for (const u of o.items) goods.items.push(s.shelf.splice(s.shelf.findIndex((i) => i.uid === u), 1)[0]);
    for (const id in o.slices) { const sl = this.shops[id].slices; sl[r.id] -= o.slices[id]; if (!sl[r.id]) delete sl[r.id]; }
    for (const id of o.style) { s.style.splice(s.style.indexOf(id), 1); if (s.wear[STYLE[id].slot] === id) delete s.wear[STYLE[id].slot]; } for (const id of o.fur) s.home.store.splice(s.home.store.indexOf(id), 1); return goods;
  }
  give(r, g, cat, free) {
    const s = r.s; if (g.cash) { s.cash = cents(s.cash + g.cash); r.book('in', cat, g.cash); } for (const it of g.items) { if (it.stars) it.paid = free ? 0 : r.itemWorth(it); s.shelf.push(it); }
    for (const id in g.slices || {}) this.shops[id].slices[r.id] = (this.shops[id].slices[r.id] || 0) + g.slices[id]; s.style.push(...g.style); s.home.store.push(...g.fur); s.rides.push(...(g.rides || [])); s.pals.push(...(g.pets || [])); r.syncPets();
  }

  // Hands somebody their things. What does not fit waits for them as a present, so nothing is ever lost.
  hand(r, goods, name, note, paid) { if (!cannotTake(r, emptyOffer(), { ...emptyOffer(), ...goods })) { this.give(r, goods, 'stall', false); if (paid !== undefined && goods.items.length === 1) goods.items[0].paid = paid; return true; } this.gifts.push({ id: `g${this.nextId++}`, to: r.id, from: null, name, note, goods, at: this.now() }); return false; }

  // ---- everything a person can ask the city to do ----
  act(id, name, args) {
    const r = this.people[id]; if (!r || r.out || !has(ACTIONS, name)) return no('Unknown action'); if (!Array.isArray(args) || args.length > 8) args = [];
    const shut = gate(this, r, name, args); if (shut) return no(shut); tidyWords(this, r, name, args); r.link(); const out = ACTIONS[name](this, r, ...args) ?? {};
    for (const d of r.checkSteps()) this.send(id, { t: 'fx', type: 'step', data: d });
    const up = this.climbed(r); this.dirty = true; if (up || !QUIET.has(name)) { this.push(r); this.fresh.people = true; } return out;
  }
}

const palOf = (r) => { const p = r.s.pals.find((x) => x.uid === r.s.pal); return p ? petStage(p) : 0; };
const OUT = 'You were removed from this city.'; const CLOSED = 'The city is closed for a break. Try again later.';
export const minutes = (ms) => { const m = Math.max(1, Math.ceil(ms / 6e4)); return m < 100 ? `${m} minute${m === 1 ? '' : 's'}` : m < 2880 ? `${Math.round(m / 60)} hours` : `${Math.round(m / 1440)} days`; };
const QUIET = new Set(['control', 'panel', 'say', 'emote', 'grab', 'gate', 'visit', 'moveCode', 'tradeSet', 'tradeAsk', 'tradeAnswer', 'tradeCancel', 'home']);
const item = (r, uid) => r.s.shelf.find((i) => i.uid === uid);
const mustBoss = (c, r, id) => has(BIZ, id) && c.shops[id].open && c.boss(id)?.id === r.id;

const ACTIONS = {
  // buying, fixing and selling
  scrap(c, r) { r.ensureAffordable(); },
  buyOffer(c, r, uid) { const it = r.buyOffer(uid); return it ? { it } : no(r.s.shelf.length >= r.shelfMax() ? 'Your shelf is full.' : 'The scrapyard only takes cash, and you do not carry enough.'); },
  finishFix(c, r, uid, stars, paint) {
    const it = item(r, uid); const t = c.now(); if (!it || it.stars || !paintOk(paint)) return no('That is not on your shelf.'); if (t - (r.tmp.fixed || 0) < 4000) return no('Slow down a little.'); r.tmp.fixed = t;
    const n = Math.max(1, Math.min(3, Math.round(Number(stars)) || 1)); r.finishFix(uid, n, paint); it.by = r.s.player.name; if (n === 3) r.s.stars3++;
    let lucky = false; if (n === 3 && Math.random() < 0.04) { const k = `gold-${it.type}`; c.serial[k] = (c.serial[k] || 0) + 1; it.finish = 'gold'; it.no = c.serial[k]; lucky = true; c.news('star', `${r.s.player.name} fixed something so well it turned out golden!`, r.id); } return { it, lucky };
  },
  buyer(c, r, uid) { const it = item(r, uid); if (!it?.stars) return no('Fix it first.'); const t = c.now(); const b = r.tmp.buyer; if (b?.uid === uid && t < b.next) return { buyer: b.buyer, wait: (b.next - t) / 1000 }; const buyer = r.buyer(it); r.tmp.buyer = { uid, buyer, next: t + 4000 }; return { buyer }; },
  haggle(c, r, uid) { const it = item(r, uid); const b = r.tmp.buyer; if (!it || b?.uid !== uid || b.buyer.haggled) return no('They will not go any higher.'); const was = b.buyer.name; if (r.haggle(it, b.buyer)) return { ok: true, buyer: b.buyer }; const buyer = r.buyer(it); r.tmp.buyer = { uid, buyer, next: c.now() + 4000 }; return { ok: false, was, buyer }; },
  sell(c, r, uid) { const b = r.tmp.buyer; if (b?.uid !== uid || !item(r, uid)) return no('They have gone.'); r.tmp.buyer = null; const x = r.sell(uid, b.buyer.offer); return { ...x, price: b.buyer.offer }; },
  order(c, r, uid) { const x = r.fillOrder(uid); return x ? { ...x, price: x.order.pay } : no('Nothing on your shelf matches that order.'); },
  buyRide(c, r, id) { return has(RIDES, id) && !RIDES[id].tix && !RIDES[id].sea && !r.s.rides.includes(id) && r.buyRide(id) ? {} : no('Not enough money yet.'); },
  ride(c, r, id) { r.s.ride = id && r.s.rides.includes(id) && !RIDES[id].sea ? id : null; },
  // bank
  borrow(c, r, n) { return { got: r.borrow(amt(n)) }; },
  repay(c, r, n) { return { got: r.repay(amt(n)) }; },
  buyStock(c, r, id, n) { return has(STOCKS, id) && amt(n) && r.buyStock(id, amt(n)) ? {} : no('That did not go through.'); },
  sellStock(c, r, id, part) { return (has(r.s.market.own, id) && r.sellStock(id, part === 0.5 ? 0.5 : 1)) || no('You do not own any.'); },
  // levels, jobs
  perk(c, r, id) { return has(PERKS, id) && r.perkChoices().includes(id) && r.takePerk(id) ? {} : no('You cannot pick that one now.'); },
  startJob(c, r, id) {
    if (RUSH[id] ? !(has(RUSH, id) && c.shops[id].open) : !(has(JOBS, id) && r.jobOpen(id))) return no('That job is not open yet.'); const b = r.jobBlocked(id); if (b) return no(b); c.dropShift(r); let hire = null;
    if (RUSH[id]) { const sh = c.shops[id]; const boss = c.boss(id); if (boss?.id !== r.id) { if (!boss || !sh.help) return no('Nobody is hiring here right now.'); if (sh.help.kept[r.id]) delete sh.help.kept[r.id]; else if (sh.help.left < 1) return no('All of today\'s shifts here are taken.'); else sh.help.left--; hire = { boss: boss.id, wage: sh.help.wage }; c.fresh.city = true; } }
    r.tmp.job = { id, at: c.now(), hire, day: c.day };
  },
  finishJob(c, r, id, res) {
    const j = r.tmp.job; r.tmp.job = null; if (!j || j.id !== id || !res || typeof res !== 'object') return no('That job was already handed in.'); if (c.now() - j.at < 5000 || r.jobBlocked(id)) { r.tmp.job = j; c.dropShift(r); return no('That was too quick to count.'); }
    const p = sanePayout(r, id, res); const known = r.s.lessons.length; for (const k in p.counts) r.count(k, p.counts[k], true); for (const f of p.fish) r.catchFish(f); for (const m of p.murals) r.addMural(m);
    // Hired help is paid by the shop, more for better work. The city adds a little for newcomers.
    const fresh = r.s.level < NEW_LEVEL; const base = j.hire ? Math.round(j.hire.wage * (p.q < 0.05 ? 0 : 0.25 + p.q)) : 0; if (j.hire) { p.money = Math.round(base * (fresh ? NEW_BONUS : 1)); p.bonus = 0; }
    const out = r.finishJob(id, p.q, { money: p.money, bonus: p.bonus, score: p.score });
    if (j.hire) { const sh = c.shops[id]; const boss = c.people[j.hire.boss]; sh.wages = cents(sh.wages + base * (fresh ? 1 - NEW_HELP : 1)); if (out.stars) sh.staffed = true; r.s.work.shifts++; c.fresh.city = true; if (boss) { /* the boss may have been removed from the city during the shift */ out.boss = boss.s.player.name; c.shifts.push({ id: `w${c.nextId++}`, shop: id, boss: boss.id, by: r.id, name: r.s.player.name, stars: out.stars, wage: j.hire.wage, day: c.day }); if (c.shifts.length > 200) c.shifts.shift(); if (fresh) boss.gainXp(12); c.send(boss.id, { t: 'fx', type: 'shift', data: { name: r.s.player.name, shop: id, stars: out.stars } }); c.push(boss); } } r.s.effects = []; out.lesson = r.s.lessons[known];
    if (RUSH[id] && out.stars > 0) { const sh = c.shops[id]; sh.buzz = { x: Math.max(1 + out.stars * 0.1, sh.buzz?.x || 1), days: 2, by: r.s.player.name }; c.fresh.city = true; } return out;
  },
  // shops
  buySlice(c, r, id, n) {
    if (!has(BIZ, id)) return no('No such shop.'); const sh = c.shops[id]; const mine = sh.slices[r.id] || 0; n = Math.floor(Number(n)) || 0; const left = SLICES - sold(sh); if (n < 1 || n > left) return no('There are not that many slices left.'); if (mine + n > MAX_SLICES) return no(`Nobody can own more than ${MAX_SLICES} slices of one shop.`);
    if (!r.spend(slicePrice(id, sh) * n, 'invest')) return no('Not enough money yet.'); const boss = c.boss(id)?.id; const before = sold(sh); sh.slices[r.id] = mine + n; r.s.stats.slices += n; r.learn('invest'); const nb = c.boss(id)?.id;
    if (before < NEED_SLICES && sold(sh) >= NEED_SLICES && !sh.open) c.news('wrench', `Enough slices of the ${BIZ[id].name} are sold. Come and help fix it up!`); if (nb !== boss) c.news('flag', `${r.s.player.name} is the boss of the ${BIZ[id].name}`, r.id); c.fresh.city = true; return { boss: nb === r.id };
  },
  sellSlice(c, r, id, n) { if (!has(BIZ, id)) return no('No such shop.'); const sh = c.shops[id]; n = Math.floor(Number(n)) || 0; if (n < 1 || n > (sh.slices[r.id] || 0)) return no('You do not own that many.'); const got = cents(slicePrice(id, sh) * SELL_BACK * n); sh.slices[r.id] -= n; if (!sh.slices[r.id]) delete sh.slices[r.id]; r.put(got); r.changed(); c.boss(id); c.fresh.city = true; return { got }; },
  fixShop(c, r, id) {
    if (!has(BIZ, id)) return no('No such shop.'); const sh = c.shops[id]; const t = c.now(); if (t - (r.tmp.hammer || 0) < 700) return no('Slow down a little.'); r.tmp.hammer = t;
    if (sh.open && sh.broken) { sh.broken = false; const cost = repairCost(id, c.perksOf(id)); sh.supplies = cents(sh.supplies + cost); r.gainXp(12); const tip = nice(Math.max(2, cost * 0.25)); r.earn(tip, 'tipped'); c.fresh.city = true; if (c.boss(id)?.id !== r.id) c.news('wrench', `${r.s.player.name} fixed the ${BIZ[id].name}`, r.id); return { tip }; }
    if (sh.open) return no('It is already open.'); if (sold(sh) < NEED_SLICES) return no(`${NEED_SLICES - sold(sh)} more slices have to be sold first.`); sh.fixed++; r.gainXp(10); c.fresh.city = true;
    if (sh.fixed >= 4) { sh.open = true; c.news('flag', `The ${BIZ[id].name} is open!`); c.all({ t: 'opened', id }); } return { fixed: sh.fixed };
  },
  setPrice(c, r, id, p) { if (!mustBoss(c, r, id)) return no('Only the boss sets the price.'); const d = BIZ[id]; const n = Number(p); if (!Number.isFinite(n)) return no('That is not a price.'); c.shops[id].price = Math.max(d.step, Math.min(topPrice(id, c.shops[id]), Math.round(n / d.step) * d.step)); if (c.shops[id].last) r.learn('price'); c.fresh.city = true; },
  setManager(c, r, id, on) { if (!mustBoss(c, r, id)) return no('Only the boss can do that.'); c.shops[id].manager = !!on; if (on) r.learn('delegate'); c.fresh.city = true; },
  // hiring other people
  setHelp(c, r, id, wage, n) { if (!mustBoss(c, r, id)) return no('Only the boss can do that.'); const sh = c.shops[id]; const w = wageChoices(id)[wage]; if (!w) { sh.help = null; c.fresh.city = true; return {}; } n = Math.max(1, Math.min(SHIFTS_MAX, Math.round(Number(n)) || 1)); const used = sh.help ? sh.help.n - sh.help.left : 0; const was = sh.help; sh.help = { wage: w, n, left: Math.max(0, n - used), i: wage, kept: was?.kept || {} }; c.fresh.city = true; if (!was) c.news('job', `${r.s.player.name} is hiring at the ${BIZ[id].name}, ${fmt(w)} a shift`, r.id); return {}; },
  invite(c, r, id, who) { if (!mustBoss(c, r, id) || !c.shops[id].help) return no('Put up a help wanted sign first.'); const o = has(c.people, who) && c.people[who]; if (!o || o === r || !c.on.has(who)) return no('They are not in the city right now.'); const t = c.now(); if (t - (r.tmp.invited || 0) < 8000) return no('One moment, you just asked someone.');
    // Being asked keeps one of today's shifts for you.
    const h = c.shops[id].help; if (!has(h.kept, who)) { if (h.left < 1) return no('All of today\'s shifts are taken. Allow more, or ask tomorrow.'); h.left--; h.kept[who] = true; c.fresh.city = true; } r.tmp.invited = t; c.send(who, { t: 'fx', type: 'invited', data: { name: r.s.player.name, shop: id, wage: c.shops[id].help.wage } }); return {}; },
  askWork(c, r, id) { const boss = has(BIZ, id) && c.shops[id].open && c.boss(id); if (!boss || boss === r) return no('There is no boss to ask.'); if (!c.on.has(boss.id)) return no(`${boss.s.player.name} is not in the city right now.`); const t = c.now(); if (t - (r.tmp.asked || 0) < 20000) return no('You just asked. Give them a moment.'); r.tmp.asked = t; c.send(boss.id, { t: 'fx', type: 'wantwork', data: { name: r.s.player.name, shop: id } }); return { name: boss.s.player.name }; },
  // The boss says how it went. A good word comes with a tip out of the boss's own pocket.
  rate(c, r, id, i) { const k = c.shifts.findIndex((x) => x.id === id && x.boss === r.id); const x = c.shifts[k]; if (!x || ![0, 1, 2].includes(i)) return no('That shift was already rated.'); const o = c.people[x.by]; const tip = tipFor(x.wage, i); if (tip && !r.spend(tip, 'tips')) return no('Tips are paid in cash, and you do not carry enough.'); c.shifts.splice(k, 1); o.link(); if (tip) o.earn(tip, 'tipped'); if (i === 2) o.s.work.great++; c.note({ kind: 'tip', from: r.id, to: o.id, value: tip }); c.send(o.id, { t: 'fx', type: 'rated', data: { name: r.s.player.name, i, tip, shop: x.shop } }); c.push(o); return { tip }; },
  setKeep(c, r, id, n) { if (!mustBoss(c, r, id)) return no('Only the boss can do that.'); c.shops[id].keep = [0, 20, 50].includes(n) ? n : 20; c.fresh.city = true; },
  chip(c, r, id, n) {
    if (!has(PROJECTS, id)) return no('No such project.'); const p = c.projects[id]; const late = p.built; if (late && helped(r, id)) return no('You already helped with this one.');
    // Whoever comes late can still help. That money looks after the place and goes back to the city.
    n = Math.min(amt(n), late ? cents(helpFor(id) - (p.by[r.id] || 0)) : cents(PROJECTS[id].cost - p.raised), r.own()); if (n < (late ? 0.01 : 1)) return no('Not enough money of your own.'); r.spend(n, 'city'); if (late) c.fund = cents(c.fund + n); else p.raised = cents(p.raised + n); p.by[r.id] = cents((p.by[r.id] || 0) + n); r.s.given += n; r.gainXp(Math.min(60, 5 + Math.round((n / PROJECTS[id].cost) * 80))); r.learn('city'); c.checkProjects(); c.fresh.city = true; return { n, built: p.built };
  },
  // looks, pets, home
  buyStyle(c, r, id) { return has(STYLE, id) && !STYLE[id].tix && !STYLE[id].chest && r.buyStyle(id) ? (r.learn('want'), {}) : no('Not enough money yet.'); },
  wear(c, r, id) { if (!has(STYLE, id) || !r.s.style.includes(id)) return no('You do not own that.'); const { slot } = STYLE[id]; if (r.s.wear[slot] === id) delete r.s.wear[slot]; else r.s.wear[slot] = id; },
  // What the Admin button in the game shows and does. A role decides what is allowed, see control.js.
  control(c, r, name, ...args) { return control(c, roleOf(c, r), name, args); },
  panel(c, r, page, arg) { return view(c, roleOf(c, r), page, arg); },
  adopt(c, r, id) { if (!has(PETS, id) || !forSale(id, c.now())) return no('That pet is not for sale right now.'); if (r.s.pals.length >= PET_MAX) return no(`You can look after ${PET_MAX} pets at once.`); const p = r.adopt(id); return p ? { pet: p } : no('Not enough money yet.'); },
  pet(c, r, uid) { r.s.pal = r.s.pals.some((p) => p.uid === uid) ? uid : null; r.syncPets(); },
  care(c, r, uid, what) { const p = r.s.pals.find((x) => x.uid === uid); if (!p) return no('That is not your pet.'); if (what !== 'feed' && what !== 'play') return no('Take it for a walk outside.'); if (p.did[what] === c.day) return no('Once a day is enough.'); const x = r.care(uid, what); if (!x) return no('Not enough money yet.'); c.grew(r, p, x); return {}; },
  namePet(c, r, uid, name) { const p = r.s.pals.find((x) => x.uid === uid); const n = saneText(name, 12); if (!p || isEgg(p.kind)) return no('That is not your pet.'); if (n.length < 2) return no('Pick a name with at least 2 letters.'); p.name = n; },
  buyFur(c, r, id) { return has(FURNITURE, id) && FURNITURE[id].cost && !FURNITURE[id].gift && !FURNITURE[id].tix && !FURNITURE[id].chest && r.buyFurniture(id) ? {} : no('Not enough money yet.'); },
  sellFur(c, r, id) { return has(FURNITURE, id) && FURNITURE[id].cost ? { got: r.sellFurniture(id) } : no('Nobody wants to buy that.'); },
  home(c, r, h) { const ok = saneHome(r, h); if (!ok) return { home: r.s.home, bad: true }; r.changed(); return {}; },
  visit(c, r, id) { const o = c.folkById(id); if (!o) return no('Nobody by that name lives here.'); const s = o.s; return { name: s.player.name, look: s.player.look, wear: s.wear, pet: s.pet, petStage: palOf(o), home: s.home, house: s.house, floors: s.floors, fish: s.fish, murals: s.murals, comfort: o.comfort() }; },
  // showing off
  showPut(c, r, uid) { const it = item(r, uid); if (!it?.stars) return no('Fix it first, then show it off.'); if (r.s.show.length >= SHOW_MAX) return no(`Your stand holds ${SHOW_MAX} things. Take one down first.`); r.s.shelf.splice(r.s.shelf.indexOf(it), 1); r.s.show.push(it); r.changed(); },
  showTake(c, r, uid) { const i = r.s.show.findIndex((x) => x.uid === uid); if (i < 0) return no('That is not on your stand.'); if (r.s.shelf.length >= r.shelfMax()) return no('Your shelf is full.'); r.s.shelf.push(r.s.show.splice(i, 1)[0]); r.changed(); },
  heart(c, r, id) { const o = c.folkById(id); if (!o || o === r) return no('You cannot give yourself a heart.'); if (r.hearted[id] === c.day) return no('You can give one heart a day to each person.'); r.hearted[id] = c.day; o.s.hearts++; c.send(id, { t: 'fx', type: 'heart', data: { name: r.s.player.name } }); c.push(o); return {}; },
  // the market stall
  list(c, r, raw, price) {
    const p = parcel(r, Number.isInteger(raw) ? { items: [raw] } : raw); if (p.err) return p; const max = STALL_MAX + (r.s.stand ? STAND_EXTRA : 0); if (c.stall.filter((x) => x.by === r.id).length >= max) return no(r.s.stand ? `You can have ${max} things for sale at once.` : `You can have ${max} things for sale at once. With your own stand at Market Square you can have more.`);
    const usual = p.o.items.reduce((a, u) => a + r.worth(item(r, u)), 0); const goods = c.take(r, p.o, 'stall'); delete goods.slices; const n = Math.max(1, Math.min(Math.round(Math.max(usual, goodsValue(goods)) * 4), Math.round(amt(price)))); c.stall.push({ id: `s${c.nextId++}`, by: r.id, name: r.s.player.name, goods, price: n }); r.changed(); c.fresh.city = true; c.news('coin', `${r.s.player.name} is selling ${inWords(goodsName(goods))} for ${fmt(n)}`, r.id); return { price: n };
  },
  unlist(c, r, id) { const i = c.stall.findIndex((x) => x.id === id && x.by === r.id); if (i < 0) return no('It is not there any more.'); const why = cannotTake(r, emptyOffer(), { ...emptyOffer(), ...c.stall[i].goods }); if (why) return no(`${why}.`); c.give(r, c.stall.splice(i, 1)[0].goods, 'stall', false); r.changed(); c.fresh.city = true; return {}; },
  buyListed(c, r, id) {
    const i = c.stall.findIndex((x) => x.id === id); const l = c.stall[i]; if (!l) return no('Someone was quicker. It is gone.'); if (l.by === r.id) return no('That one is yours.'); const why = cannotTake(r, emptyOffer(), { ...emptyOffer(), ...l.goods }); if (why) return no(`${why}.`); if (!r.spend(l.price, 'stall')) return no('The market only takes cash, and you do not carry enough.'); c.stall.splice(i, 1); const what = goodsName(l.goods); const o = c.people[l.by]; o.link(); o.earn(l.price, 'stall'); c.hand(r, l.goods, 'The market', '', l.price); r.changed(); c.note({ kind: 'stall', from: l.by, to: r.id, what, price: l.price }); c.send(l.by, { t: 'fx', type: 'soldListed', data: { name: r.s.player.name, what, price: l.price } }); c.push(o); c.fresh.city = true; return { what };
  },
  // gifts
  gift(c, r, id, raw, note) {
    const o = c.folkById(id); if (!o || o === r) return no('Pick someone to give it to.'); const offer = cleanOffer(r, raw); offer.slices = {}; if (!offerCount(offer)) return no('Put something in the box first.'); if (c.gifts.filter((g) => g.to === id).length >= 20) return no(`${o.s.player.name} has a pile of presents to open first.`);
    const value = offerValue(r, offer); const goods = c.take(r, offer, 'given'); delete goods.slices; c.gifts.push({ id: `g${c.nextId++}`, to: id, from: r.id, name: r.s.player.name, note: saneText(note, 80), goods, value, at: c.now() }); r.s.given += value; r.changed(); c.note({ kind: 'gift', from: r.id, to: id, value, cash: goods.cash, items: goods.items.map(itemName), style: goods.style, fur: goods.fur, rides: goods.rides, pets: goods.pets.map((p) => `${p.name} (${p.kind})`) });
    c.send(id, { t: 'fx', type: 'gift', data: { name: r.s.player.name } }); c.push(o); c.did(r, 'gift'); c.news('gift', `${r.s.player.name} sent ${o.s.player.name} a present`, r.id); return { value };
  },
  openGift(c, r, id) {
    const i = c.gifts.findIndex((g) => g.id === id && g.to === r.id); const g = c.gifts[i]; if (!g) return no('That present is gone.'); if (r.s.shelf.length + g.goods.items.length > r.shelfMax()) return no('Make some room on your shelf first.'); if (r.s.pals.length + (g.goods.pets || []).length > PET_MAX) return no(`There is a pet inside, and you already look after ${PET_MAX}.`);
    // A hat you already own turns into its shop price, so a present is never wasted.
    const twice = g.goods.style.filter((x) => r.s.style.includes(x)); const again = (g.goods.rides || []).filter((x) => r.s.rides.includes(x)); const goods = { ...g.goods, rides: (g.goods.rides || []).filter((x) => !again.includes(x)), style: g.goods.style.filter((x) => !twice.includes(x)), cash: g.goods.cash + twice.reduce((a, x) => a + STYLE[x].cost, 0) + again.reduce((a, x) => a + RIDES[x].cost, 0) }; twice.push(...again); c.gifts.splice(i, 1); c.give(r, goods, 'gifts', true); r.s.given -= g.value || 0; r.changed(); return { gift: { ...g, goods }, twice };
  },
  // trading, face to face
  tradeAsk(c, r, id) {
    const o = has(c.people, id) && c.people[id]; if (!o || o === r || !c.on.has(id)) return no('They are not in the city right now. You can still send a present.'); if (c.tradeOf(r.id)) return no('Finish your other trade first.'); if (c.tradeOf(id)) return no(`${o.s.player.name} is busy with another trade.`); const t = { id: `t${c.nextId++}`, a: r.id, b: id, state: 'ask', until: c.now() + 30000, ver: 0, lock: 0, offer: { [r.id]: emptyOffer(), [id]: emptyOffer() }, ok: {} }; c.trades.set(t.id, t); c.sendTrade(t);
  },
  tradeAnswer(c, r, id, yes) { const t = c.trades.get(id); if (!t || t.b !== r.id || t.state !== 'ask') return no('That trade is over.'); if (!yes) { c.endTrade(t, `${r.s.player.name} said not now`); return {}; } t.state = 'open'; c.sendTrade(t); return {}; },
  tradeSet(c, r, id, raw) { const t = c.trades.get(id); if (!t || t.state !== 'open' || !has(t.offer, r.id)) return no('That trade is over.'); t.offer[r.id] = cleanOffer(r, raw); t.ok = {}; t.ver++; t.lock = c.now() + 2000; c.sendTrade(t); return {}; },
  // Both people must accept the very same version. Any change takes both yeses away again.
  tradeOk(c, r, id, ver) {
    const t = c.trades.get(id); if (!t || t.state !== 'open' || !has(t.offer, r.id)) return no('That trade is over.'); if (ver !== t.ver || c.now() < t.lock - 60) return no('Something just changed. Look again before you say yes.'); const A = c.people[t.a]; const B = c.people[t.b]; A.link(); B.link();
    for (const x of [A, B]) { const now = cleanOffer(x, t.offer[x.id]); if (JSON.stringify(now) !== JSON.stringify(t.offer[x.id])) { t.offer[x.id] = now; t.ok = {}; t.ver++; t.lock = c.now() + 2000; c.sendTrade(t); return no(`${x.s.player.name} no longer has everything on the table.`); } }
    const a = t.offer[t.a]; const b = t.offer[t.b]; if (!offerCount(a) && !offerCount(b)) return no('Put something on the table first.'); const why = cannotTake(A, a, b) || cannotTake(B, b, a); if (why) return no(`${why}.`); t.ok[r.id] = true; if (!t.ok[t.a] || !t.ok[t.b]) { c.sendTrade(t); return {}; }
    const va = offerValue(A, a); const vb = offerValue(B, b); const ga = c.take(A, a, 'trades'); const gb = c.take(B, b, 'trades'); c.give(A, gb, 'trades', false); c.give(B, ga, 'trades', false); for (const x of [A, B]) { x.gainXp(10); x.changed(); } for (const s of BIZ_ORDER) c.boss(s);
    const brief = (g) => ({ cash: g.cash, items: g.items.map(itemName), slices: g.slices, style: g.style, fur: g.fur, rides: g.rides, pets: g.pets.map((p) => `${p.name} (${p.kind})`) }); c.note({ kind: 'trade', a: A.id, b: B.id, va, vb, gave: brief(ga), got: brief(gb) }); c.endTrade(t, 'Deal!', true); c.did(A, 'trade'); c.did(B, 'trade'); c.push(A); c.push(B); c.fresh.city = c.fresh.people = true; c.news('swap', `${A.s.player.name} and ${B.s.player.name} made a trade`, A.id); return { done: true };
  },
  tradeCancel(c, r, id) { const t = c.trades.get(id); if (t && (t.a === r.id || t.b === r.id)) c.endTrade(t, `${r.s.player.name} stopped the trade`); },
  // talking
  say(c, r, text) { const t = c.now(); const o = c.on.get(r.id); if (!o) return no('Not here.'); o.said = (o.said || []).filter((x) => t - x < 8000); if (o.said.length >= 5) return no('One moment, that is a lot of messages.'); const line = typeof text === 'number' ? PHRASES[text] : saneText(text, 120); if (!line) return no('Say something first.'); o.said.push(t); r.s.said++; const m = { id: r.id, name: r.s.player.name, text: line, at: t }; c.chat.push(m); if (c.chat.length > 40) c.chat.shift(); c.all({ t: 'say', ...m }); if (r.s.said === 1) c.push(r); return {}; },
  emote(c, r, e) { const t = c.now(); if (!has(EMOTES, e) || t - (r.tmp.emote || 0) < 900) return no('One moment.'); r.tmp.emote = t; r.s.said++; c.all({ t: 'emote', id: r.id, e }); if (r.s.said === 1) c.push(r); return {}; },
  // live events
  grab(c, r, i) {
    const l = c.live; if (l?.kind !== 'rain' || c.now() < l.start || !Number.isInteger(i) || !l.coins[i] || l.taken[i]) return no('Gone'); const [x, z, big] = l.coins[i]; if (!near(c, r, x, z, 5)) return no('Too far'); l.taken[i] = r.id; const pay = Math.max(1, Math.round(JOB_PAY[r.topRank()] * 0.07 * (big ? 5 : 1) * c.speeds.coins)) + l.share; const g = (l.got[r.id] ||= { n: 0, pay: 0 }); g.n += big ? 5 : 1; g.pay += pay; r.earn(pay, 'event'); c.all({ t: 'coin', i, id: r.id, n: g.n, pay }); c.push(r); return { pay };
  },
  gate(c, r, i) {
    const l = c.live; const t = c.now(); if (l?.kind !== 'race' || t < l.start) return no('Wait for the start'); const at = l.at[r.id] || 0; if (i !== at || !l.gates[i]) return no('Wrong gate'); const [x, z] = l.gates[i]; if (!near(c, r, x, z, 6)) return no('Too far');
    if (i) { const [px, pz] = l.gates[i - 1]; if ((t - l.times[r.id]) / 1000 < (Math.hypot(px - x, pz - z) - 6) / 22) return no('Too quick'); } l.times[r.id] = t; l.at[r.id] = at + 1; l.last = t; let place = null; let pay = 0;
    if (at + 1 === l.gates.length) { l.done.push(r.id); place = l.done.length; pay = nice(JOB_PAY[r.topRank()] * ([2, 1.5, 1.2][place - 1] || 0.8)); r.earn(pay, 'event'); r.gainXp(20); c.push(r); } c.all({ t: 'gate', id: r.id, at: at + 1, place, name: r.s.player.name, pay }); return { place, pay };
  },
  bid(c, r, n) {
    const l = c.live; if (l?.kind !== 'auction') return no('The auction is over.'); if (l.top === r.id) return no('You are already winning.'); const need = c.nextBid(); n = Math.round(amt(n)); if (n < need) return no(`The next bid is ${fmt(need)}.`); if (n > l.value * 6) return no('That is far more than it is worth. Check your number.'); if (!r.canPay(n)) return no('Not enough money for that bid.'); c.placeBid(r.id, r.s.player.name, n); r.draw(n); r.s.hold = cents((r.s.hold || 0) + n); return {};
  },
  // moving to another device
  moveCode(c, r) { for (const [k, m] of c.moves) if (m.id === r.id || m.until < c.now()) c.moves.delete(k); const k = code(8); c.moves.set(k, { id: r.id, until: c.now() + 6e5 }); return { code: k }; },
};
for (const p of PARTS) { Object.assign(ACTIONS, p.actions); for (const q of p.quiet || []) QUIET.add(q); }
export { ACTIONS, STEPS, code };
