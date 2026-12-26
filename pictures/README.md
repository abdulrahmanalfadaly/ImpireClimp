# The picture maker

Makes pictures for Empire Climb ahead of time with Google's picture model, Nano Banana 3. Nothing in this folder runs while people play, and the game never sees the key.

## The key

1. Make a key on <https://aistudio.google.com/api-keys> and set up billing for it there. This model has no free plan, and the smallest payment is $5.
2. Double-click `Add Google picture key.bat` in the main folder, paste the key and press Enter.

The key is kept in `pictures/key.local.php`. Git ignores that file, and the maker refuses to save a key that Git would not ignore. Never put a key anywhere else.

## Making pictures

Run `npm ci` in this folder once. Then, from the main folder:

1. `node pictures/make.js make all --dry` shows the words and about what it will cost, and makes nothing.
2. `node pictures/make.js make all` makes three versions of everything in `plan.js`.
3. `node pictures/make.js sheet` puts them next to today's pictures, in `pictures/work/sheet.jpg`.
4. `node pictures/make.js pick pizza 2` chooses one. `change pizza "a blue roof"` makes a new version of it with one thing changed.
5. `node pictures/make.js style pizza` makes every new picture copy the style of that one. Commit `pictures/style.png`.
6. `node pictures/make.js put pizza` writes the small file into the game's folder, `public_html/play-online/tex/art/`. The game does not use these files by itself yet. Agree on the look first.

`node pictures/make.js list` shows how far everything is and what was spent.

## What keeps it cheap and light

- One picture is $0.0336, plus a little for the words and the pictures it looks at: about 4 cents. Prices were checked on 2026-12-26.
- The same request is never paid for twice. Only a changed request, or a higher `--count`, makes something new.
- It stops at `LIMIT_USD` in `plan.js`, which counts all pictures ever made from this folder. Google's own billing page has the exact number.
- A picture for the game is cut, made small and pressed until it fits the most that its kind may weigh, such as 40 KB for a building.

## Files

- `plan.js`: what to make, the shared style, sizes and limits
- `makers/google.js`: the only file that talks to Google. Another service needs a file with the same exports, and its name in `plan.js`.
- `work/`: the full-size pictures and what was spent. Git ignores it, so keep a copy if they matter.

`npm test` in this folder tests everything against a pretend Google, without a key and without cost.
