// Pages of the phone that only need your own things: goals, perks and the money moves.
import { UI, icon, lessonBox } from './ui.js';
import { fmt } from './state.js';
import { LESSONS } from './data.js';
import { JOBS, PERKS, xpFor } from './content.js';

export class GameUI extends UI {
  constructor(game, sound, thumbs, hooks) {
    super(game, sound, thumbs, hooks);
    game.on('level', (n) => { this.snd.play('win'); this.toast('perk', `Level ${n}`, game.s.picks ? 'Pick a new perk on your phone.' : ''); });
    game.on('goal', ({ text, pay, all }) => { this.snd.play('perfect'); this.toast('target', all ? 'All three goals done!' : 'Goal done', `${text}. You earned ${fmt(pay)}.`); });
    game.on('unlock', (id) => { this.snd.play('message'); this.toast('job', `New job: ${JOBS[id].name}`, 'Find it on your phone map.'); });
  }
  goalList() { const g = this.g; return `<ul class="goals">${g.s.goals.map((o) => `<li class="${o.done ? 'done' : ''}">${icon(o.done ? 'star' : 'target')}<span>${g.goalText(o)}</span><b class="num">${o.done ? 'Done' : fmt(g.goalPay())}</b></li>`).join('')}</ul>`; }
  app_perks() {
    const g = this.g; const s = g.s; const pick = s.picks > 0; const own = s.perks.map((k) => `<li>${icon('perk')}<div class="grow"><b>${PERKS[k][0]}</b><small>${PERKS[k][1]}</small></div></li>`).join('');
    return { html: `<div class="box"><div class="between"><h3>Level ${s.level}</h3><span class="muted num">${s.xp} of ${xpFor(s.level)}</span></div><div class="xpbar"><i style="width:${(s.xp / xpFor(s.level)) * 100}%"></i></div><p class="muted" style="margin-top:8px">You earn experience by fixing, selling, working, learning and building. A nicer room helps you learn faster.</p></div>${pick ? this.perkCards() : ''}${own ? `<ul class="list box perklist">${own}</ul>` : '<p class="muted">Every level gives you one perk to keep for good.</p>'}`, more: { perk: (v) => { this.takePerk(v, () => this.phone('perks')); } } };
  }
  perkCards() { return `<p class="lab">Pick one to keep</p><div class="perks">${this.g.perkChoices().map((k) => `<button data-a="perk" data-v="${k}">${icon('perk')}<b>${PERKS[k][0]}</b><span>${PERKS[k][1]}</span></button>`).join('')}</div>`; }
  perks() { this.perkDue = false; if (!this.g.s.picks) return; this.show(`<header><div><h2>Level ${this.g.s.level}!</h2><p>You are getting good at this.</p></div></header><div class="stack">${this.perkCards()}<button class="btn ghost wide" data-a="close">Decide later</button></div>`, { perk: (v) => this.takePerk(v, () => (this.g.s.picks ? this.perks() : this.close())) }); }
  look() { const s = this.g.s; return { ...s.player.look, shoes: s.gold ? '#ffc83d' : s.player.look.shoes || '#ffffff', extras: Object.values(s.wear) }; }
  app_moves() { const s = this.g.s; return { html: `<p class="muted">You have picked up ${s.lessons.length} of ${Object.keys(LESSONS).length}. They all work outside the game too.</p>${s.lessons.map(lessonBox).join('') || '<p class="talk">Sell your first repair to earn one.</p>'}` }; }

}
