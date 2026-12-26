// The evening event as you see it: when it starts, and what you get afterwards. The event itself looks after its own screens.
import { Timed } from './clock.js';
import { fmt } from '../state.js';
import { icon } from '../ui.js';
import { EVENINGS } from './evening-rules.js';

const PIC = { rain: 'place-bank', hide: 'hide-bush', race: 'course-finish', giant: 'ride-fisher', kart: 'ride-kart', fire: 'event-fire' };
export class Evening extends Timed {
  constructor(ctx) {
    super(); Object.assign(this, ctx); this.name = 'evening'; this.data = null; this.ui.eveningBox = () => this.box();
    this.me.on('evening', (d) => { this.snd.play('big'); this.hooks.cheer(); this.ui.toast('trophy', 'Thank you for playing together!', `Everybody gets ${fmt(d.pay)} and ${d.tickets} tickets.`); });
  }
  set(d) { this.data = d; this.end = this.t + d.left; if (this.ui.open && this.ui.app === 'today') this.ui.refresh(); }
  // The time on the clock of this device.
  time() { return new Date(Date.now() + (this.end - this.t) * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); }
  when() { const at = new Date(Date.now() + (this.end - this.t) * 1000); const m = Math.max(1, Math.round((this.end - this.t) / 60)); return this.data.on ? 'Going on right now' : m < 60 ? `Starts in ${m === 1 ? 'one minute' : `${m} minutes`}` : `${at.toDateString() === new Date().toDateString() ? 'Today' : 'Tomorrow'} at ${this.time()}`; }
  // Whoever comes in during the last hour hears about it once.
  update() { const d = this.data; if (!d || d.off || d.on || this.told || this.end - this.t > 3600 || this.end - this.t < 90 || !this.hooks.canMeet()) return; this.told = true; const [name, ic, note] = EVENINGS[d.id]; this.ui.toast(ic, `${name} at ${this.time()}`, `For everybody. ${note}.`); }
  games() { const d = this.data; if (!d || d.off) return []; const [name, , note, at] = EVENINGS[d.id]; const soon = d.on || this.end - this.t < 600; return at || !soon ? [{ pic: PIC[d.id], name: `Tonight: ${name.toLowerCase()}`, note: `${this.when()}. ${note}`, hot: soon, at: at || [0, 9], where: soon ? 'Right now' : 'Every evening' }] : []; }
  box() { const d = this.data; if (!d || d.off) return ''; const [name, ic, note, at] = EVENINGS[d.id]; return `<div class="box evebox"><i>${icon(ic)}</i><div class="grow"><h3>${name}</h3><b>${this.when()}</b><p class="muted">${note}. Then a party at the fountain, with a prize for everybody who is there.</p></div></div>`; }
}
