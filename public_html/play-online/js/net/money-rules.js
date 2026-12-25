// Cash and card, cash machines, and robbery. Used by the server and by the browser.
// The one rule behind all of it: your card is for places, your cash is for people. Only cash can be stolen.
import { JOB_PAY } from '../content.js';

// ---- which pocket money goes to and comes from ----
export const CASH_IN = new Set(['flips', 'gifts', 'event', 'stall', 'trades', 'fish', 'tipped', 'truck']); // everything else is paid to the card
export const CASH_OUT = new Set(['stock', 'stall', 'tips', 'trades', 'supplies', 'snacks']); // people, the scrapyard and the food truck only take cash
export const POCKET = 200; // when the cards came, cash above this moved to the card, once

// ---- cash machines: x, z, which way they face (0 is towards +z), and what people call the place ----
// Only where cash really matters, so carrying it is a choice. The bank looks after the centre.
export const BANK = [-14.8, -8];
export const ATMS = [
  { id: 'square', x: -11.6, z: -90.6, f: 0, name: 'Market Square', view: 'square' }, // the stands only take cash
  { id: 'harbor', x: 81.2, z: 24.8, f: Math.PI / 2, name: 'the harbor', view: 'sea' }, // where you come back with the money for your fish
];
// Where you stand to use a machine.
export const atmSpot = (a) => [a.x + Math.sin(a.f) * 1.7, a.z + Math.cos(a.f) * 1.7];
export const atBank = (x, z) => Math.hypot(x - BANK[0], z - BANK[1]) < 7;
export const atmAt = (x, z) => ATMS.find((a) => { const [q, w] = atmSpot(a); return Math.hypot(x - q, z - w) < 4.5; }) || null;
export const nearestAtm = (x, z) => ATMS.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) <= Math.hypot(b.x - x, b.z - z) ? a : b));
export const RATES = { saving: 1, loan: 4 }; // percent a night: what the bank pays on savings, and what a loan costs
export const FEE = 2; // percent, for cash from a machine and for sending money by phone
export const FEE_MAX = 20;
export const feeOf = (n, percent) => Math.round(n * percent) / 100;
export const SEND_MIN = 1;

// ---- robbery ----
export const CITY_DAY = 480e3; // one city day in real milliseconds
export const ROB_LEVEL = 3; // from this level on you can rob people, and be robbed
export const GRAB = 2000; // how long a thief has to hold on
export const WARN = 1000; // you notice after this long, or straight away with a grown pet
export const REACH = 3.2; // how close a thief has to stand
export const RUN = 60e3; // time to get away
export const HEAD_START = 3500; // nobody can touch the thief right after the grab
export const TOUCH = 1.9;
export const SHARE = 25; // percent of the cash somebody carries
export const POOR = 40; // and from somebody without a home, who has nowhere to put it
export const KEEP = 20; // this much is never touched
export const ZIP_KEEP = 200; // and this much with a zip wallet on
export const ROB_MIN = 5; // smaller grabs are not worth it
export const AGAIN = 1; // city days before a thief can go after the same person again
export const GUARD = CITY_DAY / 2; // after a robbery nobody can rob the same person for this long
export const CAME = 8e3; // and nobody can be robbed right after they came in
export const FINE = 0.2; // what a caught thief pays the catcher, as a part of the bag
export const SLOW = 0.97; // a bag full of cash is heavy
export const RUSH = { time: 3, x: 1.25 }; // but right after the grab, and out of the smoke, a thief is quick
export const SMOKE = 2500; // one smoke bomb for every chase: nobody can touch the thief for this long
// The bag has a hole. After a few seconds banknotes start to fall out, down to half of them, and those go back to their owner.
export const FULL = 5e3; export const LEAK = 30e3;
export const keptOf = (bag, age) => Math.max(1, Math.floor(bag * (1 - 0.5 * Math.max(0, Math.min(1, (age - FULL) / LEAK)))));
// Where a thief can bring the bag. The scrapyard, unless it is just around the corner.
export const HIDEOUTS = [{ id: 'scrap', name: 'the scrapyard', at: [-31, -8.6] }, { id: 'pier', name: 'the fishing pier', at: [0, 31.5] }, { id: 'boats', name: 'the boat house', at: [88, 26.6] }];
export const FAR = 45;
export function hideoutFrom(x, z) { const d = (h) => Math.hypot(h.at[0] - x, h.at[1] - z); if (d(HIDEOUTS[0]) >= FAR) return HIDEOUTS[0]; return HIDEOUTS.slice(1).filter((h) => d(h) >= FAR).sort((a, b) => d(a) - d(b))[0] || HIDEOUTS[2]; }
export const HIDE_R = 5;
export const keeps = (s, keep = KEEP) => (s.wear?.waist === 'zip' ? Math.max(ZIP_KEEP, keep) : keep);
// What a thief would get from somebody right now. `rank` is the victim's: never more than about two shifts of their pay.
export function bagFrom(s, rank, share = SHARE, keep = KEEP) { const n = Math.floor(Math.min((s.cash * share) / 100, s.cash - keeps(s, keep), JOB_PAY[rank] * 2)); return n >= ROB_MIN ? n : 0; }
// How much cash somebody has to carry before anybody can take some.
export const robFrom = (s, share = SHARE, keep = KEEP) => Math.ceil(Math.max(keeps(s, keep) + ROB_MIN, (ROB_MIN * 100) / Math.max(1, share)));
// Whether (x, z) is behind somebody who stands at p and looks towards p.f.
export const behind = (p, x, z) => { const dx = x - p.x; const dz = z - p.z; const d = Math.hypot(dx, dz) || 1; return (dx * Math.sin(p.f) + dz * Math.cos(p.f)) / d < 0.45; };

// ---- Sly the raccoon ----
export const SLY = { run: 5.7, sneak: 3.4, x0: -58, x1: 66, z0: -7, z1: 8, from: 17, time: 26e3, hold: 2000, min: 60 };
