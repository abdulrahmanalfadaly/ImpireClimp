// The murals hidden under the dirt, all drawn in code. Each is painted on a 160 by 100 grid.
import * as THREE from 'three';

const PI = Math.PI;
function pen(x) {
  const shape = (c, f) => { x.fillStyle = c; x.beginPath(); f(); x.fill(); };
  return {
    x,
    bg: (...c) => { const g = x.createLinearGradient(0, 0, 0, 100); c.forEach((k, i) => g.addColorStop(i / Math.max(1, c.length - 1), k)); x.fillStyle = g; x.fillRect(0, 0, 160, 100); },
    o: (c, a, b, r, r2 = r, rot = 0) => shape(c, () => x.ellipse(a, b, r, r2, rot, 0, PI * 2)),
    r: (c, a, b, w, h, q = 0) => shape(c, () => x.roundRect(a, b, w, h, q)),
    p: (c, ...pts) => shape(c, () => { pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); }),
    s: (c, d) => { x.fillStyle = c; x.fill(new Path2D(d)); },
    l: (c, w, d) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(new Path2D(d)); },
  };
}
const ART = [
  ({ bg, o, p, s }) => { // Morning climb
    bg('#ff7a59', '#ffb35c', '#ffe08a'); for (let i = 5; i > 0; i--) o(['#fff3c4', '#ffe79a', '#ffd873', '#ffc957', '#ffbb4a'][i - 1], 104, 56, 8 + i * 8); p('#8b4a7d', [-5, 100], [38, 34], [72, 74], [96, 48], [165, 104]); p('#ffffff', [38, 34], [26, 52], [34, 49], [40, 55], [46, 48], [53, 52]); p('#5b2f6b', [-5, 100], [20, 72], [60, 92], [110, 66], [165, 100]); s('#ffc83d', 'M18 26 34 13l16 13v7L34 21 18 33z'); p('#2f1b47', [-5, 101], [50, 86], [100, 96], [165, 82], [165, 101]);
  },
  ({ bg, o, s, l }) => { // The whale
    bg('#0f3d7a', '#1c6fb8', '#35a6d8'); for (let i = 0; i < 6; i++) l('rgba(255,255,255,.25)', 1.6, `M${-10 + i * 30} ${14 + (i % 3) * 8}q8-6 16 0t16 0`); s('#1b2747', 'M20 60C24 34 62 24 96 34c20 6 28 18 38 16 4-8 12-14 20-14-2 8-4 12-10 16 6 2 10 8 10 14-8-2-16-4-20-9-12 20-44 34-76 28C36 81 20 74 20 60z'); s('#e9f3fb', 'M21 63c14 6 38 6 58 0 6 10-6 24-24 22-20-2-33-10-34-22z'); for (let i = 0; i < 5; i++) l('#9cc3df', 1.2, `M${32 + i * 8} 68q3 8 8 13`); o('#ffffff', 40, 53, 3.2); o('#0c1430', 40.6, 53, 1.8); l('#dff6ff', 3, 'M70 27c0-10-8-12-13-9M70 27c0-10 8-12 13-9'); for (let i = 0; i < 9; i++) o('#ffc83d', 12 + i * 17, 92 - (i % 3) * 3, 2.4, 1.3); 
  },
  ({ bg, o, p, s, r }) => { // Lift off
    bg('#1a1147', '#4b2a8f', '#e0559b'); for (let i = 0; i < 44; i++) o('#fff', (i * 37) % 160, (i * 23) % 70, 0.5 + (i % 3) * 0.4); o('#ffd0e6', 130, 24, 13); o('#f7a9cf', 126, 20, 3); o('#f7a9cf', 134, 28, 4); s('#ff8a1f', 'M62 74c-4 12-2 20 6 28h8c8-8 10-16 6-28z'); s('#ffe04d', 'M66 74c-2 8 0 14 6 20 6-6 8-12 6-20z'); s('#ffffff', 'M54 74C50 46 58 22 72 10c14 12 22 36 18 64z'); s('#ff5d47', 'M61.500 26C64 20 68 14 72 10c4 4 8 10 10.500 16z'); p('#ff5d47', [54, 58], [40, 80], [55, 75]); p('#ff5d47', [90, 58], [104, 80], [89, 75]); o('#1b2747', 72, 42, 9); o('#5fd4ff', 72, 42, 6.6); o('#fff', 69.5, 39.5, 1.8); r('#ffc83d', 54, 64, 36, 4); for (let i = 0; i < 9; i++) o('#f6e6ff', 4 + i * 20, 98, 14, 9);
  },
  ({ bg, o, p, s, l, r }) => { // Night cat
    bg('#0b1238', '#22307a'); for (let i = 0; i < 30; i++) o('#ffeeb0', (i * 53) % 160, (i * 29) % 60, 0.6 + (i % 3) * 0.3); o('#fff1b8', 112, 40, 27); o('#f3dc90', 104, 34, 5); o('#f3dc90', 122, 50, 7); r('#7a3b52', 0, 82, 160, 20); for (let i = 0; i < 12; i++) r('#8f4a63', i * 14 - ((i % 2) * 3), 82, 13, 5, 2); s('#14121c', 'M88 84c-4-26 6-40 22-40s26 16 22 40z'); o('#14121c', 110, 40, 15, 13); p('#14121c', [97, 34], [96, 16], [108, 27]); p('#14121c', [123, 34], [124, 16], [112, 27]); o('#8dff6a', 104, 39, 4, 4.6); o('#8dff6a', 116, 39, 4, 4.6); o('#14121c', 104, 39, 1.3, 3.8); o('#14121c', 116, 39, 1.3, 3.8); p('#ff9ec2', [108.5, 44], [111.5, 44], [110, 46]); l('#14121c', 5, 'M130 80c14 4 20-6 14-18s4-16 8-12'); for (const [a, h] of [[8, 34], [28, 48], [50, 26], [66, 40]]) { r('#0e1636', a, 82 - h, 17, h); for (let k = 0; k < Math.floor(h / 9); k++) for (let j = 0; j < 2; j++) r((k + j) % 3 ? '#ffc83d' : '#33428a', a + 3 + j * 7, 86 - h + k * 9, 4, 5); }
  },
  ({ bg, r, o, p }) => { // Big city
    bg('#38c6f4', '#a7ecff'); o('#ffe04d', 28, 24, 13); const c = ['#ff5d47', '#ffc83d', '#8b5cf6', '#12a871', '#ff7eb6', '#2e7bff', '#ff8a1f']; for (let i = 0; i < 11; i++) { const h = 30 + ((i * 37) % 48); const x = i * 15 - 3; r(c[i % 7], x, 92 - h, 15.4, h); if (i % 3 === 0) p(c[i % 7], [x, 92 - h], [x + 7.7, 82 - h], [x + 15.4, 92 - h]); for (let k = 0; k < Math.floor((h - 6) / 8); k++) for (let j = 0; j < 3; j++) r('rgba(255,255,255,.85)', x + 2 + j * 4.4, 96 - h + k * 8, 2.8, 4.6); } r('#1b2747', 0, 90, 160, 10); for (let i = 0; i < 9; i++) r('#ffc83d', 4 + i * 19, 94.4, 10, 1.4); r('#ffffff', 92, 86, 20, 7, 2.5); r('#ff5d47', 95, 81, 13, 7, 2.5); o('#1b2747', 97, 93, 2.6); o('#1b2747', 108, 93, 2.6);
  },
  ({ bg, o, l }) => { // Garden wall
    bg('#ffe9c9', '#ffd9a3'); const f = [[24, 34, 12, '#ff5d47'], [58, 24, 10, '#8b5cf6'], [90, 38, 14, '#ff7eb6'], [126, 26, 11, '#2e9bff'], [146, 52, 9, '#ff8a1f'], [42, 58, 9, '#ffc02e'], [112, 62, 9, '#e8344e'], [72, 66, 8, '#12a871']]; for (const [x, y] of f) { l('#2f8a4a', 2.6, `M${x} ${y}q${6 - (x % 13)} ${(100 - y) / 2} 0 ${100 - y}`); o('#4fb56a', x + 6, y + (100 - y) * 0.55, 7, 3, -0.6); o('#3fa35b', x - 6, y + (100 - y) * 0.7, 7, 3, 0.6); } for (const [x, y, r, c] of f) { for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; o(c, x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66, r * 0.48, r * 0.3, a); } o('#fff3c4', x, y, r * 0.36); o('#d99a0b', x, y, r * 0.18); } o('#1b2747', 76, 14, 3.2, 2.2); for (const s of [-1, 1]) o('rgba(255,255,255,.9)', 76 + s * 2, 10.5, 2.2, 3, s * 0.4); o('#ffc83d', 77, 14, 1, 2.2);
  },
  ({ bg, r, o, l }) => { // Hello robot
    bg('#ffc83d', '#ff9d3d'); for (let i = 0; i < 9; i++) o('rgba(255,255,255,.2)', 10 + i * 18, 50 + Math.sin(i) * 34, 7); r('#1f9e8f', 52, 60, 56, 44, 8); r('#23c2ae', 46, 16, 68, 42, 12); r('#0f1a3a', 53, 23, 54, 26, 8); o('#5ff0ff', 68, 35, 5.4, 6.6); o('#5ff0ff', 92, 35, 5.4, 6.6); l('#5ff0ff', 2.6, 'M74 42q6 5 12 0'); l('#1b2747', 3, 'M80 16V7'); o('#ff5d47', 80, 6, 4); for (const x of [40, 114]) r('#1b2747', x, 28, 7, 16, 3); l('#1f9e8f', 9, 'M50 70 30 58 24 36'); o('#1b2747', 23, 32, 6.5); l('#1f9e8f', 9, 'M110 70l18 14'); o('#1b2747', 131, 86, 6.5); r('#ffffff', 64, 68, 32, 20, 4); r('#ff5d47', 68, 72, 7, 7, 1.5); r('#ffc83d', 77, 72, 7, 7, 1.5); r('#2e7bff', 86, 72, 6, 7, 1.5); r('#1b2747', 68, 82, 24, 2.4, 1);
  },
  ({ bg, o, s, x }) => { // Koi pond
    bg('#0e6b75', '#1ba39c'); for (let i = 0; i < 7; i++) { x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1; x.beginPath(); x.ellipse(28 + i * 19, 24 + ((i * 31) % 54), 9 + (i % 3) * 4, 5 + (i % 3) * 2, 0, 0, PI * 2); x.stroke(); } const koi = (px, py, a, k, c, d) => { x.save(); x.translate(px, py); x.rotate(a); x.scale(k, k); s(c, 'M-22 0C-12-11 10-11 22 0 10 11-12 11-22 0z'); s(c, 'M-18 0-34-10-30 0-34 10z'); s(d, 'M-6-8C2-9 8-6 10 0 4 2-4 0-6-8z'); s(d, 'M-18 0c4-5 8-4 9 0s-5 5-9 0z'); s('rgba(255,255,255,.7)', 'M2 8 8 16-4 13z'); s('rgba(255,255,255,.7)', 'M2-8 8-16-4-13z'); o('#14121c', 15, -3, 1.3); o('#14121c', 15, 3, 1.3); x.restore(); }; koi(56, 40, 0.5, 1.2, '#ffffff', '#ff5d2e'); koi(104, 62, -2.5, 1.35, '#ff7a2e', '#ffffff'); koi(118, 22, 2.7, 0.8, '#ffc83d', '#ffffff'); for (const [a, b, r] of [[20, 78, 14], [142, 82, 17], [82, 12, 9], [10, 18, 11]]) { x.fillStyle = '#3fa35b'; x.beginPath(); x.moveTo(a, b); x.ellipse(a, b, r, r * 0.74, 0, 0.4, PI * 2 - 0.1); x.fill(); } o('#ff9ec2', 142, 79, 6, 4); o('#ffd3e6', 142, 77, 3.4, 2.6);
  },
  ({ bg, o, p, r, l }) => { // Desert drive
    bg('#ff5d8f', '#ff9d6b', '#ffd98a'); o('#fff0a8', 80, 50, 24); for (let i = 0; i < 5; i++) r('#ff9d6b', 50, 48 + i * 5.4, 60, 1.2 + i * 0.4); p('#c2475f', [0, 66], [0, 44], [22, 44], [28, 58], [40, 58], [46, 66]); p('#a83a58', [160, 66], [160, 36], [134, 36], [128, 54], [114, 56], [108, 66]); r('#e2894a', 0, 65, 160, 40); p('#4a3a5c', [72, 65], [88, 65], [128, 101], [32, 101]); for (let i = 0; i < 4; i++) p('#ffe9a8', [79.4 - i * 0.4, 68 + i * 8], [80.6 + i * 0.4, 68 + i * 8], [81 + i * 0.7, 72 + i * 9], [79 - i * 0.7, 72 + i * 9]); const cactus = (a, b, k) => { l('#2f8a5a', 6 * k, `M${a} ${b}V${b - 30 * k}`); l('#2f8a5a', 4.5 * k, `M${a} ${b - 12 * k}h${-9 * k}v${-9 * k}M${a} ${b - 16 * k}h${9 * k}v${-9 * k}`); }; cactus(20, 88, 1.15); cactus(142, 82, 0.9); cactus(48, 72, 0.4); r('#22c5d8', 70, 76, 24, 9, 3); r('#ffffff', 74, 70, 16, 8, 3); o('#ffe04d', 73, 81, 1.8); o('#ffe04d', 91, 81, 1.8); r('#1b2747', 71, 84, 5, 5, 1.5); r('#1b2747', 88, 84, 5, 5, 1.5);
  },
  ({ bg, o, s, l }) => { // Deep sea
    bg('#1fa3c9', '#0c3f7a', '#081f4a'); for (let i = 0; i < 26; i++) o('rgba(255,255,255,.35)', (i * 41) % 160, (i * 27) % 92, 0.8 + (i % 4) * 0.6); const c = '#ff6b8f'; for (let i = 0; i < 8; i++) { const a = 80 + (i - 3.5) * 11; l(c, 8 - Math.abs(i - 3.5) * 0.6, `M${80 + (i - 3.5) * 6} 50Q${a} 66 ${a + (i - 3.5) * 4} 78T${a + (i % 2 ? 12 : -12)} 92`); } o(c, 80, 36, 28, 26); s('#ff8fab', 'M60 24c6-10 20-12 28-8-10 0-20 4-24 12z'); o('#fff', 70, 40, 7, 8); o('#fff', 90, 40, 7, 8); o('#14121c', 71.500, 42, 3.8, 4.6); o('#14121c', 88.500, 42, 3.8, 4.6); o('#fff', 73, 40, 1.3); o('#fff', 90, 40, 1.3); l('#7a1f3f', 2, 'M75 54q5 4 10 0'); for (const [a, k] of [[14, '#ff8a1f'], [146, '#ffc83d'], [30, '#8b5cf6'], [130, '#12a871']]) l(k, 5, `M${a} 100V84M${a} 92l-7-9M${a} 90l7-10`); s('#ffc83d', 'M118 18c6-6 14-6 20 0-6 6-14 6-20 0zM119 18l-7-5v10z'); o('#14121c', 133, 17, 1.2);
  },
];
const DEFAULT = ({ bg, s }) => { bg('#2e7bff', '#8b5cf6'); for (let i = 0; i < 3; i++) s(['#ff4fa3', '#ffc83d', '#5ff0ff'][i], `M40 ${50 + i * 17} 80 ${22 + i * 17}l40 28v9L80 ${32 + i * 17} 40 ${59 + i * 17}z`); };
export function drawMural(canvas, i) { const x = canvas.getContext('2d'); x.setTransform(canvas.width / 160, 0, 0, canvas.height / 100, 0, 0); x.clearRect(0, 0, 160, 100); (ART[i] || DEFAULT)(pen(x)); x.setTransform(1, 0, 0, 1, 0, 0); return canvas; }
export function mural(i, w = 1024) { const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 0.625); drawMural(c, i); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const urls = {};
export function muralUrl(i) { if (!urls[i]) { const c = document.createElement('canvas'); c.width = 320; c.height = 200; urls[i] = drawMural(c, i).toDataURL('image/jpeg', 0.85); } return urls[i]; }
