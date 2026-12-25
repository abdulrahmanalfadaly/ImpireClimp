// Every screen and menu. Screens are plain HTML, and `data-a` names the action a button runs.
import { fmt } from './state.js';
import { ITEMS, LESSONS, DAY_START, DAY_END } from './data.js';
import { xpFor } from './content.js';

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
export const TIERS = ['sky', 'mint', 'coral', 'gold', 'silver', 'legend'];
export const TIER_COLORS = ['#2e7bff', '#12a871', '#ef4f39', '#e39a08', '#8797b8', 'linear-gradient(135deg, #5b2bb5, #0b7fa6)'];
export const bankCard = (g, big = false, rank = g.rankIndex()) => { const s = g.s; return `<div class="bcard ${TIERS[rank]} ${big ? 'xl' : ''}"><div class="bc-top"><span>${CHEVRON}Climb Bank</span><i class="chip2"></i></div><small class="bc-lab">In the bank${s.loan > 0 ? `, owe ${fmt(s.loan)}` : ''}</small><b class="big num">${fmt(Math.floor(s.savings * 100) / 100)}</b><div class="bc-low"><span>${esc(s.player?.name || '')}</span><span class="lvl" aria-label="Level ${s.level}"><b>${s.level}</b><i><u style="width:${(s.xp / xpFor(s.level)) * 100}%"></u></i></span></div></div>`; };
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
    this.clock();
  }
  clock() {
    const s = this.g.s; const h = Math.floor(s.minute / 60); const mm = Math.floor((s.minute % 60) / 10) * 10; const key = `${h}${mm}${s.weather}${s.day}`; if (key === this.clockKey) return; this.clockKey = key;
    $('#clock').innerHTML = `${icon(s.weather)}<div><b>Day ${s.day}</b><small>${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}</small><div class="day"><i style="width:${((s.minute - DAY_START) / (DAY_END - DAY_START)) * 100}%"></i></div></div>`;
  }

  // ---- after a sale ----
  sold({ it, profit }, buyer) {
    const g = this.g; const more = g.s.shelf.length;
    this.show(`<header>${this.img(it.paint ? `item-${it.type}-${it.paint}` : `item-${it.type}`)}<div><h2>Sold for ${fmt(buyer.offer)}</h2><p>${profit >= 0 ? 'Good work. That is how it starts.' : 'You lost money on this one. It happens. Check the total cost next time.'}</p></div></header><div class="stack"><div class="stat3 num"><div><small>Sold for</small><b>${fmt(buyer.offer)}</b></div><div><small>You spent</small><b>${fmt(it.paid)}</b></div><div><small>${profit >= 0 ? 'Profit' : 'Loss'}</small><b class="${profit >= 0 ? 'good' : 'bad'}">${fmt(Math.abs(profit))}</b></div></div>${g.s.stats.flips <= 1 ? lessonBox('flip') : ''}<button class="btn gold wide" data-a="${more ? 'back' : 'close'}">${more ? 'Back to the garage' : 'Keep climbing'}</button></div>`, { back: () => this.garage() });
  }

  // A dot for each day: the price you set, and what you made. The best price is the player's to discover.
  tries(b) {
    if (b.tries.length < 2) return ''; const t = b.tries; const ps = t.map((x) => x.p); const vs = t.map((x) => x.profit); const p0 = Math.min(...ps); const p1 = Math.max(...ps); const v0 = Math.min(0, ...vs); const v1 = Math.max(1, ...vs); const X = (p) => (p1 === p0 ? 180 : 40 + ((p - p0) / (p1 - p0)) * 280); const Y = (v) => 92 - ((v - v0) / (v1 - v0)) * 66; const best = t.reduce((a, x) => (x.profit > a.profit ? x : a));
    return `<svg class="plot" viewBox="0 0 360 122" role="img" aria-label="Profit on each day at the price you set. Best was ${fmt(best.profit)} at ${fmt(best.p)}."><line x1="20" x2="340" y1="${Y(0)}" y2="${Y(0)}" stroke="#c3cfe6" stroke-width="2"/>${t.map((x) => `<circle cx="${X(x.p)}" cy="${Y(x.profit)}" r="${x === best ? 8 : 6}" fill="${x === best ? '#12a871' : '#8fa3cf'}" stroke="#eef3fc" stroke-width="2"/>`).join('')}<text class="v" x="${Math.min(290, Math.max(70, X(best.p)))}" y="${Y(best.profit) - 13}" text-anchor="middle">${fmt(best.profit)} profit at ${fmt(best.p)}</text><text x="20" y="116">Lower price</text><text x="340" y="116" text-anchor="end">Higher price</text></svg>`;
  }
}
