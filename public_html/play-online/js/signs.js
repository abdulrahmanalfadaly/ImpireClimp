// Signs and colours for the companies: the owner's name on the front, and the FOR SALE sign for a building nobody owns.
import * as THREE from 'three';
import { sign } from './kit.js';
import { mergeGeometries } from './../vendor/BufferGeometryUtils.js';
import { BIZ } from './data.js';

export const EMPTY = 0.42; // how dusty a building is that nobody owns
const NAVY = '#1b2747'; const RED = '#d6402b';
// White or dark letters, whichever is easier to read on this colour.
export const textOn = (color) => { const { r, g, b } = new THREE.Color(color).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace); return r * 0.3 + g * 0.59 + b * 0.11 > 0.66 ? NAVY : '#ffffff'; };
export const priceText = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
// The normal name is written in capitals, like all signs in the city. A name somebody made up stays the way they wrote it.
export const signText = (id, name) => (!name || name === BIZ[id].name ? BIZ[id].name.toUpperCase() : name);
export const dusty = (color, grime) => (grime ? `#${new THREE.Color(color).lerp(new THREE.Color('#8b8478'), grime * 0.8).getHexString()}` : color);

// A name on a board with a frame.
export function nameBoard(k, add, text, { x = 0, y, z, w, h, color, frame = '#ffffff', glow = false, thick = 0.18 }) {
  k.box(w + 0.26, h + 0.26, thick, frame, x, y - h / 2 - 0.13, z - thick / 2 - 0.01, { round: 0.06 });
  add(sign(text, { w, h, bg: dusty(color, k.grime), fg: dusty(textOn(color), k.grime), glow: glow && !k.grime }), x, y, z);
}
// Letters below each other, for a tall sign.
export function tallSign(text, { w, h, bg, fg, glow }) {
  const m = sign(' ', { w, h, bg, glow }); const c = m.material.map.image; const q = c.getContext('2d'); const step = (c.height * 0.94) / text.length;
  q.font = `${Math.min(step * 1.02, c.width * 1.1)}px "Lilita One"`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = fg; [...text].forEach((l, i) => q.fillText(l, c.width / 2, c.height * 0.03 + step * (i + 0.54))); return m;
}
// FOR SALE and the price, on two posts. It stays clean and bright, so everybody finds it. `w` and `h` are the size of the board, and `both` writes on its back too.
export function saleSign(k, add, price, { x, z, y = 1, w = 3.3, h = 1.9, both = false }) {
  const px = 110; const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const q = c.getContext('2d'); const W = c.width; const H = c.height; const top = H * 0.46;
  q.fillStyle = '#fffaf0'; q.fillRect(0, 0, W, H); q.fillStyle = RED; q.fillRect(0, 0, W, top); q.textAlign = 'center'; q.textBaseline = 'middle';
  const write = (text, color, size, at) => { q.font = `${size}px "Lilita One"`; const t = q.measureText(text).width; if (t > W * 0.9) q.font = `${(size * W * 0.9) / t}px "Lilita One"`; q.fillStyle = color; q.fillText(text, W / 2, at); };
  write('FOR SALE', '#ffffff', top * 0.82, top * 0.54); write(price, NAVY, (H - top) * 0.84, top + (H - top) * 0.53);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const g = new THREE.PlaneGeometry(w, h); const m = new THREE.Mesh(both ? twoFaces(g, 0.13) : g, new THREE.MeshBasicMaterial({ map })); m.userData.ownMaterial = true;
  const o = { clean: true }; for (const s of [-1, 1]) { const at = x + s * (w / 2 + 0.05); k.box(0.17, y + h + 0.22, 0.17, '#8a5a33', at, 0, z, o); k.ball(0.14, '#ffc83d', at, y + h + 0.3, z, { ...o, seg: 10, rows: 8 }); }
  k.box(w + 0.1, h + 0.12, 0.1, '#ffffff', x, y - 0.06, z, o); if (!both) m.geometry.translate(0, 0, 0.065); add(m, x, y + h / 2, z); return m;
}
function twoFaces(g, thick) { g.translate(0, 0, thick / 2); return mergeGeometries([g, g.clone().rotateY(Math.PI)]); }
// Nobody is at home: no light behind the windows, not even at night.
export function unlit(k) { const c = new THREE.Color('#61707c'); for (const g of ['winA', 'winB']) { for (const o of k.parts[g] || []) { const a = o.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); (k.parts.solid ||= []).push(o); } delete k.parts[g]; } }
