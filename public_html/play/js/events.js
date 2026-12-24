// Morning messages. Each one is a real money decision, and each choice says what it taught you.
// `make` returns the message and choices; `do` applies a choice and returns what happened.
import { BIZ } from './data.js';
import { fmt, nice } from './state.js';

const shops = (g) => Object.keys(g.s.biz).filter((id) => g.s.biz[id].open);
const topShop = (g) => shops(g).sort((a, b) => BIZ[b].cost - BIZ[a].cost)[0];
const paidBy = (r) => (r.borrowed > 0 ? ` You had to borrow ${fmt(r.borrowed)} to cover it.` : r.savings > 0 ? ' Your savings covered it.' : '');

export const EVENTS = {
  scam: {
    once: true, when: (g) => g.s.cash > 45,
    make(g) {
      const amt = g.scale(0.2, 20);
      return {
        from: 'Rico', look: 6, title: 'Double your money?',
        text: `Yo! I have a secret trading trick. Send me ${fmt(amt)} today and you get ${fmt(amt * 2)} tomorrow. Guaranteed. Only 2 spots left, so hurry!`,
        choices: [
          { label: `Send ${fmt(amt)}`, off: !g.canPay(amt), do: () => { g.spend(amt, 'events'); g.later(1, 'scamGone', { amt }); return { text: 'Sent. Rico says "easy money, talk tomorrow!"' }; } },
          { label: 'Ask how it makes money', do: () => ({ text: 'Rico types for a while, then writes "just trust me bro" and blocks you. You kept every dollar.', lesson: 'scam', good: true }) },
          { label: 'No thanks', do: () => ({ text: 'You left it on read. Two people from school sent him money and never heard back.', lesson: 'scam', good: true }) },
        ],
      };
    },
  },
  phone: {
    when: (g) => g.s.day > 3,
    make(g) {
      const amt = g.scale(0.06, 14);
      return {
        from: 'Phone Doctor', look: 3, title: 'Your screen cracked',
        text: `Ouch, that was a bad drop. I can fix it today for ${fmt(amt)}. If the crack spreads it will cost a lot more.`,
        choices: [
          { label: `Fix it now for ${fmt(amt)}`, do: () => { const r = g.bill(amt, 'repairs'); return { text: `Good as new.${paidBy(r)} Small problems are cheapest on day one.`, lesson: 'cushion', good: true }; } },
          { label: 'Put it off', do: () => { g.later(2, 'phoneWorse', { amt: nice(amt * 2.2) }); return { text: 'You stick some tape on it and hope.' }; } },
        ],
      };
    },
  },
  friend: {
    when: (g) => g.s.cash > 30,
    make(g) {
      const amt = g.scale(0.08, 15);
      const gift = Math.min(nice(amt / 2), Math.floor(g.s.cash));
      return {
        from: 'Maya', look: 5, title: 'Can you help me out?',
        text: `Hey, the school trip is Friday and I am ${fmt(amt)} short. Can I borrow it? I will pay you back, promise.`,
        choices: [
          { label: `Lend ${fmt(amt)}`, off: !g.canPay(amt), do: () => { g.spend(amt, 'events'); g.later(3, 'friendBack', { amt }); return { text: 'Maya is over the moon. You wrote it down, so neither of you forgets.', lesson: 'lend' }; } },
          { label: `Give ${fmt(gift)} as a gift`, do: () => { g.spend(gift, 'events'); g.trust(6); return { text: 'No debt between friends. Word gets around that you are kind.', lesson: 'lend', good: true }; } },
          { label: 'Say you cannot right now', do: () => ({ text: 'Maya understands. An honest no is better than a yes you regret.' }) },
        ],
      };
    },
  },
  wallet: {
    make(g) {
      const amt = g.scale(0.1, 18);
      return {
        from: 'You', look: -1, title: 'A wallet on the pavement',
        text: `There is ${fmt(amt)} inside and a library card with a name on it. Nobody saw you pick it up.`,
        choices: [
          { label: 'Return it', do: () => { g.trust(14); g.later(2, 'walletThanks', { amt: nice(amt * 0.4) }); return { text: 'The owner nearly cried. She told everyone on Climb Street about you.', lesson: 'trust', good: true }; } },
          { label: `Keep the ${fmt(amt)}`, do: () => { g.earn(amt, 'gifts'); g.trust(-16); return { text: 'You are richer today. But a neighbour saw it on a door camera, and fewer people stop at your shops.', lesson: 'trust' }; } },
        ],
      };
    },
  },
  trial: {
    once: true, when: (g) => g.s.day > 2,
    make(g) {
      const cost = g.scale(0.02, 3);
      return {
        from: 'GamePass Ultra', look: -2, title: 'Free for one day!',
        text: `Play 400 games free. After today it is just ${fmt(cost)} a day. Cancel any time in your phone.`,
        choices: [
          { label: 'Start the free trial', do: () => { g.s.subs.push({ name: 'GamePass Ultra', cost, from: g.s.day + 1 }); g.later(4, 'trialNag', { cost }); return { text: 'You had fun for an hour. Now, did you set a reminder to cancel?' }; } },
          { label: 'Skip it', do: () => ({ text: 'You have a business to run. The games will still be there later.', lesson: 'subs', good: true }) },
        ],
      };
    },
  },
  sneakers: {
    once: true, when: (g) => g.s.cash > 60,
    make(g) {
      const amt = g.scale(0.25, 45);
      return {
        from: 'Drop Alert', look: -2, title: 'Limited sneakers, today only',
        text: `The gold Climbers just dropped at ${fmt(amt)}. Everyone at school wants them. Gone by midnight!`,
        choices: [
          { label: `Buy them for ${fmt(amt)}`, off: !g.canPay(amt), do: () => { g.spend(amt, 'treats'); g.s.gold = true; return { text: 'They look incredible. Treats are fine when you choose them on purpose, and you know what it cost your next shop.', lesson: 'want' }; } },
          { label: 'Wait a day', do: () => { g.later(1, 'sneakerSale', { amt: nice(amt * 0.45) }); return { text: 'You add them to a list instead of the basket.', lesson: 'want', good: true }; } },
        ],
      };
    },
  },
  bulk: {
    when: (g) => shops(g).length > 0,
    make(g) {
      const id = topShop(g);
      const amt = nice(BIZ[id].cost * 0.12);
      return {
        from: 'Sami, Supplies', look: 4, title: 'Bulk deal',
        text: `I can do half price supplies for your ${BIZ[id].name} for 3 days. It is ${fmt(amt)} up front. Interested?`,
        choices: [
          { label: `Pay ${fmt(amt)}`, off: !g.canPay(amt), do: () => { g.spend(amt, 'supplies'); g.s.effects.push({ kind: 'unit', id, x: 0.5, days: 3, name: 'Half price supplies' }); return { text: 'Every sale now costs you half as much. It pays off if you sell a lot over the next 3 days.', lesson: 'bulk', good: true }; } },
          { label: 'Not this time', do: () => ({ text: 'A deal is only a deal if it fits your plan. You kept your cash free.', lesson: 'bulk' }) },
        ],
      };
    },
  },
  viral: {
    when: (g) => shops(g).length > 0,
    make(g) {
      const id = topShop(g);
      const amt = nice(BIZ[id].cost * 0.05);
      return {
        from: 'Kai', look: 2, title: 'You are trending',
        text: `Someone filmed your ${BIZ[id].name} and it blew up! What do we do with all these people?`,
        choices: [
          { label: `Hand out free samples (${fmt(amt)})`, off: !g.canPay(amt), do: () => { g.spend(amt, 'events'); g.trust(6); g.s.effects.push({ kind: 'demand', id, x: 1.5, days: 3, name: 'Trending' }); return { text: 'They loved it and came back with friends. Three busy days ahead.', lesson: 'trust', good: true }; } },
          { label: 'Do nothing special', do: () => { g.s.effects.push({ kind: 'demand', id, x: 1.3, days: 1, name: 'Trending' }); return { text: 'A good rush for one day. Attention fades fast if you do not give people a reason to return.' }; } },
        ],
      };
    },
  },
  insurance: {
    when: (g) => shops(g).length > 1 && g.s.insured === 0,
    make(g) {
      const amt = nice(shops(g).reduce((a, id) => a + BIZ[id].cost, 0) * 0.035);
      return {
        from: 'Harbour Insurance', look: 7, title: 'Storm season is coming',
        text: `For ${fmt(amt)} we cover every breakdown and storm for 6 days. Without cover, you pay for repairs yourself.`,
        choices: [
          { label: `Get covered for ${fmt(amt)}`, off: !g.canPay(amt), do: () => { g.spend(amt, 'events'); g.s.insured = 7; g.later(3, 'storm'); return { text: 'You are covered for 6 days. Sleep well.', lesson: 'insure', good: true }; } },
          { label: 'Take the risk', do: () => { g.later(3, 'storm'); return { text: 'You keep the money. Fingers crossed, and hopefully some savings too.' }; } },
        ],
      };
    },
  },
  raise: {
    when: (g) => Object.values(g.s.biz).some((b) => b.manager),
    make(g) {
      const id = shops(g).filter((k) => g.s.biz[k].manager).pop();
      const b = g.s.biz[id];
      const up = Math.max(2, nice(b.wage * 0.15));
      return {
        from: BIZ[id].boss, look: { lemon: 0, coffee: 4, bikes: 3, arcade: 5, flats: 1, studio: 7 }[id], title: 'Can we talk about my pay?',
        text: `I have run the ${BIZ[id].name} well and another place offered me more. Could you add ${fmt(up)} a day?`,
        choices: [
          { label: `Yes, add ${fmt(up)} a day`, do: () => { b.wage += up; g.s.effects.push({ kind: 'demand', id, x: 1.18, days: 6, name: 'Happy team' }); return { text: `${BIZ[id].boss} is thrilled, and customers can feel it.`, lesson: 'people', good: true }; } },
          { label: 'Not right now', do: () => { if (Math.random() < 0.55) { b.manager = false; return { text: `${BIZ[id].boss} left for the other job. You need to run the ${BIZ[id].name} yourself until you hire again.`, lesson: 'people' }; } return { text: `${BIZ[id].boss} is disappointed, but stays for now.`, lesson: 'people' }; } },
        ],
      };
    },
  },
  rival: {
    when: (g) => shops(g).length > 0,
    make(g) {
      const id = topShop(g);
      const amt = nice(BIZ[id].cost * 0.06);
      return {
        from: 'Lina', look: 0, title: 'New rival next door',
        text: `Someone opened right across from your ${BIZ[id].name} and they are cheaper than you. What is the plan?`,
        choices: [
          { label: `Make ours better (${fmt(amt)})`, off: !g.canPay(amt), do: () => { g.spend(amt, 'events'); g.trust(8); g.s.effects.push({ kind: 'demand', id, x: 1.12, days: 4, name: 'Better service' }); return { text: 'Faster service and a loyalty card. People pay a bit more for a place they like.', lesson: 'rival', good: true }; } },
          { label: 'Drop our price to the floor', do: () => { g.s.biz[id].price = Math.min(g.s.biz[id].price, Math.ceil((g.unitCost(id) * 1.25) / BIZ[id].step) * BIZ[id].step); return { text: 'You are busy again, but look at the profit on each sale. You can change the price back any time.', lesson: 'rival' }; } },
          { label: 'Ignore them', do: () => { g.s.effects.push({ kind: 'demand', id, x: 0.75, days: 4, name: 'New rival' }); return { text: 'Some customers drift over there for a few days.' }; } },
        ],
      };
    },
  },
  fair: {
    make(g) {
      const amt = g.scale(0.05, 10);
      return {
        from: 'Ms. Okoye', look: 3, title: 'School fair',
        text: `We are raising money for the science club. Would you sponsor a table for ${fmt(amt)}? Your name goes on the banner.`,
        choices: [
          { label: `Sponsor it for ${fmt(amt)}`, off: !g.canPay(amt), do: () => { g.spend(amt, 'events'); g.trust(10); return { text: 'Two hundred families saw your name. Giving back is also great marketing.', lesson: 'trust', good: true }; } },
          { label: 'Maybe next year', do: () => ({ text: 'No problem. You can only give what you can afford.' }) },
        ],
      };
    },
  },
};

