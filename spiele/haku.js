// The ox that would not calm: four short scenes from chapter one of The Tale of Haku. Drawing, input and text; the ox's rules: haku-engine.js
(() => {
  const $ = id => document.getElementById(id), de = document.documentElement.lang === "de", H = Haku;
  const T = de ? {
    start: "Anfangen", next: "Weiter", again: "Noch einmal von vorn", retry: "Zurück zu dem Moment davor", soundOn: "Ton an", soundOff: "Ton aus", read: "Kapitel eins lesen (Englisch)",
    stone: ["Prüfungstag in der Dorfschule. Die anderen haben ihre Steine zum Glühen gebracht. Jetzt hältst du deinen.", "Drück und halte: Die Wärme kommt zu dir."], letGo: "Und jetzt lass los.",
    stoneEnd: "Der Stein ist kälter als vorher. „Interessant“, sagt der Lehrer, so wie Erwachsene es sagen, wenn sie gar nichts damit meinen.",
    ox: "Erntezeit. Die Dreschmaschine schreit, das Stroh brennt, und Bell, die alte Zugkuh, reißt sich los. Hinter dir am Zaun stehen die Kinder. Ilsa hat den Pfeil schon auf der Sehne. Bell ist nicht böse. Sie hat Angst.",
    oxHow: "Halten: Ihre Angst kommt zu dir. Loslassen: Der Boden nimmt sie.", tooMuch: "Zu viel auf einmal. Alles stürzt zurück in sie.", near: "Ilsa zieht die Sehne bis an die Wange.", fire: "Hinter ihr schlagen die Männer das Feuer aus.",
    lost: "Ilsa lässt die Sehne los. Sie musste es tun. Lange sagt niemand ein Wort.", calm: "Bell steht. Sie zittert am ganzen Körper. Dann drückt sie den Kopf gegen deine Brust, wie immer, wenn sie einen Apfel will.",
    bridge: ["Die Brücke, auf dem Heimweg. Ilsa bleibt stehen. Ihre Hände zittern.", "„Du hast dich vor meinen Pfeil gestellt.“", "„Ich hätte getroffen, Haku. Ich hätte getroffen.“", "Der Fluss ist laut vom Regen in den Bergen.", "„Warum dann?“"],
    dont: "Sie zieht die Hände weg. „Nicht. Das ist meine Angst.“", answer: "„Weil sie nicht böse war. Sie hatte nur Angst.“",
    bridgeEnd: "Ilsa sieht dich an, als hättest du eine andere Sprache gesprochen. Aber ihre Hände sind ruhig. Genommen hast du ihr nichts. Du bist nur geblieben.",
    roof: "Abends auf dem Dach des Backhauses. Die Ziegel sind warm. Unter allem liegt das Summen, wie jeden Tag deines Lebens.", stop: "Dann hört es auf.", back: "Bei neun kommt es zurück. Schwächer.",
    dogs: "Um Mitternacht sitzen am Feldrand zwei Hunde und sehen zu deinem Fenster hinauf. „Na gut“, sagst du zu niemandem. „Na gut. Ich hole meine Stiefel.“",
    scene: { "": "Zeichnung: eine stille Wiese", stone: "Zeichnung: Haku hält einen Stein", ox: "Zeichnung: Haku hält die Hände an eine Kuh, hinter ihm Ilsa mit dem Bogen", bridge: "Zeichnung: Haku und Ilsa auf der Brücke", roof: "Zeichnung: Haku auf dem Dach, in der Ferne der leuchtende Wald" },
  } : {
    start: "Begin", next: "Continue", again: "Once more from the start", retry: "Back to the moment before", soundOn: "Sound on", soundOff: "Sound off", read: "Read chapter one",
    stone: ["Testing day at the village school. The others made their stones glow. Now you hold yours.", "Press and hold: its warmth comes to you."], letGo: "And now let go.",
    stoneEnd: "The stone is colder than before. “Interesting,” says the teacher, the way adults say it when they mean nothing at all.",
    ox: "Harvest. The thresher screams, the stubble burns, and Bell, the Tanners' old ox, breaks loose. Behind you, at the fence, stand the children. Ilsa already has an arrow on the string. Bell isn't bad. She is afraid.",
    oxHow: "Hold: her fear comes to you. Let go: the ground takes it.", tooMuch: "Too much at once. All of it rushes back into her.", near: "Ilsa draws the string to her cheek.", fire: "Behind her, the men beat the fire out.",
    lost: "Ilsa lets go of the string. She had to. For a long time nobody says a word.", calm: "Bell stands. She is trembling all over. Then she pushes her head against your chest, the way she does when she wants an apple.",
    bridge: ["The bridge, on the way home. Ilsa stops. Her hands are shaking.", "“You stepped in front of my arrow.”", "“I had it, Haku. I had the shot.”", "The river is loud with rain from the hills.", "“So why?”"],
    dont: "She pulls her hands away. “Don't. This fear is mine.”", answer: "“Because she wasn't bad. She was only afraid.”",
    bridgeEnd: "Ilsa looks at you as if you had said it in another language. But her hands are steady now. You took nothing from her. You only stayed.",
    roof: "Evening, on the bakehouse roof. The tiles are warm. Under everything lies the Hum, as on every day of your life.", stop: "Then it stops.", back: "At nine, it comes back. Fainter.",
    dogs: "Near midnight, two dogs sit at the edge of the field and look up at your window. “All right,” you say to nobody. “All right. Let me get my boots.”",
    scene: { "": "Drawing: a quiet meadow", stone: "Drawing: Haku holding a stone", ox: "Drawing: Haku with his hands on an ox, Ilsa with her bow behind him", bridge: "Drawing: Haku and Ilsa on the bridge", roof: "Drawing: Haku on the roof, the glowing forest far away" },
  };
  const canvas = $("scene"), ctx = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, HT = 0, k = 1, ground = 0, colour = {}, clock = 0, last = 0, hold = false, scene = "", hum = 1, glow = 1, dogs = 0, bow = 0, g = null;
  let from = 0, own = 0, up = false, motes = [];  // from: what the other one carries, own: what Haku carries (1 = all motes); up: let go into the air, not the ground

  // --- time: everything waits on the drawing loop, so a hidden tab pauses the story ---
  let waiting = [], keyed = false;  // keyed: space or Enter is physically down, whatever the story does with it
  const until = test => new Promise(done => waiting.push({ test, done }));
  const wait = s => { const at = clock + s; return until(() => clock >= at); };

  // --- text and buttons ---
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const say = (...lines) => $("say").replaceChildren(...lines.map(textContent => el("p", { textContent })));
  const add = textContent => $("say").append(el("p", { textContent }));
  function press(text) {  // one button to go on; it takes the focus only once nothing is held, or the release of the space bar would press it
    return new Promise(done => {
      const b = el("button", { type: "button", className: "btn", textContent: text });
      b.addEventListener("click", () => { $("go").replaceChildren(); done(); });
      $("go").replaceChildren(b); until(() => !hold && !keyed).then(() => wait(.1)).then(() => b.isConnected && b.focus());
    });
  }
  function enter(name) { scene = name; canvas.setAttribute("aria-label", T.scene[name]); }
  function holding(on) { $("hold").hidden = !on; canvas.classList.toggle("active", on); if (!on) hold = false; else $("hold").focus({ preventScroll: true }); }

  // --- input: press anywhere on the picture, on the button, or hold the space bar ---
  const down = e => { if ($("hold").hidden || e.button) return; e.preventDefault(); hold = true; };
  for (const x of [canvas, $("hold")]) { x.addEventListener("pointerdown", down); x.addEventListener("contextmenu", e => { if (!$("hold").hidden) e.preventDefault(); }); }
  const release = e => { hold = false; if (e.type === "blur" || e.type === "visibilitychange") keyed = false; };
  for (const x of ["pointerup", "pointercancel", "blur"]) addEventListener(x, release);
  document.addEventListener("visibilitychange", release);
  const key = e => (e.key === " " || e.key === "Enter") && !$("hold").hidden && (e.target === $("hold") || e.target === document.body);
  addEventListener("keydown", e => {
    if (e.key !== " " && e.key !== "Enter") return;
    if (e.repeat && !hold) return e.preventDefault();  // still down from the scene before: it must be let go first
    keyed = true; if (key(e)) { e.preventDefault(); hold = true; }
  });
  addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { if (key(e)) e.preventDefault(); hold = keyed = false; } });
  $("hold").addEventListener("click", e => { if (!e.detail) hold = !hold; });  // a screen reader can only click: one click holds, the next lets go

  // --- sound: the Hum, and a heart when Haku carries much. Off until asked for ---
  let audio = null, humGain, beat = 0, singing = false;
  $("sound").addEventListener("click", () => {
    if (!audio) {
      audio = new AudioContext(); humGain = audio.createGain(); humGain.gain.value = 0; humGain.connect(audio.destination);
      for (const [f, v] of [[98, .5], [98.6, .5], [147, .25], [196.4, .12]]) { const o = audio.createOscillator(), a = audio.createGain(); o.frequency.value = f; a.gain.value = v; o.connect(a).connect(humGain); o.start(); }
    }
    singing = !singing; if (singing) audio.resume(); else audio.suspend(); $("sound").textContent = singing ? T.soundOff : T.soundOn;
  });
  document.addEventListener("visibilitychange", () => { if (audio && singing) document.hidden ? audio.suspend() : audio.resume(); });
  $("sound").hidden = !window.AudioContext;
  function sing() {
    if (audio?.state !== "running") return;
    humGain.gain.setTargetAtTime(.1 * hum, audio.currentTime, hum ? .4 : .02);  // it stops the way a heart stops
    if (own > .08 && clock > beat) {
      beat = clock + .95 - .6 * Math.min(1, own / H.CAP);
      const o = audio.createOscillator(), a = audio.createGain(), t = audio.currentTime;
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(38, t + .12); a.gain.setValueAtTime(.35, t); a.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(a).connect(audio.destination); o.start(t); o.stop(t + .17);
    }
  }

  // --- what is carried, as motes that wander from one to the other ---
  function fill(n) { motes = Array.from({ length: n }, () => { const a = Math.random() * 7, r = Math.sqrt(Math.random()); return { at: "from", dx: Math.cos(a) * r, dy: Math.sin(a) * r, x: null, y: 0, gone: 0, w: 2 + Math.random() * 5 }; }); }
  function flow() {
    const n = motes.length, want = { from: Math.round(from * n), own: Math.round(own * n) }, has = { from: 0, own: 0, gone: 0 };
    for (const m of motes) has[m.at]++;
    const move = (a, b, c) => { for (const m of motes) { if (c <= 0) break; if (m.at === a) { m.at = b; m.gone = 0; has[a]--; has[b]++; c--; } } };
    move("from", "own", Math.min(has.from - want.from, want.own - has.own)); move("own", "from", Math.min(has.own - want.own, want.from - has.from));
    move("own", "gone", has.own - want.own); move("from", "gone", has.from - want.from); move("gone", "from", want.from - has.from); move("gone", "own", want.own - has.own);
  }
  function drawMotes(dt, places) {
    const shake = still ? 0 : .12 * k;
    for (const m of motes) {
      const p = places[m.at === "gone" ? (places.gone ? "gone" : "own") : m.at]; let x = p.x + m.dx * p.r, y = p.y + m.dy * p.r * (p.flat || 1);
      if (m.at === "gone") { m.gone += dt; y = up ? p.y - (1 + Math.abs(m.dy)) * 2 * k : ground + (.5 + Math.abs(m.dy)) * .9 * k; x = p.x + m.dx * 1.6 * k; }
      else { x += Math.sin(clock * m.w * 3) * shake; y += Math.cos(clock * m.w * 2.6) * shake; }
      if (m.x === null) { m.x = x; m.y = y; }
      const f = Math.min(1, dt * (m.at === "gone" ? 2.2 : 5)); m.x += (x - m.x) * f; m.y += (y - m.y) * f;
      const a = m.at === "gone" ? Math.max(0, 1 - m.gone / 1.3) : .9; if (!a) continue;
      ctx.globalAlpha = a; ctx.fillStyle = colour.red; ctx.beginPath(); ctx.arc(m.x, m.y, .055 * k, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // --- drawing; k = the size of things, a person is 1.7 k tall ---
  function resize() {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; HT = r.height; canvas.width = W * d; canvas.height = HT * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    k = Math.min(W / 8, HT / 4.6); ground = HT * .76;
  }
  function paint() { const c = getComputedStyle(document.documentElement); for (const n of ["text", "muted", "green", "red", "line", "soft"]) colour[n] = c.getPropertyValue("--" + n).trim(); }
  const stroke = (c, w, ...pts) => { ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.lineCap = ctx.lineJoin = "round"; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
  const disc = (c, x, y, rx, ry = rx, a = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, 7); ctx.fill(); };
  function person(x, y, c, hand, sit) {
    const hip = y - (sit ? .12 : .75) * k, neck = hip - .62 * k;
    if (sit) stroke(c, .15, [x, hip], [x + .42 * k, hip - .1 * k], [x + .62 * k, y + .2 * k]);
    else { stroke(c, .15, [x, hip], [x - .17 * k, y]); stroke(c, .15, [x, hip], [x + .19 * k, y]); }
    stroke(c, .3, [x, hip], [x, neck + .1 * k]); disc(c, x, neck - .24 * k, .2 * k);
    if (hand) stroke(c, .11, [x, neck + .14 * k], hand);
  }
  function ox(x, y, c, wild) {  // x: her forehead; she faces left
    const b = wild && !still ? Math.sin(clock * 17) * .05 * wild * k : 0; y += Math.min(0, b);
    for (const [dx, s] of [[.95, 1], [1.2, -1], [2.45, 1], [2.7, -1]]) stroke(c, .19, [x + dx * k, y - .8 * k], [x + (dx + s * .1 * wild) * k, y]);
    disc(c, x + 1.8 * k, y - 1.2 * k, 1.2 * k, .58 * k); disc(c, x + .95 * k, y - 1.42 * k, .55 * k, .45 * k); disc(c, x + .32 * k, y - 1.28 * k + b, .42 * k, .27 * k, -.45);
    stroke(c, .09, [x + .5 * k, y - 1.5 * k + b], [x + .28 * k, y - 1.78 * k + b], [x + .02 * k, y - 1.82 * k + b]); stroke(c, .07, [x + 2.95 * k, y - 1.4 * k], [x + 3.15 * k, y - .75 * k]);
  }
  function dog(x, fill, line) {  // sitting, looking left and up to the window; drawn twice: a wider shape first, as its outline
    const y = ground, parts = (c, o) => {
      stroke(c, .1 + o, [x + .3 * k, y - .08 * k], [x + .5 * k, y - .16 * k], [x + .56 * k, y - .36 * k]);
      disc(c, x + .16 * k, y - .22 * k, (.24 + o / 2) * k, (.23 + o / 2) * k); stroke(c, .24 + o, [x + .12 * k, y - .3 * k], [x - .06 * k, y - .68 * k]); stroke(c, .1 + o, [x - .1 * k, y - .5 * k], [x - .12 * k, y - .04 * k]);
      disc(c, x - .1 * k, y - .88 * k, (.17 + o / 2) * k); stroke(c, .13 + o, [x - .16 * k, y - .88 * k], [x - .36 * k, y - .95 * k]);
    };
    parts(line, .07); parts(fill, 0); stroke(line, .1, [x + .02 * k, y - .96 * k], [x + .08 * k, y - .72 * k]); disc(line, x - .4 * k, y - .97 * k, .045 * k);
  }
  function drawHum() {
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = .15 + .55 * hum - i * .08 * hum; ctx.strokeStyle = hum > .02 ? colour.green : colour.muted; ctx.lineWidth = Math.max(1, .03 * k); ctx.beginPath();
      for (let x = 0; x <= W; x += 6) { const y = ground + (.22 + i * .26) * k + Math.sin(x / k * (1.1 + i * .23) + clock * (still ? 0 : .9 + i * .3)) * .07 * k * hum; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function draw(dt) {
    ctx.clearRect(0, 0, W, HT); const c = colour.text;
    const line = y => stroke(colour.line, .04, [0, y], [W, y]);
    if (scene === "roof") {
      for (let i = 0; i < 26; i++) { const x = W * (.52 + i * .019), h = (.5 + .35 * Math.sin(i * 2.4)) * k; stroke(colour.line, .16, [x, ground], [x, ground - h]); if (glow > .02) { ctx.globalAlpha = glow * (.45 + (still ? 0 : .3 * Math.sin(clock * 1.3 + i * 1.7))); disc(colour.green, x, ground - h - .22 * k - (still ? 0 : .1 * k * Math.sin(clock * .7 + i)), .05 * k); ctx.globalAlpha = 1; } }
      line(ground); const x = W * .24, top = ground - 1.5 * k;
      ctx.fillStyle = colour.soft; ctx.strokeStyle = colour.muted; ctx.lineWidth = .05 * k; ctx.beginPath(); ctx.moveTo(x - 1.3 * k, ground); ctx.lineTo(x - 1.3 * k, top + .5 * k); ctx.lineTo(x, top - .35 * k); ctx.lineTo(x + 1.3 * k, top + .5 * k); ctx.lineTo(x + 1.3 * k, ground); ctx.fill(); ctx.stroke();
      if (dogs) { ctx.globalAlpha = dogs; dog(W * .6, "#111", "#888"); dog(W * .6 + 1.3 * k, "#f4f4f4", "#777"); ctx.globalAlpha = 1; } else person(x, top - .3 * k, c, null, true);
      drawHum(); return;
    }
    line(ground);
    if (scene === "stone") { const x = W / 2 - .3 * k, s = { x: x + .85 * k, y: ground - 1.2 * k }; person(x, ground, c, [s.x - .2 * k, s.y + .1 * k]); disc(colour.muted, s.x, s.y, .3 * k, .24 * k); drawHum(); drawMotes(dt, { from: { ...s, r: .24 * k }, own: { x, y: ground - 1.1 * k, r: .3 * k } }); }
    if (scene === "ox" || scene === "") {
      if (scene === "ox") {
        const fence = W * .5 - 3.2 * k, x = fence + .95 * k + g.far * 1.9 * k, face = x + .55 * k;
        for (let i = 0; i < 3; i++) stroke(colour.muted, .09, [fence - (.25 + i * .5) * k, ground], [fence - (.25 + i * .5) * k, ground - .7 * k]);
        stroke(colour.muted, .07, [fence - 1.4 * k, ground - .5 * k], [fence, ground - .5 * k]);
        const y = ground - 1.27 * k, pull = .12 + .42 * bow; person(fence, ground, c, [fence + .5 * k, y]);  // Ilsa
        ctx.strokeStyle = c; ctx.lineWidth = .05 * k; ctx.beginPath(); ctx.arc(fence + .12 * k, y, .5 * k, -1, 1); ctx.stroke();
        const s = [fence + .39 * k, y], t = [s[0] - pull * k, y]; stroke(c, .025, [s[0], y - .42 * k], t, [s[0], y + .42 * k]); if (g.phase !== "calm") stroke(colour.red, .045, t, [t[0] + .85 * k, y]);
        if (g.time < H.FIRE) for (let i = 0; i < 5; i++) { const h = (.35 + .2 * Math.sin((still ? 0 : clock * 9) + i * 2)) * k; ctx.globalAlpha = .7; stroke(colour.red, .12, [W - (.2 + i * .28) * k, ground], [W - (.2 + i * .28) * k, ground - h]); ctx.globalAlpha = 1; }
        ox(face, ground, g.phase === "lost" ? colour.line : colour.muted, g.phase === "play" ? g.ox : 0); person(x, ground, c, [face + .12 * k, ground - 1.35 * k]);
        drawHum(); drawMotes(dt, { from: { x: face + 1.7 * k, y: ground - 1.22 * k, r: 1.05 * k, flat: .42 }, own: { x, y: ground - 1.1 * k, r: .32 * k } });
      } else drawHum();
    }
    if (scene === "bridge") {
      const a = W / 2 - .75 * k, b = W / 2 + .75 * k, t = still ? 0 : Math.sin(clock * 23) * .03 * k * Math.min(1, from * 2);
      stroke(colour.muted, .07, [W / 2 - 2.6 * k, ground], [W / 2 - 2.6 * k, ground - .55 * k], [W / 2 + 2.6 * k, ground - .55 * k], [W / 2 + 2.6 * k, ground]);
      person(a, ground, c, hold ? [a + .7 * k, ground - .95 * k] : [a + .22 * k, ground - .72 * k]); person(b, ground, c, [b - .3 * k + t, ground - .8 * k + t]);
      drawHum(); drawMotes(dt, { from: { x: b - .1 * k, y: ground - 1.05 * k, r: .36 * k }, own: { x: a, y: ground - 1.1 * k, r: .3 * k }, gone: { x: b, y: ground - 1.05 * k } });
    }
    const dark = scene === "ox" ? own / H.CAP : 0; if (dark > .3) { const v = ctx.createRadialGradient(W / 2, HT / 2, HT * .35, W / 2, HT / 2, W * .75); v.addColorStop(0, "transparent"); v.addColorStop(1, `rgba(0,0,0,${(dark - .3) * .75})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, HT); }
  }

  let step = null;  // the scene's own rule, once per frame
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt; step?.(dt); flow(); draw(dt); sing();
    const ready = waiting.filter(w => w.test()); if (ready.length) { waiting = waiting.filter(w => !ready.includes(w)); ready.forEach(w => w.done()); }
    requestAnimationFrame(frame);
  }

  // --- the story ---
  async function stone() {
    enter("stone"); fill(26); from = 1; own = 0; up = true; say(...T.stone); holding(true); let told = false;
    step = dt => { if (hold) { const q = Math.min(from, .45 * dt); from -= q; own += q; } else own = Math.max(0, own - .6 * dt); if (from < .03 && !told) { told = true; say(T.stone[0], T.letGo); } };
    await until(() => from < .03 && own < .03); step = null; from = own = 0; holding(false); say(T.stoneEnd); await wait(1); await press(T.next);
  }
  async function animal() {
    enter("ox"); g = H.start(); fill(70); from = 1; own = 0; up = false; bow = 0; say(T.ox); await press(T.next);
    for (;;) {
      g = H.start(); from = 1; own = 0; say(T.oxHow); holding(true); let falls = 0, near = false, fire = false;
      step = dt => {
        H.step(g, dt, hold); from = g.ox; own = g.own; bow += ((g.far < .5 ? 1 : .2) - bow) * Math.min(1, dt * 3);
        if (g.falls > falls) { falls = g.falls; say(T.oxHow, T.tooMuch); }
        else if (g.far < .5 && !near) { near = true; say(T.oxHow, T.near); }
        else if (g.time > H.FIRE && !fire) { fire = true; say(T.oxHow, T.fire); }
      };
      await until(() => g.phase !== "play"); step = null; holding(false); own = 0;
      if (g.phase === "calm") { from = 0; bow = 0; say(T.calm); await wait(1.5); return press(T.next);  // the pause: a player in rhythm presses again just now
      }
      from = 0; bow = 0; say(T.lost); await wait(1.5); await press(T.retry);
    }
  }
  async function bridge() {
    enter("bridge"); fill(40); from = 1; own = 0; hold = false; say(T.bridge[0]); holding(true); let touched = 0, told = false, aim = 1;
    step = dt => { touched = hold ? touched + dt : 0; if (touched > .35 && !told) { told = true; add(T.dont); } from += (aim - from) * Math.min(1, dt * .8); };  // nothing moves to Haku here: it isn't his to take
    for (const [i, line] of T.bridge.slice(1).entries()) { await wait(3.6); if (touched) { await until(() => !hold); await wait(1.5); } say(T.bridge[i], line); aim = .85 - i * .2; }
    holding(false); await wait(1.5); await press(T.answer); aim = 0; say(T.bridge[4], T.answer); await wait(2.4); add(T.bridgeEnd); await wait(1); step = null; from = 0; await press(T.next);
  }
  async function roof() {
    enter("roof"); motes = []; from = own = 0; hum = glow = 1; dogs = 0; say(T.roof); await wait(6);
    hum = glow = 0; say(T.stop); await wait(1.6);
    const count = el("p", { className: "count", ariaHidden: "true" }); $("say").append(count);
    for (let i = 1; i <= 9; i++) { count.textContent += (i > 1 ? " · " : "") + i; await wait(1.1); }
    step = dt => { hum = Math.min(.4, hum + .15 * dt); }; add(T.back); await wait(4);
    say(T.dogs); step = dt => { dogs = Math.min(1, dogs + dt); }; await wait(3);
    step = null;
  }
  async function story() {
    canvas.scrollIntoView();  // picture, text and button fit together on a phone; the intro scrolls away
    hum = glow = 1; dogs = 0;
    await stone(); await animal(); await bridge(); await roof();
    const again = press(T.again); $("go").append(el("a", { href: "/books/the-tale-of-haku.html", textContent: T.read })); await again; story();
  }
  new ResizeObserver(resize).observe(canvas); paint(); addEventListener("theme", paint);
  $("sound").textContent = T.soundOn; resize(); requestAnimationFrame(frame); press(T.start).then(story);
})();
