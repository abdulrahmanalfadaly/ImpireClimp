// What somebody can look like: every colour in the wardrobe, and the outfits they saved. The server and the browser both use this.
import { STYLE } from '../content.js';

export const HAIR_LIST = ['short', 'long', 'curly', 'cap', 'hijab'];
export const HAIR_NAMES = { short: 'Short', long: 'Long', curly: 'Curly', cap: 'Cap', hijab: 'Hijab' };
export const HAIR_COLORS = ['#20140e', '#3a2417', '#5b2f1c', '#8a5a2b', '#d9a441', '#c94f1f', '#b9bec9', '#7a3cff', '#ff6fb0', '#2e9bff', '#22a36b'];
export const CLOTH = ['#ff5d47', '#ffc02e', '#22c58b', '#2aa3a0', '#2e9bff', '#1d2a52', '#8b5cf6', '#ff7eb6', '#7a2036', '#c8a676', '#f4f6fb', '#23252e'];
export const PANTS = ['#3b4a7a', '#1d2a52', '#23252e', '#6b7285', '#c8a676', '#6b4a2f', '#4f6b3a', '#7a2036', '#2aa3a0', '#f4f6fb'];
export const SHOES = ['#ffffff', '#23252e', '#ff5d47', '#ffc02e', '#22c58b', '#2e9bff', '#8b5cf6', '#ff7eb6', '#6b4a2f'];
export const FIRST = { skin: 1, shirt: '#ff5d47', hair: 'short', hairColor: '#3a2417', pants: '#3b4a7a', shoes: '#ffffff' };
const COVER = { cap: '#2e9bff', hijab: '#2aa3a0' }; // what is worn on the hair, and its first colour
export const hairWord = (hair) => (COVER[hair] ? `${HAIR_NAMES[hair]} colour` : 'Hair colour');
export const hairColors = (hair) => (COVER[hair] ? CLOTH : HAIR_COLORS);
// Another style. Hair keeps its colour, but a cap or a hijab gets one of its own.
export const withHair = (look, hair) => (hair === look.hair ? look : { ...look, hair, hairColor: COVER[hair] || (COVER[look.hair] ? FIRST.hairColor : look.hairColor) });

const hex = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d);
export function saneLook(l) {
  const c = (k) => hex(l?.[k], FIRST[k]);
  return { skin: Math.max(0, Math.min(4, Math.round(+l?.skin) || 0)), shirt: c('shirt'), hair: HAIR_LIST.includes(l?.hair) ? l.hair : 'short', hairColor: c('hairColor'), pants: c('pants'), shoes: c('shoes') };
}

// ---- saved outfits: everything but your skin ----
export const OUTFITS = 6;
export const outfitOf = (s) => { const { skin, ...look } = saneLook(s.player.look); return { ...look, wear: { ...s.wear } }; };
// What you gave away since then is left out.
export const wearOf = (o, owned) => Object.fromEntries(Object.entries(o.wear).filter(([slot, id]) => STYLE[id]?.slot === slot && owned.includes(id)));
export const sameOutfit = (a, b) => ['shirt', 'hair', 'hairColor', 'pants', 'shoes'].every((k) => a[k] === b[k]) && Object.keys({ ...a.wear, ...b.wear }).every((k) => a.wear[k] === b.wear[k]);
