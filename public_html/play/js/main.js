// Starts everything up, reads the controls and runs the loop.
import * as THREE from 'three';
import { Game, fmt } from './state.js';
import { World, STAND, LOTS } from './world.js';
import { GameUI } from './screens.js';
import { Sound } from './audio.js';
import { FixGame, renderThumbs } from './fix.js';
import { loadThumbs } from './thumbs.js';
import { makePerson, SHIRTS } from './models.js';
import { LOOK } from './look.js';
import { shirtFor } from './shirts.js';
import { WashJob, CraneJob, RushJob, AuctionJob } from './jobs.js';
import { DeliveryJob, FishingJob } from './jobs-street.js';
import { Home } from './home.js';
import { JOBS, JOB_ORDER, RUSH, PROJECTS } from './content.js';
import { BIZ, BIZ_ORDER, BREAKS, ITEMS, PART_NAMES, RIDES, PAINTS, DAY_END, MINUTES_PER_SECOND } from './data.js';

const $ = (s) => document.querySelector(s);
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// The look is chosen while the page loads, so changing it opens the page again and carries straight on.
const chooseLook = (id) => { try { localStorage.setItem('empire-climb-look', id); sessionStorage.setItem('empire-climb-carry-on', '1'); } catch { /* private mode: stays in this look */ } location.reload(); };
const carryOn = () => { try { const on = sessionStorage.getItem('empire-climb-carry-on'); sessionStorage.removeItem('empire-climb-carry-on'); return !!on; } catch { return false; } };

