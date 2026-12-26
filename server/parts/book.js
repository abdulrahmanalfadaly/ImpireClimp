// The collection book: remembers every rare thing, pet and outfit somebody ever had, and gives the prize of a full page.
import { no } from '../tools.js';
import { JOB_PAY } from '../../public_html/play-online/js/content.js';
import { nice } from '../../public_html/play-online/js/net/rules.js';
import { PAGES, PAGE_IDS, fresh, pageOf, holds } from '../../public_html/play-online/js/net/book-rules.js';

// Writes down what is new, and says what that was.
function note(r) {
  const f = (r.s.found ||= fresh()); const out = []; const now = holds(r.s); for (const page in now) for (const id of now[page]) if (!f[page].includes(id)) { f[page].push(id); out.push([page, id]); }
  return out;
}
// Pages that are full and still have their prize.
const ready = (r) => PAGE_IDS.filter((p) => { const q = pageOf(r.s, p); return q.full && !q.won; });
export default {
  name: 'book',
  join(c, r) { note(r); r.tmp.full = []; },
  tick(c, dt) {
    c.bookT = (c.bookT || 0) + dt; if (c.bookT < 1) return; c.bookT = 0;
    for (const id of c.on.keys()) {
      const r = c.people[id]; const got = note(r); const full = ready(r).filter((p) => !r.tmp.full.includes(p)); if (!got.length && !full.length) continue;
      r.tmp.full.push(...full); c.dirty = true; c.push(r); c.send(id, { t: 'fx', type: 'found', data: { got, full } });
    }
  },
  actions: {
    page(c, r, id) {
      if (!PAGE_IDS.includes(id)) return no('There is no such page.'); note(r); const q = pageOf(r.s, id); if (q.won) return no('You already took this prize.'); if (!q.full) return no(`${q.of - q.n} more to go on this page.`);
      const p = PAGES[id]; const pay = nice(JOB_PAY[r.topRank()] * p.x); r.s.found.won.push(id); r.s.home.store.push(p.trophy); r.s.tickets += p.tickets; r.earn(pay, 'event'); r.gainXp(40); r.changed();
      c.news(p.icon, `${r.s.player.name} filled the page "${p.name}" in the collection book!`, r.id); return { pay, tickets: p.tickets, trophy: p.trophy };
    },
  },
};
