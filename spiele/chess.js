// Chess against a friend: the whole game is in the link's # part, which browsers never send to a server. Nothing is stored. Rules: chess-engine.js
(() => {
  const C = Chess, $ = id => document.getElementById(id), de = document.documentElement.lang === "de";
  const T = de ? {
    pieces: { P: "Bauer", N: "Springer", B: "Läufer", R: "Turm", Q: "Dame", K: "König" }, colour: ["Schwarz", "Weiß"], piece: (p, white) => (white ? "weiß" : "schwarz") + (p === "Q" ? "e " : "er ") + T.pieces[p], letters: { N: "S", B: "L", R: "T", Q: "D", K: "K" },
    first: "Weiß beginnt. Mach den ersten Zug und schick deinem Freund den Link.", turn: (c, last, check) => `${c} ist am Zug, das bist du. Zuletzt: ${last}.${check ? " Schach!" : ""} Kam der Zug von dir, warte auf den Link deines Freundes.`,
    sent: m => `Dein Zug: ${m}. Schick den Link weiter, dein Freund sieht das Brett dann von seiner Seite.`, promo: "Umwandeln in:",
    broken: "Dieser Link ist abgeschnitten oder verändert. Lass ihn dir noch einmal schicken.", copied: "Link kopiert", copy: "Link kopieren", share: "Link teilen", manual: "Bitte von Hand kopieren",
    mate: c => `Schachmatt, ${c} gewinnt.`, draw: { stalemate: "Remis: Patt.", material: "Remis: Mit diesen Figuren ist kein Matt möglich.", repetition: "Remis: dreimal dieselbe Stellung.", fifty: "Remis: 50 Züge ohne Schlagen und ohne Bauernzug." },
    sendEnd: " Schick den Link, damit dein Freund es auch sieht.", empty: "leer", target: "möglich",
  } : {
    pieces: { P: "pawn", N: "knight", B: "bishop", R: "rook", Q: "queen", K: "king" }, colour: ["Black", "White"], piece: (p, white) => (white ? "white " : "black ") + T.pieces[p], letters: {},
    first: "White starts. Make the first move and send the link to your friend.", turn: (c, last, check) => `${c} to move, that's you. Last move: ${last}.${check ? " Check!" : ""} If that move was yours, wait for your friend's link.`,
    sent: m => `Your move: ${m}. Send the link on; your friend sees the board from the other side.`, promo: "Promote to:",
    broken: "This link is cut off or changed. Ask for it again.", copied: "Link copied", copy: "Copy link", share: "Share link", manual: "Please copy it by hand",
    mate: c => `Checkmate, ${c} wins.`, draw: { stalemate: "Draw: stalemate.", material: "Draw: no mate is possible with these pieces.", repetition: "Draw: the same position three times.", fifty: "Draw: 50 moves without a capture or a pawn move." },
    sendEnd: " Send the link so your friend sees it too.", empty: "empty", target: "possible",
  };
  const letters = san => san.replace(/[NBRQK]/g, l => T.letters[l] ?? l);
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  const figure = p => { const f = $("figure").content.firstElementChild.cloneNode(true); f.classList.add(C.isWhite(p) ? "white" : "black"); f.firstElementChild.setAttribute("href", "#p-" + p.toLowerCase()); return f; };

  // game: {moves, positions}; view: true = white below; sent: this page made the last move, so it waits; picked: chosen square; focus: keyboard square
  let game, view, sent, picked, promo, focus;

  function open() {
    // sent stays true when the phone reloads the tab while he is in the chat, on "back", and in the other language ("~")
    const text = location.hash.slice(1), other = text.endsWith("~");
    if (other) history.replaceState({ sent: true }, "", "#" + text.slice(0, -1));
    game = C.decode(other ? text.slice(0, -1) : text); picked = promo = null; sent = !!game?.moves.length && !!history.state?.sent;
    view = game ? game.positions.at(-1).white !== sent : true; focus = view ? 52 : 12;
    draw();
  }
  const show = () => { history.replaceState({ sent }, "", location.pathname + (game.moves.length ? "#" + C.encode(game.moves) : "")); draw(true); };

  function make(m) {
    game.moves.push(m); game.positions.push(C.play(game.positions.at(-1), m));
    picked = promo = null; sent = true; show();
  }
  function tap(s) {
    const p = game?.positions.at(-1);
    if (!p || sent || C.result(game.positions)) return;
    focus = s;
    const fits = picked === null ? [] : C.moves(p).filter(m => m.from === picked && m.to === s);
    promo = null;
    if (fits.length === 1) return make(fits[0]);
    if (fits.length) { promo = fits; draw(); return $("promo").querySelector("button").focus(); }
    picked = p.b[s] && C.isWhite(p.b[s]) === p.white && s !== picked ? s : null;
    draw();
  }

  const squares = Array.from({ length: 64 }, () => $("chess").appendChild(el("button", { type: "button" })));
  function draw(toBoard) {  // toBoard: the button just used goes away, so the keyboard goes back to the board
    const p = (game?.positions ?? [C.start()]).at(-1), end = game ? C.result(game.positions) : "", last = game?.moves.at(-1), check = C.inCheck(p);
    const targets = picked === null ? [] : C.moves(p).filter(m => m.from === picked).map(m => m.to), had = toBoard || $("chess").contains(document.activeElement);
    squares.forEach((b, i) => {
      const s = view ? i : 63 - i, piece = p.b[s], king = check && piece === (p.white ? "K" : "k");
      b.className = "sq" + ((s + (s >> 3)) % 2 ? " dark" : "") + (s === picked ? " picked" : "") + (last && (s === last.from || s === last.to) ? " last" : "") + (targets.includes(s) ? " target" : "") + (king ? " check" : "");
      b.replaceChildren(...(piece ? [figure(piece)] : []));
      if (i % 8 === 0) b.append(el("i", { className: "rank", textContent: C.name(s)[1] }));
      if (i > 55) b.append(el("i", { className: "file", textContent: C.name(s)[0] }));
      b.setAttribute("aria-label", C.name(s) + ", " + (piece ? T.piece(piece.toUpperCase(), C.isWhite(piece)) : T.empty) + (targets.includes(s) ? ", " + T.target : ""));
      if (s === picked) b.setAttribute("aria-pressed", true); else b.removeAttribute("aria-pressed");
      b.tabIndex = s === focus ? 0 : -1;
      b.onclick = () => tap(s);
      if (had && s === focus) b.focus({ preventScroll: true });
    });
    const sans = game ? game.moves.map((m, i) => letters(C.san(game.positions[i], m))) : [];
    const say = !game ? T.broken : end ? (end === "mate" ? T.mate(T.colour[+!p.white]) : T.draw[end]) + (sent ? T.sendEnd : "") : sent ? T.sent(sans.at(-1)) : sans.length ? T.turn(T.colour[+p.white], sans.at(-1), check) : T.first;
    if ($("say").textContent !== say) $("say").textContent = say;  // read aloud only when it changes
    $("promo").replaceChildren(...(promo ? [el("span", { textContent: T.promo }), ...promo.map(m => { const b = el("button", { type: "button", onclick: () => make(m) }, figure(p.white ? m.promo.toUpperCase() : m.promo)); b.setAttribute("aria-label", T.pieces[m.promo.toUpperCase()]); return b; })] : []));
    $("send").hidden = !sent; $("link").value = sent ? location.href : ""; $("share").textContent = navigator.share ? T.share : T.copy;
    $("moves").replaceChildren(...sans.flatMap((t, i) => (i % 2 ? [el("span", { textContent: t })] : [el("b", { textContent: i / 2 + 1 + "." }), el("span", { textContent: t })])));
    $("moves").hidden = !sans.length; $("moves").scrollTop = 1e6;
    for (const a of document.querySelectorAll(".tool[hreflang]")) a.hash = location.hash + (sent ? "~" : "");  // the other language keeps the game
  }

  $("chess").onkeydown = e => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [];
    if (e.key === "Escape") { picked = promo = null; return draw(); }
    if (dx === undefined) return;
    e.preventDefault();
    const i = view ? focus : 63 - focus, x = Math.max(0, Math.min(7, i % 8 + dx)), y = Math.max(0, Math.min(7, (i >> 3) + dy));
    focus = view ? y * 8 + x : 63 - y * 8 - x; draw();
  };
  $("promo").onkeydown = e => { if (e.key === "Escape") { picked = promo = null; draw(true); } };
  $("share").onclick = async () => {
    const say = t => { $("share").textContent = t; };
    try {
      if (navigator.share) await navigator.share({ url: location.href });
      else { await navigator.clipboard.writeText(location.href); say(T.copied); }
    } catch (e) { if (e.name !== "AbortError") { $("link").select(); say(T.manual); } }
  };
  $("undo").onclick = () => { game.moves.pop(); game.positions.pop(); sent = false; focus = view ? 52 : 12; show(); };
  $("new").onclick = () => { if (location.hash) location.hash = ""; else open(); };  // a step in the history: "back" brings the old game again
  $("link").onfocus = () => $("link").select();
  addEventListener("hashchange", open);
  open();
})();
