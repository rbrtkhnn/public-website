// Arena: the rules of the wave game, without drawing or input, so tools/test_arena.js can play it. Page: arena.js
const Arena = (() => {
  const W = 1200, DT = 1 / 60, SLOTS = 4, TOP = 4, CROWD = 110;
  // Weapons aim by themselves. n shots per salvo, spread in radians, pierce = enemies a shot goes through
  const WEAPONS = {
    pistol: { dmg: 6, rate: 2.2, range: 300, speed: 620, n: 1, spread: 0, pierce: 0, price: 14 },
    fan: { dmg: 4, rate: 1.1, range: 200, speed: 560, n: 5, spread: .8, pierce: 0, price: 17 },
    needle: { dmg: 15, rate: .8, range: 460, speed: 900, n: 1, spread: 0, pierce: 3, price: 19 },
    orbit: { dmg: 6, rate: 2.5, range: 78, speed: 3.4, n: 2, price: 17 },  // blades circling the player; speed in radians, rate = hits per second on one enemy
  };
  // Items add to the player's numbers; several have a price in another number
  const ITEMS = {
    power: { add: { dmg: .15 }, price: 13 }, haste: { add: { rate: .12 }, price: 13 }, heart: { add: { max: 6 }, price: 11 },
    boots: { add: { speed: .07 }, price: 11 }, scope: { add: { range: .18 }, price: 9 }, plate: { add: { armour: 1 }, price: 14 },
    moss: { add: { regen: .35 }, price: 12 }, magnet: { add: { reach: .5 }, price: 8 }, clover: { add: { crit: .08 }, price: 12 },
    glass: { add: { dmg: .35, max: -5 }, price: 15 }, lead: { add: { armour: 2, speed: -.06 }, price: 14 }, coffee: { add: { rate: .28, range: -.12 }, price: 15 },
  };
  // from = first wave, w = weight in the draw, worth = coins and points
  const ENEMIES = {
    walker: { r: 13, hp: 8, speed: 95, dmg: 4, worth: 1, from: 1, w: 10 },
    runner: { r: 10, hp: 5, speed: 165, dmg: 3, worth: 1, from: 2, w: 5 },
    shooter: { r: 13, hp: 10, speed: 80, dmg: 4, worth: 2, from: 4, w: 3 },
    charger: { r: 15, hp: 18, speed: 70, dmg: 6, worth: 2, from: 6, w: 3 },
    brute: { r: 24, hp: 48, speed: 60, dmg: 8, worth: 4, from: 8, w: 2 },
    boss: { r: 42, hp: 230, speed: 58, dmg: 10, worth: 30, from: Infinity, w: 0 },  // every fifth wave
  };
  const waveTime = n => Math.min(40, 18 + 2 * n);
  const scale = n => ({ hp: (1 + .16 * (n - 1)) * 1.07 ** (n - 1), dmg: 1 + .12 * (n - 1), speed: Math.min(1.4, 1 + .018 * (n - 1)), rate: Math.min(6, .8 + .3 * n) });

  const rnd = g => { g.seed = (g.seed + 0x6D2B79F5) | 0; let t = Math.imul(g.seed ^ (g.seed >>> 15), 1 | g.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const stat = (g, k) => Math.max(.2, 1 + g.add[k]);
  const maxHp = g => Math.max(1, 20 + g.add.max);

  function start(seed) {
    const g = { seed: seed | 0, phase: "shop", wave: 0, score: 0, coins: 0, weapons: [{ id: "pistol", level: 1, cool: 0 }], items: {},
      add: { dmg: 0, rate: 0, max: 0, speed: 0, range: 0, armour: 0, regen: 0, reach: 0, crit: 0 }, p: { x: W / 2, y: W / 2, r: 14, hp: 20, safe: 0, dash: 0, rest: 0, dx: 0, dy: 1 }, turn: 0 };
    next(g); return g;
  }
  function next(g) {
    if (g.phase !== "shop") return;
    Object.assign(g, { phase: "fight", wave: g.wave + 1, enemies: [], shots: [], bolts: [], coinsOut: [], marks: [], due: 0, offers: null, events: [] });
    g.time = waveTime(g.wave);
    Object.assign(g.p, { x: W / 2, y: W / 2, hp: maxHp(g), safe: 0, dash: 0, rest: 0 });
    if (g.wave % 5 === 0) mark(g, "boss");
  }
  function mark(g, kind) {
    let x, y;
    do { x = 50 + rnd(g) * (W - 100); y = 50 + rnd(g) * (W - 100); } while (Math.hypot(x - g.p.x, y - g.p.y) < 230);
    g.marks.push({ x, y, kind, t: .9 });
  }
  function draw(g) {
    const open = Object.entries(ENEMIES).filter(([, e]) => g.wave >= e.from);
    let r = rnd(g) * open.reduce((n, [, e]) => n + e.w, 0);
    return open.find(([, e]) => (r -= e.w) < 0)?.[0] ?? "walker";
  }
  function hurt(g, dmg) {
    const p = g.p;
    if (p.safe > 0 || p.dash > 0) return;
    const raw = Math.round(dmg * scale(g.wave).dmg);
    p.hp -= Math.max(1, Math.round(raw * .3), raw - g.add.armour); p.safe = .45; g.events.push({ type: "hurt", x: p.x, y: p.y });
    if (p.hp <= 0) { p.hp = 0; g.phase = "over"; }
  }
  function hit(g, e, dmg) {
    const crit = rnd(g) < g.add.crit;
    e.hp -= dmg * stat(g, "dmg") * (crit ? 2 : 1); e.flash = .08;
    if (e.hp > 0 || e.dead) return;
    e.dead = true; g.score += e.worth; g.events.push({ type: "kill", x: e.x, y: e.y, r: e.r });
    for (let left = e.worth; left > 0; left -= 5) g.coinsOut.push({ x: clamp(e.x + (rnd(g) - .5) * e.r * 2, 8, W - 8), y: clamp(e.y + (rnd(g) - .5) * e.r * 2, 8, W - 8), n: Math.min(5, left) });
  }

  // One step of 1/60 s. input: x, y = direction (length up to 1), dash = pressed
  function step(g, input) {
    if (g.phase !== "fight") return;
    const p = g.p, s = scale(g.wave), len = Math.hypot(input.x, input.y), k = len > 1 ? 1 / len : 1;
    g.events.length = 0; g.time -= DT; p.safe -= DT; p.dash -= DT; p.rest -= DT;
    if (len > .1 && p.dash <= 0) { p.dx = input.x / len; p.dy = input.y / len; }
    if (input.dash && p.rest <= 0) { p.dash = .16; p.rest = 2; }
    const v = p.dash > 0 ? 900 : 205 * stat(g, "speed"), mx = p.dash > 0 ? p.dx : input.x * k, my = p.dash > 0 ? p.dy : input.y * k;
    p.x = clamp(p.x + mx * v * DT, p.r, W - p.r); p.y = clamp(p.y + my * v * DT, p.r, W - p.r);
    p.hp = Math.min(maxHp(g), p.hp + g.add.regen * DT);

    g.due += s.rate * DT;
    while (g.due >= 1) { g.due--; if (g.enemies.length + g.marks.length < CROWD) mark(g, draw(g)); }
    for (const m of g.marks) if ((m.t -= DT) <= 0) {
      const e = ENEMIES[m.kind];
      g.enemies.push({ kind: m.kind, x: m.x, y: m.y, r: e.r, hp: e.hp * s.hp, full: e.hp * s.hp, worth: e.worth, cool: 1 + rnd(g), wind: 0, rush: 0, blade: 0, flash: 0 });
    }
    g.marks = g.marks.filter(m => m.t > 0);

    for (const e of g.enemies) {
      const E = ENEMIES[e.kind], dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      let ux = dx / d, uy = dy / d, speed = E.speed * s.speed;
      e.cool -= DT; e.blade -= DT; e.flash -= DT;
      if (e.kind === "shooter") {
        if (d < 230) speed = -speed; else if (d < 290) speed = 0;
        if (e.cool <= 0 && d < 420) { e.cool = 2.4; bolt(g, e, Math.atan2(dy, dx), 210); }
      } else if (e.kind === "charger") {  // stands still for a moment, then rushes in a straight line
        if (e.rush > 0) { e.rush -= DT; ux = e.ux; uy = e.uy; speed = 540; }
        else if (e.wind > 0) { speed = 0; if ((e.wind -= DT) <= 0) { e.rush = .5; e.ux = ux; e.uy = uy; } }
        else if (e.cool <= 0 && d < 270) { e.wind = .6; e.cool = 2.8; }
      } else if (e.kind === "boss" && e.cool <= 0) {
        e.cool = 2.4; const turn = rnd(g) * 7; for (let i = 0; i < 12; i++) bolt(g, e, turn + i * Math.PI / 6, 170);
      }
      e.x += ux * speed * DT; e.y += uy * speed * DT;
      if (d < e.r + p.r) hurt(g, E.dmg);
    }
    for (let i = 0; i < g.enemies.length; i++) for (let j = i + 1; j < g.enemies.length; j++) {  // they push each other apart
      const a = g.enemies[i], b = g.enemies[j], dx = b.x - a.x, dy = b.y - a.y, min = (a.r + b.r) * .9;
      if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const d = Math.hypot(dx, dy) || 1; if (d >= min) continue;
      const push = (min - d) / d / 2, wa = 2 * b.r / (a.r + b.r), wb = 2 - wa;
      a.x -= dx * push * wa; a.y -= dy * push * wa; b.x += dx * push * wb; b.y += dy * push * wb;
    }
    for (const e of g.enemies) { e.x = clamp(e.x, e.r, W - e.r); e.y = clamp(e.y, e.r, W - e.r); }

    fire(g);
    for (const b of g.shots) {
      b.x += b.vx * DT; b.y += b.vy * DT; b.left -= b.v * DT;
      for (const e of g.enemies) if (!e.dead && !b.seen.includes(e) && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 5) { hit(g, e, b.dmg); b.seen.push(e); if (b.seen.length > b.pierce) { b.left = 0; break; } }
    }
    for (const b of g.bolts) { b.x += b.vx * DT; b.y += b.vy * DT; b.left -= DT; if (Math.hypot(b.x - p.x, b.y - p.y) < p.r + 4) { if (p.dash <= 0) b.left = 0; hurt(g, b.dmg); } }
    const inside = b => b.left > 0 && b.x > 0 && b.y > 0 && b.x < W && b.y < W;
    g.shots = g.shots.filter(inside); g.bolts = g.bolts.filter(inside); g.enemies = g.enemies.filter(e => !e.dead);

    const reach = 70 * stat(g, "reach");
    for (const c of g.coinsOut) {
      const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy) || 1;
      if (d < reach) c.fly = true;
      if (c.fly) { c.x += dx / d * 520 * DT; c.y += dy / d * 520 * DT; }
      if (d < p.r + 9) { g.coins += c.n; c.n = 0; }
    }
    g.coinsOut = g.coinsOut.filter(c => c.n);
    if (g.time <= 0 && g.phase === "fight") {
      g.left = g.coinsOut.reduce((n, c) => n + c.n, 0); g.coins += Math.floor(g.left / 2);  // half of what still lies there
      g.score += 10 * g.wave; g.phase = "shop"; g.rolls = 0; roll(g);
    }
  }
  function bolt(g, e, a, v) { g.bolts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, left: 3.5, dmg: 4 }); }
  const power = w => WEAPONS[w.id].dmg * (1 + .6 * (w.level - 1));
  const blades = w => WEAPONS.orbit.n + w.level - 1;
  function bladesAt(g) {  // where the blades are now
    return g.weapons.filter(w => w.id === "orbit").flatMap(w => Array.from({ length: blades(w) }, (_, i) => {
      const a = g.turn + i * 2 * Math.PI / blades(w), r = WEAPONS.orbit.range; return { x: g.p.x + Math.cos(a) * r, y: g.p.y + Math.sin(a) * r, dmg: power(w) };
    }));
  }
  function fire(g) {
    const p = g.p;
    g.turn += WEAPONS.orbit.speed * stat(g, "rate") * DT;
    for (const b of bladesAt(g)) for (const e of g.enemies) if (!e.dead && e.blade <= 0 && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 11) { hit(g, e, b.dmg); e.blade = 1 / WEAPONS.orbit.rate / stat(g, "rate"); }
    for (const w of g.weapons) {
      const K = WEAPONS[w.id]; if (w.id === "orbit" || (w.cool -= DT) > 0) continue;
      const range = K.range * stat(g, "range"); let best = null, near = range;
      for (const e of g.enemies) { const d = Math.hypot(e.x - p.x, e.y - p.y) - e.r; if (!e.dead && d < near) { near = d; best = e; } }
      if (!best) { w.cool = 0; continue; }
      w.cool = 1 / (K.rate * stat(g, "rate"));
      const aim = Math.atan2(best.y - p.y, best.x - p.x);
      for (let i = 0; i < K.n; i++) {
        const a = aim + (K.n > 1 ? (i / (K.n - 1) - .5) * K.spread : 0);
        g.shots.push({ x: p.x, y: p.y, vx: Math.cos(a) * K.speed, vy: Math.sin(a) * K.speed, v: K.speed, left: range + 40, dmg: power(w), pierce: K.pierce, seen: [] });
      }
    }
  }

  // Shop: three offers. A weapon he has is offered as its next level.
  // an item whose drawback would no longer cost anything is not offered
  const affordable = (g, add) => (!(add.max < 0) || maxHp(g) + add.max >= 5) && ["speed", "range"].every(k => !(add[k] < 0) || 1 + g.add[k] + add[k] >= .5);
  const dearer = g => 1 + .14 * (g.wave - 1);
  function roll(g) {
    const arms = Object.keys(WEAPONS).filter(id => { const w = g.weapons.find(w => w.id === id); return w ? w.level < TOP : g.weapons.length < SLOTS; }), items = Object.keys(ITEMS).filter(id => affordable(g, ITEMS[id].add));
    const take = list => list.splice(Math.floor(rnd(g) * list.length), 1)[0];
    g.offers = [0, 1, 2].map(i => {
      if (arms.length && (i === 0 && g.wave < 4 || rnd(g) < .3)) { const id = take(arms), level = (g.weapons.find(w => w.id === id)?.level ?? 0) + 1; return { kind: "weapon", id, level, price: Math.round(WEAPONS[id].price * (1 + .5 * (level - 1)) * dearer(g)) }; }
      const id = take(items); return { kind: "item", id, price: Math.round(ITEMS[id].price * dearer(g)) };
    });
  }
  const rollPrice = g => Math.ceil((2 + g.rolls * 2) * dearer(g));
  function reroll(g) { if (g.phase !== "shop" || g.coins < rollPrice(g)) return false; g.coins -= rollPrice(g); g.rolls++; roll(g); return true; }
  function buy(g, i) {
    const o = g.phase === "shop" && g.offers[i];
    if (!o || g.coins < o.price) return false;
    g.coins -= o.price; g.offers[i] = null;
    if (o.kind === "item") { g.items[o.id] = (g.items[o.id] ?? 0) + 1; for (const [k, v] of Object.entries(ITEMS[o.id].add)) g.add[k] += v; }
    else { const w = g.weapons.find(w => w.id === o.id); if (w) w.level = o.level; else g.weapons.push({ id: o.id, level: 1, cool: 0 }); }
    return true;
  }

  // Score lists: the top ten the page keeps on the device, and the best 50 of everyone from the owner's server. clean() takes whatever is stored or sent and returns only valid rows.
  const KEEP = 10, SHARED = 50;
  const tidy = name => [...name.normalize("NFC").trim().replace(/\s+/g, " ")].slice(0, 20).join("").trim();  // as the server stores it, so a name can be found again in its answer
  const clean = (list, keep = KEEP) => (Array.isArray(list) ? list : []).filter(r => r && typeof r.name === "string" && Number.isSafeInteger(r.score) && r.score > 0 && Number.isSafeInteger(r.wave) && r.wave > 0)
    .map(r => ({ name: tidy(r.name) || "?", score: r.score, wave: r.wave, ...(Number.isSafeInteger(r.id) && { id: r.id }) })).sort((a, b) => b.score - a.score).slice(0, keep);
  const makesList = (list, score, keep = KEEP) => score > 0 && (list.length < keep || score > list[keep - 1].score);

  return { W, DT, TOP, SLOTS, WEAPONS, ITEMS, ENEMIES, start, step, next, buy, reroll, rollPrice, bladesAt, maxHp, stat, waveTime, SHARED, tidy, clean, makesList };
})();
if (typeof module !== "undefined") module.exports = Arena;
