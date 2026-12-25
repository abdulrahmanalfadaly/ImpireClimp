// The connection to the city, and this browser's copy of your own game.
// Nothing here decides anything about money. It asks the server, then shows what came back.
import { Resident, MINUTE_RATE, NEED_SLICES, NEW_LEVEL, NEW_BONUS, sold } from './rules.js';
import { FISH, RUSH } from '../content.js';
import { DAY_END, BIZ_ORDER } from '../data.js';

const KEY = 'empire-climb-city'; // this device's key to your character, plus sound settings
export const local = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify({ ...local.get(), ...v })); } catch { /* private window: you can play, but this device will not remember you */ } } };

export class Me extends Resident {
  constructor() {
    super(null, null); this.s.settings = { music: true, sfx: true, chat: true, ...(local.get().settings || {}) }; this.gifts = []; this.shifts = []; this.jobLog = null; this.homeOpen = false; this.biz = {};
  }
  // The server's copy always wins, except for furniture you are moving around this very second.
  apply(s, gifts, shifts) {
    this.shifts = shifts || [];
    const { settings, home, house } = this.s; this.s = { ...this.s, ...s, settings, biz: {}, projects: [], market: { own: s.market.own } }; if (this.homeOpen) this.s.home = home; if (this.homeOpen === 'garden' && this.s.house) this.s.house.garden = house.garden; this.gifts = gifts || []; this.link(); this.emit('change');
  }
  setCity(city) {
    this.city = city; this.link(); this.biz = {}; for (const id of BIZ_ORDER) { const sh = city.shops[id]; if (sold(sh) >= NEED_SLICES || sh.open) this.biz[id] = sh; } this.emit('change');
  }
  clock(m) { const c = this.city; c.minute = this.s.minute = m.minute; for (const id in m.shops) [c.shops[id].sold, c.shops[id].sales, c.shops[id].supplies] = m.shops[id]; this.emit('tickchange'); }
  advance(dt) { const c = this.city; if (c && !c.paused) c.minute = this.s.minute = Math.min(DAY_END, c.minute + dt * MINUTE_RATE); }
  slices(id) { return this.city.shops[id].slices[this.id] || 0; }
  isBoss(id) { return this.city.shops[id].boss === this.id; }
  // Working at a shop that is not yours needs a boss who is hiring, and the boss sets the wage.
  hiring(id) { if (!RUSH[id] || this.isBoss(id)) return null; const h = this.city.shops[id].help; return h ? { ...h, left: h.left + (h.kept?.[this.id] ? 1 : 0), kept: !!h.kept?.[this.id] } : { wage: 0, left: 0, n: 0 }; }
  jobLeft(id) { const h = this.hiring(id); return h ? Math.min(super.jobLeft(id), h.left) : super.jobLeft(id); }
  jobBlocked(id) { const h = this.hiring(id); return (h && !h.n ? 'Nobody is hiring here right now.' : h && !h.left ? 'All of today\'s shifts here are taken.' : null) || super.jobBlocked(id); }
  jobPay(id) { const h = this.hiring(id); return h ? Math.round(h.wage * (this.s.level < NEW_LEVEL ? NEW_BONUS : 1)) : super.jobPay(id); }
  act(name, ...args) { return this.wire.act(name, ...args); }

