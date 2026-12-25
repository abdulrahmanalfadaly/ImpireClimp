// What players see around a restart: the countdown, the screen while the city is away, and going back in.

const $ = (s) => document.querySelector(s); const BACK = 'empire-climb-back';
const AWAY = {
  update: ['Updating the city', 'Everything you own is saved. Leave this page open and you go back in by yourself, usually in under a minute.'],
  closed: ['The city is closed right now', 'Everything you own is saved. Leave this page open and you go back in by yourself when it opens again.'],
};
export const timeLeft = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
// The city gives every start its own number, so a page can tell a city that was started again from one that is still closing.
export async function backAgain(run) { for (let n = 0; ; n++) { await new Promise((r) => { setTimeout(r, Math.min(8000, 700 * 1.3 ** n)); }); try { const r = await fetch('/here', { cache: 'no-store', signal: AbortSignal.timeout(4000) }); const m = r.ok && await r.json(); if (m && m.run !== run) return; } catch { /* still away */ } } }
// True once, right after this page loaded itself again to get the new version.
export function cameBack() { try { const v = sessionStorage.getItem(BACK); sessionStorage.removeItem(BACK); return !!v; } catch { return false; } }

export class Restart {
  constructor(snd) { this.snd = snd; this.run = null; this.timer = null; this.gone = false; }
  // m has how many milliseconds are left, and the owner's own words. Nothing means there is no restart, or not any more.
  set(m) {
    clearInterval(this.timer); const box = $('#restart'); if (!m) { box.hidden = true; return; } const till = performance.now() + m.in; let rang = m.in <= 10000;
    box.querySelector('small').textContent = `${m.words ? `${m.words}\n` : ''}Everything is saved. You come back by yourself.`; const em = box.querySelector('em'); this.snd.play('message');
    const tick = () => { const ms = till - performance.now(); em.textContent = timeLeft(ms); if (ms <= 10000 && !rang) { rang = true; this.snd.play('message'); } box.classList.toggle('soon', ms <= 10000); }; tick(); box.hidden = false; this.timer = setInterval(tick, 250);
  }
  async away(why) { if (this.gone) return; this.gone = true; this.set(null); const box = $('#away'); const [a, b] = AWAY[why]; box.querySelector('h2').textContent = a; box.querySelector('p').textContent = b; box.hidden = false; await backAgain(this.run); this.reload(); }
  // Loading the page again is what brings the new version to the player.
  reload() { try { sessionStorage.setItem(BACK, '1'); } catch { /* then it stops at the title */ } location.reload(); }
}
