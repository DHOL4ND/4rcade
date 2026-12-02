const key = "forest";

function readScore(id) {
  try { return +localStorage.getItem("dhol_"+id)||0 } catch(e) { return 0 }
}

function save(score) {
  const old = readScore(key);
  if (score > old) {
    try { localStorage.setItem("dhol_"+key, score) } catch(e) {}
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
  id: "forest",
  title: "MYSTIC FOREST",
  name: "Mystic Forest",
  description: "Dash past shadow wisps, chain emerald combos, and unlock the portal.",
  category: "adventure",
  art: "FOREST",
  thumbnail: "",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = forest();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function forest() {
  const SIZE = 448;

  shell(`
    <div class="hud forest-hud-bar">
      <span>STAGE <b id="fst">1</b></span>
      <span>GEMS <b id="fgm">0/6</b></span>
      <span>HP <b id="fhp">♥♥♥</b></span>
      <span>COMBO <b id="fcm">x1</b></span>
      <span>TIME <b id="ftm">45</b></span>
      <span>SCORE <b id="fsc">0</b></span>
      <span>BEST <b id="fbs">${readScore("forest")}</b></span>
    </div>
    <div class="neon-wrap forest-canvas-wrap">
      <canvas id="fcv" class="game-canvas" width="${SIZE}" height="${SIZE}"></canvas>
      <div class="center-message" id="fo">
        <div class="forest-character big">✦</div>
        <div class="pixel-title small-title">MYSTIC<br>FOREST</div>
        <div class="message-sub">CHAIN GEMS · BLINK DASH OVER THORNS · DODGE WISPS</div>
        <button class="action-btn" id="fstart">ENTER FOREST</button>
      </div>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="fdash">⚡ DASH READY (SPACE)</button>
      <button class="action-btn small ghost" id="fpause">PAUSE (P)</button>
    </div>
    <div class="touch forest-touch-bar" aria-label="Movement and dash controls">
      <button data-move="up" aria-label="Up">↑</button>
      <button data-move="left" aria-label="Left">←</button>
      <button data-move="down" aria-label="Down">↓</button>
      <button data-move="right" aria-label="Right">→</button>
      <button data-move="dash" class="dash-touch-btn" aria-label="Blink dash">⚡</button>
    </div>
  `, "Controls: WASD / Arrow keys (or click/tap any tile to pathfind). SPACE / SHIFT triggers Blink Dash over thorns & wisps! Chain gems fast for x4 combos, grab ⌛ (+7s), 🛡 (Shield), ★ (+350), and reach the portal.");

  const canvas = document.getElementById("fcv");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("fo");
  const stEl = document.getElementById("fst");
  const gmEl = document.getElementById("fgm");
  const hpEl = document.getElementById("fhp");
  const cmEl = document.getElementById("fcm");
  const tmEl = document.getElementById("ftm");
  const scEl = document.getElementById("fsc");
  const bsEl = document.getElementById("fbs");
  const dashBtn = document.getElementById("fdash");
  const pauseBtn = document.getElementById("fpause");

  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DASH_CD = 2.4;
  const COMBO_WINDOW = 3.0;

  let run = false;
  let paused = false;
  let raf = 0;
  let lastTs = 0;
  let globalTime = 0;

  let cols = 7;
  let rows = 7;
  let cell = SIZE / cols;

  let stage = 1;
  let score = 0;
  let bestScore = readScore("forest");
  let timeLeft = 45;
  let hearts = 3;
  let hasShield = false;
  let combo = 1;
  let comboTimer = 0;
  let gemGoal = 6;
  let portalAwake = false;

  let player = {
    gx: 0, gy: 0,
    vx: 0, vy: 0,
    fromX: 0, fromY: 0,
    moveT: 1,
    fx: 1, fy: 0,
    invuln: 0,
    dashCd: 0
  };

  let exit = { x: 6, y: 6 };
  let walls = new Set();
  let gems = [];
  let wisps = [];
  let clockItem = null;
  let shieldItem = null;
  let relicItem = null;
  let relicSpawnTimer = 0;
  let autoPath = [];
  let heldDir = null;
  let holdRepeat = 0;

  let particles = [];
  let afterimages = [];
  let popups = [];
  let fireflies = [];
  let shake = 0;
  let hitFlash = 0;

  for (let i = 0; i < 18; i++) {
    fireflies.push({
      x: Math.random() * SIZE,
      y: Math.random() * SIZE,
      vx: (Math.random() - 0.5) * 18,
      vy: -6 - Math.random() * 14,
      r: 1.5 + Math.random() * 2.2,
      ph: Math.random() * Math.PI * 2
    });
  }

  const MASCOT_THEMES = {
    bit: { primary: "#08d9ff", aura: "rgba(8, 217, 255, 0.25)", dashRgb: "8, 217, 255", label: "BIT" },
    glow: { primary: "#ff218c", aura: "rgba(255, 33, 140, 0.25)", dashRgb: "255, 33, 140", label: "GLOW" },
    spark: { primary: "#8cf126", aura: "rgba(140, 241, 38, 0.26)", dashRgb: "140, 241, 38", label: "SPARK" },
    rex: { primary: "#ff9e18", aura: "rgba(255, 158, 24, 0.26)", dashRgb: "255, 158, 24", label: "REX" },
    nova: { primary: "#ffd11a", aura: "rgba(255, 209, 26, 0.28)", dashRgb: "255, 209, 26", label: "NOVA" },
    void: { primary: "#a855f7", aura: "rgba(168, 85, 247, 0.28)", dashRgb: "168, 85, 247", label: "VOID" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  function kOf(x, y) {
    return `${x},${y}`;
  }

  function inBounds(x, y) {
    return x >= 0 && x < cols && y >= 0 && y < rows;
  }

  function burst(px, py, color, count = 12, speed = 110) {
    if (particles.length > 140) particles.splice(0, particles.length - 100);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 28 + Math.random() * speed;
      particles.push({
        x: px, y: py,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.32 + Math.random() * 0.42,
        maxLife: 0.74,
        r: 2 + Math.random() * 2.6,
        color
      });
    }
  }

  function addPopup(gx, gy, text, color = "#8cf126") {
    popups.push({
      x: (gx + 0.5) * cell,
      y: (gy + 0.35) * cell,
      text,
      color,
      life: 0.95
    });
  }

  function bfsReachable(wallSet, sx, sy) {
    const seen = new Set([kOf(sx, sy)]);
    const q = [[sx, sy]];
    let idx = 0;
    while (idx < q.length) {
      const [cx, cy] = q[idx++];
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!inBounds(nx, ny)) continue;
        const k = kOf(nx, ny);
        if (seen.has(k) || wallSet.has(k)) continue;
        seen.add(k);
        q.push([nx, ny]);
      }
    }
    return seen;
  }

  function findPath(sx, sy, tx, ty) {
    if (!inBounds(tx, ty) || walls.has(kOf(tx, ty))) return [];
    const startK = kOf(sx, sy);
    const goalK = kOf(tx, ty);
    if (startK === goalK) return [];

    const prev = new Map([[startK, null]]);
    const q = [[sx, sy]];
    let idx = 0;
    while (idx < q.length) {
      const [cx, cy] = q[idx++];
      if (cx === tx && cy === ty) break;
      for (const [dx, dy] of DIRS) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (!inBounds(nx, ny)) continue;
        const nk = kOf(nx, ny);
        if (prev.has(nk) || walls.has(nk)) continue;
        prev.set(nk, [cx, cy]);
        q.push([nx, ny]);
      }
    }
    if (!prev.has(goalK)) return [];
    const path = [];
    let cur = [tx, ty];
    while (cur && kOf(cur[0], cur[1]) !== startK) {
      path.push(cur);
      cur = prev.get(kOf(cur[0], cur[1]));
    }
    path.reverse();
    return path;
  }

  function setupStage(stageNum) {
    cols = stageNum >= 3 ? 8 : 7;
    rows = cols;
    cell = SIZE / cols;
    exit = { x: cols - 1, y: rows - 1 };
    gemGoal = stageNum >= 5 ? 8 : stageNum >= 3 ? 7 : 6;
    portalAwake = false;
    autoPath = [];
    combo = 1;
    comboTimer = 0;

    player.gx = 0;
    player.gy = 0;
    player.vx = 0;
    player.vy = 0;
    player.fromX = 0;
    player.fromY = 0;
    player.moveT = 1;
    player.fx = 1;
    player.fy = 0;

    walls = new Set();
    gems = [];
    wisps = [];
    clockItem = null;
    shieldItem = null;
    relicItem = null;
    relicSpawnTimer = stageNum >= 2 ? 3.5 : 99;

    const thornTarget = stageNum === 1 ? 4 : Math.min(13, 4 + stageNum * 2);
    const protectedKeys = new Set([
      "0,0", "1,0", "0,1",
      kOf(exit.x, exit.y),
      kOf(exit.x - 1, exit.y),
      kOf(exit.x, exit.y - 1)
    ]);

    for (let attempt = 0; attempt < 80; attempt++) {
      const candidate = new Set();
      let tries = 0;
      while (candidate.size < thornTarget && tries < 200) {
        tries++;
        const tx = Math.floor(Math.random() * cols);
        const ty = Math.floor(Math.random() * rows);
        const tk = kOf(tx, ty);
        if (protectedKeys.has(tk)) continue;
        candidate.add(tk);
      }
      const seen = bfsReachable(candidate, 0, 0);
      if (seen.has(kOf(exit.x, exit.y)) && seen.size >= gemGoal + 6) {
        walls = candidate;
        break;
      }
    }

    const reachable = [...bfsReachable(walls, 0, 0)].filter(
      k => k !== "0,0" && k !== kOf(exit.x, exit.y)
    );
    for (let i = reachable.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [reachable[i], reachable[j]] = [reachable[j], reachable[i]];
    }

    let cursor = 0;
    for (let i = 0; i < gemGoal && cursor < reachable.length; i++, cursor++) {
      const [gx, gy] = reachable[cursor].split(",").map(Number);
      gems.push({ x: gx, y: gy, got: false, phase: Math.random() * Math.PI * 2 });
    }

    if (cursor < reachable.length) {
      const [cx, cy] = reachable[cursor++].split(",").map(Number);
      clockItem = { x: cx, y: cy, got: false };
    }

    if (stageNum >= 2 && !hasShield && cursor < reachable.length) {
      const [sx, sy] = reachable[cursor++].split(",").map(Number);
      shieldItem = { x: sx, y: sy, got: false };
    }

    // Spawn patrolling shadow wisps (stages 2+) away from spawn
    const wispCount = stageNum === 1 ? 0 : stageNum === 2 ? 1 : stageNum <= 4 ? 2 : 3;
    const wispCandidates = reachable.slice(cursor).filter(k => {
      const [wx, wy] = k.split(",").map(Number);
      return wx + wy >= 4;
    });
    const wispCadence = Math.max(0.55, 0.98 - (stageNum - 2) * 0.07);

    for (let i = 0; i < wispCount && i < wispCandidates.length; i++) {
      const [wx, wy] = wispCandidates[i].split(",").map(Number);
      const validNeighbors = DIRS.filter(([dx, dy]) => {
        const nx = wx + dx;
        const ny = wy + dy;
        return inBounds(nx, ny) && !walls.has(kOf(nx, ny));
      });
      const initDir = validNeighbors[0] || [1, 0];
      wisps.push({
        gx: wx, gy: wy,
        vx: wx, vy: wy,
        fromX: wx, fromY: wy,
        moveT: 1,
        dx: initDir[0], dy: initDir[1],
        stepTimer: 0.4 + i * 0.25,
        cadence: wispCadence,
        nextGx: wx + initDir[0],
        nextGy: wy + initDir[1]
      });
    }
  }

  function pickNextWispStep(w) {
    const forwardX = w.gx + w.dx;
    const forwardY = w.gy + w.dy;
    const options = [];
    for (const [dx, dy] of DIRS) {
      const nx = w.gx + dx;
      const ny = w.gy + dy;
      if (!inBounds(nx, ny) || walls.has(kOf(nx, ny))) continue;
      if (nx === exit.x && ny === exit.y) continue;
      options.push([dx, dy, nx, ny]);
    }
    if (!options.length) {
      w.nextGx = w.gx;
      w.nextGy = w.gy;
      return;
    }
    // Prefer continuing straight, else side, else reverse
    if (inBounds(forwardX, forwardY) && !walls.has(kOf(forwardX, forwardY)) && !(forwardX === exit.x && forwardY === exit.y) && Math.random() < 0.72) {
      w.nextGx = forwardX;
      w.nextGy = forwardY;
      return;
    }
    const nonReverse = options.filter(([dx, dy]) => !(dx === -w.dx && dy === -w.dy));
    const pool = nonReverse.length ? nonReverse : options;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    w.dx = pick[0];
    w.dy = pick[1];
    w.nextGx = pick[2];
    w.nextGy = pick[3];
  }

  function updateHUD() {
    const got = gems.filter(g => g.got).length;
    stEl.textContent = stage;
    gmEl.textContent = `${got}/${gemGoal}`;
    hpEl.textContent = `${"♥".repeat(Math.max(0, hearts))}${"♡".repeat(Math.max(0, 3 - hearts))}${hasShield ? "🛡" : ""}`;
    cmEl.textContent = `x${combo}`;
    tmEl.textContent = Math.max(0, Math.ceil(timeLeft));
    tmEl.style.color = timeLeft <= 10 ? "#ff218c" : "";
    scEl.textContent = score;
    if (score > bestScore) {
      bestScore = score;
      bsEl.textContent = bestScore;
      save(bestScore);
    }

    if (player.dashCd > 0) {
      dashBtn.textContent = `⚡ DASH ${player.dashCd.toFixed(1)}s`;
      dashBtn.disabled = true;
    } else {
      dashBtn.textContent = "⚡ DASH READY (SPACE)";
      dashBtn.disabled = false;
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function takeDamage(sourceX, sourceY, reason = "WISP HIT!") {
    if (player.invuln > 0 || !run) return;
    autoPath = [];
    combo = 1;
    comboTimer = 0;

    if (hasShield) {
      hasShield = false;
      player.invuln = 1.25;
      shake = 7;
      sfx("powerup");
      burst((sourceX + 0.5) * cell, (sourceY + 0.5) * cell, "#08d9ff", 18, 140);
      addPopup(player.gx, player.gy, "SHIELD SAVED!", "#08d9ff");
      updateHUD();
      return;
    }

    hearts--;
    player.invuln = 1.25;
    shake = 10;
    hitFlash = 0.25;
    sfx("hit");
    burst((player.gx + 0.5) * cell, (player.gy + 0.5) * cell, "#ff218c", 18, 130);
    addPopup(player.gx, player.gy, `${reason} -1♥`, "#ff218c");
    updateHUD();

    if (hearts <= 0) {
      finish("OUT OF HEARTS!");
    }
  }

  function handleTilePickups(nx, ny) {
    const gem = gems.find(g => g.x === nx && g.y === ny && !g.got);
    if (gem) {
      gem.got = true;
      if (comboTimer > 0) {
        combo = Math.min(4, combo + 1);
      } else {
        combo = 1;
      }
      comboTimer = COMBO_WINDOW;
      const pts = 150 * combo;
      score += pts;
      sfx(combo >= 3 ? "powerup" : "coin");
      burst((nx + 0.5) * cell, (ny + 0.5) * cell, combo >= 3 ? "#ffd11a" : "#8cf126", 14, 120);
      addPopup(nx, ny, combo > 1 ? `+${pts} x${combo}!` : `+${pts} GEM`, combo > 1 ? "#ffd11a" : "#8cf126");
    } else if (clockItem && !clockItem.got && clockItem.x === nx && clockItem.y === ny) {
      clockItem.got = true;
      timeLeft = Math.min(60, timeLeft + 7);
      score += 100;
      sfx("powerup");
      burst((nx + 0.5) * cell, (ny + 0.5) * cell, "#ffd11a", 14, 110);
      addPopup(nx, ny, "+7s TIME!", "#ffd11a");
    } else if (shieldItem && !shieldItem.got && shieldItem.x === nx && shieldItem.y === ny) {
      shieldItem.got = true;
      hasShield = true;
      score += 120;
      sfx("powerup");
      burst((nx + 0.5) * cell, (ny + 0.5) * cell, "#08d9ff", 16, 125);
      addPopup(nx, ny, "SHIELD ON!", "#08d9ff");
    } else if (relicItem && relicItem.x === nx && relicItem.y === ny) {
      relicItem = null;
      score += 350;
      sfx("clear");
      burst((nx + 0.5) * cell, (ny + 0.5) * cell, "#ffd11a", 22, 145);
      addPopup(nx, ny, "+350 RELIC!", "#ffd11a");
    } else {
      sfx("step");
    }

    const got = gems.filter(g => g.got).length;
    if (got === gemGoal && !portalAwake) {
      portalAwake = true;
      shake = 6;
      sfx("powerup");
      burst((exit.x + 0.5) * cell, (exit.y + 0.5) * cell, "#c46cff", 24, 150);
      addPopup(exit.x, exit.y, "PORTAL OPEN!", "#08d9ff");
    }

    if (portalAwake && nx === exit.x && ny === exit.y) {
      const timeBonus = Math.ceil(timeLeft) * 10;
      const stageBonus = 300 + stage * 75;
      score += stageBonus + timeBonus;
      stage++;
      timeLeft = Math.min(60, timeLeft + 14);
      if (stage % 2 === 1 && hearts < 3) {
        hearts++;
        addPopup(0, 0, `STAGE ${stage}! +1♥`, "#8cf126");
      } else {
        addPopup(0, 0, `STAGE ${stage}! +${stageBonus + timeBonus}`, "#08d9ff");
      }
      sfx("clear");
      shake = 8;
      setupStage(stage);
      burst(cell * 0.5, cell * 0.5, "#8cf126", 20, 130);
    }

    // Check wisp collision on arrival
    if (wisps.some(w => w.gx === player.gx && w.gy === player.gy)) {
      takeDamage(player.gx, player.gy, "WISP!");
    }

    updateHUD();
  }

  function stepMove(dx, dy, fromAuto = false) {
    if (!run || paused) return false;
    if (!fromAuto) autoPath = [];
    player.fx = dx;
    player.fy = dy;

    const nx = player.gx + dx;
    const ny = player.gy + dy;
    if (!inBounds(nx, ny)) return false;

    if (walls.has(kOf(nx, ny))) {
      sfx("hit");
      shake = 4;
      addPopup(nx, ny, "THORN!", "#ff218c");
      burst((nx + 0.5) * cell, (ny + 0.5) * cell, "#ff218c", 8, 80);
      return false;
    }

    player.fromX = player.vx;
    player.fromY = player.vy;
    player.gx = nx;
    player.gy = ny;
    player.moveT = 0;

    handleTilePickups(nx, ny);
    return true;
  }

  function triggerDash() {
    if (!run || paused) return;
    if (player.dashCd > 0) {
      addPopup(player.gx, player.gy, "COOLDOWN", "#a6a8c0");
      return;
    }

    const dx = player.fx;
    const dy = player.fy;
    let tx = player.gx + dx * 2;
    let ty = player.gy + dy * 2;

    if (!inBounds(tx, ty) || walls.has(kOf(tx, ty))) {
      tx = player.gx + dx;
      ty = player.gy + dy;
    }
    if (!inBounds(tx, ty) || walls.has(kOf(tx, ty))) {
      sfx("hit");
      addPopup(player.gx, player.gy, "BLOCKED!", "#ff218c");
      return;
    }

    autoPath = [];
    player.dashCd = DASH_CD;
    player.invuln = Math.max(player.invuln, 0.35);

    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    const steps = Math.max(Math.abs(tx - player.gx), Math.abs(ty - player.gy));
    for (let i = 0; i <= steps; i++) {
      afterimages.push({
        x: player.gx + (tx - player.gx) * (i / Math.max(1, steps)),
        y: player.gy + (ty - player.gy) * (i / Math.max(1, steps)),
        life: 0.34 - i * 0.06,
        rgb: theme.dashRgb
      });
    }

    player.fromX = player.vx;
    player.fromY = player.vy;
    player.gx = tx;
    player.gy = ty;
    player.moveT = 0;

    sfx("dash");
    burst((tx + 0.5) * cell, (ty + 0.5) * cell, theme.primary, 16, 140);
    addPopup(tx, ty, "BLINK!", theme.primary);
    handleTilePickups(tx, ty);
  }

  function start() {
    stage = 1;
    score = 0;
    timeLeft = 45;
    hearts = 3;
    hasShield = false;
    player.invuln = 0;
    player.dashCd = 0;
    particles = [];
    afterimages = [];
    popups = [];
    heldDir = null;
    paused = false;
    run = true;

    setupStage(1);
    overlay.classList.add("hidden");
    sfx("powerup");
    updateHUD();
  }

  function finish(reason = "TIME'S UP!") {
    if (!run) return;
    run = false;
    paused = false;
    heldDir = null;
    autoPath = [];
    sfx("gameover");

    const isRecord = save(score);
    if (isRecord) bestScore = score;
    const got = gems.filter(g => g.got).length;

    overlay.classList.remove("hidden");
    overlay.innerHTML = `
      <div class="forest-character big">${stage > 1 ? "✦" : "✕"}</div>
      <div class="pixel-title small-title">${isRecord ? "NEW RECORD!" : reason}</div>
      <div class="final-score">${score}</div>
      <div class="message-sub">STAGE ${stage} REACHED · ${got}/${gemGoal} GEMS</div>
      <button class="action-btn" id="fagain">PLAY AGAIN</button>
    `;
    document.getElementById("fagain").onclick = start;
    updateHUD();
  }

  function updateGame(dt) {
    globalTime += dt;
    if (shake > 0) shake = Math.max(0, shake - dt * 28);
    if (hitFlash > 0) hitFlash = Math.max(0, hitFlash - dt);

    for (const f of fireflies) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.ph += dt * 3;
      if (f.y < -6) f.y = SIZE + 6;
      if (f.x < -6) f.x = SIZE + 6;
      if (f.x > SIZE + 6) f.x = -6;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dt;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].y -= dt * 34;
      popups[i].life -= dt;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }

    if (!run || paused) return;

    // Smooth player tile interpolation
    if (player.moveT < 1) {
      player.moveT = Math.min(1, player.moveT + dt * 11);
      const ease = 1 - Math.pow(1 - player.moveT, 2);
      player.vx = player.fromX + (player.gx - player.fromX) * ease;
      player.vy = player.fromY + (player.gy - player.fromY) * ease;
    } else {
      player.vx = player.gx;
      player.vy = player.gy;
    }

    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);

    const prevDash = player.dashCd;
    if (player.dashCd > 0) {
      player.dashCd = Math.max(0, player.dashCd - dt);
      if (prevDash > 0 && player.dashCd === 0) updateHUD();
    }

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        comboTimer = 0;
        if (combo !== 1) {
          combo = 1;
          updateHUD();
        }
      }
    }

    // Held key smooth stepping
    if (heldDir) {
      holdRepeat -= dt;
      if (holdRepeat <= 0) {
        holdRepeat = 0.145;
        stepMove(heldDir[0], heldDir[1]);
      }
    } else if (autoPath.length && player.moveT >= 0.88) {
      const [nx, ny] = autoPath.shift();
      stepMove(nx - player.gx, ny - player.gy, true);
    }

    // Golden Relic spawn & countdown (stage 2+)
    if (stage >= 2 && !relicItem) {
      relicSpawnTimer -= dt;
      if (relicSpawnTimer <= 0) {
        const open = [...bfsReachable(walls, player.gx, player.gy)].filter(k => {
          const [rx, ry] = k.split(",").map(Number);
          return (rx !== player.gx || ry !== player.gy)
            && (rx !== exit.x || ry !== exit.y)
            && !gems.some(g => !g.got && g.x === rx && g.y === ry);
        });
        if (open.length) {
          const [rx, ry] = open[Math.floor(Math.random() * open.length)].split(",").map(Number);
          relicItem = { x: rx, y: ry, life: 9.0, maxLife: 9.0 };
        }
        relicSpawnTimer = 11 + Math.random() * 4;
      }
    } else if (relicItem) {
      relicItem.life -= dt;
      if (relicItem.life <= 0) relicItem = null;
    }

    // Update patrolling wisps
    for (const w of wisps) {
      if (w.moveT < 1) {
        w.moveT = Math.min(1, w.moveT + dt * 6);
        w.vx = w.fromX + (w.gx - w.fromX) * w.moveT;
        w.vy = w.fromY + (w.gy - w.fromY) * w.moveT;
      }
      w.stepTimer -= dt;
      if (w.stepTimer <= 0) {
        w.stepTimer = w.cadence;
        if (typeof w.nextGx !== "number") pickNextWispStep(w);
        w.fromX = w.gx;
        w.fromY = w.gy;
        w.gx = w.nextGx;
        w.gy = w.nextGy;
        w.moveT = 0;
        pickNextWispStep(w);

        if (w.gx === player.gx && w.gy === player.gy) {
          takeDamage(w.gx, w.gy, "WISP!");
        }
      }
    }

    // Countdown timer
    const prevSec = Math.ceil(timeLeft);
    timeLeft -= dt;
    if (Math.ceil(timeLeft) !== prevSec) {
      updateHUD();
    }
    if (timeLeft <= 0) {
      timeLeft = 0;
      finish("TIME'S UP!");
    }
  }

  function drawGame() {
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // Deep forest floor backdrop
    const bgGrad = ctx.createRadialGradient(SIZE * 0.5, SIZE * 0.45, 20, SIZE * 0.5, SIZE * 0.5, SIZE * 0.72);
    bgGrad.addColorStop(0, "#123426");
    bgGrad.addColorStop(0.65, "#0a1c1d");
    bgGrad.addColorStop(1, "#050b18");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Draw forest tile grid
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = x * cell;
        const py = y * cell;
        const k = kOf(x, y);
        const isWall = walls.has(k);
        const checker = (x + y) % 2 === 0;

        if (isWall) {
          ctx.fillStyle = "#190e2c";
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
          ctx.strokeStyle = "#562573";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px + 2.5, py + 2.5, cell - 5, cell - 5);

          // Glowing bramble thorn cross-spikes
          const cx = px + cell / 2;
          const cy = py + cell / 2;
          const r = cell * 0.28;
          ctx.strokeStyle = "#ff218c";
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
          ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
          ctx.moveTo(cx, cy - r * 1.15); ctx.lineTo(cx, cy + r * 1.15);
          ctx.moveTo(cx - r * 1.15, cy); ctx.lineTo(cx + r * 1.15, cy);
          ctx.stroke();

          ctx.fillStyle = "#ff5ca8";
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.08, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = checker ? "#0e261f" : "#0b1f1c";
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
          ctx.strokeStyle = "#1b3d30";
          ctx.lineWidth = 1;
          ctx.strokeRect(px + 2.5, py + 2.5, cell - 5, cell - 5);

          // Subtle grass tufts
          ctx.fillStyle = "#1c4a35";
          ctx.fillRect(px + cell * 0.2, py + cell * 0.72, 2, 5);
          ctx.fillRect(px + cell * 0.75, py + cell * 0.24, 2, 4);
        }
      }
    }

    // Auto-path breadcrumbs
    if (autoPath.length) {
      ctx.fillStyle = "rgba(8, 217, 255, 0.45)";
      for (const [ax, ay] of autoPath) {
        ctx.beginPath();
        ctx.arc((ax + 0.5) * cell, (ay + 0.5) * cell, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Ancient Exit Portal
    {
      const ex = (exit.x + 0.5) * cell;
      const ey = (exit.y + 0.5) * cell;
      const pr = cell * 0.34;
      ctx.save();
      ctx.translate(ex, ey);
      if (portalAwake) {
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, pr * 1.45);
        g.addColorStop(0, "rgba(196, 108, 255, 0.85)");
        g.addColorStop(0.55, "rgba(8, 217, 255, 0.35)");
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, pr * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(globalTime * 2.8);
        ctx.strokeStyle = "#08d9ff";
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, pr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.rotate(-globalTime * 4.5);
        ctx.strokeStyle = "#c46cff";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-pr * 0.52, -pr * 0.52, pr * 1.04, pr * 1.04);
      } else {
        ctx.strokeStyle = "#5c3485";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, pr * 0.85, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#8d63b8";
        ctx.font = `bold ${Math.round(cell * 0.2)}px "DM Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const left = gemGoal - gems.filter(g => g.got).length;
        ctx.fillText(`${left}`, 0, 1);
      }
      ctx.restore();
    }

    // Hourglass Pickup
    if (clockItem && !clockItem.got) {
      const cx = (clockItem.x + 0.5) * cell;
      const cy = (clockItem.y + 0.5) * cell + Math.sin(globalTime * 4) * 2.5;
      const s = cell * 0.2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "rgba(255, 209, 26, 0.22)";
      ctx.beginPath();
      ctx.arc(0, 0, s * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffd11a";
      ctx.fillStyle = "#ffd11a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-s * 0.75, -s); ctx.lineTo(s * 0.75, -s); ctx.lineTo(0, 0); ctx.closePath();
      ctx.moveTo(-s * 0.75, s); ctx.lineTo(s * 0.75, s); ctx.lineTo(0, 0); ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Spirit Shield Pickup
    if (shieldItem && !shieldItem.got) {
      const sx = (shieldItem.x + 0.5) * cell;
      const sy = (shieldItem.y + 0.5) * cell + Math.sin(globalTime * 4.2 + 1) * 2.5;
      const r = cell * 0.22;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = "rgba(8, 217, 255, 0.2)";
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#08d9ff";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.9, -r * 0.45);
      ctx.lineTo(r * 0.7, r * 0.55);
      ctx.lineTo(0, r * 1.05);
      ctx.lineTo(-r * 0.7, r * 0.55);
      ctx.lineTo(-r * 0.9, -r * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Golden Relic Bonus
    if (relicItem) {
      const rx = (relicItem.x + 0.5) * cell;
      const ry = (relicItem.y + 0.5) * cell + Math.sin(globalTime * 5) * 3;
      const r = cell * 0.24;
      ctx.save();
      ctx.translate(rx, ry);
      // Countdown ring
      ctx.strokeStyle = "#ffd11a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (relicItem.life / relicItem.maxLife));
      ctx.stroke();
      // Star shape
      ctx.fillStyle = "#ffd11a";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? r : r * 0.45;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Emerald Gems
    for (const gem of gems) {
      if (gem.got) continue;
      const gx = (gem.x + 0.5) * cell;
      const gy = (gem.y + 0.5) * cell + Math.sin(globalTime * 3.8 + gem.phase) * 2.5;
      const r = cell * 0.25;

      const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, r * 1.7);
      glow.addColorStop(0, "rgba(140, 241, 38, 0.36)");
      glow.addColorStop(1, "transparent");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, r * 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(gx, gy);
      ctx.fillStyle = "#8cf126";
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.78, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.78, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#e6ffbf";
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.65);
      ctx.lineTo(r * 0.38, 0);
      ctx.lineTo(0, r * 0.25);
      ctx.lineTo(-r * 0.38, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Dash Afterimages
    for (const a of afterimages) {
      const alpha = Math.max(0, a.life / 0.34) * 0.45;
      ctx.fillStyle = `rgba(${a.rgb || "8, 217, 255"}, ${alpha})`;
      ctx.beginPath();
      ctx.arc((a.x + 0.5) * cell, (a.y + 0.5) * cell, cell * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Patrolling Shadow Wisps
    for (const w of wisps) {
      const wx = (w.vx + 0.5) * cell;
      const wy = (w.vy + 0.5) * cell;
      const r = cell * 0.25;

      // Telegraph next tile
      if (typeof w.nextGx === "number" && (w.nextGx !== w.gx || w.nextGy !== w.gy)) {
        ctx.strokeStyle = "rgba(255, 158, 24, 0.42)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc((w.nextGx + 0.5) * cell, (w.nextGy + 0.5) * cell, cell * 0.14, 0, Math.PI * 2);
        ctx.stroke();
      }

      const wg = ctx.createRadialGradient(wx, wy, 2, wx, wy, r * 1.7);
      wg.addColorStop(0, "rgba(255, 33, 140, 0.55)");
      wg.addColorStop(1, "transparent");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(wx, wy, r * 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ff218c";
      ctx.beginPath();
      ctx.arc(wx, wy + Math.sin(globalTime * 6) * 2, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(wx - r * 0.42, wy - 2, 4, 4);
      ctx.fillRect(wx + r * 0.16, wy - 2, 4, 4);
    }

    // Active Mascot Player Sprite + Lantern Aura
    {
      const buddy = getActiveBuddy();
      const theme = MASCOT_THEMES[buddy];
      const px = (player.vx + 0.5) * cell;
      const py = (player.vy + 0.5) * cell;
      const blinkSkip = player.invuln > 0 && Math.floor(globalTime * 16) % 2 === 0;

      // Soft lantern illumination tinted to chosen mascot
      const lantern = ctx.createRadialGradient(px, py, 4, px, py, cell * 1.38);
      lantern.addColorStop(0, theme.aura);
      lantern.addColorStop(1, "transparent");
      ctx.fillStyle = lantern;
      ctx.beginPath();
      ctx.arc(px, py, cell * 1.38, 0, Math.PI * 2);
      ctx.fill();

      if (!blinkSkip) {
        const s = cell * 0.27;
        const bob = Math.sin(globalTime * 7) * 1.4;
        const ox = player.fx * 2.2;
        const oy = player.fy * 1.4;

        if (hasShield) {
          ctx.strokeStyle = "#08d9ff";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(px, py, s * 1.52, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.save();
        const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
        const evoScale = [0.84, 1.0, 1.08, 1.15, 1.24][evoLv - 1] || 1;
        window.DHOL_CREW?.drawEvolutionFx?.(ctx, px, py + bob, evoLv, theme.trail || "#08d9ff", globalTime * 1000, s * 1.1);
        ctx.translate(px, py + bob);
        ctx.scale(evoScale, evoScale);

        if (buddy === "glow") {
          // GLOW: Neon pink phantom ghost
          ctx.fillStyle = "#ff218c";
          ctx.beginPath();
          ctx.arc(0, -s * 0.18, s * 0.9, Math.PI, 0);
          ctx.lineTo(s * 0.9, s * 0.78);
          ctx.lineTo(s * 0.45, s * 0.48);
          ctx.lineTo(0, s * 0.82);
          ctx.lineTo(-s * 0.45, s * 0.48);
          ctx.lineTo(-s * 0.9, s * 0.78);
          ctx.closePath();
          ctx.fill();

          // Wispy side puffs
          ctx.fillStyle = "#ff78b8";
          ctx.beginPath();
          ctx.arc(-s * 0.95, s * 0.1, s * 0.2, 0, Math.PI * 2);
          ctx.arc(s * 0.95, s * 0.1, s * 0.2, 0, Math.PI * 2);
          ctx.fill();

          // White ghost eyes + pupils
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(-s * 0.34, -s * 0.18, s * 0.24, 0, Math.PI * 2);
          ctx.arc(s * 0.34, -s * 0.18, s * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#0a0e29";
          ctx.beginPath();
          ctx.arc(-s * 0.34 + ox * 0.55, -s * 0.18 + oy * 0.55, s * 0.11, 0, Math.PI * 2);
          ctx.arc(s * 0.34 + ox * 0.55, -s * 0.18 + oy * 0.55, s * 0.11, 0, Math.PI * 2);
          ctx.fill();
        } else if (buddy === "spark") {
          // SPARK: Electric lime imp with lightning bolt horns
          ctx.fillStyle = "#ffd11a";
          ctx.beginPath();
          ctx.moveTo(-s * 0.55, -s * 0.72); ctx.lineTo(-s * 0.88, -s * 1.32); ctx.lineTo(-s * 0.25, -s * 0.9);
          ctx.moveTo(s * 0.55, -s * 0.72); ctx.lineTo(s * 0.88, -s * 1.32); ctx.lineTo(s * 0.25, -s * 0.9);
          ctx.fill();

          // Body core
          ctx.fillStyle = "#0a1408";
          ctx.strokeStyle = "#8cf126";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-s * 0.65, s * 0.12, s * 1.3, s * 0.78, 4);
          ctx.fill();
          ctx.stroke();

          // Core lightning spark
          ctx.fillStyle = "#ffd11a";
          ctx.fillRect(-2, s * 0.34, 4, s * 0.35);

          // Lime head
          ctx.fillStyle = "#8cf126";
          ctx.beginPath();
          ctx.roundRect(-s * 0.85, -s * 0.82, s * 1.7, s * 0.98, 6);
          ctx.fill();

          // Eyes
          ctx.fillStyle = "#0a1408";
          ctx.beginPath();
          ctx.arc(-s * 0.32 + ox * 0.45, -s * 0.36 + oy * 0.45, s * 0.17, 0, Math.PI * 2);
          ctx.arc(s * 0.32 + ox * 0.45, -s * 0.36 + oy * 0.45, s * 0.17, 0, Math.PI * 2);
          ctx.fill();
        } else if (buddy === "rex") {
          // REX: Turbo orange dino with yellow spikes & cyan goggles
          const faceRight = player.fx >= 0;
          const dirSign = faceRight ? 1 : -1;

          // Back spikes
          ctx.fillStyle = "#ffd11a";
          for (let i = 0; i < 3; i++) {
            const sy = -s * 0.72 + i * s * 0.35;
            ctx.beginPath();
            ctx.moveTo(-dirSign * s * 0.68, sy);
            ctx.lineTo(-dirSign * s * 1.05, sy + s * 0.14);
            ctx.lineTo(-dirSign * s * 0.68, sy + s * 0.28);
            ctx.fill();
          }

          // Dino body + checkered scarf
          ctx.fillStyle = "#0a0e29";
          ctx.strokeStyle = "#ff9e18";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-s * 0.65, s * 0.15, s * 1.3, s * 0.75, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-s * 0.5, s * 0.18, s * 0.32, 3);
          ctx.fillRect(s * 0.15, s * 0.18, s * 0.32, 3);

          // Head & snout
          ctx.fillStyle = "#ff9e18";
          ctx.beginPath();
          ctx.roundRect(-s * 0.72, -s * 0.86, s * 1.44, s * 1.04, 6);
          ctx.fill();
          ctx.fillRect(dirSign > 0 ? s * 0.3 : -s * 1.04, -s * 0.28, s * 0.74, s * 0.44);

          // Cyan racing goggles
          ctx.fillStyle = "#12163a";
          ctx.strokeStyle = "#08d9ff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-s * 0.76, -s * 0.66, s * 1.52, s * 0.42, 4);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "#ffd11a";
          ctx.fillRect(-s * 0.36 + ox * 0.4, -s * 0.54 + oy * 0.35, 4, 4);
          ctx.fillRect(s * 0.16 + ox * 0.4, -s * 0.54 + oy * 0.35, 4, 4);
        } else if (buddy === "nova") {
          // NOVA: Gold Star Fox with twin fox ears & star visor
          ctx.fillStyle = "#ffd11a";
          ctx.beginPath();
          ctx.moveTo(-s * 0.68, -s * 0.68); ctx.lineTo(-s * 0.9, -s * 1.32); ctx.lineTo(-s * 0.22, -s * 0.86);
          ctx.moveTo(s * 0.68, -s * 0.68); ctx.lineTo(s * 0.9, -s * 1.32); ctx.lineTo(s * 0.22, -s * 0.86);
          ctx.fill();

          ctx.fillStyle = "#161233";
          ctx.strokeStyle = "#ffd11a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-s * 0.65, s * 0.12, s * 1.3, s * 0.78, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#08d9ff";
          ctx.fillRect(-3, s * 0.34, 6, s * 0.32);

          ctx.fillStyle = "#ffd11a";
          ctx.beginPath();
          ctx.roundRect(-s * 0.84, -s * 0.84, s * 1.68, s * 1.0, 6);
          ctx.fill();

          ctx.fillStyle = "#0c102e";
          ctx.fillRect(-s * 0.68, -s * 0.56, s * 1.36, s * 0.44);
          ctx.fillStyle = "#08d9ff";
          ctx.fillRect(-s * 0.36 + ox * 0.4, -s * 0.42 + oy * 0.35, 4, 4);
          ctx.fillRect(s * 0.16 + ox * 0.4, -s * 0.42 + oy * 0.35, 4, 4);
        } else if (buddy === "void") {
          // VOID: Abyssal Violet Wyrm with curved horns & crimson eyes
          ctx.fillStyle = "#d8b4fe";
          ctx.beginPath();
          ctx.moveTo(-s * 0.58, -s * 0.72); ctx.lineTo(-s * 0.98, -s * 1.34); ctx.lineTo(-s * 0.18, -s * 0.88);
          ctx.moveTo(s * 0.58, -s * 0.72); ctx.lineTo(s * 0.98, -s * 1.34); ctx.lineTo(s * 0.18, -s * 0.88);
          ctx.fill();

          ctx.fillStyle = "#0f0826";
          ctx.strokeStyle = "#a855f7";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-s * 0.65, s * 0.12, s * 1.3, s * 0.78, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ff218c";
          ctx.beginPath();
          ctx.arc(0, s * 0.5, s * 0.18, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#a855f7";
          ctx.beginPath();
          ctx.roundRect(-s * 0.84, -s * 0.84, s * 1.68, s * 1.0, 7);
          ctx.fill();

          ctx.fillStyle = "#0b061a";
          ctx.fillRect(-s * 0.66, -s * 0.54, s * 1.32, s * 0.44);
          ctx.fillStyle = "#ff218c";
          ctx.beginPath();
          ctx.arc(-s * 0.28 + ox * 0.4, -s * 0.32 + oy * 0.35, s * 0.15, 0, Math.PI * 2);
          ctx.arc(s * 0.28 + ox * 0.4, -s * 0.32 + oy * 0.35, s * 0.15, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // BIT: Cyan retro arcade robot
          // Antenna
          ctx.strokeStyle = "#08d9ff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.85);
          ctx.lineTo(0, -s * 1.24);
          ctx.stroke();
          ctx.fillStyle = "#ffd11a";
          ctx.beginPath();
          ctx.arc(0, -s * 1.28, s * 0.16, 0, Math.PI * 2);
          ctx.fill();

          // Bot torso
          ctx.fillStyle = "#0c1336";
          ctx.strokeStyle = "#08d9ff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-s * 0.65, s * 0.12, s * 1.3, s * 0.78, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ff218c";
          ctx.fillRect(-3, s * 0.4, 6, 4);

          // Bot head
          ctx.fillStyle = "#08d9ff";
          ctx.beginPath();
          ctx.roundRect(-s * 0.86, -s * 0.86, s * 1.72, s * 1.0, 5);
          ctx.fill();

          // Dark visor & glowing cyan eyes
          ctx.fillStyle = "#090f2b";
          ctx.beginPath();
          ctx.roundRect(-s * 0.66, -s * 0.66, s * 1.32, s * 0.6, 3);
          ctx.fill();

          ctx.fillStyle = "#08d9ff";
          ctx.fillRect(-s * 0.4 + ox * 0.45, -s * 0.46 + oy * 0.4, 4, 5);
          ctx.fillRect(s * 0.16 + ox * 0.45, -s * 0.46 + oy * 0.4, 4, 5);
        }

        ctx.restore();
      }
    }

    // Fireflies
    for (const f of fireflies) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(f.ph));
      ctx.fillStyle = `rgba(140, 241, 38, ${alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r * 0.5, p.y - p.r * 0.5, p.r, p.r);
    }
    ctx.globalAlpha = 1;

    // Floating Score / Status Popups
    ctx.font = `bold 10px "Press Start 2P", monospace`;
    ctx.textAlign = "center";
    for (const pop of popups) {
      ctx.globalAlpha = Math.min(1, pop.life * 1.6);
      ctx.fillStyle = "#050918";
      ctx.fillText(pop.text, pop.x + 1.5, pop.y + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    // Combo meter bar along bottom edge when active
    if (run && comboTimer > 0 && combo > 1) {
      const ratio = comboTimer / COMBO_WINDOW;
      ctx.fillStyle = "rgba(255, 209, 26, 0.22)";
      ctx.fillRect(0, SIZE - 5, SIZE, 5);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(0, SIZE - 5, SIZE * ratio, 5);
    }

    if (hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 33, 140, ${hitFlash * 0.7})`;
      ctx.fillRect(0, 0, SIZE, SIZE);
    }

    if (paused && run) {
      ctx.fillStyle = "rgba(5, 8, 28, 0.74)";
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = "#ffd11a";
      ctx.font = `20px "Press Start 2P", monospace`;
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", SIZE / 2, SIZE / 2 - 6);
      ctx.fillStyle = "#08d9ff";
      ctx.font = `10px "DM Mono", monospace`;
      ctx.fillText("PRESS P TO RESUME", SIZE / 2, SIZE / 2 + 22);
    }

    ctx.restore();
  }

  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - (lastTs || ts)) / 1000));
    lastTs = ts;
    updateGame(dt);
    drawGame();
    raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (!run) return;
    paused = !paused;
    sfx("pop");
    updateHUD();
  }

  const dirFromKey = k => ({
    arrowup: [0, -1], w: [0, -1],
    arrowdown: [0, 1], s: [0, 1],
    arrowleft: [-1, 0], a: [-1, 0],
    arrowright: [1, 0], d: [1, 0]
  }[k]);

  const onKeyDown = e => {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    if (k === "p") {
      e.preventDefault();
      togglePause();
      return;
    }
    if (k === " " || k === "shift") {
      e.preventDefault();
      if (!run) start();
      else triggerDash();
      return;
    }
    if (k === "enter" && !run) {
      e.preventDefault();
      start();
      return;
    }
    const dir = dirFromKey(k);
    if (dir) {
      e.preventDefault();
      if (!run) {
        start();
        return;
      }
      if (!e.repeat) {
        stepMove(dir[0], dir[1]);
        heldDir = dir;
        holdRepeat = 0.22;
      }
    }
  };

  const onKeyUp = e => {
    const dir = dirFromKey(e.key.toLowerCase());
    if (dir && heldDir && dir[0] === heldDir[0] && dir[1] === heldDir[1]) {
      heldDir = null;
    }
  };

  canvas.addEventListener("pointerdown", e => {
    if (!run) {
      start();
      return;
    }
    if (paused) return;
    const rect = canvas.getBoundingClientRect();
    const cx = Math.floor(((e.clientX - rect.left) / rect.width) * cols);
    const cy = Math.floor(((e.clientY - rect.top) / rect.height) * rows);
    if (!inBounds(cx, cy)) return;

    const dx = cx - player.gx;
    const dy = cy - player.gy;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      stepMove(dx, dy);
    } else {
      const p = findPath(player.gx, player.gy, cx, cy);
      if (p.length) {
        autoPath = p;
        const [nx, ny] = autoPath.shift();
        stepMove(nx - player.gx, ny - player.gy, true);
      } else {
        sfx("hit");
        addPopup(cx, cy, "BLOCKED!", "#ff218c");
      }
    }
  });

  document.getElementById("fstart").onclick = start;
  dashBtn.onclick = () => {
    dashBtn.blur();
    if (!run) start();
    else triggerDash();
  };
  pauseBtn.onclick = () => {
    pauseBtn.blur();
    togglePause();
  };

  document.querySelectorAll(".forest-touch-bar button").forEach(btn => {
    btn.onclick = () => {
      btn.blur();
      const mv = btn.dataset.move;
      if (!run) {
        start();
        return;
      }
      if (mv === "dash") {
        triggerDash();
        return;
      }
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[mv];
      if (d) stepMove(d[0], d[1]);
    };
  });

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  setupStage(1);
  updateHUD();
  raf = requestAnimationFrame(loop);

  return () => {
    run = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
  };
}
