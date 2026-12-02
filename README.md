# public-website

https://robertkehnen.com, served by GitHub Pages from `main` (root). Plain HTML/CSS, no JS, no external resources.

- `index.html`, `datenschutz.html`, `style.css`, `script.js` (hero animation, scroll reveal)
- `stacy/`: build output of a separate local project (not linked from the site, noindex). Rebuild there with `vite build --base=/stacy/` and copy `dist/` here.
