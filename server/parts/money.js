// The bank desk, the cash machines, and sending money from card to card by phone. Fees go to the next city project.
import { no, amt } from '../tools.js';
import { cents, fmt } from '../../public_html/play-online/js/net/rules.js';
import { atBank, atmAt, feeOf, SEND_MIN } from '../../public_html/play-online/js/net/money-rules.js';

// Where somebody stands: at the desk, at a machine, or nowhere that has to do with money.
const place = (c, r) => { const p = c.on.get(r.id)?.pos; return !p ? null : atBank(p.x, p.z) ? 'bank' : atmAt(p.x, p.z) ? 'atm' : null; };
const toCity = (c, fee) => { if (fee > 0) { c.fund = cents(c.fund + fee); c.fresh.city = true; } };
const shut = (c, r) => { const at = place(c, r); return !at ? 'Go to the bank or a cash machine first.' : at === 'atm' && c.isWanted(r.id) ? 'The machine does not trust you right now. You are wanted.' : null; };

export default {
  name: 'money',
  actions: {
    deposit(c, r, n) { const why = shut(c, r); return why ? no(why) : { got: r.deposit(amt(n)) }; },
    // Taking cash out is free at the bank and has a small fee at a machine.
    withdraw(c, r, n) { const why = shut(c, r); if (why) return no(why); const was = r.s.savings; const got = r.withdraw(amt(n), place(c, r) === 'atm' ? c.rules.fee : 0); const fee = cents(was - r.s.savings - got); toCity(c, fee); return { got, fee }; },
    send(c, r, id, n) {
      const o = c.folkById(id); if (!o || o === r) return no('Pick someone to send it to.'); n = amt(n); if (n < SEND_MIN) return no(`Send at least ${fmt(SEND_MIN)}.`); const fee = feeOf(n, c.rules.fee); if (n > r.own()) return no('You can only send money that is really yours.'); if (n + fee > r.s.savings + 0.001) return no(`You need ${fmt(cents(n + fee))} on your card for that, with the fee.`);
      r.s.savings = cents(r.s.savings - n - fee); r.book('out', 'given', n); if (fee) r.book('out', 'fees', fee); toCity(c, fee); o.link(); o.earn(n, 'sent'); r.s.given += n; o.s.given -= n; r.changed(); c.note({ kind: 'send', from: r.id, to: id, value: n }); c.send(id, { t: 'fx', type: 'sent', data: { name: r.s.player.name, n } }); c.push(o); return { n, fee };
    },
  },
};
