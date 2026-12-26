# Empire Climb

A 3D browser game for many players. Everyone lives in one shared city, where you fix things up, own companies, trade, give presents and show off what you own.

## What there is to do

- **City centre:** repair and sell things, do street jobs, buy companies, and reach a weekly goal with a crew of two or three friends to get the cup. Jump off the city tower with a glider and fly through golden rings to a target: the wind changes every ten minutes, and a taller tower gives a longer flight.
- **Companies:** eight buildings with a FOR SALE sign, from a cafe for $3,000 to the Skyline Studio for $2,000,000. You buy one once, alone or together with others, and give it your own name and colour. It earns by itself every night, and more when players work there. Each company has 100 shares: sell them, give them away, or buy into somebody else's company. The price of a share follows how well the company does. Whoever has the most shares is the boss. Everybody can run one company at first, and one more with each rank.
- **Inside your company:** walk into any company that somebody owns and see its customers. The boss can decorate it and choose three things to sell. A menu that fits the weather brings up to 10% more customers, and a bad one costs nothing.
- **Homes:** everybody starts homeless, which costs nothing, but tired people earn 10% less. A room in the hotel is open once a player owns the hotel, and its guests earn 10% more. A house of your own can be decorated and visited, and collects likes, and its living costs climb with your rank.
- **Sounds:** every area has its own music, you hear footsteps, and the settings have a slider for the music and one for the sounds.
- **A collection book:** every rare thing, pet, outfit, fish and mural you ever found, with empty places for the rest and a golden trophy for each full page.
- **An evening event:** once a day, at a time set on the dashboard, one big event starts for everybody and ends with a party at the fountain.
- **A present every day:** at the fountain, better each day for a week, and a missed day never sends you back. Strawberries, sunflowers and pumpkins in your garden grow in real hours, and a visitor can water them.
- **Your look:** the wardrobe on the phone changes your hair, skin, shirt, trousers and shoes whenever you like, and keeps six outfits.
- **Photos:** the Photo app, P or the camera button in a home shows you from the front, without buttons on the screen. Pick one of twelve poses, let friends stand next to you, and save the picture.
- **Market Square:** your own stand, live auctions, a museum for your rarest things and a gift shop. Hide and seek starts there now and then: stand in the gold ring, and turn into a bush, a bin or a bench while somebody looks for you.
- **A long climb:** six ranks: Dreamer, Hustler, Boss, Leader, Legend and The GOAT. The last three ask for deeds as well as money, such as running two companies or winning a season cup. "Your climb" on the phone shows what is next. The GOAT gets a golden statue by the fountain and a party for the whole city. The owner can also start a party on the dashboard, under Events.
- **Your own food truck:** buy it in your garage, drive it anywhere, park and open the window. Townspeople and other players come to eat, and you cook for them with your own name, colour and price. Some places are busier than others, and one is always very hungry.
- **Fun Park:** kart races, the colour floor, a money quiz, a big wheel and prizes for tickets.
- **Work Town:** the pizza kitchen, the toy factory and the farm. When their owner is hiring, players work there as a team. The fire station is here too.
- **City fires:** now and then a building burns. Get water at a red hydrant, put it out together, and everybody who helped is paid.
- **Harbor and Treasure Island:** boats with seats for friends, fishing together and treasure maps.
- **Money:** your bank card pays for places, savings grow at night, and the bank gives loans, and cash is for people. There are cash machines at Market Square and the harbor, and the bank is in the centre. Only cash can be stolen (homeless people lose more of it), and anybody can catch the thief and bring it back. From level 3 you can rob and be robbed, by holding F behind somebody, and F during the chase throws a smoke bomb. Robbery, fees and limits can be changed on the dashboard.
- **The beach:** jumping courses over the water. One belongs to the city and is free. You can rent a place, build your own course from nine kinds of pieces, finish it once to show that it can be done, and ask others for money to try it. Townspeople come too.
- **Everywhere:** the space key jumps, with a round button for it on phones. There are pets to hatch and raise, trading, presents, ten hidden stars a day, a goal for the whole city, titles, crews, loans between friends, and a season every month with cups to win.

The Play and Today pages on the phone in the game show what is going on and take you there. When something starts, its announcement has a Teleport button that brings you to it. It does not work during a game, a shift, a trade or a robbery.

## Play it on your computer

