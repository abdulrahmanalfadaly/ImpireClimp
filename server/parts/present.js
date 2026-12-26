// The present at the fountain: one for everybody, every real day.
import { no, near } from '../tools.js';
import { PETS } from '../../public_html/play-online/js/content.js';
import { PET_MAX } from '../../public_html/play-online/js/net/rules.js';
import { dayOf } from '../../public_html/play-online/js/net/together-rules.js';
import { PRESENT_AT, WEEK, stepOf, presentPay } from '../../public_html/play-online/js/net/plant-rules.js';

export default {
  name: 'present',
  actions: {
    present(c, r) {
      const { s } = r; const day = dayOf(c.now()); if (s.present?.day === day) return no('You already opened the present of today.'); if (!near(c, r, ...PRESENT_AT, 6)) return no('Go to the big present at the fountain.');
      const step = stepOf(s.present); const g = WEEK[step]; const got = { step, pay: presentPay(g, r.topRank()), tickets: g.tickets || 0, fur: g.fur || null, egg: g.egg || null }; s.present = { day, n: (s.present?.n || 0) + 1 };
      // An egg needs a place to sleep. Without one, its price is paid instead.
      if (got.egg) { if (s.pals.length < PET_MAX) { s.pals.push({ uid: ++s.uid, kind: got.egg, name: PETS[got.egg].name, xp: 0, did: {} }); r.syncPets(); } else { got.pay += PETS[got.egg].cost; got.egg = null; } }
      if (got.pay) r.earn(got.pay, 'event'); s.tickets += got.tickets; if (got.fur) s.home.store.push(got.fur); r.gainXp(10); r.changed(); return got;
    },
  },
};
