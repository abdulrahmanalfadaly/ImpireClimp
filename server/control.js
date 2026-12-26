// Everything the owner and people with a role can do to the city, from the dashboard or from the Admin button in the game.
// Each control says which permission it needs, and that is checked here, so it does not matter what a browser shows or sends.
//   by = { id, name, owner, dash, can }   who is asking. `dash` is only true for somebody who signed in to the dashboard with a password.
import { has, no, code, tidyCode } from './tools.js';
import { PERMS, NEW_ROLE, ROLE_COLORS, RULES, SPEEDS, SPEED_X, START, START_MAX, PEOPLE_MAX, PLACES, LIMITS, pageOpen } from '../public_html/play-online/js/net/control-rules.js';
import { FINISH, ITEMS, BIZ, BIZ_ORDER, SHARES, CITY, PROJECTS, DAY_START, DAY_END, PET_STAGES, VALUE_KINDS, useValues, valueOf, thingValue, itemName, goodsName, inWords, petTitle, saneText, started, FEE_MAX, nameOf as companyName, sharesOf, sharePrice, worthOf, poolSum, topPrice, cents, fmt, nice } from '../public_html/play-online/js/net/rules.js';
import { WEATHER, RIDES, RANKS } from '../public_html/play-online/js/data.js';
import { PETS, STYLE, FURNITURE, PERKS } from '../public_html/play-online/js/content.js';
import { ENTRIES, useTune, wrongWith, sayPrice, tidyNumber } from '../public_html/play-online/js/net/tune.js';
import { isEgg } from '../public_html/play-online/js/net/pets-rules.js';
import { BUSY, GOALS_CITY, TITLES, CREW_COLORS, CREW_GOAL_MIN, CREW_GOAL_MAX, CREW_MAX, crewPoints, weekEnd, seasonName, dayOf, titleName } from '../public_html/play-online/js/net/together-rules.js';
import { PLOTS, HOUSES, HOUSE_WALLS, HOUSE_ROOFS, HOUSE_DOORS, plotName, houseWorth } from '../public_html/play-online/js/net/homes-rules.js';
import { LEGEND } from '../public_html/play-online/js/net/climb-rules.js';
import { emptyHouse, taken, owner, plotOf } from './parts/homes.js';
import { closeDown, setFee, tidy } from './parts/companies.js';
import { clearUp, roomFor } from './parts/inside.js';
import { lent, refund } from './parts/square.js';
import { openRace, openFloor, openQuiz, stopPark } from './parts/park.js';
import { giant, off, bigEnd } from './parts/sea.js';
import { callSly } from './parts/rob.js';
import { openHide, stopHide } from './parts/hide.js';
import { openFire, stopFire } from './parts/fire.js';
import { startEvening, setEvening, eveningNow } from './parts/evening.js';
import { EVENINGS, MIX, okTime } from '../public_html/play-online/js/net/evening-rules.js';
import { startParty, stopParty, lift, unlift } from './parts/climb.js';
import { newGoal, goalDone, reach, newWeek, setPoints, goalOf, crewOf, quitCrew, ranking, newSeason, season, sums } from './parts/together.js';

