// Text in a terminal: how wide it is, cutting and wrapping it, and colours.
import { stripVTControlCharacters } from 'node:util';

const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }); export const letters = (t) => Array.from(seg.segment(t), (s) => s.segment);
const WIDE = /^[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6\u{20000}-\u{3fffd}]/u;
const one = (g) => (/^\p{Emoji_Presentation}/u.test(g) || g.includes('\ufe0f') || WIDE.test(g) ? 2 : /^\p{M}/u.test(g) ? 0 : 1);
export const width = (t) => { if (/^[\x20-\x7e]*$/.test(t)) return t.length; let n = 0; for (const g of letters(t)) n += one(g); return n; };
// Names and messages from outside must not be able to move the cursor or change colours.
export const clean = (t) => stripVTControlCharacters(String(t ?? '')).replace(/[\u202f\u00a0\t]/g, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '');
export function cut(t, max) { if (width(t) <= max) return t; let out = ''; let n = 0; for (const g of letters(t)) { if (n + one(g) > max - 1) break; out += g; n += one(g); } return max > 0 ? `${out}…` : ''; }
export function wrap(t, max) {
  const rows = []; let row = ''; let n = 0; const next = () => { rows.push(row.trimEnd()); row = ''; n = 0; };
  for (const w of t.split(/(?<= )/)) { const k = width(w); if (n && n + width(w.trimEnd()) > max) next(); if (k <= max) { row += w; n += k; continue; } for (const g of letters(w)) { if (n + one(g) > max) next(); row += g; n += one(g); } }
  if (row || !rows.length) next(); return rows;
}

const rgb = (kind, [r, g, b]) => `${kind};2;${r};${g};${b}`; const GOLD = [255, 200, 61]; const MINT = [79, 224, 168]; const CORAL = [255, 143, 125]; const INK = [13, 20, 43]; const BLUE = [51, 68, 122];
export const STYLE = {
  '': '', gold: rgb(38, GOLD), mint: rgb(38, MINT), coral: rgb(38, CORAL), dim: rgb(38, [140, 153, 189]), edge: rgb(38, [84, 102, 156]), strong: '1', title: `1;${rgb(38, GOLD)}`, good: `1;${rgb(38, MINT)}`, stop: `1;${rgb(38, CORAL)}`, wait: `1;${rgb(38, GOLD)}`,
  b: `1;${rgb(48, BLUE)};38;2;255;255;255`, bGold: `1;${rgb(48, GOLD)};${rgb(38, INK)}`, bMint: `1;${rgb(48, MINT)};${rgb(38, INK)}`, bCoral: `1;${rgb(48, [190, 55, 38])};38;2;255;255;255`, bOn: `1;48;2;255;255;255;${rgb(38, INK)}`, qr: `48;2;255;255;255;${rgb(38, INK)}`,
};
export const paint = (parts) => parts.map(([t, s = '']) => (STYLE[s] ? `\x1b[${STYLE[s]}m${t}\x1b[0m` : t)).join('');
