// The shows in Skyline Studio: three songs, which notes come when, and how a hit is judged. Nothing here draws or makes sound, so it can be tested.

// What the page says before somebody starts.
export const SHOW = {
  name: 'Live Show', pitch: 'The hall is full, the band is ready, and tonight you are the singer.',
  how: ['Notes run towards you in four lanes. Hit each one when it reaches its ring.', 'Long notes: hold until the end.', 'Ten in a row doubles your points. Tapping when nothing is there breaks it.'],
};
export const LANES = 4;
export const PERFECT = 0.07; // seconds off the beat
export const GOOD = 0.15;
export const EARLY = 0.3; // a tap this close to a note was meant for it, so it is never counted as a wrong one
export const WORTH = [0, 0.75, 1]; // missed, good, perfect
export const TAIL = 0.5; // what holding a long note until its end adds
export const SLIP = 0.4; // what a tap costs when there is nothing to tap

// A bar is eight steps. 0 to 3 is a note in that lane, a letter is two at once, - holds the note before it, and . is a rest.
export const PAIRS = { a: [0, 1], b: [1, 2], c: [2, 3], d: [0, 2], e: [1, 3], f: [0, 3] };
// `chords` go round and round, one for each bar: how many half tones above A, and whether it is a minor one. `kick` and `snare` are the drums.
export const SONGS = [
  {
    id: 'neon', name: 'Neon Nights', bpm: 112, chords: [[0, 1], [-4, 0], [3, 0], [-2, 0]], kick: 'x...x...', snare: '..x...x.',
    bars: [
      '........', '0...1...', '2...1...', '0...2...', '3---....',
      '0.1.2.1.', '0.1.2.3.', '3.2.1.0.', '1.2.f---',
      '01..23..', '2.1.0.1.', '01..23..', '3.2.d---',
      '0---2---', '1---3---', '0.1.2.3.', 'b...e...',
      '0.12.3.2', '1.23.2.1', '0.12.3.2', 'd.e.d...',
      '012.321.', '0.1.f---',
    ],
  },
  {
    id: 'rooftop', name: 'Rooftop Summer', bpm: 100, chords: [[3, 0], [-2, 0], [0, 1], [-4, 0]], kick: 'x..x..x.', snare: '..x...x.',
    bars: [
      '........', '1...2...', '1...3...', '2...1...', '0---....',
      '1.2.1.2.', '3.2.1...', '0.1.0.1.', '2.3.b---',
      '0.12..3.', '3.21..0.', '0.12..3.', 'c...a...',
      '3---1---', '2---0---',
      '01.23.2.', '32.10.1.', '01.23.2.', 'e.d.e...', '0123f---',
    ],
  },
  {
    id: 'express', name: 'Midnight Express', bpm: 124, chords: [[5, 1], [1, 0], [-4, 0], [3, 0]], kick: 'x.x.x.x.', snare: '..x...x.',
    bars: [
      '........', '0.0.1...', '2.2.1...', '0.0.2...', '3---....',
      '0.2.1.3.', '0.2.1.3.', '3.1.2.0.', 'd...e---',
      '0.1.2.2.', '3.2.1.1.', '0.1.2.2.', 'f.f.b...',
      '1---2---', '0---3---', '0.1.2.3.', '3.2.1.0.',
      '01.2.23.', '32.1.10.', '01.2.23.', 'a.b.c...',
      '0.12.32.', '1.23.21.', 'd.e.f---',
    ],
  },
];

// The notes of a song, in order: when, which lane, how long it is held (0 for a short one), and which bar.
export function chart(song) {
  const step = 60 / song.bpm / 2; const out = []; let last = [];
  song.bars.join('').split('').forEach((c, i) => {
    if (c === '-') { for (const n of last) n.hold = (i - n.step + 1) * step; return; }
    last = (PAIRS[c] || (c === '.' ? [] : [+c])).map((lane) => ({ t: i * step, step: i, lane, hold: 0, bar: Math.floor(i / 8) })); out.push(...last);
  });
  for (const n of out) if (n.hold) n.hold -= step * 0.5; // let go a little before the next one comes
  return { step, notes: out, end: song.bars.length * 8 * step };
}
export const judge = (off) => (Math.abs(off) <= PERFECT ? 2 : Math.abs(off) <= GOOD ? 1 : 0);
// The note a tap is for: the one closest in time that is still open. With `lane` null it may be in any lane.
export function meant(notes, t, lane = null) {
  let best = null; for (const n of notes) { if (n.t > t + EARLY) break; if (n.hit !== undefined || (lane !== null && n.lane !== lane) || n.t < t - GOOD) continue; if (!best || Math.abs(n.t - t) < Math.abs(best.t - t)) best = n; } return best;
}
// How well it went, from 0 to 1. Notes that never came because somebody stopped early count as missed.
export function quality(notes, slips = 0) {
  let all = 0; let got = 0; for (const n of notes) { all += 1 + (n.hold ? TAIL : 0); got += WORTH[n.hit || 0] + (n.hold ? TAIL * (n.held || 0) : 0); } return all ? Math.max(0, Math.min(1, (got - slips * SLIP) / all)) : 0;
}
export const times = (streak) => 1 + Math.min(3, Math.floor(streak / 10)); // ten in a row doubles the points, thirty makes it four times
export const points = (hit, streak) => [0, 60, 100][hit] * times(streak);
// The notes a lane can play over a chord, from low to high, in hertz.
export const pitch = ([up, minor], lane) => 220 * 2 ** ((up + [0, minor ? 3 : 4, 7, 12][lane]) / 12);
export const chordAt = (song, step) => song.chords[Math.floor(step / 8) % song.chords.length];