class Stop extends Error {}
const stop = (text) => { throw new Stop(text); };
const nameOf = (r) => r.s.player.name;
const int = (v, lo, hi, what = 'number') => { const n = typeof v === 'string' && !v.trim() ? NaN : Math.round(Number(v)); if (!Number.isFinite(n) || n < lo || n > hi) stop(`The ${what} has to be from ${lo.toLocaleString('en-US')} to ${hi.toLocaleString('en-US')}.`); return n; };
const one = (o, k, what = 'one') => (has(o, k) ? o[k] : stop(`Pick ${what} first.`));
const text = (v, max, min = 1) => { const t = saneText(v, max); return t.length < min ? stop(min > 1 ? `Write at least ${min} letters.` : 'Write something first.') : t; };
const an = (w) => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`;
const some = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
const minutes = (n) => (n < 100 ? some(n, 'minute') : n < 2880 ? some(Math.round(n / 60), 'hour') : some(Math.round(n / 1440), 'day'));

// ---- who may do what ----
const ALL = Object.keys(PERMS);
export function roleOf(c, r) {
  if (r.role === 'owner') return { id: r.id, name: nameOf(r), owner: true, dash: false, can: ALL, tag: ['Owner', '#d99a0b'] };
  const role = r.role && c.roles[r.role]; return role ? { id: r.id, name: nameOf(r), owner: false, dash: false, can: role.can, tag: [role.name, role.color] } : null;
}
const person = (c, id) => (has(c.people, id) ? c.people[id] : stop('Nobody by that name lives here.'));
// Somebody with a role cannot use it on themselves or on others with a role. Only the owner can.
function target(c, by, id) { const r = person(c, id); if (by.owner) return r; if (r.id === by.id) stop('You cannot use this on yourself.'); if (r.role) stop(`${nameOf(r)} has a role too, so only the owner can do that.`); return r; }
const here = (c) => (c.on.size ? [...c.on.keys()] : stop('Nobody is playing right now.'));

// ---- the rules of the city: what is switched off, who is muted, and which words are blocked ----
const NEEDS = { say: 'chat', tradeAsk: 'trades', tradeAnswer: 'trades', tradeSet: 'trades', tradeOk: 'trades', gift: 'gifts', buyGift: 'gifts', loan: 'loans', loanYes: 'loans', list: 'market', buyListed: 'market', sellLot: 'market', bidLot: 'market', buyShares: 'shares', giveShares: 'shares', askShares: 'shares', answerShares: 'shares', send: 'sending', rob: 'robbery', crewMake: 'crews', crewJoin: 'crews', crewAsk: 'crews', truckOpen: 'trucks', truckOrder: 'trucks' };
const SHUT = { chat: 'The chat is switched off right now.', trades: 'Trading is switched off right now.', gifts: 'Presents are switched off right now.', loans: 'Loans between friends are switched off right now.', market: 'The market is closed right now.', shares: 'Shares cannot change hands right now.', crews: 'Crews are closed right now.', sending: 'Sending money by phone is switched off right now.', robbery: 'Robbery is switched off in this city.', trucks: 'Food trucks are taking a break right now.' };
// With a bag full of cash there is only one thing to do.
const CARRY_OK = new Set(['say', 'emote', 'grab', 'gate', 'star', 'home', 'garden', 'control', 'panel', 'robStop', 'robSmoke', 'tradeCancel']);
const WORDS = { say: 0, gift: 2, buyGift: 2, takeStand: 1, crewMake: 0, namePet: 1, truckOpen: 0 };
const NO_TRADE = new Set(['trades', 'gifts', 'loans', 'market', 'sending', 'robbery']);
export function gate(c, r, name, args) {
  if (c.carrying(r.id) && !CARRY_OK.has(name)) return 'Bring the bag home first.'; const rule = has(NEEDS, name) && NEEDS[name]; if (name === 'tradeAnswer' && !args[1]) return null;
  if (rule && !c.rules[rule]) return SHUT[rule]; if (rule && r.noTrade && NO_TRADE.has(rule)) return 'You cannot trade or send things right now.';
  if (r.mute > c.now()) { if (name === 'say') return `You cannot chat for ${minutes(Math.ceil((r.mute - c.now()) / 6e4))} more.`; if (typeof args[WORDS[name]] === 'string') { if (name === 'gift' || name === 'buyGift') args[WORDS[name]] = ''; else if (name !== 'truckOpen' || args[0] !== r.s.truck?.name) return 'You cannot write anything right now.'; } }
  return null;
}
const wordsOf = (c) => (c.wordTest?.from === c.rules.words ? c.wordTest : (c.wordTest = { from: c.rules.words, re: c.rules.words.length ? new RegExp(`(?<![\\p{L}\\p{N}])(${c.rules.words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}])`, 'giu') : null })).re;
export function tidyWords(c, r, name, args) { const i = has(WORDS, name) ? WORDS[name] : -1; const re = i >= 0 && typeof args[i] === 'string' && wordsOf(c); if (re) args[i] = saneText(args[i], 400).replace(re, (w) => '*'.repeat(w.length)); }
export const badName = (c, n) => { const re = wordsOf(c); if (!re) return false; re.lastIndex = 0; return re.test(n); };

function saneRules(d) {
  const out = { words: [], start: START, max: PEOPLE_MAX, hello: '' }; for (const k in RULES) out[k] = typeof d?.[k] === 'boolean' ? d[k] : RULES[k][0];
  if (Array.isArray(d?.words)) out.words = d.words.map((w) => saneText(w, 24).toLowerCase()).filter(Boolean).slice(0, 200); for (const k in LIMITS) out[k] = Number.isFinite(d?.[k]) ? Math.max(LIMITS[k][1], Math.min(LIMITS[k][2], d[k])) : LIMITS[k][0]; if (Number.isFinite(d?.start)) out.start = Math.max(0, Math.min(START_MAX, d.start)); if (Number.isFinite(d?.max)) out.max = Math.max(1, Math.min(PEOPLE_MAX, d.max)); if (typeof d?.hello === 'string') out.hello = saneText(d.hello, 160); return out;
}
const saneRole = (r, id) => ({ id, name: saneText(r?.name, 16) || 'Role', color: ROLE_COLORS.includes(r?.color) ? r.color : ROLE_COLORS[0], can: ALL.filter((p) => Array.isArray(r?.can) && r.can.includes(p)) });

// ---- giving things: they arrive as a present from the city, so nothing is lost when a shelf is full ----
const KINDS = {
  cash: (c, v) => ({ g: { cash: int(v, 1, 1000000, 'amount') }, say: fmt(int(v, 1, 1000000)) }),
  item: (c, id, finish, stars) => { one(ITEMS, id, 'an item'); const f = finish && finish !== 'none' ? (one(FINISH, finish, 'a finish'), finish) : null; const it = f ? c.rare(id, f) : { uid: c.nextId++ * 1e7 + 5e6, type: id, cond: 'solid', paid: 0, stars: int(stars ?? 3, 1, 3, 'number of stars'), paint: 'sky' }; return { g: { items: [it] }, say: an(itemName(it).toLowerCase()) }; },
  pet: (c, id, stage) => { const p = one(PETS, id, 'a pet'); const n = isEgg(id) ? 0 : int(stage ?? 0, 0, 4, 'age'); const pal = { uid: c.nextId++ * 1e7 + 6e6, kind: id, name: p.name, xp: n === 4 ? PET_STAGES[3][1] : PET_STAGES[n][1], did: {} }; if (n === 4) pal.glow = true; return { g: { pets: [pal] }, say: isEgg(id) ? an(p.name.toLowerCase()) : an(`${PET_STAGES[n][0]} ${p.kind}`.toLowerCase()) }; },
  style: (c, id) => ({ say: an(one(STYLE, id, 'an outfit').name.toLowerCase()), g: { style: [id] } }),
  ride: (c, id) => ({ say: an(one(RIDES, id, 'a ride').name.toLowerCase()), g: { rides: [id] } }),
  fur: (c, id, n) => { const k = int(n || 1, 1, 10); const f = one(FURNITURE, id, 'some furniture').name.toLowerCase(); return { g: { fur: Array(k).fill(id) }, say: k > 1 ? `${k} times ${f}` : an(f) }; },
};
const DIRECT = {
  tickets: (c, r, v) => { const n = int(v, 1, 100000, 'number of tickets'); r.s.tickets += n; return { say: some(n, 'ticket'), back: { tickets: n } }; },
  maps: (c, r, v) => { const n = int(v, 1, 20, 'number of maps'); const was = r.s.maps; r.s.maps = Math.min(20, was + n); return { say: some(n, 'treasure map'), back: { maps: r.s.maps - was } }; },
  title: (c, r, id) => { const t = TITLES.find((x) => x[0] === id) || stop('Pick a title first.'); r.s.did[t[2]] = Math.max(r.s.did[t[2]] || 0, t[3]); r.s.title = id; return { say: `the title ${t[1]}` }; },
};
function hand(c, by, who, kind, args, note) {
  const list = who === 'all' ? c.folk() : who === 'here' ? here(c).map((id) => c.people[id]) : [target(c, by, who)]; const l = by.owner ? list : list.filter((r) => r.id !== by.id && !r.role); if (!l.length) stop('There is nobody to give it to.');
  const to = []; let say = ''; const line = saneText(note, 80);
  for (const r of l) {
    if (has(DIRECT, kind)) { const d = DIRECT[kind](c, r, ...args); say = d.say; r.changed(); c.push(r); c.send(r.id, { t: 'fx', type: 'notice', data: { title: 'Something from the city', text: `You got ${d.say}. ${line}`.trim() } }); to.push({ id: r.id, ...d.back }); continue; }
    const { g, say: s } = one(KINDS, kind, 'what to give')(c, ...args); say = s; const goods = { cash: 0, items: [], style: [], fur: [], rides: [], pets: [], ...g }; const gift = `g${c.nextId++}`; c.gifts.push({ id: gift, to: r.id, from: null, name: 'The city', note: line, goods, at: c.now() });
    to.push({ id: r.id, gift, cash: goods.cash, items: goods.items.map((i) => i.uid), pets: goods.pets.map((p) => p.uid), style: goods.style, fur: goods.fur, rides: goods.rides }); c.push(r); c.send(r.id, { t: 'fx', type: 'gift', data: { name: 'the city' } });
  }
  c.fresh.people = true; return { log: `gave ${who === 'all' ? 'everybody' : who === 'here' ? 'everybody who is playing' : nameOf(l[0])} ${say}`, undo: to };
}
const drop = (l, x) => { const i = l.indexOf(x); if (i >= 0) l.splice(i, 1); return i >= 0; };
const dropBy = (l, f) => { const i = l.findIndex(f); return i >= 0 ? l.splice(i, 1)[0] : null; };
const takeItem = (s, uid) => dropBy(s.shelf, (i) => i.uid === uid) || dropBy(s.show, (i) => i.uid === uid) || dropBy(s.lent, (i) => i.uid === uid);
const takePet = (r, uid) => { const p = dropBy(r.s.pals, (x) => x.uid === uid); r.syncPets(); return p; };
const takeStyle = (s, id) => { const ok = drop(s.style, id); if (ok && s.wear[STYLE[id].slot] === id) delete s.wear[STYLE[id].slot]; return ok; };
const takeRide = (c, r, id) => { const ok = drop(r.s.rides, id); if (ok && r.s.ride === id) r.s.ride = null; if (ok && c.boats[r.id]?.kind === id) off(c, r.id); return ok; };
const takeFur = (c, r, id) => { const s = r.s; if (drop(s.home.store, id) || dropBy(s.home.items, (i) => i.id === id)) return true; const g = s.house && dropBy(s.house.garden, (i) => i.id === id); if (g) c.fresh.homes = true; return !!g; };
const takeCash = (r, n) => { const s = r.s; const a = Math.min(Math.max(0, s.cash), n); s.cash = cents(s.cash - a); const b = Math.min(s.savings, n - a); s.savings = cents(s.savings - b); return cents(a + b); };
// Somebody whose things changed gets the new list. An open trade would show old things, so it ends.
const after = (c, r) => { const t = c.tradeOf(r.id); if (t) c.endTrade(t, 'The trade was stopped'); r.changed(); c.push(r); c.fresh.people = c.fresh.square = true; };
const tellOne = (c, id, title, body) => c.send(id, { t: 'fx', type: 'notice', data: { title, text: body } });

// The newest time somebody was moved up, while it can still be undone.
const lifted = (c, id) => c.log.findLast((l) => l.undo?.some((u) => u.id === id && u.lift));

const shop = (c, id) => { one(BIZ, id, 'a company'); c.fresh.city = true; return c.shops[id]; };
const owned = (c, id) => { const s = shop(c, id); return started(s) ? s : stop('Nobody owns that company yet.'); };
const call = (c, id) => c.shops[id].name || `the ${BIZ[id].name}`; // a name somebody made up stands on its own
const crew = (c, id) => { c.fresh.club = c.fresh.people = true; return has(c.crews, id) ? c.crews[id] : stop('That crew is gone.'); };
const plot = (id) => plotOf(id) || stop('There is no such place.');
const EVENTS = { live: (c) => c.live, race: (c) => c.race, floor: (c) => c.floor, quiz: (c) => c.quiz, big: (c) => c.big, busy: (c) => c.busy, hide: (c) => c.hide, fire: (c) => c.fire, party: (c) => c.party };
const EVENT_NAMES = { live: 'the coin rain or street race', race: 'the kart race', floor: 'the colour floor', quiz: 'the money quiz', big: 'the giant fish', busy: 'the busy hours', hide: 'hide and seek', fire: 'the fire', party: 'the party' };

// name: [permission, what it does]. OWN controls only work on the dashboard, for the owner.
// A control returns what happened, in words that follow a name: "Sami" + "started a coin rain".
const OWN = null;
const CONTROLS = {
  // ---- events ----
  rain: ['events', (c) => { here(c); if (c.live) stop('Coin rain or a street race is already on.'); c.startLive('rain'); return 'started a coin rain'; }],
  sly: ['events', (c) => { here(c); if (c.sly) stop('Sly is already around.'); if (!callSly(c)) stop('Sly found nobody to rob. He looks for people on Climb Street who carry a lot of cash and are not protected.'); return 'sent Sly the raccoon'; }],
  street: ['events', (c) => { here(c); if (c.live) stop('Coin rain or a street race is already on.'); c.startLive('race'); return 'started a street race'; }],
  kart: ['events', (c) => { here(c); if (c.race) stop('A kart race is already on.'); openRace(c); return 'started a kart race'; }],
  floor: ['events', (c) => { here(c); if (c.floor) stop('The colour floor is already on.'); openFloor(c); return 'started the colour floor'; }],
  quiz: ['events', (c) => { here(c); if (c.quiz) stop('A quiz is already on.'); openQuiz(c); return 'started a money quiz'; }],
  hide: ['events', (c) => { here(c); if (c.hide) stop('Hide and seek is already on.'); openHide(c); return 'started hide and seek'; }],
  fire: ['events', (c) => { here(c); if (c.fire) stop('Something is burning already.'); if (!openFire(c)) stop('People are working everywhere right now. Try again in a minute.'); return 'started a fire in the city'; }],
  party: ['events', (c) => { here(c); if (c.party) stop('There is a party already.'); startParty(c); return 'started a party at the fountain'; }],
  giant: ['events', (c) => { here(c); if (c.big) stop('A giant fish is already there.'); giant(c); return 'sent a giant fish'; }],
  auction: ['events', (c, by, type, finish) => { one(ITEMS, type, 'an item'); one(FINISH, finish, 'a finish'); const value = thingValue({ type, finish, stars: 3 }); c.lots.unshift({ id: `l${c.nextId++}`, by: null, name: 'The auction house', house: { type, finish }, value, start: nice(value * 0.5) }); if (!c.sale) c.nextSale = 0; c.fresh.square = true; return { log: `put ${an(`${FINISH[finish].name} ${ITEMS[type].name}`.toLowerCase())} in the auction`, more: c.on.size < 2 ? 'It starts when two people are in the city.' : '' }; }],
  busy: ['events', (c, by, id, min) => { one(BUSY, id); const m = int(min || 4, 1, 60, 'number of minutes'); c.busy = { id, until: c.now() + m * 6e4 }; c.lastBusy = id; c.fresh.club = true; c.news(BUSY[id].icon, `${BUSY[id].name}! ${BUSY[id].note} for ${some(m, 'minute')}.`); return `started ${BUSY[id].name} for ${some(m, 'minute')}`; }],
  evening: ['events', (c, by, at, what) => { if (!okTime(at)) stop('Type a time like 20:00.'); if (what !== MIX) one(EVENINGS, what); setEvening(c, at, what); return `set the evening event to ${at}, ${what === MIX ? 'another one every day' : `always ${EVENINGS[what][0].toLowerCase()}`}`; }],
  eveningNow: ['events', (c) => { here(c); if (c.eve) stop('The evening event is already on.'); const name = startEvening(c, false) || stop('That event is on already, or cannot start right now. Try again in a minute.'); return `started the evening event: ${name.toLowerCase()}`; }],
  end: ['events', (c, by, what) => { if (!one(EVENTS, what)(c)) stop('That is already over.'); if (what === 'live') c.endLive(true); else if (what === 'big') bigEnd(c, false); else if (what === 'busy') { c.busy = null; c.nextBusy = c.now() + 3e5; c.fresh.club = true; } else if (what === 'hide') stopHide(c); else if (what === 'fire') stopFire(c); else if (what === 'party') stopParty(c); else stopPark(c, what); return `stopped ${EVENT_NAMES[what]}`; }],
  goal: ['events', (c, by, key, n) => { const g = GOALS_CITY.find((x) => x.key === key) || stop('Pick a goal first.'); newGoal(c, null, key); if (n) c.goal.max = int(n, 1, 5000); c.fresh.club = true; c.news('trophy', `A new city goal: ${g.name(c.goal.max).toLowerCase()}`); return `picked a new city goal: ${g.name(c.goal.max).toLowerCase()}`; }],
  goalDone: ['events', (c) => { goalDone(c); return 'finished the city goal, and everybody who helped got the prize'; }],
  stars: ['events', (c) => { const day = dayOf(c.now()); for (const id in c.people) { const r = c.people[id]; if (r.s.hunt?.day !== day) continue; r.s.hunt.got = []; r.changed(); c.push(r); } c.news('star', 'The ten hidden stars are back! Everybody can find them again.'); return 'put the hidden stars back'; }],

  // ---- messages ----
  tellAll: ['say', (c, by, words) => { const t = text(words, 160); c.all({ t: 'fx', type: 'notice', data: { title: 'Message for everybody', text: t, big: true } }); c.feed.push({ icon: 'talk', text: t, who: null, day: c.day, at: c.now() }); c.fresh.city = true; return { log: `told everybody: ${t}`, more: c.on.size ? '' : 'Nobody is playing right now, so it only shows in the city news.' }; }],
  tell: ['say', (c, by, id, words) => { const r = person(c, id); const t = text(words, 160); if (!c.on.has(id)) stop(`${nameOf(r)} is not playing right now.`); tellOne(c, id, 'A message for you', t); return `told ${nameOf(r)}: ${t}`; }],
  hello: ['say', (c, by, words) => { c.rules.hello = saneText(words, 160); return c.rules.hello ? `changed the welcome message to: ${c.rules.hello}` : 'took the welcome message away'; }],

  // ---- chat ----
  mute: ['chat', (c, by, id, min) => { const r = target(c, by, id); const m = int(min, 1, 43200, 'number of minutes'); r.mute = c.now() + m * 6e4; tellOne(c, id, 'You cannot chat for now', `You can chat again in ${minutes(m)}.`); return `muted ${nameOf(r)} for ${minutes(m)}`; }],
  unmute: ['chat', (c, by, id) => { const r = target(c, by, id); r.mute = 0; tellOne(c, id, 'You can chat again', ''); return `let ${nameOf(r)} chat again`; }],
  wipe: ['chat', (c, by, id, at) => { const m = dropBy(c.chat, (x) => x.id === id && x.at === at) || stop('That message is already gone.'); c.all({ t: 'chat', chat: c.chat }); return `deleted a message from ${m.name}: ${m.text}`; }],
  wipeAll: ['chat', (c) => { c.chat = []; c.all({ t: 'chat', chat: [] }); return 'cleared the chat'; }],
  words: ['chat', (c, by, list) => { c.rules.words = [...new Set(String(list ?? '').slice(0, 6000).split(/[\n,]/).map((w) => saneText(w, 24).toLowerCase()).filter(Boolean))].slice(0, 200); return `changed the blocked words, ${some(c.rules.words.length, 'word')} now`; }],

  // ---- time-outs and removing ----
  rest: ['remove', (c, by, id, min) => { const r = target(c, by, id); const m = int(min, 1, 43200, 'number of minutes'); r.rest = c.now() + m * 6e4; c.kick(r, `You are taking a break from this city. You can come back in ${minutes(m)}.`); return `gave ${nameOf(r)} a time-out for ${minutes(m)}`; }],
  unrest: ['remove', (c, by, id) => { const r = target(c, by, id); r.rest = 0; return `ended the time-out of ${nameOf(r)}`; }],
  remove: ['remove', (c, by, id) => { const r = target(c, by, id); if (r.out) stop('They are already removed.'); c.putOut(r); return `removed ${nameOf(r)} from the city`; }],
  letBack: ['remove', (c, by, id) => { const r = target(c, by, id); if (!r.out) stop('They can already come in.'); c.letBack(r); return `let ${nameOf(r)} back in`; }],
  newInvite: ['remove', (c) => { c.newInvite(); return 'made a new invite link'; }],

  // ---- giving ----
  give: ['give', (c, by, who, kind, args, note) => hand(c, by, who, String(kind), Array.isArray(args) ? args.slice(0, 3) : [], note)],
  // Up to a higher rank in one click, with everything that belongs to it.
  rankUp: ['give', (c, by, id, n) => {
    const r = target(c, by, id); if (r.out) stop('They are removed from the city.'); const rank = int(n, 1, LEGEND, 'rank'); if (rank <= r.rankIndex()) stop(`${nameOf(r)} is already ${an(RANKS[r.rankIndex()].name).replace(/^a The/, 'The')}.`); const u = lift(r, rank); after(c, r);
    const got = [u.cash && `${fmt(u.cash)} on their card`, u.levels && `level ${r.s.level}`, u.deeds.length && some(u.deeds.length, 'finished deed')].filter(Boolean); return { log: `moved ${nameOf(r)} up to ${RANKS[r.rankIndex()].name}`, more: `${got.length ? `They got ${got.length > 1 ? `${got.slice(0, -1).join(', ')} and ${got.at(-1)}` : got[0]}.` : ''}${c.on.has(id) ? '' : ' They see it when they come back.'}`.trim(), undo: [{ id, lift: u }] };
  }],
  undo: ['give', (c, by, at) => {
    const e = c.log.find((x) => x.at === at && x.undo) || stop('That cannot be undone any more.'); if (!by.owner && e.by !== by.id) stop('You can only undo what you gave yourself.');
    let spent = 0; const up = e.undo.find((u) => u.lift); if (up && lifted(c, up.id) !== e) stop('They were moved up again after that. Undo the newest one first.');
    for (const u of e.undo) { const r = has(c.people, u.id) && c.people[u.id]; if (!r) continue; if (u.gift && dropBy(c.gifts, (g) => g.id === u.gift)) { c.push(r); continue; } if (u.lift) { spent = unlift(c, r, u.lift); after(c, r); continue; }
      if (u.cash) takeCash(r, u.cash); for (const x of u.items || []) takeItem(r.s, x); for (const x of u.pets || []) takePet(r, x); for (const x of u.style || []) takeStyle(r.s, x); for (const x of u.rides || []) takeRide(c, r, x); for (const x of u.fur || []) takeFur(c, r, x); r.s.tickets = Math.max(0, r.s.tickets - (u.tickets || 0)); r.s.maps = Math.max(0, r.s.maps - (u.maps || 0)); after(c, r); }
    delete e.undo; e.undone = true; return { log: up ? `took it back: ${e.text}` : `took back what ${e.by === by.id ? 'was given' : `${e.who} gave`}: ${e.text}`, more: spent ? `${fmt(spent)} of the money was already spent.` : '' };
  }],

  // ---- fixing players ----
  rename: ['people', (c, by, id, name) => { const r = target(c, by, id); const n = saneText(name, 14); const why = c.nameTaken(n, r); if (why) stop(why); const was = nameOf(r); r.s.player.name = n; for (const l of [...c.stall, ...c.lots]) if (l.by === id) l.name = n; for (const m of c.chat) if (m.id === id) m.name = n; c.all({ t: 'chat', chat: c.chat }); c.push(r); c.fresh.people = c.fresh.homes = c.fresh.square = c.fresh.city = true; return `changed the name of ${was} to ${n}`; }],
  level: ['people', (c, by, id, n) => { const r = target(c, by, id); const s = r.s; const to = int(n, 1, 99, 'level'); const up = to - s.level; s.level = to; s.xp = 0; if (up > 0) s.picks = Math.min(Object.keys(PERKS).length - s.perks.length, s.picks + up); else s.picks = Math.max(0, s.picks + up); after(c, r); return `set ${nameOf(r)} to level ${to}`; }],
  bring: ['people', (c, by, id, place) => { const r = target(c, by, id); const [what, x, z] = one(PLACES, place, 'a place'); const o = c.on.get(id); if (!o) stop(`${nameOf(r)} is not playing right now.`); off(c, id); o.pos = { ...o.pos, x, z, v: 0 }; o.moved = true; c.send(id, { t: 'fx', type: 'jump', data: { x, z } }); return `brought ${nameOf(r)} to ${what}`; }],
  noTrade: ['people', (c, by, id, on) => { const r = target(c, by, id); r.noTrade = !!on; if (on) { const t = c.tradeOf(id); if (t) c.endTrade(t, 'The trade was stopped'); } tellOne(c, id, on ? 'You cannot trade for now' : 'You can trade again', ''); return `${on ? 'stopped' : 'allowed'} trading for ${nameOf(r)}`; }],
  take: ['people', (c, by, id, kind, what) => {
    const r = target(c, by, id); const s = r.s; let say; const gone = (x) => x || stop('They do not have that any more.');
    if (kind === 'cash') { const got = takeCash(r, int(what, 1, 1e9, 'amount')); if (!got) stop('They have no money to take.'); say = fmt(got); } else if (kind === 'item') say = `${itemName(gone(takeItem(s, what))).toLowerCase()}`; else if (kind === 'pet') say = petTitle(gone(takePet(r, what))); else if (kind === 'style') { one(STYLE, what); gone(takeStyle(s, what)); say = STYLE[what].name.toLowerCase(); } else if (kind === 'ride') { one(RIDES, what); gone(takeRide(c, r, what)); say = RIDES[what].name.toLowerCase(); } else if (kind === 'fur') { one(FURNITURE, what); gone(takeFur(c, r, what)); say = FURNITURE[what].name.toLowerCase(); } else if (kind === 'tickets') { const n = Math.min(s.tickets, int(what, 1, 1e6, 'number of tickets')); s.tickets -= n; say = some(n, 'ticket'); } else if (kind === 'loan') { if (!s.loan) stop('They have no loan at the bank.'); say = null; s.loan = 0; } else stop('Pick what to take.');
    after(c, r); return say === null ? `forgave the bank loan of ${nameOf(r)}` : `took ${say} from ${nameOf(r)}`;
  }],

  // ---- prices and earning ----
  values: ['money', (c, by, raw) => {
    const was = c.values; c.values = useValues(raw); const diff = []; for (const kind in VALUE_KINDS) for (const id in VALUE_KINDS[kind]) if (was[kind]?.[id] !== c.values[kind]?.[id]) diff.push([kind, id]); if (!diff.length) return { log: null, more: 'Nothing changed.' }; c.all({ t: 'values', values: c.values });
    // Anyone in the middle of a trade sees the new values and has to say yes again.
    for (const t of c.trades.values()) if (t.state === 'open') { t.ok = {}; t.ver++; t.lock = c.now() + 2000; c.sendTrade(t); }
    const [k, id] = diff[0]; const x = VALUE_KINDS[k][id]; const line = diff.length > 1 ? `${diff.length} things have a new value in trades` : k === 'finishes' ? `${FINISH[id].name} things are now worth ${valueOf(k, id)} times as much in trades` : `New value in trades: ${x.name || x[0]}, ${fmt(valueOf(k, id))}`; c.news('swap', line); return `changed trade values. ${line}`;
  }],
  speed: ['money', (c, by, k, x) => { one(SPEEDS, k); const v = SPEED_X.find((o) => o[0] === Number(x)) || stop('Pick how fast.'); c.speeds[k] = v[0]; return `set ${SPEEDS[k][0].toLowerCase()} to ${v[1].toLowerCase()}`; }],
  start: ['money', (c, by, n) => { c.rules.start = int(n, 0, START_MAX, 'amount'); return `set the money for new players to ${fmt(c.rules.start)}`; }],
  limit: ['money', (c, by, k, n) => { const [, lo, hi, what] = one(LIMITS, k, 'a setting'); c.rules[k] = int(n, lo, hi, 'number'); c.fresh.city = c.fresh.people = true; return `set ${what.toLowerCase()} to ${k === 'keep' ? fmt(c.rules[k]) : `${c.rules[k]}%`}`; }],
  // The victim gets back what the thief kept. What Sly kept comes from the city.
  robBack: ['money', (c, by, id) => { const x = c.crime.list.find((q) => q.id === id) || stop('That robbery is not on the list any more.'); if (!x.lost) stop('Nothing was lost there.'); if (x.back) stop('That was already given back.'); const v = c.people[x.victim] || stop('They do not live here any more.'); const r = x.thief && c.people[x.thief]; if (r) { takeCash(r, x.lost); after(c, r); } v.put(x.lost, 'cash'); after(c, v); x.back = true; tellOne(c, v.id, 'You got your money back', `${fmt(x.lost)} is back in your pocket.`); return `gave ${nameOf(v)} back the ${fmt(x.lost)} that ${x.thiefName} took`; }],
  // Every price there is, see net/tune.js. What is not in the list has its normal price.
  tune: ['money', (c, by, raw) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) stop('Pick a price first.'); const next = {}; for (const k in ENTRIES) if (has(raw, k)) { const e = ENTRIES[k]; if (typeof raw[k] !== 'number' || !Number.isFinite(raw[k]) || raw[k] < e.lo || raw[k] > e.hi) stop(`${e.label} has to be from ${sayPrice(e, e.lo)} to ${sayPrice(e, e.hi)}.`); next[k] = tidyNumber(e, raw[k]); }
    const [bad] = wrongWith(next); if (bad) stop(bad.text); const tops = Object.fromEntries(BIZ_ORDER.map((id) => [id, topPrice(id, c.shops[id])]));
    const was = c.tune; c.tune = useTune(next); const diff = Object.keys(ENTRIES).filter((k) => was[k] !== c.tune[k]); if (!diff.length) return { log: null, more: 'Nothing changed.' }; c.all({ t: 'tune', tune: c.tune });
    // When people pay more or less than before, the price at the counter moves along, so no company suddenly stands empty.
    for (const id of BIZ_ORDER) { const s = c.shops[id]; const top = topPrice(id, s); if (!started(s)) { s.price = BIZ[id].start; if (id === 'hotel') s.fee = BIZ.hotel.fee; } else if (top !== tops[id]) { const { step } = BIZ[id]; const now = Math.max(step, Math.min(top, Math.round((s.price * top) / tops[id] / step) * step)); if (now !== s.price) { s.price = now; if (s.boss) tellOne(c, s.boss, companyName(id, s), `Prices in the city changed, so yours is ${fmt(now)} now. You can change it at the company.`); } } }
    for (const r of Object.values(c.people)) { r.changed(true); if (c.on.has(r.id)) c.push(r); } c.fresh.city = c.fresh.people = c.fresh.homes = true; const say = (k) => { const e = ENTRIES[k]; return `${e.label}, ${sayPrice(e, e.obj[e.prop])}`; };
    c.news('coin', diff.length > 1 ? `${diff.length} prices in the city changed` : `A new price in the city: ${say(diff[0])}`); return `changed ${some(diff.length, 'price')}. ${diff.slice(0, 4).map(say).join('. ')}${diff.length > 4 ? `, and ${diff.length - 4} more` : ''}`;
  }],
  loanOff: ['money', (c, by, id) => { const x = dropBy(c.loans, (l) => l.id === id) || stop('That loan is gone.'); sums(c, x.from, x.to); return `ended the loan from ${nameOf(c.people[x.from])} to ${nameOf(c.people[x.to])}`; }],

  // ---- the city itself ----
  weather: ['city', (c, by, id) => { c.weather = (one(WEATHER, id, 'the weather'), id); c.fresh.city = true; return `changed the weather to ${WEATHER[id].name.toLowerCase()}`; }],
  forecast: ['city', (c, by, id) => { c.forecast = (one(WEATHER, id, 'the weather'), id); c.fresh.city = true; return `changed tomorrow's weather to ${WEATHER[id].name.toLowerCase()}`; }],
  time: ['city', (c, by, h) => { const to = Math.max(DAY_START, Math.min(DAY_END - 5, int(h, 8, 21, 'hour') * 60)); if (to > c.minute) c.trade(to - c.minute); c.minute = to; /* the hours in between still count as open hours */ c.fresh.city = true; return `set the clock to ${c.minute / 60 > 12 ? c.minute / 60 - 12 : c.minute / 60} ${c.minute >= 720 ? 'PM' : 'AM'}`; }],
  // The companies sell what they would have sold in the rest of the day, or a skipped day would cost their owners money.
  nextDay: ['city', (c) => { c.trade(DAY_END - c.minute); c.rollDay(); return `skipped to day ${c.day}`; }],
  fund: ['city', (c, by, id, n) => { const p = one(PROJECTS, id, 'a project'); const q = c.projects[id]; if (q.built) stop('It is already built.'); const add = Math.min(int(n, 1, 1e6, 'amount'), Math.ceil(p.cost - q.raised)); q.raised = Math.min(p.cost, cents(q.raised + add)); c.checkProjects(); c.fresh.city = true; return `put ${fmt(add)} into the ${p.name.replace(/^The /, '')}`; }],
  build: ['city', (c, by, id) => { const p = one(PROJECTS, id, 'a project'); if (c.projects[id].built) stop('It is already built.'); c.projects[id].raised = p.cost; c.checkProjects(); c.fresh.city = true; return `built the ${p.name.replace(/^The /, '')}`; }],
  shopFix: ['city', (c, by, id) => { const s = shop(c, id); if (!s.broken) stop('Nothing is broken there.'); s.broken = false; return `fixed ${call(c, id)}`; }],
  shopLevel: ['city', (c, by, id, n) => { const s = owned(c, id); s.level = int(n, 1, 3, 'level'); s.up = null; s.price = Math.min(s.price, topPrice(id, s)); clearUp(c, id); c.roomChanged(roomFor(id)); for (const k in s.shares) if (c.people[k]) after(c, c.people[k]); return `set ${call(c, id)} to level ${s.level}`; }],
  shopPrice: ['city', (c, by, id, n) => { const s = owned(c, id); const v = Number(n); const top = topPrice(id, s); if (!(v >= BIZ[id].step && v <= top)) stop(`The price has to be from ${fmt(BIZ[id].step)} to ${fmt(top)}.`); s.price = Math.round(v / BIZ[id].step) * BIZ[id].step; return `set the price at ${call(c, id)} to ${fmt(s.price)}`; }],
  shopName: ['city', (c, by, id, name) => { const s = owned(c, id); const was = call(c, id); s.name = saneText(name, 20) || null; return `changed the name of ${was} to ${call(c, id)}`; }],
  // Gives somebody shares that belong to somebody else. Who loses them is paid by the city.
  shareMove: ['city', (c, by, id, from, to, n) => {
    const s = shop(c, id); const r = target(c, by, to); if (r.out) stop('They are removed from the city.'); if (!started(s)) { s.shares[r.id] = SHARES; for (const k in s.pool) if (c.people[k]) { c.people[k].put(s.pool[k]); c.push(c.people[k]); } s.pool = {}; tidy(c, id, true); after(c, r); c.all({ t: 'opened', id }); return `gave ${nameOf(r)} ${call(c, id)}`; }
    const o = from === CITY ? null : person(c, from); if (from === to) stop('Pick two different people.'); const k = int(n, 1, sharesOf(s, from) || 1, 'number of shares'); if (k > sharesOf(s, from)) stop('They do not have that many shares.'); s.shares[from] -= k; s.shares[r.id] = sharesOf(s, r.id) + k; if (o) { o.put(cents(k * sharePrice(id, s))); after(c, o); tellOne(c, o.id, companyName(id, s), `${some(k, 'share')} went to somebody else. The city paid you for them.`); } tidy(c, id); after(c, r); return `moved ${some(k, 'share')} of ${call(c, id)} from ${o ? nameOf(o) : 'the city'} to ${nameOf(r)}`;
  }],
  shopFree: ['city', (c, by, id) => { const s = owned(c, id); const what = call(c, id); const l = Object.keys(s.shares).filter((k) => c.people[k]); for (const k of l) { const r = c.people[k]; r.put(cents(s.shares[k] * sharePrice(id, s))); tellOne(c, k, companyName(id, s), 'The city bought this company back. You got what your shares are worth.'); } closeDown(c, id); for (const k of l) after(c, c.people[k]); return `put ${what} up for sale again`; }],
  // Somebody who goes away for a while keeps their shares: the week only starts counting after this.
  away: ['homes', (c, by, id, days) => { const r = person(c, id); if (r.out) stop('They are removed from the city.'); const d = int(days, 0, 60, 'number of days'); r.s.leave = d ? c.now() + d * 864e5 : 0; r.s.warned = false;
    // Their week was over already, so what is still for sale because of that is theirs again.
    if (d) for (const k of BIZ_ORDER) { const s = c.shops[k]; if (s.gone[id]) { delete s.gone[id]; delete s.sale[id]; c.fresh.city = true; } } c.fresh.people = true; return d ? `wrote down that ${nameOf(r)} is away for ${some(d, 'day')}` : `took the away note of ${nameOf(r)} down`; }],

  // ---- houses, stands, the market, crews and the season ----
  houseOut: ['homes', (c, by, id) => {
    const r = target(c, by, id); const h = r.s.house || stop('They have no house.'); const where = plotName(plotOf(h.plot)); const back = houseWorth(h); emptyHouse(c, r); r.put(back); after(c, r); tellOne(c, id, 'Your house', `You moved out of ${where}. You got the money back.`); return { log: `moved ${nameOf(r)} out of ${where}`, more: `They got ${fmt(back)} back. Their garden things are in their storage.` };
  }],
  houseGive: ['homes', (c, by, place, id) => {
    const p = plot(place); const r = target(c, by, id); if (r.out) stop('They are removed from the city.'); if (taken(c, place)) stop('Somebody already has that place.'); if (r.s.house) stop(`${nameOf(r)} already has a house.`); const n = PLOTS.indexOf(p);
    r.s.house = { plot: place, size: 'cabin', paid: 0, wall: n % HOUSE_WALLS.length, roof: (n * 3) % HOUSE_ROOFS.length, door: n % HOUSE_DOORS.length, garden: [], likes: 0, notes: [] }; r.s.hotel = null; after(c, r); c.fresh.homes = true; tellOne(c, id, 'You have a house!', `${plotName(p)} is yours now.`); return `gave ${nameOf(r)} the house at ${plotName(p)}`;
  }],
  houseSize: ['homes', (c, by, id, size) => { const r = target(c, by, id); one(HOUSES, size, 'a size'); if (!r.s.house) stop('They have no house.'); r.s.house.size = size; after(c, r); c.fresh.homes = true; return `made the house of ${nameOf(r)} a ${HOUSES[size].name.toLowerCase()}`; }],
  hotelFee: ['homes', (c, by, n) => { const s = c.shops.hotel; if (!started(s)) stop('Nobody owns the hotel yet.'); setFee(c, int(n, 1, FEE_MAX, 'price')); if (s.boss) tellOne(c, s.boss, companyName('hotel', s), `A night costs ${fmt(s.fee)} now.`); return `set a night in the hotel to ${fmt(s.fee)}`; }],
  hotelOut: ['homes', (c, by, id) => { const r = target(c, by, id); if (!r.s.hotel) stop('They are not in the hotel.'); c.checkOut(r, 'left'); return `checked ${nameOf(r)} out of the hotel`; }],
  standOut: ['homes', (c, by, id) => { const r = target(c, by, id); if (!r.s.stand) stop('They have no stand.'); r.s.stand = null; after(c, r); return `took down the stand of ${nameOf(r)}`; }],
  saleOut: ['homes', (c, by, id) => { const i = c.stall.findIndex((x) => x.id === id); if (i < 0) stop('It is not there any more.'); const r = target(c, by, c.stall[i].by); const [l] = c.stall.splice(i, 1); const what = goodsName(l.goods).toLowerCase(); c.hand(r, l.goods, 'The market', 'Back from the market.'); after(c, r); c.fresh.city = true; return `took ${what} from ${nameOf(r)} off the market`; }],
  lotOut: ['homes', (c, by, id) => { const now = !!c.sale && c.sale.lot.id === id; const l = now ? c.sale.lot : c.lots.find((x) => x.id === id) || stop('That auction is over.'); const r = l.by ? target(c, by, l.by) : null; if (now) { refund(c); c.sale = null; c.nextSale = 12; } else c.lots = c.lots.filter((x) => x !== l); if (r) { c.hand(r, l.goods, 'The auction house', 'Back from the auction.'); after(c, r); } c.fresh.square = true; return `stopped an auction${r ? ` of ${nameOf(r)}` : ''}`; }],
  museumOut: ['homes', (c, by, id, uid) => { const r = target(c, by, id); const it = dropBy(r.s.lent, (x) => x.uid === uid) || stop('The museum does not have that.'); c.hand(r, { cash: 0, items: [it], style: [], fur: [], rides: [], pets: [] }, 'The museum', 'Back from the museum.'); after(c, r); return `sent ${itemName(it).toLowerCase()} back from the museum to ${nameOf(r)}`; }],
  crewName: ['homes', (c, by, id, name) => { const w = crew(c, id); const n = text(name, 16, 3); if (Object.values(c.crews).some((x) => x !== w && x.name.toLowerCase() === n.toLowerCase())) stop('There is already a crew with that name.'); const was = w.name; w.name = n; return `changed the name of the crew ${was} to ${n}`; }],
  crewColor: ['homes', (c, by, id, color) => { const w = crew(c, id); if (!CREW_COLORS.includes(color)) stop('Pick a colour.'); w.color = color; return `changed the colour of the crew ${w.name}`; }],
  crewLead: ['homes', (c, by, id, who) => { const w = crew(c, id); if (!w.ids.includes(who)) stop('They are not in that crew.'); w.owner = who; tellOne(c, who, w.name, 'You lead this crew now.'); return `made ${nameOf(c.people[who])} the leader of ${w.name}`; }],
  crewOut: ['homes', (c, by, who) => { const r = target(c, by, who); const w = crewOf(c, who) || stop('They are not in a crew.'); quitCrew(c, who); tellOne(c, who, w.name, 'You are no longer in this crew.'); return `took ${nameOf(r)} out of ${w.name}`; }],
  crewPoints: ['homes', (c, by, id, n) => { const w = crew(c, id); setPoints(c, w, int(n, 0, 1e6, 'number of points')); return `set ${w.name} to ${some(crewPoints(w), 'point')}`; }],
  crewClose: ['homes', (c, by, id) => { const w = crew(c, id); for (const q of [...w.ids]) { quitCrew(c, q); tellOne(c, q, w.name, 'This crew was closed.'); } return `closed the crew ${w.name}`; }],
  cupNow: ['homes', (c, by, id) => { const w = crew(c, id); if (w.done) stop('That crew has the cup of this week already.'); reach(c, w, true); return `gave ${w.name} the crew cup of this week`; }],
  crewGoal: ['homes', (c, by, n) => { c.crewEach = int(n, CREW_GOAL_MIN, CREW_GOAL_MAX, 'number of points'); c.fresh.club = true; return `set the weekly goal of crews to ${some(c.crewEach, 'point')} for each member`; }],
  crewWeek: ['homes', (c) => { newWeek(c, true); return 'started a new week for all crews'; }],
  points: ['homes', (c, by, id, n) => { const r = target(c, by, id); const to = int(n, 0, 1e6, 'number of points'); const s = r.s; if (s.season?.id !== c.season) s.season = { id: c.season, n: 0, cups: 0 }; if (to > s.season.n) season(c, r, to - s.season.n); else s.season.n = to; after(c, r); c.fresh.club = true; return `set ${nameOf(r)} to ${some(to, 'season point')}`; }],
  // Cups that people already won stay, and nobody wins the same cup twice in one month.
  seasonEnd: ['homes', (c) => { if (!ranking(c).length) stop('Nobody has points yet.'); newSeason(c, c.season); for (const id in c.people) { const r = c.people[id]; if (r.s.season?.id === c.season) { r.s.season.n = 0; r.changed(); c.push(r); } } c.fresh.club = true; c.news('trophy', 'A new season starts now. Everybody is back at zero points!'); return 'ended the season, and everybody starts again at zero'; }],
  record: ['homes', (c, by, what) => { if (what === 'kart') { c.lap = null; c.fresh.park = true; } else if (what === 'work') { c.workBest = {}; c.fresh.work = true; } else stop('Pick a record first.'); return `cleared the ${what === 'kart' ? 'kart record' : 'Work Town records'}`; }],

  // ---- rules that are on or off. Each has its own permission. ----
  rule: [(k) => (has(RULES, k) ? RULES[k][1] : OWN), (c, by, k, on) => { one(RULES, k, 'a setting'); c.rules[k] = !!on; c.fresh.city = true; if (k === 'closed' && on) for (const id of [...c.on.keys()]) if (!c.people[id].role) c.kick(c.people[id], 'The city is closed for a break. Try again later.'); if (k === 'trades' && !on) for (const t of [...c.trades.values()]) c.endTrade(t, 'Trading was switched off'); if (!on && (k === 'robbery' || k === 'sly')) c.stopRuns(k === 'sly'); return `switched ${on ? 'on' : 'off'}: ${RULES[k][2]}`; }],

  // ---- only for the owner, on the dashboard ----
  roleNew: [OWN, (c, by, name) => { const n = text(name, 16, 2); if (/^owner$/i.test(n) || Object.values(c.roles).some((r) => r.name.toLowerCase() === n.toLowerCase())) stop('There is already a role with that name.'); if (Object.keys(c.roles).length >= 12) stop('Twelve roles is the most.'); const id = `r${c.nextId++}`; c.roles[id] = { id, name: n, color: ROLE_COLORS[Object.keys(c.roles).length % ROLE_COLORS.length], can: [] }; return { log: `made the role ${n}`, role: id }; }],
  roleSet: [OWN, (c, by, id, d) => { const r = one(c.roles, id, 'a role'); const next = saneRole({ ...r, ...d }, id); if (/^owner$/i.test(next.name) || Object.values(c.roles).some((x) => x !== r && x.name.toLowerCase() === next.name.toLowerCase())) stop('There is already a role with that name.'); c.roles[id] = next; tellRoles(c); return `changed the role ${next.name}. It can: ${next.can.map((p) => PERMS[p][0].toLowerCase()).join(', ') || 'nothing yet'}`; }],
  roleDrop: [OWN, (c, by, id) => { const r = one(c.roles, id, 'a role'); for (const q in c.people) if (c.people[q].role === id) c.people[q].role = null; delete c.roles[id]; tellRoles(c); return `deleted the role ${r.name}`; }],
  role: [OWN, (c, by, id, role) => { const r = person(c, id); if (role && role !== 'owner') one(c.roles, role, 'a role'); r.role = role || null; tellRoles(c); return role ? `gave ${nameOf(r)} the role ${role === 'owner' ? 'Owner' : c.roles[role].name}` : `took the role of ${nameOf(r)} away`; }],
  accountNew: [OWN, (c, by, name, role) => { const why = c.nameTaken(name); if (why) stop(why); if (Object.keys(c.people).length >= PEOPLE_MAX) stop('This city is full.'); if (role) one(c.roles, role, 'a role'); const r = c.newPerson(name, {}); r.role = role || null; return { log: `added the account ${nameOf(r)}`, code: c.newSignCode(r), person: r.id }; }],
  signCode: [OWN, (c, by, id) => { const r = person(c, id); if (r.out) stop('Let them back in first.'); return { log: `made a sign-in code for ${nameOf(r)}`, code: c.newSignCode(r), person: id }; }],
  signOut: [OWN, (c, by, id) => { const r = person(c, id); r.keys = []; c.kick(r, 'You were signed out. Ask for a sign-in code to come back.'); return `signed ${nameOf(r)} out on every device`; }],
  accountDrop: [OWN, (c, by, id, name) => { const r = person(c, id); if (String(name ?? '').trim().toLowerCase() !== nameOf(r).toLowerCase()) stop('Type the name exactly to delete the account.'); c.forget(r); return `deleted the account ${nameOf(r)} for good`; }],
  cityName: [OWN, (c, by, name) => { c.name = text(name, 24, 2); c.fresh.city = true; return `named the city ${c.name}`; }],
  invite: [OWN, (c, by, words) => { const k = tidyCode(words).slice(0, 6); if (k.length !== 6) stop('The invite code has to be 6 letters or numbers.'); c.newInvite(k); return 'changed the invite code'; }],
  most: [OWN, (c, by, n) => { c.rules.max = int(n, 1, PEOPLE_MAX, 'number of people'); return `set the most people in the city to ${c.rules.max}`; }],
};
// Everybody with a changed role hears about it right away, so their Admin button comes or goes.
function tellRoles(c) { for (const id of c.on.keys()) c.send(id, { t: 'role', role: roleOf(c, c.people[id]) }); c.fresh.people = true; }

