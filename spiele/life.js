// Conway's Game of Life on a wrapping grid. Click/drag toggles cells; buttons drive it (keyboard-usable).
(() => {
  const canvas = document.getElementById("life");
  const ctx = canvas.getContext("2d");
  const $ = id => document.getElementById(id);
  const COLS = 48, ROWS = 32; // shortcut: fixed grid, cells ~7px on phones; scale COLS by width if touch drawing feels too fiddly
  let grid = new Uint8Array(COLS * ROWS), timer = null, gen = 0, cell, paint = null;
  const color = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  function resize() {
    cell = canvas.parentElement.clientWidth / COLS;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.style.width = cell * COLS + "px"; canvas.style.height = cell * ROWS + "px";
    canvas.width = cell * COLS * dpr; canvas.height = cell * ROWS * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function draw() {
    ctx.fillStyle = color("--card"); ctx.fillRect(0, 0, cell * COLS, cell * ROWS);
    ctx.fillStyle = color("--accent");
    for (let i = 0; i < grid.length; i++) if (grid[i]) {
      const x = i % COLS, y = Math.floor(i / COLS), left = Math.round(x * cell), top = Math.round(y * cell); // whole pixels, so cells stay sharp
      ctx.fillRect(left + 1, top + 1, Math.round((x + 1) * cell) - left - 2, Math.round((y + 1) * cell) - top - 2);
    }
    $("gen").textContent = gen;
    $("alive").textContent = grid.reduce((a, b) => a + b, 0);
  }

  function step() {
    const next = new Uint8Array(grid.length);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
        if (dx || dy) n += grid[((y + dy + ROWS) % ROWS) * COLS + (x + dx + COLS) % COLS];
      const i = y * COLS + x;
      next[i] = n === 3 || (n === 2 && grid[i]) ? 1 : 0;
    }
    grid = next; gen++; draw();
  }

  function setRunning(on) {
    clearInterval(timer); timer = on ? setInterval(step, 110) : null;
    $("run").textContent = on ? $("run").dataset.pause : $("run").dataset.start;
    $("run").setAttribute("aria-pressed", on);
  }

  function at(e) {
    const r = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - r.left) / cell), y = Math.floor((e.clientY - r.top) / cell);
    return x >= 0 && x < COLS && y >= 0 && y < ROWS ? y * COLS + x : -1;
  }
  canvas.addEventListener("pointerdown", e => { const i = at(e); if (i < 0) return; paint = grid[i] ? 0 : 1; grid[i] = paint; draw(); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { const i = at(e); if (paint !== null && i >= 0 && grid[i] !== paint) { grid[i] = paint; draw(); } });
  canvas.addEventListener("pointerup", () => { paint = null; });

  $("run").addEventListener("click", () => setRunning(!timer));
  $("step").addEventListener("click", () => { setRunning(false); step(); });
  $("random").addEventListener("click", () => { grid = grid.map(() => Math.random() < .25 ? 1 : 0); gen = 0; draw(); });
  $("clear").addEventListener("click", () => { setRunning(false); grid.fill(0); gen = 0; draw(); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
  new ResizeObserver(resize).observe(canvas.parentElement); // also when a scrollbar takes width

  // Start pattern: a glider and an R-pentomino, so pressing Start shows motion at once.
  for (const [x, y] of [[1,0],[2,1],[0,2],[1,2],[2,2]]) grid[(y + 2) * COLS + x + 3] = 1;
  for (const [x, y] of [[1,0],[2,0],[0,1],[1,1],[1,2]]) grid[(y + 14) * COLS + x + 22] = 1;
  resize();
})();