The game runs from its own small server in `server/`. It needs [Node](https://nodejs.org) 22.7 or newer and nothing else.

1. Run `node server/start.js` in this folder. It prints a link with the city's invite code.
2. Open the link and make a character. Anyone with the link can move in.

To play with people on your home Wi-Fi, double-click `Start multiplayer on home Wi-Fi.bat` instead. It opens the server controls in a terminal.

### The server controls

A terminal with buttons to open, restart and close the city, open the game or the dashboard, and copy the link. It also shows a code that phones can scan, who is playing, which updates are ready and what happened. Click the buttons, or type `/` for the commands, such as `/restart 30 New boats!`.

The city runs in the background, not in that terminal. Closing the terminal closes nothing, and double-clicking the start file brings it back. Only **Close the city** closes the city, and it asks first. After a crash the city opens again by itself, which can be switched off there.

**Window** in the terminal shows the same thing in a small window of its own, and a button there goes back to the terminal. Closing that window closes nothing either. To start one yourself, run `node server/terminal.js` or `node server/window.js`.

Only this computer can reach the window, at `http://127.0.0.1:8099`. Its settings are in `server/data/window.json`.

### Updating while people are playing

On the dashboard, open **Settings** and press **Update and restart**. Players see a countdown, then a waiting screen, and go back in by themselves. While the city is closed it gets the newest version from GitHub with `git pull --ff-only`, then it opens again. If a new version does not start, it goes back to the one before. The server window has the same button. Closing the city shows players that it is closed instead of an error.

`node server/restart.js` does the same from this computer, without the dashboard. `node server/restart.js 60 "Words"` sets the countdown and the words for players, and `node server/restart.js off` calls it off. It only works for a city that was opened with the start file.

### Options

Without extra options only this computer can join. These can be added at the end of the command:

- `--lan`: people on the same home network can join too. It prints the link to share with them.
- `--calm`: no coin rain, street races, busy hours or hide and seek.
- `--admin NAME`: gives that player the Owner role in the game. You can also give roles from the dashboard.
- `--backups`: keeps a copy of the city from each of the last 14 days in `server/data/backups/`.

The city is saved in `server/data/city.json`, which stays out of Git.

## The dashboard

The dashboard is a separate page at `/dashboard`, with controls for events, messages, players, prices, homes, companies, crews, the chat, accounts, roles and settings.

- **Signing in:** open it on the computer that runs the city the first time, and choose a name and a password. After that you can sign in from any device on your home Wi-Fi. A browser stays signed in, also when the city restarts, until you sign out, change the password, or do not open the dashboard for 90 days.
- **Prices:** every price in the game is on one page: companies, houses, the hotel, ranks, jobs, the food truck, pets, furniture and more. Changed prices count right away for everybody, and each one can go back to normal. The list of prices is `public_html/play-online/js/net/tune.js`.
- **Moving somebody up a rank:** open the player on the page Players and press a rank under **Move up a rank**. They get the money (on their card), the level and the finished deeds for it in one click. The same box has **Undo**.
- **Forgot the password:** double-click `Reset dashboard password.bat`, then open the dashboard on the same computer and choose a new one.
- **Where the password is kept:** only a salted hash of it, in `server/data/dashboard.json`, which stays out of Git. A home network link is not encrypted, so use a password you do not use anywhere else. Put the city behind HTTPS before opening it to the internet.
- **Roles:** the owner decides what each role can do. People with a role get an Admin button on the phone in the game with only those pages. A role can also get its own dashboard sign-in.
- **Copies:** the owner can make a copy of the city and go back to it, from Settings. They are kept in `server/data/copies/`. A city from before there were companies is copied there once, as it was, when it opens for the first time.

The server checks every action again, so a changed page in a browser cannot do more than its role allows.

## Where things are

- `public_html/play-online/`: the game itself, starting from `js/main.js`
- `public_html/play-online/js/net/values.js`: what everything is normally worth in a trade. Changes made on the dashboard are saved in the city and win over this file.
- `public_html/play-online/js/net/rules.js`: the rules that the game and the server share, such as wages, tips and how pets grow
- `public_html/play-online/js/net/`: the rest of the code for playing together
- `server/fresh.js`: tells open pages when the game's files changed, so they load the new version by themselves
- `server/start.js`: starts the server, and starts it again for an update
- `server/window.js` and `server/window/`: the server window and its page
- `server/terminal.js` and `server/terminal/`: the same in a real terminal
- `server/city.js`: the city itself. The server decides everything, so nobody can cheat from their browser.
- `server/control.js`: every control of the dashboard, and who may use it
- `server/dashboard.js`: signing in to the dashboard
- `public_html/play-online/js/admin/`: the pages of the dashboard
- `server/parts/companies.js`, `js/net/company-rules.js` and `js/net/company.js`: companies, shares and hiring
- `server/parts/inside.js`, `js/net/inside-rules.js`, `js/net/inside.js`, `js/insides.js` and `js/sells.js`: the insides of companies, their customers and their menus
- `server/migrate.js`: turns a city saved before there were companies into one with companies
- `pictures/`: makes new pictures for the game with an AI picture service, only while building it. See its own README.
- `server/parts/`: one file for each area of the city. Each has matching files in `js/net/`: its rules, and how it looks.

Run the tests with `npm test` in the `server` folder.