const allowed = (by, perm) => !!by && (perm === OWN ? by.owner && by.dash : by.owner || by.can.includes(perm));
export function control(c, by, name, args) {
  if (!has(CONTROLS, name)) return no('Unknown control.'); if (!Array.isArray(args)) args = []; const [p, run] = CONTROLS[name]; if (!allowed(by, typeof p === 'function' ? p(args[0]) : p)) return no('Your role does not allow that.');
  try {
    const got = run(c, by, ...args.slice(0, 5)); const { log, undo, ...rest } = typeof got === 'string' ? { log: got } : got;
    if (log) c.note({ kind: 'control', by: by.id, who: by.name, text: log, ...(undo ? { undo } : {}) }); c.dirty = true; c.flush(); return { ok: true, did: log, ...rest };
  } catch (e) { if (e instanceof Stop) return no(e.message); throw e; }
}

// ---- what each page shows ----
const hist = (c, l) => {
  const n = (id) => (id && has(c.people, id) ? nameOf(c.people[id]) : id === null ? 'The auction house' : 'Somebody'); const things = (x) => [x.cash ? fmt(x.cash) : '', ...(x.items || []).map((i) => inWords(String(i))), ...(x.style || []).map((i) => STYLE[i] && inWords(STYLE[i].name)), ...(x.fur || []).map((i) => FURNITURE[i] && inWords(FURNITURE[i].name)), ...(x.rides || []).map((i) => RIDES[i] && inWords(RIDES[i].name)), ...(x.pets || []), ...Object.entries(x.shares || x.slices || {}).map(([k, v]) => `${some(v, 'share')} of the ${BIZ[k]?.name}`)].filter(Boolean).join(', ') || 'nothing';
  const say = { control: () => `${l.who} ${l.text}`, tip: () => `${n(l.from)} tipped ${n(l.to)} ${fmt(l.value)}`, gift: () => `${n(l.from)} gave ${n(l.to)} ${things(l)}`, trade: () => `${n(l.a)} gave ${n(l.b)} ${things(l.gave)} and got ${things(l.got)}`, stall: () => `${n(l.to)} bought ${inWords(String(l.what))} from ${n(l.from)} for ${fmt(l.price)}`, auction: () => `${n(l.to)} won ${inWords(String(l.what))} from ${n(l.from)} for ${fmt(l.price)}`, send: () => `${n(l.from)} sent ${n(l.to)} ${fmt(l.value)}`, rob: () => (l.value ? `${n(l.to)} robbed ${n(l.from)} and kept ${fmt(l.value)}` : `${n(l.to)} tried to rob ${n(l.from)} and failed`), loan: () => `${n(l.from)} lent ${n(l.to)} ${fmt(l.value)}`, shares: () => (l.from ? (l.price ? `${n(l.to)} bought ${some(l.n, 'share')} of the ${l.what} from ${l.from === CITY ? 'the city' : n(l.from)} for ${fmt(l.price)}` : `${n(l.from)} gave ${n(l.to)} ${some(l.n, 'share')} of the ${l.what}`) : `${n(l.to)} bought ${some(l.n, 'share')} of the ${l.what} for ${fmt(l.price)}`), company: () => `${n(l.from)} sold the ${l.what} for ${fmt(l.value)}`, rent: () => `${n(l.from)} paid ${n(l.to)} ${fmt(l.value)} rent`, values: () => `${n(l.by)} changed trade values`, removed: () => `${n(l.by)} removed ${n(l.who)}`, 'let back': () => `${n(l.by)} let ${n(l.who)} back in` }[l.kind];
  return { at: l.at, text: say ? say() : l.kind, undo: !!l.undo, undone: !!l.undone, kind: l.kind };
};
const about = (l, id) => [l.by, l.from, l.to, l.a, l.b, l.who].includes(id) || l.undo?.some((u) => u.id === id);
const row = (c, r) => ({ id: r.id, name: nameOf(r), look: r.s.player.look, shirt: r.s.player.look.shirt, level: r.s.level, worth: Math.round(r.net()), on: c.on.has(r.id), seen: r.seen, out: r.out, rest: r.rest > c.now() ? r.rest : 0, mute: r.mute > c.now() ? r.mute : 0, noTrade: r.noTrade, role: r.role, tag: roleOf(c, r)?.tag || null });
const rulesFor = (c, by, ...perms) => Object.fromEntries(Object.keys(RULES).filter((k) => perms.includes(RULES[k][1])).map((k) => [k, c.rules[k]]));
const left = (c, t) => Math.max(0, Math.round((t - c.now()) / 1000));
const peopleList = (c) => c.folk().map((r) => ({ id: r.id, name: nameOf(r) })).sort((a, b) => a.name.localeCompare(b.name));

