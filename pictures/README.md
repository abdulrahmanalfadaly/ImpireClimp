# The picture maker

Makes pictures for Empire Climb ahead of time with an AI picture service. It uses OpenAI now, and Google's Nano Banana 3 is ready as a second choice. Nothing in this folder runs while people play, and the game never sees a key.

## The key

1. Make a key on <https://platform.openai.com/api-keys>. The credit for it is separate from a ChatGPT subscription.
2. Double-click `Add picture key.bat` in the main folder, paste the key and press Enter.

The key is kept in `pictures/key.local.php`, next to a Google key if there is one. Git ignores that file, and the maker refuses to save a key that Git would not ignore. Never put a key anywhere else.

To change the service, set `MAKER` in `plan.js` to `openai` or `google`, and set `LIMIT_USD` to what that service may cost.

## Making pictures

Run `npm ci` in this folder once. Then, from the main folder:

1. `node pictures/make.js make all --dry` shows the words and about what it will cost, and makes nothing.
2. `node pictures/make.js make all` makes two cheap versions of everything in `plan.js`.
3. `node pictures/make.js sheet` puts them next to today's pictures, in `pictures/work/sheet.jpg`.
4. `node pictures/make.js pick presents 2` chooses one. `change presents "a blue ribbon"` makes a new version of it with one thing changed.
5. `node pictures/make.js finish presents` makes the chosen one again in good quality, as a new version. Pick that one if it is good.
6. `node pictures/make.js style presents` makes every new picture copy the style of that one. Commit `pictures/style.png`.
7. `node pictures/make.js put presents` writes the small file into the game's folder, `public_html/play-online/tex/art/`. The game does not use these files by itself yet. Agree on the look first.

`node pictures/make.js list` shows how far everything is and what was spent.

## What keeps it cheap and light

- Versions to choose from are made with a cheap model, and only the chosen one in good quality: about $0.006 and $0.05 with OpenAI, plus what it costs to look at the example pictures. Prices were checked on 2026-12-26.
- The same request is never paid for twice. Only a changed request, or a higher `--count`, makes something new.
- It stops at `LIMIT_USD` in `plan.js`, which counts everything made with the same service from this folder. `list` shows the page with the exact number.
- A picture for the game is cut, made small and pressed until it fits the most that its kind may weigh, such as 16 KB for an icon.

## Files

- `plan.js`: what to make, the shared style, sizes and limits
- `makers/openai.js` and `makers/google.js`: the only files that know a service. Another one needs a file with the same exports.
- `work/`: the full-size pictures and what was spent. Git ignores it, so keep a copy if they matter.

`npm test` in this folder tests everything against a pretend OpenAI and Google, without a key and without cost.
