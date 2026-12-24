// The newer screens: the phone and its apps, jobs, the bank's three desks, the style shop, city projects and your home shop.
import { UI, icon, esc, stars, lessonBox, plural } from './ui.js';
import { fmt } from './state.js';
import { BIZ, LESSONS } from './data.js';
import { JOBS, RUSH, PERKS, xpFor, STOCKS, STOCK_ORDER, FISH, MURALS } from './content.js';
import { muralUrl } from './murals.js';

const an = (w) => `${/^[AEIOU]/.test(w) ? 'an' : 'a'} ${w}`;
const hours = (h) => (h === 1 ? '1 hour' : h % 1 ? `${Math.floor(h) ? `${Math.floor(h)} h ` : ''}${Math.round((h % 1) * 60)} min` : `${h} hours`);
const STEPS = [5, 15, 50, 100, 200, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const RUSH_HOW = ['Tap what the customer wants, then tap the customer.', 'Watch the bars. People leave when theirs runs out.', 'Serve several in a row without a mistake for bigger tips.'];
const SCORE = { delivery: (n) => `${n} seconds to spare`, wash: (n) => `${n}% clean`, fishing: (n) => fmt(n), auction: (n) => `${fmt(n)} ahead`, crane: (n) => plural(n, 'floor') };

function line(h, color, w = 120, hh = 40) {
  const a = Math.min(...h); const b = Math.max(...h); const pts = h.map((v, i) => `${((i / (h.length - 1)) * (w - 8) + 4).toFixed(1)},${(hh - 5 - ((v - a) / (b - a || 1)) * (hh - 10)).toFixed(1)}`); const end = pts[pts.length - 1].split(',');
  return `<svg class="spark" viewBox="0 0 ${w} ${hh}" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${end[0]}" cy="${end[1]}" r="4" fill="${color}"/></svg>`;
}

export class GameUI extends UI {
  constructor(game, sound, thumbs, hooks) {
    super(game, sound, thumbs, hooks);
    game.on('level', (n) => { this.perkDue = game.s.picks > 0; this.snd.play('win'); this.toast('perk', `Level ${n}`, game.s.picks ? 'You can pick a new perk.' : ''); });
    game.on('goal', ({ text, pay, all }) => { this.snd.play('perfect'); this.toast('target', all ? 'All three goals done!' : 'Goal done', `${text}. You earned ${fmt(pay)}.`); });
    game.on('unlock', (id) => { this.snd.play('message'); this.toast('job', `New job: ${JOBS[id].name}`, 'Find it on your phone map.'); });
  }
  chips(max, act, list = STEPS) { return `<div class="chips">${list.filter((n) => n <= max).slice(-4).map((n) => `<button class="chip num" data-a="${act}" data-v="${n}">${fmt(n)}</button>`).join('')}${max >= 1 ? `<button class="chip" data-a="${act}" data-v="${max}">All</button>` : ''}</div>`; }

  // ---- jobs ----
  jobInfo(id) { return RUSH[id] ? { name: RUSH[id].name, how: RUSH_HOW, pitch: `Run the counter at your ${BIZ[id].name} for a while.`, img: `place-${id}`, skill: 'Look after people' } : { ...JOBS[id], img: `place-${JOBS[id].place}` }; }
  job(id) {
    const g = this.g; const j = this.jobInfo(id); const s = g.s;
    if (!RUSH[id] && !g.jobOpen(id)) return this.show(`<header>${this.img(j.img)}<div><h2>${j.name}</h2><p>${j.pitch}</p></div></header><div class="stack"><p class="talk">They only take people with a bit of experience. ${j.unlock} and this job is yours.</p><button class="btn gold wide" data-a="close">Got it</button></div>`);
    const no = g.jobBlocked(id); const best = s.jobs.best[id]; const left = g.jobLeft(id);
    this.show(`<header>${this.img(j.img)}<div><h2>${j.name}</h2><p>${j.pitch}</p></div></header><div class="stack"><ol class="how">${j.how.map((t, i) => `<li><b>${i + 1}</b><span>${t}</span></li>`).join('')}</ol>
      <div class="stat3 num"><div><small>Good work pays</small><b>${id === 'auction' ? 'What you win' : id === 'fishing' ? 'What you catch' : `About ${fmt(g.jobPay(id))}`}</b></div><div><small>Takes</small><b>${hours(g.jobHours(id))}</b></div><div><small>Your best</small><b>${s.jobs.stars[id] === undefined ? 'Not yet' : best && !RUSH[id] ? SCORE[id](best) : best ? `${best} served` : `${s.jobs.stars[id]} stars`}</b></div></div>
      ${no ? `<p class="talk">${no}</p><button class="btn gold wide" data-a="practice">Practise for fun, no pay</button>` : `<button class="btn gold wide" data-a="play">Start</button><div class="between"><span class="muted">${plural(left, 'booking')} left today</span><button class="link" data-a="practice">Practise first, no pay</button></div>`}</div>`, { play: () => { this.close(); this.hooks.play(id, false); }, practice: () => { this.close(); this.hooks.play(id, true); } });
  }
  jobDone(id, res, r) {
    const j = this.jobInfo(id); const g = this.g; const st = r ? r.stars : res.q >= 0.85 ? 3 : res.q >= 0.55 ? 2 : res.q >= 0.2 ? 1 : 0; const words = ['Everyone has a day like that', 'It is a start', 'Good work', 'Brilliant work']; this.snd.play(st > 1 ? 'big' : st ? 'win' : 'okay');
    const lesson = r?.lesson ? lessonBox(r.lesson) : ''; const again = !g.jobBlocked(id);
    this.show(`<div class="done"><div class="bigstars">${[1, 2, 3].map((i) => `<svg viewBox="0 0 24 24" class="${i <= st ? 'on' : ''}" style="--i:${i}"><path d="M12 3l2.7 5.7 6.2.8-4.6 4.3 1.2 6.2L12 17l-5.5 3 1.2-6.2L3.1 9.5l6.2-.8z"/></svg>`).join('')}</div><h2>${words[st]}</h2><p class="muted">${esc(res.note)}</p></div><div class="stack">${res.mural !== undefined && res.mural !== null ? `<img class="mural" src="${muralUrl(res.mural)}" alt="${MURALS[res.mural]}">` : ''}
      ${r ? `<div class="stat3 num"><div><small>${r.pay < 0 ? 'You lost' : 'You earned'}</small><b class="${r.pay < 0 ? 'bad' : 'good'}">${fmt(Math.abs(r.pay))}</b></div><div><small>Experience</small><b>+${r.xp}</b></div><div><small>${r.record && r.score ? 'New best!' : 'Time spent'}</small><b>${r.record && r.score ? (RUSH[id] ? `${r.score} served` : SCORE[id](r.score)) : hours(g.jobHours(id))}</b></div></div>${RUSH[id] && st ? `<p class="muted">People liked that. About ${st * 10}% more customers today and tomorrow.</p>` : ''}` : '<p class="muted" style="text-align:center">That was practice, so no pay and no time passed.</p>'}${lesson}
      <div class="row"><button class="btn gold" data-a="again">${again ? 'Go again' : 'Practise again'}</button><button class="btn ghost" data-a="close">Done</button></div></div>`, { again: () => { this.close(); this.hooks.play(id, !r || !again); } });
  }

  // ---- bank ----
  bank(tab = 'save') {
    const g = this.g; const s = g.s; let body = ''; const grow = (d) => fmt(s.savings * 1.02 ** d); const m = s.market; const lim = g.loanLimit();
    if (tab === 'save') body = `<div class="box"><div class="between"><h3>Your savings</h3><b class="big num" style="font-size:1.7rem">${fmt(s.savings)}</b></div>${s.savings > 0 ? `<p class="muted num">Grows 2% every night. Leave it alone and it becomes ${grow(10)} in 10 days, or ${grow(30)} in 30.</p>` : '<p class="muted">Savings grow 2% every night. Even $5 is a start.</p>'}<p class="lab" style="margin-top:12px">Put in (you have ${fmt(s.cash)})</p>${s.cash >= 1 ? this.chips(s.cash, 'in') : '<p class="muted">You have no cash on you.</p>'}${s.savings >= 1 ? `<p class="lab" style="margin-top:12px">Take out</p>${this.chips(s.savings, 'out')}` : ''}</div>
      <div class="box"><h3>Pay yourself first</h3><p class="muted">Each night, move part of the day's profit into savings before you can spend it.</p><div class="chips" style="margin-top:8px">${[0, 10, 20, 30, 50].map((p) => `<button class="chip ${s.autosave === p ? 'on' : ''}" data-a="auto" data-v="${p}">${p ? `${p}%` : 'Off'}</button>`).join('')}</div></div>`;
    if (tab === 'loan') body = `<div class="box"><div class="between"><h3>Loan</h3><b class="num ${s.loan ? 'bad' : ''}">${s.loan ? `You owe ${fmt(s.loan)}` : 'Nothing owed'}</b></div><p class="muted">Costs 4% every day, and 10% is paid back automatically each night.${s.loan ? ` Tonight that is ${fmt(s.loan * 0.04)} just in interest.` : ' Borrow $100 for 10 days and you pay back about $126.'}</p>${lim >= 20 ? `<p class="lab" style="margin-top:10px">Borrow up to ${fmt(lim)}</p>${this.chips(lim, 'borrow', STEPS.slice(1))}` : ''}${s.loan > 0 && s.cash >= 1 ? `<p class="lab" style="margin-top:10px">Pay back</p>${this.chips(Math.min(s.loan, s.cash), 'repay')}` : ''}</div>`;
    if (tab === 'invest') body = !g.marketOpen() ? `<p class="talk">The market desk opens when your net worth reaches ${fmt(600)}. Until then, savings are the safe place to start.</p>` : `${m.news ? `<p class="talk"><b>In the news:</b> ${m.news.text}. News is a clue, not a promise.</p>` : '<p class="muted">No market news today. Prices move once a night.</p>'}<ul class="list box">${STOCK_ORDER.map((id) => { const h = m.p[id]; const ch = h[h.length - 1] / h[h.length - 2] - 1; const own = g.holding(id); return `<li><button class="stock" data-a="stock" data-v="${id}"><span class="grow"><b>${STOCKS[id].name}</b><small>${own ? `You own ${fmt(own)}` : STOCKS[id].note}</small></span>${line(h, STOCKS[id].color, 90, 36)}<span class="num amt"><b>${fmt(h[h.length - 1])}</b><small class="${ch >= 0 ? 'good' : 'bad'}">${ch >= 0 ? 'up' : 'down'} ${Math.abs(ch * 100).toFixed(1)}%</small></span></button></li>`; }).join('')}</ul>${g.stocksValue() ? `<p class="muted num">Your investments are worth ${fmt(g.stocksValue())} today. They count towards your net worth.</p>` : ''}`;
    const acts = { tab: (v) => this.bank(v), stock: (v) => this.stock(v) }; const act = (k, fn, snd) => { acts[k] = (v) => { fn(+v); this.snd.play(snd); this.bank(tab); }; }; act('in', (v) => g.deposit(v), 'coin'); act('out', (v) => g.withdraw(v), 'spend'); act('borrow', (v) => g.borrow(v), 'coins'); act('repay', (v) => g.repay(v), 'coin'); act('auto', (v) => { s.autosave = v; if (v) g.learn('payself'); g.changed(); }, 'tap');
    this.show(`<header>${this.img('place-bank')}<div><h2>Climb Bank</h2><p>Save it, grow it, or borrow it.</p></div></header><div class="tabs" role="tablist">${[['save', 'Savings'], ['invest', 'Invest'], ['loan', 'Loan']].map(([k, n]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-a="tab" data-v="${k}">${n}</button>`).join('')}</div><div class="stack">${body}</div>`, acts);
  }

  goalList() { const g = this.g; return `<ul class="goals">${g.s.goals.map((o) => `<li class="${o.done ? 'done' : ''}">${icon(o.done ? 'star' : 'target')}<span>${g.goalText(o)}</span><b class="num">${o.done ? 'Done' : fmt(g.goalPay())}</b></li>`).join('')}</ul>`; }
  app_perks() {
    const g = this.g; const s = g.s; const pick = s.picks > 0; const own = s.perks.map((k) => `<li>${icon('perk')}<div class="grow"><b>${PERKS[k][0]}</b><small>${PERKS[k][1]}</small></div></li>`).join('');
    return { html: `<div class="box"><div class="between"><h3>Level ${s.level}</h3><span class="muted num">${s.xp} of ${xpFor(s.level)}</span></div><div class="xpbar"><i style="width:${(s.xp / xpFor(s.level)) * 100}%"></i></div><p class="muted" style="margin-top:8px">You earn experience by fixing, selling, working, learning and building. A nicer room helps you learn faster.</p></div>${pick ? this.perkCards() : ''}${own ? `<ul class="list box perklist">${own}</ul>` : '<p class="muted">Every level gives you one perk to keep for good.</p>'}`, more: { perk: (v) => { this.takePerk(v, () => this.phone('perks')); } } };
  }
  perkCards() { return `<p class="lab">Pick one to keep</p><div class="perks">${this.g.perkChoices().map((k) => `<button data-a="perk" data-v="${k}">${icon('perk')}<b>${PERKS[k][0]}</b><span>${PERKS[k][1]}</span></button>`).join('')}</div>`; }
  perks() { this.perkDue = false; if (!this.g.s.picks) return; this.show(`<header><div><h2>Level ${this.g.s.level}!</h2><p>You are getting good at this.</p></div></header><div class="stack">${this.perkCards()}<button class="btn ghost wide" data-a="close">Decide later</button></div>`, { perk: (v) => this.takePerk(v, () => (this.g.s.picks ? this.perks() : this.close())) }); }
  look() { const s = this.g.s; return { ...s.player.look, shoes: s.gold ? '#ffc83d' : '#ffffff', extras: Object.values(s.wear) }; }
  app_album() {
    const s = this.g.s; const fish = Object.keys(FISH); const got = fish.filter((f) => s.fish[f]).length; const hint = (f) => (FISH[f].night ? 'Comes out after 6 pm' : FISH[f].rain ? 'Loves the rain' : FISH[f].far > 0.6 ? 'Lives far out' : 'Not caught yet');
    return { html: `<h3>Murals, ${s.murals.length} of ${MURALS.length}</h3><div class="murals">${MURALS.map((m, i) => (s.murals.includes(i) ? `<figure><img src="${muralUrl(i)}" alt=""><figcaption>${m}</figcaption></figure>` : '')).join('')}${s.murals.length < MURALS.length ? `<figure class="hid"><div></div><figcaption>${MURALS.length - s.murals.length} still under the dirt</figcaption></figure>` : ''}</div><h3>Catches, ${got} of ${fish.length}</h3><div class="fishes">${fish.map((f) => `<figure class="${s.fish[f] ? '' : 'hid'}">${this.img(`fish-${f}`)}<figcaption>${s.fish[f] ? `${FISH[f].name}<small>Caught ${s.fish[f]}</small>` : `???<small>${hint(f)}</small>`}</figcaption></figure>`).join('')}</div>` };
  }
  app_moves() { const s = this.g.s; return { html: `<p class="muted">You have picked up ${s.lessons.length} of ${Object.keys(LESSONS).length}. They all work outside the game too.</p>${s.lessons.map(lessonBox).join('') || '<p class="talk">Sell your first repair to earn one.</p>'}` }; }

}
