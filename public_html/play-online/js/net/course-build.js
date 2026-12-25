// Building a jumping course: pick a piece and it lands one jump further. Then drag it, raise it, turn it or take it away.
import * as THREE from 'three';
import { free } from '../kit.js';
import { KINDS, COLORS, PIECES_MAX, HIGH, W, D, Z0, START, toCity, spotOf, fits, reach, nextSpot, sameWay } from './course-rules.js';

const PI = Math.PI; const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Build {
  constructor(area, id, { p, proven }) {
    this.a = area; this.w = area.world; this.scene = this.w.scene; this.camera = this.w.camera; this.inWorld = true; this.usesPointer = true; this.id = id; this.view = area.views.get(id); this.site = this.view.site; this.list = structuredClone(p); this.first = structuredClone(this.list); this.proven = proven; this.sel = null; this.ptr = new Map(); this.color = this.list.at(-1)?.c ?? 3; this.saved = JSON.stringify(this.list);
  }
  start() {
    const { w, a } = this; const p = w.player; p.path = []; p.target = null; p.v.set(0, 0, 0); this.yaw = PI + 0.75; this.pitch = 0.62; this.dist = innerWidth < innerHeight ? 38 : 27; this.look = V(...this.middle()); this.goal = this.look.clone(); w.cine = () => this.cam();
    const el = this.el = document.createElement('div'); el.id = 'build'; el.innerHTML = `<div class="top"><button class="btn small gold" data-b="done">Done</button><div class="count"><b class="num"></b><small></small></div></div><div class="low"></div>`; document.body.append(el); this.low = el.querySelector('.low'); this.count = el.querySelector('.count b'); this.hint = el.querySelector('.count small');
    el.onclick = (e) => { const b = e.target.closest('[data-b]'); if (!b || b.disabled) return; b.blur(); a.snd.play('tap'); this[`b_${b.dataset.b}`](b.dataset.v); }; const free0 = (e) => !e.target.closest('.low > *, .top > *');
    el.onpointerdown = (e) => { a.snd.wake(); if (free0(e)) { el.setPointerCapture(e.pointerId); this.down(e); } }; el.onpointermove = (e) => this.move(e); el.onpointerup = el.onpointercancel = (e) => this.up(e); el.onwheel = (e) => { if (free0(e)) this.zoom(1 + Math.sign(e.deltaY) * 0.09); };
    const mark = (color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, depthWrite: false })); m.userData.ownMaterial = true; m.visible = false; this.scene.add(m); return m; }; this.pad = mark('#ffffff'); this.warn = new THREE.Group(); this.scene.add(this.warn); this.shadeMat = new THREE.MeshBasicMaterial({ color: '#ff3b4e' }); this.cone = new THREE.ConeGeometry(0.34, 0.8, 12); this.draw(); this.tools();
  }
  stop() { const { w } = this; this.save(true); w.cine = null; w.snap = true; w.yaw = 0; this.el.remove(); free(this.pad); this.warn.removeFromParent(); this.shadeMat.dispose(); this.cone.dispose(); }
  middle() { if (!this.list.length) { const [x, z] = toCity(this.site, W / 2, 7); return [x, 1, z]; } const s = [START, ...this.list].map((p) => [spotOf(p), p.y]); const m = (f) => (Math.min(...s.map(f)) + Math.max(...s.map(f))) / 2; const [x, z] = toCity(this.site, m(([q]) => q.x), m(([q]) => q.z)); return [x, m((q) => q[1]), z]; }
  get it() { return this.sel === null ? null : this.list[this.sel]; }

  // ---- drawing ----
  draw() {
    this.view.draw(this.list, false); const ok = reach(this.list); this.okay = ok.size === this.list.length; this.end = this.list.some((p) => p.k === 'finish'); this.warn.clear(); this.list.forEach((p, i) => { if (ok.has(i)) return; const s = spotOf(p); const [x, z] = toCity(this.site, s.x, s.z); const m = new THREE.Mesh(this.cone, this.shadeMat); m.position.set(x, p.y + 1.5, z); m.rotation.x = PI; this.warn.add(m); });
    this.count.textContent = `${this.list.length} of ${PIECES_MAX} pieces`; this.hint.textContent = !this.list.length ? 'Tap a piece below. It lands one jump away.' : !this.okay ? 'Too far to jump to the ones with a red arrow' : !this.end ? 'Add a finish at the end' : 'Drag a piece to move it'; this.hint.classList.toggle('bad', !!this.list.length && !this.okay);
  }
  tools() {
    const p = this.it; const { ui } = this.a; if (p) { const b = (id, text, cls = 'ghost', off = false) => `<button class="btn ${cls}" data-b="${id}" ${off ? 'disabled' : ''}>${text}</button>`; this.low.innerHTML = `<b class="name">${KINDS[p.k].name}<small>${KINDS[p.k].note}</small></b><div class="tools">${b('up', 'Higher', 'gold')}${b('dn', 'Lower', 'gold')}${KINDS[p.k].w !== KINDS[p.k].d || p.k === 'slide' ? b('turn', 'Turn') : ''}<button class="btn ghost paint" data-b="paint" aria-label="Another colour"><i style="background:${COLORS[p.c]}"></i>Colour</button>${b('away', 'Remove')}${b('ok', 'OK', 'mint')}</div>`; return; }
    const full = this.list.length >= PIECES_MAX; this.low.innerHTML = `<div class="tray">${Object.entries(KINDS).map(([k, d]) => `<button data-b="add" data-v="${k}" ${full || (d.once && this.end) ? 'disabled' : ''}>${ui.img(`course-${k}`)}<b>${d.name}</b></button>`).join('')}</div>`;
  }
  cam() {
    const c = this.camera; this.look.lerp(this.goal, 0.12); const y = this.look.y + 0.5; const r = Math.cos(this.pitch) * this.dist; c.position.set(this.look.x + Math.sin(this.yaw) * r, y + Math.sin(this.pitch) * this.dist, this.look.z + Math.cos(this.yaw) * r); const low = this.dist * (innerWidth < innerHeight ? 0.09 : 0.06); c.lookAt(this.look.x, y - low, this.look.z); this.w.focus.set(this.look.x, 1.6, this.look.z);
  }
  update(dt) {
    this.w.update(dt, { x: 0, y: 0 }, true, null); const p = this.it; const t = this.a.now(); this.pad.visible = !!p; if (p) { const s = spotOf(p, true); const [x, z] = toCity(this.site, s.x, s.z); this.pad.position.set(x, p.y - 0.25, z); this.pad.scale.set(s.a + 0.16, 0.62, s.b + 0.16); this.pad.material.color.set(this.drag && !this.drag.ok ? '#ff3b4e' : '#ffffff'); this.pad.material.opacity = 0.3 + Math.sin(t * 0.006) * 0.12; } this.warn.children.forEach((m, i) => { m.position.y += Math.sin(t * 0.005 + i) * 0.006; });
    if (this.saveAt && t > this.saveAt) this.save();
  }
  changed(quiet) { this.draw(); this.saveAt = this.a.now() + 500; if (!quiet) this.a.snd.play('snap'); }
  // Everybody can watch it grow, because each change is sent a moment later.
  save() { this.saveAt = 0; const s = JSON.stringify(this.list); if (s === this.saved) return Promise.resolve(); this.saved = s; return this.a.me.act('courseSave', this.list); }
  pick(i) { this.sel = i; this.tools(); }
  center(p) { const s = spotOf(p); const [x, z] = toCity(this.site, s.x, s.z); this.goal.set(x, p.y, z); }

  // ---- the buttons ----
  b_add(k) { if (this.list.length >= PIECES_MAX) return; const last = this.list.findLast((q) => q.k !== 'finish'); const c = k === 'rest' ? 2 : last ? (last.c + 1) % COLORS.length : this.color; const p = nextSpot(this.list, k, last, c); if (!p) { this.a.ui.no('There is no room for this one. Move something first.'); return; } this.list.push(p); this.center(p); this.pick(this.list.length - 1); this.changed(); }
  lift(d) { const p = this.it; const q = { ...p }; for (let i = 0; i < 6; i++) { q.y += d; if (q.y < 0.5 || q.y > HIGH) break; if (fits(this.list, q, p)) { p.y = q.y; this.center(p); this.changed(); return; } } this.a.snd.play('no'); }
  b_up() { this.lift(0.5); } b_dn() { this.lift(-0.5); }
  b_turn() { const p = this.it; const r = (p.r + 1) % 2; const s = spotOf(p); const e = spotOf({ ...p, r }); for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const q = { ...p, r, x: Math.round(s.x - e.a / 2) + u, z: Math.round(s.z - e.b / 2) + v }; if (fits(this.list, q, p)) { Object.assign(p, q); this.changed(); return; } } this.a.ui.no('There is no room to turn it here.'); }
  b_paint() { const p = this.it; p.c = (p.c + 1) % COLORS.length; this.tools(); this.changed(true); }
  b_away() { this.list.splice(this.sel, 1); this.pick(null); this.changed(true); this.tools(); this.a.snd.play('pop'); }
  b_ok() { this.pick(null); }
  async b_done() {
    this.pick(null); const { a } = this; const { ui } = a; const same = sameWay(this.list, this.first); await this.save(); if (a.build !== this) return; if (!this.list.length || (same && this.proven)) { a.built(); return; }
    const word = !this.end ? ['It needs a finish', 'Nobody can finish it without one. You can still try the way so far.'] : !this.okay ? ['Some pieces are too far away', 'The ones with a red arrow look too far to jump to. Try it and see.'] : ['Now show that it can be done', 'Run your course once until the finish. Then it opens, and others can pay to try it.'];
    ui.show(`<header>${ui.img('course-finish')}<div><h2>${word[0]}</h2><p>${word[1]}</p></div></header><div class="stack"><button class="btn gold wide" data-a="run">Run it now</button><button class="btn ghost wide" data-a="more">Keep building</button><button class="link" data-a="later">Stop for now</button></div>`, { run: () => { ui.close(); a.built('run'); }, more: () => ui.close(), later: () => { ui.close(); a.built(); } });
  }
  key(e, down) { if (!down) return; const k = e.code; if (k === 'Escape') { if (this.it) this.pick(null); else this.b_done(); } if (!this.it) return; if (k === 'KeyR') this.b_turn(); if (k === 'Delete' || k === 'Backspace') this.b_away(); if (k === 'KeyC') this.b_paint(); if (k === 'ArrowUp') this.b_up(); if (k === 'ArrowDown') this.b_dn(); }

  // ---- fingers and mouse ----
  ray(e) { const r = this.rc ||= new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), this.camera); return r.ray; }
  // The place under the finger, at a height.
  spotAt(e, y) { const v = V(0, 0, 0); return this.ray(e).intersectPlane(new THREE.Plane(V(0, 1, 0), -y), v) && [v.x - this.site.x + W / 2, v.z - Z0]; }
  find(e) { const ray = this.ray(e); let best = null; const v = V(0, 0, 0); this.list.forEach((p, i) => { const s = spotOf(p, true); const [x, z] = toCity(this.site, s.x, s.z); const m = 0.15; const b = new THREE.Box3(V(x - s.a / 2 - m, p.y - 0.7, z - s.b / 2 - m), V(x + s.a / 2 + m, p.y + (p.k === 'rest' || p.k === 'finish' ? 1.6 : 0.3), z + s.b / 2 + m)); const h = ray.intersectBox(b, v); const d = h && h.distanceTo(ray.origin); if (h && (!best || d < best.d)) best = { d, i }; }); return best?.i ?? null; }
  zoom(k) { this.dist = Math.max(9, Math.min(56, this.dist * k)); }
  down(e) {
    this.ptr.set(e.pointerId, [e.clientX, e.clientY]); if (this.ptr.size === 2) { if (this.drag) this.putBack(); this.pinch = 0; this.far = 99; return; } this.far = 0; const i = this.find(e); this.hold = i; if (i === null) return; const p = this.list[i]; const at = this.spotAt(e, p.y); if (at) this.drag = { p, from: { x: p.x, z: p.z }, dx: p.x - at[0], dz: p.z - at[1], ok: true, moved: false };
  }
  move(e) {
    const l = this.ptr.get(e.pointerId); if (!l) return; const dx = e.clientX - l[0]; const dy = e.clientY - l[1]; this.ptr.set(e.pointerId, [e.clientX, e.clientY]); if (this.ptr.size === 2) { const [a, b] = [...this.ptr.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (this.pinch) this.zoom(this.pinch / d); this.pinch = d; return; }
    this.far += Math.hypot(dx, dy); if (this.far < 8) return; const d = this.drag; if (!d) { this.yaw -= dx * 0.006; this.pitch = Math.max(0.12, Math.min(1.45, this.pitch + dy * 0.005)); return; }
    if (this.list[this.sel] !== d.p) this.pick(this.list.indexOf(d.p)); const at = this.spotAt(e, d.p.y); if (!at) return; const s = spotOf(d.p, true); const o = spotOf(d.p); const m = [(s.a - o.a) / 2, (s.b - o.b) / 2]; const x = Math.max(m[0], Math.min(W - o.a - m[0], Math.round(at[0] + d.dx))); const z = Math.max(m[1], Math.min(D - o.b - m[1], Math.round(at[1] + d.dz))); if (x === d.p.x && z === d.p.z) return; d.p.x = x; d.p.z = z; d.moved = true; d.ok = fits(this.list, d.p, d.p); this.draw();
  }
  putBack() { const d = this.drag; this.drag = null; if (d.moved) { Object.assign(d.p, d.from); this.draw(); } }
  up(e) { if (!this.ptr.delete(e.pointerId)) return; const d = this.drag; if (this.ptr.size) return; if (d?.moved) { if (d.ok) { this.drag = null; this.changed(); } else { this.putBack(); this.a.snd.play('no'); } return; } this.drag = null; if (this.far < 8 && e.type === 'pointerup') { if (this.hold !== null) { this.a.snd.play('tap'); this.center(this.list[this.hold]); } this.pick(this.hold); } }
}
