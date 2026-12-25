// A QR code for a short link, so a phone can open it with the camera. Always the same size (version 4, up to 78 letters).
const N = 33; const DATA = 80; const EC = 20;
const EXP = []; const LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function check(data) {
  let g = [1]; for (let i = 0; i < EC; i++) { const n = [...g, 0]; g.forEach((c, j) => { n[j + 1] ^= mul(c, EXP[i]); }); g = n; }
  const r = [...data, ...Array(EC).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); } return r.slice(data.length);
}
// Gives rows of true (dark) and false, or null when the text is too long.
export function qr(text) {
  const raw = [...new TextEncoder().encode(text)]; if (raw.length > DATA - 2) return null;
  let bits = `0100${raw.length.toString(2).padStart(8, '0')}${raw.map((b) => b.toString(2).padStart(8, '0')).join('')}0000`; const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236);
  bits = [...data, ...check(data)].map((b) => b.toString(2).padStart(8, '0')).join('');
  const m = Array.from({ length: N }, () => Array(N).fill(null)); const put = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) m[y][x] = !!v; };
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); put(cx + x, cy + y, d !== 2 && d !== 4); }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(26 + x, 26 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < N - 8; i++) { put(i, 6, i % 2 === 0); put(6, i, i % 2 === 0); }
  const f = (i) => (0b111011111000100 >> i) & 1; for (let i = 0; i < 6; i++) put(8, i, f(i)); put(8, 7, f(6)); put(8, 8, f(7)); put(7, 8, f(8)); for (let i = 9; i < 15; i++) put(14 - i, 8, f(i));
  for (let i = 0; i < 8; i++) put(N - 1 - i, 8, f(i)); for (let i = 8; i < 15; i++) put(8, N - 15 + i, f(i)); put(8, N - 8, 1);
  let k = 0; for (let right = N - 1; right > 0; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < N; v++) for (const x of [right, right - 1]) { const y = ((right + 1) & 2) ? v : N - 1 - v; if (m[y][x] === null) m[y][x] = (bits[k++] === '1') !== ((x + y) % 2 === 0); } }
  return m;
}
