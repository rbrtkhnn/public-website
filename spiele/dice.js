// Five dice, 13 boxes, and a coach that says what each choice cost against best play (dice-engine.js). Nothing is stored.
(() => {
  const E = DiceEngine, $ = id => document.getElementById(id), de = document.documentElement.lang === "de";
  const T = de ? {
    boxes: ["Einser", "Zweier", "Dreier", "Vierer", "Fünfer", "Sechser", "Dreierpasch", "Viererpasch", "Full House", "Kleine Straße", "Große Straße", "Fünf gleiche", "Chance"],
    bonus: "Bonus", start: "Neues Spiel", roll: n => `Wurf ${n} von 3`, load: "Lädt …", die: "Würfel", dice: d => `Gewürfelt: ${d}.`,
    first: "Alle fünf Würfel sind gefallen. Tippe an, was liegen bleibt, und wirf den Rest, oder trag gleich ein.",
    last: "Letzter Wurf: Trag die Punkte in ein Feld ein.", none: "Der Trainer konnte nicht geladen werden. Spielen geht trotzdem.",
    good: "Beste Wahl.", cost: (x, y) => `Das kostet im Schnitt ${x} Punkte. Besser: ${y}.`, keep: d => d ? `${d} behalten` : "alles neu werfen", write: b => `${b} eintragen`,
    wrote: (p, b) => `${p} in ${b}.`, points: p => p === 1 ? "Punkt" : "Punkte", empty: "frei",
    end: s => `Fertig: ${s} Punkte.`, split: (avg, lost, luck) => `Perfektes Spiel holt im Schnitt ${avg}. Deine Entscheidungen haben ${lost} gekostet, dein Würfelglück war ${luck}.`,
  } : {
    boxes: ["Ones", "Twos", "Threes", "Fours", "Fives", "Sixes", "Three of a kind", "Four of a kind", "Full house", "Small straight", "Large straight", "Five of a kind", "Chance"],
    bonus: "Bonus", start: "New game", roll: n => `Throw ${n} of 3`, load: "Loading …", die: "Die", dice: d => `Thrown: ${d}.`,
    first: "All five dice are down. Tap the ones to keep and throw the rest, or fill a box right away.",
    last: "Last throw: write the points into a box.", none: "The coach could not be loaded. You can still play.",
    good: "Best choice.", cost: (x, y) => `That costs ${x} points on average. Better: ${y}.`, keep: d => d ? `keep ${d}` : "throw all again", write: b => `write ${b}`,
    wrote: (p, b) => `${p} in ${b}.`, points: p => p === 1 ? "point" : "points", empty: "open",
    end: s => `Done: ${s} points.`, split: (avg, lost, luck) => `Perfect play averages ${avg}. Your choices cost ${lost}, your luck with the dice was ${luck}.`,
  };
  const num = x => x.toLocaleString(de ? "de-DE" : "en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const signed = x => (x < -0.05 ? "−" : x < 0.05 ? "±" : "+") + num(Math.abs(x));
  const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]; // places in a 3 x 3 grid

  let table = null, loading = null, turn = null, g = null;

  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const dice = [0, 1, 2, 3, 4].map(i => $("dice").appendChild(el("button", { className: "die", onclick: () => { g.kept[i] = !g.kept[i]; draw(); } })));
  const box = T.boxes.map((name, b) => el("button", { className: "box", onclick: () => write(b) }, el("span", { textContent: name.replace(/pasch$/, "\u00adpasch") }), el("b")));
  const bonusRow = el("div", { className: "box" }, el("span", { textContent: T.bonus }), el("b"));
  $("sheet").append(...box.slice(0, 6), bonusRow, ...box.slice(6));

  const load = () => loading || (loading = fetch("/spiele/dice.bin.gz").then(async r => {
    if (!r.ok) throw new Error(r.status);
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), v = new DataView(buf);
    table = Uint16Array.from({ length: buf.byteLength / 2 }, (_, i) => v.getUint16(2 * i, true));
  }).catch(() => { loading = null; })); // no coach this game; the next game tries again

  const setOf = values => { const c = [0, 0, 0, 0, 0, 0]; for (const v of values) c[v - 1]++; return E.id[c]; };
  const names = set => E.sets[set].c.flatMap((n, i) => Array(n).fill(i + 1)).join(" ");
  const say = (...lines) => $("coach").replaceChildren(...lines.map(t => el("p", { textContent: t })));

  // the best that can be made of the dice on the table: its value, and what to do for it
  function advice() {
    const set = setOf(g.dice), stop = turn.bestBox(set), now = turn.worth(set, stop), left = 3 - g.thrown;
    if (left) {
      const e = turn.keep[left], k = E.best(e, set);
      if (e[k] > now + 0.001) return { value: e[k], text: T.keep(names(k)) };
    }
    return { value: now, text: T.write(T.boxes[stop]) };
  }
  function judge(value) {
    if (!g.coach) return [];
    const a = advice(), cost = Math.max(0, a.value - value);
    if (cost < 0.05) return [T.good]; // under the table's rounding and the one decimal shown
    g.lost += cost;
    return [T.cost(num(cost), a.text)];
  }

  function cast() {
    g.dice = g.dice.map((v, i) => g.kept[i] ? v : 1 + Math.floor(Math.random() * 6));
    g.thrown++;
  }
  async function press() {
    if (!g || g.used === 8191) {
      $("throw").disabled = true; $("throw").textContent = T.load;
      if (!table) await load();
      g = { used: 0, up: 0, score: 0, lost: 0, got: Array(13).fill(null), dice: Array(5).fill(1), kept: Array(5).fill(false), thrown: 0, coach: !!table };
    }
    let lines = [];
    if (g.thrown) lines = judge(g.coach ? turn.keep[3 - g.thrown][setOf(g.dice.filter((_, i) => g.kept[i]))] : 0);
    else if (g.coach) turn = E.turn(table, g.used, g.up);
    cast();
    if (g.thrown === 3) lines.push(T.last);
    else if (!g.used && g.thrown === 1) lines.push(T.first, ...(g.coach ? [] : [T.none]));
    say(...lines); draw();
    $("coach").prepend(el("p", { className: "sr", textContent: T.dice(g.dice.join(" ")) })); // only heard: the dice show it
    if (g.thrown === 3) box.find(x => !x.disabled).focus({ preventScroll: true }); // the throw button is disabled now
    else if (document.activeElement === document.body) $("throw").focus({ preventScroll: true }); // lost while loading
  }
  function write(b) {
    const p = E.points(E.sets[setOf(g.dice)].c, b), lines = [T.wrote(p, T.boxes[b]), ...judge(g.coach ? turn.worth(setOf(g.dice), b) : 0)];
    const up = E.upperAfter(g.up, b, p);
    g.score += p + E.bonus(g.up, up); g.up = up; g.got[b] = p; g.used |= 1 << b; g.thrown = 0; g.kept.fill(false);
    if (g.used === 8191) {
      lines.push(T.end(g.score));
      if (g.coach) lines.push(T.split(num(E.START), num(g.lost), signed(g.score - E.START + g.lost)));
    }
    say(...lines); draw(); $("throw").focus({ preventScroll: true }); // the box just pressed is disabled now
  }

  function draw() {
    const playing = g && g.used !== 8191, live = playing && g.thrown > 0, set = live && setOf(g.dice);
    dice.forEach((d, i) => {
      const v = live ? g.dice[i] : 0, kept = live && g.thrown < 3 && g.kept[i];
      d.disabled = !live || g.thrown === 3;
      d.setAttribute("aria-pressed", kept); d.setAttribute("aria-label", v ? `${T.die} ${i + 1}: ${v}` : `${T.die} ${i + 1}`);
      d.replaceChildren(...Array.from({ length: 9 }, (_, p) => el("i", { className: v && PIPS[v - 1].includes(p) ? "on" : "" })));
    });
    box.forEach((x, b) => {
      const got = g?.got[b] ?? null, p = got === null && live ? E.sets[set].points?.[b] : got;
      x.disabled = !live || got !== null; x.dataset.state = got !== null ? "done" : live ? "open" : "";
      x.lastChild.textContent = p ?? "–";
      x.setAttribute("aria-label", `${T.boxes[b]}: ${p ?? T.empty}${got === null && live ? " " + T.points(p) : ""}`);
    });
    const up = g ? g.got.slice(0, 6).reduce((a, x) => a + (x ?? 0), 0) : 0;
    bonusRow.lastChild.textContent = up >= 63 ? 35 : `${up}/63`;
    bonusRow.dataset.state = up >= 63 ? "done" : "";
    $("total").textContent = g ? g.score : 0; $("lost").textContent = g && !g.coach ? "–" : num(g ? g.lost : 0);
    $("throw").textContent = playing ? T.roll(Math.min(3, g.thrown + 1)) : T.start;
    $("throw").disabled = playing && (g.thrown === 3 || (live && g.kept.every(Boolean)));
  }
  $("throw").addEventListener("click", press);
  draw();
})();
