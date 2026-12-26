// Companies: buying them alone or together, shares, what they earn every night, upgrades, and working in them.
import { no, has, amt } from '../tools.js';
import { badName } from '../control.js';
import { clearUp, roomFor } from './inside.js';
import { DAY_START, DAY_END, COMPANY_COLORS } from '../../public_html/play-online/js/data.js';
import { PROJECTS } from '../../public_html/play-online/js/content.js';
import {
  BIZ, BIZ_ORDER, SHARES, CITY, NIGHTS, LEAVE_DAYS, WARN_DAYS, ASK_TIME, HALF, FEE_MAX, NAME_MAX, newShop, started, nameOf, called, sharesOf, bossOf, split, others, mostNew, givers, afterAsk, poolSum, forSale, companiesMax, noMore,
  sharePrice, cityPrice, upgradeCost, repairCost, topPrice, unitCost, wageOf, demand, normalProfit, nextPerf, guestsBring, NEW_LEVEL, NEW_BONUS, NEW_HELP, SHIFTS_MAX, wageChoices, tipFor, paidFor, WORK_BRINGS, tooMany, cents, nice, fmt, saneText,
} from '../../public_html/play-online/js/net/rules.js';

const DAY = 864e5; const seen = (c) => { c.fresh.city = c.dirty = true; }; const tell = (c, id, type, data) => c.send(id, { t: 'fx', type, data }); const whole = (n) => Math.floor(Number(n)) || 0;
const name = (r) => r.s.player.name; const known = (c, id) => has(BIZ, id) && started(c.shops[id]); const mustBoss = (c, r, id) => known(c, id) && c.shops[id].boss === r.id;
const call = (c, id) => called(id, c.shops[id]);
export const perksOf = (c, id) => c.people[c.shops[id].boss]?.s.perks || [];
export const around = (c) => ({ weather: c.weather, built: Object.keys(PROJECTS).filter((id) => c.projects[id].built).length });

// ---- who has what ----
// Puts everything right after shares moved: nobody offers more than they have, and whoever has the most is the boss.
export function tidy(c, id, quiet = false) {
  const sh = c.shops[id]; for (const k in sh.shares) if (sh.shares[k] <= 0) delete sh.shares[k]; for (const k in sh.sale) { sh.sale[k] = Math.min(sh.sale[k], sharesOf(sh, k)); if (sh.sale[k] <= 0) delete sh.sale[k]; } for (const k in sh.gone) if (!sh.shares[k]) delete sh.gone[k];
  const was = sh.boss; sh.boss = bossOf(sh.shares, was, (k) => !!c.folkById(k)); sh.asks = sh.asks.filter((a) => a.by !== sh.boss); /* or a new boss could say yes to their own question */ if (sh.boss !== was && sh.boss && was && !quiet) { c.news('flag', `${name(c.people[sh.boss])} is the new boss of ${call(c, id)}`, sh.boss); tell(c, sh.boss, 'bossNow', { id }); } seen(c); c.fresh.people = true;
}
// Money for somebody who may not be here right now. They hear about it when they come back.
function payOwner(c, k, n) { if (k === CITY) { c.fund = cents(c.fund + n); return; } const r = c.people[k]; if (!r) return; r.put(n); r.changed(); if (c.on.has(k)) c.push(r); else { r.s.away ||= { days: 0, amount: 0, cost: 0 }; r.s.away.sold = cents((r.s.away.sold || 0) + n); } }
function emptyPool(c, id, except = null) { const sh = c.shops[id]; for (const k in sh.pool) { const r = c.people[k]; if (r) { r.put(sh.pool[k]); r.changed(); if (k !== except) { tell(c, k, 'poolBack', { id, n: sh.pool[k] }); c.push(r); } } } sh.pool = {}; }
const gone = (c) => Math.max(0, Math.min(1, (c.minute - DAY_START) / (DAY_END - DAY_START))); // how much of the day is over
function found(c, id, parts) {
  const sh = c.shops[id] = { ...newShop(id), shares: split(SHARES, parts), late: gone(c) }; for (const k in sh.shares) if (!sh.shares[k]) delete sh.shares[k]; sh.boss = bossOf(sh.shares, null, (k) => !!c.folkById(k)); const l = Object.keys(sh.shares).map((k) => c.people[k]);
  for (const r of l) { r.gainXp(60); r.learn('invest'); r.changed(); c.push(r); } const names = l.map(name); c.news('flag', `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]} bought the ${BIZ[id].name}!`, sh.boss); c.all({ t: 'opened', id }); seen(c); c.fresh.people = true;
}
// The company goes back to the city, and the sign FOR SALE goes up again.
export function closeDown(c, id) { emptyPool(c, id); c.shops[id] = newShop(id); if (id === 'hotel') for (const r of Object.values(c.people)) if (r.s.hotel) c.checkOut(r, 'closed'); seen(c); c.fresh.people = true; c.roomChanged?.(roomFor(id)); }
const capped = (r) => { const n = r.runs(); return n < companiesMax(r.topRank()) ? null : `You already run ${n} ${n === 1 ? 'company' : 'companies'}. ${noMore(r.topRank()) ? 'That is the most anybody can run.' : 'You can run one more with the next rank.'}`; };

