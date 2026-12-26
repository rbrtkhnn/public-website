// node --experimental-websocket tools/test_arena_page.js [directory for pictures]
// The Arena page in a headless Chromium. This program answers for https://scores.robertkehnen.com itself; no request leaves the machine.
const assert = require("assert"), fs = require("fs"), http = require("http"), os = require("os"), path = require("path"), { spawn } = require("child_process"), { AsyncLocalStorage } = require("async_hooks");
const ROOT = path.join(__dirname, ".."), API = "https://scores.robertkehnen.com/scores", PICTURES = process.argv[2];
const DE = "/spiele/arena.html", EN = "/en/games/arena.html", sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = (n, top = 1000) => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: "Gast " + (i + 1), score: top - i, wave: 5 }));

// --- the site, the browser, the wire between them ---
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const site = http.createServer((q, r) => {
  const f = path.join(ROOT, path.normalize(new URL(q.url, "http://x").pathname));
  fs.readFile(f, (e, data) => { r.writeHead(e ? 404 : 200, { "Content-Type": TYPES[path.extname(f)] ?? "application/octet-stream" }); r.end(data); });
});
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "arena-")); let chromium, socket, origin, ended, gone = false;
const waiting = new Map(), pages = new Map(); let count = 0;
const AT_ONCE = 4, mine = new AsyncLocalStorage();  // tests running side by side; the visitors of each one
function send(method, params = {}, sessionId) {
  if (gone) return Promise.reject(new Error("chromium is gone"));
  const id = ++count; socket.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((ok, no) => waiting.set(id, { ok, no: e => no(new Error(`${method}: ${e.message}`)) }));
}
async function connect() {
  await new Promise(r => site.listen(0, "127.0.0.1", r)); origin = `http://127.0.0.1:${site.address().port}`;
  chromium = spawn("chromium", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--disable-background-networking", "--disable-component-update", "--disable-sync", "--disable-gpu",
    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", ...(process.getuid() ? [] : ["--no-sandbox"]), "about:blank"], { env: { ...process.env, HOME: profile, XDG_CONFIG_HOME: profile, XDG_CACHE_HOME: profile }, stdio: ["ignore", "ignore", "pipe"], detached: true });
  ended = new Promise(r => { chromium.on("exit", r); chromium.on("error", r); }); ended.then(() => { gone = true; for (const { no } of waiting.values()) no(new Error("chromium is gone")); });
  const url = await new Promise((ok, no) => { let out = ""; chromium.stderr.on("data", d => { out += d; const m = out.match(/listening on (ws:\S+)/); if (m) ok(m[1]); }); ended.then(() => no(new Error("chromium did not start: " + out))); });
  socket = new WebSocket(url); await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = no; });
  socket.onmessage = e => {
    const m = JSON.parse(e.data), w = waiting.get(m.id);
    if (w) { waiting.delete(m.id); m.error ? w.no(m.error) : w.ok(m.result); } else pages.get(m.sessionId)?.event(m.method, m.params);
  };
}
async function stop() {
  socket?.close(); site.close(); site.closeAllConnections();
  if (chromium?.pid) { try { process.kill(-chromium.pid, "SIGKILL"); } catch {} await ended; }
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}

