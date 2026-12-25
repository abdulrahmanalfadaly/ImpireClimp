// Cash machines: small ones on the pavement, so nobody has to walk back to the bank for cash.
import * as THREE from 'three';
import { Kit, sign } from '../kit.js';
import { fmt } from '../state.js';
import { ATMS, atmSpot } from './money-rules.js';

export function makeAtm() {
  const k = new Kit(); const NAVY = '#26365f'; const GOLD = '#ffc83d';
  k.box(1.7, 0.16, 1.3, '#cfd6e2'); k.box(1.4, 2.25, 0.95, NAVY, 0, 0.16, 0, { round: 0.12 }); k.box(1.56, 0.5, 1.1, GOLD, 0, 2.35, 0.02, { round: 0.1 });
  k.box(1.06, 0.74, 0.06, '#131c36', 0, 1.42, 0.47); k.box(0.94, 0.62, 0.05, '#bfe6ff', 0, 1.48, 0.49, { g: 'neon' }); k.box(0.4, 0.26, 0.04, '#2e7bff', -0.18, 1.7, 0.51, { g: 'neon' }); k.box(0.5, 0.06, 0.04, '#26365f', 0, 1.56, 0.51, { g: 'neon' });
  k.box(1.12, 0.1, 0.42, '#dfe5ee', 0, 1.14, 0.6, { r: [0.25, 0, 0] }); for (let i = 0; i < 9; i++) k.box(0.1, 0.05, 0.08, '#5a678c', -0.26 + (i % 3) * 0.14, 1.22 - Math.floor(i / 3) * 0.025, 0.52 + Math.floor(i / 3) * 0.1); k.box(0.24, 0.05, 0.04, '#12a871', 0.34, 1.24, 0.6, { g: 'neon' });
  k.box(0.86, 0.16, 0.05, '#0d1428', 0, 0.74, 0.47); k.box(0.62, 0.03, 0.34, '#8fd08a', 0, 0.8, 0.58, { r: [0.12, 0, 0] });
  const g = k.build(); const s = sign('CASH', { w: 1.3, h: 0.42, fg: '#1b2747' }); s.position.set(0, 2.6, 0.58); g.add(s); return g;
}

const SHOW = 85; // beyond this they are not drawn
export class Atms {
  constructor(ctx) {
    Object.assign(this, ctx); this.name = 'money'; this.root = new THREE.Group(); this.world.scene.add(this.root);
    this.list = ATMS.map((a) => { const o = makeAtm(); o.position.set(a.x, 0.14, a.z); o.rotation.y = a.f; o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); this.root.add(o); return { a, o }; });
    this.world.solid('atms', { rounds: ATMS.map((a) => [a.x, a.z, 0.95]) });
    // Money that somebody sent you from their phone.
    this.me.on('sent', (d) => { this.snd.play('coins'); this.ui.toast('coin', `${d.name} sent you ${fmt(d.n)}`, 'It is on your card.'); });
  }
  set() {}
  update() { const f = this.world.focus; for (const { a, o } of this.list) o.visible = Math.hypot(a.x - f.x, a.z - f.z) < SHOW; }
  near(x, z) { let best = null; for (const a of ATMS) { const [q, w] = atmSpot(a); const d = Math.hypot(q - x, w - z); if (d < 2.4 && (!best || d < best.d)) best = { d, id: `atm-${a.id}`, label: 'Use the cash machine', first: true, go: () => this.ui.atm() }; } return best; }
  hit(ray) { let best = null; for (const { a, o } of this.list) { const h = o.visible && ray.intersectObject(o, true)[0]; if (h && (!best || h.distance < best.d)) best = { d: h.distance, at: atmSpot(a), id: `atm-${a.id}` }; } return best; }
  spot(id) { const a = ATMS.find((q) => `atm-${q.id}` === id); return a ? atmSpot(a) : null; }
  solid() { return this.list.map((q) => q.o); }
  pins() { return ATMS.map((a) => ({ view: a.view, id: `atm-${a.id}`, x: a.x, z: a.z, at: atmSpot(a), icon: 'cash', name: 'Cash machine', note: 'Take out cash, or put it safely on your card' })); }
}
