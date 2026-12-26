// Talks to Google's picture model, Nano Banana 3. A different service needs a file like this one with the same exports, and its name in plan.js.
// Model, request and prices were checked in Google's docs on 2026-12-26:
//   https://aistudio.google.com/learn/nano-banana-3-developer-guide and https://aistudio.google.com/docs/pricing
export const NAME = 'Google Nano Banana 3';
export const KEY = { name: 'GEMINI_API_KEY', page: 'https://aistudio.google.com/api-keys', billing: 'https://aistudio.google.com/billing' };
export const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const MODEL = 'gemini-nano-banana-3';
// One picture is 1,120 tokens, or $0.0336. The model's thinking and the pictures it looks at come on top, so the guess is a little higher.
export const GUESS_USD = 0.045;
const USD = { input: 1.5e-6, words: 7.5e-6, picture: 30e-6 };

// `paid` tells whether the request may have cost something although no picture came back.
export class MakerError extends Error { constructor(message, { stop = true, paid = false, usd = 0 } = {}) { super(message); Object.assign(this, { stop, paid, usd }); } }

export function costOf(usage) {
  if (!usage) return null;
  const by = (list, name) => (list || []).filter((m) => m.modality === name).reduce((sum, m) => sum + (m.tokens || 0), 0);
  const out = usage.total_output_tokens || 0; const picture = Math.min(out, by(usage.output_tokens_by_modality, 'image'));
  // Without a breakdown, everything counts at the picture price. That is too high rather than too low.
  const words = usage.output_tokens_by_modality?.length ? out - picture : 0;
  return (usage.total_input_tokens || 0) * USD.input + (words + (usage.total_thought_tokens || 0)) * USD.words + (out - words) * USD.picture;
}

// What went wrong, in simple words. Google's own text is only used to tell the cases apart, because it can hold parts of the key.
function explain(status, text) {
  if (status === 402 || /credits? (are|is) depleted|spend(ing)? (cap|limit)/i.test(text)) return `There is no credit left at Google, or its spending limit was reached. Add credit on ${KEY.billing}`;
  if (status === 401 || /api.?key.{0,40}(not valid|invalid|expired|not found)/i.test(text)) return `Google does not accept the key. Make a new one on ${KEY.page} and put it in again.`;
  if (/leaked/i.test(text)) return `Google blocked this key because it was seen in public. Make a new one on ${KEY.page} and put it in again.`;
  if (status === 429 && /free.?tier|limit: 0\b/i.test(text)) return `This key has no paid plan yet, and this model needs one. Set up billing on ${KEY.page}`;
  if (status === 403) return `Google does not let this key make pictures. Check on ${KEY.page} that the key's project has billing set up.`;
  if (status === 404) return `Google does not know the model ${MODEL} any more. makers/google.js needs a newer one.`;
  if (status === 429) return 'Google is getting too many requests from this key. Try again in a few minutes.';
  if (status >= 500) return 'Google has a problem right now. Try again later.';
  return `Google did not accept the request (${status}).`;
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function call(url, options, { key, pause = 5000, tries = 4, timeout = 300000 }) {
  for (let n = 1; ; n++) {
    let res; let text;
    // The key goes in a header and never in the address, and is never sent on to another address.
    try { res = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(timeout), headers: { 'content-type': 'application/json', 'x-goog-api-key': key } }); text = await res.text(); }
    // The picture may have been made and paid for before the line broke, so this is not tried again by itself.
    catch (e) { const before = /ENOTFOUND|ECONNREFUSED|EAI_AGAIN/.test(e.cause?.code || ''); throw new MakerError(before ? 'No connection to Google. Check the internet and try again.' : 'The connection to Google broke before the answer was in. This try may have cost something.', { paid: !before }); }
    if (res.ok) { try { return JSON.parse(text); } catch { throw new MakerError('Google sent an answer that cannot be read.', { paid: true }); } }
    const why = explain(res.status, text); const again = [429, 500, 502, 503, 504].includes(res.status) && !/credit|paid plan/.test(why);
    if (!again || n >= tries) throw new MakerError(why);
    const after = Number(res.headers.get('retry-after')); await wait(after > 0 ? Math.min(after, 120) * 1000 : pause * 2 ** (n - 1));
  }
}

// Asks about the model, which is free. It does not show whether the key has a paid plan: only the first picture does.
export const check = (key, { base = BASE, ...more } = {}) => call(`${base}/models/${MODEL}`, { method: 'GET' }, { key, timeout: 30000, ...more });

export function body({ prompt, images = [], shape, clear }) {
  return {
    model: MODEL,
    input: [{ type: 'text', text: prompt }, ...images.map((b) => ({ type: 'image', mime_type: 'image/png', data: b.toString('base64') }))],
    response_format: { type: 'image', mime_type: 'image/png', aspect_ratio: shape, image_size: '1K', background: clear ? 'transparent' : 'opaque' },
    store: false, // Google keeps no copy for later turns
  };
}
export async function make(key, wish, { base = BASE, ...more } = {}) {
  const a = await call(`${base}/interactions`, { method: 'POST', body: JSON.stringify(body(wish)) }, { key, ...more });
  const usd = costOf(a.usage) ?? GUESS_USD;
  const blocks = (a.steps || []).filter((s) => s.type === 'model_output').flatMap((s) => s.content || []);
  const picture = blocks.filter((b) => b.type === 'image' && b.data).at(-1);
  if (!picture) throw new MakerError('Google made no picture for these words. Change the words in plan.js and try again.', { stop: false, paid: true, usd });
  return { bytes: Buffer.from(picture.data, 'base64'), usd };
}
