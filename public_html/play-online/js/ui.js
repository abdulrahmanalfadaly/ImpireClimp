// Every screen and menu. Screens are plain HTML, and `data-a` names the action a button runs.
import { fmt } from './state.js';
import { ITEMS, CONDITIONS, PAINTS, BIZ, BIZ_ORDER, LEVELS, BREAKS, RIDES, WEATHER, LESSONS, DAY_START, DAY_END } from './data.js';
import { HAIRS, SHIRTS, SKINS } from './models.js';
import { RUSH, xpFor } from './content.js';

export const I = {
  shield: '<path d="M12 3l7.500 2.800v5.400c0 4.500-3 8-7.500 9.800-4.500-1.800-7.500-5.300-7.500-9.800V5.800zM12 8v4.500M12 15.800v.2"/>', cash: '<rect x="2.500" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.800"/><path d="M6 9.500v5M18 9.500v5"/>', bag: '<path d="M9 3h6l-1.500 4C17.500 9 20 12.500 20 16c0 3-2.500 5-8 5s-8-2-8-5c0-3.500 2.500-7 6.500-9zM9.500 7h5M12 11.500v5M10 14h4"/>',
  back: '<path d="M14.5 5 7.500 12l7 7"/>', map: '<path d="M3 6.500 9 4l6 2.5L21 4v13.500L15 20l-6-2.5L3 20zM9 4v13.500M15 6.500V20"/>', job: '<rect x="3" y="7.500" width="18" height="12" rx="2.5"/><path d="M9 7.500V5h6v2.5M3 13h18"/>', target: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>', perk: '<path d="M13 2.5 5 13.500h6l-1 8 8-11h-6z"/>', trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4c0 3 1 4.500 3.400 4.700M17 5.500h3c0 3-1 4.500-3.400 4.700M12 14v3.500M8.500 20.500h7l-1-3h-5z"/>', book: '<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13.500c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13.500"/>', gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>', coin: '<circle cx="12" cy="12" r="8.500"/><path d="M14.800 9.200c-.6-1-1.600-1.400-2.800-1.400-1.600 0-2.800.8-2.800 2.100 0 2.900 5.700 1.300 5.700 4.200 0 1.300-1.300 2.100-2.900 2.100-1.300 0-2.400-.5-2.900-1.5M12 6v12"/>', chart: '<path d="M4 4v16h16M7.500 15l4-5 3 3 5-7"/>', home: '<path d="M4 11.5 12 4l8 7.500V20h-5.500v-5.500h-5V20H4z"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>', flag: '<path d="M6 21V4M6 5h11l-2.5 4L17 13H6"/>', phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/>', bulb: '<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-.8.8-1 1.5-1 2.5H9c0-1-.2-1.700-1-2.5z"/>',
  sunny: '<circle cx="12" cy="12" r="4"/><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.600 5.600l1 1M17.400 17.400l1 1M5.600 18.400l1-1M17.400 6.600l1-1"/>', hot: '<path d="M14 14.500V5a2 2 0 1 0-4 0v9.500a4 4 0 1 0 4 0zM12 9v8M18 5h2M18 9h2"/>', cloudy: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 11a3.500 3.500 0 0 1-.5 7z"/>', rain: '<path d="M7 14a4 4 0 0 1-.5-8A6 6 0 0 1 18 7a3.500 3.500 0 0 1-.5 7M8 17l-1 3M12.5 17l-1 3M17 17l-1 3"/>',
  fire: '<path d="M12.500 2.500c.5 3.500 5.500 6 5.500 11.500a6 6 0 0 1-12 0c0-2.500 1.300-4 2.500-5.200.2 1.800 1 2.700 1.800 3.200 1.700-2.500 2.700-5.500 2.200-9.500zM12 20c-1.700 0-2.700-1.200-2.700-2.600 0-1.600 1.500-2.400 2.700-3.900 1.200 1.500 2.700 2.300 2.700 3.900 0 1.400-1 2.600-2.700 2.600z"/>',
  up: '<path d="M4 16l8-8 8 8"/>', star: '<path d="M12 3l2.700 5.700 6.200.8-4.600 4.300 1.200 6.200L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.8z"/>', wrench: '<path d="M14.500 6.500a4 4 0 0 1 5-1l-2.700 2.700 1.5 1.5L21 7a4 4 0 0 1-5.500 5L8 19.5a2.100 2.100 0 0 1-3-3L12.5 9a4 4 0 0 1 2-2.5z"/>',
};
export const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const CHEVRON = '<svg viewBox="0 0 64 40" aria-hidden="true"><path d="M4 26 32 4l28 22v11L32 16 4 37z"/></svg>';
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const stars = (n) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}">${I.star}</svg>`).join('')}</span>`;
export const signed = (n) => `<b class="num ${n >= 0 ? 'good' : 'bad'}">${n >= 0 ? '+' : ''}${fmt(n)}</b>`;
export const lessonBox = (id) => `<div class="lesson">${icon('bulb')}<div><b>${LESSONS[id][0]}</b>${LESSONS[id][1]}</div></div>`;
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const $ = (s) => document.querySelector(s);

