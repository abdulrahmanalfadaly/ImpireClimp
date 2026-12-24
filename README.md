# Empire Climb

A 3D browser game about building an empire from nothing: fix things up, sell them, save, invest and run your own shops.

## Play it on your computer

1. Start Apache in XAMPP.
2. Open the `public_html` folder in your browser. It takes you to the game in `public_html/play/`.

The game needs a web server because it loads JavaScript modules, but it has no database and nothing to build. Progress is saved in the browser you play in.

## Where things are

- `public_html/play/index.html`: the page that starts the game
- `public_html/play/js/`: the game code, starting from `main.js`
- `public_html/play/css/` and `fonts/`: the look of the menus
- `public_html/play/vendor/`: three.js, the 3D library

## The multiplayer version

This is a separate copy of the game in `public_html/play-online/`. Everyone lives in one shared city that the server in `server/` keeps running. It needs [Node](https://nodejs.org) 22.7 or newer and nothing else.

1. Run `node server/server.js` in this folder. It prints a link with the city's invite code.
2. Open the link and make a character. Anyone with the link can move in.

To play with people on your home Wi-Fi, double-click `Start multiplayer on home Wi-Fi.bat` instead. It shows one link for you and one for them. Press Enter in that window to stop.

Without extra options only this computer can join. These can be added at the end of the command:

- `--lan`: people on the same home network can join too. It prints the link to share with them.
- `--events`: coin rain, street races and live auctions.
- `--admin NAME`: makes that player the admin. Without it, the admin is the first player on the computer that runs the city.
- `--backups`: keeps a copy of the city from each of the last 14 days in `server/data/backups/`.

The city is saved in `server/data/city.json`, which stays out of Git. Progress from the single player game is not brought over.

- `public_html/play-online/js/net/values.js`: what everything is worth in a trade. Change a number and start the city again.
- `public_html/play-online/js/net/rules.js`: the rules that the game and the server share, such as wages, tips and how pets grow
- `public_html/play-online/js/net/`: the rest of the multiplayer code
- `server/city.js`: the city itself. The server decides everything, so nobody can cheat from their browser.

Run the tests with `npm test` in the `server` folder.
