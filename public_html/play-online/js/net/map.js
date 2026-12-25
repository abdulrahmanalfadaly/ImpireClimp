// The map: the whole city in one picture that you can drag, scroll and zoom, with a search for every place on it.
import { icon, esc, plural } from '../ui.js';
import { fmt } from '../state.js';
import { BIZ, BREAKS } from '../data.js';
import { JOBS, JOB_ORDER, PROJECTS } from '../content.js';
import { LOTS, STAND } from '../world.js';
import { NEED_SLICES, sold } from './rules.js';
import { VIEWS } from './land.js';
import { CITY, PHOTO, REACH, spot } from './photo.js';
import { find } from './find.js';

const PLACES = { garage: ['Garage', 'Fix and sell things'], scrap: ['Scrapyard', 'Buy broken things cheaply'], bank: ['Climb Bank', 'Save, invest, borrow'], tower: ['City tower', 'Go up to your room, or visit someone'], style: ['Threads & Paws', 'Outfits and pets'], market: ['Market stall', 'Buy from each other'], depot: ['Delivery Depot'], wash: ['Bubble Wash'], auction: ['Locker Auction'], site: ['Tower Crane'], pier: ['Fishing pier'] };
// Where the name of each area stands, its picture, and other words people may look for.
const AREAS = { city: [0, 1, 'flag', 'city centre center climb street main'], square: [0, -74, 'coin', 'stands shopping'], homes: [-100, -44, 'home', 'houses street maple lane'], park: [111, -16, 'star', 'rides games play'], work: [88, -66, 'job', 'jobs shifts earn'], sea: [22, 70, 'anchor', 'harbour sea beach boats water'] };
// Other words for a place, for the search.
const WORDS = { garage: 'my fix repair sell workshop', scrap: 'junk broken deals buy', bank: 'money savings loan invest stocks', tower: 'my room apartment flat home', style: 'clothes outfit pets shop hair', market: 'sell buy players', depot: 'delivery job parcels', wash: 'car job clean', auction: 'job storage', site: 'crane job building', pier: 'fish job', lemon: 'drinks', coffee: 'cafe drinks', bikes: 'bicycle', arcade: 'games', flats: 'apartments building', studio: 'music', skate: 'board', garden: 'plants', stage: 'music concert', light: 'light house', 'club-cup': 'trophy', auctionhall: 'bid', museum: 'rare things', giftshop: 'presents', 'park-karts': 'race cars track', 'park-floor': 'game dance', 'park-quiz': 'money quiz', 'park-prizes': 'tickets shop', 'park-wheel': 'ferris ride', 'work-pizza': 'food cook restaurant', 'work-toys': 'toy', 'work-farm': 'plants', 'work-fire': 'firefighter', 'sea-boats': 'boathouse dock', 'sea-isle': 'dig pirate' };
const TALL = { garage: 6, scrap: 6, bank: 9, lemon: 4.6, coffee: 4.6, bikes: 8, arcade: 10, flats: 15, studio: 15, site: 9, light: 9, auctionhall: 11, museum: 12, giftshop: 10, 'park-wheel': 18, 'park-quiz': 5, 'sea-isle': 3 };
const MOST = 17; // how close you can get: pixels for one metre
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function centre(g, ui) {
  const jobAt = Object.fromEntries(JOB_ORDER.map((j) => [JOBS[j].place, j])); return Object.keys(LOTS).map((id) => {
    const l = LOTS[id]; const sh = g.city.shops[id]; const p = g.city.projects[id]; const j = jobAt[id]; let note = PLACES[id]?.[1]; let dim = false; if (BIZ[id]) { dim = !sh.open; note = sh.broken ? BREAKS[id] : sh.open ? `Level ${sh.level}. You own ${plural(g.slices(id), 'slice')}.` : `${sold(sh)} of ${NEED_SLICES} slices sold to get it going`; } else if (PROJECTS[id]) { dim = !p.built; note = p.built ? 'The city built this' : `${fmt(p.raised)} of ${fmt(PROJECTS[id].cost)} raised`; } else if (j) { dim = !g.jobOpen(j); note = dim ? JOBS[j].unlock : `${JOBS[j].name}, ${g.jobLeft(j)} left today`; }
    return { view: 'city', id, x: l.x, z: l.z, at: STAND[id], pic: ui.img(BIZ[id] ? `place-${id}-${sh.level}` : `place-${id}`), cls: dim ? 'dim' : '', name: BIZ[id]?.name || PROJECTS[id]?.name || PLACES[id][0], note, find: `${WORDS[id] || ''} ${j ? JOBS[j].name : ''}` };
  });
}

