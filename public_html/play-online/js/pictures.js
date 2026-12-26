// Small pictures of models, for the menus. Most of them are stored as files (thumbs.js). The ones that depend on somebody's look are drawn here.
import * as THREE from 'three';
import { Kit, mats, free, sign } from './kit.js';
import { whole } from './loft.js';

class Studio {
  constructor() {
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(220, 220); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 1, 0.1, 400); const l = new THREE.DirectionalLight('#fff4e0', 3); l.position.set(3, 5, 6); this.scene.add(l, new THREE.HemisphereLight('#eaf3ff', '#a08a70', 1.6));
  }
  // `ry` and `rx` turn the model and lift the camera, and a small `fit` comes closer. `size` is how many dots wide the picture gets.
  shoot(o, ry = -0.5, rx = 0.32, fit = 1, size = 220) {
    const { cam, scene, r } = this; if (r.domElement.width !== size) r.setSize(size, size); const p = new THREE.Group(); p.add(o); p.rotation.set(0, ry, 0); scene.add(p); const s = new THREE.Box3().setFromObject(p).getBoundingSphere(new THREE.Sphere()); const d = (s.radius * fit) / Math.sin((13 * Math.PI) / 180);
    cam.position.set(s.center.x, s.center.y + Math.sin(rx) * d, s.center.z + Math.cos(rx) * d); cam.lookAt(s.center); r.render(scene, cam); free(p);
  }
  url(type = 'image/png') { return this.r.domElement.toDataURL(type, 0.9); }
  close() { this.r.dispose(); this.r.forceContextLoss(); }
}
// All pictures of a list at once: [name, what makes the model, and how to look at it].
export function renderThumbs(list, type) { const s = new Studio(); const out = {}; for (const [id, make, ...view] of list) { s.shoot(make(), ...view); out[id] = s.url(type); } s.close(); return out; }

// Pictures that are needed while somebody plays. Drawing one takes longer than a frame may take, so its place stays empty at first,
// or keeps the picture it had, and it is drawn a few milliseconds at a time. The drawing surface is kept, because making one is slow too.
const EMPTY = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
export class Pictures {
  constructor() { this.done = new Map(); this.jobs = new Map(); this.last = {}; this.job = null; this.count = 0; }
  // What to write in the `src` of an image. `steps` starts a generator that builds the model. Pictures that follow each other in one place,
  // like yourself in other clothes, give that `place` a name, and then the last one stays until the next is ready.
  url(key, steps, view, place = '') {
    const old = this.done.get(key); if (old) return this.keep(place, old); let j = this.jobs.get(key); if (!j) { j = { key, steps, view, place, tag: `#pic${++this.count}` }; this.jobs.set(key, j); } return (this.last[place] || EMPTY) + j.tag;
  }
  keep(place, url) { if (place) this.last[place] = url; return url; }
  // The same, but finished right away.
  now(key, steps, view, place) { if (!this.done.has(key)) whole(this.draw({ key, steps, view })); return this.keep(place, this.done.get(key)); }
  // The surface learns every material at once, before the first picture. The sign stays, because the graphics card forgets how to draw signs when the last one is gone, and learning it again takes long.
  surface() {
    if (this.studio) return this.studio; const s = this.studio = new Studio(); const k = new Kit(); for (const g in mats) k.box(1, 1, 1, '#ffffff', 0, 0, 0, { g }); const all = k.build(); this.sign = sign(' ', { w: 1, h: 1 }); all.add(this.sign); this.sign.position.z = 1; s.scene.add(all); s.cam.position.set(0, 0, 6); s.r.render(s.scene, s.cam); this.sign.removeFromParent(); free(all); return s;
  }
  images(j) { return document.querySelectorAll(`img[src$="${j.tag}"]`); }
  * draw(j) {
    const o = yield* j.steps(); yield; this.surface().shoot(o, ...j.view); this.studio.r.getContext().flush(); yield 'later'; // the graphics card starts now and has time until the next frame, so nobody has to wait for it
    this.done.set(j.key, this.studio.url());
  }
  // Goes on drawing for some milliseconds. Only what is on the screen gets drawn.
  work(ms) {
    if (!this.job) { for (const j of this.jobs.values()) { if (this.images(j).length) { this.job = j; j.run = this.draw(j); break; } this.jobs.delete(j.key); } if (!this.job) return; }
    const j = this.job; const end = performance.now() + ms; let r; do r = j.run.next(); while (!r.done && !r.value && performance.now() < end); if (!r.done) return; this.job = null; this.jobs.delete(j.key); const url = this.keep(j.place, this.done.get(j.key)); for (const i of this.images(j)) i.src = url;
  }
}
