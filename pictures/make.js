// Makes pictures for the game ahead of time, while building it. Nothing here runs while people play.
// Run `node pictures/make.js` to see the commands. README.md in this folder explains the steps.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import * as plan from './plan.js';
import { askHidden, readKey, saveKey, wrongKey } from './key.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const HELP = `The picture maker for Empire Climb

  key                    put in the key of the picture service, and check it for free
  check                  check the key again, for free
  list                   every picture in plan.js, how far it is, and the money spent
  make <name> | all      make versions to choose from      --count 3   --dry (show words and cost only)
  finish <name>          make the picked one again in good quality, as a new version      --dry
  change <name> "..."    make a new version of the picked one with one thing changed      --dry
  sheet [name]           put all versions on one picture: work/sheet.jpg
  pick <name> <number>   choose a version
  style <name>           from now on, every new picture copies the style of this picked one
  put <name>             make the picked one small and put it in the game's folder`;

const money = (usd) => `$${usd.toFixed(usd < 1 ? 3 : 2)}`;
const write = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(`${file}.new`, data); fs.renameSync(`${file}.new`, file); };

// Tests give their own folders, picture service and plan.
export async function run(argv, { root = path.join(here, '..'), dir = here, say = console.log, ask = askHidden, net = {}, plan: p = plan, maker } = {}) {
  const { values: opt, positionals: [command, name, ...rest] } = parseArgs({ args: argv, allowPositionals: true, options: { count: { type: 'string' }, dry: { type: 'boolean' } } });
  maker ||= await import(`./makers/${p.MAKER}.js`);
  const game = path.join(root, 'public_html/play-online/tex'); const work = path.join(dir, 'work'); const keyFile = path.join(dir, 'key.local.php'); const styleFile = path.join(dir, 'style.png'); const stateFile = path.join(work, 'state.json');
  // made: every version of each picture, with its number. picked: the chosen number. spent: what every try cost.
  const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : { made: {}, picked: {}, spent: [] };
  const save = () => write(stateFile, JSON.stringify(state, null, 1));
  const mine = () => state.spent.filter((s) => s.maker === maker.NAME); const spent = () => mine().reduce((sum, s) => sum + s.usd, 0);
  // About what a request will cost: the service's own guess at first, and later what the last ones really cost.
  const guess = ({ step, images }, count) => { const looks = images.length > 0; const last = mine().filter((s) => s.ok && s.step === step && s.looks === looks).slice(-4); return last.length ? Math.max(...last.map((s) => s.usd / s.count)) * count * 1.1 : maker.guess(step, count, looks); };
  const fileOf = (id, v) => path.join(work, `${id}-${v.n}.png`);
  const item = (id) => { if (!Object.hasOwn(p.ITEMS, id ?? '')) throw new Error(`There is no "${id ?? ''}" in plan.js. There are: ${Object.keys(p.ITEMS).join(', ')}`); return { ...p.ITEMS[id], ...p.KINDS[p.ITEMS[id].kind] }; };
  const pickedOf = (id) => { item(id); const v = (state.made[id] || []).find((m) => m.n === state.picked[id]); if (!v) throw new Error(`No version of ${id} is picked yet.`); return v; };
  const theKey = () => { const key = readKey(keyFile, maker.KEY.name); if (!key) throw new Error('There is no key yet. Double-click "Add picture key.bat" in the game folder.'); return key; };
  const checkKey = async (key) => { await maker.check(key, net); say(`The key works with ${maker.NAME}. Whether there is credit only shows with the first picture.`); };

  // The words and pictures for one request. Its mark is the same only when everything is the same.
  async function wish(id, step, change) {
    const it = item(id); const { toLookAt } = await import('./image.js'); const images = []; const about = []; const show = async (file, text, size = 512) => { images.push(await toLookAt(file, size)); about.push(`Picture ${images.length} ${text}`); };
    if (change) await show(fileOf(id, pickedOf(id)), 'is the one to change.', 1024);
    else if (step === 'finish') await show(fileOf(id, pickedOf(id)), 'is the draft that was chosen. Make the same picture again as the finished version: same building or object, same parts, colours, angle and place in the picture, but with clean edges, crisp details and perfectly spelled text.', 1024);
    else if (it.like) await show(path.join(game, 't', `${it.like}.webp`), 'shows how it looks in the game today. Keep its main shapes, colours and angle, so players know it again, but make it richer and more beautiful.');
    if (!change && step !== 'finish' && fs.existsSync(styleFile)) await show(styleFile, 'is only an example of the art style. Copy its style, light and materials exactly, but nothing of what it shows.');
    const words = it.words?.length ? `The only text in the picture, spelled exactly like this and each once: ${it.words.map((w) => `"${w}"`).join(' and ')}.` : 'No text, letters or numbers anywhere.';
    const prompt = [...(change ? [...about, `Change only this: ${change}`, 'Keep everything else exactly the same: shapes, colours, angle, size, light and text.', p.STYLE] : [it.ask, it.frame, ...about, p.STYLE, words])].filter(Boolean).join('\n\n');
    const mark = createHash('sha256').update(JSON.stringify([maker.STEPS[step], prompt, it.shape, it.clear])); for (const b of images) mark.update(b);
    return { prompt, images, step, shape: it.shape, clear: it.clear, mark: mark.digest('hex').slice(0, 16) };
  }
  // Makes as many as are still missing. The same request with the same count makes nothing new and costs nothing.
  async function produce(id, w, count, note) {
    const have = (state.made[id] || []).filter((v) => v.mark === w.mark); const missing = Math.max(0, count - have.length);
    if (have.length) say(`${id}: ${have.length} already made (${have.map((v) => `number ${v.n}`).join(', ')}), not paid for again.`);
    if (opt.dry) { const usd = missing && guess(w, missing); say(`${id}: would make ${missing}, at most about ${money(usd)}. The words:\n\n${w.prompt}\n`); return usd; }
    for (let left = missing; left > 0;) {
      const now = Math.min(left, maker.ATONCE);
      if (spent() + guess(w, now) > p.LIMIT_USD) throw new Error(`Stopped: ${money(spent())} is spent, and the next pictures could go over the limit of ${money(p.LIMIT_USD)} in plan.js.`);
      let made; const log = (usd, ok, n) => { state.spent.push({ at: new Date().toISOString(), maker: maker.NAME, step: w.step, looks: w.images.length > 0, id, count: n, usd, ok }); save(); };
      try { made = await maker.make(theKey(), w, now, net); } catch (e) { if (e.paid) log(e.usd || guess(w, now), false, now); if (e.stop === false) { say(`${id}: ${e.message}`); return 0; } throw e; }
      const { isClear } = await import('./image.js'); const each = made.usd / made.pictures.length;
      // First written down, then looked at: a paid picture is never lost.
      const fresh = made.pictures.map((bytes) => { const v = { n: Math.max(0, ...(state.made[id] || []).map((m) => m.n)) + 1, mark: w.mark, step: w.step, note }; write(fileOf(id, v), bytes); (state.made[id] ||= []).push(v); return [v, bytes]; }); log(made.usd, true, fresh.length);
      for (const [v, bytes] of fresh) { const bad = w.clear && !(await isClear(bytes)); if (bad) { v.bad = 'background not see-through'; save(); } say(`${id}: number ${v.n} is made, ${money(each)}${bad ? '. Its background is NOT see-through, so it does not fit the game' : ''}`); }
      left -= fresh.length;
    }
    return 0;
  }

  const commands = {
    async key() {
      say(`Your key stays on this computer, in ${path.relative(root, keyFile)}. It never goes to GitHub or into the game.\nGet it on ${maker.KEY.page}\n`);
      const key = await ask('Paste the key here and press Enter: '); const wrong = wrongKey(key, maker.KEY.wrong); if (wrong) throw new Error(`${wrong} Nothing was saved.`);
      saveKey(keyFile, maker.KEY.name, key); say('Saved.'); await checkKey(key);
    },
    check: () => checkKey(theKey()),
    list() {
      for (const id of Object.keys(p.ITEMS)) { const n = (state.made[id] || []).length; say(`${id.padEnd(12)} ${p.ITEMS[id].kind.padEnd(10)} ${n ? `${n} made` : 'not made'}${state.picked[id] ? `, number ${state.picked[id]} picked` : ''}${fs.existsSync(path.join(game, 'art', `${id}.webp`)) ? ', in the game folder' : ''}`); }
      say(`\nSpent so far: ${money(spent())} of ${money(p.LIMIT_USD)}. The exact number: ${maker.KEY.billing}`);
    },
    async make() {
      const count = Number(opt.count ?? p.COUNT); if (!Number.isInteger(count) || count < 1 || count > 10) throw new Error('--count must be from 1 to 10.');
      const ids = name === 'all' ? Object.keys(p.ITEMS).filter((id) => !state.picked[id]) : [name]; ids.forEach(item); let total = 0;
      for (const id of ids) total += await produce(id, await wish(id, 'draft'), count);
      say(opt.dry ? `Together at most about ${money(total)}. Nothing was made.` : `Spent so far: ${money(spent())} of ${money(p.LIMIT_USD)}.`);
    },
    async change() { const what = rest.join(' ').trim(); if (!what) throw new Error('Say what to change, for example: change presents "a blue ribbon"'); await produce(name, await wish(name, 'draft', what), 1, what); },
    async finish() { if (!maker.STEPS.finish) throw new Error(`${maker.NAME} has only one quality, so there is nothing to finish.`); const v = pickedOf(name); if (v.step === 'finish') throw new Error(`Number ${v.n} of ${name} is finished already.`); await produce(name, await wish(name, 'finish'), 1); },
    async sheet() {
      const { sheet } = await import('./image.js'); const ids = (name ? [name] : Object.keys(p.ITEMS)).filter((id) => { item(id); return state.made[id]?.length; }); if (!ids.length) throw new Error('Nothing is made yet.');
      const lines = (where) => { const [file, id] = where.split(' '); return fs.readFileSync(path.join(game, '../js', file), 'utf8').match(new RegExp(`\\b${id}: '(<[^']+)'`))?.[1]; };
      const today = ({ today: d, on }) => (d && lines(d) ? [{ label: 'in the game now', on, part: 0.586, bytes: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 24 24" fill="none" stroke="#1b2747" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${lines(d)}</svg>`) }] : []);
      const rows = ids.map((id) => ({ title: id, cells: [...today(p.ITEMS[id]), ...(p.ITEMS[id].like ? [{ label: 'in the game now', bytes: fs.readFileSync(path.join(game, 't', `${p.ITEMS[id].like}.webp`)) }] : []), ...state.made[id].map((v) => ({ label: `number ${v.n}${v.step === 'finish' ? ', finished' : ''}${v.bad ? ' (does not fit)' : ''}`, on: p.ITEMS[id].on, bytes: fs.readFileSync(fileOf(id, v)), picked: state.picked[id] === v.n }))] }));
      const file = path.join(work, 'sheet.jpg'); write(file, await sheet(rows)); say(file);
    },
    pick() { item(name); const n = Number(rest[0]); const v = (state.made[name] || []).find((m) => m.n === n); if (!v) throw new Error(`There is no number ${rest[0] ?? ''} of ${name}.`); if (v.bad) throw new Error(`Number ${n} does not fit: ${v.bad}.`); state.picked[name] = n; save(); say(`${name}: number ${n} is picked.`); },
    async style() { const v = pickedOf(name); const { toLookAt } = await import('./image.js'); write(styleFile, await toLookAt(fileOf(name, v), 768)); say(`New pictures now copy the style of ${name}, number ${v.n}. Commit pictures/style.png to keep it.`); },
    async put() {
      const v = pickedOf(name); const { forGame } = await import('./image.js'); const it = item(name); const r = await forGame(fs.readFileSync(fileOf(name, v)), it); const kb = (r.bytes.length / 1024).toFixed(1);
      if (!r.fits) throw new Error(`${name} is still ${kb} KB, and ${it.kb} KB is the most for a ${it.kind}. It was not put in the game.`);
      const art = path.join(game, 'art'); write(path.join(art, `${name}.webp`), r.bytes); const all = fs.readdirSync(art).filter((f) => f.endsWith('.webp')).sort();
      write(path.join(art, 'list.json'), JSON.stringify(all.map((f) => f.slice(0, -5)))); say(`${name}: ${kb} KB, ${it.game.join(' x ')}. All made pictures together: ${(all.reduce((sum, f) => sum + fs.statSync(path.join(art, f)).size, 0) / 1024).toFixed(0)} KB.`);
    },
  };
  if (!command) return say(HELP);
  if (!Object.hasOwn(commands, command)) throw new Error(`There is no command "${command}".\n\n${HELP}`);
  await commands[command]();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2)).catch((e) => { console.error(e.code === 'ERR_MODULE_NOT_FOUND' && /sharp/.test(e.message) ? 'One part is missing. Run "npm ci" in the pictures folder once.' : e.message); process.exitCode = 1; });
}