const VIEWS = {
  city: (c, by) => ({ weather: c.weather, forecast: c.forecast, minute: c.minute, pause: c.rules.pause, money: Math.round(c.folk().reduce((a, r) => a + r.net(), 0)), goal: { text: GOALS_CITY.find((g) => g.key === c.goal.key).name(c.goal.max), n: Math.round(c.goal.n) }, hello: c.rules.hello, invite: c.code, feed: c.feed.slice(-8).reverse().map((f) => ({ at: f.at, text: f.text })) }),
  events: (c, by) => ({
    now: Object.keys(EVENTS).filter((k) => EVENTS[k](c)).map((k) => ({ id: k, name: k === 'live' ? { rain: 'Coin rain', race: 'Street race' }[c.live.kind] || 'Auction' : k === 'busy' ? BUSY[c.busy.id].name : { race: 'Kart race', floor: 'Colour floor', quiz: 'Money quiz', big: 'Giant fish', hide: 'Hide and seek', fire: 'City fire', party: 'City party' }[k], left: left(c, k === 'live' ? c.live.end : EVENTS[k](c).until) })), sale: c.sale && { name: goodsName(c.sale.lot.goods || { items: [c.sale.lot.house] }), bid: c.sale.bid }, waiting: c.lots.length,
    goal: { key: c.goal.key, text: GOALS_CITY.find((g) => g.key === c.goal.key).name(c.goal.max), n: Math.round(c.goal.n), max: c.goal.max }, rules: rulesFor(c, by, 'events'), calm: !c.events, evening: eveningNow(c),
  }),
  players: (c) => ({ list: Object.values(c.people).map((r) => row(c, r)).sort((a, b) => b.on - a.on || !!a.out - !!b.out || b.seen - a.seen) }),
  person: (c, by, id) => {
    const r = person(c, id); const s = r.s; const w = crewOf(c, id); const thing = (it) => ({ uid: it.uid, name: itemName(it), stars: it.stars, value: thingValue(it) }); const count = {}; for (const f of [...s.home.store, ...s.home.items.map((i) => i.id), ...(s.house?.garden || []).map((i) => i.id)]) count[f] = (count[f] || 0) + 1;
    return { ...row(c, r), rank: RANKS[r.rankIndex()].name, rankNow: r.rankIndex(), lifted: ((l) => (l && (by.owner || l.by === by.id) ? { at: l.at, text: l.text } : null))(lifted(c, id)), cash: s.cash, savings: s.savings, loan: s.loan, shares: Math.round(r.sharesValue()), home: r.home(), leave: s.leave > c.now() ? s.leave : 0, tickets: s.tickets, maps: s.maps, hearts: s.hearts, title: titleName(s.title), joined: r.joined, crew: w && { id: w.id, name: w.name }, house: s.house && { where: plotName(plotOf(s.house.plot)), size: HOUSES[s.house.size].name }, stand: !!s.stand, season: s.season?.id === c.season ? s.season.n : 0, gifts: c.gifts.filter((g) => g.to === id).length,
      items: [...s.shelf, ...s.show, ...s.lent].map(thing), pets: s.pals.map((p) => ({ uid: p.uid, name: petTitle(p) })), style: s.style.map((k) => [k, STYLE[k].name]), rides: s.rides.map((k) => [k, RIDES[k].name]), fur: Object.entries(count).map(([k, n]) => [k, FURNITURE[k].name, n]), companies: BIZ_ORDER.filter((k) => c.shops[k].shares[id]).map((k) => [companyName(k, c.shops[k]), c.shops[k].shares[id]]), debts: s.debts.map((d) => ({ mine: d.mine, who: d.who, left: d.left })),
      log: allowed(by, 'log') ? c.log.filter((l) => about(l, id)).slice(-25).reverse().map((l) => hist(c, l)) : null, safe: by.owner || (!r.role && r.id !== by.id) };
  },
  money: (c, by) => ({ values: c.values, tune: c.tune, speeds: c.speeds, start: c.rules.start, limits: Object.fromEntries(Object.keys(LIMITS).map((k) => [k, c.rules[k]])), robs: [...c.crime.list].reverse().slice(0, 30), rules: rulesFor(c, by, 'money'), loans: c.loans.map((l) => ({ id: l.id, from: nameOf(c.people[l.from]), to: nameOf(c.people[l.to]), n: l.n, left: l.left })) }),
  homes: (c, by) => ({
    people: peopleList(c), homes: allowed(by, 'homes') && { rules: rulesFor(c, by, 'homes'), plots: PLOTS.map((p) => { const o = owner(c, p.id); return { id: p.id, where: plotName(p), price: p.price, owner: o && { id: o.id, name: nameOf(o), size: o.s.house.size } }; }), guests: c.folk().filter((r) => r.s.hotel).map((r) => ({ id: r.id, name: nameOf(r) })), fee: c.shops.hotel.fee, hotel: started(c.shops.hotel), stands: c.folk().filter((r) => r.s.stand).map((r) => ({ id: r.id, name: nameOf(r), words: r.s.stand.words })), stall: c.stall.map((l) => ({ id: l.id, what: goodsName(l.goods), name: l.name, price: l.price })), lots: [...(c.sale ? [{ ...c.sale.lot, now: c.sale.bid }] : []), ...c.lots].map((l) => ({ id: l.id, what: goodsName(l.goods || { items: [l.house] }), name: l.name, start: l.start, now: l.now })), museum: lent(c).map((x) => ({ id: x.by, name: x.name, uid: x.it.uid, what: itemName(x.it) })) },
    city: allowed(by, 'city') && { shops: BIZ_ORDER.map((id) => { const s = c.shops[id]; return { id, name: BIZ[id].name, called: companyName(id, s), owned: started(s), cost: BIZ[id].cost, pool: poolSum(s), broken: s.broken, level: s.level, price: s.price, top: topPrice(id, s), step: BIZ[id].step, worth: Math.round(worthOf(id, s)), last: s.last && s.last.profit, boss: s.boss, shares: Object.entries(s.shares).map(([k, n]) => [k, k === CITY ? 'The city' : nameOf(c.people[k]), n, s.sale[k] || 0]).sort((a, b) => b[2] - a[2]) }; }), projects: Object.keys(PROJECTS).map((id) => ({ id, name: PROJECTS[id].name, cost: PROJECTS[id].cost, raised: c.projects[id].raised, built: c.projects[id].built })) },
  }),
  crews: (c, by) => ({ rules: rulesFor(c, by, 'homes'), people: peopleList(c), crews: Object.values(c.crews).map((w) => ({ id: w.id, name: w.name, color: w.color, owner: w.owner, wins: w.wins, n: crewPoints(w), goal: goalOf(c, w), done: !!w.done, row: w.row, ids: w.ids.map((id) => [id, nameOf(c.people[id]), w.pts[id] || 0]) })).sort((a, b) => a.name.localeCompare(b.name)), each: c.crewEach, most: CREW_MAX, week: weekEnd(c.week), cup: c.cup, season: { name: seasonName(c.season), list: ranking(c).slice(0, 20).map((r) => [r.id, nameOf(r), r.s.season.n]), champ: c.champ }, kart: c.lap, work: Object.keys(c.workBest).length }),
  chat: (c, by) => ({ chat: allowed(by, 'chat') && { rules: rulesFor(c, by, 'chat'), words: c.rules.words, list: [...c.chat].reverse(), muted: Object.values(c.people).filter((r) => r.mute > c.now()).map((r) => ({ id: r.id, name: nameOf(r), left: left(c, r.mute) })) }, log: allowed(by, 'log') && [...c.log].reverse().slice(0, 150).map((l) => hist(c, l)) }),
  accounts: (c) => ({ list: Object.values(c.people).map((r) => ({ ...row(c, r), devices: r.keys.length, joined: r.joined, code: c.codes.some((q) => q.id === r.id && q.until > c.now()) })).sort((a, b) => (b.role === 'owner') - (a.role === 'owner') || !!b.role - !!a.role || a.name.localeCompare(b.name)), roles: Object.values(c.roles).map((r) => ({ ...r, n: Object.values(c.people).filter((q) => q.role === r.id).length })) }),
  prices: (c) => ({ tune: c.tune }),
  settings: (c, by) => ({ rules: { ...rulesFor(c, by, null, 'chat', 'money', 'homes', 'events') }, max: c.rules.max, invite: c.code, name: c.name }),
};
export function view(c, by, page, arg) {
  if (!by) return no('You have no role in this city.'); if (!has(VIEWS, page) || !pageOpen(page === 'person' ? 'players' : page, by)) return no('Your role does not open that page.');
  try { return { page, head: { city: c.name, on: c.on.size, all: c.folk().length, day: c.day }, ...VIEWS[page](c, by, arg) }; } catch (e) { if (e instanceof Stop) return no(e.message); throw e; }
}