// ---- a day of business ----
export function trade(c, min) {
  for (const id of BIZ_ORDER) {
    const sh = c.shops[id]; if (!started(sh)) continue; const perks = perksOf(c, id); sh.acc += (demand(id, sh, { ...around(c), perks }) * min) / (DAY_END - DAY_START); const n = Math.floor(sh.acc); if (n < 1) continue; sh.acc -= n;
    const sale = n * sh.price; sh.sold += n; sh.sales = cents(sh.sales + sale); sh.supplies = cents(sh.supplies + n * unitCost(id, perks)); const q = (c.sales[id] ||= { n: 0, amount: 0 }); q.n += n; q.amount += sale;
    for (const k in sh.shares) if (c.on.has(k)) { const r = c.people[k]; const done = () => r.s.goals.filter((o) => o.done).length; const was = done(); r.count('sales', n, true); if (done() > was) { c.push(r); c.dirty = true; } }
  }
}
// How long somebody has been away counts in nights. After a while nothing more happens to them until they come back.
const counts = (c, r) => !r.out && (c.on.has(r.id) || (r.s.away?.days || 0) < NIGHTS);
// A new price for the night. Guests who are away keep the price they know until they are back.
export function setFee(c, n, by) { const sh = c.shops.hotel; sh.fee = n; seen(c); for (const o of c.folk()) if (o.s.hotel && c.on.has(o.id)) { o.s.hotel.fee = n; if (o !== by) tell(c, o.id, 'hotelFee', { fee: n }); } }
// Every guest pays for the night. Whoever cannot pay has to leave, but never with a debt.
function hotelNight(c) {
  const sh = c.shops.hotel; let guests = 0; for (const r of Object.values(c.people)) {
    const h = r.s.hotel; if (!h) continue; if (!started(sh)) { c.checkOut(r, 'closed'); continue; } if (!counts(c, r)) continue; const fee = c.on.has(r.id) ? sh.fee : Math.min(sh.fee, h.fee ?? sh.fee);
    if (h.paid) h.paid = false; else if (r.canPay(fee)) { r.spend(fee, 'hotel'); sh.fees = cents((sh.fees || 0) + fee); if (!c.on.has(r.id)) (r.s.away ||= { days: 0, amount: 0, cost: 0 }).cost += fee; } else { c.checkOut(r, 'money'); continue; } if (r.id !== sh.boss) guests++;
  } return guests;
}
// Night: every company pays its bills first. Half of what is left goes to an upgrade, if the boss chose one, and the rest to everybody with shares.
export function closeShops(c) {
  const paid = {}; const guests = hotelNight(c);
  for (const id of BIZ_ORDER) {
    const sh = c.shops[id]; if (!started(sh)) continue; const perks = perksOf(c, id); const open = 1 - (sh.late || 0); const wage = cents(wageOf(id, perks) * open); const normal = normalProfit(id, sh); const fees = id === 'hotel' ? sh.fees || 0 : 0; const g = id === 'hotel' ? guests : 0; const extra = cents(sh.extra + (g ? guestsBring(sh, g) : 0));
    const profit = cents(sh.sales + extra + fees - sh.supplies - wage - sh.wages); const left = cents(profit - sh.debt); let built = 0; let rest = 0;
    if (left > 0) { sh.debt = 0; if (sh.up) { built = Math.min(cents(left * HALF), sh.up.left); sh.up.left = cents(sh.up.left - built); } rest = cents(left - built); } else sh.debt = Math.min(-left, Math.max(0, normal));
    for (const k in sh.shares) { const pay = Math.floor(rest * sh.shares[k]) / SHARES; if (pay <= 0) continue; if (k === CITY) c.fund = cents(c.fund + pay); else (paid[k] ||= []).push({ id, name: nameOf(id, sh), shares: sh.shares[k], pay }); }
    sh.last = { price: sh.price, sold: sh.sold, sales: sh.sales, supplies: sh.supplies, wage, shifts: sh.wages, extra, guests: g, fees, profit, built, paid: rest, weather: c.weather }; if (!sh.late) sh.tries = [...sh.tries, { p: sh.price, profit, w: c.weather }].slice(-12); if (!sh.late) sh.perf = nextPerf(sh.perf, profit, normal); sh.late = 0;
    sh.sold = sh.sales = sh.supplies = sh.wages = sh.extra = sh.fees = 0; if (sh.help) { sh.help.left = sh.help.n; sh.help.kept = {}; } if (sh.up && sh.up.left <= 0) grow(c, id);
    // What broke today and nobody repaired is fixed by its own staff, but that costs double.
    if (sh.broken) { sh.broken = false; sh.supplies = repairCost(id, perks) * 2; } else if (Math.random() < (perks.includes('handy') ? 0.05 : 0.1)) sh.broken = true;
    sh.hist = [...sh.hist, sharePrice(id, sh)].slice(-24);
  }
  return paid;
}
function grow(c, id) { const sh = c.shops[id]; sh.up = null; sh.level++; clearUp(c, id); c.roomChanged(roomFor(id)); c.news('up', `${nameOf(id, sh)} got something new: ${BIZ[id].upgrades[sh.level - 2].toLowerCase()}`, sh.boss); for (const k in sh.shares) if (c.on.has(k)) tell(c, k, 'upgraded', { id }); seen(c); }
// One night for somebody who is not here: their companies pay them, and their house costs money.
export function awayNight(c, r, list) {
  const s = r.s; const total = cents(list.reduce((a, p) => a + p.pay, 0)); s.away ||= { days: 0, amount: 0, cost: 0 }; if (!counts(c, r)) { c.fund = cents(c.fund + total); return; }
  const book = structuredClone(s.ledger); s.away.days++; if (total > 0) { r.put(total); s.away.amount = cents(s.away.amount + total); s.week = cents(s.week + total); } s.away.cost = cents((s.away.cost || 0) + r.live()); s.ledger = book; r.changed();
}
// The city stands still while nobody is in it. Whoever comes first makes it catch up on the nights that passed.
// The first night ends the day that had begun, and afterwards today has sold what it would have sold by now.
export function catchUp(c, nights) {
  if (!nights) return; const weather = c.weather; const day = DAY_END - DAY_START; const over = day * gone(c); for (let i = 0; i < nights; i++) { if (i) c.weather = c.rollWeather(); trade(c, i ? day : day - over); const paid = closeShops(c); for (const id in c.people) if (!c.people[id].out) awayNight(c, c.people[id], paid[id] || []); } c.weather = weather; c.sales = {}; trade(c, over); seen(c);
}
// ---- somebody who stays away for a week ----
export function lookAway(c) {
  const t = c.now(); for (const r of c.folk()) {
    if (c.on.has(r.id)) continue; const mine = BIZ_ORDER.filter((id) => sharesOf(c.shops[id], r.id) && !c.shops[id].gone[r.id]); if (!mine.length && !BIZ_ORDER.some((id) => c.shops[id].pool[r.id])) continue;
    const days = (t - Math.max(r.seen || 0, r.s.leave || 0)) / DAY; if (days >= LEAVE_DAYS) { putUp(c, r); if (mine.length) c.news('flag', `${name(r)} has not played for a week, so their shares are for sale: ${mine.map((id) => call(c, id)).join(', ')}`, r.id); } else if (days >= WARN_DAYS && !r.s.warned && mine.length) { r.s.warned = true; c.news('info', `${name(r)} has not played for ${WARN_DAYS} days. In ${LEAVE_DAYS - WARN_DAYS} days their shares go up for sale.`, r.id); }
  }
}
function putUp(c, r) { for (const id of BIZ_ORDER) { const sh = c.shops[id]; if (sh.pool[r.id]) { r.put(sh.pool[r.id]); delete sh.pool[r.id]; } if (sharesOf(sh, r.id)) { sh.sale[r.id] = sh.shares[r.id]; sh.gone[r.id] = true; } } r.changed(); seen(c); }
// Back again: what nobody bought is theirs and not for sale any more.
function takeDown(c, r) { let n = 0; for (const id of BIZ_ORDER) { const sh = c.shops[id]; if (!sh.gone[r.id]) continue; delete sh.gone[r.id]; delete sh.sale[r.id]; n++; seen(c); } return n; }
// Takes somebody out for good. The city sells their shares, and a company that was all theirs is for sale again.
export function forgetOwner(c, id) { for (const k of BIZ_ORDER) { const sh = c.shops[k]; delete sh.pool[id]; sh.asks = sh.asks.filter((a) => a.by !== id); if (sh.help) delete sh.help.kept[id]; const n = sh.shares[id]; if (!n) continue; if (n >= SHARES) { closeDown(c, k); continue; } delete sh.shares[id]; delete sh.sale[id]; delete sh.gone[id]; sh.shares[CITY] = (sh.shares[CITY] || 0) + n; sh.sale[CITY] = sh.shares[CITY]; if (Object.keys(sh.shares).length === 1) closeDown(c, k); else tidy(c, k); } }

