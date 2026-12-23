// Self-check for the public Game of Life (spiele/life.js): stub canvas, read cells back from fillRect.
// Run: node tools/test_life.js
const assert = require("assert"), fs = require("fs"), vm = require("vm"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../spiele/life.js"), "utf8");

const COLS = 48, ROWS = 32, CELL = 10;
let rects = [], fill = "";
const ctx2d = { setTransform() {}, set fillStyle(v) { fill = v; }, get fillStyle() { return fill; },
  fillRect(x, y, w, h) { if (fill === "ACC") rects.push([(x - 1) / CELL, (y - 1) / CELL]); else rects = []; } };
const el = () => ({ dataset: {}, textContent: "", style: {}, on: {}, setAttribute() {}, addEventListener(t, f) { this.on[t] = f; } });
const canvas = Object.assign(el(), { getContext: () => ctx2d, parentElement: { clientWidth: COLS * CELL },
  getBoundingClientRect: () => ({ left: 0, top: 0 }), setPointerCapture() {} });
const els = { life: canvas, run: el(), step: el(), random: el(), clear: el(), gen: el(), alive: el() };
Object.assign(els.run.dataset, { start: "Start", pause: "Pause" });
vm.runInNewContext(src, {
  document: { getElementById: id => els[id], documentElement: {} },
  getComputedStyle: () => ({ getPropertyValue: v => (v === "--accent" ? "ACC" : "CARD") }),
  devicePixelRatio: 1, matchMedia: () => ({ addEventListener() {} }), addEventListener() {},
  ResizeObserver: class { observe() {} },
  Math, Uint8Array, setInterval: () => 1, clearInterval() {},
});

const cells = () => rects.map(([x, y]) => `${x},${y}`).sort();
const set = pts => { els.clear.on.click(); for (const [x, y] of pts) {
  canvas.on.pointerdown({ clientX: x * CELL + 5, clientY: y * CELL + 5, pointerId: 1 }); canvas.on.pointerup(); } };
const step = n => { for (let i = 0; i < n; i++) els.step.on.click(); };
const key = pts => pts.map(([x, y]) => `${x},${y}`).sort();

// Start pattern: glider (5) + R-pentomino (5).
assert.strictEqual(els.alive.textContent, 10);

// Blinker oscillates with period 2.
set([[10, 10], [11, 10], [12, 10]]); step(1);
assert.deepStrictEqual(cells(), key([[11, 9], [11, 10], [11, 11]]));
step(1); assert.deepStrictEqual(cells(), key([[10, 10], [11, 10], [12, 10]]));
assert.strictEqual(els.gen.textContent, 2);

// Block is still life.
set([[5, 5], [6, 5], [5, 6], [6, 6]]); step(3);
assert.deepStrictEqual(cells(), key([[5, 5], [6, 5], [5, 6], [6, 6]]));

// Glider moves (+1,+1) every 4 generations, and wraps across both edges.
const g = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]];
const shift = (d, ox = 0, oy = 0) => g.map(([x, y]) => [(x + ox + d + COLS) % COLS, (y + oy + d + ROWS) % ROWS]);
set(shift(0, 46, 30)); step(4); assert.deepStrictEqual(cells(), key(shift(1, 46, 30)));
step(8); assert.deepStrictEqual(cells(), key(shift(3, 46, 30)));

// Drag paints in one direction only: starting on a live cell erases.
set([[0, 0], [1, 0]]);
canvas.on.pointerdown({ clientX: 5, clientY: 5, pointerId: 1 });
canvas.on.pointermove({ clientX: 15, clientY: 5 }); canvas.on.pointermove({ clientX: 25, clientY: 5 }); canvas.on.pointerup();
assert.deepStrictEqual(cells(), []);
// Clicks outside the grid do nothing.
canvas.on.pointerdown({ clientX: COLS * CELL + 3, clientY: 5, pointerId: 1 }); canvas.on.pointerup();
assert.strictEqual(els.alive.textContent, 0);
console.log("test_life.js ok");
