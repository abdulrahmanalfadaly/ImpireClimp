// The wardrobe: change your hair, skin and clothes whenever you like, and keep whole outfits. What you tap is what you wear.
import { icon } from '../ui.js';
import { STYLE } from '../content.js';
import { SKINS } from '../models.js';
import { playerSteps } from '../people.js';
import { HAIR_LIST, HAIR_NAMES, CLOTH, PANTS, SHOES, OUTFITS, hairWord, hairColors, withHair, outfitOf, sameOutfit, wearOf } from './look-rules.js';

const SIDES = [0.35, -0.75, 3.5]; // from the front, from the side and from behind
const body = (look, side, size, place) => [`body ${side} ${size} ${JSON.stringify(look)}`, () => playerSteps(look, false), [side, 0.1, 0.89, size], place];
const dots = (k, list, now) => `<div class="dots">${list.map((c, i) => { const v = k === 'skin' ? i : c; const on = v === now; return `<button style="--c:${c}" class="${on ? 'on' : ''}" data-a="${k}" data-v="${v}" aria-label="${k} ${i + 1}" aria-pressed="${on}"></button>`; }).join('')}</div>`;
const part = (label, inside) => `<div><span class="lab">${label}</span>${inside}</div>`;

export const wardrobePages = {
  wardrobe() {
    const { s } = this.g; const look = this.newest(); const pics = this.hooks.pictures; const full = { ...look, extras: Object.values(s.wear) }; this.side ??= 0; const again = () => this.wardrobe();
    const things = s.style.length ? `<div class="wears">${s.style.map((id) => `<button class="${s.wear[STYLE[id].slot] === id ? 'on' : ''}" data-a="wear" data-v="${id}" aria-pressed="${s.wear[STYLE[id].slot] === id}">${this.img(`style-${id}`)}<span>${STYLE[id].name}</span></button>`).join('')}</div>` : '<p class="muted">Hats, glasses and more are for sale at Threads & Paws.</p>';
    const now = outfitOf({ player: { look }, wear: s.wear }); const saved = s.outfits.some((o) => sameOutfit(o, now));
    const kept = s.outfits.map((o, i) => { const on = sameOutfit(o, now); return `<article class="${on ? 'on' : ''}"><button class="fit" data-a="fit" data-v="${i}" aria-label="Wear outfit ${i + 1}"><img src="${pics.url(...body({ ...o, skin: look.skin, extras: Object.values(wearOf(o, s.style)) }, SIDES[0], 220))}" alt=""></button><button class="bin" data-a="drop" data-v="${i}" aria-label="Remove outfit ${i + 1}">${icon('close')}</button></article>`; }).join('');
    this.show(`<div class="mirror"><img src="${pics.url(...body(full, SIDES[this.side], 400, 'mirror'))}" alt="You"><button class="btn small" data-a="turn">Turn around</button></div><div class="stack">
      <header><div><h2>Your wardrobe</h2><p>Tap what you like. Everyone sees it right away.</p></div></header>
      ${part('Saved outfits', `<div class="fits">${kept}${saved || s.outfits.length >= OUTFITS ? '' : `<button class="keep" data-a="keep">${icon('shirt')}<span>Save this outfit</span></button>`}</div>`)}
      ${part('Hair', `<div class="chips">${HAIR_LIST.map((h) => `<button class="chip ${look.hair === h ? 'on' : ''}" data-a="hair" data-v="${h}">${HAIR_NAMES[h]}</button>`).join('')}</div>`)}
      ${part(hairWord(look.hair), dots('hairColor', hairColors(look.hair), look.hairColor))}${part('Skin', dots('skin', SKINS, look.skin))}${part('Shirt', dots('shirt', CLOTH, look.shirt))}${part('Trousers', dots('pants', PANTS, look.pants))}${part('Shoes', dots('shoes', SHOES, look.shoes))}
      ${part('Your things', things)}</div>`, {
      turn: () => { this.side = (this.side + 1) % SIDES.length; again(); }, hair: (v) => this.wearLook(withHair(look, v)), skin: (v) => this.wearLook({ ...look, skin: +v }), hairColor: (v) => this.wearLook({ ...look, hairColor: v }), shirt: (v) => this.wearLook({ ...look, shirt: v }), pants: (v) => this.wearLook({ ...look, pants: v }), shoes: (v) => this.wearLook({ ...look, shoes: v }),
      wear: async (v) => { if (await this.ask('wear', v)) this.changed(); }, keep: async () => { await this.sendLook(); if (await this.ask('outfitSave')) { this.snd.play('win'); again(); } },
      fit: async (v) => { await this.sendLook(); if (await this.ask('outfitWear', +v)) this.changed(); }, drop: async (v) => { if (await this.ask('outfitDrop', +v)) again(); },
    }, { cls: 'wardrobe', onClose: () => this.sendLook() }); this.view = again;
  },
  // What you picked last, also when the city doesn't know it yet.
  newest() { return this.draft || this.g.s.player.look; },
  changed() { this.hooks.dress(); if (this.open) this.wardrobe(); },
  // Somebody tries many colours in a row, so the city hears about it when they stop for a moment.
  wearLook(look) { this.draft = look; clearTimeout(this.lookT); this.lookT = setTimeout(() => this.sendLook(), 600); this.wardrobe(); },
  async sendLook() { clearTimeout(this.lookT); const { draft } = this; if (!draft) return; const r = await this.g.act('look', draft); if (this.draft === draft) this.draft = null; if (r.err) this.no(r.err); this.hooks.dress(); },
};