// This is also a part of the city, so its rules and roles are saved with everything else.
export default {
  name: 'control',
  load(c, d) {
    c.rules = saneRules(d?.rules); if (d?.rules && !d.eased && c.rules.keep === 50) c.rules.keep = LIMITS.keep[0]; /* robbing became easier, and 50 was the old number */ c.speeds = Object.fromEntries(Object.keys(SPEEDS).map((k) => [k, SPEED_X.some((o) => o[0] === d?.speeds?.[k]) ? d.speeds[k] : 1])); c.codes = (Array.isArray(d?.codes) ? d.codes : []).filter((q) => q.until > c.now());
    c.roles = {}; if (d?.roles) for (const [id, r] of Object.entries(d.roles)) c.roles[id] = saneRole(r, id); else { c.roles.admin = { ...NEW_ROLE, can: [...NEW_ROLE.can] }; /* A city from before roles had one admin. That was the owner. */ if (d?.admin && c.people[d.admin]) c.people[d.admin].role = 'owner'; }
    for (const id in c.people) { const r = c.people[id]; if (r.role && r.role !== 'owner' && !c.roles[r.role]) r.role = null; }
  },
  pack(c) { return { eased: true, rules: c.rules, speeds: c.speeds, codes: c.codes, roles: c.roles }; },
  actions: {},
};