// --- one visitor: a fresh browser context with its own storage ---
// server.list: the rows, or a complete answer { status, body }, or "down". server.post(entry): an answer, "down", or a promise of one.
async function visit(url, { list = [], post, own, width = 1280, height = 900, dark = false, before = "" } = {}) {
  const { browserContextId } = await send("Target.createBrowserContext"), { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true }), cmd = (m, p) => send(m, p, sessionId);
  const p = { cmd, sent: [], loads: 0, problems: [], server: { list, post } };
  p.server.post ??= entry => { const e = { id: 1000 + p.sent.length, ...entry }; p.server.list = [...p.server.list, e].sort((a, b) => b.score - a.score).slice(0, 50); return { status: 201, body: e }; };
  const answer = async (id, a) => {
    if (a === "down") return cmd("Fetch.failRequest", { requestId: id, errorReason: "ConnectionRefused" });
    const body = a.body === undefined ? "" : typeof a.body === "string" ? a.body : JSON.stringify(a.body);
    return cmd("Fetch.fulfillRequest", { requestId: id, responseCode: a.status, body: Buffer.from(body).toString("base64"), responseHeaders: Object.entries({ "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type" }).map(([name, value]) => ({ name, value })) });
  };
  const paused = async ({ requestId: id, request: r }) => {
    if (r.url.startsWith(origin + "/")) return cmd("Fetch.continueRequest", { requestId: id });
    if (r.url !== API) { p.problems.push("request to " + r.url); return answer(id, "down"); }
    if (r.method === "OPTIONS") return answer(id, { status: 204 });
    if (r.method === "GET") { p.loads++; const l = await p.server.list; return answer(id, Array.isArray(l) ? { status: 200, body: { scores: l } } : l); }
    p.sent.push(r.postData); return answer(id, await p.server.post(JSON.parse(r.postData)));
  };
  mine.getStore().add(p);
  pages.set(sessionId, { p, event(method, m) {
    if (method === "Fetch.requestPaused") paused(m).catch(e => { if (!p.gone) p.problems.push(e.message); });
    if (method === "Runtime.exceptionThrown") p.problems.push(m.exceptionDetails.exception?.description ?? m.exceptionDetails.text);
  } });
  p.run = async code => { const r = await cmd("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`${code}: ${r.exceptionDetails.exception?.description}`); return r.result.value; };
  p.until = async code => { for (const end = Date.now() + 4000; !await p.run(code);) { if (Date.now() > end) throw new Error(`never true: ${code}\npanel: ${await p.run("document.getElementById('panel').innerText")}\nproblems: ${p.problems}`); await sleep(15); } };
  p.text = sel => p.run(`document.querySelector(${JSON.stringify(sel)})?.innerText`);
  p.names = sel => p.run(`[...document.querySelectorAll(${JSON.stringify(sel + " li span")})].map(e => e.textContent)`);
  p.press = async label => { await sleep(420); await p.run(`{ const b = [...document.querySelectorAll("#panel button")].find(b => b.textContent === ${JSON.stringify(label)}); if (!b) throw new Error("no button"); b.focus(); b.click(); }`); };  // after the 400 ms in which the panel ignores clicks
  p.says = sentence => p.until(`document.querySelector("#panel [role=status]")?.textContent === ${JSON.stringify(sentence)}`);
  p.play = async (score, wave, button = de(url) ? "Spiel starten" : "Start game") => {  // a run that is over at once
    await p.run(`{ const real = Arena.start; Arena.start = seed => { Arena.start = real; return Object.assign(real(seed), { score: ${score}, wave: ${wave}, phase: "over" }); }; }`);
    await p.press(button); await p.until(`document.querySelector("#panel h2")?.textContent === ${JSON.stringify(de(url) ? "Vorbei" : "Game over")} && !document.getElementById("panel").hidden`);
  };
  p.enter = async (name, { tick = false, button = de(url) ? "Eintragen" : "Add" } = {}) => { await p.run(`document.getElementById("who").value = ${JSON.stringify(name)}`); if (tick) { await sleep(420); await p.run(`document.querySelector(".share input").click()`); } await p.press(button); };
  p.stored = () => p.run(`JSON.parse(localStorage.getItem("arena-scores"))`);
  p.picture = async (name, full) => { if (PICTURES) fs.writeFileSync(path.join(PICTURES, name + ".png"), Buffer.from((await cmd("Page.captureScreenshot", { captureBeyondViewport: !!full })).data, "base64")); };
  p.leave = async () => { p.gone = true; mine.getStore().delete(p); pages.delete(sessionId); await send("Target.disposeBrowserContext", { browserContextId }); };
  p.close = async () => { await p.leave(); assert.deepEqual(p.problems, []); };
  await cmd("Runtime.enable"); await cmd("Page.enable"); await cmd("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await cmd("Emulation.setFocusEmulationEnabled", { enabled: true }); await cmd("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 }); if (width < 600) await cmd("Emulation.setTouchEmulationEnabled", { enabled: true });
  await cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
  await cmd("Page.addScriptToEvaluateOnNewDocument", { source: (own ? `localStorage.setItem("arena-scores", ${JSON.stringify(JSON.stringify(own))});` : "") + before });
  await cmd("Page.navigate", { url: origin + url }); await p.until(`!!document.querySelector("#panel button")`);
  return p;
}
const de = url => url === DE, later = () => { let give; const answer = new Promise(r => give = r); return { answer, give }; };
const AWAY = "Die Bestenliste für alle ist gerade nicht erreichbar.", LOST = "Das Eintragen für alle hat nicht geklappt: Der Server ist gerade nicht erreichbar.", BUSY = "Von deinem Anschluss kamen gerade zu viele Einträge. In zehn Minuten geht es wieder.", BAD = "Dieser Name geht in der Bestenliste für alle nicht. Nimm einen anderen.";
const GOOD = "Das reicht für deine Top 10.", PUBLIC = "Name, Punkte und Welle sind dann öffentlich.", NOTE = p => p.until(`document.getElementById("all-none").textContent !== "Wird geladen …"`);
const hasBox = p => p.run(`!!document.querySelector("#panel input[type=checkbox]")`);

