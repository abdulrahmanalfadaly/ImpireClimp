// Google's picture model, Nano Banana 3. Its only quality is the best one, so there is nothing to finish after choosing.
// Model, request and prices were checked in Google's docs on 2026-12-26:
//   https://aistudio.google.com/learn/nano-banana-3-developer-guide and https://aistudio.google.com/docs/pricing
import { MakerError, call } from './call.js';

export const NAME = 'Google Nano Banana 3';
export const KEY = { name: 'GEMINI_API_KEY', page: 'https://aistudio.google.com/api-keys', billing: 'https://aistudio.google.com/billing', wrong: (key) => (/^sk-/.test(key) ? 'This is not a Google key.' : null) };
export const BASE = 'https://generativelanguage.googleapis.com/v1beta';
export const MODEL = 'gemini-nano-banana-3';
export const STEPS = { draft: { model: MODEL } };
export const ATONCE = 1; // pictures in one request
// One picture is 1,120 tokens, or $0.0336. The model's thinking and the pictures it looks at come on top, so the guess is a little higher.
export const guess = (step, count) => 0.045 * count;
const USD = { input: 1.5e-6, words: 7.5e-6, picture: 30e-6 };

export function costOf(usage) {
  if (!usage) return null;
  const by = (list, name) => (list || []).filter((m) => m.modality === name).reduce((sum, m) => sum + (m.tokens || 0), 0);
  const out = usage.total_output_tokens || 0; const picture = Math.min(out, by(usage.output_tokens_by_modality, 'image'));
  // Without a breakdown, everything counts at the picture price. That is too high rather than too low.
  const words = usage.output_tokens_by_modality?.length ? out - picture : 0;
  return (usage.total_input_tokens || 0) * USD.input + (words + (usage.total_thought_tokens || 0)) * USD.words + (out - words) * USD.picture;
}

function explain(status, text) {
  if (status === 402 || /credits? (are|is) depleted|spend(ing)? (cap|limit)/i.test(text)) return { say: `There is no credit left at Google, or its spending limit was reached. See ${KEY.billing}` };
  if (status === 401 || /api.?key.{0,40}(not valid|invalid|expired|not found)/i.test(text)) return { say: `Google does not accept the key. Make a new one on ${KEY.page} and put it in again.` };
  if (/leaked/i.test(text)) return { say: `Google blocked this key because it was seen in public. Make a new one on ${KEY.page} and put it in again.` };
  if (status === 429 && /free.?tier|limit: 0\b/i.test(text)) return { say: `This key has no paid plan yet, and this model needs one. Set up billing on ${KEY.page}` };
  if (status === 403) return { say: `Google does not let this key make pictures. Check on ${KEY.page} that the key's project has billing set up.` };
  if (status === 404) return { say: `Google does not know the model ${MODEL} any more. makers/google.js needs a newer one.` };
  if (status === 429) return { say: 'Google is getting too many requests from this key. Try again in a few minutes.', again: true };
  if (status >= 500) return { say: 'Google has a problem right now. Try again later.', again: true };
  return { say: `Google did not accept the request (${status}).` };
}
const ask = (path, options, key, { base = BASE, ...more }) => call(base + path, options, { who: 'Google', key: { 'x-goog-api-key': key }, explain, ...more });

// Asks about the model, which is free. It does not show whether the key has a paid plan: only the first picture does.
export const check = (key, net = {}) => ask(`/models/${MODEL}`, { method: 'GET' }, key, { timeout: 30000, ...net });

export function body({ prompt, images = [], shape, clear }) {
  return {
    model: MODEL,
    input: [{ type: 'text', text: prompt }, ...images.map((b) => ({ type: 'image', mime_type: 'image/png', data: b.toString('base64') }))],
    response_format: { type: 'image', mime_type: 'image/png', aspect_ratio: shape, image_size: '1K', background: clear ? 'transparent' : 'opaque' },
    store: false, // Google keeps no copy for later turns
  };
}
export async function make(key, wish, count, net = {}) {
  const a = await ask('/interactions', { method: 'POST', body: JSON.stringify(body(wish)) }, key, net);
  const usd = costOf(a.usage) ?? guess('draft', 1);
  const picture = (a.steps || []).filter((s) => s.type === 'model_output').flatMap((s) => s.content || []).filter((b) => b.type === 'image' && b.data).at(-1);
  if (!picture) throw new MakerError('Google made no picture for these words. Change the words in plan.js and try again.', { stop: false, paid: true, usd });
  return { pictures: [Buffer.from(picture.data, 'base64')], usd };
}
