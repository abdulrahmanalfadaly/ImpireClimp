// What the picture maker makes, and the one style that all pictures share. Change the words here, never in make.js.

export const MAKER = 'openai'; // the file in makers/ that talks to the picture service: openai or google
export const LIMIT_USD = 2.3; // the maker stops before everything made with this service costs more than this. Abdo has $2.62 there and adds no more.
export const COUNT = 2; // how many versions of a picture to choose from

export const STYLE = `One consistent art style for the mobile-friendly 3D city game "Empire Climb": clean, simple, chunky 3D shapes with softly rounded edges, like a polished toy model. Smooth matte surfaces in flat, cheerful colours, with only a little fine detail. Soft daylight from the upper left, gentle shading, no harsh shadows. Never photorealistic, never sketchy, no outlines, no grain.`;

// frame: how such a picture is laid out. shape: its proportions. game: the largest size in the game, in pixels. kb: the most one file may weigh. clear: a see-through background.
export const KINDS = {
  icon: { shape: '1:1', game: [256, 256], kb: 16, clear: true, frame: 'A single object, centred, filling most of the picture, easy to recognise when it is very small. Nothing else around it, no shadow under it.' },
  sign: { shape: '16:9', game: [1024, 576], kb: 80, clear: false, frame: 'A flat sign seen straight from the front that fills the whole picture to all four edges, to be put on a wall in the game. No wall, no frame around the picture and no perspective.' },
};

// The 3D buildings are never made here: a flat picture cannot take their place, because the camera turns all the way round. Abdo wants icons and small things only.
// like: the picture of the same thing that is in the game today (in tex/t), if there is one. words: the only text that may be in the picture.
// today and on: the file and name of the line drawing that is there now, and the colour it stands on. Both are only for the sheet.
export const ITEMS = {
  presents: { kind: 'icon', today: 'net/cityui.js gift', on: '#e0559b', ask: 'A chunky little gift box in warm cream white, with a wide golden yellow ribbon around it and a big round golden bow on top, seen slightly from above and from one corner. It will stand on a bright pink square, so nothing on it is pink or red.' },
};
