// What every picture service needs: sending a request without ever paying twice for it by accident.

// `paid` tells whether the request may have cost something although no picture came back. `stop` is false when only these words did not work.
export class MakerError extends Error { constructor(message, { stop = true, paid = false, usd = 0 } = {}) { super(message); Object.assign(this, { stop, paid, usd }); } }

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
// who: the name of the service. key: the headers with the key. explain(status, text): what went wrong in simple words, as { say, again, stop, paid }.
export async function call(url, options, { who, key, explain, pause = 5000, tries = 4, timeout = 300000 }) {
  for (let n = 1; ; n++) {
    let res; let text;
    // The key goes in a header and never in the address, and is never sent on to another address.
    try { res = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(timeout), headers: { 'content-type': 'application/json', ...key } }); text = await res.text(); }
    // The picture may have been made and paid for before the line broke, so this is not tried again by itself.
    catch (e) { const before = /ENOTFOUND|ECONNREFUSED|EAI_AGAIN/.test(e.cause?.code || ''); throw new MakerError(before ? `No connection to ${who}. Check the internet and try again.` : `The connection to ${who} broke before the answer was in. This try may have cost something.`, { paid: !before }); }
    if (res.ok) { try { return JSON.parse(text); } catch { throw new MakerError(`${who} sent an answer that cannot be read.`, { paid: true }); } }
    // The service's own text is only used to tell the cases apart, because it can hold parts of the key.
    const why = explain(res.status, text); if (!why.again || n >= tries) throw new MakerError(why.say, why);
    const after = Number(res.headers.get('retry-after')); await wait(after > 0 ? Math.min(after, 120) * 1000 : pause * 2 ** (n - 1));
  }
}