// Things that land a few days after a choice.
export const LATER = {
  scamGone: (g, p) => ({ title: 'Rico is gone', text: `His account is deleted, and so is your ${fmt(p.amt)}. It was never an investment.`, lesson: 'scam' }),
  phoneWorse: (g, p) => { const r = g.bill(p.amt, 'repairs'); return { title: 'The screen died', text: `The crack spread overnight, so the repair cost ${fmt(p.amt)}.${paidBy(r)}`, lesson: 'cushion' }; },
  friendBack: (g, p) => {
    if (Math.random() < 0.75) { g.earn(p.amt, 'gifts'); g.trust(6); return { title: 'Maya paid you back', text: `All ${fmt(p.amt)}, plus a thank you card. That is a friend you can trust.`, good: true }; }
    return { title: 'Maya cannot pay yet', text: `She feels awful, but the ${fmt(p.amt)} is not coming back soon. Good thing it was money you could spare.`, lesson: 'lend' };
  },
  walletThanks: (g, p) => { g.earn(p.amt, 'gifts'); return { title: 'A thank you in the post', text: `The wallet's owner sent you ${fmt(p.amt)} and told all her friends.`, good: true, lesson: 'trust' }; },
  trialNag: (g, p) => (g.s.subs.some((x) => x.name === 'GamePass Ultra') ? { title: 'Still paying for that?', text: `GamePass Ultra has been taking ${fmt(p.cost)} every day. You can cancel it in your phone under Money.`, lesson: 'subs' } : null),
  sneakerSale: (g, p) => {
    if (!g.canPay(p.amt)) return { title: 'The hype is over', text: 'The "limited" sneakers are back in stock and half price. Nobody at school mentions them now.', good: true };
    return { title: 'The hype is over', text: `Those "limited" sneakers are back in stock at ${fmt(p.amt)}. You kept your money, and you hardly think about them now.`, good: true };
  },
  storm: (g) => {
    const list = shops(g);
    if (!list.length) return null;
    const amt = nice(list.reduce((a, id) => a + BIZ[id].cost, 0) * 0.07);
    g.s.weather = 'rain';
    if (g.s.insured > 0) return { title: 'The storm hit', text: `${fmt(amt)} of damage, and your insurance paid for all of it.`, good: true, lesson: 'insure' };
    const r = g.bill(amt, 'repairs');
    return { title: 'The storm hit', text: `${fmt(amt)} of damage to your shops.${paidBy(r)}`, lesson: 'insure' };
  },
};
