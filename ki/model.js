// A tiny GPT, forward pass only: letters in, chances for the next letter out. Trained by tiny-lm on the server, weights in ages.bin.
const TinyGPT = (() => {
  const D = 32, LAYERS = 2, HEADS = 4, HS = D / HEADS, F = 4 * D, V = 27, MAX = 16; // letter 0 = start/end of a name, 1-26 = a-z
  const SHAPE = [["wte", V * D], ["wpe", MAX * D]];
  for (let l = 0; l < LAYERS; l++) SHAPE.push([l + "ln1g", D], [l + "ln1b", D], [l + "wqkv", D * 3 * D], [l + "wo", D * D], [l + "ln2g", D], [l + "ln2b", D], [l + "w1", D * F], [l + "b1", F], [l + "w2", F * D], [l + "b2", D]);
  SHAPE.push(["lnfg", D], ["lnfb", D], ["wh", D * V], ["bh", V]);
  const SIZE = SHAPE.reduce((n, [, len]) => n + 4 + len, 0);  // per tensor: float32 step size, then one signed byte per number

  function read(buf, age) {
    const v = new DataView(buf, age * SIZE, SIZE), m = {}; let o = 0;
    for (const [name, len] of SHAPE) {
      const step = v.getFloat32(o, true); o += 4;
      m[name] = Float64Array.from({ length: len }, (_, i) => v.getInt8(o + i) * step); o += len;
    }
    return m;
  }
  const times = (x, W, n, k, b) => { // row x[n] times W[n,k], plus b
    const y = b ? Float64Array.from(b) : new Float64Array(k);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) y[j] += x[i] * W[i * k + j];
    return y;
  };
  const norm = (x, g, b) => {
    const mean = x.reduce((a, c) => a + c) / D, r = 1 / Math.sqrt(x.reduce((a, c) => a + (c - mean) ** 2, 0) / D + 1e-5);
    return x.map((c, i) => (c - mean) * r * g[i] + b[i]);
  };
  // chances for the letter after `letters` (which starts with 0); heat < 1 plays safe, > 1 takes risks
  function next(m, letters, heat = 1) {
    let rows = letters.map((c, t) => Float64Array.from({ length: D }, (_, i) => m.wte[c * D + i] + m.wpe[t * D + i]));
    for (let l = 0; l < LAYERS; l++) {
      const qkv = rows.map(x => times(norm(x, m[l + "ln1g"], m[l + "ln1b"]), m[l + "wqkv"], D, 3 * D));
      rows = rows.map((x, t) => {
        const seen = new Float64Array(D);
        for (let h = 0; h < HEADS; h++) {
          const at = h * HS, w = [];
          for (let s = 0; s <= t; s++) { let d = 0; for (let i = 0; i < HS; i++) d += qkv[t][at + i] * qkv[s][D + at + i]; w.push(d / Math.sqrt(HS)); }
          softmax(w).forEach((p, s) => { for (let i = 0; i < HS; i++) seen[at + i] += p * qkv[s][2 * D + at + i]; });
        }
        const o = times(seen, m[l + "wo"], D, D), y = x.map((c, i) => c + o[i]);
        const f = times(times(norm(y, m[l + "ln2g"], m[l + "ln2b"]), m[l + "w1"], D, F, m[l + "b1"]).map(c => Math.max(0, c)), m[l + "w2"], F, D, m[l + "b2"]);
        return y.map((c, i) => c + f[i]);
      });
    }
    return softmax(Array.from(times(norm(rows[rows.length - 1], m.lnfg, m.lnfb), m.wh, D, V, m.bh), z => z / heat));
  }
  const softmax = z => { const top = Math.max(...z), e = z.map(c => Math.exp(c - top)), sum = e.reduce((a, c) => a + c); return e.map(c => c / sum); };
  function name(m, heat, random) {
    const s = [0];
    while (s.length < MAX) {
      const p = next(m, s, heat); let r = random(), c = 0;
      while (c < V - 1 && (r -= p[c]) > 0) c++;
      if (!c) break;
      s.push(c);
    }
    return s.slice(1).map(c => String.fromCharCode(96 + c)).join("");
  }
  return { SHAPE, SIZE, MAX, read, next, name };
})();
if (typeof module !== "undefined") module.exports = TinyGPT;