// ---- working there ----
// Why somebody cannot take a shift, or what they get for it: the boss works whenever they like, everybody else has to be hired.
export function takeShift(c, r, id) {
  if (!known(c, id)) return no('Nobody owns this place yet.'); const sh = c.shops[id]; const why = r.jobBlocked(id); if (why) return no(why); if (sh.boss === r.id) return { hire: null }; const boss = c.people[sh.boss];
  if (!boss || !sh.help) return no('Nobody is hiring here right now.'); if (sh.help.kept[r.id]) delete sh.help.kept[r.id]; else if (sh.help.left < 1) return no('All of today\'s shifts here are taken.'); else sh.help.left--; seen(c); return { hire: { boss: boss.id, wage: sh.help.wage, day: c.day } };
}
export function giveBack(c, id, hire) { const h = c.shops[id].help; if (hire && h && hire.day === c.day) { h.left = Math.min(h.n, h.left + 1); seen(c); } }
// What a shift pays. The company pays the wage and gets what the work brought in; the city adds the rest. `x` is for teams and busy hours.
export function shiftPay(c, r, id, hire, q, { team = 1, more = 1 } = {}) {
  const sh = c.shops[id]; const fresh = !!hire && r.s.level < NEW_LEVEL; const part = paidFor(q) * team; const base = Math.round((hire ? hire.wage : BIZ[id].pay) * part); if (started(sh)) { sh.wages = cents(sh.wages + base * (fresh ? 1 - NEW_HELP : 1)); sh.extra = cents(sh.extra + Math.round(BIZ[id].pay * WORK_BRINGS * part)); seen(c); }
  return Math.round(base * (fresh ? NEW_BONUS : 1) * r.rested() * (r.has('tips') ? 1.15 : 1) * more);
}
// The boss hears how it went and can say thank you.
export function shiftDone(c, r, id, hire, stars) {
  if (!hire) return null; r.s.work.shifts++; const boss = c.people[hire.boss]; if (!boss) return null; c.shifts.push({ id: `w${c.nextId++}`, shop: id, boss: boss.id, by: r.id, name: name(r), stars, wage: hire.wage, day: c.day }); if (c.shifts.length > 200) c.shifts.shift(); if (r.s.level < NEW_LEVEL) boss.gainXp(12); tell(c, boss.id, 'shift', { name: name(r), shop: id, stars }); c.push(boss); return name(boss);
}

