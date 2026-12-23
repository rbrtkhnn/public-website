// Page around the tiny model (model.js): two sliders, invented names, chances for the next letter. Nothing is stored or sent.
(async () => {
  const G = TinyGPT, $ = id => document.getElementById(id), de = document.documentElement.lang === "de", lang = de ? "de-DE" : "en-GB";
  const T = de ? { end: "Ende", none: "Das Modell konnte nicht geladen werden. Lade die Seite neu.", steps: "Übungsschritte", unsure: "so unsicher wie ein Würfel mit", letters: "Seiten", empty: "(gleich Schluss)", add: "anhängen", untrained: "noch nie geübt" }
    : { end: "end", none: "The model could not be loaded. Please reload the page.", steps: "practice steps", unsure: "as unsure as a die with", letters: "sides", empty: "(ends at once)", add: "add", untrained: "never practised" };
  const num = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const AGES = JSON.parse($("age").dataset.ages);  // [steps, sides of an equally unsure die = exp(loss)], measured on names it never saw
  let models;
  try {
    const r = await fetch("/ki/ages.bin?v=1"); if (!r.ok) throw new Error(r.status);
    const buf = await r.arrayBuffer(); models = AGES.map((_, i) => G.read(buf, i));
  } catch {
    $("say").setAttribute("role", "alert"); $("say").textContent = T.none;
    for (const e of document.querySelectorAll("main input, main button")) e.disabled = true;
    return;
  }

  // the same luck for every age, so only the practice changes the names
  let seed = 1 + Math.floor(Math.random() * 4294967294);
  const luck = s => () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  const upper = s => s ? s[0].toUpperCase() + s.slice(1) : T.empty;
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  const heat = () => +$("heat").value;
  function drawNames() {
    const m = models[+$("age").value];
    $("names").replaceChildren(...Array.from({ length: 12 }, (_, i) => el("li", { textContent: upper(G.name(m, heat(), luck(((seed + i * 2654435761) >>> 0) || 1))) })));
  }
  function drawNext() {
    const typed = [...$("typed").value].map(c => c.charCodeAt(0) - 96);
    const p = G.next(models[+$("age").value], [0, ...typed], heat()), full = typed.length >= G.MAX - 1;
    const best = p.map((v, c) => [v, c]).sort((a, b) => b[0] - a[0]).slice(0, 8);
    $("next").replaceChildren(...best.map(([v, c]) => {
      const letter = c ? String.fromCharCode(96 + c) : T.end, share = num(100 * v, v < .0995 ? 1 : 0) + " %";
      const b = el("button", { className: "chance", disabled: !c || full, onclick: () => { $("typed").value += letter; drawNext(); ($("next").querySelector("button:enabled") || $("clear")).focus({ preventScroll: true }); } },
        el("b", { textContent: letter }), el("i"), el("span", { textContent: share }));
      if (c) b.setAttribute("aria-label", `${letter} ${T.add}, ${share}`);
      b.children[1].style.setProperty("--p", v);
      return b;
    }));
  }
  function draw() {
    const [steps, unsure] = AGES[+$("age").value], word = steps ? `${num(steps)} ${T.steps}` : T.untrained;
    $("say").replaceChildren(el("b", { textContent: word }), ` · ${T.unsure} ${num(unsure, 1)} ${T.letters}`);
    $("age").setAttribute("aria-valuetext", $("say").textContent);
    $("heat-out").textContent = num(heat(), 1);
    $("names").setAttribute("aria-live", "off"); drawNames(); drawNext();
  }
  $("age").oninput = $("heat").oninput = draw;
  $("more").onclick = () => { seed = 1 + Math.floor(Math.random() * 4294967294); $("names").setAttribute("aria-live", "polite"); drawNames(); };
  $("typed").oninput = () => { const t = $("typed"), clean = t.value.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "").slice(0, G.MAX - 1); if (t.value !== clean) t.value = clean; drawNext(); };
  $("clear").onclick = () => { $("typed").value = ""; drawNext(); $("typed").focus(); };
  $("typed").oninput();  // letters typed while the model was loading
  draw();
})();
