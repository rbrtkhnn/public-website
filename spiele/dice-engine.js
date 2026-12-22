// Best play for five dice and 13 boxes: what every choice of a turn is worth on average.
// Works with the table dice.bin.gz: the average points still to come for each state (filled boxes, upper sum up to 63), times 256.
// The table comes from a separate solver written in C; this file repeats its last step, one turn.
const DiceEngine = (() => {
  const BOXES = 13, SIXES = 5, K3 = 6, K4 = 7, FULL = 8, SMALL = 9, LARGE = 10, FIVE = 11, CHANCE = 12;
  const START = 245.870775;

  function points(c, box) { // c = how many of each value
    let sum = 0, max = 0, two = 0, three = 0, run = 0, best = 0;
    for (let i = 0; i < 6; i++) {
      sum += c[i] * (i + 1); max = Math.max(max, c[i]);
      if (c[i] === 2) two++;
      if (c[i] === 3) three++;
      run = c[i] ? run + 1 : 0; best = Math.max(best, run);
    }
    switch (box) {
      case K3: return max >= 3 ? sum : 0;
      case K4: return max >= 4 ? sum : 0;
      case FULL: return two && three ? 25 : 0;
      case SMALL: return best >= 4 ? 30 : 0;
      case LARGE: return best >= 5 ? 40 : 0;
      case FIVE: return max === 5 ? 50 : 0;
      case CHANCE: return sum;
      default: return c[box] * (box + 1);
    }
  }

  // every set of 0 to 5 dice, small ones first; the last 252 are full throws
  const sets = [], id = {};
  for (let n = 0; n <= 5; n++) (function build(c, left) {
    if (c.length === 5) { c = [...c, left]; id[c] = sets.length; sets.push({ c, n }); return; }
    for (let k = 0; k <= left; k++) build([...c, k], left - k);
  })([], n);
  const throws = sets.filter(s => s.n === 5), partial = sets.filter(s => s.n < 5).reverse();
  for (const s of partial) s.add = s.c.map((_, d) => id[s.c.map((x, i) => x + (i === d))]);
  for (const s of throws) {
    s.points = Array.from({ length: BOXES }, (_, b) => points(s.c, b));
    s.sub = sets.flatMap((k, i) => k.c.every((x, d) => x <= s.c[d]) ? [i] : []);
  }

  const upperAfter = (up, box, p) => box > SIXES ? up : Math.min(63, up + p);
  const bonus = (up, up2) => up < 63 && up2 === 63 ? 35 : 0;
  const best = (e, set) => sets[set].sub.reduce((a, b) => e[b] > e[a] ? b : a);

  // worth(set, box) = points for writing it there now plus what the rest of the game brings;
  // keep[1], keep[2] = value of keeping a set of dice with one or two throws left
  function turn(table, used, up) {
    const worth = (set, box) => {
      const p = sets[set].points[box], up2 = upperAfter(up, box, p);
      return p + bonus(up, up2) + table[(used | 1 << box) * 64 + up2] / 256;
    };
    const open = [...Array(BOXES).keys()].filter(b => !(used >> b & 1));
    const bestBox = set => open.reduce((a, b) => worth(set, b) > worth(set, a) ? b : a);
    const average = e => { for (const s of partial) e[id[s.c]] = s.add.reduce((a, t) => a + e[t], 0) / 6; return e; };
    const fill = f => { const e = new Float64Array(sets.length); for (const s of throws) { const i = id[s.c]; e[i] = f(i); } return average(e); };
    const one = fill(i => worth(i, bestBox(i))), two = fill(i => one[best(one, i)]);
    return { worth, bestBox, keep: [null, one, two] };
  }

  return { BOXES, START, sets, id, points, upperAfter, bonus, best, turn };
})();
if (typeof module !== "undefined") module.exports = DiceEngine;