  // The mini games and your room still call the old rules directly. These versions remember what happened and tell the city afterwards.
  changed() { this.emit('change'); }
  learn() {}
  gainXp() {}
  count(key, n = 1) { if (this.jobLog && !this.practice) this.jobLog[key] = (this.jobLog[key] || 0) + n; }
  catchFish(id) { const first = !this.s.fish[id] && !this.practice; const value = Math.max(1, Math.round(this.jobPay('fishing') * FISH[id].v)); if (!this.practice) { this.s.fish[id] = (this.s.fish[id] || 0) + 1; this.jobLog?.fish.push(id); } return { first, value }; }
  addMural(i) { const first = !this.s.murals.includes(i); if (!this.practice) { if (first) this.s.murals.push(i); this.jobLog?.murals.push(i); } return first; }
  save() { if (this.homeOpen) { clearTimeout(this.homeT); this.homeT = setTimeout(() => this.sendHome(), 400); } }
  async sendHome() { clearTimeout(this.homeT); this.homeT = null; if (!this.wire) return; const { home, house } = JSON.parse(JSON.stringify({ home: this.s.home, house: this.s.house })); const out = this.homeOpen === 'garden'; const r = await this.act(...(out ? ['garden', { garden: house.garden, store: home.store }] : ['home', home])); if (r.bad) { if (out) { this.s.house.garden = r.garden; this.s.home.store = r.store; } else this.s.home = r.home; this.emit('homebad'); } }
  sellFurniture(id) { const i = this.s.home.store.indexOf(id); if (i < 0) return 0; if (this.homeT) this.sendHome(); this.s.home.store.splice(i, 1); this.act('sellFur', id); return 0; }
}

export class Net {
  constructor() { this.handlers = {}; this.waits = new Map(); this.n = 0; this.state = 'off'; this.tries = 0; }
  on(type, fn) { (this.handlers[type] ||= []).push(fn); return this; }
  emit(type, m) { (this.handlers[type] || []).forEach((f) => f(m)); }
  // Trying again after a wrong code or a taken name uses the same connection.
  join(hello) { if (this.ws?.readyState === 1 && this.state === 'refused') { this.hello = hello; this.state = 'opening'; this.ws.send(JSON.stringify({ t: 'join', ...hello })); } else this.open(hello); }
  open(hello) {
    this.hello = hello; this.state = 'opening'; const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/city`);
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', ...this.hello }));
    ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.t === 'done') { const w = this.waits.get(m.n); if (w) { this.waits.delete(m.n); clearTimeout(w.timer); w.ok(m.r || {}); } return; } if (m.t === 'welcome') { this.state = 'on'; this.tries = 0; this.hello = { key: m.key }; local.set({ key: m.key, name: m.people.find((p) => p.id === m.id)?.name }); } if (m.t === 'nope') this.state = 'refused'; if (m.t === 'moved' || m.t === 'removed') this.state = m.t; this.emit(m.t, m); };
    ws.onclose = (e) => {
      if (this.ws !== ws) return; for (const w of this.waits.values()) { clearTimeout(w.timer); w.ok({ err: 'The city did not answer. Check your connection.' }); } this.waits.clear(); const was = this.state; if (was === 'refused' || was === 'moved' || was === 'removed') return;
      // The city said why it went away: an update, or it was closed. Then the page waits for it and loads again.
      if (was === 'on' && /^(update|closed)$/.test(e.reason)) { this.state = 'away'; this.emit('away', { why: e.reason }); return; }
      // Before you are in, a failed connection is shown on the title screen. After that it keeps trying quietly.
      if (!this.hello.key || (was === 'opening' && !this.tries)) { this.state = 'off'; this.emit('offline', {}); if (!this.hello.key) return; } this.state = 'lost'; this.emit('lost', {}); this.tries++; clearTimeout(this.again); this.again = setTimeout(() => this.open(this.hello), Math.min(8000, 700 * 1.6 ** this.tries));
    };
  }
  act(name, ...a) { if (this.state !== 'on' || this.ws.readyState !== 1) return Promise.resolve({ err: 'Not connected to the city right now.' }); return new Promise((ok) => { const n = ++this.n; const timer = setTimeout(() => { this.waits.delete(n); ok({ err: 'The city did not answer. Try again.' }); }, 9000); this.waits.set(n, { ok, timer }); this.ws.send(JSON.stringify({ t: 'act', n, do: name, a })); }); }
  at(p) { if (this.state === 'on' && this.ws.readyState === 1) this.ws.send(JSON.stringify({ t: 'at', p })); }
}
