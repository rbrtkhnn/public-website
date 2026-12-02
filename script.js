// Hide-then-reveal only once this file runs, so content stays visible if it fails to load.
document.documentElement.classList.add("js");

// Hero: drifting green nodes that link when close and lean gently toward the pointer.
// Static single frame for prefers-reduced-motion; paused when the tab is hidden or the hero is off-screen.
(() => {
  const canvas = document.getElementById("field");
  const hero = canvas && canvas.parentElement;
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const color = () => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#4fd18b";
  let w, h, nodes = [], pointer = null, running = false, visible = true, stroke = color();
  const LINK = 130;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (w * h) / 16000)); // density scales with area, capped for phones
    nodes = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: 1 + Math.random() * 1.8,
    }));
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ctx.strokeStyle = stroke;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < LINK) { ctx.globalAlpha = (1 - d / LINK) * .35; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      ctx.globalAlpha = .7; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function step() {
    if (!running) return;
    for (const p of nodes) {
      if (pointer) { // gentle pull toward the pointer
        const dx = pointer.x - p.x, dy = pointer.y - p.y, d = Math.hypot(dx, dy);
        if (d < 180 && d > 1) { p.vx += dx / d * .012; p.vy += dy / d * .012; }
      }
      p.vx *= .99; p.vy *= .99;
      const sp = Math.hypot(p.vx, p.vy); if (sp < .08) { p.vx += (Math.random() - .5) * .05; p.vy += (Math.random() - .5) * .05; }
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
    }
    draw();
    requestAnimationFrame(step);
  }

  function update() {
    const should = !still && visible && !document.hidden;
    if (should && !running) { running = true; requestAnimationFrame(step); }
    else if (!should) running = false;
  }

  addEventListener("resize", resize);
  hero.addEventListener("pointermove", e => { const r = hero.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; });
  hero.addEventListener("pointerleave", () => { pointer = null; });
  document.addEventListener("visibilitychange", update);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { stroke = color(); draw(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); }).observe(hero);
  resize(); update();
})();

// Scroll reveal: sections fade in once.
(() => {
  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("shown")); return; }
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("shown"); io.unobserve(e.target); }
  }), { threshold: .12 });
  els.forEach(e => io.observe(e));
})();

document.getElementById("year").textContent = new Date().getFullYear();
