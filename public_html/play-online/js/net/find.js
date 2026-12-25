// Finding a place by name. Small spelling mistakes, half a name and what you do there all work.
const tidy = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/colour/g, 'color').replace(/harbour/g, 'harbor').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// How many letters differ: a wrong, missing or extra letter, or two that swapped places. It stops counting above `max`.
function off(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1; let last = null; let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (last && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], last[j - 2] + 1); } last = row; row = next; }
  return row[b.length];
}
// How well one typed word fits one word of a place: 0 is not at all.
const fit = (q, w) => { if (w === q) return 5; if (w.startsWith(q)) return 4; if (q.length > 2 && w.includes(q)) return 2; if (q.length < 4) return 0; const max = q.length > 7 ? 2 : 1; return off(q, w, max) <= max || off(q, w.slice(0, q.length), max) <= max ? 1.5 : 0; };

// `list` is places with a name, the area they are in, and other words people may use for them. The best ones come first.
export function find(list, text, most = 7) {
  const q = tidy(text); if (!q) return []; const words = q.split(' ');
  return list.map((p, i) => {
    const name = tidy(p.name); const parts = [[name, 10], [tidy(p.area || ''), 3], [tidy(p.find || ''), 4]].map(([s, k]) => [s ? s.split(' ') : [], k]); let score = name === q ? 200 : name.startsWith(q) ? 100 : name.includes(q) && q.length > 2 ? 40 : 0;
    // Every word that was typed has to fit somewhere. "bank" and "the bank" both find the bank.
    for (const w of words) { const s = Math.max(0, ...parts.flatMap(([l, k]) => l.map((x) => fit(w, x) * k))); if (!s && !/^(the|a|an|to|in|of|and|my)$/.test(w)) return null; score += s; }
    return score ? { p, i, score } : null;
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.i - b.i).slice(0, most).map((r) => r.p);
}
