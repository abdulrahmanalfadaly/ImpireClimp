// Jumping: how high, how far, and landing on things. There are no graphics or keys in here, so the tests can jump too.
export const GRAVITY = 24; export const LEAP = 9; export const RUN = 6.6; // metres and seconds
const EARLY = 0.14; const LATE = 0.1; // a press just before you land, or just after you walked off an edge, still counts
export const STEP = 0.3; // a height you walk up without jumping
export const TOP = (LEAP * LEAP) / (2 * GRAVITY); // the highest a jump goes
// How long you are in the air when you land `up` metres higher, or 0 when that is too high.
export const airTime = (up, v = LEAP) => { const q = v * v - 2 * GRAVITY * up; return q < 0 ? 0 : (v + Math.sqrt(q)) / GRAVITY; };

export const newJump = () => ({ y: 0, vy: 0, up: false, early: 0, late: 0, on: null });
// Somebody pressed the button.
export const press = (j) => { j.early = EARLY; };
// Moves somebody up and down for one frame. `floor(y)` is the highest thing under their feet that is not above y: { y, bounce }, or nothing over a hole.
// Answers 'jump', 'bounce', 'land', or nothing.
export function rise(j, dt, floor) {
  let what = null; j.early = Math.max(0, j.early - dt); j.late = j.up ? Math.max(0, j.late - dt) : LATE;
  if (j.early > 0 && j.late > 0) { j.vy = LEAP; j.up = true; j.early = j.late = 0; j.on = null; what = 'jump'; }
  if (!j.up) { const f = floor(j.y + STEP); if (f && f.y > j.y - STEP) { j.y += (f.y - j.y) * Math.min(1, dt * 14); j.on = f; if (f.bounce) { j.vy = f.bounce; j.up = true; j.late = 0; j.on = null; return 'bounce'; } return what; } j.up = true; j.vy = 0; j.on = null; }
  const from = j.y; j.y += j.vy * dt - (GRAVITY * dt * dt) / 2; j.vy -= GRAVITY * dt; if (j.vy > 0) return what;
  const f = floor(from + 0.02); if (!f || j.y > f.y) return what;
  j.y = f.y; if (f.bounce) { j.vy = f.bounce; j.late = 0; return 'bounce'; } j.vy = 0; j.up = false; j.on = f; return 'land';
}

// Arms up and knees bent while somebody is in the air. It is added on top of the normal walk. `vy` is how fast they go up.
export function poseJump(person, vy) {
  const u = person.userData; const k = Math.max(-1, Math.min(1, vy / 7)); u.legL.rotation.x = -0.75 - k * 0.35; u.legR.rotation.x = 0.3 - k * 0.25; u.armL.rotation.x = -1.5 - k * 0.9; u.armR.rotation.x = -1.1 - k * 0.9;
  if (u.kneeL) { u.kneeL.rotation.x = 1.05 + k * 0.3; u.kneeR.rotation.x = 0.75 + k * 0.4; u.elbowL.rotation.x = u.elbowR.rotation.x = -0.5; } u.body.rotation.x = 0.06;
}
