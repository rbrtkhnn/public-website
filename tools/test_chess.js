// node tools/test_chess.js   Move counts against the published perft tables (chessprogramming.org/Perft_Results), then the link format and the draws.
const assert = require("assert"), C = require("../spiele/chess-engine.js");
const perft = (p, d) => { const ms = C.moves(p); return d === 1 ? ms.length : ms.reduce((n, m) => n + perft(C.play(p, m), d - 1), 0); };
for (const [fen, ...want] of [
  ["rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", 20, 400, 8902],
  ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", 48, 2039, 97862],
  ["8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", 14, 191, 2812, 43238],
  ["r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", 6, 264, 9467],
  ["rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", 44, 1486, 62379],
]) want.forEach((n, i) => assert.equal(perft(C.fromFen(fen), i + 1), n, fen + " depth " + (i + 1)));

const game = list => { const g = { moves: [], positions: [C.start()], san: [] };
  for (const t of list.split(" ")) { const p = g.positions.at(-1), m = C.moves(p).find(m => C.san(p, m) === t); assert.ok(m, t); g.san.push(t); g.moves.push(m); g.positions.push(C.play(p, m)); } return g; };
const fool = game("f3 e5 g4 Qh4#"); assert.equal(C.result(fool.positions), "mate");
const promo = game("a4 b5 axb5 a6 bxa6 Bb7 a7 Bc6 axb8=N Rxb8 Rxa8".replace(" Rxa8", ""));  // under-promotion in the link
const castle = game("e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 O-O Nbd2");
for (const g of [fool, promo, castle]) {
  const t = C.encode(g.moves), back = C.decode(t);
  assert.deepEqual(back.moves, g.moves); assert.deepEqual(back.positions.at(-1), g.positions.at(-1)); assert.match(t, /^[\w-]+[A-Za-z]$/);
  for (let i = 1; i < t.length; i++) assert.ok(!C.decode(t.slice(0, i)) || i < 1, "cut at " + i);  // a cut link is noticed
  assert.equal(C.decode("A" + t.slice(1)), null);
}
assert.deepEqual(C.decode("").moves, []); assert.equal(C.decode("AA"), null); assert.equal(C.decode("AAAAAA"), null); assert.equal(C.decode("%%%%"), null);
assert.equal(C.decode(C.encode([...fool.moves, { from: 48, to: 40, promo: "" }])), null);  // nothing after mate
assert.equal(C.result(game("Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8").positions), "repetition");
const at = fen => C.result([C.fromFen(fen)]);
assert.deepEqual(["7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", "7k/8/6K1/8/8/8/8/6N1 w - - 0 1", "7k/8/6K1/8/8/8/8/6R1 w - - 100 90", "7k/8/6K1/8/8/8/6B1/6N1 w - - 0 1", "5b1k/8/6K1/8/8/8/8/B7 w - - 0 1"].map(at),
  ["stalemate", "material", "fifty", "", "material"]);
{ // random games there and back; every cut is noticed, and a very long link opens quickly
  let seed = 7; const pick = n => (seed = (seed * 48271) % 2147483647) % n;
  for (let g = 0; g < 12; g++) {
    const ms = [], ps = [C.start()];
    while (!C.result(ps) && ms.length < 300) { const l = C.moves(ps.at(-1)), m = l[pick(l.length)]; ms.push(m); ps.push(C.play(ps.at(-1), m)); }
    const t = C.encode(ms); assert.deepEqual(C.decode(t).positions, ps); for (let i = 1; i < t.length; i++) assert.equal(C.decode(t.slice(0, i)), null);
  }
}
console.log("chess ok");
