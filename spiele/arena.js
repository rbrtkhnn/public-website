// Arena page: drawing, input, shop, the score list on this device and the one for everyone. Rules: arena-engine.js
(() => {
  const A = Arena, $ = id => document.getElementById(id), de = document.documentElement.lang === "de";
  const T = de ? {
    start: "Spiel starten", again: "Nochmal", go: n => `Welle ${n} starten`, resume: "Weiter", quit: "Spiel beenden", paused: "Pause", close: "Schließen",
    shop: n => `Welle ${n} geschafft`, money: n => `${n} ${n === 1 ? "Münze" : "Münzen"}`, half: n => ` Von ${n} liegen gebliebenen gab es die Hälfte.`, reroll: n => `Neue Auswahl (${n})`, sold: "gekauft", boss: "Achtung: In der nächsten Welle kommt ein Boss.",
    over: "Vorbei", result: (s, w) => `${s} ${s === 1 ? "Punkt" : "Punkte"}, Welle ${w} erreicht.`, name: "Dein Name", save: "Eintragen", good: "Das reicht für deine Top 10.", failed: "Dein Browser erlaubt hier kein Speichern.",
    none: "Noch kein Eintrag.", row: (s, w) => `${s} · Welle ${w}`, clear: "Deine Top 10 auf diesem Gerät löschen?", level: n => `Stufe ${n}`, fresh: "neue Waffe", stronger: "+60 % Grundschaden", blade: ", eine Klinge mehr", yours: "Du hast: ",
    more: n => `Alle ${n} anzeigen`, loading: "Wird geladen …", away: "Die Bestenliste für alle ist gerade nicht erreichbar.", goodAll: "Das reicht für die Bestenliste für alle.",
    share: "Auch in die Bestenliste für alle. Name, Punkte und Welle sind dann öffentlich.", public: "Name, Punkte und Welle sind dann öffentlich.", saveAll: "Für alle eintragen",
    sending: "Wird für alle eingetragen …", shared: n => `Für alle eingetragen: Platz ${n}.`, sharedOut: "Für alle eingetragen.", lost: "Das Eintragen für alle hat nicht geklappt: Der Server ist gerade nicht erreichbar.",
    busy: "Von deinem Anschluss kamen gerade zu viele Einträge. In zehn Minuten geht es wieder.", badName: "Dieser Name geht in der Bestenliste für alle nicht. Nimm einen anderen.", retry: "Erneut senden", mine: "Deine Top 10",
    how: matchMedia("(pointer: coarse)").matches ? "Zieh mit dem Daumen, um zu laufen. Tippen mit einem zweiten Finger oder auf den Knopf: Sprung." : "Laufen: WASD oder Pfeiltasten. Sprung: Leertaste. Pause: Esc.",
    weapons: { pistol: ["Pistole", "zuverlässig, mittlere Reichweite"], fan: ["Fächer", "fünf Schüsse, nur nah"], needle: ["Nadel", "weit, geht durch vier Gegner"], orbit: ["Klingen", "kreisen um dich"] },
    items: { power: "Hantel", haste: "Metronom", heart: "Herz", boots: "Laufschuhe", scope: "Fernglas", plate: "Weste", moss: "Moos", magnet: "Magnet", clover: "Kleeblatt", glass: "Glas", lead: "Blei", coffee: "Kaffee" },
    stats: { dmg: "Schaden", rate: "Angriffstempo", max: "Leben", speed: "Lauftempo", range: "Reichweite", armour: "Rüstung", regen: "Leben pro Sekunde", reach: "Sammelradius", crit: "Chance auf doppelten Schaden" },
  } : {
    start: "Start game", again: "Play again", go: n => `Start wave ${n}`, resume: "Resume", quit: "End game", paused: "Paused", close: "Close",
    shop: n => `Wave ${n} cleared`, money: n => `${n} ${n === 1 ? "coin" : "coins"}`, half: n => ` You got half of the ${n} left lying around.`, reroll: n => `New offers (${n})`, sold: "bought", boss: "Watch out: the next wave brings a boss.",
    over: "Game over", result: (s, w) => `${s} ${s === 1 ? "point" : "points"}, reached wave ${w}.`, name: "Your name", save: "Add", good: "That makes your top 10.", failed: "Your browser does not allow storage here.",
    none: "No entries yet.", row: (s, w) => `${s} · wave ${w}`, clear: "Delete your top 10 on this device?", level: n => `level ${n}`, fresh: "new weapon", stronger: "+60% base damage", blade: ", one more blade", yours: "You have: ",
    more: n => `Show all ${n}`, loading: "Loading …", away: "The list for everyone cannot be reached right now.", goodAll: "That makes the list for everyone.",
    share: "Also add it to the list for everyone. Name, points and wave are then public.", public: "Name, points and wave are then public.", saveAll: "Add for everyone",
    sending: "Adding it for everyone …", shared: n => `Added for everyone: place ${n}.`, sharedOut: "Added for everyone.", lost: "Adding it for everyone did not work: the server cannot be reached right now.",
    busy: "Too many entries came from your connection just now. It works again in ten minutes.", badName: "This name does not work in the list for everyone. Choose another one.", retry: "Send again", mine: "Your top 10",
    how: matchMedia("(pointer: coarse)").matches ? "Drag with your thumb to move. Tap with a second finger or on the button to dash." : "Move: WASD or arrow keys. Dash: space. Pause: Esc.",
    weapons: { pistol: ["Pistol", "reliable, medium range"], fan: ["Fan", "five shots, close range only"], needle: ["Needle", "long range, goes through four enemies"], orbit: ["Blades", "circle around you"] },
    items: { power: "Dumbbell", haste: "Metronome", heart: "Heart", boots: "Running shoes", scope: "Binoculars", plate: "Vest", moss: "Moss", magnet: "Magnet", clover: "Clover", glass: "Glass", lead: "Lead", coffee: "Coffee" },
    stats: { dmg: "damage", rate: "attack speed", max: "health", speed: "movement speed", range: "range", armour: "armour", regen: "health per second", reach: "pickup radius", crit: "chance of double damage" },
  };
  const FLAT = ["max", "armour", "regen"], num = v => Math.abs(v).toLocaleString(de ? "de" : "en", { maximumFractionDigits: 2 });
  const change = (k, v) => `${v < 0 ? "−" : "+"}${FLAT.includes(k) ? num(v) : num(v * 100) + (de ? " %" : "%")} ${T.stats[k]}`;
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const button = (text, act, main) => { const b = el("button", { type: "button", textContent: text, className: main ? "btn" : "" }); b.addEventListener("click", act); return b; };

  const root = $("arena"), canvas = $("field"), ctx = canvas.getContext("2d"), panel = $("panel");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, VIEW = 680;  // the same piece of the field on every screen, so scores compare
  let g = null, running = false, loop = 0, quiet = 0, last = 0, rest = 0, size = 0, sparks = [], colour = {}, name = "";
  const keys = new Set(); let stick = null, dash = false;

  // --- score list on this device ---
  const KEY = "arena-scores";
  const scores = () => { try { return A.clean(JSON.parse(localStorage.getItem(KEY))); } catch { return []; } };
  const line = r => el("li", {}, el("span", { dir: "auto", textContent: r.name }), el("b", { textContent: T.row(r.score, r.wave) }));  // dir: a name written from right to left must not turn the row around
  function list() {
    const rows = scores();
    $("scores").replaceChildren(...rows.map(line));
    $("none").textContent = rows.length ? "" : T.none; $("clear").hidden = !rows.length;
  }
  $("clear").addEventListener("click", () => { if (confirm(T.clear)) { try { localStorage.removeItem(KEY); } catch {} list(); } });

  // --- score list for everyone: the game never waits for it ---
  const SERVER = "https://scores.robertkehnen.com/scores", ask = more => fetch(SERVER, { cache: "no-store", credentials: "omit", signal: AbortSignal.timeout(8000), ...more });
  let shared = null, calls = 0, whole = false;  // shared: the rows, or null while the server cannot be reached
  function listAll() {
    const rows = shared ?? [];
    $("all").replaceChildren(...rows.slice(0, whole ? A.SHARED : 10).map(line));
    $("all-none").textContent = !shared ? T.away : rows.length ? "" : T.none; $("more").textContent = T.more(rows.length); $("more").hidden = whole || rows.length <= 10;
  }
  async function load() {
    const call = ++calls; let rows = null;
    if (!shared) $("all-none").textContent = T.loading;
    try { const r = await ask(), data = r.ok && (await r.json()).scores; if (Array.isArray(data)) rows = A.clean(data, A.SHARED); } catch {}
    if (call === calls) { shared = rows; listAll(); }  // an older answer that comes later is out of date
    return rows;
  }
  $("more").addEventListener("click", () => { whole = true; listAll(); const next = $("all").children[10]; next.tabIndex = -1; next.focus({ preventScroll: true }); });  // the button is gone: go on at the first new row
  // Adds one entry; gives its place (0: not among the 50) or what went wrong. unsure: an earlier try got no answer and may have been stored all the same.
  async function publish(entry, unsure) {
    const same = r => r.name === entry.name && r.score === entry.score && r.wave === entry.wave;
    if (unsure) { const rows = await load(); if (!rows) return { error: "lost" }; if (rows.some(same)) return { place: rows.findIndex(same) + 1 }; }
    let status, id;
    try { const r = await ask({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry) }); status = r.status; id = (await r.json()).id; } catch {}
    if (status !== 201) return { error: { 400: "badName", 429: "busy" }[status] ?? "lost" };
    return { place: (await load() ?? []).findIndex(r => id ? r.id === id : same(r)) + 1 };
  }

  addEventListener("beforeunload", e => { if (g && g.phase !== "over" && g.score) e.preventDefault(); });  // a reload or a back gesture would end the run without a word
  // --- panels ---
  panel.addEventListener("keydown", e => { if (e.repeat && e.key === "Enter") e.preventDefault(); });  // focus moves on after a press: a held Enter must not press the next button too
  function show(title, ...kids) {
    const h = el("h2", { textContent: title, tabIndex: -1 });
    panel.replaceChildren(...(title ? [h] : []), ...kids); panel.hidden = false; panel.scrollTop = 0; if (title) h.focus({ preventScroll: true });
  }
  const row = (...kids) => el("div", { className: "controls" }, ...kids), text = (t, c = "") => el("p", { textContent: t, className: c });
  function intro() { show("", row(button(T.start, begin, true)), text(T.how)); }
  function begin() { g = A.start(crypto.getRandomValues(new Int32Array(1))[0]); full(true); play(); load(); }
  function full(on) { root.classList.toggle("playing", on); document.documentElement.classList.toggle("locked", on); for (const e of document.querySelectorAll("body > :not(main), main > :not(#arena)")) e.inert = on; resize(); }
  function play() { panel.hidden = true; keys.clear(); stick = null; dash = false; sparks = []; running = true; last = performance.now(); rest = 0; canvas.focus({ preventScroll: true }); cancelAnimationFrame(loop); loop = requestAnimationFrame(frame); }
  function pause() { if (!running) return; running = false; show(T.paused, text(T.how), row(button(T.resume, play, true), button(T.quit, over))); }
  function shop(from) {  // from: the button just pressed, so focus and scroll stay there after a purchase
    running = false; const top = panel.scrollTop;
    const cards = g.offers.map((o, i) => {
      if (!o) return el("div", { className: "offer sold", textContent: T.sold });
      const [title, info] = o.kind === "weapon" ? [T.weapons[o.id][0], o.level > 1 ? `${T.level(o.level)}: ${T.stronger}${o.id === "orbit" ? T.blade : ""}` : `${T.fresh}: ${T.weapons[o.id][1]}`] : [T.items[o.id], Object.entries(A.ITEMS[o.id].add).map(([k, v]) => change(k, v)).join(", ")];
      const b = el("button", { type: "button", className: "offer", disabled: g.coins < o.price }, el("strong", { textContent: title }), el("span", { textContent: info }), el("b", { textContent: T.money(o.price) }));
      b.addEventListener("click", () => { if (A.buy(g, i)) shop(i); }); return b;
    });
    const again = button(T.reroll(A.rollPrice(g)), () => { if (A.reroll(g)) shop(3); }); again.disabled = g.coins < A.rollPrice(g);
    const have = [...g.weapons.map(w => `${T.weapons[w.id][0]} (${T.level(w.level)})`), ...Object.entries(g.add).filter(([, v]) => Math.abs(v) > 1e-9).map(([k, v]) => change(k, v))].join(", ");
    show(T.shop(g.wave), text(T.money(g.coins) + "." + (g.left > 1 ? T.half(g.left) : ""), "money"), el("div", { className: "offers" }, ...cards), row(button(T.go(g.wave + 1), () => { A.next(g); play(); }, true), again, button(T.quit, over)),
      text(T.yours + have + "."), ...((g.wave + 1) % 5 ? [] : [text(T.boss, "warn")]));
    if (from !== undefined) { panel.scrollTop = top; const all = [...cards, again], b = [...all.slice(from), ...all].find(x => x.matches("button:enabled")); b?.focus({ preventScroll: true }); }
    hud();
  }
  function over() {
    running = false; g.phase = "over";
    const { score, wave } = g, own = A.makesList(scores(), score), all = !!shared && A.makesList(shared, score, A.SHARED);
    const end = row(button(T.again, begin, !own && !all), button(T.close, () => { g = null; full(false); intro(); $("panel").querySelector("button").focus(); }));
    if (!own && !all) return show(T.over, text(T.result(score, wave)), end);
    const say = text(""), slot = el("div"), box = el("input", { type: "checkbox" }), after = []; let unsure = false;  // slot: the form, then what came of it; after: what stays below that
    say.setAttribute("role", "status");
    const put = (message, ...kids) => { say.textContent = message; slot.replaceChildren(...kids, ...after); end.firstChild.className = slot.querySelector(".btn") ? "" : "btn"; };  // one black button at a time
    const form = (label, extra, act) => {
      const input = el("input", { id: "who", required: true, value: name, autocomplete: "nickname" }), f = el("form", { className: "who" }, el("label", { htmlFor: "who", textContent: T.name }), input, extra, el("button", { className: "btn", textContent: label }));
      // not maxLength: that would count an emoji as two or more
      for (const t of ["input", "compositionend"]) input.addEventListener(t, e => { const c = [...input.value.normalize("NFC")]; if (!e.isComposing && c.length > 20) input.value = c.slice(0, 20).join(""); });
      f.addEventListener("submit", e => { e.preventDefault(); const who = A.tidy(input.value); if (who) { name = who; act(who); } });
      return f;
    };
    const share = async who => {
      const head = panel.querySelector("h2");
      put(T.sending); head.focus({ preventScroll: true }); panel.scrollTop = 0;  // on the title, not on "again": a second Enter would start a game and hide a failure
      const { place, error } = await publish({ name: who, score, wave }, unsure);
      if (error === "lost") unsure = true;
      if (!say.isConnected || panel.hidden) return;  // the visitor went on: nothing here concerns them any more
      quiet = performance.now() + 400;  // the buttons may move under a finger
      if (!error) { put(place ? T.shared(place) : T.sharedOut); if (document.activeElement === head) end.firstChild.focus({ preventScroll: true }); }
      else if (error === "badName") put(T.badName, form(T.saveAll, text(T.public), share));
      else put(T[error], row(button(T.retry, () => share(who), true)));
    };
    slot.append(form(own ? T.save : T.saveAll, !own ? text(T.public) : all ? el("label", { className: "share" }, box, T.share) : "", who => {
      if (own) try {
        localStorage.setItem(KEY, JSON.stringify(A.clean([...scores(), { name: who, score, wave }])));
        list(); const copy = $("scores").cloneNode(true); copy.removeAttribute("id"); after.push(el("p", {}, el("strong", { textContent: T.mine })), copy);
      } catch { after.push(text(T.failed)); }
      if (!own || box.checked) share(who); else { put(""); end.firstChild.focus(); }
    }));
    show(T.over, text(T.result(score, wave) + " " + (own ? T.good : T.goodAll)), say, slot, end);

  }

  // --- input ---
  const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  addEventListener("keydown", e => {
    if (!running || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape" || e.code === "KeyP") { e.preventDefault(); pause(); }
    else if (e.code === "Space") { e.preventDefault(); if (!e.repeat) dash = true; }
    else if (MOVE[e.code]) { e.preventDefault(); keys.add(e.code); }
  });
  addEventListener("keyup", e => keys.delete(e.code));
  root.addEventListener("pointerdown", e => {
    if (!running || e.button || e.target.closest("#pause")) return;
    e.preventDefault();
    if (stick || e.target.closest("#dash")) { dash = true; return; }
    stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 };
  });
  // a dash tap that lands just after the wave ended must not buy or start anything
  panel.addEventListener("click", e => { if (performance.now() < quiet) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener("pointermove", e => {
    if (stick?.id !== e.pointerId) return;
    const dx = e.clientX - stick.x0, dy = e.clientY - stick.y0, d = Math.hypot(dx, dy), R = 44;
    if (d > R) { stick.x0 += dx * (1 - R / d); stick.y0 += dy * (1 - R / d); }  // the stick follows the thumb
    const k = d < 6 ? 0 : 1 / Math.max(d, R); stick.x = dx * k; stick.y = dy * k;
  });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, e => { if (stick?.id === e.pointerId) stick = null; });
  addEventListener("blur", pause); document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  $("pause").addEventListener("click", pause);
  function input() {
    let x = stick?.x ?? 0, y = stick?.y ?? 0; for (const k of keys) { x += MOVE[k][0]; y += MOVE[k][1]; }
    const i = { x, y, dash }; dash = false; return i;
  }

  // --- picture ---
  function resize() {
    const s = getComputedStyle(document.documentElement); for (const c of ["bg", "soft", "text", "muted", "line", "green", "red"]) colour[c] = s.getPropertyValue("--" + c).trim();
    const dpr = Math.min(devicePixelRatio || 1, 2), box = $("stage"); size = Math.floor(Math.min(box.clientWidth, root.classList.contains("playing") ? box.clientHeight : box.clientWidth));
    canvas.width = canvas.height = size * dpr; canvas.style.width = canvas.style.height = size + "px"; ctx.setTransform(size * dpr / VIEW, 0, 0, size * dpr / VIEW, 0, 0); draw();
  }
  function hud() {
    $("wave").textContent = g ? g.wave : "–"; $("left").textContent = g ? Math.max(0, Math.ceil(g.time)) : "–"; $("coins").textContent = g ? g.coins : 0; $("points").textContent = g ? g.score : 0;
    const hp = g ? Math.ceil(g.p.hp) : 20, max = g ? A.maxHp(g) : 20; $("hp").value = hp; $("hp").max = max; $("hp").textContent = $("hptext").textContent = `${hp}/${max}`;
    $("dash").classList.toggle("ready", !!g && g.p.rest <= 0);
  }
  const SIDES = { runner: 3, shooter: 4, charger: 4, brute: 6, boss: 8 };
  function shape(kind, x, y, r, a) {
    ctx.beginPath(); const n = SIDES[kind];
    if (!n) ctx.arc(x, y, r, 0, 7); else { for (let i = 0; i < n; i++) ctx.lineTo(x + Math.cos(a + i * 2 * Math.PI / n) * r * 1.15, y + Math.sin(a + i * 2 * Math.PI / n) * r * 1.15); ctx.closePath(); }
  }
  function draw() {
    const p = g?.p ?? { x: A.W / 2, y: A.W / 2, r: 14 }, half = VIEW / 2, C = colour;
    const cx = Math.max(half - 20, Math.min(A.W - half + 20, p.x)), cy = Math.max(half - 20, Math.min(A.W - half + 20, p.y));
    ctx.save(); ctx.fillStyle = C.soft; ctx.fillRect(0, 0, VIEW, VIEW); ctx.translate(half - cx, half - cy);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, A.W, A.W); ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 100; i < A.W; i += 100) { ctx.moveTo(i, 0); ctx.lineTo(i, A.W); ctx.moveTo(0, i); ctx.lineTo(A.W, i); } ctx.stroke();
    ctx.strokeStyle = C.muted; ctx.lineWidth = 3; ctx.strokeRect(0, 0, A.W, A.W);
    if (g) {
      ctx.strokeStyle = C.red; ctx.lineWidth = 3;
      for (const m of g.marks) { const r = m.kind === "boss" ? 26 : 9; ctx.beginPath(); ctx.moveTo(m.x - r, m.y - r); ctx.lineTo(m.x + r, m.y + r); ctx.moveTo(m.x + r, m.y - r); ctx.lineTo(m.x - r, m.y + r); ctx.stroke(); }
      ctx.fillStyle = C.muted; for (const c of g.coinsOut) { const r = 4 + c.n; ctx.beginPath(); ctx.moveTo(c.x, c.y - r); ctx.lineTo(c.x + r, c.y); ctx.lineTo(c.x, c.y + r); ctx.lineTo(c.x - r, c.y); ctx.fill(); }
      for (const e of g.enemies) {
        const a = e.kind === "shooter" ? Math.PI / 4 : e.kind === "brute" || e.kind === "boss" ? 0 : e.rush > 0 ? Math.atan2(e.uy, e.ux) : Math.atan2(p.y - e.y, p.x - e.x);
        shape(e.kind, e.x, e.y, e.r * (e.wind > 0 ? 1.25 : 1), a); ctx.fillStyle = e.flash > 0 || e.wind > 0 ? C.text : C.red; ctx.fill();
        if (e.full > 40 && e.hp < e.full) { ctx.fillStyle = C.line; ctx.fillRect(e.x - e.r, e.y - e.r - 12, e.r * 2, 5); ctx.fillStyle = C.text; ctx.fillRect(e.x - e.r, e.y - e.r - 12, e.r * 2 * Math.max(0, e.hp / e.full), 5); }
      }
      ctx.strokeStyle = C.text; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); for (const b of g.shots) { ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * .018, b.y - b.vy * .018); } ctx.stroke();
      ctx.lineWidth = 2.5; ctx.fillStyle = C.red; for (const b of g.bolts) { ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = C.text; for (const b of A.bladesAt(g)) { ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, 7); ctx.fill(); }
      for (const s of sparks) { ctx.globalAlpha = s.t / .3; ctx.strokeStyle = s.hurt ? C.text : C.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + (.3 - s.t) * 70, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
    }
    if (!g || g.phase !== "over") {
      ctx.globalAlpha = g && g.p.safe > 0 && g.p.dash <= 0 ? .55 : 1; ctx.fillStyle = C.green; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = C.text; ctx.lineWidth = 2.5; ctx.stroke();
      if (g && g.p.rest > 0) { ctx.strokeStyle = C.green; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 7, -Math.PI / 2, -Math.PI / 2 + (1 - g.p.rest / 2) * 2 * Math.PI); ctx.stroke(); }  // the dash fills up again
    }
    ctx.restore();
    hud();
  }
  function frame(now) {
    if (!running) return;
    rest += Math.min(.1, (now - last) / 1000); last = now;
    while (rest >= A.DT && g.phase === "fight") {
      A.step(g, input()); rest -= A.DT; for (const s of sparks) s.t -= A.DT;
      if (!still) for (const e of g.events) sparks.push({ x: e.x, y: e.y, r: e.r ?? 14, t: .3, hurt: e.type === "hurt" });
    }
    sparks = sparks.filter(s => s.t > 0); draw();
    if (g.phase !== "fight") quiet = performance.now() + 400;
    if (g.phase === "shop") { shop(); if (!shared) load(); }  // back in time for the end of the run, if the server is
    else if (g.phase === "over") over(); else loop = requestAnimationFrame(frame);
  }
  addEventListener("resize", resize); addEventListener("theme", resize);
  list(); resize(); intro(); load();
})();