async function boot() {
  await Promise.all(LOOK.fonts.map((f) => document.fonts.load(f))).catch(() => {});
  await LOOK.load();
  await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 30)); });

  const thumbs = await loadThumbs();
  const saved = Game.load();
  let game = new Game(saved); if (saved?.player) { const l = game.s.player.look; l.shirt = shirtFor(l.shirt, SHIRTS); }
  const low = touch && (navigator.hardwareConcurrency || 4) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
  LOOK.tune(renderer); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  // Graphics: the player's choice wins. Without one the game starts on medium and steps down by itself on a weaker device.
  const RATIO = { low: 0.8, medium: 1.25, high: 2 }; let quality = game.s.settings.graphics || (low ? 'low' : 'medium'); let ratio = Math.min(devicePixelRatio || 1, RATIO[quality]);
  const sound = new Sound(game.s.settings);
  let world = new World(game, quality); world.setQuality(quality, renderer);
  const setGraphics = (q) => { quality = q; ratio = Math.min(devicePixelRatio || 1, RATIO[q]); world.setQuality(q, renderer); resize(); };
  const fix = new FixGame(sound, $('#fix'), thumbs);
  let playing = false; let busy = false;

  const resize = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); world.camera.aspect = innerWidth / innerHeight; world.camera.fov = innerWidth < innerHeight ? 54 : 42; world.camera.updateProjectionMatrix(); };
  addEventListener('resize', resize);

  // ---- floating text and signs ----
  const tags = $('#tags'); const tagEls = {}; const pops = [];
  const project = (p) => { const v = p.clone().project(world.camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; };
  const pop = (pos, text, cls = '') => { if (pops.length > 12) return; const el = document.createElement('div'); el.className = `pop ${cls}`; el.innerHTML = `<span>${text}</span>`; tags.append(el); pops.push({ el, pos: pos.clone(), t: 1.25 }); };
  const TAG_H = { garage: 7.4, scrap: 6.2, bank: 9.6, lemon: 5.6, coffee: 5.8, bikes: 9.6, arcade: 11.6, flats: 14.8, studio: 14, tower: 9, depot: 5, wash: 5, auction: 5, site: 5, pier: 4.6, style: 5, skate: 3.4, stage: 3.4, garden: 3.4, light: 3.4 };
  const jobAt = Object.fromEntries(JOB_ORDER.map((j) => [JOBS[j].place, j]));
  const drawTags = () => {
    const pp = world.player?.root.position;
    for (const id in TAG_H) {
      const l = LOTS[id]; const b = game.s.biz[id]; const d = pp ? Math.hypot(pp.x - l.x, pp.z - l.z) : 99; let html = ''; let cls = '';
      if (BIZ[id]) { if (!b) { cls = 'sale'; html = `${BIZ[id].name}<small>For sale, ${fmt(BIZ[id].cost)}</small>`; } else if (!b.open) { cls = 'alert'; html = `Fix it up<small>${b.fixed} of 4 done</small>`; } else if (b.broken) { cls = 'alert'; html = BREAKS[id]; } else if (!b.manager && b.till > 0) { cls = 'till'; html = `${fmt(b.till)}<small>${b.till >= game.tillCap(id) ? 'Till is full!' : 'In the till'}</small>`; } } else if (PROJECTS[id]) { if (world.lots[id] && !game.s.projects.includes(id)) { cls = 'sale'; html = `${PROJECTS[id].name}<small>City project, ${fmt(PROJECTS[id].cost)}</small>`; } } else if (jobAt[id]) { const j = jobAt[id]; if (d < 18) { const n = game.jobLeft(j); html = game.jobOpen(j) ? `${JOBS[j].name}<small>${n ? `${n} booking${n === 1 ? '' : 's'} left today` : 'Fully booked today'}</small>` : `${JOBS[j].name}<small>${JOBS[j].unlock}</small>`; } } else if (id === 'garage' && game.s.shelf.length) html = `${game.s.shelf.length} to ${game.s.shelf.some((x) => !x.stars) ? 'fix' : 'sell'}`;
      const urgent = cls === 'alert' || cls === 'till'; const show = playing && !scene && html && !fix.active && d < (urgent ? 60 : 26); const p = show && project(V(l.x, Math.min(TAG_H[id], urgent || d < 16 ? 7 : 9), l.z + l.d / 2)); let el = tagEls[id];
      if (!p) { if (el) el.hidden = true; continue; } if (!el) { el = tagEls[id] = document.createElement('div'); el.innerHTML = '<div></div>'; tags.append(el); } el.hidden = false; const c = `tag ${cls}`; if (el.className !== c) el.className = c; if (el.dataset.h !== html) { el.dataset.h = html; el.firstChild.innerHTML = html; } el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
    }
  };

  // ---- game flow ----
  const at = (id, y = 3) => V(LOTS[id].x, y, LOTS[id].z + LOTS[id].d / 2 + 0.5);
  const portraits = {}; const portrait = (look) => (portraits[JSON.stringify(look)] ||= renderThumbs([['p', () => makePerson(look), 0.35, 0.1, 0.98]]).p);
  const ui = new GameUI(game, sound, thumbs, {
    begin(fresh) {
      if (fresh) { const settings = game.s.settings; const g2 = new Game(); game.s = g2.s; game.s.settings = settings; game.s.player = fresh; world.g = game; world.refresh(true); game.save(); }
      grown = 0; sound.wake(); world.setPlayer(game.s.player.look); world.cine = null; playing = true; $('#hud').hidden = false; ui.hud();
      if (game.s.phase === 'night') newDay();
    },
    fix(item) { if (!item) return; document.body.classList.add('fixing'); fix.start(item, game.s.trend, (r) => { document.body.classList.remove('fixing'); if (!r) { ui.garage(); return; } const it = game.finishFix(item.uid, r.stars, r.paint); game.save(); ui.selling(it); }); },
    ride: () => { world.setRide(); game.save(); },
    endDay: () => night(), lookAtTarget() { const t = target(); if (t && world.player) { going = null; world.walkTo(t.x, t.z); } },
    bought(id) { world.refresh(); world.confetti(at(id, 5)); game.save(); },
    play, home: goHome, portrait, quality: () => quality, look: (id) => { game.save(); chooseLook(id); }, graphics: (q) => { game.s.settings.graphics = q; setGraphics(q); }, placed: (id) => { if (scene === home) home.h_place(id); },
    walk(id) { const [x, z] = STAND[id]; going = id; world.walkTo(x, z); },
    bus(id) { if (!game.spend(1, 'treats')) return; const [x, z] = STAND[id]; busy = true; sound.play('coin'); $('#fade').classList.add('on'); setTimeout(() => { game.pass(15); const p = world.player; p.path = []; p.target = null; p.root.position.set(x, 0.14, z); world.focus.set(x, 1.6, z); world.snap = true; if (world.pet) world.pet.m.position.set(x - 1, 0.14, z + 0.5); going = null; $('#fade').classList.remove('on'); busy = false; }, 480); },
    where: () => world.player.root.position, goal: () => target()?.id,
    dress() { world.setPlayer(game.s.player.look, true); game.save(); }, pet() { world.setPet(); game.save(); },
    built(id) { world.refresh(); const l = LOTS[id]; world.confetti(V(l.x, 4, l.z)); setTimeout(() => world.confetti(V(l.x, 5, l.z)), 400); game.save(); },
  });

  // ---- mini games and your room: each one takes over the screen until it is done ----
  let scene = null; let home = null; const made = {}; const ctx = { el: $('#job'), snd: sound, thumbs, game, getWorld: () => world, ui: () => ui };
  const getJob = (id) => { const k = RUSH[id] ? 'rush' : id; return (made[k] ||= new { delivery: DeliveryJob, wash: WashJob, fishing: FishingJob, auction: AuctionJob, crane: CraneJob, rush: RushJob }[k](ctx)); };
  const enter = (s) => { scene = s; near = null; nearKey = null; $('#prompt').hidden = true; keys.clear(); dropStick(); document.body.classList.add('in-job'); document.body.classList.toggle('in-home', s === home); document.body.classList.toggle('in-street', s.inWorld === true && !s.usesPointer); };
  const leave = () => { scene = null; keys.clear(); dropStick(); document.body.classList.remove('in-job', 'in-street', 'in-home'); nearKey = null; };
  function play(id, practice) {
    if (scene) return; show = 0; world.cine = null; const j = getJob(id); game.practice = practice; going = null; enter(j);
    const done = (res) => { leave(); game.practice = false; let r = null; if (!practice) { hush = ui.quiet = true; const known = game.s.lessons.length; r = game.finishJob(id, res.q, { money: res.money ?? null, bonus: res.bonus || 0, score: res.score || 0 }); r.lesson = game.s.lessons[known]; hush = ui.quiet = false; } world.refresh(); ui.clockKey = null; ui.hud(); ui.jobDone(id, res, r); };
    if (RUSH[id]) j.start(id, done); else j.start(done);
  }
  function goHome() { if (scene) return; home ||= new Home(ctx); enter(home); home.start(() => { leave(); ui.hud(); }); }
  let hush = false;
  function night() {
    if (busy) return; busy = true; sound.play('night'); const r = game.endDay();
    let slept = false; ui.receipt(r, () => { if (slept) return; slept = true; $('#fade').classList.add('on'); setTimeout(() => { ui.close(); newDay(); setTimeout(() => $('#fade').classList.remove('on'), 200); }, 480); });
  }
  function newDay() { busy = true; const m = game.startDay(); world.refresh(); ui.clockKey = null; ui.hud(); ui.morning(m, () => { busy = false; ui.hud(); if (game.s.day % 3 === 0) ui.toast('up', '', `${PAINTS.find((p) => p.id === game.s.trend).name} is the new hot colour.`); }); }

  let dirty = true;
  game.on('change', () => { dirty = true; }); game.on('tickchange', () => { dirty = true; });
  game.on('sale', ({ id, amount }) => { if (hush) return; const p = world.player?.root.position; if (playing && !fix.active && p && Math.hypot(p.x - LOTS[id].x, p.z - LOTS[id].z) < 24) { pop(at(id, 2.6).add(V((Math.random() - 0.5) * 4, 0, 1)), `+${fmt(amount)}`, 'good'); sound.play('sale'); } });
  // When the tower grows, the camera cuts away for a moment to show it.
  let grown = 0; let show = 0;
  game.on('floor', (n) => { grown = n; });
  function showTower() {
    const n = grown; grown = 0; show = 2.8; world.refresh(); const up = world.lots.tower.obj.userData.top; let t = 0;
    sound.play('big'); ui.toast('up', `Your tower is ${n} floor${n === 1 ? '' : 's'} high`, 'Your net worth hit a new mark.'); world.confetti(V(0, up, -39)); setTimeout(() => world.confetti(V(0, up, -39)), 700);
    world.cine = (dt) => { t += dt; const y = up * 0.55 + 2; const d = 24 + up * 0.75; world.focus.set(0, 1.6, -30); world.camera.position.set(Math.sin(t * 0.35 - 0.5) * d * 0.5, y + 5, -45 + d); world.camera.lookAt(0, y, -45); };
  }
  game.on('opened', (id) => { sound.play('big'); world.confetti(at(id, 5)); setTimeout(() => world.confetti(at(id, 4)), 350); ui.toast('flag', `${BIZ[id].name} is open!`, 'Set your price and see who comes.'); game.save(); });
  let wonIn = 0; game.on('won', () => { wonIn = 1.5; });
  const visit = (id, pos) => { const b = game.s.biz[id]; if (!b?.open || !playing) return; const over = b.price / game.topPrice(id); if (over > 0.72 && Math.random() < 0.6) pop(pos.clone().add(V(0, 2.4, 0)), 'Too pricey', 'bad'); else if (over < 0.3 && Math.random() < 0.4) pop(pos.clone().add(V(0, 2.4, 0)), 'So cheap!', 'good'); };
  world.onVisit = visit;

  // ---- where to go and what you can do ----
  function target() {
    const m = game.mission(); if (!m) return null; const f = world.fixSpots().find((x) => x.id === m.spot && x.kind === 'build'); if (f) return { x: f.x, z: f.z, h: 3.4, id: m.spot };
    let id = m.spot; if (id === 'scrap' && game.s.shelf.length) id = 'garage'; if (BIZ[id] && m.id.startsWith('buy-') && !game.canPay(BIZ[id].cost)) id = game.s.shelf.length ? 'garage' : 'scrap'; const [x, z] = STAND[id]; return { x, z, h: 3.6, id };
  }
  function nearby() {
    const p = world.player.root.position; const f = world.fixSpots().map((x) => ({ ...x, d: Math.hypot(x.x - p.x, x.z - p.z) })).filter((x) => x.d < 1.9).sort((a, b) => a.d - b.d)[0];
    if (f) return { key: `fix-${f.id}-${f.x}`, hold: true, label: f.kind === 'broken' ? (game.s.insured > 0 ? 'Hold to repair (insured)' : `Hold to repair, ${fmt(game.repairCost(f.id))}`) : 'Hold to fix', id: f.id, spot: f };
    let best = null; for (const id in STAND) { if (PROJECTS[id] && !world.lots[id]) continue; const [x, z] = STAND[id]; const d = Math.hypot(x - p.x, z - p.z); if (d < 3.6 && (!best || d < best.d)) best = { id, d }; } if (!best) return null;
    const { id } = best; const b = game.s.biz[id]; if (b && !b.open) return null; const jb = jobAt[id]; const label = (jb && (game.jobOpen(jb) ? JOBS[jb].name : `See the ${JOBS[jb].name} job`)) || (PROJECTS[id] && (game.s.projects.includes(id) ? `Look at the ${PROJECTS[id].name.replace(/^The /, '')}` : `Build the ${PROJECTS[id].name.replace(/^The /, '')}`)) || { garage: 'Use your garage', scrap: 'Look for deals', bank: 'Go to the bank', tower: 'Go up your tower', style: 'Outfits and pets' }[id] || (b ? `Run the ${BIZ[id].name}` : `See the ${BIZ[id].name}`); return { key: id, label, id };
  }
  const use = (n) => { sound.play('tap'); ({ garage: () => ui.garage(), scrap: () => ui.scrap(), bank: () => ui.bank(), tower: () => ui.tower(), style: () => ui.style() }[n.id] || (jobAt[n.id] ? () => ui.job(jobAt[n.id]) : PROJECTS[n.id] ? () => ui.project(n.id) : () => ui.biz(n.id)))(); };

  // ---- controls ----
  const keys = new Set(); const stick = { x: 0, y: 0 }; let holding = false; let holdT = 0; let near = null; let nearKey = null; let going = null;
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return; sound.wake();
    if (scene && !ui.open) { if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code); scene.key?.(e, true); return; }
    if (e.code === 'KeyM' && playing && !ui.open && !fix.active) { ui.pin = null; ui.phone('map'); return; }
    if (e.code === 'Escape') { if (ui.open && ui.closable) ui.close(); else if (!ui.open && playing && !fix.active) ui.phone(); return; }
    if (ui.open || fix.active || !playing) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code);
    if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && !e.repeat && near) { if (near.hold) holding = true; else use(near); }
  });
  addEventListener('keyup', (e) => { keys.delete(e.code); if (scene) scene.key?.(e, false); if (['KeyE', 'Space', 'Enter'].includes(e.code)) holding = false; });
  addEventListener('blur', () => { keys.clear(); holding = false; });
  const pb = $('#prompt button'); pb.addEventListener('pointerdown', (e) => { e.preventDefault(); sound.wake(); if (near?.hold) { holding = true; pb.setPointerCapture(e.pointerId); } }); pb.addEventListener('pointerup', () => { holding = false; }); pb.addEventListener('pointercancel', () => { holding = false; }); pb.addEventListener('click', () => { if (near && !near.hold && !ui.open) use(near); });
  const sk = $('#stick'); const knob = sk.firstElementChild; const moveStick = (e) => { const r = sk.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 48; let y = (e.clientY - r.top - r.height / 2) / 48; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } stick.x = x; stick.y = -y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
  sk.addEventListener('pointerdown', (e) => { sk.setPointerCapture(e.pointerId); sound.wake(); moveStick(e); sk.onpointermove = moveStick; }); const dropStick = () => { stick.x = stick.y = 0; knob.style.transform = ''; sk.onpointermove = null; }; sk.addEventListener('pointerup', dropStick); sk.addEventListener('pointercancel', dropStick);

  const view = $('#view'); const ptr = new Map(); let dragged = 0; let pinch = 0; const ray = new THREE.Raycaster(); const ground = new THREE.Plane(V(0, 1, 0), 0);
  view.addEventListener('pointerdown', (e) => { sound.wake(); view.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); dragged = 0; pinch = 0; });
  view.addEventListener('pointermove', (e) => {
    const l = ptr.get(e.pointerId); if (!l || !playing) return; const dx = e.clientX - l[0]; const dy = e.clientY - l[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) world.dist = Math.max(LOOK.near, Math.min(30, world.dist * (pinch / d))); pinch = d; dragged = 99; return; }
    dragged += Math.hypot(dx, dy); if (dragged > 9) { world.yaw -= dx * 0.006; world.pitch = Math.max(LOOK.flat, Math.min(1.15, world.pitch + dy * 0.004)); }
  });
  const lift = (e) => {
    const had = ptr.delete(e.pointerId); if (!had || e.type === 'pointercancel' || dragged > 9 || !playing || ui.open || fix.active || (scene && !scene.inWorld)) return;
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), world.camera);
    let id = null; let bd = 1e9; for (const k in world.lots) { const h = ray.intersectObject(world.lots[k].obj, true)[0]; if (h && h.distance < bd) { bd = h.distance; id = k; } }
    const g = V(0, 0, 0); if (id) { const b = game.s.biz[id]; if (b && !b.open) { const f = world.fixSpots().find((x) => x.id === id); going = null; world.walkTo(f.x, f.z); return; } const [x, z] = STAND[id]; going = scene ? null : id; world.walkTo(x, z); if (near?.id === id && !near.hold) use(near); } else if (ray.ray.intersectPlane(ground, g)) { going = null; world.walkTo(g.x, g.z); }
  };
  view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
  view.addEventListener('wheel', (e) => { e.preventDefault(); world.dist = Math.max(LOOK.near, Math.min(30, world.dist * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });

  // ---- title camera: a slow drift over the street at golden hour ----
  let ct = 0; world.cine = (dt) => { ct += dt; const x = Math.sin(ct * 0.09) * 26; world.focus.set(x, 5, -14); world.camera.position.set(x + 15, 13, 33); world.camera.lookAt(world.focus); };
  if (!saved) game.s.minute = 17.6 * 60;
  resize(); ui.title(saved, portrait); if (saved && carryOn()) { ui.acts.resume(); const q = world.player.root.position; world.focus.set(q.x, 1.6, q.z); world.snap = true; } $('#boot').classList.add('off'); setTimeout(() => $('#boot').remove(), 500);

  // ---- loop ----
  let last = performance.now(); let slow = 0; let frames = 0; let hudT = 0;
  function frame(now) {
    requestAnimationFrame(frame); const real = now - last; last = now;
    // If the device struggles, lower the resolution before the game feels slow. This clears the picture, so it comes before drawing.
    if (playing && !document.hidden && real < 400) { frames++; slow += real; if (frames === 90) { if (slow / 90 > 24) { if (ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); resize(); } else if (!game.s.settings.graphics && quality !== 'low') setGraphics(quality === 'high' ? 'medium' : 'low'); } frames = slow = 0; } }
    step(Math.min(0.05, real / 1000));
  }
  const moves = () => { const mv = { x: stick.x, y: stick.y }; if (keys.has('KeyW') || keys.has('ArrowUp')) mv.y += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) mv.y -= 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) mv.x -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mv.x += 1; return mv; };
  // Shadows are the slowest part of a frame, so they are redrawn every second or third frame. Nobody can see the difference.
  renderer.shadowMap.autoUpdate = false; let shot = 0; let drawn = null;
  const paint = (sc, cam) => { const every = { low: 3, medium: 2, high: 2 }[quality]; if (drawn !== sc || ++shot % every === 0) renderer.shadowMap.needsUpdate = true; drawn = sc; renderer.render(sc, cam); };
  function step(dt, draw = true) {
    if (playing && !ui.open && !fix.active && (!scene || scene.inWorld)) world.yaw += ((keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyR') ? 1 : 0)) * dt * 2.2;
    if (fix.active) { game.tick(dt * MINUTES_PER_SECOND * 0.6); fix.update(dt); if (fix.active && draw) paint(fix.scene, fix.camera); $('#hud').hidden = true; tags.hidden = true; if (!fix.active) $('#hud').hidden = false; return; }
    $('#hud').hidden = !playing; tags.hidden = false; $('#stick').hidden = !touch || !playing;
    if (scene) { tags.hidden = true; const now = scene; now.update(dt, moves()); if (scene === now && draw) paint(now.scene, now.camera); return; }
    if (show > 0) { show -= dt; if (show <= 0) { world.cine = null; const q = world.player.root.position; world.focus.set(q.x, 1.6, q.z); world.snap = true; } } else if (grown && playing && !ui.open && !busy) showTower(); else if (ui.perkDue && playing && !ui.open && !busy) ui.perks();
    if (wonIn > 0 && playing && !ui.open && !busy && show <= 0) { wonIn -= dt; if (wonIn <= 0) ui.won(); }
    const stop = ui.open || busy || !playing || show > 0; const mv = moves(); if (mv.x || mv.y) going = null;
    if (!stop) game.tick(dt * MINUTES_PER_SECOND);
    world.update(dt, mv, stop || holding, playing && show <= 0 ? target() : null);
    if (playing && world.player) {
      const p = world.player.root.position; near = stop ? null : nearby(); const key = near ? near.key + near.label : null;
      if (key !== nearKey) { nearKey = key; holdT = 0; const box = $('#prompt'); box.hidden = !near; if (near) pb.innerHTML = `<i class="prog"></i><kbd>E</kbd><span>${near.label}</span>`; if (!near) holding = false; }
      if (near && !near.hold && going === near.id && !world.player.target) { going = null; use(near); }
      if (near?.hold && holding) {
        world.player.target = null; world.player.path = []; world.player.work = 0.12; world.player.face = Math.PI; const was = Math.floor(holdT * 5); holdT += dt / 1.15; pb.querySelector('.prog').style.transform = `scaleX(${Math.min(1, holdT)})`;
        if (Math.floor(holdT * 5) !== was) { sound.play('hammer'); world.burst(V(near.spot.x, 1.4, near.spot.z - 0.9), ['#d9c7a8', '#ffffff', '#a7794c'], 5, { speed: 2.6, up: 3, life: 0.5, size: 0.14 }); }
        if (holdT >= 1) { holdT = 0; const { spot } = near; if (spot.kind === 'broken') { sound.play('win'); pop(V(spot.x, 2.6, spot.z), 'Fixed!', 'gold'); } else sound.play('perfect'); world.burst(V(spot.x, 1.2, spot.z), ['#ffc83d', '#ffffff', '#22c58b'], 22, { up: 7 }); game.fixStep(near.id); world.refresh(); nearKey = null; game.save(); }
      } else if (holdT > 0 && near) { holdT = Math.max(0, holdT - dt * 2); const pr = pb.querySelector('.prog'); if (pr) pr.style.transform = `scaleX(${holdT})`; }
      // Walk up to your own shop and the till empties into your pocket.
      if (!stop) for (const id in game.s.biz) { const b = game.s.biz[id]; if (b.open && !b.manager && b.till >= Math.max(1, BIZ[id].start) && Math.hypot(STAND[id][0] - p.x, STAND[id][1] - p.z) < 3.4) { const amt = game.collect(id); sound.play('coins'); pop(at(id, 3.4), `+${fmt(amt)}`, 'gold'); world.burst(at(id, 1.8), ['#ffc83d', '#ffdf80'], 14, { to: () => world.player.root.position, life: 0.9, up: 6, size: 0.2 }); } }
      if (!stop && game.s.minute >= DAY_END) night();
    }
    for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i]; o.t -= dt; const q = project(o.pos); if (o.t <= 0 || !q) { o.el.remove(); pops.splice(i, 1); } else o.el.style.transform = `translate(${q[0]}px,${q[1]}px)`; }
    if (draw) { drawTags(); paint(world.scene, world.camera); }
    hudT -= dt; if (playing && hudT <= 0) { ui.clock(); if (dirty) { ui.hud(); dirty = false; } hudT = 0.15; }
  }
  requestAnimationFrame(frame);
  addEventListener('visibilitychange', () => { if (document.hidden && playing && !busy) game.save(); });
  // For testing: add ?dev to the address to reach the game from the browser console.
  if (new URLSearchParams(location.search).has('dev')) window.dev = { setGraphics, info: () => ({ quality, ratio }), game, world, ui, fix, step, renderer, target, play, goHome, scene: () => scene, stats: () => renderer.info.render };
}
boot().catch((e) => { console.error(e); $('#boot').innerHTML = '<p>The game could not start. Please refresh, or try another browser.</p>'; });
