// The picture behind the map: a photo of the whole city from above, taken from the real 3D city, so new buildings are on it by themselves.
// It looks down at an angle without perspective, so any spot on the ground is easy to find on it: see `spot`.
import * as THREE from 'three';

const TILT = 0.9; const S = Math.sin(TILT); const C = Math.cos(TILT);
// All of these are left, top, width and height in metres: what the photo shows, the city on it, and how far you can drag.
export const PHOTO = { x: -165, y: -96, w: 330, h: 222 };
export const CITY = { x: -156, y: -93, w: 304, h: 188 };
export const REACH = { x: -205, y: PHOTO.y, w: 410, h: PHOTO.h };
// Where a place is on the picture. `up` is how high above the ground.
export const spot = (x, z, up = 0) => [x, z * S - up * C];

// Takes the photo. Everything it changes for a moment is put back before the next frame.
export function cityPhoto(renderer, world, hide, show, width) {
  const { scene, sun } = world; const height = Math.round((width * PHOTO.h) / PHOTO.w); const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return [c, g]; }; const cam = new THREE.OrthographicCamera(PHOTO.x, PHOTO.x + PHOTO.w, -PHOTO.y, -PHOTO.y - PHOTO.h, 1, 900); cam.position.set(0, S * 420, C * 420); cam.lookAt(0, 0, 0);
  const was = [...hide.map((o) => [o, false]), ...show.map((o) => [o, true])].filter(([o]) => o).map(([o, v]) => { const old = o.visible; o.visible = v; return [o, old]; }).reverse();
  const { fog } = scene; const far = [fog.near, fog.far]; const lens = sun.shadow.camera; const box = [lens.left, lens.right, lens.top, lens.bottom, lens.far]; const setLens = (v) => { [lens.left, lens.right, lens.top, lens.bottom, lens.far] = v; lens.updateProjectionMatrix(); };
  const { grey, focus } = world; const size = renderer.getSize(new THREE.Vector2()); const ratio = renderer.getPixelRatio(); const [big, g] = make(width, height);
  try {
    // Always a clear morning on the map, so it is easy to read at night and in the rain too. The fog only moves away, because taking it off would make the graphics card start over.
    world.grey = 0; world.focus = new THREE.Vector3(0, 0, 10); world.light(10.5, 0); fog.near = 5000; fog.far = 9000; setLens([-200, 200, 170, -170, 620]); sun.position.sub(sun.target.position).multiplyScalar(4).add(sun.target.position);
    renderer.setPixelRatio(1); renderer.setSize(width, height, false); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); g.drawImage(renderer.domElement, 0, 0);
  } finally {
    for (const [o, v] of was) o.visible = v; world.grey = grey; world.focus = focus; [fog.near, fog.far] = far; setLens(box); world.light(world.g.s.minute / 60, 0); renderer.setPixelRatio(ratio); renderer.setSize(size.x, size.y, false); renderer.shadowMap.needsUpdate = true;
  }
  // A smaller copy looks smoother when you see the whole city at once.
  const [small, h] = make(Math.round(width / 2), Math.round(height / 2)); h.drawImage(big, 0, 0, small.width, small.height);
  // Beyond the photo the land, the beach and the sea go on, by pulling its first and last line sideways.
  const sides = [0, width - 1].map((x) => { const [c, q] = make(1, height); q.drawImage(big, x, 0, 1, height, 0, 0, 1, height); return c; }); const tint = (y) => `rgb(${[...g.getImageData(0, y, 1, 1).data].slice(0, 3).join()})`;
  return { big, small, sides, top: tint(0), low: tint(height - 1) };
}
