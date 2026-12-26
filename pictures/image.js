// Everything that happens to a picture after it is made: checking it, making it small for the game, and the sheet to choose from.
import sharp from 'sharp';

// Otherwise it keeps files open after reading them, and Windows does not let open files be replaced or removed.
sharp.cache(false);

// What the picture model gets to look at. Looking costs money too, so it is no larger than it has to be.
export const toLookAt = (file, size) => sharp(file).resize(size, size, { fit: 'inside' }).png().toBuffer();

// Whether the four corners are see-through, which shows if the background was really left out.
export async function isClear(bytes) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => data[(y * info.width + x) * 4 + 3]; const r = info.width - 3; const b = info.height - 3;
  return [at(2, 2), at(r, 2), at(2, b), at(r, b)].every((a) => a < 16);
}

// Cuts off the empty edge, makes it the size for the game, and presses it until it is light enough.
export async function forGame(bytes, { game: [w, h], kb, clear }) {
  let s = sharp(bytes);
  if (clear) s = sharp(await s.trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png().toBuffer());
  const small = await s.resize(w, h, clear ? { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } } : { fit: 'cover' }).png().toBuffer();
  for (let quality = 84; ; quality -= 8) { const out = await sharp(small).webp({ quality, alphaQuality: 90, effort: 6 }).toBuffer(); if (out.length <= kb * 1024 || quality <= 44) return { bytes: out, quality, fits: out.length <= kb * 1024 }; }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// rows: [{ title, cells: [{ label, bytes, picked }] }]. One row for each picture, the one from the game today first.
export async function sheet(rows) {
  const C = 340; const HEAD = 44; const FOOT = 40; const wide = Math.max(...rows.map((r) => r.cells.length)); const W = wide * C; const H = rows.length * (HEAD + C + FOOT); const parts = []; let svg = '';
  for (const [y, row] of rows.entries()) {
    const top = y * (HEAD + C + FOOT); svg += `<text x="16" y="${top + 31}" font-size="24" font-weight="700">${esc(row.title)}</text>`;
    for (const [x, c] of row.cells.entries()) {
      const pic = await sharp(c.bytes).resize(C - 40, C - 40, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(); parts.push({ input: pic, left: x * C + 20, top: top + HEAD + 20 });
      svg += `<text x="${x * C + C / 2}" y="${top + HEAD + C + 25}" font-size="20" text-anchor="middle">${esc(c.label)}</text>`;
      if (c.picked) svg += `<rect x="${x * C + 6}" y="${top + HEAD + 6}" width="${C - 12}" height="${C - 12}" rx="14" fill="none" stroke="#1a7f4b" stroke-width="6"/>`;
    }
  }
  const words = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Arial, sans-serif" fill="#1d2b4f">${svg}</svg>`);
  return sharp({ create: { width: W, height: H, channels: 3, background: '#dce9f2' } }).composite([...parts, { input: words, left: 0, top: 0 }]).jpeg({ quality: 86 }).toBuffer();
}
