// Small helpers every part of the server uses.
export const has = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const rand = (a, b) => a + Math.random() * (b - a);
export const no = (text) => ({ err: text });
// Money that came from a browser: a real, positive number, in whole cents.
export const amt = (v) => { const n = Math.floor(Number(v) * 100) / 100; return Number.isFinite(n) && n > 0 ? Math.min(n, 1e12) : 0; };
export const near = (c, r, x, z, d) => { const p = c.on.get(r.id)?.pos; return !!p && Math.hypot(p.x - x, p.z - z) <= d; };
