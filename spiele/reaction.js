// Reaction test: wait for green, then press. Texts come from data-* on #pad so DE and EN share this file. Nothing is stored.
(() => {
  const pad = document.getElementById("pad");
  const $ = id => document.getElementById(id);
  const t = k => pad.dataset[k];
  let state = "idle", timer = null, shownAt = 0, times = [];

  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

  function show(s, text) {
    state = s; pad.dataset.state = s; pad.textContent = text;
    $("rt-last").textContent = times.length ? times[times.length - 1] + " ms" : "–";
    $("rt-median").textContent = times.length ? Math.round(median(times.slice(-5))) + " ms" : "–";
    $("rt-n").textContent = times.length;
  }

  function press() {
    if (state === "wait") { clearTimeout(timer); show("early", t("early")); return; }
    if (state === "go") { times.push(Math.round(performance.now() - shownAt)); show("done", times[times.length - 1] + " ms · " + t("again")); return; }
    show("wait", t("wait")); // idle, early or done: start a new round
    timer = setTimeout(() => { shownAt = performance.now(); show("go", t("go")); }, 1500 + Math.random() * 2500);
  }

  // pointerdown, not click: click fires on release and would add ~100 ms to every time.
  pad.addEventListener("pointerdown", e => { e.preventDefault(); press(); });
  pad.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); } });
  $("rt-reset").addEventListener("click", () => { clearTimeout(timer); times = []; show("idle", t("start")); });
  show("idle", t("start"));
})();
