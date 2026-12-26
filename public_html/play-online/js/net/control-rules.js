// What the dashboard and the Admin button can do, by permission. The server checks every one of these again.
// A role is a name, a colour and a list of these permissions.
import { WISHES } from './pets-rules.js';
import { PLOTS, gateOf } from './homes-rules.js';
import { BUSY } from './together-rules.js';
import { SPOT } from './park-rules.js';
import { HOUSES_SQ } from './square-rules.js';
import { BOATHOUSE } from './sea-rules.js';
import { FEE, FEE_MAX, SHARE, POOR, KEEP } from './money-rules.js';

export const PERMS = {
  events: ['Start events', 'Coin rain, races, games, fires, busy hours, the city goal and hidden stars'],
  say: ['Send messages', 'To everybody, or to one person'],
  chat: ['Look after the chat', 'Read it, delete messages, block words and mute people'],
  remove: ['Remove people', 'Time-outs, removing somebody and letting them back in'],
  give: ['Give things', 'Money, items, pets, tickets, a higher rank and more, and undo it'],
  people: ['Fix players', 'Names, levels, trading, and taking things back'],
  money: ['Change prices', 'Every price in the game, trade values, how fast people earn, and loans'],
  city: ['Run the city', 'Weather, time, companies and city projects'],
  homes: ['Look after places', 'Houses, the hotel, stands, auctions, crews and the season'],
  log: ['See the history', 'Who gave, sold and changed what'],
  dash: ['Open the dashboard', 'With a name and password of their own. Without this they only have the Admin button in the game.'],
};
export const ROLE_COLORS = ['#ff5d47', '#2e7bff', '#12a871', '#8b5cf6', '#e0559b', '#c9731f', '#0e8fa8', '#1b2747'];
export const NEW_ROLE = { id: 'admin', name: 'Admin', color: '#ff5d47', can: ['events', 'say', 'chat', 'remove'] };
// The pages of the dashboard, and the permissions that open each one. The owner sees all of them.
export const PAGES = {
  city: ['City', null], events: ['Events', ['events']], players: ['Players', ['say', 'chat', 'remove', 'give', 'people']], money: ['Money and values', ['money']], prices: ['Prices', ['money']],
  homes: ['Homes and companies', ['homes', 'city']], crews: ['Crews and season', ['homes']], chat: ['Chat and history', ['chat', 'log']], accounts: ['Accounts and roles', []], settings: ['Settings', []],
};
export const pageOpen = (page, by) => { const need = PAGES[page]?.[1]; return need === undefined ? false : by.owner ? need?.length !== 0 || !!by.dash : need === null || need.some((p) => by.can.includes(p)); };

// ---- rules of the city that can be switched: normal value, and the permission that may change it (null is only the owner) ----
export const RULES = {
  rain: [true, 'events', 'Coin rain and street races'], busy: [true, 'events', 'Busy hours'], hide: [true, 'events', 'Hide and seek'], fires: [true, 'events', 'Fires in the city'], evening: [true, 'events', 'The evening event'], house: [true, 'events', 'A rare thing in the auction every day'],
  trades: [true, 'money', 'Trades between players'], gifts: [true, 'money', 'Presents'], loans: [true, 'money', 'Loans between friends'], trucks: [true, 'money', 'Food trucks'], market: [true, 'money', 'The market and auctions'], shares: [true, 'money', 'Buying, selling and giving shares'],
  sending: [true, 'money', 'Sending money by phone'], robbery: [true, 'money', 'Players can rob each other'], sly: [true, 'money', 'Sly the raccoon'],
  crews: [true, 'homes', 'Starting and joining crews'],
  chat: [true, 'chat', 'Chat'], join: [true, null, 'New people can join'], closed: [false, null, 'Closed for a break. Only people with a role can enter'], pause: [false, 'city', 'The day stands still'],
};
// Numbers that can be changed: normal value, lowest, highest, and what it is.
export const LIMITS = { fee: [FEE, 0, FEE_MAX, 'The fee at cash machines and for sending money, in percent'], share: [SHARE, 5, 50, 'How much of the cash a thief gets, in percent'], poor: [POOR, 5, 80, 'The same for somebody without a home, in percent'], keep: [KEEP, 0, 1000, 'Cash that can never be stolen, in dollars'] };
// How fast people earn: normal is 1.
export const SPEEDS = { work: ['Pay for team shifts in companies'], sea: ['Money for fish'], park: ['Fun Park tickets'], coins: ['Coins from coin rain'], levels: ['How fast levels go up'] };
export const SPEED_X = [[0.5, 'Half'], [1, 'Normal'], [2, 'Double'], [3, 'Triple']];
export const START = 50; export const START_MAX = 5000; export const PEOPLE_MAX = 200;
// Where people can be brought to. Taken from the areas themselves, so it stays right when the city changes.
export const PLACES = { fountain: ['the fountain', ...WISHES.fountain.at], street: ['Climb Street', -42, -5.6], homes: ['Homes', ...gateOf(PLOTS[2])], work: ['Work Town', ...BUSY.work.at], park: ['the Fun Park', ...SPOT.prizes], square: ['Market Square', ...HOUSES_SQ.museum.at], harbor: ['the harbor', BOATHOUSE[0], BOATHOUSE[1] - 3] };
