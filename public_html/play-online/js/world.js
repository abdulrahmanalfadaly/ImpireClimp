// The 3D city: streets, light, weather, people, cars, and the lots the player can own.
import * as THREE from 'three';
import { Kit, mats, free } from './kit.js';
import { makeWalker, posePerson, makePlace, makeTower, car, LOOKS, SIZE, SHIRTS } from './models.js';
import { makePlayer, putOn } from './people.js';
import { makeRide } from './rides.js';
import { BIZ, BIZ_ORDER, RIDES } from './data.js';
import { nameOf, colorOf } from './net/company-rules.js';
import { priceText } from './signs.js';
import { makePlace2, makeProject, makePlot, SIZE2, PROJECT_SIZE } from './places2.js';
import { makePet, posePet } from './pets.js';
import { PROJECTS } from './content.js';
import { DOCK } from './net/sea-rules.js';
import { newJump, press, rise, poseJump } from './net/jump.js';
import { ROADS, WALKS, GROUND, BOUNDS, Paths, cut, onRoad } from './net/land.js';

const PI = Math.PI;
const FRONT = -10.5;
const north = (id, x) => ({ x, z: FRONT - SIZE[id][1] / 2, w: SIZE[id][0], d: SIZE[id][1] });
const south = (id, x) => ({ x, z: 14.5, w: SIZE2[id][0], d: SIZE2[id][1] });
const plot = (id, x, z) => ({ x, z, w: PROJECT_SIZE[id][0], d: PROJECT_SIZE[id][1] });
export const LOTS = {
  garage: north('garage', -47), scrap: north('scrap', -31), bank: north('bank', -14.8),
  bikes: north('bikes', 14.8), arcade: north('arcade', 30.4), hotel: north('hotel', 46.4), studio: north('studio', 62.4),
  coffee: { x: 14, z: 14.5, w: 8.4, d: 4 }, // its front is on the side of the street
  tower: { x: 0, z: -30, w: 13, d: 11 },
  style: south('style', -60), auction: south('auction', -47), depot: south('depot', -31), wash: south('wash', 31), site: south('site', 48), pier: { x: 0, z: 33, w: 4.6, d: 1 },
  skate: plot('skate', -40, 27.5), stage: plot('stage', 20, 28), garden: plot('garden', 38, 27.5), light: plot('light', 65, 28.5),
};
// Where you stand to use a place.
export const STAND = {
  garage: [-48.8, -7.6], scrap: [-31, -8.6], bank: [-14.8, -8], bikes: [14.8, -8], arcade: [30.4, -8], hotel: [46.4, -8], studio: [62.4, -7],
  coffee: [14, 18.4], tower: [0, -19.4],
  style: [-60, 18.4], auction: [-47, 18.4], depot: [-31, 18.4], wash: [31, 18.4], site: [48, 18.9], pier: [0, 34.5],
  skate: [-40, 23.6], stage: [20, 24.2], garden: [38, 23.6], light: [61.6, 24.6],
};
// The cafe has a second side: the door on the street, where the townspeople go in. For a player who looks north, its window at the back is the better place.
export const DOORS = { coffee: [14, 11.2] };
export const JOB_PLACES = ['depot', 'wash', 'pier', 'auction', 'site'];
const PLACES_1 = BIZ_ORDER.filter((id) => LOTS[id]); // the companies in Work Town stand in net/work.js
const PLACES_2 = [...JOB_PLACES, 'style'];
const PLOTS = Object.keys(PROJECTS);
// Openings between the park buildings, used to find a way round them.
const GAPS = [-54, -38.5, -22, -7.6, 7, 22.5, 39.4, 56];

