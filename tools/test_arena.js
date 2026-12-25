// node tools/test_arena.js [runs]   Bots play the wave game: the rules hold on every step, runs repeat from their seed, and moving well has to matter.
const assert = require("assert"), A = require("../spiele/arena-engine.js");
const runs = +process.argv[2] || 12;

const still = () => ({ x: 0, y: 0 });
const circle = g => ({ x: Math.cos(g.time * 1.2), y: Math.sin(g.time * 1.2) });
function dodge(g) {  // away from enemies and shots, towards coins, not into walls
  const p = g.p; let x = 0, y = 0, near = 1e9;
  const away = (o, reach, w) => { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1; if (d < reach) { const f = w * (reach / d - 1); x += dx / d * f; y += dy / d * f; } return d; };
  for (const e of g.enemies) near = Math.min(near, away(e, 150 + e.r, 1) - e.r);
  for (const b of g.bolts) near = Math.min(near, away({ x: b.x + b.vx * .15, y: b.y + b.vy * .15 }, 90, 1.4) + 10);
  for (const m of g.marks) away(m, 70, .6);
  const wall = 130; x += Math.max(0, 1 - p.x / wall) * 2 - Math.max(0, 1 - (A.W - p.x) / wall) * 2; y += Math.max(0, 1 - p.y / wall) * 2 - Math.max(0, 1 - (A.W - p.y) / wall) * 2;
  let c = null, best = 400; for (const k of g.coinsOut) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < best) { best = d; c = k; } }
  if (c) { x += (c.x - p.x) / best * .7; y += (c.y - p.y) / best * .7; }
  const l = Math.hypot(x, y); return { x: l > .05 ? x / l : 0, y: l > .05 ? y / l : 0, dash: near < 26 };
}
function check(g) {
  const nums = [g.p.x, g.p.y, g.p.hp, g.coins, g.score, ...g.enemies.flatMap(e => [e.x, e.y, e.hp])];
  assert.ok(nums.every(Number.isFinite)); assert.ok(g.p.hp >= 0 && g.p.hp <= A.maxHp(g) && g.coins >= 0 && g.enemies.length <= 111);
  assert.ok(g.p.x >= 0 && g.p.x <= A.W && g.p.y >= 0 && g.p.y <= A.W);
}
function play(seed, bot, shop = true, limit = 40) {
  const g = A.start(seed); let n = 0;
  while (g.phase !== "over" && g.wave <= limit) {
    if (g.phase === "shop") {
      for (let r = 0; shop && r < 3; r++) { for (const i of [0, 1, 2].sort((a, b) => (g.offers[b]?.kind === "weapon") - (g.offers[a]?.kind === "weapon"))) A.buy(g, i); if (g.offers.some(Boolean) && g.coins < 25 || !A.reroll(g)) break; }
      assert.ok(g.weapons.length <= A.SLOTS && g.weapons.every(w => w.level <= A.TOP) && g.coins >= 0);
      A.next(g);
    }
    A.step(g, bot(g)); if (n++ % 30 === 0) check(g);
  }
  return g;
}
const median = a => a.sort((x, y) => x - y)[a.length >> 1];
const out = {};
for (const [name, bot, shop] of [["still", still, true], ["circle", circle, true], ["dodge, no shop", dodge, false], ["dodge", dodge, true]]) {
  const gs = Array.from({ length: runs }, (_, i) => play(i + 1, bot, shop)), w = gs.map(g => g.wave);
  out[name] = median(w); console.log(name.padEnd(15), "waves", w.join(" "), "| median score", median(gs.map(g => g.score)));
}
module.exports = { play, dodge };
assert.ok(out.dodge > out["dodge, no shop"] && out.dodge >= out.still + 3, "moving well and buying both have to matter");
assert.deepEqual(play(5, dodge).score, play(5, dodge).score);

