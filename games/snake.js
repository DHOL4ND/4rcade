const key = "snake";

function readScore(id) {
  try { return +localStorage.getItem("dhol_" + id) || 0; } catch (e) { return 0; }
}

function save(score) {
  const old = readScore(key);
  if (score > old) {
    try { localStorage.setItem("dhol_" + key, score); } catch (e) {}
    const high = document.getElementById("high");
    if (high) high.textContent = score;
    return true;
  }
  return false;
}

function sfx(name) {
  window.DHOL_SFX?.play(name);
}

function isTyping(e) {
  const t = e.target;
  return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
}

function shell(html, help) {
  const mount = document.getElementById("mount");
  const controls = document.getElementById("controls");
  mount.innerHTML = `<div class="screen"><div class="play-ui">${html}</div></div>`;
  controls.textContent = help;
}

export const gameInfo = {
  id: "snake",
  title: "PIXEL SNAKE",
  name: "Pixel Snake",
  description: "Chain combos, grab Slow-Mo & Phase Shield berries, and slither with your mascot.",
  category: "arcade",
  art: "SNAKE",
  thumbnail: "",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = snake();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function snake() {
  shell(`
    <div class="hud">
      <span>SCORE <b id="ss">0</b></span>
      <span>LENGTH <b id="len">3</b></span>
      <span>COMBO <b id="scombo">x1</b></span>
      <span>STATUS <b id="sstat">READY</b></span>
      <span>BEST <b id="sbest">${readScore("snake")}</b></span>
    </div>
    <div class="neon-wrap">
      <canvas id="sc" class="game-canvas" width="420" height="420"></canvas>
      <div class="center-message" id="so">
        <div class="pixel-title small-title">PIXEL<br>SNAKE</div>
        <div class="message-sub">CHAIN BERRIES · HOLD SHIFT TO BOOST</div>
        <div class="snake-hint">◆ PINK +100 · GOLD +300 · ❄ SLOW-MO · 🛡 PHASE</div>
        <button class="action-btn" id="sn">START</button>
      </div>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="sboost">⚡ BOOST (SHIFT)</button>
      <button class="action-btn small ghost" id="spause">PAUSE (P)</button>
    </div>
    <div class="touch">
      <button data-d="up">↑</button>
      <button data-d="left">←</button>
      <button data-d="down">↓</button>
      <button data-d="right">→</button>
    </div>
  `, "Controls: Arrow keys / WASD (rapid 2-turn buffer) · Hold SHIFT / SPACE for Turbo Slither (+5/step) · P to pause · Grab ❄ Slow-Mo and 🛡 Wall-Phase berries!");

  const c = document.getElementById("sc");
  const x = c.getContext("2d");
  const s = document.getElementById("ss");
  const len = document.getElementById("len");
  const comboEl = document.getElementById("scombo");
  const statEl = document.getElementById("sstat");
  const bestEl = document.getElementById("sbest");
  const o = document.getElementById("so");
  const pauseBtn = document.getElementById("spause");
  const boostBtn = document.getElementById("sboost");

  const MASCOT_THEMES = {
    bit: { primary: "#08d9ff", bodyA: "#08d9ff", bodyB: "#009fd1", glow: "rgba(8, 217, 255, 0.25)" },
    glow: { primary: "#ff218c", bodyA: "#ff218c", bodyB: "#be185d", glow: "rgba(255, 33, 140, 0.25)" },
    spark: { primary: "#8cf126", bodyA: "#8cf126", bodyB: "#5ba815", glow: "rgba(140, 241, 38, 0.25)" },
    rex: { primary: "#ff9e18", bodyA: "#ff9e18", bodyB: "#c96f0a", glow: "rgba(255, 158, 24, 0.25)" },
    nova: { primary: "#ffd11a", bodyA: "#ffd11a", bodyB: "#ca8a04", glow: "rgba(255, 209, 26, 0.28)" },
    void: { primary: "#a855f7", bodyA: "#a855f7", bodyB: "#6b21a8", glow: "rgba(168, 85, 247, 0.28)" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  let body, dir, dirQueue, food, bonus, powerOrb, eatenCount, score, best = readScore("snake");
  let combo, comboT, slowT, shield, boostHeld = false, shake = 0;
  let raf = 0, last = 0, stepAcc = 0, animT = 0, run = false, paused = false, destroyed = false;
  let particles = [], rings = [], popups = [];

  function randomCell() {
    let f;
    let guard = 0;
    do {
      f = [Math.floor(Math.random() * 21), Math.floor(Math.random() * 21)];
      guard++;
    } while (
      guard < 420 &&
      ((body && body.some(p => p[0] === f[0] && p[1] === f[1])) ||
        (food && food[0] === f[0] && food[1] === f[1]) ||
        (bonus && bonus.x === f[0] && bonus.y === f[1]) ||
        (powerOrb && powerOrb.x === f[0] && powerOrb.y === f[1]))
    );
    return f;
  }

  function stepInterval() {
    const extra = Math.max(0, body.length - 3);
    let base = Math.max(0.068, 0.114 - extra * 0.0014);
    if (slowT > 0) base *= 1.45;
    if (boostHeld) base *= 0.62;
    return base;
  }

  function burst(xp, yp, color, n = 10) {
    if (particles.length > 130) particles.splice(0, particles.length - 95);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 28 + Math.random() * 105;
      particles.push({ x: xp, y: yp, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 + Math.random() * 0.32, color });
    }
  }

  function addRing(xp, yp, color, maxR = 28) {
    rings.push({ x: xp, y: yp, r: 4, maxR, color, life: 0.32, maxLife: 0.32 });
  }

  function updateHud() {
    s.textContent = score;
    len.textContent = body.length;
    comboEl.textContent = "x" + combo;
    const parts = [];
    if (shield) parts.push("🛡");
    if (slowT > 0) parts.push(`❄${Math.ceil(slowT)}s`);
    if (boostHeld) parts.push("⚡");
    statEl.textContent = parts.length ? parts.join(" ") : (0.114 / stepInterval()).toFixed(1) + "x";
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      save(best);
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function initBoard() {
    body = [[10, 10], [9, 10], [8, 10]];
    dir = [1, 0];
    dirQueue = [];
    food = null; bonus = null; powerOrb = null;
    food = randomCell();
    eatenCount = 0; score = 0; stepAcc = 0; combo = 1; comboT = 0; slowT = 0; shield = false;
    boostHeld = false; shake = 0; paused = false;
    particles = []; rings = []; popups = [];
    updateHud();
  }

  function start() {
    cancelAnimationFrame(raf);
    initBoard();
    run = true;
    o.classList.add("hidden");
    last = performance.now();
    sfx("powerup");
    raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (!run) return;
    paused = !paused;
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
    if (paused) {
      o.classList.remove("hidden");
      o.innerHTML = `<div class="pixel-title small-title">PAUSED</div>
        <div class="message-sub">LENGTH ${body.length} · SCORE ${score}</div>
        <button class="action-btn" id="sres">RESUME</button>`;
      document.getElementById("sres").onclick = togglePause;
    } else {
      o.classList.add("hidden");
      last = performance.now();
    }
  }

  function step() {
    if (dirQueue.length) dir = dirQueue.shift();
    let nx = body[0][0] + dir[0];
    let ny = body[0][1] + dir[1];

    // Wall hit check (Phase Shield wraps safely once)
    if (nx < 0 || nx >= 21 || ny < 0 || ny >= 21) {
      if (shield) {
        shield = false;
        nx = (nx + 21) % 21;
        ny = (ny + 21) % 21;
        sfx("pop");
        shake = 6;
        const wx = nx * 20 + 10, wy = ny * 20 + 10;
        addRing(wx, wy, "#08d9ff", 32);
        burst(wx, wy, "#08d9ff", 14);
        popups.push({ x: wx, y: wy - 8, text: "PHASE WRAP!", color: "#08d9ff", life: 0.9 });
      } else {
        end();
        return;
      }
    }

    const h = [nx, ny];
    if (body.some(p => p[0] === h[0] && p[1] === h[1])) {
      end();
      return;
    }

    body.unshift(h);
    if (boostHeld) score += 5;

    if (h[0] === food[0] && h[1] === food[1]) {
      combo = comboT > 0 ? Math.min(5, combo + 1) : 1;
      comboT = 4.2;
      const pts = 100 * combo;
      score += pts;
      eatenCount++;
      sfx("coin");
      const fx = food[0] * 20 + 10, fy = food[1] * 20 + 10;
      burst(fx, fy, "#ff218c", 12);
      addRing(fx, fy, "#ff218c", 26);
      popups.push({ x: fx, y: fy - 6, text: combo > 1 ? `+${pts} x${combo}` : `+${pts}`, color: "#ff77b7", life: 0.75 });
      food = randomCell();

      if (eatenCount % 5 === 0 && !bonus) {
        const bc = randomCell();
        bonus = { x: bc[0], y: bc[1], life: 7.5, maxLife: 7.5 };
      } else if (eatenCount % 4 === 0 && !powerOrb) {
        const pc = randomCell();
        const kind = (!shield && Math.random() < 0.5) ? "shield" : "slow";
        powerOrb = { x: pc[0], y: pc[1], kind, life: 9, maxLife: 9 };
      }
    } else {
      body.pop();
    }

    if (bonus && h[0] === bonus.x && h[1] === bonus.y) {
      const pts = 300 * combo;
      score += pts;
      comboT = 4.2;
      sfx("powerup");
      const bx = bonus.x * 20 + 10, by = bonus.y * 20 + 10;
      burst(bx, by, "#ffd11a", 16);
      addRing(bx, by, "#ffd11a", 34);
      popups.push({ x: bx, y: by - 8, text: `+${pts} GOLD!`, color: "#ffd11a", life: 0.9 });
      bonus = null;
    }

    if (powerOrb && h[0] === powerOrb.x && h[1] === powerOrb.y) {
      const px = powerOrb.x * 20 + 10, py = powerOrb.y * 20 + 10;
      score += 150;
      sfx("powerup");
      if (powerOrb.kind === "shield") {
        shield = true;
        addRing(px, py, "#08d9ff", 30);
        burst(px, py, "#08d9ff", 14);
        popups.push({ x: px, y: py - 8, text: "🛡 PHASE SHIELD!", color: "#08d9ff", life: 0.9 });
      } else {
        slowT = 6.5;
        addRing(px, py, "#38bdf8", 30);
        burst(px, py, "#38bdf8", 14);
        popups.push({ x: px, y: py - 8, text: "❄ SLOW-MO!", color: "#38bdf8", life: 0.9 });
      }
      powerOrb = null;
    }

    updateHud();
  }

  function drawMascotHead(px, py, buddy) {
    const theme = MASCOT_THEMES[buddy];
    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    window.DHOL_CREW?.drawEvolutionFx?.(x, px + 8, py + 8, evoLv, theme.primary, animT, 12);

    x.fillStyle = theme.glow;
    x.fillRect(px - 2, py - 2, 20, 20);
    x.fillStyle = "#071020";
    x.fillRect(px, py, 16, 16);

    if (buddy === "bit") {
      x.fillStyle = "#08d9ff";
      x.fillRect(px + 1, py + 1, 14, 14);
      x.fillStyle = "#7ef0ff";
      x.fillRect(px + 2, py + 2, 6, 3);
    } else if (buddy === "glow") {
      x.fillStyle = "#ff218c";
      x.fillRect(px + 1, py + 1, 14, 14);
      x.fillStyle = "#ff77b7";
      x.fillRect(px + 2, py + 2, 6, 3);
    } else if (buddy === "spark") {
      x.fillStyle = "#8cf126";
      x.fillRect(px + 1, py + 1, 14, 14);
      x.fillStyle = "#ffd11a";
      x.fillRect(px + 3, py + 1, 10, 3);
    } else if (buddy === "nova") {
      x.fillStyle = "#ffd11a";
      x.fillRect(px + 1, py + 1, 14, 14);
      x.fillStyle = "#08d9ff";
      x.fillRect(px + 3, py + 1, 10, 3);
    } else if (buddy === "void") {
      x.fillStyle = "#a855f7";
      x.fillRect(px + 1, py + 1, 14, 14);
      x.fillStyle = "#d8b4fe";
      x.fillRect(px + 2, py + 1, 3, 4);
      x.fillRect(px + 11, py + 1, 3, 4);
    } else {
      x.fillStyle = "#ff9e18";
      x.fillRect(px + 1, py + 1, 14, 14);
      x.fillStyle = "#ffd11a";
      x.fillRect(px + 2, py + 2, 5, 3);
    }

    let e1 = [px + 4, py + 4], e2 = [px + 10, py + 4];
    if (dir[0] === 1) { e1 = [px + 10, py + 3]; e2 = [px + 10, py + 10]; }
    if (dir[0] === -1) { e1 = [px + 3, py + 3]; e2 = [px + 3, py + 10]; }
    if (dir[1] === 1) { e1 = [px + 3, py + 10]; e2 = [px + 10, py + 10]; }
    if (dir[1] === -1) { e1 = [px + 3, py + 3]; e2 = [px + 10, py + 3]; }
    x.fillStyle = "#08101f";
    x.fillRect(e1[0], e1[1], 3, 3);
    x.fillRect(e2[0], e2[1], 3, 3);

    // Neon tongue
    x.fillStyle = buddy === "glow" ? "#08d9ff" : "#ff218c";
    if (dir[0] === 1) { x.fillRect(px + 15, py + 7, 4, 2); x.fillRect(px + 19, py + 5, 2, 2); x.fillRect(px + 19, py + 9, 2, 2); }
    else if (dir[0] === -1) { x.fillRect(px - 3, py + 7, 4, 2); x.fillRect(px - 5, py + 5, 2, 2); x.fillRect(px - 5, py + 9, 2, 2); }
    else if (dir[1] === 1) { x.fillRect(px + 7, py + 15, 2, 4); x.fillRect(px + 5, py + 19, 2, 2); x.fillRect(px + 9, py + 19, 2, 2); }
    else { x.fillRect(px + 7, py - 3, 2, 4); x.fillRect(px + 5, py - 5, 2, 2); x.fillRect(px + 9, py - 5, 2, 2); }

    if (shield) {
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.strokeRect(px - 2, py - 2, 20, 20);
    }
  }

  function drawScene(t = 0) {
    x.save();
    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    const sy = shake ? (Math.random() - 0.5) * shake : 0;
    x.translate(sx, sy);

    x.fillStyle = "#05081c";
    x.fillRect(-10, -10, 440, 440);

    // Arena border glow if Phase Shield active
    if (shield) {
      x.strokeStyle = "rgba(8, 217, 255, 0.45)";
      x.lineWidth = 4;
      x.strokeRect(2, 2, 416, 416);
    }

    x.strokeStyle = slowT > 0 ? "#13294d" : "#101538";
    x.lineWidth = 1;
    for (let i = 0; i <= 420; i += 20) {
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 420); x.stroke();
      x.beginPath(); x.moveTo(0, i); x.lineTo(420, i); x.stroke();
    }

    // Pink berry
    const pulse = 1 + Math.sin(t / 160) * 0.13;
    const fx = food[0] * 20 + 10, fy = food[1] * 20 + 10;
    x.save(); x.translate(fx, fy); x.scale(pulse, pulse);
    x.fillStyle = "rgba(255,33,140,0.24)";
    x.beginPath(); x.arc(0, 0, 12, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#ff218c"; x.fillRect(-7, -7, 14, 14);
    x.fillStyle = "#ff77b7"; x.fillRect(-4, -4, 4, 4);
    x.fillStyle = "#8cf126"; x.fillRect(3, -9, 4, 4);
    x.restore();

    // Golden bonus berry with timer arc
    if (bonus) {
      const bx = bonus.x * 20 + 10, by = bonus.y * 20 + 10;
      const frac = Math.max(0, bonus.life / bonus.maxLife);
      x.save(); x.translate(bx, by);
      x.strokeStyle = "#ffd11a"; x.lineWidth = 2;
      x.beginPath(); x.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); x.stroke();
      x.fillStyle = "#ffd11a"; x.fillRect(-6, -6, 12, 12);
      x.fillStyle = "#fff6b3"; x.fillRect(-3, -3, 4, 4);
      x.restore();
    }

    // Power Orb (Slow-Mo or Phase Shield)
    if (powerOrb) {
      const px = powerOrb.x * 20 + 10, py = powerOrb.y * 20 + 10;
      const frac = Math.max(0, powerOrb.life / powerOrb.maxLife);
      const col = powerOrb.kind === "shield" ? "#08d9ff" : "#38bdf8";
      x.save(); x.translate(px, py);
      x.strokeStyle = col; x.lineWidth = 2;
      x.beginPath(); x.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); x.stroke();
      x.fillStyle = col;
      x.beginPath(); x.arc(0, 0, 7, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#ffffff";
      x.font = 'bold 8px "Press Start 2P", monospace';
      x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(powerOrb.kind === "shield" ? "S" : "*", 0, 1);
      x.restore();
    }

    // Mascot Snake Body
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    for (let i = body.length - 1; i >= 0; i--) {
      const p = body[i];
      const px = p[0] * 20 + 2, py = p[1] * 20 + 2;
      if (i === 0) {
        drawMascotHead(px, py, buddy);
      } else {
        const taper = i > body.length - 3 ? 2 : 0;
        x.fillStyle = theme.glow;
        x.fillRect(px - 1 + taper / 2, py - 1 + taper / 2, 18 - taper, 18 - taper);
        x.fillStyle = "#071020";
        x.fillRect(px + taper / 2, py + taper / 2, 16 - taper, 16 - taper);
        x.fillStyle = i % 2 === 0 ? theme.bodyA : theme.bodyB;
        x.fillRect(px + 2 + taper / 2, py + 2 + taper / 2, 12 - taper, 12 - taper);
        x.fillStyle = "rgba(255,255,255,0.35)";
        x.fillRect(px + 4 + taper / 2, py + 4 + taper / 2, 4, 3);
      }
    }

    // Combo bar at top of arena
    if (comboT > 0 && combo > 1) {
      x.fillStyle = "rgba(255, 209, 26, 0.85)";
      x.fillRect(0, 0, 420 * (comboT / 4.2), 3);
    }

    rings.forEach(r => {
      const prog = 1 - r.life / r.maxLife;
      x.globalAlpha = Math.max(0, r.life / r.maxLife);
      x.strokeStyle = r.color; x.lineWidth = 2;
      x.beginPath(); x.arc(r.x, r.y, r.r + prog * r.maxR, 0, Math.PI * 2); x.stroke();
    });
    x.globalAlpha = 1;

    particles.forEach(p => {
      x.globalAlpha = Math.max(0, p.life / 0.6);
      x.fillStyle = p.color;
      x.fillRect(p.x, p.y, 3, 3);
    });
    x.globalAlpha = 1;

    popups.forEach(pp => {
      x.globalAlpha = Math.max(0, pp.life / 0.9);
      x.font = '8px "Press Start 2P"'; x.textAlign = "center"; x.fillStyle = pp.color;
      x.fillText(pp.text, pp.x, pp.y);
    });
    x.globalAlpha = 1;

    x.restore();
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.04, (t - last) / 1000);
    last = t;
    animT = t;
    if (run && !paused) {
      if (comboT > 0) {
        comboT = Math.max(0, comboT - dt);
        if (comboT === 0 && combo > 1) { combo = 1; updateHud(); }
      }
      if (slowT > 0) slowT = Math.max(0, slowT - dt);
      shake = Math.max(0, shake - dt * 28);

      stepAcc += dt;
      const interval = stepInterval();
      while (stepAcc >= interval && run) {
        stepAcc -= interval;
        step();
      }
      if (bonus) {
        bonus.life -= dt;
        if (bonus.life <= 0) bonus = null;
      }
      if (powerOrb) {
        powerOrb.life -= dt;
        if (powerOrb.life <= 0) powerOrb = null;
      }
      rings.forEach(r => { r.life -= dt; });
      rings = rings.filter(r => r.life > 0);
      particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
      particles = particles.filter(p => p.life > 0);
      popups.forEach(pp => { pp.y -= 26 * dt; pp.life -= dt; });
      popups = popups.filter(pp => pp.life > 0);
      updateHud();
    }
    drawScene(t);
    raf = requestAnimationFrame(loop);
  }

  function end() {
    run = false; paused = false; boostHeld = false;
    sfx("crash"); sfx("gameover");
    const record = save(score);
    o.classList.remove("hidden");
    o.innerHTML = `<div class="pixel-title small-title">${record ? "NEW RECORD!" : "GAME OVER"}</div>
      <div class="final-score">${score}</div>
      <div class="message-sub">LENGTH ${body.length}</div>
      <button class="action-btn" id="sagain">PLAY AGAIN</button>`;
    document.getElementById("sagain").onclick = start;
  }

  function setDir(d) {
    if (paused) return;
    const m = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, n = m[d];
    const lastPlanned = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
    if ((n[0] !== -lastPlanned[0] || n[1] !== -lastPlanned[1]) && (n[0] !== lastPlanned[0] || n[1] !== lastPlanned[1]) && dirQueue.length < 2) {
      dirQueue.push(n);
    }
  }

  function onKeyDown(e) {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    if (k === "p") { e.preventDefault(); togglePause(); return; }
    if (k === "shift" || (k === " " && run)) {
      e.preventDefault();
      boostHeld = true;
      return;
    }
    const m = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
    if (m[k]) {
      e.preventDefault();
      if (!run) start();
      setDir(m[k]);
    } else if ((k === "enter" || k === " ") && !run) {
      e.preventDefault();
      start();
    }
  }

  function onKeyUp(e) {
    const k = e.key.toLowerCase();
    if (k === "shift" || k === " ") boostHeld = false;
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  document.querySelectorAll(".touch button").forEach(b => b.onclick = () => { if (!run) start(); setDir(b.dataset.d); });
  boostBtn.onpointerdown = () => { if (run) boostHeld = true; };
  boostBtn.onpointerup = () => { boostHeld = false; };
  boostBtn.onpointercancel = () => { boostHeld = false; };
  boostBtn.onpointerleave = () => { boostHeld = false; };
  pauseBtn.onclick = togglePause;
  document.getElementById("sn").onclick = start;

  initBoard();
  last = performance.now();
  raf = requestAnimationFrame(loop);

  return () => {
    destroyed = true;
    run = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
  };
}