export default {
  name: 'companies',
  load(c, d) {
    c.awayT = 0; for (const id of BIZ_ORDER) { const was = d.shops?.[id]; const sh = c.shops[id] = { ...newShop(id), ...(was?.shares ? was : {}) }; for (const k in sh.shares) if (k !== CITY && !c.people[k]) { sh.shares[CITY] = (sh.shares[CITY] || 0) + sh.shares[k]; delete sh.shares[k]; sh.sale[CITY] = sh.shares[CITY]; } for (const k in sh.pool) if (!c.people[k]) delete sh.pool[k]; if (Object.keys(sh.shares).every((k) => k === CITY)) c.shops[id] = { ...newShop(id), pool: sh.pool }; else tidy(c, id, true); }
  },
  tick(c, dt) { if ((c.awayT -= dt) > 0) return; c.awayT = 60; lookAway(c); const t = c.now(); for (const id of BIZ_ORDER) { const sh = c.shops[id]; const l = sh.asks.filter((a) => t < a.until); if (l.length !== sh.asks.length) { sh.asks = l; seen(c); } } },
  join(c, r) { r.s.warned = false; const h = r.s.hotel; const { fee } = c.shops.hotel; if (h) { if ((h.fee ?? fee) !== fee) tell(c, r.id, 'hotelFee', { fee }); h.fee = fee; } if (r.s.leave < c.now()) r.s.leave = 0; /* a last visit before the trip does not take the note down */ const n = takeDown(c, r); if (n) tell(c, r.id, 'sharesBack', { n }); },
  gone(c, r) { putUp(c, r); for (const id of BIZ_ORDER) { const sh = c.shops[id]; sh.asks = sh.asks.filter((a) => a.by !== r.id); if (sh.shares[r.id]) tidy(c, id); } },
  back(c, r) { takeDown(c, r); for (const id of BIZ_ORDER) if (c.shops[id].shares[r.id]) tidy(c, id); },
  actions: {
    // ---- buying a company ----
    buyCompany(c, r, id) {
      if (!has(BIZ, id)) return no('No such company.'); if (started(c.shops[id])) return no('Somebody was quicker. It has an owner now.'); const why = capped(r); if (why) return no(why); const { cost } = BIZ[id]; const put = c.shops[id].pool[r.id] || 0; if (r.funds() + put + 0.001 < cost) return no('Not enough money yet.');
      emptyPool(c, id, r.id); r.spend(cost, 'invest'); found(c, id, { [r.id]: 1 }); return { n: SHARES, mine: true };
    },
    // Together: everybody puts in what they like, and once there is enough the shares are split by what each one paid.
    pool(c, r, id, n) {
      if (!has(BIZ, id)) return no('No such company.'); const sh = c.shops[id]; if (started(sh)) return no('It has an owner now.'); const { cost } = BIZ[id]; n = Math.min(amt(n), cents(cost - poolSum(sh))); const mine = (sh.pool[r.id] || 0) + n; if (n < Math.min(1, cost - poolSum(sh)) || n <= 0) return no('Put in at least $1.');
      if (mine < cost / SHARES) return no(`Put in at least ${fmt(Math.ceil(cost / SHARES))}, so you get a share.`); const why = capped(r); if (why && mine > Math.max(0, ...Object.values(others({ shares: sh.pool }, r.id)))) return no(`${why} You can still put in less than somebody else.`); if (!r.spend(n, 'invest')) return no('Not enough money yet.'); const first = !Object.keys(sh.pool).length; sh.pool[r.id] = cents(mine); r.changed(); seen(c);
      if (poolSum(sh) + 0.001 >= cost) { found(c, id, sh.pool); const now = c.shops[id]; return { done: true, n: sharesOf(now, r.id), boss: name(c.people[now.boss]), mine: now.boss === r.id }; } if (first) c.news('people', `${name(r)} wants to buy the ${BIZ[id].name} together with others. Put some money in too!`, r.id); return {};
    },
    unpool(c, r, id) { const sh = has(BIZ, id) && c.shops[id]; const n = sh && sh.pool[r.id]; if (!n) return no('You have no money in this.'); delete sh.pool[r.id]; r.put(n); r.changed(); seen(c); return { got: n }; },
    sellCompany(c, r, id) { if (!known(c, id) || sharesOf(c.shops[id], r.id) < SHARES) return no('You need all 100 shares to sell the whole company.'); const got = cityPrice(id, c.shops[id]); const what = call(c, id); closeDown(c, id); r.put(got); r.changed(); c.note({ kind: 'company', from: r.id, what, value: got }); c.news('flag', `${name(r)} sold ${what}. It is for sale again!`, r.id); return { got }; },
    // ---- shares ----
    // Puts some of your shares up for sale. With 0 you take them down again.
    offerShares(c, r, id, n) { if (!known(c, id)) return no('No such company.'); const sh = c.shops[id]; n = whole(n); if (n < 0 || n > sharesOf(sh, r.id)) return no('You do not own that many.'); const was = sh.sale[r.id] || 0; if (n) sh.sale[r.id] = n; else delete sh.sale[r.id]; seen(c); if (n && !was) c.news('coin', `${name(r)} is selling ${n} ${n === 1 ? 'share' : 'shares'} of ${call(c, id)}`, r.id); return {}; },
    buyShares(c, r, id, n) {
      if (!known(c, id)) return no('No such company.'); const sh = c.shops[id]; n = whole(n); if (n < 1 || n > forSale(sh, r.id)) return no('There are not that many for sale any more.'); const each = sharePrice(id, sh); const list = Object.keys(sh.sale).filter((k) => k !== r.id).sort((a, b) => !!sh.gone[b] - !!sh.gone[a]); const get = {}; let left = n; for (const k of list) { get[k] = Math.min(left, sh.sale[k]); left -= get[k]; }
      const rest = others(sh, r.id); for (const k in get) rest[k] -= get[k]; const why = tooMany(r, id, sharesOf(sh, r.id) + n, rest); if (why) return no(`${why}.`); const cost = cents(each * n); if (!r.spend(cost, 'invest')) return no('Not enough money yet.');
      for (const k in get) if (get[k]) { sh.shares[k] -= get[k]; sh.sale[k] -= get[k]; const pay = cents(each * get[k]); payOwner(c, k, pay); c.note({ kind: 'shares', from: k, to: r.id, what: call(c, id), n: get[k], price: pay }); tell(c, k, 'sharesSold', { id, name: name(r), n: get[k], pay }); } sh.shares[r.id] = sharesOf(sh, r.id) + n; r.learn('invest'); r.changed(); tidy(c, id); return { cost, boss: sh.boss === r.id };
    },
    giveShares(c, r, id, who, n) {
      if (!known(c, id)) return no('No such company.'); const sh = c.shops[id]; const o = c.folkById(who); n = whole(n); if (!o || o === r) return no('Pick someone to give them to.'); if (n < 1 || n > sharesOf(sh, r.id)) return no('You do not own that many.'); const rest = others(sh, o.id); rest[r.id] -= n; const why = tooMany(o, id, sharesOf(sh, o.id) + n, rest); if (why) return no(`${why}.`);
      sh.shares[r.id] -= n; sh.shares[o.id] = sharesOf(sh, o.id) + n; const value = Math.round(sharePrice(id, sh) * n); r.s.given += value; o.s.given -= value; c.note({ kind: 'shares', from: r.id, to: o.id, what: call(c, id), n, price: 0 }); tell(c, o.id, 'sharesGiven', { id, name: name(r), n }); tidy(c, id); for (const x of [r, o]) x.changed(); c.push(o); c.did(r, 'gift'); c.news('gift', `${name(r)} gave ${name(o)} ${n} ${n === 1 ? 'share' : 'shares'} of ${call(c, id)}`, r.id); return {};
    },
    // Asking the boss for shares. Everybody who has some gives a part, and gets a part of the money.
    askShares(c, r, id, n) {
      if (!known(c, id)) return no('No such company.'); const sh = c.shops[id]; n = whole(n); if (!sh.boss) return no('There is no boss to ask.'); if (sh.boss === r.id) return no('You are the boss. You can buy what others put up for sale.'); if (n < 1 || n > mostNew(sh, r.id)) return no('That is more than they can give.'); const after = afterAsk(sh, r.id, n); const mine = after[r.id]; delete after[r.id]; const why = tooMany(r, id, mine, after); if (why) return no(`${why}.`);
      const each = sharePrice(id, sh); if (!r.canPay(each * n)) return no('Not enough money yet.'); sh.asks = [...sh.asks.filter((a) => a.by !== r.id), { id: `q${c.nextId++}`, by: r.id, n, each, until: c.now() + ASK_TIME }].slice(-20); seen(c); tell(c, sh.boss, 'shareAsk', { id, name: name(r), n, pay: cents(each * n) }); return { boss: name(c.people[sh.boss]) };
    },
    unaskShares(c, r, id) { if (!known(c, id)) return no('No such company.'); const sh = c.shops[id]; sh.asks = sh.asks.filter((a) => a.by !== r.id); seen(c); return {}; },
    answerShares(c, r, id, ask, yes) {
      if (!mustBoss(c, r, id)) return no('Only the boss can answer that.'); const sh = c.shops[id]; const a = sh.asks.find((x) => x.id === ask); if (!a) return no('That question is gone.'); const o = c.folkById(a.by); const drop = () => { sh.asks = sh.asks.filter((x) => x !== a); seen(c); };
      if (!yes || !o) { drop(); if (o) tell(c, o.id, 'shareAnswer', { id, ok: false, name: name(r) }); return {}; } const each = sharePrice(id, sh); if (each > a.each * 1.1) { drop(); tell(c, o.id, 'shareAnswer', { id, ok: false, name: name(r), why: 'price' }); return no('The share price went up a lot since they asked. They have to ask again.'); }
      const n = Math.min(a.n, mostNew(sh, o.id)); const cost = cents(each * n); if (n < 1) { drop(); return no('There are no shares left to give.'); } if (!o.canPay(cost)) return no(`${name(o)} does not have the money right now.`); const after = afterAsk(sh, o.id, n); const rest = { ...after }; delete rest[o.id]; const why = tooMany(o, id, after[o.id], rest); if (why) { drop(); return no(`${why}.`); }
      drop(); o.link(); o.spend(cost, 'invest'); const g = givers(sh, o.id, n); let mine = 0; for (const k in g) if (g[k]) { const pay = cents(each * g[k]); payOwner(c, k, pay); if (k === r.id) mine = pay; else tell(c, k, 'sharesSold', { id, name: name(o), n: g[k], pay }); } sh.shares = after; c.note({ kind: 'shares', to: o.id, what: call(c, id), n, price: cost }); o.learn('invest'); o.changed(); tell(c, o.id, 'shareAnswer', { id, ok: true, name: name(r), n }); tidy(c, id); c.push(o); c.news('coin', `${name(o)} bought ${n} ${n === 1 ? 'share' : 'shares'} of ${call(c, id)}`, o.id); return { got: mine };
    },
    // ---- running it ----
    setPrice(c, r, id, p) { if (!mustBoss(c, r, id)) return no('Only the boss sets the price.'); const d = BIZ[id]; const n = Number(p); if (!Number.isFinite(n)) return no('That is not a price.'); const sh = c.shops[id]; sh.price = Math.max(d.step, Math.min(topPrice(id, sh), Math.round(n / d.step) * d.step)); if (sh.last) r.learn('price'); seen(c); return {}; },
    setFee(c, r, n) { if (!mustBoss(c, r, 'hotel')) return no('Only the boss of the hotel can do that.'); n = Math.max(1, Math.min(FEE_MAX, Math.round(Number(n)) || 1)); const sh = c.shops.hotel; if (sh.fee !== n) setFee(c, n, r); return {}; },
    dress(c, r, id, text, color) { if (!mustBoss(c, r, id)) return no('Only the boss can do that.'); const n = saneText(text, NAME_MAX); if (n.length < 2) return no('Pick a name with at least 2 letters.'); if (badName(c, n)) return no('Please pick another name.'); if (!COMPANY_COLORS.includes(color) && color !== BIZ[id].color) return no('That is not a colour we have.'); const sh = c.shops[id]; sh.name = n === BIZ[id].name ? null : n; sh.color = color === BIZ[id].color ? null : color; seen(c); return {}; },
    upgrade(c, r, id) { if (!mustBoss(c, r, id)) return no('Only the boss chooses upgrades.'); const sh = c.shops[id]; const cost = upgradeCost(id, sh); if (sh.up) return no('One upgrade at a time.'); if (!cost) return no('It already has everything.'); sh.up = { cost, left: cost }; seen(c); return {}; },
    payUpgrade(c, r, id, n) { if (!mustBoss(c, r, id) || !c.shops[id].up) return no('There is nothing to pay for.'); const sh = c.shops[id]; n = Math.min(amt(n), sh.up.left); if (n <= 0 || !r.spend(n, 'invest')) return no('Not enough money yet.'); sh.up.left = cents(sh.up.left - n); if (sh.up.left <= 0) grow(c, id); r.changed(); seen(c); return { done: !sh.up }; },
    fixShop(c, r, id) {
      if (!known(c, id)) return no('No such company.'); const sh = c.shops[id]; const t = c.now(); if (t - (r.tmp.hammer || 0) < 700) return no('Slow down a little.'); r.tmp.hammer = t; if (!sh.broken) return no('Nothing is broken here.');
      sh.broken = false; const cost = repairCost(id, perksOf(c, id)); sh.supplies = cents(sh.supplies + cost); r.gainXp(12); const tip = nice(Math.max(2, cost * 0.25)); r.earn(tip, 'tipped'); seen(c); if (sh.boss !== r.id) c.news('wrench', `${name(r)} fixed ${call(c, id)}`, r.id); return { tip };
    },
    // ---- hiring other people ----
    setHelp(c, r, id, wage, n) { if (!mustBoss(c, r, id)) return no('Only the boss can do that.'); if (!BIZ[id].pay) return no('The hotel hires nobody. Its guests do the work.'); const sh = c.shops[id]; const w = Number.isInteger(wage) ? wageChoices(id)[wage] : null; if (!w) { sh.help = null; seen(c); return {}; } n = Math.max(1, Math.min(SHIFTS_MAX, Math.round(Number(n)) || 1)); const was = sh.help; const used = was ? was.n - was.left : 0; sh.help = { wage: w, n, left: Math.max(0, n - used), i: wage, kept: was?.kept || {} }; seen(c); if (!was) { r.learn('delegate'); c.news('job', `${name(r)} is hiring at ${call(c, id)}, ${fmt(w)} a shift`, r.id); } return {}; },
    invite(c, r, id, who) {
      if (!mustBoss(c, r, id) || !c.shops[id].help) return no('Put up a help wanted sign first.'); const o = has(c.people, who) && c.people[who]; if (!o || o === r || !c.on.has(who)) return no('They are not in the city right now.'); const t = c.now(); if (t - (r.tmp.invited || 0) < 8000) return no('One moment, you just asked someone.');
      // Being asked keeps one of today's shifts for you.
      const h = c.shops[id].help; if (!has(h.kept, who)) { if (h.left < 1) return no('All of today\'s shifts are taken. Allow more, or ask tomorrow.'); h.left--; h.kept[who] = true; seen(c); } r.tmp.invited = t; tell(c, who, 'invited', { name: name(r), shop: id, wage: h.wage }); return {};
    },
    askWork(c, r, id) { const boss = known(c, id) && BIZ[id].pay && c.people[c.shops[id].boss]; if (!boss || boss === r) return no('There is no boss to ask.'); if (!c.on.has(boss.id)) return no(`${name(boss)} is not in the city right now.`); const t = c.now(); if (t - (r.tmp.asked || 0) < 20000) return no('You just asked. Give them a moment.'); r.tmp.asked = t; tell(c, boss.id, 'wantwork', { name: name(r), shop: id }); return { name: name(boss) }; },
    // The boss says how it went. A good word comes with a tip out of the boss's own pocket.
    rate(c, r, id, i) { const k = c.shifts.findIndex((x) => x.id === id && x.boss === r.id); const x = c.shifts[k]; if (!x || ![0, 1, 2].includes(i)) return no('That shift was already rated.'); const o = c.people[x.by]; const tip = tipFor(x.wage, i); if (tip && !r.spend(tip, 'tips')) return no('Tips are paid in cash, and you do not carry enough.'); c.shifts.splice(k, 1); o.link(); if (tip) o.earn(tip, 'tipped'); if (i === 2) o.s.work.great++; c.note({ kind: 'tip', from: r.id, to: o.id, value: tip }); tell(c, o.id, 'rated', { name: name(r), i, tip, shop: x.shop }); c.push(o); return { tip }; },
  },
};
