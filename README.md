# public-website

https://robertkehnen.com, served by GitHub Pages from `main` (root). Plain HTML/CSS plus one small script, no external resources, no cookies.

- `index.html`, `impressum.html`, `datenschutz.html` (English: `en/`), `style.css`, `script.js` (hero animation, scroll reveal)
- `icons.svg`: 15 Lucide icons as one sprite (licence inside the file)
- `spiele/` (English: `en/games/`): games page; `schach.html` = chess by link (`chess-engine.js` rules + link format, `chess.js` page, self-check `node tools/test_chess.js`)
- `stacy/`: build output of the local project `~/projects/happy-birthday` on the server (not in any repo; not linked from the site, noindex). Rebuild there with `vite build --base=/stacy/` and copy `dist/` here.
