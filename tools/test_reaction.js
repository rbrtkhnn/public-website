// Self-check for the public reaction test (spiele/reaction.js): stub DOM, fake timers, fake clock.
// Run: node tools/test_reaction.js
const assert = require("assert"), fs = require("fs"), vm = require("vm"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../spiele/reaction.js"), "utf8");

const el = () => ({ dataset: {}, textContent: "", on: {}, addEventListener(t, f) { this.on[t] = f; } });
const els = { pad: el(), "rt-last": el(), "rt-median": el(), "rt-n": el(), "rt-reset": el() };
Object.assign(els.pad.dataset, { start: "S", wait: "W", go: "G", early: "E", again: "A" });
let now = 0, timers = [], nextId = 1;
const ctx = {
  document: { getElementById: id => els[id] },
  performance: { now: () => now },
  Math,
  setTimeout: (f, ms) => { const id = nextId++; timers.push({ id, f, at: now + ms }); return id; },
  clearTimeout: id => { timers = timers.filter(t => t.id !== id); },
};
vm.runInNewContext(src, ctx);

const pad = els.pad, ev = { preventDefault() {} };
const down = () => pad.on.pointerdown(ev);
const fire = () => { const t = timers.shift(); assert(t, "a timer should be pending"); now = t.at; t.f(); };
const round = ms => { down(); fire(); now += ms; down(); };

assert.strictEqual(pad.dataset.state, "idle");
assert.strictEqual(pad.textContent, "S");

// Early press cancels the timer and records nothing.
down(); assert.strictEqual(pad.dataset.state, "wait");
const at = timers[0].at; assert(at >= 1500 && at <= 4000, "delay within 1.5-4 s");
down(); assert.strictEqual(pad.dataset.state, "early");
assert.strictEqual(timers.length, 0); assert.strictEqual(els["rt-n"].textContent, 0);

// Median of the last five only.
[900, 200, 300, 250, 400, 220].forEach(round); // last five: 200 300 250 400 220 -> 250
assert.strictEqual(pad.dataset.state, "done");
assert.strictEqual(els["rt-last"].textContent, "220 ms");
assert.strictEqual(els["rt-median"].textContent, "250 ms");
assert.strictEqual(els["rt-n"].textContent, 6);
round(260); // last five: 300 250 400 220 260 -> 260
assert.strictEqual(els["rt-median"].textContent, "260 ms");

// Held key (repeat) ignored; Space and Enter start a round.
pad.on.keydown({ key: " ", repeat: true, preventDefault() {} }); assert.strictEqual(pad.dataset.state, "done");
pad.on.keydown({ key: "Enter", repeat: false, preventDefault() {} }); assert.strictEqual(pad.dataset.state, "wait");
pad.on.keydown({ key: "a", repeat: false, preventDefault() {} }); assert.strictEqual(pad.dataset.state, "wait");

// Reset clears times and the pending timer.
els["rt-reset"].on.click(); assert.strictEqual(timers.length, 0);
assert.strictEqual(pad.dataset.state, "idle");
assert.strictEqual(els["rt-median"].textContent, "–"); assert.strictEqual(els["rt-n"].textContent, 0);

// Even count: median of two middles.
round(100); round(301);
assert.strictEqual(els["rt-median"].textContent, "201 ms"); // (100+301)/2 = 200.5 -> 201
console.log("test_reaction.js ok");
