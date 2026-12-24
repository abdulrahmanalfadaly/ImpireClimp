# Empire Climb

A 3D browser game for many players. Everyone lives in one shared city, where you fix things up, run shops, trade, give presents and show off what you own.

## Play it on your computer

The game runs from its own small server in `server/`. It needs [Node](https://nodejs.org) 22.7 or newer and nothing else.

1. Run `node server/server.js` in this folder. It prints a link with the city's invite code.
2. Open the link and make a character. Anyone with the link can move in.

To play with people on your home Wi-Fi, double-click `Start multiplayer on home Wi-Fi.bat` instead. It shows one link for you and one for them. Press Enter in that window to stop.

Without extra options only this computer can join. These can be added at the end of the command:

- `--lan`: people on the same home network can join too. It prints the link to share with them.
- `--events`: coin rain, street races and live auctions.
- `--admin NAME`: makes that player the admin. Without it, the admin is the first player on the computer that runs the city.
- `--backups`: keeps a copy of the city from each of the last 14 days in `server/data/backups/`.

The city is saved in `server/data/city.json`, which stays out of Git.

The admin has an Admin button on the phone in the game. It shows who is playing, removes people or lets them back in, and changes what things are worth in trades. The server refuses these actions from anyone else.

## Where things are

- `public_html/play-online/`: the game itself, starting from `js/main.js`
- `public_html/play-online/js/net/values.js`: what everything is normally worth in a trade. Changes made on the Admin page are saved in the city and win over this file.
- `public_html/play-online/js/net/rules.js`: the rules that the game and the server share, such as wages, tips and how pets grow
- `public_html/play-online/js/net/`: the rest of the code for playing together
- `server/city.js`: the city itself. The server decides everything, so nobody can cheat from their browser.

Run the tests with `npm test` in the `server` folder.
