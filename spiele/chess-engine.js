// Chess rules, and a whole game as a short text for a link. No computer opponent. Squares 0-63: a8 = 0, h1 = 63.
// Pieces: "PNBRQK" white, "pnbrqk" black, "" empty. Checked by perft counts: node tools/test_chess.js
const Chess = (() => {
  const START = "rnbqkbnrpppppppp" + " ".repeat(32) + "PPPPPPPPRNBQKBNR";
  const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]], BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ALL = [...ROOK, ...BISHOP];
  const isWhite = p => p >= "A" && p <= "Z", mine = (p, white) => p !== "" && isWhite(p) === white;
  const name = s => "abcdefgh"[s & 7] + (8 - (s >> 3));

  // pos: {b: 64 pieces, white: to move, castle: "KQkq", ep: square a pawn just jumped over or -1, half: half moves since a capture or pawn move}
  const start = () => ({ b: [...START].map(c => c.trim()), white: true, castle: "KQkq", ep: -1, half: 0 });
  function fromFen(fen) {
    const [rows, side, castle, ep, half] = fen.split(" ");
    return { b: [...rows.replace(/\//g, "").replace(/\d/g, n => " ".repeat(+n))].map(c => c.trim()), white: side === "w", castle: castle.replace("-", ""),
             ep: ep === "-" ? -1 : "abcdefgh".indexOf(ep[0]) + (8 - ep[1]) * 8, half: +half || 0 };
  }

  const step = (s, [dx, dy]) => { const x = (s & 7) + dx, y = (s >> 3) + dy; return x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x; };
  function attacked(b, s, byWhite) {
    const is = (t, kinds) => t >= 0 && mine(b[t], byWhite) && kinds.includes(b[t].toUpperCase());
    if (KNIGHT.some(d => is(step(s, d), "N")) || ALL.some(d => is(step(s, d), "K"))) return true;
    if ([-1, 1].some(dx => is(step(s, [dx, byWhite ? 1 : -1]), "P"))) return true;
    const ray = (dirs, kinds) => dirs.some(d => { let t = step(s, d); while (t >= 0 && !b[t]) t = step(t, d); return is(t, kinds); });
    return ray(ROOK, "RQ") || ray(BISHOP, "BQ");
  }
  const inCheck = p => attacked(p.b, p.b.indexOf(p.white ? "K" : "k"), !p.white);

  function play(p, { from, to, promo }) {
    const b = p.b.slice(), piece = b[from], kind = piece.toUpperCase(), up = p.white ? -8 : 8;
    const quiet = kind !== "P" && !b[to];
    b[to] = promo ? (p.white ? promo.toUpperCase() : promo) : piece; b[from] = "";
    if (kind === "P" && to === p.ep) b[to - up] = "";
    if (kind === "K" && Math.abs(to - from) === 2) { const r = to > from ? to + 1 : to - 2; b[(from + to) / 2] = b[r]; b[r] = ""; }
    const gone = { 60: "KQ", 4: "kq", 63: "K", 56: "Q", 7: "k", 0: "q" };  // king or rook moved, or the rook was taken
    const castle = [...p.castle].filter(c => !((gone[from] ?? "") + (gone[to] ?? "")).includes(c)).join("");
    return { b, white: !p.white, castle, ep: kind === "P" && Math.abs(to - from) === 16 ? (from + to) / 2 : -1, half: quiet ? p.half + 1 : 0 };
  }

  function moves(p) {
    const out = [], { b, white } = p, up = white ? -1 : 1;
    const add = (from, to) => (b[from].toUpperCase() === "P" && (to < 8 || to > 55) ? [..."qrbn"] : [""]).forEach(promo => out.push({ from, to, promo }));
    b.forEach((piece, s) => {
      if (!mine(piece, white)) return;
      const kind = piece.toUpperCase();
      if (kind === "P") {
        const one = step(s, [0, up]), two = one >= 0 ? step(one, [0, up]) : -1;
        if (one >= 0 && !b[one]) { add(s, one); if (s >> 3 === (white ? 6 : 1) && !b[two]) add(s, two); }
        for (const dx of [-1, 1]) { const t = step(s, [dx, up]); if (t >= 0 && (mine(b[t], !white) || t === p.ep)) add(s, t); }
      } else for (const d of { N: KNIGHT, R: ROOK, B: BISHOP, Q: ALL, K: ALL }[kind])
        for (let t = step(s, d); t >= 0 && !mine(b[t], white); t = step(t, d)) { add(s, t); if (b[t] || "NK".includes(kind)) break; }
    });
    const k = white ? 60 : 4, [short, long] = white ? "KQ" : "kq";
    if (p.castle && !attacked(b, k, !white)) {
      if (p.castle.includes(short) && !b[k + 1] && !b[k + 2] && !attacked(b, k + 1, !white)) add(k, k + 2);
      if (p.castle.includes(long) && !b[k - 1] && !b[k - 2] && !b[k - 3] && !attacked(b, k - 1, !white)) add(k, k - 2);
    }
    return out.filter(m => { const q = play(p, m); return !attacked(q.b, q.b.indexOf(white ? "K" : "k"), !white); });
  }

  // Same position for the repetition rule: an en passant square counts only if a pawn may really take there.
  const key = p => p.b.map(c => c || ".").join("") + p.white + p.castle + (p.ep >= 0 && moves(p).some(m => m.to === p.ep && p.b[m.from].toUpperCase() === "P") ? p.ep : "");
  // "" (goes on), "mate", "stalemate", "material", "repetition", "fifty"
  function result(positions) {
    const p = positions.at(-1);
    if (!moves(p).length) return inCheck(p) ? "mate" : "stalemate";
    const left = p.b.map((c, s) => [c.toUpperCase(), (s + (s >> 3)) % 2]).filter(([c]) => c && c !== "K");
    if (!left.length || (left.length === 1 && "NB".includes(left[0][0])) || (left.every(([c]) => c === "B") && new Set(left.map(x => x[1])).size === 1)) return "material";
    if (p.half >= 100) return "fifty";
    const now = key(p);
    return positions.slice(-p.half - 1).filter(q => key(q) === now).length >= 3 ? "repetition" : "";
  }

  // The game as text: two characters per move (from, to), one more for a promotion, then four letters that catch a cut link.
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const sum = t => { let h = 7; for (const c of t) h = (h * 131 + c.charCodeAt(0)) % 7311616; return [140608, 2704, 52, 1].map(n => ABC[Math.floor(h / n) % 52]).join(""); };
  const encode = ms => { const t = ms.map(m => ABC[m.from] + ABC[m.to] + m.promo).join(""); return t && t + sum(t); };
  // -> {moves, positions}, or null if it is cut, changed or not a legal game
  function decode(text) {
    const t = text.slice(0, -4), game = { moves: [], positions: [start()] };
    if (text && (text.length < 6 || sum(t) !== text.slice(-4))) return null;
    for (let i = 0; i < t.length;) {
      const p = game.positions.at(-1), from = ABC.indexOf(t[i]), to = ABC.indexOf(t[i + 1] ?? "?"); i += 2;
      const fits = moves(p).filter(m => m.from === from && m.to === to), promo = fits.length > 1 ? t[i++] : "", m = fits.find(m => m.promo === promo);
      if (!m || result(game.positions)) return null;
      game.moves.push(m); game.positions.push(play(p, m));
    }
    return game;
  }

  // Standard notation with English letters: "Nf3", "exd5", "O-O", "e8=Q#"
  function san(p, m) {
    const kind = p.b[m.from].toUpperCase(), q = play(p, m), takes = p.b[m.to] || (kind === "P" && m.to === p.ep) ? "x" : "";
    let t;
    if (kind === "K" && Math.abs(m.to - m.from) === 2) t = m.to > m.from ? "O-O" : "O-O-O";
    else if (kind === "P") t = (takes && name(m.from)[0]) + takes + name(m.to) + (m.promo && "=" + m.promo.toUpperCase());
    else {
      const twins = moves(p).filter(x => x.to === m.to && x.from !== m.from && p.b[x.from] === p.b[m.from]).map(x => name(x.from)), [f, r] = name(m.from);
      t = kind + (!twins.length ? "" : twins.every(x => x[0] !== f) ? f : twins.every(x => x[1] !== r) ? r : f + r) + takes + name(m.to);
    }
    return t + (inCheck(q) ? (moves(q).length ? "+" : "#") : "");
  }
  return { start, fromFen, moves, play, inCheck, result, encode, decode, san, name, isWhite };
})();
if (typeof module !== "undefined") module.exports = Chess;
