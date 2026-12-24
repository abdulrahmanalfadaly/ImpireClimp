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
