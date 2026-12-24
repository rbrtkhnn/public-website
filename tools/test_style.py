"""One set of sizes and colours for style.css (its top comment). An odd value needs a reason on its line: /* size: why */.
python3 tools/test_style.py; the pre-push hook on the server runs it."""
import os, re

SPACE, CORNER = {0, 1, 2, 4, 8, 12, 16, 24, 32, 48, 64}, {"0", "12px", "50%", "999px"}
TEXT = {".8rem", ".9rem", "1rem", "1.25rem", "1.5rem", "2rem"}


def odd(css):
    found = []
    for line in css.split("\n"):
        if "size:" in "".join(re.findall(r"/\*(.*?)\*/", line)):
            continue
        code = re.sub(r"/\*.*?\*/", "", line)
        for prop, value in re.findall(r"(?<![\w-])([a-z-]+):\s*([^;{}]+)", code):
            if prop == "border-radius":
                bad = not set(value.split()) <= CORNER
            elif prop in ("font", "font-size"):
                bad = any(n not in TEXT for n in re.findall(r"[\d.]+(?:px|r?em)", value))
            elif re.match(r"padding|margin|gap|(row|column)-gap", prop):
                bad = any(abs(float(n)) not in SPACE for n in re.findall(r"(-?[\d.]+)px", value))
            else:
                bad = False
            if bad or not code.lstrip().startswith((":root", "@media (prefers-color-scheme")) and re.search(r"#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(", value):
                found.append(f"{prop}: {value.strip()}")
    return found


assert odd("a { padding: 8px 10px; /* size: why */ }\n:root { --bg: #fff; }\n#a { margin: -8px 0 1.1em; font: 600 .9rem/1 x; }") == []
assert odd("a { padding: 8px 10px; }\nb { border-radius: 5px; color: #123; }\ni { font: .85rem x; }") == ["padding: 8px 10px", "border-radius: 5px", "color: #123", "font: .85rem x"]
if __name__ == "__main__":
    found = odd(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "style.css")).read())
    assert not found, found
    print("style ok")
