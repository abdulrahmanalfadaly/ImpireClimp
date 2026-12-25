// The rules of Market Square, shared by the server and the browser: stands, auctions, the museum and the gift shop.
import { nice } from '../state.js';

// Places for a stand: x, z.
export const STANDS = [[-12, -78], [12, -78], [-20, -78], [20, -78], [-28, -78], [28, -78], [-12, -64], [12, -64], [-20, -64], [20, -64], [-28, -64], [28, -64]];
export const STAND_COLORS = ['#ff5d47', '#2e7bff', '#22c58b', '#8b5cf6', '#ffc83d', '#ff7eb6'];
export const STAND_EXTRA = 4; // more things you can sell once you have a stand
export const STAND_DAYS = 3; // real days away before somebody else may have your stand
export const BUNDLE = 4; // things in one listing or one lot

export const LOTS_EACH = 2;
export const LOT_SECONDS = 45;
export const LOT_EXTRA = 9; // a late bid keeps the auction open at least this long
export let LOT_FEE = 0.05; export const setLotFee = (n) => { LOT_FEE = n; }; // the auction house keeps this for the next city project
export const nextBid = (sale) => (sale.top ? Math.max(sale.bid + 1, nice(sale.bid * 1.1)) : sale.bid);

export const CASES = 12; // glass cases in the museum
export const LENT_MAX = 2;
export const visitPay = (value) => Math.max(1, Math.min(150, nice(value * 0.01)));

// Where the buildings are and where you stand in front of them.
export const HOUSES_SQ = { auctionhall: { x: -24, z: -96, at: [-24, -87.6], name: 'Auction House', note: 'Sell to the highest bidder' }, museum: { x: 4, z: -97, at: [4, -88], name: 'City Museum', note: 'The rarest things in the city' }, giftshop: { x: 28, z: -95, at: [28, -87.6], name: 'Gift Shop', note: 'Things you can only give away' } };
