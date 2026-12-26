// Taking photos: a view without buttons, poses that your friends see too, and a picture to keep or to send.
import { Timed } from './clock.js';
import { icon } from '../ui.js';
import { POSES } from './pose-rules.js';
import { holdPose, restPose } from './poses.js';

// What is on the screen while you look for a good picture. Both the street and a home use it.
class Finder {
  constructor() { this.el = document.createElement('div'); this.el.id = 'photo'; this.el.hidden = true; document.body.append(this.el); }
  open(pose, act) {
    this.el.innerHTML = `<i class="corners"></i><button class="btn small ghost leave" data-p="leave">Back</button><div class="posebar"><div class="poses">${Object.entries(POSES).map(([id, n]) => `<button data-p="pose" data-v="${id}">${n}</button>`).join('')}</div><button class="shoot" data-p="shoot" aria-label="Take the photo">${icon('camera')}</button></div><i class="flash"></i>`;
    this.el.onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) act[b.dataset.p](b.dataset.v); }; this.el.hidden = false; document.body.classList.add('in-photo'); this.mark(pose);
  }
  mark(pose) { for (const b of this.el.querySelectorAll('[data-v]')) b.classList.toggle('on', b.dataset.v === pose); this.el.querySelector('.poses .on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
  flash() { const f = this.el.querySelector('.flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
  close() { this.el.hidden = true; this.el.innerHTML = ''; document.body.classList.remove('in-photo'); }
}

// The street with you in the middle of the picture.
class Shoot extends Timed {
  constructor(cam) { super(); this.c = cam; this.w = cam.world; this.scene = this.w.scene; this.camera = this.w.camera; this.inWorld = true; this.noTap = true; }
  start() { const w = this.w; const p = w.player; p.path = []; p.target = null; p.v.set(0, 0, 0); this.old = [w.dist, w.pitch, w.yaw]; Object.assign(w, { dist: innerWidth < innerHeight ? 6.4 : 5.2, pitch: 0.12, yaw: p.face, least: 2.6, low: -0.02, lift: 0.05, high: -0.55 }); }
  stop() { const w = this.w; restPose(w.player.person, w.player.rideId); [w.dist, w.pitch] = this.old; Object.assign(w, { least: undefined, low: undefined, lift: undefined, high: 0 }); }
  key(e, on) { if (!on || e.repeat) return; if (e.code === 'Escape') this.c.leave(); else if (e.code === 'Space' || e.code === 'Enter') this.c.shoot(); }
  update(dt) { const { w } = this; const p = w.player; w.update(dt, { x: 0, y: 0 }, true, null); holdPose(p.person, this.c.pose, w.t, p.rideId); }
}

export class Cam {
  constructor(ctx) {
    Object.assign(this, ctx); this.name = 'photo'; this.pose = 'hero'; this.finder = new Finder(); this.ui.photoMode = () => this.begin(); this.ui.roomPhoto = (room) => this.room(room);
    this.me.on('photo', (d) => { if (!this.on && this.hooks.canMeet()) { this.snd.play('message'); this.ui.toast('camera', `${d.name} is taking a photo`, 'Get in the picture!', { label: 'Pose', go: () => this.begin() }); } });
  }
  tell(id) { this.me.act('pose', id); }
  // Out in the street.
  begin() {
    if (this.on) return true; if (this.ui.open) this.ui.close(); if (!this.hooks.canMeet()) return false; const why = this.hooks.stuck(); if (why) { this.ui.no(why); return false; }
    this.on = new Shoot(this); this.hooks.enter(this.on); this.on.start(); this.show(); return true;
  }
  // In a home, where the room keeps its own view.
  room(room) { this.on = { room, stop: () => room.posed(null), scene: room.scene, camera: room.camera }; room.posed(this); this.show(); }
  show() { this.tell(this.pose); this.finder.open(this.pose, { leave: () => this.leave(), pose: (id) => { this.pose = id; this.snd.play('tap'); this.finder.mark(id); this.tell(id); }, shoot: () => this.shoot() }); }
  leave() { const { on } = this; if (!on) return; this.on = null; this.tell(null); this.finder.close(); on.stop(); if (!on.room) this.hooks.leave(); }
  // The connection dropped, and the city forgot the pose.
  drop() { this.leave(); }
  shoot() {
    if (!this.on || this.ui.open || this.busy) return; this.busy = true; this.snd.noise(0, 0.05, { v: 0.4, f: 3200 }); this.snd.noise(0.09, 0.06, { v: 0.3, f: 2100 }); this.finder.flash(); const c = this.hooks.snapshot(this.on.scene, this.on.camera, `${this.me.city.name}, day ${this.me.city.day}`);
    c.toBlob((blob) => { this.busy = false; if (blob && this.on) this.result(blob); }, 'image/jpeg', 0.92);
  }
  result(blob) {
    const { ui } = this; const name = `${this.me.city.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}-day-${this.me.city.day}.jpg`; const url = URL.createObjectURL(blob); const file = new File([blob], name, { type: 'image/jpeg' }); const share = !!navigator.canShare?.({ files: [file] });
    ui.show(`<header><div><h2>Nice photo!</h2></div></header><div class="stack"><img class="snap" src="${url}" alt="Your photo"><div class="row"><button class="btn gold" data-a="save">Save it</button>${share ? '<button class="btn" data-a="share">Send it</button>' : ''}<button class="btn ghost" data-a="close">Take another</button></div></div>`, {
      save: () => { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); ui.toast('camera', 'Saved', 'It is with your downloads.'); }, share: () => navigator.share({ files: [file] }).catch(() => {}),
    }, { onClose: () => URL.revokeObjectURL(url), cls: 'snapped' });
  }
}
