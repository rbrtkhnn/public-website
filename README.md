# public-website

https://robertkehnen.com, served by GitHub Pages from `main` (root). Plain HTML, CSS and JavaScript, no framework, no external resources, no cookies.

- Pages hold only their title, description and `<main>`; `tools/frame.py` puts the same head links, header and footer into all of them and versions scripts and styles by content. Run it after every change (`--check` before a push). New page: one line in its list.
- `style.css` (one palette for light, one for dark; one set of sizes, checked by `tools/test_style.py`), `theme.js` (the switch; stores only a choice that differs from the device)
- `icon.svg`, `favicon.ico`, `apple-touch-icon.png`: the same white ring on black; `icons.svg`: 3 Lucide icons (licence inside) and the ring
- `spiele/` (English: `en/games/`): one page per game; `schach.html` = chess by link (`chess-engine.js` rules + link format, `chess.js` page, self-check `node tools/test_chess.js`); Game of Life and reaction test: `node tools/test_life.js`, `node tools/test_reaction.js`
- `spiele/arena.html`: wave game (`arena-engine.js` rules, `arena.js` page; top ten in localStorage, named in the privacy policy; self-check with playing bots: `node tools/test_arena.js`)
- `spiele/haku.html`: a playable scene from The Tale of Haku (`haku-engine.js` the ox's rules, `haku.js` story, drawing, input, sound; stores nothing; self-check `node tools/test_haku.js`)
- `ki/` (English: `en/ai/`): a 27k-parameter language model in the browser (`model.js` forward pass, `page.js` page, `ages.bin` six snapshots of one training run, one byte per number, packed on the server by `tiny-lm/export.js`; self-check `node tools/test_ki.js`)
- `books/`: reading pages for his two books, generated from the Google Docs by `bin/book-page` on the server; do not edit by hand
- `stacy/`: build output of the local project `~/projects/happy-birthday` on the server (not in any repo; not linked from the site, noindex). Rebuild there with `vite build --base=/stacy/` and copy `dist/` here.
