// Plants that grow in real hours, and the present at the fountain. Used by the server and by the browser.
import { FURNITURE, JOB_PAY } from '../content.js';
import { nice } from '../state.js';

const HOUR = 36e5;
export const PLANTS = Object.keys(FURNITURE).filter((id) => FURNITURE[id].grow);
export const isPlant = (id) => !!FURNITURE[id]?.grow;
export const PLANT_MAX = 6; // in one garden
export const RIPE = 3; // the last of four looks: just planted, small, in flower, ready
export const WATER = 0.25; // a visitor with water saves this part of the whole time, once for every harvest
export const WATER_TICKETS = 2;
export const growTime = (id) => FURNITURE[id].grow * HOUR;
export const stageOf = (it, now) => Math.max(0, Math.min(RIPE, Math.floor(((now - (it.t ?? now)) / growTime(it.id)) * RIPE)));
export const leftOf = (it, now) => Math.max(0, it.t + growTime(it.id) - now);
export const cropPay = (id, rank) => nice(JOB_PAY[rank] * FURNITURE[id].crop);
export const plantsIn = (list) => list.filter((i) => isPlant(i.id)).length;
// How long something still takes, in words.
export const waitWords = (ms) => { const m = Math.ceil(ms / 6e4); return m <= 1 ? 'a minute' : m < 60 ? `${m} minutes` : m < 90 ? 'an hour' : `${Math.round(m / 60)} hours`; };

// ---- one present every real day. A missed day never sends anybody back ----
export const PRESENT_AT = [-5.6, 20.4]; // clear of the pier sign, the cup and the places for the statues
// `pay` is compared with a street job.
export const WEEK = [{ pay: 1.5 }, { tickets: 20 }, { fur: 'berry' }, { pay: 3 }, { tickets: 45 }, { fur: 'sunflower' }, { egg: 'egg', pay: 5 }];
export const stepOf = (p) => (p?.n || 0) % WEEK.length;
export const presentPay = (g, rank) => (g.pay ? nice(JOB_PAY[rank] * g.pay) : 0);
