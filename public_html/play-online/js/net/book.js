// The collection book on the phone: everything you ever found, empty places for what is missing, and a prize for every full page.
import { fmt } from '../state.js';
import { icon } from '../ui.js';
import { ITEMS } from '../data.js';
import { PETS, STYLE, FISH, MURALS, FURNITURE, JOB_PAY } from '../content.js';
import { muralUrl } from '../murals.js';
import { FINISH, nice } from './rules.js';
import { PAGES, PAGE_IDS, extra, hasIt, pageOf } from './book-rules.js';

const rare = (id) => { const [t, f] = id.split('-'); return `${FINISH[f].name} ${ITEMS[t].name.toLowerCase()}`; };
const egg = (p) => (p.home ? `Only in the ${p.home} egg` : !p.only ? 'At Threads & Paws' : p.rarity === 'rare' || p.rarity === 'legendary' ? 'In the sky egg' : 'In the city egg');
// How one place in the book looks: its picture, its name, and where to find it.
const CELL = {
  fish: [(id) => `fish-${id}`, (id, own) => (own ? FISH[id].name : '???'), (id) => { const f = FISH[id]; return f.night ? 'Comes out after 6 pm' : f.rain ? 'Loves the rain' : f.far > 0.6 ? 'Lives far out' : 'Not caught yet'; }],
  murals: [null, (id, own) => (own ? MURALS[id] : '???'), () => 'Still under the dirt'],
  wear: [(id) => `style-${id}`, (id) => STYLE[id].name, (id) => { const f = STYLE[id]; return f.tix ? 'At the prize stand' : f.chest ? 'In a treasure chest' : `${fmt(f.cost)} at Threads & Paws`; }],
  pets: [(id) => `pet-${id}`, (id) => PETS[id].kind, (id) => egg(PETS[id])],
  rare: [(id) => `rare-${id}`, rare, () => ''],
};
const LINE = {
  fish: 'Fish from the pier or from a boat.', murals: 'Every wall you clean at the car wash hides one.', wear: 'Things to wear, from the shop, the Fun Park and the sea.',
  pets: 'You do not need the four pets of the seasons for the prize.', rare: 'From auctions, treasure chests, and sometimes from a perfect repair. What you sell stays in your book.',
};
export class Book {
  constructor(ctx) {
    Object.assign(this, ctx); this.name = 'book'; this.page = PAGE_IDS[0]; this.ui.app_album = () => this.view(); this.ui.bookPrizes = () => this.waiting();
    this.me.on('found', ({ got, full }) => {
      if (got.length === 1) { const [page, id] = got[0]; const q = pageOf(this.me.s, page); this.ui.toast('book', `New in your book: ${CELL[page][1](id, true)}`, `${PAGES[page].name}: ${q.n} of ${q.of}.`); } else if (got.length) this.ui.toast('book', `${got.length} new things in your book`, 'Open Collection on your phone.');
      for (const p of full) { this.snd.play('win'); this.page = p; this.ui.toast('trophy', `Your page "${PAGES[p].name}" is full!`, 'Open Collection on your phone and take your prize.'); }
    });
  }
  // How many prizes wait, for the mark on the phone.
  waiting() { return PAGE_IDS.filter((p) => { const q = pageOf(this.me.s, p); return q.full && !q.won; }).length; }
  prize(id, q) {
    const p = PAGES[id]; const pay = fmt(nice(JOB_PAY[this.me.topRank()] * p.x)); const name = FURNITURE[p.trophy].name;
    return `<div class="crewgoal ${q.full ? 'on' : ''}">${this.ui.img(`fur-${p.trophy}`)}<div class="grow"><p class="num"><b>${q.n}</b> of ${q.of}</p><div class="xpbar"><i style="width:${(q.n / q.of) * 100}%"></i></div><small>${q.won ? `You have the ${name.toLowerCase()}. Put it in your home.` : `${q.full ? 'Your prize' : 'Fill this page'}: ${name}, ${pay} and ${p.tickets} tickets`}</small></div></div>${q.full && !q.won ? '<button class="btn gold wide" data-a="prize">Take your prize</button>' : ''}`;
  }
  cell(id, i) {
    const page = this.page; const own = hasIt(this.me.s, page, i); const [pic, name, hint] = CELL[page]; const n = page === 'fish' && own ? `Caught ${this.me.s.fish[i]}` : own ? '' : hint(i); const x = extra(page, i) && !own ? ' extra' : '';
    return `<figure class="${own ? '' : 'hid'}${x}">${pic ? this.ui.img(pic(i)) : own ? `<img src="${muralUrl(+i)}" alt="">` : '<i></i>'}<figcaption>${name(i, own)}${n ? `<small>${n}</small>` : ''}</figcaption></figure>`;
  }
  view() {
    const id = this.page; const s = this.me.s; const q = pageOf(s, id); const all = PAGE_IDS.map((p) => [p, pageOf(s, p)]);
    return { html: `<div class="pages" role="tablist">${all.map(([p, x]) => `<button role="tab" aria-selected="${p === id}" class="${p === id ? 'on' : ''}" data-a="page" data-v="${p}">${icon(PAGES[p].icon)}<b>${PAGES[p].name}</b><small class="num">${x.n} of ${x.of}</small>${x.full && !x.won ? '<em></em>' : ''}</button>`).join('')}</div>${this.prize(id, q)}<p class="muted">${LINE[id]}</p><div class="collect of-${id}">${PAGES[id].ids.map((i) => this.cell(id, i)).join('')}</div>`,
      more: { page: (v) => { this.page = v; this.ui.phone('album'); }, prize: () => this.take() } };
  }
  async take() { const p = PAGES[this.page]; const r = await this.ui.ask('page', this.page); if (!r) return; this.snd.play('big'); this.hooks.cheer(); this.ui.toast('trophy', `${FURNITURE[p.trophy].name}!`, `It is with your things at home. You also got ${fmt(r.pay)} and ${r.tickets} tickets.`); this.ui.phone('album'); }
}
