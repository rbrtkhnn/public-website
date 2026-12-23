// The ox scene: how fear moves, without drawing or input, so tools/test_haku.js can play it. Page: haku.js
const Haku = (() => {
  const CAP = .5, FIRE = 14;  // CAP: how much of it Haku can carry; FIRE: seconds until the men have put the fire out
  // ox: her fear (1 = all of it), own: what Haku carries, far: how far the fence still is (1 to 0)
  const start = () => ({ ox: 1, own: 0, far: 1, time: 0, calm: 1, dazed: 0, falls: 0, phase: "play" });
  function step(g, dt, hold) {
    if (g.phase !== "play") return g;
    g.time += dt;
    if (g.time < FIRE && g.ox > .04) g.ox = Math.min(1, g.ox + .035 * dt);  // the fire keeps frightening her
    if (g.dazed > 0) { g.dazed -= dt; hold = false; }
    if (hold) { const q = Math.min(g.ox, .2 * dt); g.ox -= q; g.own += q; g.calm = 0; }
    else { g.calm = Math.min(1, g.calm + dt / .7); g.own = Math.max(0, g.own - .38 * g.calm * dt); }  // it takes a breath before the ground takes it
    if (g.own >= CAP) { g.ox = Math.min(1, g.ox + g.own); g.own = 0; g.dazed = 1.6; g.falls++; }  // too much at once: all of it rushes back
    g.far = Math.max(0, g.far - .06 * Math.max(0, g.ox - .3) / .7 * dt);
    if (g.far === 0) g.phase = "lost"; else if (g.ox < .04 && g.own < .04) g.phase = "calm";
    return g;
  }
  return { CAP, FIRE, start, step };
})();
if (typeof module !== "undefined") module.exports = Haku;
