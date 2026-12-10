const key = "snake";

function readScore(id) {
  try { return +localStorage.getItem("dhol_" + id) || 0; } catch { return 0; }
}

function save(score) {
  const old = readScore(key);
  if (score > old) {
    try { localStorage.setItem("dhol_" + key, score); } catch {}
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
  if (controls) controls.textContent = help;
}

export const gameInfo = {
  id: "snake",
  title: "PIXEL SNAKE",
  name: "Pixel Snake",
  description: "Cyber grid serpent with Turbo Slither, Phase wall-wrap & Slow-Mo pickups.",
  category: "arcade",
  art: "SNAKE",
  thumbnail: "/src/assets/images/pixel_snake_art_1796799602977.jpg",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = pixelSnake();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function pixelSnake() {
  shell(`
    <div class="hud">
      <span>SCORE <b id="sns">0</b></span>
      <span>LENGTH <b id="snlen">4</b></span>
      <span>PHASE <b id="snph">OFF</b></span>
      <span>TURBO <b id="sntb">READY</b></span>
      <span>BEST <b id="snbest">${readScore(key)}</b></span>
    </div>
    <div class="neon-wrap">
      <canvas id="snc" class="game-canvas" width="600" height="450"></canvas>
      <div class="center-message" id="sno">
        <div class="pixel-title">PIXEL SNAKE</div>
        <div class="message-sub">TURBO SLITHER · PHASE WALL-WRAP · SLOW-MO ORBS</div>
        <button class="action-btn" id="snst">ENTER GRID</button>
      </div>
    </div>
    <div class="game-touch">
      <button data-sn="left" aria-label="Turn Left">←</button>
      <button data-sn="up" aria-label="Turn Up">↑</button>
      <button data-sn="down" aria-label="Turn Down">↓</button>
      <button data-sn="right" aria-label="Turn Right">→</button>
      <button data-sn="turbo" aria-label="Turbo">⚡</button>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="snpause">PAUSE (P)</button>
      <button class="action-btn small ghost" id="snrestart">RESTART</button>
    </div>
  `, "Controls: WASD / Arrows Turn · Hold SHIFT / SPACE for Turbo Slither · Grab Phase (wall wrap) & Slow-Mo orbs · P pauses.");

  const c = document.getElementById("snc");
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const W = c.width, H = c.height;
  const CELL = 25;
  const COLS = Math.floor(W / CELL); // 24
  const ROWS = Math.floor(H / CELL); // 18

  const sEl = document.getElementById("sns");
  const lenEl = document.getElementById("snlen");
  const phEl = document.getElementById("snph");
  const tbEl = document.getElementById("sntb");
  const bestEl = document.getElementById("snbest");
  const oEl = document.getElementById("sno");
  const pauseBtn = document.getElementById("snpause");
  const restartBtn = document.getElementById("snrestart");

  const MASCOT_THEMES = {
    bit: { primary: "#08d9ff", tail: "#0284c7" },
    glow: { primary: "#ff218c", tail: "#9333ea" },
    spark: { primary: "#8cf126", tail: "#16a34a" },
    rex: { primary: "#ff9e18", tail: "#ea580c" },
    nova: { primary: "#ffd11a", tail: "#eab308" },
    void: { primary: "#a855f7", tail: "#6b21a8" },
    panda: { primary: "#22c55e", tail: "#15803d" },
    werewolf: { primary: "#ef4444", tail: "#991b1b" },
    rabbit: { primary: "#f472b6", tail: "#be185d" },
    skull: { primary: "#2dd4bf", tail: "#0f766e" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch { return "bit"; }
  }

  let snake, dir, dirQueue, food, specialOrb, score, best = readScore(key);
  let phaseT = 0, slowT = 0, turboHeld = false;
  let stepAcc = 0, animT = 0, run = false, paused = false, destroyed = false, raf = 0, last = 0;

  function freeCell() {
    for (let tries = 0; tries < 200; tries++) {
      const x = Math.floor(Math.random() * COLS);
      const y = Math.floor(Math.random() * ROWS);
      if (!snake.some(s => s.x === x && s.y === y) && (!food || food.x !== x || food.y !== y)) {
        return { x, y };
      }
    }
    return { x: 0, y: 0 };
  }

  function initState() {
    snake = [
      { x: 10, y: 9 },
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 }
    ];
    dir = { x: 1, y: 0 };
    dirQueue = [];
    score = 0; phaseT = 0; slowT = 0; turboHeld = false;
    stepAcc = 0; paused = false;
    food = freeCell();
    specialOrb = null;
    updateHud();
  }

  function updateHud() {
    sEl.textContent = score;
    lenEl.textContent = snake.length;
    phEl.textContent = phaseT > 0 ? `${phaseT.toFixed(1)}s` : "OFF";
    phEl.style.color = phaseT > 0 ? "#c084fc" : "";
    tbEl.textContent = turboHeld ? "TURBO!" : slowT > 0 ? "SLOW-MO" : "READY";
    tbEl.style.color = turboHeld ? "#ffd11a" : "";
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      save(best);
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function queueDir(nx, ny) {
    const lastDir = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
    if (lastDir.x + nx === 0 && lastDir.y + ny === 0) return;
    if (lastDir.x === nx && lastDir.y === ny) return;
    if (dirQueue.length < 2) dirQueue.push({ x: nx, y: ny });
  }

  function stepSnake() {
    if (dirQueue.length) dir = dirQueue.shift();

    let nx = snake[0].x + dir.x;
    let ny = snake[0].y + dir.y;

    if (phaseT > 0) {
      nx = (nx + COLS) % COLS;
      ny = (ny + ROWS) % ROWS;
    } else if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
      gameOver();
      return;
    }

    const willEat = nx === food.x && ny === food.y;
    const bodyCheck = willEat ? snake : snake.slice(0, -1);
    if (bodyCheck.some(s => s.x === nx && s.y === ny)) {
      gameOver();
      return;
    }

    snake.unshift({ x: nx, y: ny });

    if (willEat) {
      score += turboHeld ? 35 : 20;
      sfx("coin");
      food = freeCell();
      if (!specialOrb && Math.random() < 0.28) {
        const pos = freeCell();
        specialOrb = { x: pos.x, y: pos.y, kind: Math.random() < 0.5 ? "phase" : "slow", life: 8 };
      }
    } else {
      snake.pop();
    }

    if (specialOrb && nx === specialOrb.x && ny === specialOrb.y) {
      sfx("powerup");
      if (specialOrb.kind === "phase") phaseT = 8.5;
      else slowT = 8.5;
      score += 45;
      specialOrb = null;
    }

    updateHud();
  }

  function start() {
    cancelAnimationFrame(raf);
    initState();
    run = true;
    oEl.classList.add("hidden");
    last = performance.now();
    sfx("jump");
    raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (!run) return;
    paused = !paused;
    sfx("pop");
    updateHud();
  }

  function gameOver() {
    run = false;
    sfx("gameover");
    const rec = save(score);
    if (rec) best = score;
    updateHud();
    oEl.classList.remove("hidden");
    oEl.innerHTML = `
      <div class="pixel-title small-title">${rec ? "NEW RECORD!" : "GRID CRASH"}</div>
      <div class="final-score">${score.toLocaleString("en-US")}</div>
      <div class="message-sub">LENGTH ${snake.length}</div>
      <button class="action-btn" id="snagain">SLITHER AGAIN</button>`;
    document.getElementById("snagain").onclick = start;
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;

    if (run && !paused) {
      if (phaseT > 0) phaseT = Math.max(0, phaseT - dt);
      if (slowT > 0) slowT = Math.max(0, slowT - dt);
      if (specialOrb) {
        specialOrb.life -= dt;
        if (specialOrb.life <= 0) specialOrb = null;
      }

      const baseInterval = Math.max(0.068, 0.14 - Math.min(0.06, (snake.length - 4) * 0.002));
      const interval = turboHeld ? baseInterval * 0.56 : slowT > 0 ? baseInterval * 1.45 : baseInterval;
      stepAcc += dt;
      while (stepAcc >= interval && run) {
        stepAcc -= interval;
        stepSnake();
      }
      updateHud();
    }

    drawScene();
    raf = requestAnimationFrame(loop);
  }

  function drawScene() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#05081c";
    ctx.fillRect(0, 0, W, H);

    // Cyber grid lines
    ctx.fillStyle = phaseT > 0 ? "#241345" : "#0e1538";
    for (let x = 0; x <= W; x += CELL) ctx.fillRect(x, 0, 1, H);
    for (let y = 0; y <= H; y += CELL) ctx.fillRect(0, y, W, 1);

    // Phase outer wall border cue
    if (phaseT > 0) {
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, W - 4, H - 4);
    }

    // Food apple with subtle pulse aura
    const fx = food.x * CELL, fy = food.y * CELL;
    const pulsePad = Math.floor(animT * 5) % 2;
    ctx.fillStyle = "#ff218c33";
    ctx.fillRect(fx + 2 - pulsePad, fy + 3 - pulsePad, CELL - 4 + pulsePad * 2, CELL - 4 + pulsePad * 2);
    ctx.fillStyle = "#ff218c";
    ctx.fillRect(fx + 4, fy + 5, CELL - 8, CELL - 8);
    ctx.fillStyle = "#8cf126";
    ctx.fillRect(fx + 10, fy + 1, 5, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(fx + 6, fy + 7, 4, 4);

    // Special Orb
    if (specialOrb) {
      const sx = specialOrb.x * CELL + CELL / 2;
      const sy = specialOrb.y * CELL + CELL / 2;
      const col = specialOrb.kind === "phase" ? "#c084fc" : "#08d9ff";
      ctx.fillStyle = col + "33";
      ctx.fillRect(sx - 11, sy - 11, 22, 22);
      ctx.fillStyle = col;
      ctx.fillRect(sx - 8, sy - 8, 16, 16);
      ctx.fillStyle = "#05081c";
      ctx.font = '8px "Press Start 2P"';
      ctx.textAlign = "center";
      ctx.fillText(specialOrb.kind === "phase" ? "P" : "S", sx + 1, sy + 4);
    }

    // Snake Body
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    const lv = window.DHOL_CREW?.getLevel?.(buddy) || 1;

    for (let i = snake.length - 1; i >= 1; i--) {
      const seg = snake[i];
      const pad = i === snake.length - 1 ? 5 : 3;
      ctx.fillStyle = "#040614";
      ctx.fillRect(seg.x * CELL + pad - 1, seg.y * CELL + pad - 1, CELL - pad * 2 + 2, CELL - pad * 2 + 2);
      ctx.fillStyle = i % 2 === 0 ? theme.primary : theme.tail;
      ctx.fillRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(seg.x * CELL + pad + 2, seg.y * CELL + pad + 2, CELL - pad * 2 - 4, 3);
    }

    // Mascot Head
    const hd = snake[0];
    const hx = hd.x * CELL + CELL / 2;
    const hy = hd.y * CELL + CELL / 2;
    window.DHOL_CREW?.drawMascotSprite?.(ctx, buddy, lv, hx, hy, CELL + 4, animT * 1000, {
      bobAmp: 0,
      flipX: dir.x < 0
    });

    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.font = '7px "Silkscreen", monospace';
    ctx.textAlign = "right";
    ctx.fillStyle = "#dfe5f4";
    ctx.fillText(`${buddy.toUpperCase()} · LV${lv}`, W - 8, H - 7);
    ctx.restore();

    if (paused && run) {
      ctx.fillStyle = "rgba(5,8,28,0.72)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffd11a";
      ctx.font = '18px "Press Start 2P"';
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", W / 2, H / 2);
    }
  }

  const onKeyDown = e => {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " ", "shift", "p", "enter"].includes(k)) {
      e.preventDefault();
    }
    if (k === "p") togglePause();
    else if ((k === "arrowup" || k === "w") && run) queueDir(0, -1);
    else if ((k === "arrowdown" || k === "s") && run) queueDir(0, 1);
    else if ((k === "arrowleft" || k === "a") && run) queueDir(-1, 0);
    else if ((k === "arrowright" || k === "d") && run) queueDir(1, 0);
    else if (k === " " || k === "shift") {
      if (!run) start();
      else turboHeld = true;
    } else if (k === "enter" && !run) start();
  };

  const onKeyUp = e => {
    const k = e.key.toLowerCase();
    if (k === " " || k === "shift") turboHeld = false;
  };

  document.getElementById("snst").onclick = start;
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };
  restartBtn.onclick = () => { restartBtn.blur(); start(); };

  document.querySelectorAll("[data-sn]").forEach(b => {
    const act = b.dataset.sn;
    b.onpointerdown = () => {
      if (!run) { start(); return; }
      if (act === "up") queueDir(0, -1);
      else if (act === "down") queueDir(0, 1);
      else if (act === "left") queueDir(-1, 0);
      else if (act === "right") queueDir(1, 0);
      else if (act === "turbo") turboHeld = true;
    };
    if (act === "turbo") {
      b.onpointerup = () => { turboHeld = false; };
      b.onpointercancel = () => { turboHeld = false; };
      b.onpointerleave = () => { turboHeld = false; };
    }
  });

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  initState();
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
