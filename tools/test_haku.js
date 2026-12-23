// node tools/test_haku.js   Bots play the ox scene: doing nothing and never letting go must fail, any patient rhythm must work.
const assert = require("assert"), H = require("../spiele/haku-engine.js"), DT = 1 / 60;
function play(bot, limit = 300) {
  const g = H.start();
  while (g.phase === "play" && g.time < limit) {
    H.step(g, DT, bot(g));
    assert.ok([g.ox, g.own, g.far].every(v => v >= 0 && v <= 1) && g.own < H.CAP);
  }
  return g;
}
const rhythm = (up, down, lag = 0) => { let hold = false, turn = 0; return g => { if (g.time >= turn && (hold ? g.own >= up || g.ox < .01 : g.own <= down && g.dazed <= 0)) { hold = !hold; turn = g.time + lag; } return hold; }; };
const show = (name, g) => console.log(name.padEnd(28), g.phase, g.time.toFixed(1) + " s", "fence " + g.far.toFixed(2), "falls " + g.falls);
const none = play(() => false), always = play(() => true);
show("nothing", none); show("never lets go", always);
assert.equal(none.phase, "lost"); assert.equal(always.phase, "lost"); assert.ok(always.falls > 2);
for (const [up, down, lag] of [[.2, .02, .3], [.3, .05, .3], [.4, .1, .3], [.4, .02, .5], [.45, .2, .1]]) {
  const g = play(rhythm(up, down, lag)); show(`rhythm ${up}/${down}, lag ${lag}`, g);
  assert.equal(g.phase, "calm"); assert.ok(g.time > 10 && g.time < 45);
}
const late = play((r => g => g.time > 6 && r(g))(rhythm(.35, .05, .3))); show("starts after 6 s", late); assert.equal(late.phase, "calm");
const once = play((r => g => g.time < 5 || r(g))(rhythm(.35, .05, .3))); show("falls first, then learns", once); assert.equal(once.phase, "calm"); assert.ok(once.falls > 0);
console.log("ok");
