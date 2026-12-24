# Empire Climb

A 3D browser game for many players. Everyone lives in one shared city, where you fix things up, run shops, trade, give presents and show off what you own.

## What there is to do

- **City centre:** repair and sell things, buy slices of shops, do jobs, and win the weekly crew cup.
- **Homes:** buy a house on a street, decorate it and its garden, open it to visitors and collect likes. You can also rent one, or buy a second house and rent it out to somebody else.
- **Market Square:** your own stand, live auctions, a museum for your rarest things and a gift shop.
- **Fun Park:** kart races, the colour floor, a money quiz, a big wheel and prizes for tickets.
- **Work Town:** shifts as a team in a pizza kitchen, a toy factory, a farm and a fire yard.
- **Harbor and Treasure Island:** boats with seats for friends, fishing together and treasure maps.
- **Everywhere:** pets to hatch and raise, trading, presents, ten hidden stars a day, a goal for the whole city, titles, crews, loans between friends, and a season every month with cups to win.

The Play and Today pages on the phone in the game show what is going on and take you there.

## Play it on your computer

The game runs from its own small server in `server/`. It needs [Node](https://nodejs.org) 22.7 or newer and nothing else.

1. Run `node server/server.js` in this folder. It prints a link with the city's invite code.
2. Open the link and make a character. Anyone with the link can move in.

To play with people on your home Wi-Fi, double-click `Start multiplayer on home Wi-Fi.bat` instead. It shows one link for you and one for them. Press Enter in that window to stop.

Without extra options only this computer can join. These can be added at the end of the command:

- `--lan`: people on the same home network can join too. It prints the link to share with them.
- `--calm`: no coin rain, street races or busy hours.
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
- `server/parts/`: one file for each area of the city. Each has matching files in `js/net/`: its rules, and how it looks.

Run the tests with `npm test` in the `server` folder.
