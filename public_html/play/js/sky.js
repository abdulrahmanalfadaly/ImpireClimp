// The sky: blue air, a sun, drifting clouds and stars, all in one cheap shader. The same sky is what windows and cars reflect.
import * as THREE from 'three';

// Soft noise that repeats, used for the clouds and the water.
function noise(size = 256) {
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); const layers = [4, 8, 16, 32, 64, 128].map((n) => ({ n, v: Float32Array.from({ length: n * n }, rnd) })); const data = new Uint8Array(size * size * 4);
  const at = ({ n, v }, x, y) => { const fx = x * n; const fy = y * n; const ix = Math.floor(fx); const iy = Math.floor(fy); let u = fx - ix; let w = fy - iy; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const g = (a, b) => v[((b + n) % n) * n + ((a + n) % n)]; return (g(ix, iy) * (1 - u) + g(ix + 1, iy) * u) * (1 - w) + (g(ix, iy + 1) * (1 - u) + g(ix + 1, iy + 1) * u) * w; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = x / size; const v = y / size; let a = 0; let k = 0.5; let t = 0; for (const l of layers) { a += at(l, u, v) * k; t += k; k *= 0.55; } let b = 0; k = 0.5; let t2 = 0; for (const l of layers.slice(2)) { b += at(l, v, u) * k; t2 += k; k *= 0.6; } const i = (y * size + x) * 4; data[i] = (a / t) * 255; data[i + 1] = (b / t2) * 255; data[i + 2] = at(layers[5], u, v) * 255; data[i + 3] = 255; }
  const t = new THREE.DataTexture(data, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
let shared = null; export const noiseMap = () => (shared ||= noise());

export function makeSky() {
  const U = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, night: { value: 0 }, cover: { value: 0.45 }, time: { value: 0 }, map: { value: noiseMap() }, disc: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 d; void main(){ d=(modelMatrix*vec4(position,0.)).xyz; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(d,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 top,low,sun,glow,cloud,shade; uniform float night,cover,time,disc; uniform sampler2D map;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5); }
      float dens(vec2 p){ return texture2D(map,p*.09+time*.0009).r*.62+texture2D(map,p*.31-time*.0006).r*.26+texture2D(map,p*1.1+time*.002).g*.12; }
      void main(){
        vec3 n=normalize(d); float y=max(n.y,0.); vec3 s=normalize(sun); float a=max(dot(n,s),0.);
        vec3 c=mix(low,top,1.-pow(1.-y,3.2)); c=mix(c,low*1.12,exp(-y*9.)*.55); c+=glow*(pow(a,6.)*.10+pow(a,60.)*.22+disc*smoothstep(.99955,.99975,a)*9.);
        if(n.y>.012){ vec2 p=n.xz/(n.y+.11)*1.35; float m=dens(p); float lo=1.-cover; float k=smoothstep(lo*.62+.15,lo*.62+.33,m); float m2=dens(p+s.xz*.10); float lit=clamp(.62+(m-m2)*4.5,0.,1.); vec3 cl=mix(shade,cloud,lit)+glow*pow(a,10.)*.25; k*=smoothstep(.012,.16,n.y); c=mix(c,cl,k*.94); }
        vec3 q=floor(n*190.); float st=step(.9978,h(q)); vec3 f=fract(n*190.)-.5; c+=vec3(.9,.95,1.)*st*smoothstep(.42,.05,length(f))*night*smoothstep(.05,.35,n.y)*(.3+.9*h(q+3.));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat); dome.frustumCulled = false; dome.renderOrder = 10; return { dome, U };
}

// Turns the sky into the light and reflections every surface receives. Costs a few milliseconds, so it is only redone when the light has changed.
export class Air {
  constructor(renderer) { this.r = renderer; this.gen = new THREE.PMREMGenerator(renderer); this.scene = new THREE.Scene(); this.sky = makeSky(); this.sky.U.disc.value = 0; this.ground = new THREE.Color('#77756c'); this.floor = new THREE.Mesh(new THREE.CircleGeometry(60, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#77756c' })); this.floor.position.y = -3; this.scene.add(this.sky.dome, this.floor); this.rt = null; }
  bake(from) { const soft = (c, k) => { const v = c.getHSL({}); c.setHSL(v.h, v.s * k, v.l); }; for (const k in from) if (k !== 'disc' && k !== 'map') { const v = from[k].value; if (v.isColor || v.isVector3) this.sky.U[k].value.copy(v); else this.sky.U[k].value = v; } soft(this.sky.U.top.value, 0.42); soft(this.sky.U.low.value, 0.7); soft(this.sky.U.shade.value, 0.5); this.floor.material.color.copy(this.ground).multiplyScalar(0.12 + 0.88 * Math.min(1, from.low.value.getHSL({}).l * 1.3)); const old = this.rt; const tm = this.r.toneMapping; this.r.toneMapping = THREE.NoToneMapping; this.rt = this.gen.fromScene(this.scene, 0.02, 0.1, 100); this.r.toneMapping = tm; old?.dispose(); return this.rt.texture; }
}
// A quiet photo studio, for pictures and indoor scenes.
export function studio(renderer, tint = '#ffffff') {
  const gen = new THREE.PMREMGenerator(renderer); const s = new THREE.Scene(); const box = (w, h, d, c, k, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  box(20, 12, 20, tint, 0.55, 0, 3, 0); box(19.8, 0.1, 19.8, '#8a8074', 0.5, 0, -2.8, 0); box(7, 0.1, 5, '#ffffff', 7, 0, 8.6, 2); box(0.1, 5, 6, '#dfeaff', 3.5, -9.6, 3, 2); box(0.1, 5, 6, '#fff0dc', 4, 9.6, 4, 3); const t = gen.fromScene(s, 0.03, 0.1, 60).texture; gen.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}

// Indoor scenes share one studio light, made once at the start.
export const indoor = { env: null };
export function light(scene, amount = 0.55) { scene.environment = indoor.env; scene.environmentIntensity = amount; return scene; }
