# public-website

https://robertkehnen.com, served by GitHub Pages from `main` (root). Plain HTML/CSS plus one small script, no external resources, no cookies.

- `index.html`, `impressum.html`, `datenschutz.html` (English: `en/`), `style.css`, `script.js` (hero animation, scroll reveal)
- `icons.svg`: 15 Lucide icons as one sprite (licence inside the file)
- `spiele/` (English: `en/games/`): games page; `schach.html` = chess by link (`chess-engine.js` rules + link format, `chess.js` page, self-check `node tools/test_chess.js`); Game of Life and reaction test: `node tools/test_life.js`, `node tools/test_reaction.js`
- `spiele/arena.html`: wave game (`arena-engine.js` rules, `arena.js` page; top ten in localStorage, named in the privacy policy; self-check with playing bots: `node tools/test_arena.js`)
- `spiele/haku.html`: a playable scene from The Tale of Haku (`haku-engine.js` the ox's rules, `haku.js` story, drawing, input, sound; stores nothing; self-check `node tools/test_haku.js`)
- `ki/` (English: `en/ai/`): a 27k-parameter language model in the browser (`model.js` forward pass, `page.js` page, `ages.bin` six snapshots of one training run, one byte per number, packed on the server by `tiny-lm/export.js`; self-check `node tools/test_ki.js`)
- `books/`: reading pages for his two books, generated from the Google Docs by `bin/book-page` on the server; do not edit by hand
- `stacy/`: build output of the local project `~/projects/happy-birthday` on the server (not in any repo; not linked from the site, noindex). Rebuild there with `vite build --base=/stacy/` and copy `dist/` here.