// Your money at a glance: the card is what is in the bank, the note under it is the cash on you.
export const TIERS = ['sky', 'mint', 'coral', 'plum', 'ink', 'gold', 'rose', 'silver', 'legend'];
export const TIER_COLORS = ['#2e7bff', '#12a871', '#ef4f39', '#8b5cf6', '#2c3d6e', '#e39a08', '#d9316f', '#8797b8', 'linear-gradient(135deg, #5b2bb5, #0b7fa6)'];
export const bankCard = (g, big = false) => { const s = g.s; return `<div class="bcard ${TIERS[g.rankIndex()]} ${big ? 'xl' : ''}"><div class="bc-top"><span>${CHEVRON}Climb Bank</span><i class="chip2"></i></div><small class="bc-lab">In the bank${s.loan > 0 ? `, owe ${fmt(s.loan)}` : ''}</small><b class="big num">${fmt(Math.floor(s.savings * 100) / 100)}</b><div class="bc-low"><span>${esc(s.player?.name || '')}</span><span class="lvl" aria-label="Level ${s.level}"><b>${s.level}</b><i><u style="width:${(s.xp / xpFor(s.level)) * 100}%"></u></i></span></div></div>`; };
export const cashNote = (n) => `<div class="cnote"><i>$</i><span>Cash</span><b class="num">${fmt(Math.floor(n * 100) / 100)}</b></div>`;

