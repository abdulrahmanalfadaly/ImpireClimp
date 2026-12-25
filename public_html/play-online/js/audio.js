// All sound is generated in the browser, so there are no audio files to download or license.
export class Sound {
  constructor(settings) { this.set = settings; this.ctx = null; this.step = 0; }
  // Browsers only allow sound after the first tap or key press.
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C();
    this.out = c.createDynamicsCompressor(); this.out.connect(c.destination);
    this.fx = c.createGain(); this.fx.connect(this.out); this.music = c.createGain(); this.music.connect(this.out);
    const n = this.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.apply(); this.next = c.currentTime + 0.1; this.timer = setInterval(() => this.sequence(), 90);
  }
  apply() { if (!this.ctx) return; this.fx.gain.value = this.set.sfx ? 0.5 : 0; this.music.gain.value = this.set.music ? 0.16 : 0; }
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
      default:
    }
  }
  // A soft looping beat with a melody that never repeats exactly. It stops while `rest` is on, for something with its own music.
  sequence() {
    const c = this.ctx; if (!c || !this.set.music || this.rest || document.hidden) { if (c) this.next = c.currentTime + 0.1; return; }
    const beat = 60 / 88 / 2; const bus = this.music;
    const chords = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 262, 330, 440], [196, 247, 294, 440]]; const scale = [523, 587, 659, 784, 880, 1047];
    while (this.next < c.currentTime + 0.25) {
      const t = this.next - c.currentTime; const s = this.step % 32; const ch = chords[Math.floor(s / 8)];
      if (s % 8 === 0) ch.forEach((f) => this.tone(f, t, beat * 7.5, { type: 'sine', v: 0.2, bus }));
      if (s % 8 === 0 || s % 8 === 5) this.tone(ch[0] / 2, t, 0.32, { type: 'triangle', v: 0.5, bus });
      if (s % 4 === 0) this.tone(110, t, 0.16, { type: 'sine', v: 0.6, to: 45, bus });
      if (s % 8 === 4) this.noise(t, 0.12, { v: 0.2, f: 1800, bus });
      if (s % 2 === 1) this.noise(t, 0.03, { v: 0.09, f: 8000, type: 'highpass', bus });
      if (Math.random() < (s % 2 ? 0.18 : 0.4)) this.tone(scale[Math.floor(Math.random() * 6)], t, 0.4, { type: 'triangle', v: 0.17, bus });
      this.step++; this.next += beat * (s % 2 ? 0.94 : 1.06);
    }
  }
}
