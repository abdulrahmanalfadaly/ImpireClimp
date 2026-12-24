// The new, realistic look. js/old/look.js is the other one, with the same parts. index.html chooses between them while the page loads.
import * as THREE from 'three';
import { loadSurfaces } from './kit.js';
import { loadPeople } from './people.js';
import { loadPets } from './pets.js';
import { indoor, studio } from './sky.js';

export const LOOK = {
  id: 'new', fonts: ['800 40px "Rubik"', '600 16px "Rubik"'], thumbs: 'tex/t', near: 5, flat: 0.06, gold: '#dba63f',
  high: 'High adds more grass, people and sharper shadows.',
  apps: { empire: '#dba63f', jobs: '#c4794a', map: '#4f9a74', goals: '#c0604c', perks: '#8676ab', money: '#5585ad', ladder: '#b0688a', album: '#4d8f8a', moves: '#c99a3a', settings: '#878d96' },
  plot: { now: '#5585ad', past: '#b9c8d4', best: '#2f8259', dot: '#9aa1aa' },
  map: { land: '#b9c4a0', park: '#a6b68a', sand: '#e0d3b4', sea: '#8fb0bd', path: '#e6e1d7', road: '#8d9096', pier: '#a7855f', square: '#d6cfc0' },
  load: () => Promise.all([loadSurfaces(), loadPeople(), loadPets()]),
  tune(renderer) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.86; indoor.env = studio(renderer); },
};