const TESTS = {
  async "the list: ten rows, then all; names are only text"() {
    const evil = "<img src=x onerror=boom()>", p = await visit(DE, { list: [{ id: 9, name: evil, score: 2000, wave: 9 }, ...rows(49)] });
    await p.until(`document.querySelectorAll("#all li").length === 10`); assert.equal(await p.text("#more"), "Alle 50 anzeigen"); assert.equal(await p.text("#all-none"), "");
    assert.equal((await p.names("#all"))[0], A.tidy(evil)); assert.equal(await p.run(`document.querySelectorAll("#all img").length`), 0); assert.equal(await p.text("#all li b"), "2000 · Welle 9");
    assert.equal(await p.run(`document.querySelector("#all span").dir`), "auto");
    await p.run(`{ const b = document.getElementById("more"); b.focus(); b.click(); }`); assert.equal((await p.names("#all")).length, 50); assert.ok(await p.run(`document.getElementById("more").hidden`));
    assert.equal(await p.run(`document.activeElement.querySelector("span")?.textContent`), "Gast 10", "the pressed button is gone, reading goes on at the first new row"); await p.close();
  },
  async "the list: few rows, none, loading, broken answers"() {
    for (const n of [1, 10, 11]) { const p = await visit(DE, { list: rows(n) }); await p.until(`document.querySelectorAll("#all li").length === ${Math.min(n, 10)}`); assert.equal(await p.run(`document.getElementById("more").hidden`), n < 11); await p.close(); }
    for (const [list, sentence] of [[[], "Noch kein Eintrag."], [{ status: 500, body: { error: "server error" } }, AWAY], [{ status: 200, body: "<html>" }, AWAY], [{ status: 200, body: { scores: 5 } }, AWAY], [{ status: 200, body: "null" }, AWAY], ["down", AWAY]]) {
      const p = await visit(DE, { list }); await NOTE(p); assert.equal(await p.text("#all-none"), sentence); assert.deepEqual(await p.names("#all"), []); assert.ok(await p.run(`document.getElementById("more").hidden`)); await p.close();
    }
  },
  async "a list that never comes is given up after 8 seconds"() {
    const p = await visit(DE, { list: later().answer, before: `{ const real = AbortSignal.timeout.bind(AbortSignal); window.asked = []; AbortSignal.timeout = ms => { asked.push(ms); return real(3000); }; }` });
    assert.equal(await p.text("#all-none"), "Wird geladen …"); await NOTE(p); assert.equal(await p.text("#all-none"), AWAY); assert.deepEqual(await p.run("asked"), [8000]); await p.close();
  },
  async "an older answer does not replace a newer one; old rows stay while loading"() {
    const slow = later(), p = await visit(DE, { list: slow.answer }); p.server.list = rows(3); await p.play(0, 1); await p.until(`document.querySelectorAll("#all li").length === 3`);
    slow.give(rows(7)); await sleep(150); assert.equal((await p.names("#all")).length, 3);
    const next = later(); p.server.list = next.answer; await p.play(0, 1, "Nochmal"); await sleep(50); assert.equal((await p.names("#all")).length, 3); assert.equal(await p.run(`document.getElementById("all-none").textContent`), "");
    next.give(rows(4)); await p.until(`document.querySelectorAll("#all li").length === 4`); await p.close();
  },
  async "not ticked: only the own list, nothing is sent"() {
    const p = await visit(DE, { list: rows(3) }); await NOTE(p); await p.play(500, 6); assert.ok((await p.text("#panel")).includes("500 Punkte, Welle 6 erreicht. " + GOOD));
    assert.equal(await p.text(".share"), "Auch in die Bestenliste für alle. " + PUBLIC); assert.equal(await p.run(`document.querySelector(".share input").checked`), false);
    await p.enter("Mia"); assert.deepEqual(await p.stored(), [{ name: "Mia", score: 500, wave: 6 }]); assert.deepEqual(await p.names("#panel"), ["Mia"]); assert.deepEqual(await p.names("#scores"), ["Mia"]);
    assert.equal(await p.run("document.activeElement.textContent"), "Nochmal"); await sleep(100); assert.deepEqual(p.sent, []); await p.close();
  },
  async "ticked: one exact POST, the place, the page's list; unticked again in the next run"() {
    const p = await visit(DE, { list: rows(3) }); await NOTE(p); await p.play(999, 6); await p.enter("  Zoe\u0308 \u{1F44D}  x ", { tick: true }); await p.says("Für alle eingetragen: Platz 3.");  // 999 is there already: the earlier entry stays first
    assert.deepEqual(p.sent, ['{"name":"Zoë \u{1F44D} x","score":999,"wave":6}']); assert.deepEqual(await p.names("#all"), ["Gast 1", "Gast 2", "Zoë \u{1F44D} x", "Gast 3"]); assert.deepEqual(await p.names("#panel"), ["Zoë \u{1F44D} x"]);
    assert.equal(await p.run("document.activeElement.textContent"), "Nochmal"); assert.ok(!(await p.text("#panel")).includes("Erneut senden"));
    await p.play(400, 5, "Nochmal"); assert.equal(await p.run(`document.querySelector(".share input").checked`), false); assert.equal(await p.run(`document.getElementById("who").value`), "Zoë \u{1F44D} x"); await p.enter("Mia"); await sleep(100); assert.equal(p.sent.length, 1); await p.close();
  },
  async "the name field takes 20 characters, however many bytes they are"() {
    const p = await visit(DE, { list: [] }); await NOTE(p); await p.play(10, 1); await p.run(`document.getElementById("who").focus()`); await p.cmd("Input.insertText", { text: "\u{1F44D}".repeat(25) });
    assert.equal(await p.run(`document.getElementById("who").value`), "\u{1F44D}".repeat(20));
    await p.run(`document.getElementById("who").value = "   "`); await p.press("Eintragen"); assert.equal(await p.stored(), null); await p.close();
  },
  async "only the list for everyone has room; neither has"() {
    const own = Array.from({ length: 10 }, () => ({ name: "ich", score: 900, wave: 8 })), p = await visit(DE, { list: rows(3), own }); await NOTE(p); await p.play(100, 3);
    assert.ok((await p.text("#panel")).includes("Das reicht für die Bestenliste für alle.")); assert.ok((await p.text("#panel")).includes(PUBLIC)); assert.equal(await hasBox(p), false);
    await p.enter("Mia", { button: "Für alle eintragen" }); await p.says("Für alle eingetragen: Platz 4."); assert.deepEqual(await p.stored(), own); assert.deepEqual(await p.names("#panel"), []); assert.equal(p.sent.length, 1);
    p.server.list = rows(50); await p.play(100, 3, "Nochmal"); await p.until(`document.querySelectorAll("#all li").length === 10`); await p.play(951, 3, "Nochmal"); assert.equal(await hasBox(p), false); assert.ok((await p.text("#panel")).includes(GOOD));  // equal to the last of the 50
    await p.play(100, 3, "Nochmal"); assert.equal(await p.run(`!!document.querySelector("#panel form")`), false); await p.play(0, 1, "Nochmal"); assert.equal(await p.run(`!!document.querySelector("#panel form")`), false); await p.close();
  },
  async "no longer among the 50 when the answer comes"() {
    const p = await visit(DE, { list: rows(3) }); await NOTE(p); await p.play(100, 3); p.server.post = e => { p.server.list = rows(50); return { status: 201, body: { id: 77, ...e } }; };
    await p.enter("Mia", { tick: true }); await p.says("Für alle eingetragen."); await p.close();
  },
  async "server down from the start: everything as before"() {
    const p = await visit(DE, { list: "down" }); await NOTE(p); await p.play(500, 6); assert.equal(await hasBox(p), false); await p.enter("Mia"); assert.deepEqual(await p.names("#panel"), ["Mia"]); assert.deepEqual(p.sent, []);
    await p.press("Schließen"); assert.equal(await p.run("document.activeElement.textContent"), "Spiel starten"); assert.equal(await p.text("#all-none"), AWAY); await p.close();
  },
  async "server back during a run: sharing is offered at its end"() {
    const p = await visit(DE, { list: "down" }); await NOTE(p); await p.run(`{ const real = Arena.start; Arena.start = seed => { Arena.start = real; return Object.assign(real(seed), { time: 1 }); }; }`);
    await p.press("Spiel starten"); await NOTE(p); p.server.list = rows(3); await p.until(`document.querySelector("#panel h2")?.textContent === "Welle 1 geschafft"`); await p.until(`document.querySelectorAll("#all li").length === 3`); const { loads } = p;
    await p.press("Spiel beenden"); assert.ok(await hasBox(p)); assert.equal(p.loads, loads); await p.close();
  },
  async "Enter pressed twice while sharing does not start a game over a failure"() {
    const p = await visit(DE, { list: rows(3) }), wait = later(); await NOTE(p); await p.play(500, 6); p.server.post = () => wait.answer; await p.enter("Mia", { tick: true }); await p.says("Wird für alle eingetragen …"); await sleep(420);
    for (const type of ["keyDown", "keyUp"]) await p.cmd("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: type === "keyDown" ? "\r" : undefined });
    assert.equal(await p.run(`document.getElementById("panel").hidden`), false); wait.give("down"); await p.says(LOST); assert.equal(await p.run("document.activeElement.textContent"), "Vorbei"); await p.close();
  },
  async "server down while sharing: own entry kept, a retry that works"() {
    const p = await visit(DE, { list: rows(3) }), works = p.server.post; await NOTE(p); await p.play(500, 6); p.server.post = () => "down"; await p.enter("Mia", { tick: true }); await p.says(LOST); assert.equal((await p.stored()).length, 1); assert.deepEqual(await p.names("#panel"), ["Mia"]);
    assert.equal(await p.run(`[...document.querySelectorAll("#panel .btn")].map(b => b.textContent).join()`), "Erneut senden", "the black button sends again, it does not start a new game"); assert.ok((await p.text("#panel")).includes("Deine Top 10"));
    p.server.list = "down"; await p.press("Erneut senden"); await p.says(LOST); assert.equal(p.sent.length, 1, "without the list it cannot know whether the first try arrived");
    p.server.list = rows(3); p.server.post = works; await p.press("Erneut senden"); await p.says("Für alle eingetragen: Platz 4."); assert.equal(p.sent.length, 2); assert.equal((await p.stored()).length, 1); await p.close();
  },
  async "the answer was lost, the entry was not: no second POST"() {
    for (const lost of ["down", { status: 502, body: "" }]) {
      const p = await visit(DE, { list: rows(3) }), works = p.server.post; await NOTE(p); await p.play(500, 6); p.server.post = e => { works(e); return lost; }; await p.enter("e\u0308".repeat(20) + "zu viel", { tick: true }); await p.says(LOST);
      await p.press("Erneut senden"); await p.says("Für alle eingetragen: Platz 4."); assert.equal(p.sent.length, 1); await p.close();
    }
  },
  async "stored, but the answer is unreadable: still a success"() {
    const p = await visit(DE, { list: rows(3) }), works = p.server.post; await NOTE(p); await p.play(500, 6); p.server.post = e => { works(e); return { status: 201, body: "{" }; }; await p.enter("Mia", { tick: true }); await p.says("Für alle eingetragen: Platz 4."); assert.equal(p.sent.length, 1); await p.close();
  },
  async "too many entries: said so, and a retry"() {
    const p = await visit(DE, { list: rows(3) }), works = p.server.post; await NOTE(p); await p.play(500, 6); p.server.post = () => ({ status: 429, body: { error: "too many entries" } }); await p.enter("Mia", { tick: true }); await p.says(BUSY);
    p.server.post = works; await p.press("Erneut senden"); await p.says("Für alle eingetragen: Platz 4."); assert.equal((await p.stored()).length, 1); await p.close();
  },
  async "a refused name: another one, for the list for everyone only"() {
    const p = await visit(DE, { list: rows(3) }), works = p.server.post; await NOTE(p); await p.play(500, 6); p.server.post = () => ({ status: 400, body: { error: "bad request" } }); await p.enter("\u2800", { tick: true }); await p.says(BAD);
    assert.equal(await p.run("document.activeElement.textContent"), "Vorbei", "a failure does not move the focus"); assert.ok((await p.text("#panel form")).includes(PUBLIC)); assert.equal(await hasBox(p), false);
    p.server.post = works; await p.enter("Mia", { button: "Für alle eintragen" }); await p.says("Für alle eingetragen: Platz 4."); assert.deepEqual((await p.stored()).map(r => r.name), ["\u2800"]); assert.equal(JSON.parse(p.sent[1]).name, "Mia"); await p.close();
  },
  async "no storage in this browser: sharing works all the same"() {
    const p = await visit(DE, { list: rows(3), before: `Storage.prototype.setItem = () => { throw new Error("full"); };` }); await NOTE(p); await p.play(500, 6); await p.enter("Mia", { tick: true }); await p.says("Für alle eingetragen: Platz 4."); assert.ok((await p.text("#panel")).includes("Dein Browser erlaubt hier kein Speichern.")); await p.close();
  },
  async "a late answer leaves the next run and other panels alone"() {
    for (const late of [{ status: 201, body: { id: 5 } }, "down", { status: 400, body: {} }]) {
      const p = await visit(DE, { list: rows(3) }), wait = later(); await NOTE(p); await p.play(500, 6); p.server.post = () => wait.answer; await p.enter("Mia", { tick: true }); await p.says("Wird für alle eingetragen …"); assert.equal((await p.stored()).length, 1);
      await p.press("Nochmal"); await p.until(`document.getElementById("panel").hidden`); const loads = p.loads; wait.give(late); if (late.status === 201) for (let i = 0; i < 50 && p.loads === loads; i++) await sleep(20); await sleep(150);  // a real run now
      assert.ok(await p.run(`document.getElementById("panel").hidden && document.activeElement.id === "field"`)); await p.run(`document.getElementById("pause").click()`); assert.equal(await p.text("#panel h2"), "Pause"); await p.close();
    }
    const p = await visit(DE, { list: rows(3) }), wait = later(); await NOTE(p); await p.play(500, 6); p.server.post = () => wait.answer; await p.enter("Mia", { tick: true }); await p.says("Wird für alle eingetragen …");
    await p.press("Schließen"); const intro = await p.text("#panel"); wait.give("down"); await sleep(150); assert.equal(await p.text("#panel"), intro); assert.equal(await p.run("document.activeElement.textContent"), "Spiel starten");
    await p.run(`document.querySelector("#panel button").click()`); assert.ok(await p.run(`document.getElementById("panel").hidden`), "no guard for an answer that changed nothing"); await p.close();
  },
  async "clicks are ignored for a moment after an answer changed the panel"() {
    const p = await visit(DE, { list: rows(3) }), wait = later(); await NOTE(p); await p.play(500, 6); p.server.post = () => wait.answer; await p.enter("Mia", { tick: true }); await p.says("Wird für alle eingetragen …"); await sleep(420);
    await p.run(`new MutationObserver((_, o) => { o.disconnect(); [...document.querySelectorAll("#panel button")].find(b => b.textContent === "Nochmal").click(); }).observe(document.querySelector("#panel [role=status]"), { childList: true })`);
    wait.give("down"); await p.says(LOST); await sleep(50); assert.equal(await p.run(`document.getElementById("panel").hidden`), false); await p.press("Nochmal"); assert.ok(await p.run(`document.getElementById("panel").hidden`)); await p.close();
  },
  async "English"() {
    const p = await visit(EN, { list: rows(12) }), works = p.server.post; await p.until(`document.querySelectorAll("#all li").length === 10`); assert.equal(await p.text("#more"), "Show all 12"); assert.equal(await p.text("#all li b"), "1000 · wave 5");
    await p.play(500, 6); assert.equal(await p.text(".share"), "Also add it to the list for everyone. Name, points and wave are then public."); p.server.post = () => "down"; await p.enter("Mia", { tick: true }); await p.says("Adding it for everyone did not work: the server cannot be reached right now.");
    p.server.post = works; await p.press("Send again"); await p.says("Added for everyone: place 13."); assert.deepEqual(p.sent, Array(2).fill('{"name":"Mia","score":500,"wave":6}')); await p.close();
    const q = await visit(EN, { list: "down" }); await q.until(`document.getElementById("all-none").textContent === "The list for everyone cannot be reached right now."`); await q.close();
  },
  async "it fits: phone and desktop, light and dark"() {
    const wide = [{ id: 90, name: "W".repeat(20), score: 1000000, wave: 100 }, { id: 91, name: "\u0645\u062D\u0645\u062F 12", score: 99999, wave: 40 }, { id: 92, name: "\u{1F44D}".repeat(20), score: 50000, wave: 30 }, ...rows(47)];
    const inside = `[...document.querySelectorAll("#panel button, #panel input, #panel .share")].every(e => { const a = e.getBoundingClientRect(), b = document.getElementById("panel").getBoundingClientRect(); return a.left >= b.left && a.right <= b.right; })`;
    const narrow = `document.documentElement.scrollWidth <= innerWidth && document.getElementById("panel").scrollWidth <= document.getElementById("panel").clientWidth`;
    for (const [width, height, dark] of [[360, 740, false], [360, 740, true], [360, 640, false], [320, 568, false], [1280, 900, false], [1280, 900, true]]) for (const url of [DE, EN]) {
      const p = await visit(url, { list: wide, width, height, dark, own: wide.slice(0, 9) }), tag = `${url === DE ? "de" : "en"}-${width}x${height}-${dark ? "dark" : "light"}`;
      await p.until(`document.querySelectorAll("#all li").length === 10`); assert.ok(await p.run(narrow), tag); assert.ok(await p.run(`[...document.querySelectorAll("#all li")].every(li => li.lastChild.getBoundingClientRect().bottom <= li.getBoundingClientRect().bottom)`), tag + ": the points stand in their own row"); await p.run(`document.getElementById("all").scrollIntoView({ block: "center" })`); await p.picture("list-" + tag);
      await p.run("scrollTo(0, 0)"); await p.play(1234, 11); await p.picture("form-" + tag); assert.ok(await p.run(narrow) && await p.run(inside), tag); assert.ok(await p.run(`document.querySelector(".share").getBoundingClientRect().height >= 44`));
      const end = `(() => { const b = document.getElementById("panel"); b.scrollTop = 1e6; return [...b.querySelectorAll("button")].at(-1).getBoundingClientRect().bottom <= Math.min(innerHeight, b.getBoundingClientRect().bottom); })()`;
      assert.ok(await p.run(end), tag + ": the form's end can be reached"); p.server.post = () => ({ status: 429, body: {} }); await p.enter("W".repeat(20), { tick: true }); await p.says(url === DE ? BUSY : "Too many entries came from your connection just now. It works again in ten minutes."); assert.ok(await p.run(`document.querySelector("#panel [role=status]").getBoundingClientRect().top >= document.getElementById("panel").getBoundingClientRect().top`), tag + ": what came of it is in view"); await p.picture("busy-" + tag); assert.ok(await p.run(`document.querySelector("#panel .controls").getBoundingClientRect().top - document.querySelector("#panel [role=status]").getBoundingClientRect().bottom >= 12`), tag + ": air above the retry");
      assert.ok(await p.run(narrow) && await p.run(inside) && await p.run(end), tag + ": the panel's end can be reached"); await p.close();
    }
  },
};

const A = require("../spiele/arena-engine.js");
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => stop().finally(() => process.exit(1)));
(async () => {
  const limit = setTimeout(() => { console.error("gave up after 5 minutes"); stop().finally(() => process.exit(1)); }, 300000); let failed = 0;
  try {
    await connect();
    const queue = Object.entries(TESTS);
    await Promise.all(Array.from({ length: AT_ONCE }, async () => {
      for (let next; next = queue.shift();) await mine.run(new Set(), async () => {
        const [name, test] = next;
        try { await test(); } catch (e) { failed++; console.error(`FAILED ${name}\n${e.stack}`); for (const p of [...mine.getStore()]) await p.leave(); }
      });
    }));
  } catch (e) { failed++; console.error(e); } finally { clearTimeout(limit); await stop(); }
  if (failed) { console.error(`${failed} failed`); process.exitCode = 1; } else console.log("arena page ok");
})();
