// The map on your phone. It is drawn from the same ground plan the city is built from.
import { esc, plural } from '../ui.js';
import { fmt } from '../state.js';
import { BIZ, BREAKS } from '../data.js';
import { JOBS, JOB_ORDER, PROJECTS } from '../content.js';
import { LOTS, STAND } from '../world.js';
import { NEED_SLICES, sold } from './rules.js';
import { ROADS, WALKS, GROUND, SQUARE, VIEWS } from './land.js';

const PLACES = { garage: ['Garage', 'Fix and sell things'], scrap: ['Scrapyard', 'Buy broken things cheaply'], bank: ['Climb Bank', 'Save, invest, borrow'], tower: ['City tower', 'Go up to your room, or visit someone'], style: ['Threads & Paws', 'Outfits and pets'], market: ['Market stall', 'Buy from each other'], depot: ['Delivery Depot'], wash: ['Bubble Wash'], auction: ['Locker Auction'], site: ['Tower Crane'], pier: ['Fishing pier'] };
const rect = ([a, b, c, d], fill) => `<rect x="${a}" y="${b}" width="${c - a}" height="${d - b}" fill="${fill}"/>`;
const plan = () => [rect([-200, -200, 200, 40], '#a9d98a'), rect([-79, 9, 79, 28], '#7ecb62'), ...GROUND.map(([r, c]) => rect(r, c)), rect([-200, 28, 200, 37], '#ffe2a6'), rect([-200, 37, 200, 200], '#4cc3f0'), rect([-60, -10.6, 86, 9], '#f3ead9'), rect([-14, -52, 14, -10], '#f3ead9'), ...WALKS.map((r) => rect(r, '#f3ead9')), ...ROADS.map((r) => rect(r, '#6a7390')), rect(SQUARE, '#e6d5b8'), rect([-2, 33, 2, 50], '#c98a4e'), '<circle cx="0" cy="18" r="8" fill="#e3d6c0"/><circle cx="0" cy="18" r="3" fill="#4cc3f0"/>'].join('');
let drawn = '';

function centre(g, ui) {
  const jobAt = Object.fromEntries(JOB_ORDER.map((j) => [JOBS[j].place, j])); return Object.keys(LOTS).map((id) => {
    const l = LOTS[id]; const sh = g.city.shops[id]; const p = g.city.projects[id]; const j = jobAt[id]; let note = PLACES[id]?.[1]; let dim = false; if (BIZ[id]) { dim = !sh.open; note = sh.broken ? BREAKS[id] : sh.open ? `Level ${sh.level}. You own ${plural(g.slices(id), 'slice')}.` : `${sold(sh)} of ${NEED_SLICES} slices sold to get it going`; } else if (PROJECTS[id]) { dim = !p.built; note = p.built ? 'The city built this' : `${fmt(p.raised)} of ${fmt(PROJECTS[id].cost)} raised`; } else if (j) { dim = !g.jobOpen(j); note = dim ? JOBS[j].unlock : `${JOBS[j].name}, ${g.jobLeft(j)} left today`; }
    return { view: 'city', id, x: l.x, z: id === 'tower' ? -42 : id === 'pier' ? 42 : l.z, at: STAND[id], pic: ui.img(BIZ[id] ? `place-${id}-${sh.level}` : `place-${id}`), cls: dim ? 'dim' : '', name: BIZ[id]?.name || PROJECTS[id]?.name || PLACES[id][0], note };
  });
}
export function mapApp(ui) {
  const g = ui.g; const { hooks } = ui; const me = hooks.where(); const goal = hooks.goal(); const inside = ([, [x, z, w, h]]) => me.x >= x && me.x < x + w && me.z >= z && me.z < z + h; const view = VIEWS[ui.mapView] ? ui.mapView : Object.entries(VIEWS).find(([, v]) => inside(v))?.[0] || 'city'; const [x0, z0, w, h] = VIEWS[view][1]; const X = (x) => (((x - x0) / w) * 100).toFixed(2); const Y = (z) => (((z - z0) / h) * 100).toFixed(2); const on = (x, z) => x > x0 && x < x0 + w && z > z0 && z < z0 + h;
  const all = [...centre(g, ui), ...hooks.pins()]; const pins = all.filter((p) => p.view === view); const sel = pins.find((p) => p.id === ui.pin); drawn ||= plan();
  const html = `<div class="chips">${Object.entries(VIEWS).map(([k, [n]]) => `<button class="chip ${k === view ? 'on' : ''}" data-a="view" data-v="${k}">${n}</button>`).join('')}</div><div class="mapbox"><div class="map" style="aspect-ratio:${(w / h).toFixed(2)};${w / h < 1.2 ? 'min-width:0;max-width:min(400px,46vh);margin:0 auto' : ''}"><svg viewBox="${x0} ${z0} ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${drawn}</svg>${pins.map((p) => `<button class="pin ${p.id === ui.pin ? 'on' : ''} ${p.cls || ''} ${p.icon ? 'small' : ''} ${goal === p.id ? 'goal' : ''}" style="left:${X(p.x)}%;top:${Y(p.z)}%" data-a="pin" data-v="${p.id}" aria-label="${esc(p.name)}">${p.pic || ui.icon(p.icon)}${p.text ? `<span>${esc(p.text)}</span>` : ''}</button>`).join('')}${hooks.spots().filter((s) => on(s[1], s[2])).map(([n, x, z]) => `<i class="folk" style="left:${X(x)}%;top:${Y(z)}%" title="${esc(n)}"></i>`).join('')}${on(me.x, me.z) ? `<i class="me" style="left:${X(me.x)}%;top:${Y(me.z)}%"></i>` : ''}</div></div>${sel ? `<div class="box"><h3>${esc(sel.name)}</h3><p class="muted">${esc(sel.note)}</p></div><div class="row"><button class="btn gold" data-a="walk">Walk there</button><button class="btn ghost" data-a="bus">Take the bus</button>${sel.more ? '<button class="btn ghost" data-a="more">Look</button>' : ''}</div>` : '<p class="muted">Tap a place to see what it is. Blue dots are other people.</p>'}`;
  return { keep: true, cls: 'phonep large', html, more: { view: (v) => { ui.mapView = v; ui.pin = null; ui.phone('map'); }, pin: (v) => { ui.pin = v; ui.phone('map'); }, more: () => sel.more(), walk: () => { ui.close(); hooks.walkTo(...sel.at, sel.id); }, bus: () => { ui.close(); hooks.busTo(...sel.at); } } };
}
