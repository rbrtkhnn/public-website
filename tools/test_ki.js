// node tools/test_ki.js   The six snapshots are whole, give real chances, and practice helps on common names.
const assert = require("assert"), fs = require("fs"), G = require("../ki/model.js");
const f = fs.readFileSync(__dirname + "/../ki/ages.bin"), buf = f.buffer.slice(f.byteOffset, f.byteOffset + f.length);
assert.equal(buf.byteLength, 6 * G.SIZE);
const code = w => [...w].map(c => c.charCodeAt(0) - 96);
const surprise = m => ["emma", "olivia", "james", "robert"].reduce((sum, w) => { const s = [0, ...code(w)], y = [...code(w), 0]; return sum - y.reduce((a, c, t) => a + Math.log(G.next(m, s.slice(0, t + 1))[c]), 0); }, 0);
const all = [0, 1, 2, 3, 4, 5].map(i => G.read(buf, i)), s = all.map(surprise);
for (const m of all) for (const heat of [.3, 1, 2]) { const p = G.next(m, [0, 13, 1, 18], heat); assert.equal(p.length, 27); assert.ok(p.every(x => x >= 0) && Math.abs(p.reduce((a, x) => a + x) - 1) < 1e-9); }
assert.ok(s[1] < s[0] && s[5] < s[1], s.join(" "));
assert.ok(all.every(m => G.name(m, 1, () => .5).length < G.MAX));
assert.ok(G.name(all[0], 2, () => .999999).length === G.MAX - 1);  // a name that never ends is cut
console.log("ok", s.map(x => x.toFixed(1)).join(" "));