{ // shop: no money, no goods; a weapon in hand comes as the next level; nothing happens outside the shop
  const g = A.start(3); assert.equal(A.buy(g, 0), false); assert.equal(A.reroll(g), false);
  while (g.phase === "fight") { g.p.hp = 20; A.step(g, still()); }
  g.coins = 0; assert.ok([0, 1, 2].every(i => !A.buy(g, i))); assert.equal(A.reroll(g), false);
  g.coins = 9999; for (let i = 0; i < 300; i++) { for (const k of [0, 1, 2]) { const o = g.offers[k], have = g.weapons.find(w => w.id === o.id)?.level ?? 0; if (o.kind === "weapon") assert.equal(o.level, have + 1); g.coins = 9999; assert.ok(A.buy(g, k)); assert.equal(A.buy(g, k), false); } g.coins = 1e6; A.reroll(g); g.rolls = 0; }
  assert.ok(g.weapons.length === 4 && g.weapons.every(w => w.level === 4)); assert.ok(A.maxHp(g) >= 1);
}
{ // no build stands still for ever, and no drawback is offered once it costs nothing
  const g = A.start(4); Object.assign(g.add, { armour: 200, regen: 2.45, dmg: .6, rate: .5 }); g.weapons = Object.keys(A.WEAPONS).map(id => ({ id, level: 4, cool: 0 }));
  while (g.phase !== "over" && g.wave < 60) { A.step(g, still()); if (g.phase === "shop") A.next(g); } assert.ok(g.wave < 40, "wave " + g.wave); console.log("armour 200, standing still: wave", g.wave);
  const h = A.start(5); while (h.phase === "fight") { h.p.hp = 20; A.step(h, still()); }
  for (let i = 0; i < 2000; i++) { h.coins = 1e9; for (const k of [0, 1, 2]) if (["glass", "lead", "coffee"].includes(h.offers[k]?.id)) A.buy(h, k); h.rolls = 0; h.coins = 1e9; A.reroll(h); }
  assert.ok(A.maxHp(h) >= 5 && A.stat(h, "speed") >= .5 - 1e-9 && A.stat(h, "range") >= .5 - 1e-9);
}
{ // the stored list may hold anything
  for (const bad of [null, 5, "x", {}, [null, 1, { name: 5, score: 1, wave: 1 }, { name: "a", score: 1.5, wave: 1 }, { name: "a", score: -1, wave: 1 }]]) assert.deepEqual(A.clean(bad), []);
  const l = A.clean(Array.from({ length: 14 }, (_, i) => ({ name: " " + "n".repeat(30), score: i + 1, wave: 1, extra: 1 })));
  assert.equal(l.length, 10); assert.deepEqual(l[0], { name: "n".repeat(20), score: 14, wave: 1 }); assert.ok(A.makesList(l, 6) && !A.makesList(l, 5) && !A.makesList([], 0));
}
{ // names come out as the server stores them; the list for everyone uses the same rows, only more of them
  assert.equal(A.tidy("👍".repeat(25)), "👍".repeat(20)); assert.equal(A.tidy("  a \n b "), "a b"); assert.equal(A.tidy(" \u00a0\u3000 "), "");
  assert.equal(A.tidy("Zoe\u0308"), "Zo\u00eb"); assert.equal(A.tidy("e\u0308".repeat(20)), "\u00eb".repeat(20)); assert.equal(A.tidy("n".repeat(19) + " b"), "n".repeat(19));
  const rows = Array.from({ length: 60 }, (_, i) => ({ id: i + 1, name: "n" + i, score: 100 - (i >> 1), wave: 1 })), l = A.clean([...rows].sort((a, b) => a.id % 2 - b.id % 2), A.SHARED);
  assert.equal(A.SHARED, 50); assert.equal(l.length, 50); assert.deepEqual(l.map(r => r.score), rows.slice(0, 50).map(r => r.score)); assert.deepEqual(l.slice(0, 4).map(r => r.id), [2, 1, 4, 3]);
  assert.deepEqual(A.clean([{ id: 7, name: "a", score: 1, wave: 1 }]), [{ id: 7, name: "a", score: 1, wave: 1 }]);
  for (const id of ["7", 1.5, null, undefined]) assert.ok(!("id" in A.clean([{ id, name: "a", score: 1, wave: 1 }])[0]));
  assert.ok(!A.makesList(l, l[49].score, 50) && A.makesList(l, l[49].score + 1, 50) && A.makesList(l.slice(0, 49), 1, 50)); assert.deepEqual(A.clean({ scores: 1 }.scores, 50), []);
}
console.log("arena ok");