export class UI {
  constructor(game, sound, thumbs, hooks) {
    Object.assign(this, { g: game, snd: sound, thumbs, hooks });
    this.sheet = $('#sheet'); this.open = false; this.acts = {}; this.queue = [];
    this.sheet.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b) { if (e.target === this.sheet && this.closable) this.close(); return; }
      if (b.disabled) return; this.snd.wake(); this.snd.play('tap'); if (b.dataset.a === 'close') this.close(); else this.acts[b.dataset.a]?.(b.dataset.v, b);
    });
    $('#wallet').onclick = () => { if (!this.open) this.money?.(); }; $('#phone').onclick = () => { if (!this.open) this.phone(); };
    $('#mission').onclick = (e) => { e.currentTarget.blur(); hooks.lookAtTarget(); };
    game.on('mission', (m) => { this.snd.play('win'); this.toast('flag', m.title, m.reward ? `Done! You earned a ${fmt(m.reward)} bonus.` : 'Done!'); });
    game.on('lesson', (id) => this.quiet || this.toast('bulb', 'New money move', LESSONS[id][0]));
    game.on('note', (t) => this.toast('wrench', '', t));
  }

  show(html, acts = {}, { cls = '', closable = true, raw = false, onClose = null } = {}) {
    this.acts = acts; this.closable = closable; this.onClose = onClose; this.open = true; this.sheet.hidden = false;
    const old = this.sheet.querySelector('.panel'); const top = old && old.dataset.k === cls ? old.scrollTop : 0;
    this.sheet.innerHTML = raw ? html : `<section class="panel ${cls}" data-k="${cls}" role="dialog" aria-modal="true" ${old ? 'style="animation:none"' : ''}>${closable ? `<button class="close" data-a="close" aria-label="Close">${icon('close')}</button>` : ''}${html}</section>`;
    if (top) this.sheet.querySelector('.panel').scrollTop = top;
  }
  close() { if (!this.open) return; const f = this.onClose; this.open = false; this.sheet.hidden = true; this.sheet.innerHTML = ''; this.onClose = null; this.hud(); f?.(); }
  // `act` puts a small button on it: { label, go }. go() answers true when it worked. Then there is more time to press it, and other messages do not push it away.
  toast(ic, title, text = '', act = null) {
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `${icon(ic)}<div>${title ? `<b>${esc(title)}</b>` : ''}${esc(text)}</div>`; if (act) { t.classList.add('act'); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small gold'; b.textContent = act.label; b.onclick = () => { this.snd.wake(); if (act.go()) t.remove(); }; t.append(b); }
    const box = $('#toasts'); box.append(t); while (box.children.length > 3) ([...box.children].find((x) => x !== t && !x.classList.contains('act')) || box.firstChild).remove();
    const time = act ? 12000 : 3600; setTimeout(() => t.classList.add('bye'), time); setTimeout(() => t.remove(), time + 400);
  }
  img(id, alt = '') { return `<img src="${this.thumbs[id] || ''}" alt="${alt}">`; }
  no(text) { this.snd.play('no'); this.toast('flag', '', text); }

  hud() {
    const g = this.g; const s = g.s; const cash = Math.floor(s.cash * 100) / 100;
    if (this.lastCash !== undefined && cash > this.lastCash + 0.5) { const w = $('#wallet'); w.classList.remove('bump'); void w.offsetWidth; w.classList.add('bump'); }
    this.lastCash = cash;
    $('#wallet').innerHTML = `${bankCard(g)}${cashNote(s.cash)}`;
    const n = s.picks; $('#phone').innerHTML = icon('phone') + (n ? `<em>${n}</em>` : '');
    const m = g.mission(); const el = $('#mission'); el.hidden = !m; if (m) el.innerHTML = `${icon('flag')}<span><b>${m.title}</b><small>${m.hint(g)}</small></span>`;
    this.clock();
  }
  clock() {
    const s = this.g.s; const h = Math.floor(s.minute / 60); const mm = Math.floor((s.minute % 60) / 10) * 10; const key = `${h}${mm}${s.weather}${s.day}`; if (key === this.clockKey) return; this.clockKey = key;
    $('#clock').innerHTML = `${icon(s.weather)}<div><b>Day ${s.day}</b><small>${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}</small><div class="day"><i style="width:${((s.minute - DAY_START) / (DAY_END - DAY_START)) * 100}%"></i></div></div>`;
  }

  // ---- title ----
  title(saved, render) {
    const look = { skin: 1, shirt: SHIRTS[0], hair: 'short', hairColor: '#3a2417' }; const hairC = { short: '#3a2417', long: '#5b2f1c', curly: '#20140e', cap: '#2e9bff', hijab: '#2aa3a0' }; let name = '';
    const draw = () => {
      this.show(`<div class="title"><div class="art"><h1>${CHEVRON}Empire<br>Climb</h1><img src="${render(look)}" alt="Your character"></div><div class="form"><h2>${saved ? 'Start again as someone new' : 'Start with $50. Build an empire.'}</h2>
        ${saved ? `<button class="btn gold wide" data-a="resume">Carry on as ${esc(saved.player.name)}, day ${saved.day}</button>` : ''}
        <div><label for="nm">Your name</label><input id="nm" maxlength="14" autocomplete="off" value="${esc(name)}" placeholder="What do people call you?"></div>
        <div><span class="lab">Skin</span><div class="dots">${SKINS.map((c, i) => `<button style="--c:${c}" class="${look.skin === i ? 'on' : ''}" data-a="skin" data-v="${i}" aria-label="Skin ${i + 1}"></button>`).join('')}</div></div>
        <div><span class="lab">Shirt</span><div class="dots">${SHIRTS.map((c, i) => `<button style="--c:${c}" class="${look.shirt === c ? 'on' : ''}" data-a="shirt" data-v="${c}" aria-label="Shirt ${i + 1}"></button>`).join('')}</div></div>
        <div><span class="lab">Style</span><div class="chips">${HAIRS.map((h) => `<button class="chip ${look.hair === h ? 'on' : ''}" data-a="hair" data-v="${h}">${h[0].toUpperCase() + h.slice(1)}</button>`).join('')}</div></div>
        <button class="btn ${saved ? 'ghost' : 'gold'} wide" data-a="go">${saved ? 'Start a new game' : 'Start climbing'}</button></div></div>`, {
        skin: (v) => { look.skin = +v; draw(); }, shirt: (v) => { look.shirt = v; draw(); }, hair: (v) => { look.hair = v; look.hairColor = hairC[v]; draw(); },
        resume: () => { this.close(); this.hooks.begin(null); }, go: () => { if (saved && !this.sure) { this.sure = true; this.toast('flag', 'This replaces your saved game', 'Press the button again if you are sure.'); return; } this.close(); this.hooks.begin({ name: name.trim() || 'Champ', look: { ...look } }); },
      }, { raw: true, closable: false });
      const i = this.sheet.querySelector('#nm'); i.oninput = () => { name = i.value; }; i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') this.acts.go(); };
    };
    draw();
  }

  // ---- buying, fixing, selling ----
  scrap() {
    const g = this.g; const s = g.s; g.ensureAffordable(); const full = s.shelf.length >= g.shelfMax();
    this.show(`<header><div><h2>Scrapyard</h2><p>Work out your profit before you buy. Some sellers ask too much.</p></div></header><div class="deals">${s.offers.map((o) => { const t = ITEMS[o.type]; const c = CONDITIONS[o.cond]; const cost = o.ask + o.parts; return `<article class="deal">${this.img(`item-${o.type}`, t.name)}<div><h3>${t.name}</h3><div class="muted">${c.name} condition</div>${o.greedy && g.has('eye') ? '<div class="warn">Asking too much</div>' : s.orders.some((x) => x.type === o.type) ? '<div class="want">Someone ordered this</div>' : ''}</div><dl class="num"><div><dt>Asking</dt><dd>${fmt(o.ask)}</dd></div><div><dt>New parts</dt><dd>${fmt(o.parts)}</dd></div><div class="sum"><dt>Total cost</dt><dd>${fmt(cost)}</dd></div><div><dt>Usually sells for</dt><dd>about ${fmt(Math.round(g.worth(o)))}</dd></div></dl><button class="btn ${g.canPay(cost, 'stock') && !full ? 'gold' : ''}" data-a="buy" data-v="${o.uid}" ${g.canPay(cost, 'stock') && !full ? '' : 'disabled'}>${full ? 'Shelf is full' : cost ? `Buy for ${fmt(cost)}` : 'Take it, it is free'}</button></article>`; }).join('')}</div>`, {
      buy: (v) => { const it = g.buyOffer(+v); if (!it) return this.no('You cannot afford that one yet.'); this.snd.play('spend'); this.close(); this.toast('wrench', `${ITEMS[it.type].name} bought`, 'Take it to your garage and fix it.'); },
    }, { cls: 'large' });
  }
  garage() {
    const g = this.g; const s = g.s; const cells = Array.from({ length: g.shelfMax() }, (_, i) => i).map((i) => { const it = s.shelf[i]; if (!it) return '<div class="slot empty">Empty shelf</div>'; const t = ITEMS[it.type]; return `<div class="slot">${this.img(it.paint ? `item-${it.type}-${it.paint}` : `item-${it.type}`, t.name)}<div><h3>${t.name}</h3>${it.stars ? stars(it.stars) : `<span class="muted">Cost you ${fmt(it.paid)}</span>`}</div>${it.stars ? `<button class="btn mint" data-a="sell" data-v="${it.uid}">Find a buyer</button>` : `<button class="btn gold" data-a="fix" data-v="${it.uid}">Fix it</button>`}</div>`; }).join('');
    const rides = Object.keys(RIDES).map((id) => { const r = RIDES[id]; const own = s.rides.includes(id); return `<li>${this.img(`ride-${id}`)}<div class="grow"><b>${r.name}</b><small>${r.note}</small></div>${own ? `<button class="btn small ${s.ride === id ? '' : 'ghost'}" data-a="ride" data-v="${id}">${s.ride === id ? 'Riding' : 'Ride'}</button>` : `<button class="btn small gold" data-a="buyride" data-v="${id}" ${g.canPay(r.cost) ? '' : 'disabled'}>${fmt(r.cost)}</button>`}</li>`; }).join('');
    const orders = s.orders.map((o) => { const t = ITEMS[o.type]; const ok = g.orderMatch(o); const left = o.until - s.day; return `<li>${this.img(`item-${o.type}-${o.paint}`)}<div class="grow"><b>${o.name} wants a ${PAINTS.find((p) => p.id === o.paint).name.toLowerCase()} ${t.name.toLowerCase()}</b><small>${o.stars} stars or better, ${left < 1 ? 'needed today' : `${plural(left, 'day')} left`}. Usually sells for about ${fmt(t.value)}.</small></div><button class="btn small ${ok ? 'mint' : ''}" data-a="order" data-v="${o.uid}" ${ok ? '' : 'disabled'}>${ok ? 'Hand over, ' : ''}${fmt(o.pay)}</button></li>`; }).join('');
    this.show(`<header><div><h2>Your garage</h2><p>${s.shelf.length ? 'Three stars sells for the most.' : 'Nothing to fix. The scrapyard is next door.'}</p></div></header><div class="stack"><div class="shelf">${cells}</div>${orders ? `<div class="box"><h3>Special orders</h3><ul class="list">${orders}</ul></div>` : ''}<div class="box"><h3>Getting around</h3><ul class="list">${rides}</ul></div><button class="btn ghost wide" data-a="sleep">Call it a day</button></div>`, {
      fix: (v) => { this.close(); this.hooks.fix(s.shelf.find((x) => x.uid === +v)); }, sell: (v) => this.selling(s.shelf.find((x) => x.uid === +v)),
      order: (v) => { const r = g.fillOrder(+v); if (!r) return; this.snd.play('coins'); this.sold(r, { offer: r.order.pay }); },
      ride: (v) => { s.ride = s.ride === v ? null : v; this.hooks.ride(); this.garage(); }, buyride: (v) => { if (g.buyRide(v)) { this.snd.play('win'); this.hooks.ride(); this.garage(); } else this.no('Not enough cash yet.'); }, sleep: () => { this.close(); this.hooks.endDay(); },
    }, { cls: 'large' });
  }
  selling(it, buyer = this.g.buyer(it), line = null) {
    const g = this.g; const t = ITEMS[it.type]; const profit = buyer.offer - it.paid;
    const say = line || [`Nice ${t.name.toLowerCase()}! Would you take ${fmt(buyer.offer)}?`, `I could do ${fmt(buyer.offer)}.`, `Been looking for one of these. ${fmt(buyer.offer)}?`][it.uid % 3];
    this.show(`<header>${this.img(`face-${buyer.look}`, buyer.name)}<div><h2>${buyer.name} wants your ${t.name.toLowerCase()}</h2><p>${stars(it.stars)}</p></div></header><div class="stack"><p class="talk">${say}</p><div class="offer"><span class="big num">${fmt(buyer.offer)}</span><p class="num">You spent ${fmt(it.paid)}, so that is ${signed(profit)} ${profit >= 0 ? 'profit' : 'loss'}</p></div><button class="btn mint wide" data-a="yes">Sell for ${fmt(buyer.offer)}</button><div class="row"><button class="btn" data-a="more" ${buyer.haggled ? 'disabled' : ''}>Ask for more</button><button class="btn ghost" data-a="next">Wait for someone else</button></div></div>`, {
      yes: () => { const r = g.sell(it.uid, buyer.offer); this.snd.play('coins'); this.sold(r, buyer); },
      more: () => { if (g.haggle(it, buyer)) { this.snd.play('perfect'); this.selling(it, buyer, `You drive a hard bargain. ${fmt(buyer.offer)}, final offer.`); } else { this.snd.play('no'); g.tick(25); this.selling(it, g.buyer(it), `${buyer.name} walked away. After a while, someone new turns up.`); } },
      next: () => { g.tick(35); this.selling(it, g.buyer(it), 'You wait a little, and someone new turns up.'); },
    });
  }
  sold({ it, profit }, buyer) {
    const g = this.g; const more = g.s.shelf.length;
    this.show(`<header>${this.img(it.paint ? `item-${it.type}-${it.paint}` : `item-${it.type}`)}<div><h2>Sold for ${fmt(buyer.offer)}</h2><p>${profit >= 0 ? 'Good work. That is how it starts.' : 'You lost money on this one. It happens. Check the total cost next time.'}</p></div></header><div class="stack"><div class="stat3 num"><div><small>Sold for</small><b>${fmt(buyer.offer)}</b></div><div><small>You spent</small><b>${fmt(it.paid)}</b></div><div><small>${profit >= 0 ? 'Profit' : 'Loss'}</small><b class="${profit >= 0 ? 'good' : 'bad'}">${fmt(Math.abs(profit))}</b></div></div>${g.s.stats.flips <= 1 ? lessonBox('flip') : ''}<button class="btn gold wide" data-a="${more ? 'back' : 'close'}">${more ? 'Back to the garage' : 'Keep climbing'}</button></div>`, { back: () => this.garage() });
  }

  // ---- shops ----
  biz(id) {
    const g = this.g; const s = g.s; const d = BIZ[id]; const b = s.biz[id];
    if (!b) {
      const ok = g.canPay(d.cost); const short = d.cost - s.cash;
      return this.show(`<header>${this.img(`place-${id}`)}<div><h2>${d.name}</h2><p>For sale. ${d.pitch}</p></div></header><div class="stack"><div class="stat3 num"><div><small>Price to buy</small><b>${fmt(d.cost)}</b></div><div><small>Each ${d.what} costs you</small><b>${fmt(d.unit)}</b></div><div><small>Rent and power</small><b>${fmt(d.rent)} a day</b></div></div><p class="talk">It is a wreck today. Buy it, fix it up, and it pays you every day after that.</p><button class="btn gold wide" data-a="buy" ${ok ? '' : 'disabled'}>${ok ? `Buy it for ${fmt(d.cost)}` : `You need ${fmt(short)} more`}</button>${!ok && s.savings >= short ? `<p class="muted">You have ${fmt(s.savings)} in savings that could cover the rest.</p>` : ''}</div>`, { buy: () => { if (!g.buyBiz(id)) return this.no('Not enough cash yet.'); this.snd.play('big'); this.close(); this.hooks.bought(id); this.toast('wrench', `${d.name} is yours`, 'Hold at each glowing spot to fix it up.'); } });
    }
    if (!b.open) return this.toast('wrench', 'Not open yet', 'Hold at each glowing spot to finish the repairs.');
    const unit = g.unitCost(id); const up = g.upgradeCost(id); const today = b.sales - b.supplies; const fx = s.effects.filter((e) => !e.id || e.id === id);
    const mood = b.price <= unit ? '<span class="bad">You lose money on every sale at this price.</span>' : !b.last ? 'Run it for a day, then compare.' : `Yesterday at ${fmt(b.last.price)} you sold ${b.last.sold} and made ${fmt(b.last.profit)}.`;
    this.show(`<header>${this.img(`place-${id}-${b.level}`)}<div><h2>${d.name}</h2><p>${b.broken ? `<span class="bad">${BREAKS[id]}. Half your customers are leaving. Fix it at the red spot.</span>` : `Level ${b.level}. ${d.pitch}`}</p></div></header><div class="stack">
      <div class="box"><h3>Your price for one ${d.what}</h3><div class="price"><button class="btn" data-a="less" aria-label="Lower price" ${b.price <= d.step ? 'disabled' : ''}>&minus;</button><div><span class="big num">${fmt(b.price)}</span><small class="num">Costs you ${fmt(unit)}, so you keep ${fmt(b.price - unit)}</small></div><button class="btn" data-a="more" aria-label="Raise price">+</button></div><p class="muted" style="margin-top:10px;text-align:center">${mood}</p>${this.tries(b)}</div>
      <div class="stat3 num"><div><small>Sold today</small><b>${b.sold}</b></div><div><small>Made today, before ${b.manager ? 'wages and ' : ''}rent</small><b class="${today >= 0 ? 'good' : 'bad'}">${fmt(today)}</b></div><div><small>Weather today</small><b>${WEATHER[s.weather].name}</b></div></div>${fx.length ? `<p class="muted">${fx.map((e) => `${e.name}, ${plural(e.days, 'day')} left`).join('. ')}.</p>` : ''}
      ${RUSH[id] ? `<button class="rushcard" data-a="rush">${this.img(`ing-${RUSH[id].extras[1]}`)}<span><b>${RUSH[id].name}</b><small>Work the counter yourself for tips. Do it well and more people come back tomorrow.</small></span></button>` : ''}
      <ul class="list box"><li>${this.img(`boss-${id}`)}<div class="grow"><b>${b.manager ? `${d.boss} runs this for you` : `Hire ${d.boss} as manager`}</b><small>${b.manager ? `${fmt(b.wage)} a day. Money comes straight to you.` : `${fmt(b.wage)} a day. Without one you only reach about 6 in 10 customers, and sales stop when the till is full.`}</small></div><button class="btn small ${b.manager ? 'ghost' : 'mint'}" data-a="hire">${b.manager ? 'Let go' : 'Hire'}</button></li>
        <li>${this.img(`place-${id}-${Math.min(3, b.level + 1)}`)}<div class="grow"><b>${up ? d.upgrades[b.level - 1] : 'Fully upgraded'}</b><small>${up ? `About ${Math.round((LEVELS[b.level].base / LEVELS[b.level - 1].base - 1) * 100)}% more customers, and they will pay a bit more.` : 'This is as good as it gets.'}</small></div>${up ? `<button class="btn small gold" data-a="up" ${g.canPay(up) ? '' : 'disabled'}>${fmt(up)}</button>` : ''}</li></ul></div>`, {
      rush: () => this.job(id), less: () => this.setPrice(id, -1), more: () => this.setPrice(id, 1), hire: () => { g.hire(id, !b.manager); this.snd.play(b.manager ? 'win' : 'tap'); this.biz(id); }, up: () => { if (g.upgrade(id)) { this.snd.play('big'); this.hooks.bought(id); this.biz(id); } },
    });
  }
  setPrice(id, dir) { const b = this.g.s.biz[id]; const d = BIZ[id]; b.price = Math.max(d.step, Math.min(Math.floor(this.g.topPrice(id) / d.step + 1e-9) * d.step, Math.round((b.price + dir * d.step) / d.step) * d.step)); if (b.last) this.g.learn('price'); this.g.changed(); this.biz(id); }
  // A dot for each day: the price you set, and what you made. The best price is the player's to discover.
  tries(b) {
    if (b.tries.length < 2) return ''; const t = b.tries; const ps = t.map((x) => x.p); const vs = t.map((x) => x.profit); const p0 = Math.min(...ps); const p1 = Math.max(...ps); const v0 = Math.min(0, ...vs); const v1 = Math.max(1, ...vs); const X = (p) => (p1 === p0 ? 180 : 40 + ((p - p0) / (p1 - p0)) * 280); const Y = (v) => 92 - ((v - v0) / (v1 - v0)) * 66; const best = t.reduce((a, x) => (x.profit > a.profit ? x : a));
    return `<svg class="plot" viewBox="0 0 360 122" role="img" aria-label="Profit on each day at the price you set. Best was ${fmt(best.profit)} at ${fmt(best.p)}."><line x1="20" x2="340" y1="${Y(0)}" y2="${Y(0)}" stroke="#c3cfe6" stroke-width="2"/>${t.map((x) => `<circle cx="${X(x.p)}" cy="${Y(x.profit)}" r="${x === best ? 8 : 6}" fill="${x === best ? '#12a871' : '#8fa3cf'}" stroke="#eef3fc" stroke-width="2"/>`).join('')}<text class="v" x="${Math.min(290, Math.max(70, X(best.p)))}" y="${Y(best.profit) - 13}" text-anchor="middle">${fmt(best.profit)} profit at ${fmt(best.p)}</text><text x="20" y="116">Lower price</text><text x="340" y="116" text-anchor="end">Higher price</text></svg>`;
  }

  // ---- night and morning ----
  receipt(r, next) {
    const names = { flips: 'Things you fixed and sold', shops: 'Shop sales', gifts: 'Bonuses and gifts', jobs: 'Jobs', shares: 'Gains on investments', interest: 'Bank interest' }; const costs = { stock: 'Broken stuff and parts', supplies: 'Shop supplies', wages: 'Wages', rent: 'Rent and power', living: 'Food and phone', repairs: 'Repairs', treats: 'Treats', events: 'Other choices', subs: 'Subscriptions', interest: 'Loan interest', lots: 'Auction losses', fees: 'Trading fees', home: 'Things for your room', pet: 'Your pet', city: 'City projects', shares: 'Losses on investments' };
    const li = (o, n, sg) => Object.keys(o).filter((k) => o[k] > 0.004).map((k) => `<li><span>${n[k] || k}</span><b class="num">${sg}${fmt(o[k])}</b></li>`).join('');
    const tip = r.shops.find((x) => x.profit < 0) ? `Your ${BIZ[r.shops.find((x) => x.profit < 0).id].name} lost money today. Try a different price.` : r.profit < 0 ? 'More went out than came in today. One bad day is fine. Three in a row means change something.' : this.g.s.savings < 1 ? 'You made money but saved nothing. The bank is open tomorrow.' : 'You ended the day with more than you started. That is the whole trick.';
    this.show(`<section class="receipt" role="dialog" aria-modal="true"><h2>Day ${r.day}</h2><p class="muted">Climb Street, closing time</p><ul>${li(r.in, names, '') || '<li><span>No income today</span><b>$0</b></li>'}<li class="rule"></li>${li(r.out, costs, '-')}<li class="rule"></li><li class="total"><span>${r.profit >= 0 ? 'Profit' : 'Loss'}</span><span class="num ${r.profit >= 0 ? 'good' : 'bad'}">${fmt(Math.abs(r.profit))}</span></li>${r.invested ? `<li><span>Put into your shops</span><b class="num">${fmt(r.invested)}</b></li>` : ''}${r.repaid ? `<li><span>Loan paid back</span><b class="num">${fmt(r.repaid)}</b></li>` : ''}<li><span>Net worth</span><b class="num">${fmt(r.net)}</b></li></ul><p>${tip}</p><p style="margin-top:8px">${icon(r.forecast)} Tomorrow looks ${WEATHER[r.forecast].name.toLowerCase() === 'heatwave' ? 'very hot' : WEATHER[r.forecast].name.toLowerCase()}.</p><button class="btn gold wide" data-a="next">Sleep</button></section>`, { next }, { raw: true, closable: false });
  }
  morning({ news, event }, done) {
    const cards = [...news.map((n) => () => this.story(n, step)), ...(event ? [() => this.event(event, step)] : [])]; const step = () => { const c = cards.shift(); if (c) c(); else { this.close(); done?.(); } }; step();
  }
  story(n, next) { this.snd.play(n.good ? 'win' : 'message'); this.show(`<header><div><h2>${esc(n.title)}</h2></div></header><div class="stack"><p class="talk">${esc(n.text)}</p>${n.lesson ? lessonBox(n.lesson) : ''}<button class="btn gold wide" data-a="ok">Got it</button></div>`, { ok: next }, { closable: false }); }
  event(ev, next) {
    this.snd.play('message');
    this.show(`<header>${ev.look >= 0 ? this.img(`face-${ev.look}`) : ''}<div><h2>${esc(ev.title)}</h2><p>${esc(ev.from)}</p></div></header><div class="stack"><p class="talk">${esc(ev.text)}</p>${ev.choices.map((c, i) => `<button class="choice num" data-a="pick" data-v="${i}" ${c.off ? 'disabled' : ''}>${esc(c.label)}${c.off ? ' (not enough cash)' : ''}</button>`).join('')}<p class="muted num">You have ${fmt(this.g.s.cash)} in cash and ${fmt(this.g.s.savings)} saved.</p></div>`, { pick: (v) => { const c = ev.choices[+v]; const r = this.g.choose(c); this.story({ title: c.label, ...r }, next); } }, { closable: false });
  }

  won() { const s = this.g.s; this.snd.play('big'); this.show(`<header>${this.img('place-studio')}<div><h2>Climb Street is yours</h2><p>Day ${s.day}, worth ${fmt(this.g.net())}</p></div></header><div class="stack"><p class="talk">You started with $50 and a broken skateboard. Now you own every shop on the street.</p><div class="stat3 num"><div><small>Things fixed</small><b>${s.stats.flips}</b></div><div><small>Best flip</small><b>${fmt(s.stats.bestFlip)}</b></div><div><small>Money moves</small><b>${s.lessons.length}</b></div></div><button class="btn gold wide" data-a="close">Keep growing it</button></div>`); }
}
