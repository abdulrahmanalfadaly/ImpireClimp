// The old look: bright and simple. js/look.js is the other one, with the same parts. index.html chooses between them while the page loads.
import * as THREE from 'three';

export const LOOK = {
  id: 'old', fonts: ['40px "Lilita One"', '600 16px "Rubik"'], thumbs: 'tex/t-old', near: 8, flat: 0.2, gold: '#ffc83d',
  high: 'High makes the picture sharper.',
  apps: { empire: '#ffc83d', jobs: '#ff8a4c', map: '#22c58b', goals: '#ff5d47', perks: '#8b5cf6', money: '#2e7bff', ladder: '#e0559b', album: '#1f9e8f', moves: '#f0a500', settings: '#5a678c' },
  plot: { now: '#2e7bff', past: '#a9c4f7', best: '#12a871', dot: '#8fa3cf' },
  map: { land: '#a9d98a', park: '#7ecb62', sand: '#ffe2a6', sea: '#4cc3f0', path: '#f3ead9', road: '#6a7390', pier: '#c98a4e', square: '#e3d6c0' },
  load: () => Promise.resolve(),
  tune(renderer) { renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.18; },
};