class CityMap {
  constructor(ui) { this.ui = ui; this.sel = null; }
  // Everything the page needs to draw it once. After that only the parts that move are changed.
  page() {
    const { ui } = this; const { hooks } = ui; this.goal = hooks.goal(); this.pins = [...centre(ui.g, ui), ...hooks.pins()].map((p) => ({ find: WORDS[p.id] || (p.icon === 'cash' ? 'atm money bank withdraw' : ''), ...p, area: VIEWS[p.view]?.[0] || '' })); this.areas = Object.keys(AREAS).map((k) => ({ view: k, id: `area-${k}`, name: VIEWS[k][0], x: AREAS[k][0], z: AREAS[k][1], icon: AREAS[k][2], find: AREAS[k][3], whole: true, note: 'Part of the city' }));
    if (ui.pin) { this.sel = this.pins.find((p) => p.id === ui.pin) || null; ui.pin = null; } else this.sel = null; this.want = null;
    const pin = (p) => `<button class="spot ${p.cls || ''} ${p.id === this.goal ? 'goal' : ''}" data-a="pin" data-v="${p.id}" aria-label="${esc(p.name)}"><i>${p.pic || icon(p.icon)}</i>${/^(plot|sq)-/.test(p.id) ? (p.text ? `<span>${esc(p.text)}</span>` : '') : `<span>${esc(p.name)}</span>`}</button>`;
    return `<div class="citymap" role="application" aria-label="Map of the city. Drag to move, scroll to zoom." tabindex="-1"><div class="shots"></div><div class="maplayer"><div class="dots2"></div>${this.pins.map(pin).join('')}${this.areas.map((a) => `<button class="spot area" data-a="view" data-v="${a.view}"><i>${icon(a.icon)}</i><span>${a.name}</span></button>`).join('')}<i class="me"><b>You</b></i></div></div>
      <div class="maptop"><div class="seek"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500 21 21"/></svg><input type="text" class="field" maxlength="30" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="Search for a place" aria-label="Search for a place"><button data-a="wipe" aria-label="Clear the search" hidden>${icon('close')}</button><div class="hits" role="listbox" hidden></div></div><div class="chips"><button class="chip" data-a="view" data-v="all">Whole city</button>${Object.entries(VIEWS).map(([k, [n]]) => `<button class="chip" data-a="view" data-v="${k}">${n}</button>`).join('')}</div></div>
      <div class="mapkeys"><button data-a="in" aria-label="Closer"><svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><button data-a="out" aria-label="Further away"><svg class="ico" viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><button data-a="me" aria-label="Find me">${icon('target')}</button></div><div class="mapcard"></div>`;
  }
  mount(root) {
    this.off?.(); const el = this.el = root.querySelector('.citymap'); if (!el) return; const { hooks } = this.ui; const $ = (s) => root.querySelector(s); this.over = $('.maplayer'); this.shots = $('.shots'); this.card = $('.mapcard'); this.input = $('.seek input'); this.hits = $('.hits'); this.chips = [...root.querySelectorAll('.maptop .chip')]; this.dot = $('.maplayer .me'); this.folk = $('.dots2');
    const shot = this.shot = hooks.photo(); el.style.background = `linear-gradient(${shot.top} 50%, ${shot.low} 50%)`; this.shots.append(...shot.sides, shot.big, shot.small);
    // How wide each name is does not change, so it is measured once.
    const spots = [...this.over.querySelectorAll('.spot')]; [...this.pins, ...this.areas].forEach((p, i) => { const e = spots[i]; p.el = e; p.w = e.offsetWidth; p.short = e.querySelector('i').offsetWidth + 8; p.up = p.whole ? 0 : shot.tall[p.id] || TALL[p.id] || 5; });
    this.size(); [this.cx, this.cy] = this.mid(); this.k = this.min; this.draw(); this.people(); if (this.sel) this.go(this.sel, true); this.info();
    const ro = new ResizeObserver(() => { const whole = this.k <= this.min * 1.01; this.size(); if (whole) { this.k = this.min; [this.cx, this.cy] = this.mid(); } this.draw(); }); ro.observe(el); const timer = setInterval(() => (el.isConnected ? this.people() : this.off()), 400); const key = (e) => this.key(e); document.addEventListener('keydown', key); this.off = () => { ro.disconnect(); clearInterval(timer); cancelAnimationFrame(this.raf); document.removeEventListener('keydown', key); this.off = null; };
    this.touch(el); this.typing();
  }
  // ---- where you look ----
  size() { this.W = this.el.clientWidth; this.H = this.el.clientHeight; this.top = Math.min(118, this.H * 0.2); this.min = Math.min(this.W / CITY.w, (this.H - this.top) / CITY.h); this.near = Math.max(this.min * 1.55, 2.6); }
  mid() { return [CITY.x + CITY.w / 2, CITY.y + CITY.h / 2 - this.top / 2 / this.min]; }
  draw() {
    const { W, H } = this; this.k = Math.max(this.min, Math.min(MOST, this.k)); const { k } = this; const hold = (c, a, len, see) => (len <= see ? a + len / 2 : Math.max(a + see / 2, Math.min(a + len - see / 2, c)));
    // You cannot drag the city out of the picture. At the top there is room for the search bar.
    this.cx = hold(this.cx, REACH.x, REACH.w, W / k); if (k > this.min * 1.01) this.cy = hold(this.cy, REACH.y - this.top / k, REACH.h + this.top / k, H / k); else [this.cx, this.cy] = this.mid();
    const ox = W / 2 - this.cx * k; const oy = H / 2 - this.cy * k; const { big, small } = this.shot; const fine = PHOTO.w * k * (devicePixelRatio || 1) > small.width * 1.15; const c = fine ? big : small; big.hidden = !fine; small.hidden = fine; c.style.transform = `translate(${ox + PHOTO.x * k}px,${oy + PHOTO.y * k}px) scale(${(PHOTO.w * k) / c.width})`; const x0 = ox + PHOTO.x * k; const x1 = x0 + PHOTO.w * k; this.shot.sides.forEach((s, i) => { const wide = Math.max(0, i ? W - x1 : x0); s.style.transform = `translate(${i ? x1 - 1 : 0}px,${oy + PHOTO.y * k}px) scale(${wide + 1},${(PHOTO.h * k) / s.height})`; }); this.over.style.transform = `translate(${ox}px,${oy}px)`;
    if (this.drawn !== k || this.last !== this.sel || this.layout !== this.over) { this.drawn = k; this.last = this.sel; this.layout = this.over; this.place(); } this.tabs();
  }
  // Names that would lie on top of each other become a small picture, and if that does not fit either, they wait until you are closer.
  place() {
    const { k } = this; const far = k < this.near; const used = []; const free = (b) => !used.some((u) => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]); const rank = (p) => (p === this.sel ? 0 : p.whole ? 1 : p.id === this.goal ? 2 : p.cls === 'mine' ? 3 : p.id.startsWith('sq-') || p.view === 'homes' ? 6 : p.cls === 'dim' ? 5 : 4); const list = [...this.areas, ...this.pins].sort((a, b) => rank(a) - rank(b));
    for (const p of list) {
      const show = p === this.sel || (p.whole ? far : !far || p.id === this.goal); const [x, y] = spot(p.x, p.z, p.up); const X = x * k; const Y = y * k; const at = (w) => [X - w / 2 - 2, Y - 46, X + w / 2 + 2, Y + 2]; let how = 'none'; if (show) { if (p === this.sel || free(at(p.w))) how = 'full'; else if (!p.whole && free(at(p.short))) how = 'short'; } p.el.classList.toggle('gone', how === 'none'); p.el.classList.toggle('short', how === 'short'); p.el.classList.toggle('on', p === this.sel); if (how === 'none') continue; used.push(at(how === 'full' ? p.w : p.short)); p.el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`;
    }
    this.people();
  }
  people() { const { hooks } = this.ui; const { k } = this; const put = (x, z) => { const [a, b] = spot(x, z); return `translate(${(a * k).toFixed(1)}px,${(b * k).toFixed(1)}px)`; }; const m = hooks.where(); this.dot.style.transform = put(m.x, m.z); const l = hooks.spots(); while (this.folk.children.length < l.length) this.folk.append(document.createElement('i')); [...this.folk.children].forEach((e, i) => { const o = l[i]; e.hidden = !o; if (o) { e.title = o[0]; e.style.transform = put(o[1], o[2]); } }); }
  // The button of the area you are looking at lights up by itself. `want` is the one you picked, until you move the map.
  tabs() { const z = (this.cy + this.top / 2 / this.k) / spot(0, 1)[1]; const far = this.k < this.near; const d = ([x, y, w, h]) => Math.hypot(Math.max(x - this.cx, 0, this.cx - x - w), Math.max(y - z, 0, z - y - h)) + Math.hypot(x + w / 2 - this.cx, y + h / 2 - z) * 0.01; const now = far ? 'all' : this.want ? this.want : Object.entries(VIEWS).sort((a, b) => d(a[1][1]) - d(b[1][1]))[0][0]; if (now === this.tab && this.lit === this.chips) return; this.tab = now; this.lit = this.chips; for (const c of this.chips) { const on = c.dataset.v === now; c.classList.toggle('on', on); if (on) { const p = c.parentElement; p.scrollTo({ left: c.offsetLeft - (p.clientWidth - c.offsetWidth) / 2 }); } } }
  fly(cx, cy, k, at = false) {
    cancelAnimationFrame(this.raf); k = Math.max(this.min, Math.min(MOST, k)); if (at || calm()) { Object.assign(this, { cx, cy, k }); this.draw(); return; } const a = [this.cx, this.cy, Math.log(this.k)]; const b = [cx, cy, Math.log(k)]; const t0 = performance.now(); const go = (t) => { const u = Math.max(0, Math.min(1, (t - t0) / 420)); const e = 1 - (1 - u) ** 3; this.cx = a[0] + (b[0] - a[0]) * e; this.cy = a[1] + (b[1] - a[1]) * e; this.k = Math.exp(a[2] + (b[2] - a[2]) * e); this.draw(); if (u < 1) this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go);
  }
  view(v) { this.sel = null; this.info(); this.want = v === 'all' ? null : v; if (v === 'all') { this.fly(...this.mid(), this.min); return; } const [x, z, w, h] = VIEWS[v][1]; const [cx, y0] = spot(x + w / 2, z, 12); const [, y1] = spot(0, z + h); const hh = this.H - this.top; const k = Math.max(this.near * 1.02, 3.5, Math.min(this.W / w, hh / (y1 - y0), 11)); this.fly(cx, (y0 + y1) / 2 - this.top / 2 / k, k); }
  go(p, at) { if (p.whole) { this.view(p.view); return; } this.sel = p; this.info(); this.want = p.view; const k = Math.max(this.k, this.near * 1.3, Math.min(8, this.W / 70)); const [x, y] = spot(p.x, p.z, p.up / 2); const low = this.card.offsetHeight; this.fly(x, y + (low - this.top) / 2 / k, k, at); }
  zoom(f, px = this.W / 2, py = this.H / 2) { this.want = null; cancelAnimationFrame(this.raf); const k = Math.max(this.min, Math.min(MOST, this.k * f)); this.cx += (px - this.W / 2) * (1 / this.k - 1 / k); this.cy += (py - this.H / 2) * (1 / this.k - 1 / k); this.k = k; this.draw(); }
  // The buttons glide to the next size.
  step(f) { this.fly(this.cx, this.cy, this.k * f); }
  // ---- fingers, mouse and keys ----
  touch(el) {
    const ptr = new Map(); let moved = 0; let gap = 0; let tap = null; const xy = (e) => [e.clientX - this.box.left, e.clientY - this.box.top];
    el.addEventListener('pointerdown', (e) => { if (e.button) return; this.box = el.getBoundingClientRect(); cancelAnimationFrame(this.raf); if (!ptr.size) moved = 0; ptr.set(e.pointerId, xy(e)); gap = 0; tap = e.target; this.input.blur(); this.seek(''); });
    el.addEventListener('pointermove', (e) => {
      const l = ptr.get(e.pointerId); if (!l) return; const p = xy(e); ptr.set(e.pointerId, p);
      if (ptr.size === 2) { const [a, b] = [...ptr.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); this.cx -= (p[0] - l[0]) / 2 / this.k; this.cy -= (p[1] - l[1]) / 2 / this.k; if (gap) this.zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; moved = 99; return; }
      moved += Math.hypot(p[0] - l[0], p[1] - l[1]); if (moved < 7) return; if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId); el.classList.add('drag'); this.want = null; this.cx -= (p[0] - l[0]) / this.k; this.cy -= (p[1] - l[1]) / this.k; this.draw();
    });
    const up = (e) => { if (!ptr.delete(e.pointerId)) return; gap = 0; if (!ptr.size) el.classList.remove('drag'); if (e.type === 'pointerup' && moved < 7 && !ptr.size && !tap.closest('.spot')) this.poke(...xy(e)); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    // A drag that ends on a name is not a tap on it.
    el.addEventListener('click', (e) => { if (moved >= 7 && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.box = el.getBoundingClientRect(); const d = Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))); this.zoom(Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0022)), ...xy(e)); }, { passive: false });
  }
  // A tap on the picture picks the building under it.
  poke(px, py) { const x = this.cx + (px - this.W / 2) / this.k; const y = this.cy + (py - this.H / 2) / this.k; this.want = null; if (this.k < this.near) { this.fly(x, y, this.near * 1.35); return; } let best = null; let bd = Math.max(5.5, 26 / this.k); for (const p of this.pins) { const [a, b] = spot(p.x, p.z, p.up / 2); const d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = p; } } this.pick(best); }
  pick(p) { this.sel = p; this.info(); this.draw(); }
  key(e) { if (e.target === this.input || e.ctrlKey || e.metaKey || e.altKey) return; const s = 90 / this.k; const m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.code]; if (m) { e.preventDefault(); this.want = null; this.fly(this.cx + m[0], this.cy + m[1], this.k); } else if (e.key === '+' || e.key === '=') this.step(1.5); else if (e.key === '-') this.step(1 / 1.5); }
  // ---- the search ----
  typing() { const i = this.input; i.oninput = () => this.seek(i.value); i.onfocus = () => this.seek(i.value); i.onkeydown = (e) => { e.stopPropagation(); const n = this.found?.length || 0; if (e.key === 'Enter' && n) { e.preventDefault(); this.hit(this.at); } else if (e.key === 'Escape') { if (i.value) this.seek(''); else i.blur(); } else if (n && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); this.at = (this.at + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; [...this.hits.children].forEach((b, j) => b.classList.toggle('on', j === this.at)); } }; }
  seek(text) { if (this.input.value !== text) this.input.value = text; const me = this.ui.hooks.where(); const far = (p) => Math.hypot(p.at[0] - me.x, p.at[1] - me.z); this.found = find([...this.areas, ...[...this.pins].sort((a, b) => far(a) - far(b))], text); /* of equals, such as cash machines, the closest comes first */ this.at = 0; const some = !!text.trim(); this.input.parentElement.querySelector('[data-a=wipe]').hidden = !text; this.hits.hidden = !some; this.hits.innerHTML = this.found.map((p, i) => `<button class="${i ? '' : 'on'}" role="option" data-a="hit" data-v="${i}"><i>${p.pic || icon(p.icon)}</i><span><b>${esc(p.name)}</b><small>${esc(p.whole ? p.note : p.area)}</small></span></button>`).join('') || (some ? '<p class="muted">No place with that name. Try a shorter word.</p>' : ''); }
  hit(i) { const p = this.found?.[i]; if (!p) return; this.input.blur(); this.seek(''); this.go(p); }
  // ---- the card of the place you picked ----
  info() { const p = this.sel; this.card.innerHTML = p ? `<i>${p.pic || icon(p.icon)}</i><div><h3>${esc(p.name)}</h3><p><b>${p.area}</b>${p.note ? `. ${esc(p.note)}` : ''}</p></div><div class="row"><button class="btn gold" data-a="walk">Walk there</button><button class="btn ghost" data-a="bus">Take the bus</button>${p.more ? '<button class="btn ghost" data-a="more">Look</button>' : ''}</div>` : ''; this.card.hidden = !p; }
}

export function mapApp(ui) {
  const m = ui.cityMap ||= new CityMap(ui); const { hooks } = ui; const leave = (f) => () => { const { sel } = m; if (!sel) return; ui.close(); f(sel); };
  return { keep: true, cls: 'mapp', html: m.page(), mount: (root) => m.mount(root), more: { view: (v) => m.view(v), pin: (v) => m.pick(m.pins.find((p) => p.id === v)), hit: (v) => m.hit(+v), wipe: () => { m.seek(''); m.input.focus(); }, in: () => m.step(1.6), out: () => m.step(1 / 1.6), me: () => { m.want = null; const w = hooks.where(); const k = Math.max(m.k, m.near * 1.5); const [x, y] = spot(w.x, w.z); m.fly(x, y - m.top / 2 / k, k); }, more: () => m.sel?.more(), walk: leave((p) => hooks.walkTo(...p.at, p.id)), bus: leave((p) => hooks.busTo(...p.at)) } };
}
