#!/usr/bin/env python3
"""Puts the same head links, header and footer into every page, and a version (hash of the file) on every own script and style.
Usage: tools/frame.py           rewrites the pages in place; run it after any change to a page, style.css or a script
       tools/frame.py --check   changes nothing, exit 1 if a page is out of date
A page itself holds only its title, description, own scripts and <main>. New page: add it to PAGES."""
import hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://robertkehnen.com"
# German file, English file, menu entry it belongs to. The books exist in English only: their German twin is the book list.
PAGES = [
    ("index.html", "en/index.html", None),
    ("ueber-mich/index.html", "en/about/index.html", 0),
    ("projekte/index.html", "en/projects/index.html", 1),
    ("ki/index.html", "en/ai/index.html", 1),
    ("buecher/index.html", "en/books/index.html", 2),
    ("spiele/index.html", "en/games/index.html", 3),
    ("spiele/haku.html", "en/games/haku.html", 3),
    ("spiele/schach.html", "en/games/chess.html", 3),
    ("spiele/arena.html", "en/games/arena.html", 3),
    ("spiele/life.html", "en/games/life.html", 3),
    ("spiele/reaktion.html", "en/games/reaction.html", 3),
    ("spiele/wuerfel.html", "en/games/dice.html", 3),
    ("kontakt/index.html", "en/contact/index.html", 4),
    ("impressum.html", "en/legal-notice.html", None),
    ("datenschutz.html", "en/privacy.html", None),
]
ENGLISH_ONLY = ["books/beauty-of-neutrality.html", "books/the-tale-of-haku.html"]
TEXT = {
    "de": dict(home="/", menu=[("Über mich", "/ueber-mich/"), ("Projekte", "/projekte/"), ("Bücher", "/buecher/"), ("Spiele", "/spiele/"), ("Kontakt", "/kontakt/")],
               legal=[("Impressum", "/impressum.html"), ("Datenschutz", "/datenschutz.html")],
               skip="Zum Inhalt", nav="Menü", foot="Rechtliches", theme="Hell oder dunkel", other=("EN", "en", "English")),
    "en": dict(home="/en/", menu=[("About me", "/en/about/"), ("Projects", "/en/projects/"), ("Books", "/en/books/"), ("Games", "/en/games/"), ("Contact", "/en/contact/")],
               legal=[("Legal notice", "/en/legal-notice.html"), ("Privacy", "/en/privacy.html")],
               skip="Skip to content", nav="Menu", foot="Legal", theme="Light or dark", other=("DE", "de", "Deutsch")),
}
url = lambda f: "/" + f.removesuffix("index.html")
HASH = lambda f: hashlib.sha256((ROOT / f).read_bytes()).hexdigest()[:8]
icon = lambda name: f'<svg class="icon {name}" aria-hidden="true"><use href="/icons.svg?v={HASH("icons.svg")}#{name}"/></svg>'


def header(lang, me, twin, section):
    t, (short, code, name) = TEXT[lang], TEXT[lang]["other"]
    links = "".join(f'<a href="{u}"{(" aria-current=" + chr(34) + ("page" if u == me else "true") + chr(34)) if i == section else ""}>{n}</a>' for i, (n, u) in enumerate(t["menu"]))
    return f"""<body>
<a class="skip" href="#main">{t['skip']}</a>
<header class="top">
  <a class="home" href="{t['home']}">{icon('ring')}Robert Kehnen</a>
  <nav id="menu" popover aria-label="{t['nav']}">{links}</nav>
  <a class="tool" href="{twin}" lang="{code}" hreflang="{code}" aria-label="{name}">{short}</a>
  <button class="tool" id="theme" type="button" aria-label="{t['theme']}">{icon('sun')}{icon('moon')}</button>
  <button class="tool" id="burger" type="button" popovertarget="menu" aria-label="{t['nav']}">{icon('menu')}</button>
</header>
"""


def footer(lang):
    t = TEXT[lang]
    links = "".join(f'<a href="{u}">{n}</a>' for n, u in t["legal"])
    return f"""
<footer>
  <span>© Robert Kehnen</span>
  <nav aria-label="{t['foot']}">{links}</nav>
</footer>
</body>
</html>
"""


def one(pattern, new, s, name):
    s, n = re.subn(pattern, lambda m: new, s, count=1, flags=re.S)
    if n != 1:
        sys.exit(f"{name}: no place for {pattern}")
    return s


def frame(name, lang, de, en, section):
    s = (ROOT / name).read_text()
    if s.count("</main>") != 1 or s.count("<main") != 1:
        sys.exit(f"{name}: needs exactly one <main>")
    s = re.sub(r'<link rel="(?:alternate|stylesheet|icon|apple-touch-icon)"[^>]*>\n|<script src="/theme\.js[^>]*></script>\n', "", s)
    alt = "" if name in ENGLISH_ONLY else "".join(f'<link rel="alternate" hreflang="{h}" href="{SITE}{url(f)}">\n' for h, f in (("de", de), ("en", en), ("x-default", de)))
    links = alt + ('<link rel="icon" href="/favicon.ico" sizes="48x48">\n<link rel="icon" href="/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n'
                   '<link rel="stylesheet" href="/style.css">\n<script src="/theme.js"></script>\n')
    s = one(r"(?=<script |</head>)", links, s, name)
    s = one(r"<body>.*?(?=<main)", header(lang, url(name), url(en if lang == "de" else de), section), s, name)
    s = one(r"<main(?: id=\"main\")?", '<main id="main"', s, name)
    s = one(r"(?<=</main>).*$", footer(lang), s, name)

    def version(m):
        return f'{m[1]}?v={HASH(m[1].lstrip("/"))}"'
    return re.sub(r'(?<==")(/[\w/.-]+\.(?:js|css))(?:\?v=\w+)?"', version, s)


def main():
    todo = [(f, lang, de, en, sec) for de, en, sec in PAGES for f, lang in ((de, "de"), (en, "en"))]
    todo += [(f, "en", "buecher/index.html", f, 2) for f in ENGLISH_ONLY]
    known = {t[0] for t in todo}
    lost = [str(p.relative_to(ROOT)) for p in ROOT.rglob("*.html") if str(p.relative_to(ROOT)) not in known and not p.is_relative_to(ROOT / "stacy")]
    if lost:
        sys.exit(f"not in PAGES: {lost}")
    old = [t[0] for t in todo if (ROOT / t[0]).read_text() != frame(*t)]
    if "--check" in sys.argv:
        sys.exit(f"out of date: {old}" if old else 0)
    for t in todo:
        if t[0] in old:
            (ROOT / t[0]).write_text(frame(*t))
    print(f"{len(old)} of {len(todo)} pages rewritten")


if __name__ == "__main__":
    main()
