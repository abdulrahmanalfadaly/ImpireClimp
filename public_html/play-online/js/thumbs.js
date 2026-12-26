// The small pictures on buttons and cards. They are drawn once and stored in tex/t, so the game opens quickly.
// Anything without a stored picture is drawn when it is first needed.
import { renderThumbs } from './pictures.js';
import { makeItem, makePart } from './things.js';
import { makeRide } from './rides.js';
import { bust as bustOf, makePlace, makeTower, LOOKS } from './models.js';
import { makePlace2, makeProject, PLACES2 } from './places2.js';
import { companyFront } from './town.js';
import { TEAMS } from './net/company-rules.js';
import { makeFood } from './foodtruck.js';
import { FOODS } from './net/truck-rules.js';
import { makePet, makeFish } from './pets.js';
import { makePresent } from './net/present.js';
import { makeFurniture } from './furniture.js';
import { bustOfPlayer } from './people.js';
import { makeIngredient } from './jobs.js';
import { makeSell } from './sells.js';
import { SELL_IDS } from './net/inside-rules.js';
import { cityPics } from './net/others.js';
import { workThing, WORK_PICS } from './net/work-things.js';
import { INGREDIENTS, FURNITURE, STYLE, PETS, FISH, PROJECTS } from './content.js';
import { BIZ_ORDER, ITEMS, PART_NAMES, RIDES, PAINTS } from './data.js';

const recipes = () => {
  const bossLook = { coffee: 4, pizza: 6, hotel: 1, farm: 0, bikes: 3, toys: 2, arcade: 5, studio: 7 }; const company = (id, level) => () => (TEAMS.includes(id) ? companyFront(id, { level }) : makePlace(id, { level }));
  const bust = (look) => () => bustOf(look);
  return [
    ...Object.keys(ITEMS).map((t, i) => [`item-${t}`, () => makeItem(t, PAINTS[i % 5].hex), t === 'skateboard' ? -0.9 : -0.55, 0.5, 0.8]),
    ...Object.keys(ITEMS).flatMap((t) => PAINTS.map((c) => [`item-${t}-${c.id}`, () => makeItem(t, c.hex), t === 'skateboard' ? -0.9 : -0.55, 0.5, 0.8])),
    ...Object.keys(PART_NAMES).map((t) => [`part-${t}`, () => makePart(t), -0.5, 0.25, 0.85]),
    ...Object.keys(RIDES).map((r) => [`ride-${r}`, () => makeRide(r), r === 'truck' ? -1.05 : -0.8, r === 'truck' ? 0.22 : 0.35, 0.82]), ...Object.keys(FOODS).map((f) => [`food-${f}`, () => makeFood(f), -0.5, 0.25, 0.85]),
    ...BIZ_ORDER.flatMap((id) => [1, 2, 3].map((l) => [`place-${id}-${l}`, company(id, l), id === 'coffee' ? Math.PI - 0.45 : -0.45, 0.32, 0.9])),
    ['place-bank', () => makePlace('bank'), -0.45, 0.3, 0.9], ['place-tower', () => makeTower(6), -0.5, 0.25],
    ...LOOKS.map((l, i) => [`face-${i}`, bust(l), 0.25, 0.08, 0.92]), ...BIZ_ORDER.map((id) => [`boss-${id}`, bust(LOOKS[bossLook[id]]), -0.25, 0.08, 0.92]),
    ['place-garage', () => makePlace('garage'), -0.45, 0.32, 0.9], ['place-scrap', () => makePlace('scrap'), -0.45, 0.32, 0.9],
    ...Object.keys(PLACES2).map((id) => [`place-${id}`, () => makePlace2(id), id === 'pier' ? -0.9 : -0.45, 0.34, id === 'site' ? 0.95 : 0.9]), ...Object.keys(PROJECTS).map((id) => [`place-${id}`, () => makeProject(id), -0.45, 0.34, 0.9]),
    ...Object.keys(FURNITURE).map((id) => [`fur-${id}`, () => makeFurniture(id), -0.5, 0.3, 0.9]), ...Object.keys(PETS).map((id) => [`pet-${id}`, () => makePet(id), 0.6, 0.18, 0.86]), ...Object.keys(FISH).map((id) => [`fish-${id}`, () => makeFish(FISH[id]), Math.PI / 2 - 0.5, 0.15, 0.85]),
    ...Object.keys(STYLE).map((id, i) => { const { slot } = STYLE[id]; const near = slot === 'hat' || slot === 'face'; return [`style-${id}`, () => bustOfPlayer({ ...LOOKS[[1, 4, 0, 5, 3, 7, 6, 2, 1, 4][i % 10]], hair: near ? 'short' : LOOKS[i % 8].hair, extras: [id] }, near), slot === 'back' ? Math.PI - 0.5 : 0.35, 0.1, near ? 1 : 0.92]; }),
    ...Object.keys(WORK_PICS).map((id) => [`work-${id}`, () => workThing(WORK_PICS[id]), -0.5, 0.45, 0.85]),
    ...Object.keys(INGREDIENTS).map((id) => [`ing-${id}`, () => makeIngredient(id), -0.5, 0.4, 0.85]), ...SELL_IDS.map((id) => [`sell-${id}`, () => makeSell(id), id === 'record' || id === 'tickets' || id === 'fan' || id === 'kite' || id === 'shirt' || id === 'melon' || id === 'cape' || id === 'light' ? -0.3 : -0.5, ['margherita', 'veggie', 'pasta', 'puzzle', 'game', 'breakfast'].includes(id) ? 0.75 : 0.35, 0.86]), ...cityPics(), ['present', () => makePresent(6), -0.5, 0.22, 0.86],
  ];
};

export async function loadThumbs() {
  const stored = new Set(await fetch('tex/t/list.json').then((r) => (r.ok ? r.json() : [])).catch(() => [])); const drawn = {}; let all = null;
  return new Proxy({}, { get(_, key) {
    if (typeof key !== 'string') return undefined; const name = key.replace(/^biz-/, 'place-'); const id = BIZ_ORDER.some((b) => name === `place-${b}`) ? `${name}-1` : name; // `biz-pizza` is the company as it starts, `biz-pizza-3` fully upgraded
    if (stored.has(id)) return `tex/t/${id}.webp`; if (id in drawn) return drawn[id];
    all ||= new Map(recipes().map((r) => [r[0], r])); const r = all.get(id); drawn[id] = r ? renderThumbs([r])[id] : ''; return drawn[id];
  } });
}
// Draws every picture. Used to fill those folders after the models change.
export const drawAll = (only = /./) => renderThumbs(recipes().filter(([id]) => only.test(id)), 'image/webp');
