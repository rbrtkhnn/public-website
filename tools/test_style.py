"""One set of sizes and colours for style.css (its top comment). An odd value needs a reason on its line: /* size: why */.
Pages carry no styles of their own. python3 tools/test_style.py; the pre-push hook on the server runs it.
Not checked: widths and heights from 100 px, widths and heights in em, % or of the screen (room for changing text), and whether a circle or a grey text is the right choice."""
import glob, os, re

SPACE = {0, 1, 2, 4, 8, 12, 16, 24, 32, 48, 64}
SIZE = SPACE | {44, 56}  # 44 a control, 56 a big one
TEXT = {".8rem", ".9rem", "1rem", "1.25rem", "1.5rem", "2rem", "inherit"}
LINE, WEIGHT = {"1", "1.2", "1.35", "1.5", "1.6"}, {"400", "600", "inherit"}
CORNER = {"0", "12px", "50%", "999px"}
WORDS = set("none inherit transparent currentcolor inset solid dashed linear gradient no repeat canvastext highlight highlighttext".split())  # beside var(--...)
LENGTH = re.compile(r"(-?(?:\d*\.)?\d+)(px|r?em|%|pt|vmin|vmax|[ds]?v[wh]|ch|cm|mm|in|pc|ex)")


def only_px(value, allowed, below=None):
    return all(unit == "px" and (abs(float(n)) in allowed or below and abs(float(n)) >= below) for n, unit in LENGTH.findall(value))


def fits(prop, value):
    if prop.endswith("radius"):
        return set(value.split()) <= CORNER
    if prop == "font":
        m = re.match(r"(?:(\d+) )?(\S+?)(?:/(\S+))? ", value)
        return bool(m) and (m[1] or "400") in WEIGHT and m[2] in TEXT and (m[3] or "1") in LINE
    if prop in ("font-size", "font-weight", "line-height"):
        return value in {"font-size": TEXT, "font-weight": WEIGHT, "line-height": LINE}[prop]
    if re.match(r"(padding|margin|(grid-|row-|column-)?gap|text-indent|translate|top|right|bottom|left|inset|outline-offset|text-underline-offset)", prop):
        return only_px(re.sub(r"\b(50|100)%", "", value) if prop == "inset" else value, SPACE)
    if re.fullmatch(r"(min-|max-)?(width|height)|flex-basis", prop):
        return all(unit != "px" or abs(float(n)) in SIZE or abs(float(n)) >= 100 for n, unit in LENGTH.findall(value))
    if re.match(r"(border|outline|box-shadow|text-shadow|column-rule|caret-color|color|background|fill|stroke$|accent-color|text-decoration-color)", prop) and prop != "border-collapse":
        words = set(re.findall(r"[a-z]+", re.sub(r"(var|calc)\((?:[^()]|\([^()]*\))*\)|\d[\d.]*(px|%)", "", value.lower())))
        return "#" not in value and words <= WORDS and only_px(re.sub(r"\d+%", "", value), {0, 1, 2} if prop.startswith("border") else SPACE)
    return True


def odd(css):
    found = []
    for line in css.split("\n"):
        code = re.sub(r"/\*.*?\*/", "", line)
        if "size:" in "".join(re.findall(r"/\*(.*?)\*/", line)) or code.lstrip().startswith((":root", "@media (prefers-color-scheme")):
            continue
        found += [f"{prop}: {value.strip()}" for prop, value in re.findall(r"(?<![\w-])([a-z-]+):\s*([^;{}]+)(?=[;}]|$)", code) if not fits(prop, value.strip())]
    return found


assert odd("a { padding: 8px 10px; /* size: why */ }\n:root { --bg: #fff; }\na { margin: -8px auto 0; font: 600 .9rem/1 x; border: 1px solid var(--line); }\nb { width: 480px; min-height: 5em; color: inherit; }") == []
assert odd("a {\n  padding: 13px\n}") == ["padding: 13px"]
for bad in ("padding: 8px 10px", "padding: 1.7rem", "margin: .3em 7pt", "margin: 0 0 1.1em", "border-radius: 5px", "border-top-left-radius: 7px", "border: 3px solid", "border-top: 5px solid var(--line)",
            "box-shadow: 0 0 0 7px", "color: #123", "color: gray", "color: rgb(1 2 3)", "background: oklch(.5 .1 20)", "border: 1px solid red", "font: .85rem x", "font: 700 1rem x", "font-size: small",
            "font-size: 110%", "font-size: 13px", "line-height: 1.9", "font-weight: 300", "width: 37px", "height: 53px", "top: 13px", "inset: 13px",
            "grid-gap: 13px", "translate: 13px", "text-indent: 13px", "flex-basis: 37px", "margin: 3vmin", "caret-color: red", "text-shadow: 1px 1px red", "column-rule: 1px solid red"):
    assert odd(f"a {{ {bad}; }}") == [bad], bad
if __name__ == "__main__":
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    found = odd(open(f"{root}/style.css").read())
    for f in glob.glob(f"{root}/**/*.html", recursive=True):  # stacy/ is another project's build
        if not os.path.relpath(f, root).startswith("stacy") and re.search(r"<style|\sstyle=", open(f).read()):
            found.append(os.path.relpath(f, root) + ": styles of its own")
    for f in glob.glob(f"{root}/**/*.*", recursive=True):
        if f.endswith((".html", ".js", ".css")) and not os.path.relpath(f, root).startswith("stacy") and re.search("[\u2013\u2014]", open(f).read()):
            found.append(os.path.relpath(f, root) + ": a long dash, use -")
    assert not found, "\n".join(found)
    print("style ok")
