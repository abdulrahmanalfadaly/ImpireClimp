// Starts everything up, reads the controls and runs the loop.
import * as THREE from 'three';
import { fmt } from './state.js';
import { World, STAND, DOORS, LOTS } from './world.js';
import { CityUI } from './net/cityui.js';
import { Me, Net, local } from './net/net.js';
import { Others, Bubbles, overHead, NAME_GAP, Avenue, addMarket, makePal, restEmote, fullLook, growPal, poseEmote } from './net/others.js';
import { Live } from './net/live.js';
import { Areas } from './net/areas.js';
import { Teleport } from './net/teleport.js';
import { Restart, cameBack } from './net/restart.js';
import { Steps, soilAt } from './net/steps.js';
import { cityPhoto } from './net/photo.js';
import { Garden } from './net/homes.js';
import { useValues, PET_STAGES, petStage, started, nameOf, poolSum, topPrice, TEAMS } from './net/rules.js';
import { useTune } from './net/tune.js';
import { lotOf } from './net/work-rules.js';
import { Sound } from './audio.js';
import { FixGame } from './fix.js';
import { Pictures } from './pictures.js';
import { loadThumbs } from './thumbs.js';
import { playerSteps, bustSteps } from './people.js';
import { setDetail, jointed } from './loft.js';
import { Kit, free } from './kit.js';
import { WashJob, CraneJob, RushJob, AuctionJob } from './jobs.js';
import { ShowJob } from './jobs-show.js';
import { DeliveryJob, FishingJob } from './jobs-street.js';
import { Room } from './net/room.js';
import { Inside } from './net/inside.js';
import { esc } from './ui.js';
import { JOBS, JOB_ORDER, RUSH, PROJECTS } from './content.js';
import { BIZ, BIZ_ORDER, BREAKS, RIDES } from './data.js';

const $ = (s) => document.querySelector(s);
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// The browser's own right-click menu gets in the way, and a key let go while it is open is never noticed. Text boxes keep it, for pasting.
addEventListener('contextmenu', (e) => { if (!e.target.closest?.('input, textarea')) e.preventDefault(); });

// The link for everybody also works on the computer that runs the city. Characters made there are remembered at its own address, so the game goes to that one.
async function ownAddress() {
  if (/^(localhost|127\.|\[::1\])/.test(location.hostname) || local.get().key) return false; try { const r = await fetch('/here', { signal: AbortSignal.timeout(1500) }); const m = r.ok ? await r.json() : null; if (!m?.here) return false; } catch { return false; }
  location.replace(`http://localhost:${location.port || 80}${location.pathname}${location.search}`); return true;
}