const KEYS = [
  [8, '#57b2ff', '#ffe6c4', '#ffeccb', 2.7, 1.25], [12, '#3b9dff', '#c9ecff', '#fff6e6', 3.0, 1.35], [17, '#4f98f2', '#ffdcA6', '#ffd796', 2.8, 1.2],
  [19, '#6a55b8', '#ff9e6d', '#ff945c', 1.9, 0.95], [20.3, '#232a66', '#7c5496', '#8fa4ff', 0.9, 0.8], [22, '#111944', '#343a78', '#8fa4ff', 0.8, 0.72],
].map(([h, a, b, c, i, amb]) => ({ h, a: new THREE.Color(a), b: new THREE.Color(b), c: new THREE.Color(c), i, amb }));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export class World {
  constructor(game, quality) {
    this.g = game;
    this.t = 0;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#cfeaff', 70, 230);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 600);
    this.yaw = 0; this.pitch = 0.37; this.dist = 19; this.focus = V3(-40, 1, -4);
    this.blocks = []; this.rounds = []; this.towers = []; this.walls = []; this.solids = {}; this.pads = [];
    this.lots = {}; this.labels = [];
    this.lights(quality);
    this.sky();
    this.city();
    this.sea();
    this.effects();
    this.traffic();
    this.crowd(quality === 'low' ? 9 : 16);
    this.markers();
    this.refresh(true);
  }

  setQuality(quality) {
    const size = quality === 'low' ? 1024 : 2048; const s = this.sun.shadow; if (s.mapSize.x === size) return;
    s.mapSize.set(size, size); s.map?.dispose(); s.map = null;
  }

  lights(quality) {
    this.sun = new THREE.DirectionalLight('#fff', 3);
    this.sun.castShadow = true;
    const s = this.sun.shadow;
    s.mapSize.set(quality === 'low' ? 1024 : 2048, quality === 'low' ? 1024 : 2048);
    Object.assign(s.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 160 });
    s.bias = -0.0004; s.normalBias = 0.05;
    this.hemi = new THREE.HemisphereLight('#dff1ff', '#d8c3a5', 1.2);
    this.scene.add(this.sun, this.sun.target, this.hemi);
  }

  sky() {
    this.skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: V3(0, 1, 0) }, glow: { value: new THREE.Color() }, night: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,low,sun,glow; uniform float night;
        float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
        void main(){ vec3 n=normalize(d); float y=clamp(n.y,0.,1.); vec3 c=mix(low,top,pow(y,.55));
          float s=max(dot(n,normalize(sun)),0.); c+=glow*(pow(s,600.)*3.+pow(s,14.)*.28);
          vec3 q=floor(n*140.); c+=vec3(step(.9972,h(q))*night*smoothstep(.08,.4,n.y)*(.4+.6*h(q+3.)));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), mat);
    this.scene.add(this.dome);
    this.clouds = new THREE.Group();
    this.cloudMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, opacity: 0.95, fog: false });
    for (let i = 0; i < 9; i++) {
      const k = new Kit();
      for (let j = 0; j < 5; j++) k.ball(4 + Math.random() * 4, '#ffffff', (j - 2) * 5.5, Math.random() * 2, Math.random() * 4, { s: [1.2, 0.6, 0.9], seg: 10, rows: 8 });
      const c = k.build({ shadow: false, materials: { solid: this.cloudMat } });
      c.position.set(-190 + i * 45, 62 + (i % 3) * 13, -170 + (i % 4) * 22);
      this.clouds.add(c);
    }
    this.scene.add(this.clouds);
  }

  city() {
    const k = new Kit();
    const grass = '#7ecb62'; const walk = '#f3ead9'; const road = '#6a7390';
    k.box(334, 1, 176, '#a9d98a', 0, -1.12, -57); k.box(334, 1, 26, grass, 0, -1.03, 18); k.box(334, 1, 12, '#ffe2a6', 0, -1.08, 33); k.box(334, 0.5, 6, '#f3cf8d', 0, -0.95, 40, { r: [0.1, 0, 0] });
    const flat = ([x0, z0, x1, z1], color, top) => k.box(x1 - x0, 0.4, z1 - z0, color, (x0 + x1) / 2, top - 0.4, (z0 + z1) / 2);
    ROADS.forEach((r, i) => cut(r, ROADS.slice(0, i)).forEach((q) => flat(q, road, 0))); WALKS.forEach((r) => flat(r, walk, 0.14)); GROUND.forEach(([r, c]) => flat(r, c, 0.1));
    k.box(61, 1, 5.6, walk, -34.5, -0.86, -7.8); k.box(82, 1, 5.6, walk, 45, -0.86, -7.8);
    k.box(4, 1, 8, walk, -6, -0.86, -14.5); k.box(4, 1, 8, walk, 6, -0.86, -14.5);
    k.box(146, 1, 4, walk, 6, -0.86, 7);
    for (const [x0, z0, x1, z1] of ROADS.slice(2)) { const along = x1 - x0 > z1 - z0; const len = along ? x1 - x0 : z1 - z0; for (let u = 4; u < len - 4; u += 6) { const x = along ? x0 + u : (x0 + x1) / 2; const z = along ? (z0 + z1) / 2 : z0 + u; if (ROADS.filter(([a, b, c, d]) => x > a - 2 && x < c + 2 && z > b - 2 && z < d + 2).length < 2) k.box(along ? 2.4 : 0.22, 0.02, along ? 0.22 : 2.4, '#ffffff', x, 0.005, z); } }
    flat([9.8, 8.8, 18.2, 12.7], walk, 0.12); // in front of the cafe
    // plaza around the fountain
    k.cyl(11, 11, 0.12, '#f0e8da', 0, 0, 18, { seg: 48 }); k.cyl(8.6, 8.6, 0.13, '#e3d6c0', 0, 0, 18, { seg: 48 }); k.box(44, 0.1, 5, '#f0e8da', 0, 0, 18.6);
    for (let i = 0; i < 64; i++) { const x = -148 + i * 5; if (x < 138 && Math.abs(x) > 6 && Math.abs(x + 100) > 6 && Math.abs(x - 88) > 6) k.box(2.4, 0.02, 0.22, '#ffffff', x, 0.005, 0); }
    for (let i = 0; i < 2; i++) k.box(0.22, 0.02, 2, '#ffffff', 0, 0.005, -11 - i * 4);
    for (const x of [-8.4, 8.4]) for (let i = 0; i < 7; i++) k.box(2.6, 0.02, 0.7, '#ffffff', x, 0.006, -4.2 + i * 1.4);
    for (let i = 0; i < 6; i++) k.box(0.7, 0.02, 2.4, '#ffffff', -3.4 + i * 1.36, 0.006, -7.8);
    // fountain
    k.cyl(3.2, 3.4, 0.7, '#ffffff', 0, 0, 18, { seg: 32 }); k.cyl(2.8, 2.8, 0.1, '#4cc3f0', 0, 0.66, 18, { seg: 32, g: 'shiny' }); k.cyl(0.4, 0.6, 1.9, '#ffffff', 0, 0.6, 18); k.cyl(1.3, 0.5, 0.35, '#ffffff', 0, 2.3, 18, { seg: 24 });
    this.rounds.push([0, 18, 3.6]);
    // trees, lamps, benches
    const tree = (x, z, s = 1, c = '#4fb56a') => { k.cyl(0.18 * s, 0.26 * s, 1.7 * s, '#8a5a33', x, 0, z, { seg: 8 }); k.rock(1.35 * s, c, x, 2.5 * s, z, { detail: 1 }); k.rock(0.95 * s, '#66c97c', x + 0.5 * s, 3.4 * s, z + 0.2, { detail: 1 }); this.rounds.push([x, z, 0.5]); };
    const palm = (x, z) => { for (let i = 0; i < 5; i++) k.cyl(0.2, 0.26, 1.05, i % 2 ? '#a87a4a' : '#966a3d', x + i * i * 0.05, i, z, { seg: 8 }); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; k.box(2.6, 0.08, 0.62, i % 2 ? '#3fa35b' : '#55bd72', x + 0.9 + Math.cos(a) * 1.2, 4.75, z - Math.sin(a) * 1.2, { r: [0, a, -0.38] }); } this.rounds.push([x, z, 0.5]); };
    [[-66, 27], [-40.6, 12], [-24.6, 12], [-22.5, 24], [25.5, 21.5], [24.6, 12], [43, 21.5], [42, 12], [55, 21], [66, 12], [-52, 22], [60, 13], // by the park
      [-56, -33], [-44, -32], [-33, -34], [-21, -32], [21, -32], [32, -34], [44, -32], [55, -34], [66, -32], [-60, -14], [74, -14], [77, -28], // behind the shops
      [-146, -32], [-133, -31], [-120, -32], [-110, -31], [-89, -31], [-78, -32], [-133.5, -99], [-106, -88], [-93, -88], [-79, -99], // Homes
      ...Array.from({ length: 24 }, (_, i) => [-148 + i * 12.6, -108 - ((i * 5) % 3) * 3])].forEach(([x, z], i) => tree(x, z, 1 + (i % 3) * 0.18, i % 2 ? '#4fb56a' : '#3fa35b'));
    [[-54, 30], [-23, 31], [27.5, 31.5], [55, 30], [-69, 30]].forEach(([x, z]) => palm(x, z));
    this.lamps = [];
    for (const [x, z] of [[-58, 8.4], [-38, 8.4], [-22, 8.4], [22, 8.4], [38, 8.4], [54, 8.4], [68, 8.4], [-50, -5.7], [-20.4, -5.7], [24.6, -5.7], [41.2, -5.7], [56.8, -5.7], [-9, -23.6], [9, -23.6], [-39.7, -28.4], [38.4, -28.4], [-9, 24], [9, 24]]) {
      k.cyl(0.09, 0.14, 4.2, '#2b3558', x, 0, z, { seg: 8 }); k.box(0.5, 0.6, 0.5, '#2b3558', x, 4.2, z, { round: 0.1 }); k.ball(0.27, '#fff0c2', x, 4.45, z, { g: 'neon', seg: 10, rows: 8 }); this.lamps.push([x, z]); this.rounds.push([x, z, 0.3]);
    }
    for (const [x, z] of [[-6, 24.5], [6, 24.5], [-32, 10.2], [32, 10.2], [50, 10.2]]) { k.box(2.4, 0.14, 0.7, '#c98a4e', x, 0.5, z, { round: 0.05 }); k.box(2.4, 0.6, 0.12, '#c98a4e', x, 0.75, z + 0.35, { r: [0.15, 0, 0] }); for (const s of [-0.9, 0.9]) k.box(0.14, 0.5, 0.6, '#2b3558', x + s, 0, z); }
    for (const [x, c] of [[-29, '#ff5d47'], [-12, '#2e9bff'], [9, '#ffc02e'], [48, '#22c58b']]) { k.cyl(0.06, 0.06, 2.4, '#ffffff', x, 0, 32); for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(1.9, 0.7, 1, 1, false, (i / 8) * PI * 2, PI / 4), i % 2 ? '#ffffff' : c, { p: [x, 2.6, 32] }); k.box(0.9, 0.08, 2, c, x + 1.6, 0.05, 32); }
    // the skyline far behind the city, where nobody can walk
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const far = ['#8fa8d6', '#7f98c9', '#9db3dc'];
    for (let i = 0; i < 46; i++) { const x = -190 + i * 8.6 + rnd() * 4; const h = 18 + rnd() * 34 + (Math.abs(x) < 60 ? 10 : 0); const z = -152 - rnd() * 44; const w = 7 + rnd() * 5; k.box(w, h, 8, far[i % 3], x, 0, z); for (let y = 4; y < h - 2; y += 4.4) k.box(w * 0.74, 1.1, 0.1, '#ffffff', x, y, z + 4.05, { g: rnd() < 0.5 ? 'winA' : 'winB' }); if (i % 5 === 0) k.cyl(0.1, 0.4, 9, far[0], x, h, z, { seg: 6 }); }
    this.static = k.build();
    this.scene.add(this.static);
    this.water = [];
    for (let i = 0; i < 18; i++) this.water.push({ a: (i / 18) * PI * 2, o: Math.random() });

    // lamp glow, only seen at night
    const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'); const gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(0.35, 'rgba(255,196,110,.42)'); gr.addColorStop(1, 'rgba(255,180,90,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    this.glowMat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
    this.haloMat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
    const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 9).rotateX(-PI / 2), this.glowMat, this.lamps.length);
    this.lamps.forEach(([x, z], i) => { pools.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.19, z)); const sp = new THREE.Sprite(this.haloMat); sp.position.set(x, 4.5, z); sp.scale.setScalar(3.2); this.scene.add(sp); });
    pools.frustumCulled = false;
    this.scene.add(pools);

    // Every building is solid by itself, so you can walk through all the gaps between them.
    for (const id of ['garage', 'scrap', 'bank', ...PLACES_1, 'tower', ...PLACES_2.filter((x) => x !== 'pier')]) { const l = LOTS[id]; this.blocks.push([l.x - l.w / 2, l.z + l.d / 2, l.x + l.w / 2, l.z - l.d / 2]); }
  }

  sea() {
    const geo = new THREE.PlaneGeometry(420, 200, 70, 34).rotateX(-PI / 2);
    this.seaMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#28b3dc', roughness: 0.25, metalness: 0.1, flatShading: true }));
    this.seaMesh.position.set(0, -0.75, 139);
    this.scene.add(this.seaMesh);
    const b = new Kit(); b.box(1.5, 0.5, 4, '#ffffff', 0, 0, 0, { round: 0.2 }); b.box(0.12, 5, 0.12, '#8a5a33', 0, 0.4, 0); b.add(new THREE.ConeGeometry(1.7, 4, 3), '#ff5d47', { p: [0, 3, 0.7], s: [0.1, 1, 1] });
    this.boat = b.build({ shadow: false });
    this.boat.position.set(-60, -0.6, 73);
    this.boat.rotation.y = PI / 2;
    this.scene.add(this.boat);
  }

  effects() {
    const N = 420;
    this.fx = { n: N, i: 0, p: [], mesh: new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), N) };
    this.fx.mesh.frustumCulled = false;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < N; i++) { this.fx.p.push({ life: 0 }); this.fx.mesh.setMatrixAt(i, zero); this.fx.mesh.setColorAt(i, new THREE.Color('#fff')); }
    this.scene.add(this.fx.mesh);
    const drops = 700; const pos = new Float32Array(drops * 6);
    this.rainSeeds = Array.from({ length: drops }, () => [Math.random() * 50 - 25, Math.random() * 24, Math.random() * 46 - 28]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#d4e8ff', transparent: true, opacity: 0.5 }));
    this.rain.frustumCulled = false; this.rain.visible = false;
    this.scene.add(this.rain);
  }
  burst(pos, colors, n = 16, { speed = 5, size = 0.16, life = 1, up = 5, gravity = 13, to = null } = {}) {
    const f = this.fx;
    for (let j = 0; j < n; j++) {
      const i = f.i = (f.i + 1) % f.n; const a = Math.random() * PI * 2; const r = Math.random() * speed;
      f.p[i] = { x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * r, vy: up * (0.5 + Math.random() * 0.7), vz: Math.sin(a) * r, life: life * (0.7 + Math.random() * 0.5), max: life, size: size * (0.7 + Math.random() * 0.7), g: gravity, to, rx: Math.random() * 6, d: j * 0.02 };
      f.mesh.setColorAt(i, new THREE.Color(colors[j % colors.length]));
    }
    f.mesh.instanceColor.needsUpdate = true;
  }
  confetti(pos) { this.burst(pos, ['#ff5d47', '#ffc83d', '#22c58b', '#2e9bff', '#ff7eb6', '#ffffff'], 90, { speed: 8, up: 12, life: 2.2, gravity: 9, size: 0.24 }); }

  traffic() {
    this.cars = [];
    [['#ffc02e', 1], ['#2e9bff', -1], ['#ffffff', 1], ['#ff7eb6', -1], ['#22c58b', 1], ['#8b5cf6', -1], ['#ff8a4c', 1]].forEach(([c, dir], i) => {
      const k = new Kit(); car(k, c);
      if (i === 0) k.box(0.8, 0.25, 0.35, '#1b2747', 0, 1.46, -0.15, { round: 0.06 });
      const m = k.build(); m.position.set(-140 + i * 44, 0, dir * 2.5); m.rotation.y = dir * (PI / 2);
      this.scene.add(m); this.cars.push({ m, dir, v: 8 + i * 0.7, s: 0 });
    });
  }

  crowd(n) {
    this.people = [];
    for (let i = 0; i < n; i++) {
      const look = i < 8 ? LOOKS[i] : { ...LOOKS[(i * 3) % 8], shirt: SHIRTS[i % 6], skin: (i * 2) % 5 };
      const m = makeWalker(look); m.scale.setScalar(0.94 + (i % 4) * 0.05);
      const p = { m, path: [], wait: Math.random() * 3, t: Math.random() * 9, v: 2 + Math.random() * 0.8, shop: null };
      m.position.set(-50 + Math.random() * 110, 0.14, Math.random() < 0.5 ? -8 : 7);
      this.scene.add(m); this.people.push(p);
    }
  }
  sendPerson(p) {
    const open = PLACES_1.filter((id) => this.g.s.biz[id]?.open);
    const wet = this.g.s.weather === 'rain';
    let to;
    p.shop = null;
    if (open.length && Math.random() < 0.62) { p.shop = open[Math.floor(Math.random() * open.length)]; const [x, z] = DOORS[p.shop] || STAND[p.shop]; to = [x + (Math.random() - 0.5) * 5, z - 0.8]; if (z < 0) to[1] = -9; } else {
      const r = Math.random(); const done = this.g.s.projects; if (done.length && r < 0.3 && !wet) { const [x, z] = STAND[done[Math.floor(Math.random() * done.length)]]; const g = GAPS.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)); const px = p.m.position; if (px.z > 10) { p.wait = 0.5; const back = GAPS.reduce((a, b) => (Math.abs(b - px.x) < Math.abs(a - px.x) ? b : a)); p.path = [[back, Math.max(19.6, px.z)], [back, 7]]; return; } p.path = [[px.x, px.z < 0 ? -6.8 : 7], [g, px.z < 0 ? -6.8 : 7], [g, 19.6], [x + (Math.random() - 0.5) * 4, z]]; return; } to = r < 0.3 && !wet ? [(Math.random() < 0.5 ? -1 : 1) * (5.2 + Math.random() * 3), 20 + Math.random() * 3] : r < 0.65 ? [-52 + Math.random() * 118, -8.6 + Math.random() * 2] : [-52 + Math.random() * 118, 6.4 + Math.random()];
    }
    const { x, z } = p.m.position; const side = (v) => (v < 0 ? -1 : 1); p.path = [];
    const lane = (s) => (s < 0 ? -6.8 : 7);
    if (side(z) !== side(to[1])) { const cx = Math.abs(x + 8.4) < Math.abs(x - 8.4) ? -8.4 : 8.4; p.path.push([x, lane(z)], [cx, lane(z)], [cx, lane(to[1])]); } else if (Math.abs(z - lane(z)) > 1.5 || Math.abs(to[0] - x) > 8) p.path.push([x, lane(z)]);
    p.path.push([to[0], lane(to[1])], to);
  }

  markers() {
    const k = new Kit();
    for (const s of [-1, 1]) k.box(0.95, 0.34, 0.34, '#ffc83d', s * 0.36, 0, 0, { r: [0, 0, s * 0.72], round: 0.08 });
    this.beacon = k.build({ shadow: false }); this.beacon.scale.setScalar(1.35); this.scene.add(this.beacon);
    this.beacon.children[0].material = new THREE.MeshBasicMaterial({ vertexColors: true });
    const a = new Kit(); for (const s of [-1, 1]) a.box(0.17, 0.05, 0.62, '#ffc83d', s * 0.19, 0, 0, { r: [0, s * -0.72, 0] });
    this.arrow = a.build({ shadow: false }); this.arrow.children[0].material = this.beacon.children[0].material; this.scene.add(this.arrow);
    this.ringMat = new THREE.MeshBasicMaterial({ color: '#ffc83d', transparent: true, opacity: 0.9, depthWrite: false });
    this.rings = Array.from({ length: 10 }, () => {
      const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 28).rotateX(-PI / 2), this.ringMat); r.position.y = 0.2;
      const w = new Kit(); w.box(0.16, 0.8, 0.12, '#ffffff', 0, 0, 0, { round: 0.04 }); w.torus(0.2, 0.08, '#ffffff', 0, 0.95, 0, { arc: PI * 1.5, r: [0, 0, -PI * 0.25], seg: 14 });
      const tool = w.build({ shadow: false }); tool.position.y = 1.1; tool.rotation.z = 0.5; tool.children[0].material = this.beacon.children[0].material;
      g.add(r, tool); g.userData.tool = tool; g.visible = false; this.scene.add(g); return g;
    });
    this.dest = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.45, 24).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false })); this.dest.position.y = 0.2; this.dest.visible = false; this.scene.add(this.dest);
  }

  setPlayer(look, keep = false) {
    const at = keep && this.player ? this.player.root.position.clone() : null;
    if (this.player) free(this.player.root);
    const root = new THREE.Group(); const person = makePlayer({ ...look, shoes: this.g.s.gold ? '#ffc83d' : look.shoes || '#ffffff', extras: Object.values(this.g.s.wear) }, true);
    root.add(person); this.scene.add(root);
    root.position.set(-42 + (Math.random() - 0.5) * 7, 0.14, -5.6 + Math.random() * 0.9); // not everyone on the same spot
    if (at) root.position.copy(at);
    this.player = { root, person, v: V3(0, 0, 0), face: 0, air: this.player?.air ?? null /* how high your feet are, while you are not on the ground */, target: null, path: [], work: 0, ride: null, rideId: null, jump: newJump() };
    this.setRide();
    this.setPet();
  }
  setPet() {
    const id = this.g.s.pet;
    if (this.pet?.id === id) return;
    if (this.pet) free(this.pet.m);
    this.pet = null;
    if (!id || !this.player) return;
    const m = makePet(id); const p = this.player.root.position; m.position.set(p.x - 1.2, 0.14, p.z + 0.8); this.scene.add(m); this.pet = { id, m, v: 0 };
  }
  updatePet(dt) {
    const q = this.pet; if (!q || !this.player) return; const p = this.player.root.position; const m = q.m.position; const f = this.player.face;
    const gx = p.x - Math.sin(f) * 1.5 + Math.cos(f) * 0.7; const gz = p.z - Math.cos(f) * 1.5 - Math.sin(f) * 0.7; const dx = gx - m.x; const dz = gz - m.z; const d = Math.hypot(dx, dz); if (d > 26) { m.set(gx, p.y, gz); return; }
    const go = d > (q.v > 0.5 ? 0.25 : 1.1) ? Math.min(20, d * 4.2) : 0; q.v += (go - q.v) * Math.min(1, dt * 9); if (d > 0.05) { m.x += (dx / d) * Math.min(d, q.v * dt); m.z += (dz / d) * Math.min(d, q.v * dt); }
    m.y += (p.y - m.y) * Math.min(1, dt * 12); const want = q.v > 0.5 ? Math.atan2(dx, dz) : Math.atan2(p.x - m.x, p.z - m.z); let a = want - q.m.rotation.y; while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; q.m.rotation.y += a * Math.min(1, dt * 8); posePet(q.m, this.t, q.v);
  }
  // Things you cannot walk through and that the camera looks over, by the area they belong to. Setting an area again replaces its old ones.
  // A block is [x0, z1, x1, z0], a wall is [x0, height, z0, x1, z1], and a pad is a place with its own ground: { x0, z0, x1, z1, y(t) }.
  solid(area, { blocks = [], walls = [], rounds = [], pads = [] }) { this.solids[area] = { blocks, walls, rounds, pads }; const all = Object.values(this.solids); this.more = { blocks: all.flatMap((a) => a.blocks), walls: all.flatMap((a) => a.walls), rounds: all.flatMap((a) => a.rounds) }; this.pads = all.flatMap((a) => a.pads); this.paths = null; }
  // How high the ground is.
  groundY(x, z) { if (this.isSea?.(x, z)) return -0.62 + Math.sin(this.t * 1.7 + x * 0.3) * 0.06; for (const p of this.pads) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) return p.y(this.t); return onRoad(x, z) ? 0 : 0.14; }
  // Corner points for walking somewhere without bumping into anything.
  route(x, z, from = this.player.root.position) {
    const out = []; let { x: cx, z: cz } = from; const isle = (a, b) => Math.hypot(a + 52, b - 100) < 24; if (isle(cx, cz)) return isle(x, z) ? [V3(x, 0, z)] : []; const dock = (a, b) => b > 33 && Math.abs(a - DOCK.x) < 8; if (dock(cx, cz) || dock(x, z)) { const to = V3(Math.max(DOCK.x - 1.4, Math.min(DOCK.x + 1.4, x)), 0, z); if (dock(cx, cz) && dock(x, z)) return [to]; if (dock(cx, cz)) return [V3(DOCK.x, 0, 30.4), ...this.route.call(this, x, z, { x: DOCK.x, z: 30.4 })]; return [...this.route(DOCK.x, 30.4, from), to]; } if (isle(x, z)) return this.route(DOCK.x, 30.4, from); const pier = (v) => v > 33; if (pier(cz) && pier(z)) return [V3(x, 0, z)]; if (pier(cz)) { out.push(V3(0, 0, 31)); cx = 0; cz = 31; } const [tx, tz] = pier(z) ? [0, 31] : [x, z];
    this.paths ||= new Paths([...this.blocks, ...(this.more?.blocks || [])], [...this.rounds, ...(this.more?.rounds || [])]); for (const [a, b] of this.paths.find(cx, cz, tx, tz)) out.push(V3(a, 0, b)); if (pier(z)) out.push(V3(0, 0, 32), V3(x, 0, z)); return out;
  }
  walkTo(x, z) { const p = this.player; if (this.afloat) { const to = V3(x, 0, z); this.afloat(to); p.path = []; p.target = to; return; } /* a boat goes straight there, not over the dock */ p.path = this.route(x, z); p.target = p.path.shift() || null; }
  // `foot` is a speed for a game that everybody plays on foot, whatever they own.
  pace() { if (this.foot) return this.foot / 6.6; if (typeof this.loan === 'string') return RIDES[this.loan].speed * (this.boostT > 0 ? 1.5 : 1); const s = this.g.s; const own = s.ride ? RIDES[s.ride].speed : 1; return (this.loan ? Math.max(RIDES.board.speed, own) : own) * (this.g.has('legs') ? 1.15 : 1) * (this.boostT > 0 ? 1.55 : 1); }
  setRide() {
    const p = this.player; const id = this.foot ? null : typeof this.loan === 'string' ? this.loan : this.g.s.ride || (this.loan ? 'board' : null);
    const paint = id === 'truck' ? this.g.s.truck : null; const key = paint ? `${paint.name}/${paint.color}/${paint.food}` : null; if (!p || (p.rideId === id && p.paint === key)) return;
    if (p.ride) free(p.ride);
    p.rideId = id; p.paint = key; p.ride = id ? makeRide(id, paint, true) : null; putOn(p.person, id); if (p.ride) p.root.add(p.ride);
  }

  // Rebuilds only the places whose look has changed.
  refresh(first) {
    const s = this.g.s;
    const want = { garage: '1', scrap: '1', bank: '1', tower: `${s.floors}` };
    for (const id of PLACES_2) want[id] = '1';
    for (const id of PLOTS) want[id] = s.projects.includes(id) ? 'built' : this.g.projectsOpen() ? 'plot' : 'none';
    for (const id of PLACES_1) { const b = s.biz[id]; want[id] = b ? JSON.stringify([b.level, b.open, b.name, b.color, b.open ? 0 : BIZ[id].cost]) : 'x'; }
    for (const id in want) {
      const old = this.lots[id];
      if (old?.sig === want[id]) continue;
      if (old) { free(old.obj); delete this.lots[id]; }
      const b = s.biz[id];
      if (want[id] === 'none') continue;
      const obj = id === 'tower' ? makeTower(s.floors) : PLOTS.includes(id) ? (want[id] === 'built' ? makeProject(id) : makePlot(PROJECTS[id].name)) : PLACES_2.includes(id) ? makePlace2(id) : makePlace(id, PLACES_1.includes(id) ? { level: b?.level || 1, name: nameOf(id, b), color: colorOf(id, b), sale: b?.open ? null : priceText(BIZ[id].cost) } : {});
      obj.position.set(LOTS[id].x, 0.14, LOTS[id].z);
      this.scene.add(obj);
      this.lots[id] = { sig: want[id], obj, pop: first ? 0 : 1 };
    }
    this.blocks = this.blocks.filter((b) => !b.plot); for (const id of s.projects) { const l = LOTS[id]; this.blocks.push(Object.assign([l.x - l.w / 2, l.z + l.d / 2, l.x + l.w / 2, l.z - l.d / 2], { plot: true })); } this.paths = null;
    this.walls = [...this.towers]; const H = { garage: 5, scrap: 2.4, bank: 8, coffee: 3.3, bikes: 6, arcade: 7.6, hotel: 14, studio: 16, tower: 1 + s.floors * 2.7, depot: 3.2, wash: 3.3, auction: 3.3, site: 2.2, style: 3.3 };
    for (const id in H) { const l = LOTS[id]; this.walls.push([l.x - l.w / 2, H[id], l.z - l.d / 2, l.x + l.w / 2, l.z + l.d / 2]); }
  }

  fixSpots() {
    const out = [];
    for (const id of PLACES_1) {
      const b = this.g.s.biz[id]; if (!b?.open || !b.broken) continue; const l = LOTS[id]; const z = l.z + l.d / 2 + (l.w > 9 ? 2.2 : 1.5);
      out.push({ id, x: l.x + l.w * 0.28, z });
    }
    return [...out, ...(this.moreSpots?.() || [])];
  }

  collide(p, r = 0.45) {
    if (this.afloat) { this.afloat(p); return; }
    for (const list of [this.blocks, this.more?.blocks || []]) for (const [x0, z0, x1, z1] of list) {
      if (p.x > x0 - r && p.x < x1 + r && p.z < z0 + r && p.z > z1 - r) {
        const d = [p.x - (x0 - r), x1 + r - p.x, z0 + r - p.z, p.z - (z1 - r)]; const m = Math.min(...d);
        if (m === d[0]) p.x = x0 - r; else if (m === d[1]) p.x = x1 + r; else if (m === d[2]) p.z = z0 + r; else p.z = z1 - r;
      }
    }
    for (const list of [this.rounds, this.more?.rounds || []]) for (const [x, z, rr] of list) { const dx = p.x - x; const dz = p.z - z; const d = Math.hypot(dx, dz); if (d < rr + r && d > 0.001) { p.x = x + (dx / d) * (rr + r); p.z = z + (dz / d) * (rr + r); } }
    p.x = Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, p.x)); p.z = Math.max(BOUNDS.z0, p.z);
    // The pier is the only way past the beach.
    if (p.z > BOUNDS.z1 && !this.shore?.(p)) { if (p.z > 33.6 || Math.abs(p.x) < 1.6) { p.x = Math.max(-1.6, Math.min(1.6, p.x)); p.z = Math.min(48.8, p.z); } else p.z = BOUNDS.z1; }
  }

  light(hour, dt) {
    let i = 0; while (i < KEYS.length - 2 && hour > KEYS[i + 1].h) i++;
    const a = KEYS[i]; const b = KEYS[i + 1]; const u = Math.min(1, Math.max(0, (hour - a.h) / (b.h - a.h)));
    const w = this.g.s.weather; const goal = w === 'rain' ? 0.75 : w === 'cloudy' ? 0.38 : 0;
    this.grey = this.grey === undefined ? goal : this.grey + (goal - this.grey) * Math.min(1, dt);
    const night = smooth(18.3, 20.2, hour); this.night = night;
    const grey = new THREE.Color('#9fb0c4').multiplyScalar(1 - night * 0.8);
    const top = a.a.clone().lerp(b.a, u).lerp(grey, this.grey * 0.8); const low = a.b.clone().lerp(b.b, u).lerp(grey, this.grey * 0.7);
    this.skyU.top.value.copy(top); this.skyU.low.value.copy(low); this.skyU.night.value = night * (1 - this.grey);
    this.scene.fog.color.copy(low); this.scene.fog.near = 70 - this.grey * 25;
    this.sun.color.copy(a.c).lerp(b.c, u); this.sun.intensity = (a.i + (b.i - a.i) * u) * (1 - this.grey * 0.62);
    this.skyU.glow.value.copy(this.sun.color).multiplyScalar((1 - this.grey) * (1 - night * 0.8));
    this.hemi.intensity = (a.amb + (b.amb - a.amb) * u) * 1.45 * (1 + this.grey * 0.25); this.hemi.color.copy(low).lerp(new THREE.Color('#ffffff'), 0.55);
    // The sun swings from east to west and stays in front of the shops, so they are always lit.
    const ang = ((hour - 6) / 14) * PI; const dir = V3(Math.cos(ang) * 0.95, 0.55 + Math.sin(ang) * 0.6, 0.62).normalize();
    this.sun.position.copy(this.focus).addScaledVector(dir, 70); this.sun.target.position.copy(this.focus);
    this.skyU.sun.value.set(dir.x, Math.max(0.12, dir.y * 0.6), -0.7);
    mats.winA.emissiveIntensity = night * 1.5; mats.winB.emissiveIntensity = night * 0.12;
    this.glowMat.opacity = night * 0.5; this.haloMat.opacity = night * 0.8; this.glowMat.visible = this.haloMat.visible = night > 0; // by day there is nothing to draw
    this.cloudMat.color.copy(low).lerp(new THREE.Color('#ffffff'), 0.6 - night * 0.45);
    this.cloudMat.emissive.copy(this.cloudMat.color).multiplyScalar(0.25);
    this.seaMesh.material.color.set('#28b3dc').lerp(new THREE.Color('#1b2f66'), night * 0.8).lerp(grey, this.grey * 0.4);
  }

  update(dt, move, frozen, target) {
    this.t += dt;
    const t = this.t; const s = this.g.s;
    // During a city party it is evening for a while, whatever the clock says.
    this.eve = Math.max(0, Math.min(1, (this.eve || 0) + (this.late ? dt : -dt) / 3)); const h = s.minute / 60; this.light(h + Math.max(0, 20.6 - h) * smooth(0, 1, this.eve), dt);
    this.movePlayer(dt, move, frozen);
    this.clouds.children.forEach((c, i) => { c.position.x += dt * (0.8 + (i % 3) * 0.3); if (c.position.x > 210) c.position.x = -210; });
    this.boat.position.x += dt * 1.6; if (this.boat.position.x > 120) this.boat.position.x = -120; this.boat.position.y = -0.6 + Math.sin(t * 1.4) * 0.15; this.boat.rotation.z = Math.sin(t * 1.1) * 0.06;
    const sp = this.seaMesh.geometry.attributes.position;
    if ((this.seaTick = !this.seaTick)) { for (let i = 0; i < sp.count; i++) { const x = sp.getX(i); const z = sp.getZ(i); sp.setY(i, Math.sin(x * 0.18 + t * 1.2) * 0.22 + Math.cos(z * 0.3 + t * 0.9 + x * 0.05) * 0.2); } sp.needsUpdate = true; this.seaMesh.geometry.computeVertexNormals(); }
    if (Math.random() < dt * 26) this.burst(V3(0, 2.7, 18), ['#bfeaff', '#ffffff'], 1, { speed: 1.7, up: 3.4, size: 0.13, life: 0.9, gravity: 9 });
    this.updateCars(dt); this.updatePeople(dt); this.updatePet(dt); this.updateFx(dt);
    for (const id in this.lots) { const l = this.lots[id]; if (l.pop > 0) { l.pop = Math.max(0, l.pop - dt * 2); const e = l.pop; const q = Math.sin(e * PI * 3) * e * 0.09; l.obj.scale.set(1 - q, 1 + q * 1.4, 1 - q); } }

    const spots = this.fixSpots();
    this.rings.forEach((r, i) => { const f = spots[i]; r.visible = !!f; if (f) { r.position.set(f.x, 0, f.z); r.scale.setScalar(1 + Math.sin(t * 4 + i) * 0.06); r.userData.tool.rotation.y = t * 2; } });
    this.ringMat.color.set(spots.length && Math.sin(t * 6) > 0 ? '#ff5d47' : '#ffc83d');
    const pp = this.player?.root.position;
    this.beacon.visible = !!target; this.arrow.visible = false;
    if (target && pp) {
      this.beacon.position.set(target.x, (target.h || 3.4) + Math.sin(t * 3) * 0.25, target.z); this.beacon.rotation.set(PI, t * 1.6, 0);
      const d = Math.hypot(target.x - pp.x, target.z - pp.z);
      if (d > 6) { const a = Math.atan2(target.x - pp.x, target.z - pp.z); this.arrow.visible = true; this.arrow.position.set(pp.x + Math.sin(a) * 1.35, 0.24, pp.z + Math.cos(a) * 1.35); this.arrow.rotation.y = a; this.arrow.scale.setScalar(1 + Math.sin(t * 5) * 0.08); }
    }
    this.updateCamera(dt);
  }

  movePlayer(dt, move, frozen) {
    const p = this.player; if (!p) return; if (this.fly) { this.fly(dt, move); return; } // something that moves you in its own way, such as a glider
    const pos = p.root.position; const max = 6.6 * this.pace(); this.boostT = Math.max(0, (this.boostT || 0) - dt);
    let dx = 0; let dz = 0;
    if (!frozen && (move.x || move.y)) {
      const c = Math.cos(this.yaw); const s = Math.sin(this.yaw);
      // yaw 0 looks north (-z): pushing up (y = 1) walks away from the camera
      dx = move.x * c - move.y * s; dz = -move.x * s - move.y * c; p.target = null; p.path = [];
    } else if (!frozen && p.target) {
      dx = p.target.x - pos.x; dz = p.target.z - pos.z; const d = Math.hypot(dx, dz);
      if (d < (p.path.length ? 1 : 0.35)) { p.target = p.path.shift() || null; if (!p.target) dx = dz = 0; } else { const q = p.path.length ? 1 : Math.min(1, d / 1.2); dx = (dx / d) * q; dz = (dz / d) * q; }
    }
    const len = Math.hypot(dx, dz); if (len > 1) { dx /= len; dz /= len; }
    const seat = p.rideId === 'car' || p.rideId === 'kart' || p.rideId === 'truck' || !!this.sitting; const acc = Math.min(1, dt * (seat && !p.target ? 4 : 11));
    p.v.x += (dx * max - p.v.x) * acc; p.v.z += (dz * max - p.v.z) * acc;
    const bx = pos.x; const bz = pos.z;
    pos.x += p.v.x * dt; pos.z += p.v.z * dt; this.collide(pos, p.rideId === 'truck' ? 1.6 : p.rideId === 'car' ? 1.1 : seat ? 0.8 : 0.45);
    const moved = Math.hypot(pos.x - bx, pos.z - bz) / Math.max(dt, 0.001);
    if (p.target && !frozen && moved < 0.4) { p.stuck = (p.stuck || 0) + dt; if (p.stuck > 0.35) { p.target = p.path.shift() || null; p.stuck = 0; } } else p.stuck = 0;
    const speed = Math.hypot(p.v.x, p.v.z);
    if (speed > 0.4) { const want = Math.atan2(p.v.x, p.v.z); let d = want - p.face; while (d > PI) d -= PI * 2; while (d < -PI) d += PI * 2; p.face += d * Math.min(1, dt * 12); }
    p.root.rotation.y = p.face; p.speed = speed;
    this.upDown(dt);
    posePerson(p.person, this.t, speed, p.work > 0 ? 'work' : this.standing ? 'walk' : seat ? 'sit' : p.rideId ? 'ride' : 'walk'); if (p.jump.up && !seat && !p.rideId) poseJump(p.person, p.jump.vy);
    p.work = Math.max(0, p.work - dt);
    this.dest.visible = !!p.target; if (p.target) this.dest.position.set(p.target.x, 0.2, p.target.z);
  }

  // ---- jumping ----
  // Not in a car or a boat, not while you hold on to something, and not while something else moves you.
  jump() { const p = this.player; if (!p || this.fly || this.afloat || this.sitting || p.rideId === 'car' || p.rideId === 'kart' || p.rideId === 'truck' || p.work > 0) return; press(p.jump); }
  // In the city there is only the ground to land on. A game can put its own `stand(pos, y)` in here, with things in the air to stand on.
  upDown(dt) {
    const p = this.player; const pos = p.root.position; const j = p.jump; const ground = () => ({ y: this.groundY(pos.x, pos.z) }); j.y = pos.y;
    if (!this.stand && (this.afloat || this.sitting)) { Object.assign(j, newJump()); pos.y += (ground().y - pos.y) * Math.min(1, dt * 14); p.air = null; return; }
    const what = rise(j, dt, this.stand ? (y) => this.stand(pos, y) : ground); pos.y = j.y; p.air = j.up || this.stand ? pos.y : null; if (what) this.onJump?.(what, pos);
  }

  updateCamera(dt) {
    const p = this.player; const c = this.camera;
    if (this.cine) { this.cine(dt); c.updateMatrixWorld(); return; }
    if (p) { const g = V3(p.root.position.x + p.v.x * 0.22, 1.6 + (this.high || 0), p.root.position.z + p.v.z * 0.16); this.focus.lerp(g, Math.min(1, dt * 6)); }
    // You can look all the way round. When a building is in the way the camera climbs to see over it, and moves closer if that is not enough.
    const spot = (pitch) => { const r = Math.cos(pitch) * this.dist; return V3(this.focus.x + Math.sin(this.yaw) * r, this.focus.y + Math.sin(pitch) * this.dist, this.focus.z + Math.cos(this.yaw) * r); };
    let want = this.pitch; let open = this.clearView(spot(want)); while (open < 1 && want < 1.25) { want = Math.min(1.25, want + 0.08); open = this.clearView(spot(want)); }
    const ease = (from, to, k) => (from === undefined || this.snap ? to : from + (to - from) * Math.min(1, dt * k)); this.tilt = ease(this.tilt, want, 7); this.near = ease(this.near, open, 5);
    const goal = spot(this.tilt); const reach = Math.min(this.near, this.tilt > want - 0.04 ? this.clearView(goal) : 1); goal.sub(this.focus).multiplyScalar(reach).add(this.focus);
    c.position.lerp(goal, this.snap ? 1 : Math.min(1, dt * 9)); this.snap = false; const lift = (this.lift ?? 2.4) * reach * Math.max(0.2, Math.min(1, 1.6 - this.tilt)); c.lookAt(this.focus.x, this.focus.y + lift, this.focus.z);
    c.updateMatrixWorld(); // names and signs are placed before the next drawing, and would otherwise use the view of the one before
  }

  // How far towards `goal` the view stays open, from 0.16 to 1.
  clearView(goal) {
    const f = this.focus; const d = goal.clone().sub(f); let best = 1; const pad = 0.5;
    for (const list of [this.walls, this.more?.walls || []]) for (const [x0, y1, z0, x1, z1] of list) {
      if ((x0 > f.x + 32 || x1 < f.x - 32 || z0 > f.z + 32 || z1 < f.z - 32)) continue;
      if (f.x > x0 - pad && f.x < x1 + pad && f.z > z0 - pad && f.z < z1 + pad) continue;
      let a = 0; let b = 1; const cut = (o, v, lo, hi) => { if (Math.abs(v) < 1e-6) { if (o < lo || o > hi) b = -1; return; } let p = (lo - o) / v; let q = (hi - o) / v; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); };
      cut(f.x, d.x, x0 - pad, x1 + pad); cut(f.y, d.y, -1, y1 + pad); cut(f.z, d.z, z0 - pad, z1 + pad); if (a <= b && a < best) best = a;
    }
    return Math.max(0.16, best);
  }

  updateCars(dt) {
    const pp = this.player?.root.position;
    for (const c of this.cars) {
      const m = c.m.position; let go = c.v;
      const block = (x, z, r = 1.9) => Math.abs(z - m.z) < r && (x - m.x) * c.dir > 0 && (x - m.x) * c.dir < 7;
      if (pp && block(pp.x, pp.z)) go = 0;
      for (const o of this.cars) if (o !== c && block(o.m.position.x, o.m.position.z)) go = (o.m.position.x - m.x) * c.dir < 5.6 ? 0 : Math.min(go, o.s);
      for (const q of this.people) if (block(q.m.position.x, q.m.position.z, 1.7)) go = 0;
      c.s += (go - c.s) * Math.min(1, dt * 4); m.x += c.s * c.dir * dt;
      const end = c.dir > 0 ? 152 : 164; const back = c.dir > 0 ? -162 : 150; if (m.x * c.dir > end && !this.cars.some((o) => o !== c && o.dir === c.dir && Math.abs(o.m.position.x - back) < 10)) m.x = back;
    }
  }

  updatePeople(dt) {
    for (const p of this.people) {
      p.t += dt; let v = 0; const m = p.m.position;
      if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0) this.sendPerson(p); } else if (p.path.length) {
        const [x, z] = p.path[0]; const dx = x - m.x; const dz = z - m.z; const d = Math.hypot(dx, dz);
        if (d < 0.25) { p.path.shift(); if (!p.path.length) { p.wait = 1.6 + Math.random() * 3; if (p.shop) { p.m.rotation.y = DOORS[p.shop] ? 0 : PI; this.onVisit?.(p.shop, m); } } } else {
          v = p.v; m.x += (dx / d) * v * dt; m.z += (dz / d) * v * dt;
          const a = Math.atan2(dx, dz); let q = a - p.m.rotation.y; while (q > PI) q -= PI * 2; while (q < -PI) q += PI * 2; p.m.rotation.y += q * Math.min(1, dt * 8);
        }
      } else p.wait = 0.1;
      const road = Math.abs(m.z) < 5; m.y += ((road ? 0 : 0.14) - m.y) * Math.min(1, dt * 12);
      posePerson(p.m, p.t, v); p.m.visible = !this.fly || Math.hypot(m.x - this.camera.position.x, m.z - this.camera.position.z) < 90; // from the air you see the whole city at once, and that far away they are only dots
    }
  }

  updateFx(dt) {
    const f = this.fx; const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const s = V3(1, 1, 1); const pos = V3(0, 0, 0); let any = false;
    for (let i = 0; i < f.n; i++) {
      const p = f.p[i]; if (p.life <= 0) { if (!p.dead) { f.mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); p.dead = any = true; } continue; }
      any = true; p.life -= dt; p.vy -= p.g * dt;
      if (p.to && p.life < p.max * 0.75) { const t = p.to(); const k = Math.min(1, dt * 9); p.x += (t.x - p.x) * k; p.y += (t.y + 1 - p.y) * k; p.z += (t.z - p.z) * k; } else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.2) { p.y = 0.2; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; } }
      p.rx += dt * 7; const z = Math.max(0, p.size * Math.min(1, p.life * 3)); f.mesh.setMatrixAt(i, m.compose(pos.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.rx, p.rx * 0.7, 0)), s.set(z, z, z * 0.4)));
    }
    if (any) f.mesh.instanceMatrix.needsUpdate = true;
    const wet = this.g.s.weather === 'rain'; this.rain.visible = wet;
    if (wet) { const a = this.rain.geometry.attributes.position; const c = this.focus; this.rainSeeds.forEach((r, i) => { r[1] -= dt * 26; if (r[1] < 0) r[1] += 24; const x = c.x + r[0]; const z = c.z + r[2] + 6; a.setXYZ(i * 2, x, r[1], z); a.setXYZ(i * 2 + 1, x + 0.05, r[1] + 0.7, z); }); a.needsUpdate = true; }
  }
}
