// OpenAI's picture models. Versions to choose from are cheap ones, and only the chosen one is made again in good quality.
// Checked on 2026-12-26. Request: https://developers.openai.com/api/reference/resources/images and OpenAI's own library, openai 7.82.1.
// Prices for a million tokens: https://developers.openai.com/api/docs/pricing
import { MakerError, call } from './call.js';

export const NAME = 'OpenAI';
export const KEY = { name: 'OPENAI_API_KEY', page: 'https://platform.openai.com/api-keys', billing: 'https://platform.openai.com/settings/organization/billing/overview', wrong: (key) => (/^sk-/.test(key) ? null : 'This is not an OpenAI key. Those start with "sk-".') };
export const BASE = 'https://api.openai.com/v1';
export const STEPS = { draft: { model: 'gpt-image-2.5-flare', quality: 'low' }, finish: { model: 'gpt-image-2.6-sunburst', quality: 'high' } };
export const ATONCE = 10; // pictures in one request
const USD = { words: 5e-6, look: 8e-6, picture: 30e-6 };
// About what one square picture costs, plus what it may cost that the model looks at pictures and reads the words.
// OpenAI does not list how much looking costs, so that part is a careful guess. After the first one, make.js uses what it really cost.
const PICTURE = { draft: 0.006, finish: 0.053 }; const LOOK = 0.06; const WORDS = 0.003;
export const guess = (step, count, looks = true) => PICTURE[step] * count + WORDS + (looks ? LOOK : 0);
const SIZES = { '1:1': '1024x1024', '16:9': '1536x864' };

export function costOf(usage) {
  if (!usage) return null;
  const input = usage.input_tokens || 0; const words = Math.min(input, usage.input_tokens_details?.text_tokens || 0);
  return words * USD.words + (input - words) * USD.look + (usage.output_tokens || 0) * USD.picture;
}

function explain(status, text) {
  let e = {}; try { e = JSON.parse(text).error || {}; } catch { /* not from OpenAI itself */ } const code = `${e.code || ''} ${e.type || ''}`; const words = e.message || '';
  if (/insufficient_quota|credit_balance|spend_limit|usage_limit|billing/.test(code)) return { say: `OpenAI says that the credit is used up or a spending limit was reached. See ${KEY.billing}` };
  if (/must be verified|verify organization/i.test(words)) return { say: 'OpenAI first wants to check who you are before this model can be used. It is under "Verify Organization" on https://platform.openai.com/settings/organization/general' };
  if (/moderation|content_policy|invalid_prompt/.test(code)) return { say: 'OpenAI did not want to make a picture for these words. Change the words in plan.js and try again.', stop: false };
  if (/missing scopes|insufficient permissions/i.test(words)) return { say: `This key may not do everything it needs. Make one with the permission "All" on ${KEY.page}` };
  if (status === 401) return { say: `OpenAI does not accept the key. Make a new one on ${KEY.page} and put it in again.` };
  if (/model_not_found/.test(code) || status === 404) return { say: 'This key cannot use the picture model named in makers/openai.js.' };
  if (status === 403) return { say: 'OpenAI does not let this key do that.' };
  if (status === 429) return { say: 'OpenAI is getting too many requests from this key. Try again in a few minutes.', again: true };
  if (status === 503) return { say: 'OpenAI is too busy right now. Try again later.', again: true };
  // With other faults the picture may still have been made, so they are not tried again by themselves.
  if (status >= 500) return { say: 'OpenAI has a problem right now. This try may have cost something.', paid: true };
  return { say: `OpenAI did not accept the request (${status}${/^[a-z_]+$/.test(e.code || '') ? `, ${e.code}` : ''}).` };
}
const ask = (path, options, key, { base = BASE, ...more }) => call(base + path, options, { who: 'OpenAI', key: { authorization: `Bearer ${key}` }, explain, ...more });

// Asks about both models, which is free. It does not show the credit: only the first picture does.
export const check = async (key, net = {}) => { for (const { model } of Object.values(STEPS)) await ask(`/models/${model}`, { method: 'GET' }, key, { timeout: 30000, ...net }); };

export function body({ prompt, images, shape, clear, step }, count) {
  const look = images.length ? { images: images.map((b) => ({ image_url: `data:image/png;base64,${b.toString('base64')}` })), store: false } : {};
  return { ...STEPS[step], prompt, ...look, size: SIZES[shape], background: clear ? 'transparent' : 'opaque', output_format: 'png', n: count };
}
// Asks for all of them at once, so the words and pictures to look at are sent only once.
export async function make(key, wish, count, net = {}) {
  const a = await ask(wish.images.length ? '/images/edits' : '/images/generations', { method: 'POST', body: JSON.stringify(body(wish, count)) }, key, net);
  const usd = costOf(a.usage) ?? guess(wish.step, count, wish.images.length > 0); const pictures = (a.data || []).filter((d) => d.b64_json).map((d) => Buffer.from(d.b64_json, 'base64'));
  if (!pictures.length) throw new MakerError('OpenAI made no picture for these words. Change the words in plan.js and try again.', { stop: false, paid: true, usd });
  return { pictures, usd };
}
