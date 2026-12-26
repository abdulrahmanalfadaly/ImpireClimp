// All sound is generated in the browser, so there are no audio files to download or license.
export class Sound {
  constructor(settings) { this.set = settings; this.ctx = null; this.step0 = 0; }
  // Browsers only allow sound after the first tap or key press.
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C();
    this.out = c.createDynamicsCompressor(); this.out.connect(c.destination);
    this.fx = c.createGain(); this.fx.connect(this.out); this.music = c.createGain(); this.fader = c.createGain(); this.music.connect(this.fader).connect(this.out);
    const n = this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.apply(); this.next = c.currentTime + 0.1; this.timer = setInterval(() => this.sequence(), 90);
  }
  // The two sliders in the settings go from 0 to 100. Halfway is how loud the game was made.
  loud(k) { return this.set[k] ? ((this.set.vol?.[k] ?? 50) / 50) ** 1.5 : 0; }
  apply() { if (!this.ctx) return; this.fx.gain.value = 0.5 * this.loud('sfx'); this.music.gain.value = 0.16 * this.loud('music'); }
  tone(f, t = 0, d = 0.12, { type = 'triangle', v = 0.3, to = null, bus = this.fx } = {}) {
    if (!this.ctx) return; const c = this.ctx; const s = Math.max(c.currentTime, 0) + t; const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
    o.connect(g).connect(bus); o.start(s); o.stop(s + d + 0.05);
  }
  noise(t = 0, d = 0.08, { v = 0.2, f = 2500, q = 1, type = 'bandpass', bus = this.fx } = {}) {
    if (!this.ctx) return; const c = this.ctx; const s = c.currentTime + t; const b = c.createBufferSource(); b.buffer = this.noiseBuf; b.loop = true; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain();
    g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(0.0001, s + d); b.connect(fl).connect(g).connect(bus); b.start(s, Math.random() * 0.8); b.stop(s + d + 0.02);
  }
  play(id) {
    const T = (...a) => this.tone(...a);
    switch (id) {
      case 'tap': T(520, 0, 0.06, { v: 0.14 }); break;
      case 'coin': T(988, 0, 0.08, { type: 'square', v: 0.08 }); T(1319, 0.07, 0.22, { type: 'square', v: 0.08 }); break;
      case 'coins': for (let i = 0; i < 6; i++) T(900 + i * 130, i * 0.045, 0.1, { type: 'square', v: 0.06 }); break;
      case 'sale': T(1319, 0, 0.09, { v: 0.05 }); break;
      case 'spend': T(420, 0, 0.09, { v: 0.2 }); T(300, 0.08, 0.14, { v: 0.2 }); break;
      case 'no': T(190, 0, 0.12, { type: 'square', v: 0.08 }); T(150, 0.12, 0.18, { type: 'square', v: 0.08 }); break;
      case 'scrub': this.noise(0, 0.07, { v: 0.12, f: 3200 + Math.random() * 1500 }); break;
      case 'pop': T(380, 0, 0.1, { to: 900, v: 0.25 }); break;
      case 'jump': T(300, 0, 0.13, { to: 620, v: 0.13 }); break;
      case 'boing': T(180, 0, 0.32, { type: 'sine', to: 760, v: 0.3 }); break;
      case 'splash': this.noise(0, 0.5, { v: 0.32, f: 1100, q: 0.6 }); T(240, 0, 0.2, { v: 0.12, to: 90 }); break;
      case 'ratchet': this.noise(0, 0.03, { v: 0.25, f: 1800, q: 4 }); break;
      case 'perfect': T(784, 0, 0.1, { v: 0.25 }); T(1175, 0.08, 0.25, { v: 0.25 }); break;
      case 'siren': for (let i = 0; i < 4; i++) { T(620, i * 0.62, 0.32, { type: 'sine', v: 0.16, to: 930 }); T(930, i * 0.62 + 0.31, 0.32, { type: 'sine', v: 0.16, to: 620 }); } break;
      case 'heart': T(62, 0, 0.12, { type: 'sine', v: 0.7 }); T(52, 0.16, 0.14, { type: 'sine', v: 0.5 }); break;
      case 'smoke': this.noise(0, 0.7, { v: 0.4, f: 900, q: 0.5 }); T(220, 0, 0.18, { v: 0.3, to: 60 }); break;
      case 'okay': T(587, 0, 0.14, { v: 0.2 }); break;
      case 'bad': this.noise(0, 0.2, { v: 0.25, f: 700 }); T(170, 0, 0.2, { type: 'sawtooth', v: 0.08 }); break;
      case 'snap': this.noise(0, 0.05, { v: 0.4, f: 1200 }); T(330, 0.02, 0.12, { v: 0.3 }); break;
      case 'hammer': this.noise(0, 0.06, { v: 0.4, f: 900 }); T(140, 0, 0.09, { v: 0.35, to: 70 }); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.09, 0.32, { v: 0.22 })); break;
      case 'big': [392, 523, 659, 784, 1047, 1319].forEach((f, i) => { T(f, i * 0.1, 0.5, { v: 0.2 }); T(f / 2, i * 0.1, 0.5, { type: 'sine', v: 0.16 }); }); break;
      case 'message': T(740, 0, 0.09, { v: 0.2 }); T(988, 0.1, 0.16, { v: 0.2 }); break;
      case 'night': [659, 523, 440, 330].forEach((f, i) => T(f, i * 0.16, 0.5, { type: 'sine', v: 0.18 })); break;
      case 'doorbell': T(659, 0, 0.5, { type: 'sine', v: 0.4 }); T(523, 0.34, 0.8, { type: 'sine', v: 0.4 }); break;
      default:
    }
  }
  // One footstep. `side` is the left or the right foot, which never sound quite the same.
  step(soil, v = 1, side = 1) {
    const q = 1 + side * 0.07 + (Math.random() - 0.5) * 0.14; if (soil === 'wood') { this.tone(165 * q, 0, 0.07, { type: 'sine', v: 0.2 * v, to: 88 }); this.noise(0, 0.035, { v: 0.07 * v, f: 900 * q, q: 0.8 }); } else if (soil === 'grass') this.noise(0, 0.09, { v: 0.085 * v, f: 1250 * q, q: 0.5 });
    else if (soil === 'sand') this.noise(0, 0.13, { v: 0.1 * v, f: 2900 * q, q: 0.4 }); else { this.noise(0, 0.045, { v: 0.12 * v, f: 1900 * q, q: 0.9 }); this.tone(120 * q, 0, 0.045, { type: 'sine', v: 0.1 * v, to: 70 }); }
  }
  // Instruments people play in their homes. `v` is how loud, so a friend at the other end of the room can be softer.
  note(kind, n, v = 1) {
    if (kind === 'piano') { const f = [262, 294, 330, 349, 392, 440, 494, 523][n] || 262; this.tone(f, 0, 1.1, { type: 'triangle', v: 0.3 * v }); this.tone(f * 2, 0, 0.5, { type: 'sine', v: 0.1 * v }); this.tone(f, 0, 0.05, { type: 'square', v: 0.04 * v }); return; }
    if (n === 0) this.tone(130, 0, 0.26, { type: 'sine', v: 0.8 * v, to: 42 }); else if (n === 1) { this.noise(0, 0.18, { v: 0.4 * v, f: 1900, q: 0.7 }); this.tone(210, 0, 0.09, { v: 0.25 * v, to: 140 }); } else if (n === 2) this.noise(0, 0.05, { v: 0.22 * v, f: 8500, type: 'highpass' }); else if (n === 3) this.tone(230, 0, 0.26, { type: 'sine', v: 0.6 * v, to: 120 }); else if (n === 4) this.tone(160, 0, 0.32, { type: 'sine', v: 0.7 * v, to: 78 }); else this.noise(0, 1.1, { v: 0.3 * v, f: 6500, type: 'highpass' });
  }
  // A soft looping beat with a melody that never repeats exactly. Every kind of place has its own tune, see TUNES. It stops while `rest` is on, for something with its own music.
  sequence() {
    const c = this.ctx; if (!c || !this.set.music || this.rest || document.hidden) { if (c) this.next = c.currentTime + 0.1; return; }
    // Another place has another tune. The old one fades out first. What is set in `tune`, such as a jukebox, comes before the area you are in.
    const want = TUNES[this.tune] ? this.tune : TUNES[this.area] ? this.area : 'street'; this.now ||= want; if (want !== this.now && !this.turn) { this.turn = c.currentTime + 0.7; this.fader.gain.setTargetAtTime(0, c.currentTime, 0.18); }
    if (this.turn && c.currentTime >= this.turn) { this.turn = 0; this.now = want; this.step0 = 0; this.next = c.currentTime + 0.12; this.fader.gain.cancelScheduledValues(c.currentTime); this.fader.gain.setTargetAtTime(1, c.currentTime + 0.1, 0.12); }
    const q = TUNES[this.now]; const beat = 60 / q.bpm / 2; const bus = this.music; const hit = (list, s) => list.includes(s % 8);
    while (this.next < c.currentTime + 0.25) {
      const t = this.next - c.currentTime; const s = this.step0 % (q.chords.length * 8); const ch = q.chords[Math.floor(s / 8)];
      if (s % 8 === 0) ch.forEach((f) => this.tone(f, t, beat * 7.5, { type: q.pad || 'sine', v: q.padV ?? 0.2, bus }));
      if (hit(q.bass, s)) this.tone(ch[0] / 2, t, 0.32, { type: 'triangle', v: 0.5, bus });
      if (hit(q.kick, s)) this.tone(110, t, 0.16, { type: 'sine', v: 0.6, to: 45, bus });
      if (hit(q.snare, s)) this.noise(t, 0.12, { v: 0.2, f: 1800, bus });
      if (hit(q.hat, s)) this.noise(t, 0.03, { v: 0.09, f: 8000, type: 'highpass', bus });
      if (q.wave && s % 16 === 0) this.noise(t, 2.6, { v: 0.16, f: 520, q: 0.4, bus });
      if (Math.random() < (s % 2 ? q.lead / 2 : q.lead)) this.tone(q.scale[Math.floor(Math.random() * q.scale.length)], t, q.long || 0.4, { type: q.voice || 'triangle', v: q.leadV || 0.17, bus });
      this.step0++; this.next += beat * (s % 2 ? 0.94 : 1.06);
    }
  }
}
// The tune of each place: how fast, which chords, which notes the melody picks from, and on which of eight beats the drums play.
const MAJOR = [523, 587, 659, 784, 880, 1047]; const LOW = [392, 440, 523, 587, 659, 784]; const SUNNY = [440, 494, 587, 659, 740, 880]; const MINOR = [440, 523, 587, 659, 784, 880];
export const TUNES = {
  street: { bpm: 88, chords: [[262, 330, 392, 494], [220, 262, 330, 392], [175, 262, 330, 440], [196, 247, 294, 440]], scale: MAJOR, lead: 0.4, bass: [0, 5], kick: [0, 4], snare: [4], hat: [1, 3, 5, 7] },
  // Market Square: people, stands and a light swing.
  square: { bpm: 102, chords: [[175, 220, 262, 330], [165, 196, 247, 294], [147, 175, 220, 262], [196, 247, 294, 349]], scale: MAJOR, lead: 0.46, long: 0.26, bass: [0, 3, 6], kick: [0, 3], snare: [2, 6], hat: [0, 1, 3, 4, 5, 7], padV: 0.15 },
  // Homes: slow and warm, with hardly any drums.
  homes: { bpm: 74, chords: [[147, 220, 294, 370], [123, 185, 247, 294], [196, 247, 294, 370], [220, 277, 330, 440]], scale: SUNNY, lead: 0.36, long: 0.7, voice: 'sine', leadV: 0.2, bass: [0, 4], kick: [], snare: [], hat: [2, 6] },
  // The Fun Park: a little fairground organ.
  park: { bpm: 128, chords: [[262, 330, 392], [196, 294, 392], [262, 330, 440], [175, 349, 440]], scale: MAJOR, lead: 0.6, leadV: 0.055, long: 0.16, voice: 'square', padV: 0.09, bass: [0, 4], kick: [0], snare: [], hat: [2, 3, 6, 7] },
  // Work Town: a steady beat to work to.
  work: { bpm: 96, chords: [[220, 262, 330, 392], [175, 220, 262, 330], [147, 175, 220, 262], [165, 196, 247, 330]], scale: MINOR, lead: 0.34, long: 0.22, leadV: 0.14, padV: 0.14, bass: [0, 2, 3, 6], kick: [0, 3, 4], snare: [2, 6], hat: [0, 2, 4, 6, 7] },
  // The beach and the harbor: waves and long notes.
  sea: { bpm: 60, chords: [[175, 262, 330, 440], [196, 294, 392, 494], [165, 247, 330, 392], [220, 262, 330, 440]], scale: LOW, lead: 0.28, long: 1.3, voice: 'sine', leadV: 0.2, bass: [0], kick: [], snare: [], hat: [], wave: true },
  home: { bpm: 70, chords: [[175, 220, 262, 330], [196, 247, 294, 392], [165, 196, 247, 330], [220, 262, 330, 392]], scale: LOW, lead: 0.34, long: 0.9, voice: 'sine', bass: [0], kick: [], snare: [], hat: [4] },
  juke: { bpm: 124, chords: [[262, 330, 392], [349, 440, 523], [392, 494, 587], [349, 440, 523]], scale: MAJOR, lead: 0.62, leadV: 0.07, long: 0.2, voice: 'square', padV: 0.12, bass: [0, 2, 4, 6], kick: [0, 2, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7] },
};
