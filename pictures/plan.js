// What the picture maker makes, and the one style that all pictures share. Change the words here, never in make.js.

export const MAKER = 'openai'; // the file in makers/ that talks to the picture service: openai or google
export const LIMIT_USD = 2.3; // the maker stops before everything made with this service costs more than this. Abdo has $2.62 there and adds no more.
export const COUNT = 2; // how many versions of a picture to choose from

export const STYLE = `One consistent art style for the mobile-friendly 3D city game "Empire Climb": clean, simple, chunky 3D shapes with softly rounded edges, like a polished toy model. Smooth matte surfaces in flat, cheerful colours, with only a little fine detail. Soft daylight from the upper left, gentle shading, no harsh shadows. Never photorealistic, never sketchy, no outlines, no grain.`;

// frame: how such a picture is laid out. shape: its proportions. game: the largest size in the game, in pixels. kb: the most one file may weigh. clear: a see-through background.
export const KINDS = {
  building: { shape: '1:1', game: [440, 440], kb: 40, clear: true, frame: 'A single building on its own small piece of pavement, the whole building in view and centred, seen from the same corner and height as in the picture of the building today. Nothing else around it, no ground shadow outside the pavement.' },
  icon: { shape: '1:1', game: [256, 256], kb: 16, clear: true, frame: 'A single object, centred, filling most of the picture, easy to recognise when it is very small. Nothing else around it, no shadow under it.' },
  sign: { shape: '16:9', game: [1024, 576], kb: 80, clear: false, frame: 'A flat sign seen straight from the front that fills the whole picture to all four edges, to be put on a wall in the game. No wall, no frame around the picture and no perspective.' },
};

// like: the picture of the same thing that is in the game today (in tex/t). words: the only text that may be in the picture.
export const ITEMS = {
  cafe: { kind: 'building', like: 'place-coffee-1', words: ['CORNER CAFE'], ask: 'A small, cosy street cafe with cream walls, a green and white striped awning, a big window, a giant coffee cup on the roof, and a little wooden terrace with a parasol, a table and plants.' },
  pizza: { kind: 'building', like: 'place-pizza-1', words: ['PIZZA KITCHEN'], ask: 'A warm yellow pizza kitchen with a green roof edge, a green and white striped awning, a giant pizza on the roof, a brick oven chimney with a little smoke, and flower boxes under the windows.' },
  hotel: { kind: 'building', like: 'place-hotel-2', words: ['HOTEL', 'SUNSET HOTEL'], ask: 'A five floor city hotel in cream and sunset orange, with small balconies, a tall upright sign, a red carpet at the entrance, and a roof garden with round trees and a parasol.' },
  arcade: { kind: 'building', like: 'place-arcade-3', words: ['NEON ARCADE'], ask: 'A deep purple games arcade with glowing pink, yellow and turquoise light strips, a giant red joystick and a friendly green pixel monster on the roof, and shining turquoise doors.' },
};