async function boot() {
  if (await ownAddress()) return;
  await Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('600 16px "Rubik"')]).catch(() => {});
  await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 30)); });
  const thumbs = await loadThumbs();

  // `me` is your own game, `net` is the line to the city. The 3D street only gets to see `stage`: your things, mixed with what everyone shares.
  const me = new Me(); const net = new Net(); me.wire = net; const game = me; let online = [];
  const stage = { s: { get ride() { return me.s.ride; }, get truck() { return me.s.truck; }, get wear() { return me.s.wear; }, get pet() { return me.s.pet; }, get gold() { return false; }, get biz() { return me.biz; }, get projects() { return me.s.projects; }, get floors() { return me.city?.tower.floors || 6; }, get weather() { return me.s.weather; }, get minute() { return me.s.minute; } }, has: (id) => me.has(id), projectsOpen: () => true };
  const low = touch && (navigator.hardwareConcurrency || 4) <= 4;
  const renderer = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.18; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  // Graphics: the player's choice wins. Without one the game starts on medium and steps down by itself on a weaker device.
  const RATIO = { low: 0.8, medium: 1.25, high: 2 }; const MOST = { low: 10, medium: 24, high: 24 }; const FOLK = { low: 9, medium: 16, high: 16 }; let quality = game.s.settings.graphics || (low ? 'low' : 'medium'); let ratio = Math.min(devicePixelRatio || 1, RATIO[quality]); const FINE = { low: 0.6, medium: 0.85, high: 1 }; setDetail(FINE[quality]);
  const sound = new Sound(game.s.settings);
  const world = new World(stage, quality); world.setQuality(quality, renderer); addMarket(world); const avenue = new Avenue(world);
  // The graphics card learns how to draw glowing things that move now, or the picture stops for a moment when the first food truck drives by.
  { const o = new THREE.Group(); const part = new THREE.Group(); o.add(part); jointed(o, [[part, new Kit().box(1, 1, 1, '#ffffff', 0, 0, 0, { g: 'neon' })]], new THREE.Sphere()); renderer.compile(o, world.camera, world.scene); free(o); }
  const pace = world.pace.bind(world); world.pace = () => (live.racing ? RIDES.board.speed : pace() * (areas ? areas.pace() : 1));
  // Changing the graphics redraws the made-up people, so all of them go back on the street first.
  const setGraphics = (q) => { while (spareFolk.length) { const p = spareFolk.pop(); p.m.visible = true; world.people.push(p); } quality = q; setDetail(FINE[q]); ratio = Math.min(devicePixelRatio || 1, RATIO[q]); world.setQuality(q, renderer); others.most = MOST[q]; thinOut(); resize(); };
  const fix = new FixGame(sound, $('#fix'), thumbs);
  let playing = false; let busy = false; const spareFolk = []; let areas = null;

  const resize = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); world.camera.aspect = innerWidth / innerHeight; world.camera.fov = innerWidth < innerHeight ? 54 : 42; world.camera.updateProjectionMatrix(); };
  addEventListener('resize', resize);

  // ---- floating text and signs ----
  const tags = $('#tags'); const tagEls = {}; const pops = [];
  const project = (p) => { const v = p.clone().project(world.camera); return v.z > 1 ? null : [(v.x * 0.5 + 0.5) * innerWidth, (-v.y * 0.5 + 0.5) * innerHeight]; };
  const pop = (pos, text, cls = '') => { if (pops.length > 12) return; const el = document.createElement('div'); el.className = `pop ${cls}`; el.innerHTML = `<span>${text}</span>`; tags.append(el); pops.push({ el, pos: pos.clone(), t: 1.25 }); };
  const TAG_H = { garage: 7.4, scrap: 6.2, bank: 9.6, coffee: 5.8, bikes: 9.6, arcade: 11.6, hotel: 14.8, studio: 14, pizza: 10, toys: 12, farm: 9, tower: 9, depot: 5, wash: 5, auction: 5, site: 5, pier: 4.6, style: 5, market: 4.4, skate: 3.4, stage: 3.4, garden: 3.4, light: 3.4 };
  const lot = (id) => (TEAMS.includes(id) ? lotOf(id) : LOTS[id]); // three companies have their building in Work Town
  const jobAt = Object.fromEntries(JOB_ORDER.map((j) => [JOBS[j].place, j]));
  const drawTags = () => {
    const pp = world.player?.root.position; const c = me.city; if (!c) return;
    for (const id in TAG_H) {
      const l = lot(id); const d = pp ? Math.hypot(pp.x - l.x, pp.z - l.z) : 99; let html = ''; let cls = '';
      if (BIZ[id]) {
        const b = c.shops[id]; const n = me.shares(id); const pot = poolSum(b);
        if (!started(b)) { cls = 'sale'; html = `${BIZ[id].name}<small>${pot ? `${fmt(pot)} of ${fmt(BIZ[id].cost)} together` : `For sale, ${fmt(BIZ[id].cost)}`}</small>`; } else if (b.broken) { cls = 'alert'; html = BREAKS[id]; }
        else if (d < 20) html = `${esc(nameOf(id, b))}<small>${b.boss === me.id ? `Yours, ${n}%` : n ? `You own ${n}%` : b.boss ? `${esc(ui.name(b.boss))} is the boss` : ''}</small>${me.hiring(id)?.left ? `<small class="hire">Help wanted, ${fmt(b.help.wage)} a shift</small>` : ''}`;
      } else if (PROJECTS[id]) { const p = c.projects[id]; if (!p.built) { cls = 'sale'; html = `${PROJECTS[id].name}<small>${fmt(p.raised)} of ${fmt(PROJECTS[id].cost)}</small>`; } } else if (jobAt[id]) { const j = jobAt[id]; if (d < 18) { const n = me.jobLeft(j); html = me.jobOpen(j) ? `${JOBS[j].name}<small>${n ? `${n} booking${n === 1 ? '' : 's'} left today` : 'Fully booked today'}</small>` : `${JOBS[j].name}<small>${JOBS[j].unlock}</small>`; } } else if (id === 'garage' && me.s.shelf.length) html = `${me.s.shelf.length} to ${me.s.shelf.some((x) => !x.stars) ? 'fix' : 'sell'}`; else if (id === 'market' && c.stall.length) html = `${c.stall.length} for sale`;
      const urgent = cls === 'alert'; const shown = playing && !scene && html && !fix.active && d < (urgent ? 60 : 26); const p = shown && project(V(l.x, Math.min(TAG_H[id], urgent || d < 16 ? 7 : 9), l.z + l.d / 2)); let el = tagEls[id];
      if (!p) { if (el) el.hidden = true; continue; } if (!el) { el = tagEls[id] = document.createElement('div'); el.innerHTML = '<div></div>'; tags.append(el); } el.hidden = false; const k = `tag ${cls}`; if (el.className !== k) el.className = k; if (el.dataset.h !== html) { el.dataset.h = html; el.firstChild.innerHTML = html; } el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
    }
  };

  // ---- game flow ----
  const at = (id, y = 3) => { const l = lot(id); return V(l.x, y, l.z + l.d / 2 + 0.5); };
  // Pictures of people. In the title, yours is there right away. After that, the last one stays until the next is ready.
  const pictures = new Pictures(); const portrait = (look) => pictures[pictures.last.you ? 'url' : 'now'](`you ${JSON.stringify(look)}`, () => playerSteps(look, false), [0.35, 0.1, 0.98], 'you');
  const face = (p) => { const look = fullLook(p); return pictures.url(`face ${JSON.stringify(look)}`, () => bustSteps(look), [0.3, 0.08, 1]); };
  // Your pet on the street is drawn at the size it has grown to.
  world.setPet = () => { const q = me.s.pals?.find((p) => p.uid === me.s.pal); const key = q ? `${q.uid}/${q.kind}/${petStage(q)}` : null; if ((world.pet?.id || null) === key) return; if (world.pet) free(world.pet.m); world.pet = null; if (!q || !world.player) return; const m = makePal(q.kind, petStage(q)); const p = world.player.root.position; m.position.set(p.x - 1.2, 0.14, p.z + 0.8); world.scene.add(m); world.pet = { id: key, m, v: 0 }; };
  const others = new Others(world, tags, project); others.most = MOST[quality]; const invite = { code: '', lan: [] };
  const jumpTo = (x, z) => { const p = world.player; p.path = []; p.target = null; p.root.position.set(x, 0.14, z); world.focus.set(x, 1.6, z); world.snap = true; if (world.pet) world.pet.m.position.set(x - 1, 0.14, z + 0.5); };
  const ui = new CityUI(game, sound, thumbs, {
    fix(item) { if (!item) return; document.body.classList.add('fixing'); fix.start(item, me.s.trend, async (r) => { document.body.classList.remove('fixing'); if (!r) { ui.garage(); return; } const out = await me.act('finishFix', item.uid, r.stars, r.paint); if (out.err) { ui.no(out.err); return; } if (out.lucky) { sound.play('big'); cheer(); ui.toast('star', 'It turned out golden!', 'That is very rare. Put it on your stand, or trade it for something big.'); } ui.thing(item.uid); }); },
    ride: () => world.setRide(), dress: () => dress(), pet: () => world.setPet(), play, home: () => goInside(me.id), visit: (id) => goInside(id), portrait, face, pictures, cheer: () => cheer(), invite,
    placed: (id) => scene?.h_place?.(id), pins: () => areas.pins(), garden: () => goGarden(), pets: () => areas.get('pets'), enter: (s) => enter(s), leave: () => leave(), jump: (x, z) => jumpTo(x, z), sell: (o, back) => areas.get('square').price('list', back, o, 0), walkTo: (x, z, id) => { going = id || null; world.walkTo(x, z); }, busTo: (x, z) => takeBus(x, z), teleport: null,
    lookAtTarget() { const t = target(); if (t && world.player && !ui.open) { going = null; world.walkTo(t.x, t.z); } else if (!t) { const st = me.step(); if (st && !st.spot) ui.talk(); else ui.phone(st?.big ? 'jobs' : 'today'); } }, // the only step without a place is saying hello
    walk(id) { const [x, z] = areas.spot(id) || STAND[id]; going = id; world.walkTo(x, z); }, find(id) { const o = others.who.get(id); if (o?.seen && !o.masked) { going = null; world.walkTo(o.x, o.z); } },
    shift: (id) => areas.get('work').begin(id), where: () => world.player.root.position, turn: (id) => others.who.get(id)?.f || 0, person: (id) => { const o = others.who.get(id); return o?.seen && o.root?.visible ? o.root.position : null; }, goal: () => target()?.id, photo: () => photo(), spots: () => [...others.who.values()].filter((o) => o.seen && o.m !== 3 && !o.masked).map((o) => [o.p.name, o.x, o.z]),
    love() { const m = world.pet?.m.position; if (m) world.burst(V(m.x, 1.2, m.z), ['#ff5d47', '#ff7eb6', '#ffffff'], 14, { up: 4, speed: 2, size: 0.16 }); },
    settings: () => local.set({ settings: me.s.settings }), quality: () => quality, graphics: (q) => { me.s.settings.graphics = q; local.set({ settings: me.s.settings }); setGraphics(q); }, snapshot: (...a) => snapshot(...a), stuck: () => areas.blocked() || teleport.tied(), canMeet: () => playing && !scene && !fix.active, canTalk: () => playing && (!scene || (scene.room && !scene.deco)) && !fix.active, emote(e) { me.act('emote', e).then((r) => { if (r.err) ui.no(r.err); }); },
  });
  const held = () => { const why = areas.held(); if (why) ui.no(why); return !!why; };
  const takeBus = (x, z) => { if (held()) return; if (live.racing) { ui.no('No buses during a race.'); return; } travel(x, z); };
  const travel = (x, z) => { busy = true; sound.play('coin'); $('#fade').classList.add('on'); setTimeout(() => { jumpTo(x, z); going = null; $('#fade').classList.remove('on'); busy = false; }, 480); };
  // The button on announcements. A room or a garden can be left, but a game, a trade and a chase cannot.
  const teleport = ui.hooks.teleport = new Teleport({
    where: () => (playing && !scene && world.player?.root.position) || null, sly: () => areas.get('rob').sly, no: (t) => ui.no(t), jump: (x, z) => travel(x, z),
    tied: () => areas.tied() || (live.racing ? 'Finish your race first.' : ui.deal || ui.trading ? 'Finish your trade first.' : fix.active || (scene && !scene.shell) ? 'Finish what you are doing first.' : null),
    free: () => { if (!playing || busy || net.state !== 'on' || (ui.open && !ui.closable)) return false; ui.hush(); if (ui.open) ui.close(); scene?.close(); return true; },
  });
  // The picture for the map. It is kept for a while, because most of the city looks the same when you open the map again.
  let snapped = null; const photo = () => {
    const now = performance.now(); if (snapped && now - snapped.at < 9e4 && snapped.quality === quality) return snapped; areas.ready(); const w = world; const folk = [...others.who.values()].flatMap((o) => [o.root, o.pet]);
    snapped = cityPhoto(renderer, w, [w.dome, w.clouds, w.rain, w.fx.mesh, w.beacon, w.arrow, w.dest, ...w.rings, w.player?.root, w.pet?.m, ...w.people.map((p) => p.m), ...folk, ...areas.secret()], areas.solid(), quality === 'low' ? 2048 : 3400); snapped.tall = { tower: (w.lots.tower?.obj.userData.top || 9) - 2 }; snapped.at = now; snapped.quality = quality; return snapped;
  };
  // One picture in high quality, for a photo somebody keeps. The name of the city stands in the corner.
  const snapshot = (sc, cam, text) => {
    const k = 1920 / Math.max(innerWidth, innerHeight); const w = Math.round(innerWidth * k); const h = Math.round(innerHeight * k); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.shadowMap.needsUpdate = true; renderer.render(sc, cam); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(renderer.domElement, 0, 0); resize(); paint(sc, cam);
    const low = g.createLinearGradient(0, h - 190, 0, h); low.addColorStop(0, 'rgba(27, 39, 71, 0)'); low.addColorStop(1, 'rgba(27, 39, 71, .6)'); g.fillStyle = low; g.fillRect(0, h - 190, w, 190); g.save(); g.translate(48, h - 88); g.scale(0.95, 0.95); g.fillStyle = '#ffc83d'; g.fill(new Path2D('M4 26 32 4l28 22v11L32 16 4 37z')); g.restore(); g.fillStyle = '#ffffff'; g.font = '46px "Lilita One"'; g.textBaseline = 'middle'; g.fillText(text, 124, h - 66); return c;
  };
  const cheer = () => { const p = world.player?.root.position; if (p) world.confetti(V(p.x, 4, p.z)); };
  const lookKey = () => JSON.stringify([me.s.player.look, me.s.wear]); let worn = null;
  const dress = () => { const k = lookKey(); if (k === worn && world.player) return; worn = k; world.setPlayer(me.s.player.look, true); };
  const live = new Live({ teleport, world, g: me, ui, snd: sound, thumbs, pop, nameOf: (id) => ui.name(id), canRun: () => playing && !scene && !fix.active && !ui.open && !busy });

  areas = new Areas({ world, me, ui, snd: sound, thumbs, hooks: ui.hooks, others, tags, project });

  // ---- mini games, your room and other people's rooms: each one takes over the screen until it is done ----
  let scene = null; let room = null; let shop = null; let garden = null; const made = {}; const ctx = { el: $('#job'), snd: sound, thumbs, game, getWorld: () => world, ui: () => ui };
  const getJob = (id) => { const k = RUSH[id] ? 'rush' : id; return (made[k] ||= new { delivery: DeliveryJob, wash: WashJob, fishing: FishingJob, auction: AuctionJob, crane: CraneJob, rush: RushJob, studio: ShowJob }[k](ctx)); };
  const enter = (s) => { ui.hush(); scene = s; near = null; nearKey = null; $('#prompt').hidden = true; keys.clear(); dropStick(); document.body.classList.add('in-job'); document.body.classList.toggle('in-home', !!s.shell); document.body.classList.toggle('in-street', s.inWorld === true && !s.usesPointer); document.body.classList.toggle('can-chat', !!s.chat); };
  const leave = () => { scene = null; keys.clear(); dropStick(); document.body.classList.remove('in-job', 'in-street', 'in-home', 'can-chat'); nearKey = null; };
  function play(id, practice) {
    if (scene || held()) return; if (id === 'bikes') { repair(practice); return; } const j = getJob(id); me.practice = practice; me.jobLog = { parcels: 0, coins: 0, floors: 0, served: 0, fish: [], murals: [] }; going = null; enter(j);
    const done = async (res) => {
      leave(); const log = me.jobLog; me.practice = false; me.jobLog = null; let r = null; busy = true;
      if (!practice) { ui.quiet = true; r = await me.act('finishJob', id, { q: res.q, money: res.money ?? null, bonus: res.bonus || 0, score: res.score || 0, log }); ui.quiet = false; if (r.err) { busy = false; ui.no(r.err); return; } }
      busy = false; ui.hud(); ui.jobDone(id, res, r);
    };
    if (RUSH[id]) j.start(id, done); else j.start(done);
  }
  // The work at the bike shop: a customer's bike, on the same bench as in your garage.
  function repair(practice) {
    going = null; document.body.classList.add('fixing'); const bike = { uid: 0, type: 'bike', cond: Math.random() < 0.5 ? 'rough' : 'used', ask: 0, parts: 0 };
    fix.start(bike, null, async (res) => {
      document.body.classList.remove('fixing'); const q = res ? [0, 0.35, 0.7, 1][res.stars] : 0; let r = null;
      if (!practice) { busy = true; r = await me.act('finishJob', 'bikes', { q, score: 0, bonus: 0, log: {} }); busy = false; if (r.err) { ui.no(r.err); return; } } ui.hud(); if (res || !practice) ui.jobDone('bikes', { q, note: res ? 'The customer got their bike back.' : 'The customer took the bike back as it was.' }, r);
    });
  }
  function goGarden() { if (scene || held()) return; garden ||= new Garden(ctx); me.homeOpen = 'garden'; enter(garden); const q = me.s.pals.find((p) => p.uid === me.s.pal); garden.start(() => { leave(); me.sendHome().finally(() => { me.homeOpen = false; }); ui.hud(); }); if (garden.pet && q) growPal(garden.pet, petStage(q)); }
  // Into a home, your own or somebody else's, or into a company. The city says who is there. From one home you can go straight to the next.
  async function goInside(id) {
    if (busy || (scene && !scene.room) || (!scene && held())) return; busy = true; const r = await me.act('visit', id); busy = false; if (r.err) { ui.no(r.err); return; } if (scene?.room) { scene.shut = true; /* the city already knows you went on */ scene.close(); } if (scene) return;
    const own = id === me.id; if (own) document.querySelectorAll('.toast.bell').forEach((t) => t.remove()); const go = r.company ? (shop ||= new Inside(ctx)) : (room ||= new Room(ctx)); go.show(r); enter(go); go.start(() => { leave(); ui.hud(); });
  }
  me.on('homebad', () => { if (scene && (scene === garden || (scene === room && room.own))) { scene.pick(null); scene.build(); scene.fill(); scene.stand(); ui.toast('home', '', 'That could not be saved, so it went back to how it was.'); } });

  let dirty = true;
  me.on('change', () => { dirty = true; }); me.on('tickchange', () => { dirty = true; });
  me.on('grown', (d) => { sound.play('big'); cheer(); ui.toast('paw', `${d.name} grew up`, `${d.name} is now a ${PET_STAGES[d.stage][0].toLowerCase()} pet, worth about ${fmt(d.value)}.`); });
  me.on('walked', (d) => { sound.play('perfect'); ui.toast('paw', '', `${d.name} enjoyed the walk.`); });
  me.on('floor', (n) => { if (!me.s.house) return; /* without a house there is no place that could grow */ sound.play('big'); ui.toast('home', 'You are climbing', 'You are worth more, so your home has more room inside now.'); });
  world.onVisit = (id, pos) => { const b = me.city?.shops[id]; if (!b?.open || !playing || scene) return; const over = b.price / topPrice(id, b); if (over > 0.72 && Math.random() < 0.6) pop(pos.clone().add(V(0, 2.4, 0)), 'Too pricey', 'bad'); else if (over < 0.3 && Math.random() < 0.4) pop(pos.clone().add(V(0, 2.4, 0)), 'So cheap!', 'good'); };

  // ---- what the city tells us ----
  // Real people take the place of the made-up ones, so a full city is no slower than a quiet one.
  const thinOut = () => { const want = Math.max(4, FOLK[quality] - online.length); while (world.people.length > want) { const p = world.people.pop(); p.m.visible = false; spareFolk.push(p); } while (world.people.length < want && spareFolk.length) { const p = spareFolk.pop(); p.m.visible = true; world.people.push(p); } };
  const greeted = new Map(); const greet = (list) => { const was = new Set(online.map((p) => p.id)); for (const p of list) if (p.online && p.id !== me.id && !was.has(p.id) && performance.now() - (greeted.get(p.id) ?? -1e9) > 12e4) { greeted.set(p.id, performance.now()); sound.play('message'); ui.toast('people', '', `${p.name} is in the city now.`); } };
  const setPeople = (list) => {
    if (playing && ui.people.length) greet(list); ui.people = list; online = list.filter((p) => p.online && p.id !== me.id); others.setPeople(list); avenue.set(list, me.id);
    thinOut(); ui.refresh();
  };
  const setCity = (city) => { me.setCity(city); areas.city(); world.refresh(); ui.refresh(); dirty = true; }; let joining = false;
  const restart = new Restart(sound, {
    place: () => { const p = world.player?.root.position; return p && { x: p.x, z: p.z, face: world.player.face, yaw: world.yaw, pitch: world.pitch, dist: world.dist }; },
    free: () => { if (!playing || net.state !== 'on' || ui.open || ui.talking || ui.sayBox.value || ui.deal || ui.trading || scene || fix.active || busy || live.racing || areas.busy() || areas.blocked() || holding || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return null; const m = moves(); return m.x || m.y || world.player.target ? 'walking' : 'still'; },
  }); net.on('fresh', (m) => restart.fresh(m.build));
  net.on('restart', (m) => restart.set(m.plan)); net.on('away', (m) => { areas.drop(); restart.away(m.why); });
  net.on('welcome', (m) => {
    if (playing && m.run !== restart.run) { restart.reload(); return; } restart.run = m.run; restart.fresh(m.build); if (m.restart || !$('#restart').hidden) restart.set(m.restart); // a city that was started again may be a newer version
    const again = playing; joining = false; me.id = m.id; me.role = m.role || null; me.values = useValues(m.values); useTune(m.tune); me.city = null; invite.code = m.invite; invite.lan = m.lan; me.setCity(m.city); for (const k in m.parts) areas.part(k, m.parts[k]); others.setMe(m.id); ui.chat = m.chat.slice(); pending = m; wait = again ? 'again' : 'first'; $('#lost').hidden = true; sent = null; worn = again ? worn : null; m.live && live.set(m.live);
  });
  let pending = null; let wait = null; let back = local.get().key ? cameBack() : null;
  net.on('me', (m) => {
    const old = me.s; me.apply(m.s, m.gifts, m.shifts); if (wait) { const w = wait; const p = pending; wait = pending = null; begin(w, p); return; }
    if (world.player) { if (old.ride !== me.s.ride || me.s.ride === 'truck') world.setRide(); world.setPet(); dress(); } ui.refresh();
  });
  function begin(how, m) {
    if (how === 'first') { ui.close(); world.setPlayer(me.s.player.look); worn = lookKey(); world.cine = null; world.snap = true; playing = true; $('#hud').hidden = false; sound.wake(); if (back?.x !== undefined) { jumpTo(back.x, back.z); world.player.face = back.face; Object.assign(world, { yaw: back.yaw, pitch: back.pitch, dist: back.dist }); } if (me.s.changed) ui.whatsNew(m.back && !back ? () => ui.welcome(m) : null); else if (m.isNew || (m.back && !back)) ui.welcome(m); else if (m.back?.amount) ui.toast('up', '', `Your companies made ${fmt(m.back.amount)} meanwhile.`); back = null; } else { dress(); if (scene?.room) scene.again(); }
    world.refresh(); setPeople(m.people); others.at(m.at); ui.clockKey = null; ui.hud();
  }
  net.on('nope', (m) => { joining = false; if (m.need === 'out') { if (playing) { location.reload(); return; } title(m.err); return; } if (m.need === 'code') ui.badCode = true; if (m.had && m.need) known = null; if (playing) { location.reload(); return; } title(m.had && m.need ? (urlCode ? 'This city does not know this device yet. Make a character to move in.' : m.err) : m.err); });
  net.on('offline', () => { joining = false; title('The city is not answering. Is the city server running?'); });
  net.on('lost', () => { areas.drop(); ui.deal = null; if (ui.trading) { ui.trading = false; ui.close(); } $('#lost').hidden = !playing; });
  net.on('moved', () => { ui.show('<header><div><h2>You are playing somewhere else</h2><p>Your character moved to another tab or device.</p></div></header><button class="btn gold wide" data-a="here">Play here instead</button>', { here: () => location.reload() }, { closable: false }); busy = true; });
  net.on('removed', (m) => { playing = false; busy = true; ui.show(`<header><div><h2>You left the city</h2><p>${esc(m.text || 'You were removed. Everything you own is kept, in case you are let back in.')}</p></div></header><button class="btn gold wide" data-a="again">Try to go in</button>`, { again: () => location.reload() }, { closable: false }); });
  net.on('role', (m) => { me.role = m.role || null; ui.newRole(); }); net.on('chat', (m) => { ui.chat = m.chat.slice(); });
  me.on('notice', (d) => { sound.play('message'); ui.notice(d); });
  me.on('jump', (d) => { setTimeout(() => { if (world.player) { going = null; jumpTo(d.x, d.z); ui.toast('map', '', 'You were brought here.'); } }, 400); });
  net.on('invite', (m) => { invite.code = m.code; }); net.on('part', (m) => areas.part(m.name, m.data)); net.on('tune', (m) => { useTune(m.tune); ui.refresh(); dirty = true; }); net.on('values', (m) => { me.values = useValues(m.values); ui.refresh(); dirty = true; });
  net.on('city', (m) => { const was = me.city?.tower.floors; setCity(m.city); if (playing && was && m.city.tower.floors > was) { sound.play('big'); world.confetti(V(0, world.lots.tower.obj.userData.top || 8, -24)); ui.toast('up', `The city tower is ${m.city.tower.floors} floors high`, 'Everyone built that together.'); } });
  net.on('people', (m) => setPeople(m.people)); net.on('at', (m) => others.at(m.p));
  net.on('clock', (m) => { me.clock(m); if (!playing || scene || fix.active) return; const p = world.player.root.position; let rang = false; for (const id in m.sales || {}) if (Math.hypot(p.x - lot(id).x, p.z - lot(id).z) < 24) { pop(at(id, 2.6).add(V((Math.random() - 0.5) * 4, 0, 1)), `+${fmt(m.sales[id].amount)}`, 'good'); rang = true; } if (rang) sound.play('sale'); });
  net.on('day', (m) => { if (!scene && !fix.active && !ui.open) { $('#fade').classList.add('on'); setTimeout(() => $('#fade').classList.remove('on'), 500); } ui.dayDone(m); });
  net.on('fx', (m) => me.emit(m.type, m.data)); net.on('news', (m) => { if (me.city) { me.city.feed.push(m); if (me.city.feed.length > 30) me.city.feed.shift(); } if (playing && m.who !== me.id && !scene && !fix.active && !(m.icon === 'shield' && areas.get('rob').knows())) ui.toast(m.icon, '', m.text, teleport.to(m.go)); });
  net.on('say', (m) => { ui.heard(m); if (!me.s.settings.chat) return; if (scene?.room) scene.say(m); if (m.id === me.id) mine.talk.say(m.text, world.t); else { others.say(m.id, m.text); if (!scene || scene.chat) sound.play('tap'); } });
  net.on('emote', (m) => { if (scene?.room) scene.emote(m); if (m.id === me.id) mine.emote = { e: m.e, until: world.t + (m.e === 'sneak' ? 2 : 2.6) }; else others.emote(m.id, m.e); if (m.e === 'love') { const o = m.id === me.id ? world.player?.root.position : others.who.get(m.id); if (o) world.burst(V(o.x, 2.4, o.z), ['#ff5d47', '#ff7eb6'], 12, { up: 5, speed: 2, size: 0.18 }); } });
  net.on('room', (m) => scene?.room && scene.heard(m)); net.on('in', (m) => scene?.room && scene.steps(m)); net.on('note', (m) => scene?.room && scene.note(m));
  me.on('doorbell', (d) => { sound.play('doorbell'); ui.toast('home', d.home ? `${d.name} came in` : `${d.name} is at your home`, d.home ? '' : 'They rang the doorbell and went inside.', d.home ? null : { label: 'Go home', go: () => { if (scene && !scene.room) { ui.no('Finish what you are doing first.'); return; } if (ui.open) ui.close(); goInside(me.id); } }); $('#toasts').lastElementChild.classList.add('bell'); });
  net.on('trade', (m) => ui.trade(m)); net.on('live', (m) => live.set(m.live, m.was)); net.on('coin', (m) => live.coin(m)); net.on('gate', (m) => live.gate(m));
  net.on('opened', (m) => { world.confetti(at(m.id, 5)); setTimeout(() => world.confetti(at(m.id, 4)), 350); sound.play('big'); }); net.on('built', (m) => { const l = LOTS[m.id]; world.confetti(V(l.x, 4, l.z)); sound.play('big'); });

  // ---- your own speech bubble, emotes, and telling the city where you are ----
  const mine = { talk: new Bubbles(), emote: null, el: null }; let sent = null; let sendT = 0;
  function drawMe() {
    const p = world.player; const e = mine.emote; if (e) { restEmote(p.person, p.rideId); if (world.t < e.until) poseEmote(p.person, e, world.t, p.rideId); else mine.emote = null; }
    const s = mine.talk.tick(world.t) && project(overHead(p.root, p.person, world.camera, V(0, 0, 0))); if (!s) { if (mine.el) mine.el.hidden = true; return; } if (!mine.el) { mine.el = document.createElement('div'); mine.el.className = 'who'; mine.el.innerHTML = '<div></div>'; mine.el.firstChild.append(mine.talk.el); tags.append(mine.el); } mine.el.hidden = false; mine.el.style.transform = `translate(${s[0].toFixed(1)}px,${(s[1] - NAME_GAP).toFixed(1)}px)`;
  }
  function tell(dt) {
    sendT -= dt; if (sendT > 0 || !playing || !world.player) return; sendT = 0.1; const p = world.player; const q = p.root.position; const m = scene && !scene.inWorld ? 3 : p.rideId === 'car' || p.rideId === 'kart' || p.rideId === 'truck' ? 2 : p.rideId ? 1 : 0; const r = (v) => Math.round(v * 100) / 100; const now = [r(q.x), r(q.z), r(p.face), r(m === 3 ? 0 : p.speed || 0), m, ui.open || fix.active || busy || scene || live.racing || areas.busy() ? 1 : 0, ...(p.air === null ? [] : [r(p.air)])]; if (sent?.length === now.length && now.every((v, i) => Math.abs(v - sent[i]) < 0.02)) return; sent = now; net.at(now);
  }

  // With the game out of sight nobody can see a thief coming, so the city is told you are busy.
  document.addEventListener('visibilitychange', () => { if (document.hidden && sent) { sent = [...sent.slice(0, 5), 2, ...sent.slice(6)]; net.at(sent); } });

  // ---- where to go and what you can do ----
  function target() {
    if (!me.city) return null; const race = areas.target() || live.target(); if (race) return race; const st = me.step(); if (!st) return null; let id = st.spot; if (id === 'scrap' && me.s.shelf.length) id = 'garage'; if (st.big && me.funds() < st.big()) return null; // saving up: nowhere to go yet
    if (id === 'truck') id = 'garage'; if (id === 'company') id = BIZ_ORDER.filter((b) => !started(me.city.shops[b])).sort((a, b) => BIZ[a].cost - BIZ[b].cost)[0]; if (id === 'jobs') { const p = world.player?.root.position; id = JOB_ORDER.filter((j) => me.jobOpen(j)).map((j) => JOBS[j].place).sort((a, b) => Math.hypot(STAND[a][0] - p.x, STAND[a][1] - p.z) - Math.hypot(STAND[b][0] - p.x, STAND[b][1] - p.z))[0]; } const at = areas.spot(id) || STAND[id]; return at ? { x: at[0], z: at[1], h: 3.6, id } : null; // some steps have no place
  }
  function nearby() {
    const p = world.player.root.position; const f = world.fixSpots().map((x) => ({ ...x, d: Math.hypot(x.x - p.x, x.z - p.z) })).filter((x) => x.d < 1.9).sort((a, b) => a.d - b.d)[0];
    if (f) return { key: `fix-${f.id}-${f.x}`, hold: true, label: 'Hold to repair', id: f.id, spot: f };
    let best = null; for (const id in STAND) { if (id === 'avenue' || (PROJECTS[id] && !world.lots[id])) continue; const d = Math.min(...[STAND[id], DOORS[id]].filter(Boolean).map(([x, z]) => Math.hypot(x - p.x, z - p.z))); if (d < 3.6 && (!best || d < best.d)) best = { id, d }; }
    if (!best || best.d > 2.2) { const first = areas.near(p.x, p.z); if (first && (going === first.id || first.d < (first.first ? 1 : 2.2))) return { key: first.id, ...first }; /* what you walked to, or stand right at, comes before people who stand there */ if (areas.working) return null; const o = others.nearest(p.x, p.z, 2.4); if (o) return { key: `who-${o.id}`, id: `who-${o.id}`, label: `Meet ${o.p.name}`, go: () => ui.meet(o.id) }; const s = avenue.near(p.x, p.z); if (s) return { key: `stand-${s.id}`, id: `stand-${s.id}`, label: s.id === me.id ? 'Your stand' : `See ${ui.name(s.id)}'s stand`, go: () => ui.stand(s.id) }; if (first) return { key: first.id, ...first }; } if (!best) return null;
    const { id } = best; const jb = jobAt[id]; const label = (jb && (me.jobOpen(jb) ? JOBS[jb].name : `See the ${JOBS[jb].name} job`)) || (PROJECTS[id] && (me.s.projects.includes(id) ? `Look at the ${PROJECTS[id].name.replace(/^The /, '')}` : `Help build the ${PROJECTS[id].name.replace(/^The /, '')}`)) || { garage: 'Use your garage', scrap: 'Look for deals', bank: 'Go to the bank', tower: 'Go into the tower', style: 'Outfits and pets', market: 'Look at the market' }[id] || (!started(me.city.shops[id]) ? `For sale: ${BIZ[id].name}` : esc(nameOf(id, me.city.shops[id]))); return { key: id, label, id };
  }
  const use = (n) => { sound.play('tap'); if (n.go) { n.go(); return; } ({ garage: () => ui.garage(), scrap: () => ui.scrap(), bank: () => ui.bank(), tower: () => ui.tower(), style: () => ui.style(), market: () => areas.get('square').market() }[n.id] || (jobAt[n.id] ? () => ui.job(jobAt[n.id]) : PROJECTS[n.id] ? () => ui.project(n.id) : () => ui.biz(n.id)))(); };

  // ---- controls ----
  const steps = new Steps(sound); const keys = new Set(); const stick = { x: 0, y: 0 }; let holding = false; let holdT = 0; let near = null; let nearKey = null; let going = null;
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return; sound.wake();
    const talks = e.code === 'KeyT' || e.code === 'Slash' || e.key === '/'; if (scene?.chat && talks && !ui.open) { e.preventDefault(); ui.talk(); return; }
    if (scene && !ui.open) { if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code); scene.key?.(e, true); return; }
    if (e.code === 'KeyM' && playing && !ui.open && !fix.active) { ui.pin = null; ui.phone('map'); return; }
    if (e.code === 'KeyP' && playing && !ui.open && !fix.active) { ui.photoMode(); return; }
    // The slash key by its place as well, because on an Arabic keyboard it types a letter.
    if (talks && playing && !ui.open && !fix.active) { e.preventDefault(); ui.talk(); return; }
    if (e.code === 'Escape') { if (ui.open && ui.closable) ui.close(); else if (!ui.open && playing && !fix.active) ui.phone(); return; }
    if (ui.open || fix.active || !playing) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys.add(e.code);
    if (e.code === 'Space' && !e.repeat) hop(); if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat && near) { if (near.hold) holding = true; else use(near); }
  });
  addEventListener('keyup', (e) => { keys.delete(e.code); if (scene) scene.key?.(e, false); if (['KeyE', 'Enter'].includes(e.code)) holding = false; });
  addEventListener('blur', () => { keys.clear(); holding = false; });
  const pb = $('#prompt button'); pb.addEventListener('pointerdown', (e) => { e.preventDefault(); sound.wake(); if (near?.hold) { holding = true; pb.setPointerCapture(e.pointerId); } }); pb.addEventListener('pointerup', () => { holding = false; }); pb.addEventListener('pointercancel', () => { holding = false; }); pb.addEventListener('click', () => { if (near && !near.hold && !ui.open) use(near); });
  const sk = $('#stick'); const knob = sk.firstElementChild; const moveStick = (e) => { const r = sk.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 48; let y = (e.clientY - r.top - r.height / 2) / 48; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } stick.x = x; stick.y = -y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; };
  sk.addEventListener('pointerdown', (e) => { sk.setPointerCapture(e.pointerId); sound.wake(); moveStick(e); sk.onpointermove = moveStick; }); const dropStick = () => { stick.x = stick.y = 0; knob.style.transform = ''; sk.onpointermove = null; }; sk.addEventListener('pointerup', dropStick); sk.addEventListener('pointercancel', dropStick);

  // Jumping. In a game the button does what the space key does there.
  const hop = () => { if (scene?.jump) scene.jump(); else if (!scene && playing && !ui.open && !busy && !fix.active && !holding) world.jump(); };
  const jb = $('#jump'); jb.addEventListener('pointerdown', (e) => { e.preventDefault(); sound.wake(); hop(); }); world.onJump = (what, pos) => { if (what === 'jump') sound.play('jump'); else if (what === 'land') sound.step(soilAt(pos.x, pos.z, world.pads), 1.5); if (what === 'land' && !scene) world.burst(V(pos.x, pos.y + 0.05, pos.z), ['#efe6d6', '#ffffff'], 5, { speed: 1.8, up: 1, life: 0.35, size: 0.11 }); };

  const view = $('#view'); const ptr = new Map(); let dragged = 0; let pinch = 0; const ray = new THREE.Raycaster(); const ground = new THREE.Plane(V(0, 1, 0), 0);
  view.addEventListener('pointerdown', (e) => { sound.wake(); view.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); dragged = 0; pinch = 0; });
  view.addEventListener('pointermove', (e) => {
    const l = ptr.get(e.pointerId); if (!l || !playing) return; const dx = e.clientX - l[0]; const dy = e.clientY - l[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) world.dist = Math.max(world.least || 8, Math.min(30, world.dist * (pinch / d))); pinch = d; dragged = 99; return; }
    dragged += Math.hypot(dx, dy); if (dragged > 9) { world.yaw -= dx * 0.006; world.pitch = Math.max(world.low ?? 0.2, Math.min(1.15, world.pitch + dy * 0.004)); }
  });
  const lift = (e) => {
    const had = ptr.delete(e.pointerId); if (!had || e.type === 'pointercancel' || e.button > 0 /* the right button only turns the camera */ || dragged > 9 || !playing || ui.open || fix.active || (scene && (!scene.inWorld || scene.noTap))) return;
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), world.camera); if (scene?.tap) { scene.tap(ray); return; }
    let id = null; let bd = 1e9; for (const k in world.lots) { const h = ray.intersectObject(world.lots[k].obj, true)[0]; if (h && h.distance < bd) { bd = h.distance; id = k; } }
    if (!scene) { const h = others.hit(ray); if (h && h.d < bd) { ui.meet(h.id); return; } const a = areas.hit(ray); if (a && a.d < bd) { bd = a.d; id = null; if (a.at) { if (near?.id === a.id && !near.hold) { use(near); return; } going = a.id; world.walkTo(...a.at); return; } } for (const s of avenue.slots) { const q = s.group && ray.intersectObject(s.group, true)[0]; if (q && q.distance < bd) { ui.stand(s.id); return; } } }
    const g = V(0, 0, 0); if (id) { const [x, z] = STAND[id]; going = scene ? null : id; world.walkTo(x, z); if (near?.id === id && !near.hold) use(near); } else if (ray.ray.intersectPlane(ground, g)) { going = null; world.walkTo(g.x, g.z); }
  };
  view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
  view.addEventListener('wheel', (e) => { e.preventDefault(); world.dist = Math.max(world.least || 8, Math.min(30, world.dist * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });

  // ---- title camera: a slow drift over the street at golden hour ----
  let ct = 0; world.cine = (dt) => { ct += dt; const x = Math.sin(ct * 0.09) * 26; world.focus.set(x, 5, -14); world.camera.position.set(x + 15, 13, 33); world.camera.lookAt(world.focus); };
  me.s.minute = 17.6 * 60; resize();
  const urlCode = (new URLSearchParams(location.search).get('city') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); let known = local.get().key ? local.get().name || 'you' : null;
  const title = (err) => ui.enter({ code: urlCode, known, err, join: (o) => { if (joining) return; joining = true; sound.wake(); net.join(o || { key: local.get().key }); } }); 
  const shown = () => { const b = $('#boot'); if (!b || b.classList.contains('off')) return; b.classList.add('off'); setTimeout(() => b.remove(), 500); };
  // After an update you go straight back in, without the title screen in between.
  title(); if (back) { net.on('me', shown); for (const k of ['nope', 'offline']) net.on(k, shown); joining = true; net.join({ key: local.get().key }); } else shown();

  // ---- loop ----
  let last = performance.now(); let slow = 0; let frames = 0; let hudT = 0;
  function frame(now) {
    requestAnimationFrame(frame); const real = now - last; last = now;
    // If the device struggles, lower the resolution before the game feels slow. This clears the picture, so it comes before drawing.
    if (playing && !document.hidden && real < 400) { frames++; slow += real; if (frames === 90) { if (slow / 90 > 24) { if (ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); resize(); } else if (!game.s.settings.graphics && quality !== 'low') setGraphics(quality === 'high' ? 'medium' : 'low'); } frames = slow = 0; } }
    step(Math.min(0.05, real / 1000)); pictures.work(7);
  }
  const moves = () => { const mv = { x: stick.x, y: stick.y }; if (keys.has('KeyW') || keys.has('ArrowUp')) mv.y += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) mv.y -= 1; if (keys.has('KeyA') || keys.has('ArrowLeft')) mv.x -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) mv.x += 1; return mv; };
  // Shadows are the slowest part of a frame, so they are redrawn every second or third frame. Nobody can see the difference.
  renderer.shadowMap.autoUpdate = false; let shot = 0; let drawn = null;
  const paint = (sc, cam) => { const every = world.fly && world.player?.root.position.y > 6 ? 3 : { low: 3, medium: 2, high: 2 }[quality]; /* high up, the shadows are far below */ if (drawn !== sc || ++shot % every === 0) renderer.shadowMap.needsUpdate = true; drawn = sc; renderer.render(sc, cam); };
  function step(dt, draw = true) {
    if (playing && !ui.open && !fix.active && (!scene || scene.inWorld)) world.yaw += ((keys.has('KeyQ') ? 1 : 0) - (keys.has('KeyR') ? 1 : 0)) * dt * 2.2;
    me.advance(dt); tell(dt); live.update(dt);
    if (fix.active) { fix.update(dt); if (fix.active && draw) paint(fix.scene, fix.camera); $('#hud').hidden = true; tags.hidden = true; if (!fix.active) $('#hud').hidden = false; return; }
    $('#hud').hidden = !playing; tags.hidden = false; $('#stick').hidden = !touch || !playing; jb.hidden = !touch || !playing || (scene ? !scene.jump : ui.open || world.fly || ['car', 'kart', 'truck'].includes(world.player?.rideId));
    if (scene) { const now = scene; now.update(dt, moves()); if (scene === now && draw) paint(now.scene, now.camera); tags.hidden = !now.chat || !now.inWorld || scene !== now; if (now.inWorld) { steps.street(dt, world, others, false); others.update(dt, !!now.chat); areas.update(dt); if (now.chat) { drawMe(); drawTags(); } } return; }
    if (ui.perkDue && playing && !ui.open && !ui.talking && !busy) ui.perks();
    const stop = ui.open || busy || !playing; const mv = moves(); if (mv.x || mv.y) going = null;
    world.update(dt, mv, stop || holding, playing ? target() : null); steps.street(dt, world, others, !playing || fix.active); others.update(dt, playing); avenue.update(world.t); areas.update(dt);
    if (playing && world.player) {
      drawMe();
      const p = world.player.root.position; near = stop ? null : nearby(); const key = near ? near.key + near.label : null;
      if (key !== nearKey) { nearKey = key; holdT = 0; const box = $('#prompt'); box.hidden = !near; if (near) pb.innerHTML = `<i class="prog"></i><kbd>E</kbd><span>${near.label}</span>`; if (!near) holding = false; }
      if (near && !near.hold && going === near.id && !world.player.target && !ui.talking) { going = null; use(near); }
      if (near?.hold && holding) {
        world.player.target = null; world.player.path = []; world.player.work = 0.12; world.player.face = Math.PI; const was = Math.floor(holdT * 5); holdT += dt / 1.15; pb.querySelector('.prog').style.transform = `scaleX(${Math.min(1, holdT)})`;
        if (Math.floor(holdT * 5) !== was) { sound.play('hammer'); world.burst(V(near.spot.x, 1.4, near.spot.z - 0.9), ['#d9c7a8', '#ffffff', '#a7794c'], 5, { speed: 2.6, up: 3, life: 0.5, size: 0.14 }); }
        if (holdT >= 1) { holdT = 0; const { spot, id } = near; world.burst(V(spot.x, 1.2, spot.z), ['#ffc83d', '#ffffff', '#22c58b'], 22, { up: 7 }); nearKey = null; holding = false; sound.play('perfect'); me.act('fixShop', id).then((r) => { if (r.err) { ui.no(r.err); return; } sound.play('win'); pop(V(spot.x, 2.6, spot.z), r.tip ? `Fixed! +${fmt(r.tip)}` : 'Fixed!', 'gold'); }); }
      } else if (holdT > 0 && near) { holdT = Math.max(0, holdT - dt * 2); const pr = pb.querySelector('.prog'); if (pr) pr.style.transform = `scaleX(${holdT})`; }
    }
    for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i]; o.t -= dt; const q = project(o.pos); if (o.t <= 0 || !q) { o.el.remove(); pops.splice(i, 1); } else o.el.style.transform = `translate(${q[0]}px,${q[1]}px)`; }
    if (draw) { drawTags(); paint(world.scene, world.camera); }
    hudT -= dt; if (playing && hudT <= 0) { ui.clock(); if (dirty) { ui.hud(); dirty = false; } hudT = 0.15; }
  }
  requestAnimationFrame(frame);
  addEventListener('pagehide', () => { if (me.homeT) me.sendHome(); });
  // For testing: add ?dev to the address to reach the game from the browser console.
  if (new URLSearchParams(location.search).has('dev')) window.dev = { goInside, goGarden, areas, setGraphics, info: () => ({ quality, ratio }), me, net, live, others, avenue, world, ui, fix, step, renderer, target, play, jumpTo, scene: () => scene, stats: () => renderer.info.render };
}
boot().catch((e) => { console.error(e); $('#boot').innerHTML = '<p>The game could not start. Please refresh, or try another browser.</p>'; });
