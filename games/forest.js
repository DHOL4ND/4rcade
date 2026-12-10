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
  ctx.imageSmoothingEnabled = false;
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
    void: { primary: "#a855f7", aura: "rgba(168, 85, 247, 0.28)", dashRgb: "168, 85, 247", label: "VOID" },
    panda: { primary: "#22c55e", aura: "rgba(34, 197, 94, 0.28)", dashRgb: "34, 197, 94", label: "PANDA" },
    werewolf: { primary: "#ef4444", aura: "rgba(239, 68, 68, 0.28)", dashRgb: "239, 68, 68", label: "WEREWOLF" },
    rabbit: { primary: "#f472b6", aura: "rgba(244, 114, 182, 0.28)", dashRgb: "244, 114, 182", label: "RABBIT" },
    skull: { primary: "#2dd4bf", aura: "rgba(45, 212, 191, 0.30)", dashRgb: "45, 212, 191", label: "SKULL" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  function pxRing(cx, cy, r, col, px = 2, dashed = false, rot = 0) {
    if (window.DHOL_CREW?.drawPixelRing) {
      window.DHOL_CREW.drawPixelRing(ctx, cx, cy, r, col, px, dashed, rot);
      return;
    }
    const seg = Math.max(12, Math.round(r * 0.9));
    ctx.fillStyle = col;
    for (let i = 0; i < seg; i++) {
      if (dashed && i % 2 === 1) continue;
      const a = rot + (i * Math.PI * 2) / seg;
      ctx.fillRect(Math.round(cx + Math.cos(a) * r - px / 2), Math.round(cy + Math.sin(a) * r - px / 2), px, px);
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
    ctx.imageSmoothingEnabled = false;
    if (shake > 0) {
      ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));
    }

    // Banded 16-bit pixel forest floor backdrop
    ctx.fillStyle = "#050b18";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.fillStyle = "#0a1c1d";
    ctx.fillRect(24, 24, SIZE - 48, SIZE - 48);
    ctx.fillStyle = "#102b22";
    ctx.fillRect(68, 64, SIZE - 136, SIZE - 136);

    // Draw 16-bit forest tile grid
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const px = Math.round(x * cell);
        const py = Math.round(y * cell);
        const cw = Math.round(cell);
        const k = kOf(x, y);
        const isWall = walls.has(k);
        const checker = (x + y) % 2 === 0;

        if (isWall) {
          // Stepped pixel bramble block
          ctx.fillStyle = "#140924";
          ctx.fillRect(px + 2, py + 2, cw - 4, cw - 4);
          ctx.fillStyle = "#2b1245";
          ctx.fillRect(px + 4, py + 4, cw - 8, cw - 8);
          ctx.fillStyle = "#562573";
          ctx.fillRect(px + 2, py + 2, cw - 4, 2);
          ctx.fillRect(px + 2, py + cw - 4, cw - 4, 2);
          ctx.fillRect(px + 2, py + 2, 2, cw - 4);
          ctx.fillRect(px + cw - 4, py + 2, 2, cw - 4);

          // Pixel bramble cross spikes
          const cx = Math.round(px + cw / 2);
          const cy = Math.round(py + cw / 2);
          const r = Math.round(cw * 0.28);
          ctx.fillStyle = "#ff218c";
          for (let d = -r; d <= r; d += 3) {
            ctx.fillRect(cx + d - 1, cy + d - 1, 3, 3);
            ctx.fillRect(cx + d - 1, cy - d - 1, 3, 3);
          }
          ctx.fillRect(cx - 2, cy - r - 2, 4, (r + 2) * 2);
          ctx.fillRect(cx - r - 2, cy - 2, (r + 2) * 2, 4);
          ctx.fillStyle = "#ffd1e8";
          ctx.fillRect(cx - 3, cy - 3, 6, 6);
        } else {
          ctx.fillStyle = checker ? "#0e261f" : "#0b1f1c";
          ctx.fillRect(px + 2, py + 2, cw - 4, cw - 4);
          ctx.fillStyle = "#193b2f";
          ctx.fillRect(px + 2, py + 2, cw - 4, 2);
          ctx.fillRect(px + 2, py + 2, 2, cw - 4);
          ctx.fillStyle = "#061411";
          ctx.fillRect(px + 2, py + cw - 4, cw - 4, 2);
          ctx.fillRect(px + cw - 4, py + 2, 2, cw - 4);

          // Pixel grass clusters
          ctx.fillStyle = "#22573c";
          ctx.fillRect(px + Math.round(cw * 0.2), py + Math.round(cw * 0.72), 2, 5);
          ctx.fillRect(px + Math.round(cw * 0.2) + 3, py + Math.round(cw * 0.74), 2, 4);
          ctx.fillRect(px + Math.round(cw * 0.74), py + Math.round(cw * 0.22), 2, 4);
          ctx.fillRect(px + Math.round(cw * 0.74) - 3, py + Math.round(cw * 0.25), 2, 3);
        }
      }
    }

    // Auto-path pixel breadcrumbs
    if (autoPath.length) {
      ctx.fillStyle = "rgba(8, 217, 255, 0.55)";
      for (const [ax, ay] of autoPath) {
        ctx.fillRect(Math.round((ax + 0.5) * cell - 3), Math.round((ay + 0.5) * cell - 3), 6, 6);
      }
    }

    // Ancient Exit Portal (pixel vortex gate)
    {
      const ex = Math.round((exit.x + 0.5) * cell);
      const ey = Math.round((exit.y + 0.5) * cell);
      const pr = Math.round(cell * 0.34);
      if (portalAwake) {
        ctx.fillStyle = "rgba(196, 108, 255, 0.22)";
        ctx.fillRect(ex - pr, ey - pr, pr * 2, pr * 2);
        pxRing(ex, ey, pr, "#08d9ff", 3, true, globalTime * 3);
        pxRing(ex, ey, Math.round(pr * 0.68), "#c46cff", 3, true, -globalTime * 4.5);
        const core = Math.round(6 + Math.sin(globalTime * 8) * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ex - Math.round(core / 2), ey - Math.round(core / 2), core, core);
      } else {
        pxRing(ex, ey, Math.round(pr * 0.85), "#6f3ea1", 2, true, globalTime * 0.7);
        ctx.fillStyle = "#8d63b8";
        ctx.font = `bold ${Math.round(cell * 0.2)}px "Silkscreen", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const left = gemGoal - gems.filter(g => g.got).length;
        ctx.fillText(`${left}`, ex, ey + 1);
      }
    }

    // Hourglass Pixel Pickup
    if (clockItem && !clockItem.got) {
      const cx = Math.round((clockItem.x + 0.5) * cell);
      const cy = Math.round((clockItem.y + 0.5) * cell + Math.sin(globalTime * 4) * 2.5);
      ctx.fillStyle = "rgba(255, 209, 26, 0.2)";
      ctx.fillRect(cx - 12, cy - 12, 24, 24);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(cx - 8, cy - 10, 16, 3);
      ctx.fillRect(cx - 8, cy + 7, 16, 3);
      ctx.fillStyle = "#fff199";
      ctx.fillRect(cx - 6, cy - 7, 12, 4);
      ctx.fillRect(cx - 3, cy - 3, 6, 3);
      ctx.fillRect(cx - 3, cy + 1, 6, 3);
      ctx.fillRect(cx - 6, cy + 4, 12, 3);
    }

    // Spirit Shield Pixel Pickup
    if (shieldItem && !shieldItem.got) {
      const sx = Math.round((shieldItem.x + 0.5) * cell);
      const sy = Math.round((shieldItem.y + 0.5) * cell + Math.sin(globalTime * 4.2 + 1) * 2.5);
      ctx.fillStyle = "rgba(8, 217, 255, 0.2)";
      ctx.fillRect(sx - 13, sy - 13, 26, 26);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(sx - 9, sy - 9, 18, 12);
      ctx.fillRect(sx - 6, sy + 3, 12, 5);
      ctx.fillRect(sx - 3, sy + 8, 6, 3);
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(sx - 7, sy - 7, 14, 10);
      ctx.fillRect(sx - 4, sy + 3, 8, 4);
      ctx.fillRect(sx - 2, sy + 7, 4, 2);
      ctx.fillStyle = "#aef6ff";
      ctx.fillRect(sx - 5, sy - 5, 4, 4);
    }

    // Golden Relic Pixel Bonus
    if (relicItem) {
      const rx = Math.round((relicItem.x + 0.5) * cell);
      const ry = Math.round((relicItem.y + 0.5) * cell + Math.sin(globalTime * 5) * 3);
      const r = Math.round(cell * 0.26);
      const totalSeg = 16;
      const litSeg = Math.ceil(totalSeg * (relicItem.life / relicItem.maxLife));
      ctx.fillStyle = "#ffd11a";
      for (let i = 0; i < litSeg; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / totalSeg;
        ctx.fillRect(Math.round(rx + Math.cos(a) * r * 1.45) - 1, Math.round(ry + Math.sin(a) * r * 1.45) - 1, 3, 3);
      }
      // Pixel star crest
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(rx - 3, ry - 10, 6, 20);
      ctx.fillRect(rx - 10, ry - 3, 20, 6);
      ctx.fillRect(rx - 6, ry - 6, 12, 12);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(rx - 2, ry - 2, 4, 4);
    }

    // Emerald Pixel Gems
    for (const gem of gems) {
      if (gem.got) continue;
      const gx = Math.round((gem.x + 0.5) * cell);
      const gy = Math.round((gem.y + 0.5) * cell + Math.sin(globalTime * 3.8 + gem.phase) * 2.5);
      ctx.fillStyle = "rgba(140, 241, 38, 0.22)";
      ctx.fillRect(gx - 12, gy - 12, 24, 24);

      // Stepped pixel diamond
      ctx.fillStyle = "#48990b";
      ctx.fillRect(gx - 3, gy - 12, 6, 24);
      ctx.fillRect(gx - 7, gy - 8, 14, 16);
      ctx.fillRect(gx - 11, gy - 4, 22, 8);
      ctx.fillStyle = "#8cf126";
      ctx.fillRect(gx - 2, gy - 10, 4, 20);
      ctx.fillRect(gx - 6, gy - 6, 12, 12);
      ctx.fillRect(gx - 9, gy - 3, 18, 6);
      ctx.fillStyle = "#eaffcc";
      ctx.fillRect(gx - 4, gy - 5, 4, 4);
    }

    // Dash Pixel Afterimages
    for (const a of afterimages) {
      const alpha = Math.max(0, a.life / 0.34) * 0.5;
      const ax = Math.round((a.x + 0.5) * cell);
      const ay = Math.round((a.y + 0.5) * cell);
      const sz = Math.round(cell * 0.44);
      ctx.fillStyle = `rgba(${a.rgb || "8, 217, 255"}, ${alpha})`;
      ctx.fillRect(ax - Math.round(sz / 2), ay - Math.round(sz / 2), sz, sz);
    }

    // Patrolling Pixel Shadow Wisps
    for (const w of wisps) {
      const wx = Math.round((w.vx + 0.5) * cell);
      const wy = Math.round((w.vy + 0.5) * cell + Math.sin(globalTime * 6) * 2);
      const r = Math.round(cell * 0.24);

      if (typeof w.nextGx === "number" && (w.nextGx !== w.gx || w.nextGy !== w.gy)) {
        const tx = Math.round((w.nextGx + 0.5) * cell);
        const ty = Math.round((w.nextGy + 0.5) * cell);
        ctx.strokeStyle = "rgba(255, 158, 24, 0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(tx - 8, ty - 8, 16, 16);
      }

      ctx.fillStyle = "rgba(255, 33, 140, 0.24)";
      ctx.fillRect(wx - r - 4, wy - r - 4, (r + 4) * 2, (r + 4) * 2);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(wx - r, wy - r + 2, r * 2, r * 2 - 4);
      ctx.fillRect(wx - r + 3, wy - r - 2, r * 2 - 6, r * 2);
      ctx.fillStyle = "#94084c";
      ctx.fillRect(wx - r + 2, wy + r - 3, 4, 4);
      ctx.fillRect(wx + r - 6, wy + r - 3, 4, 4);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(wx - 6, wy - 3, 4, 4);
      ctx.fillRect(wx + 2, wy - 3, 4, 4);
    }

    // Active Mascot Player Sprite + Pixel Lantern Aura
    {
      const buddy = getActiveBuddy();
      const theme = MASCOT_THEMES[buddy];
      const px = Math.round((player.vx + 0.5) * cell);
      const py = Math.round((player.vy + 0.5) * cell);
      const blinkSkip = player.invuln > 0 && Math.floor(globalTime * 16) % 2 === 0;

      // Pixel lantern illumination square
      const lRad = Math.round(cell * 0.92);
      ctx.fillStyle = theme.aura;
      ctx.fillRect(px - lRad, py - lRad, lRad * 2, lRad * 2);

      if (!blinkSkip) {
        const s = cell * 0.27;
        const bob = Math.round(Math.sin(globalTime * 7) * 1.5);
        const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
        const evoScale = [0.9, 1.0, 1.06, 1.12, 1.2][evoLv - 1] || 1;

        if (hasShield) {
          pxRing(px, py, Math.round(s * 1.58), "#08d9ff", 2, false, globalTime * 2);
        }

        window.DHOL_CREW?.drawEvolutionFx?.(ctx, px, py + bob, evoLv, theme.primary, globalTime * 1000, s * 1.12, buddy);

        const drawnSprite = window.DHOL_CREW?.drawMascotSprite?.(
          ctx,
          buddy,
          evoLv,
          px,
          py + 2,
          Math.round(cell * 0.68 * evoScale),
          globalTime * 1000,
          { bobAmp: 1.5, flipX: player.fx < 0, shadow: true }
        );

        if (!drawnSprite) {
          ctx.save();
          ctx.translate(px, py + bob);
          ctx.fillStyle = theme.primary;
          ctx.fillRect(-10, -12, 20, 22);
          ctx.fillStyle = "#090f2b";
          ctx.fillRect(-7, -7, 14, 7);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(-5, -5, 4, 4);
          ctx.fillRect(1, -5, 4, 4);
          ctx.restore();
        }
      }
    }

    // Pixel Fireflies
    for (const f of fireflies) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(f.ph));
      const fsz = Math.max(2, Math.round(f.r));
      ctx.fillStyle = `rgba(140, 241, 38, ${alpha})`;
      ctx.fillRect(Math.round(f.x), Math.round(f.y), fsz, fsz);
    }

    // Pixel Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      const sz = Math.max(2, Math.round(p.r));
      ctx.fillRect(Math.round(p.x - sz * 0.5), Math.round(p.y - sz * 0.5), sz, sz);
    }
    ctx.globalAlpha = 1;

    // Floating Score / Status Popups
    ctx.font = `bold 10px "Press Start 2P", monospace`;
    ctx.textAlign = "center";
    for (const pop of popups) {
      ctx.globalAlpha = Math.min(1, pop.life * 1.6);
      const px = Math.round(pop.x);
      const py = Math.round(pop.y);
      ctx.fillStyle = "#050918";
      ctx.fillText(pop.text, px + 2, py + 2);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, px, py);
    }
    ctx.globalAlpha = 1;

    // Combo meter bar along bottom edge when active
    if (run && comboTimer > 0 && combo > 1) {
      const ratio = comboTimer / COMBO_WINDOW;
      ctx.fillStyle = "rgba(255, 209, 26, 0.22)";
      ctx.fillRect(0, SIZE - 6, SIZE, 6);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(0, SIZE - 6, Math.round(SIZE * ratio), 6);
    }

    if (hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 33, 140, ${hitFlash * 0.7})`;
      ctx.fillRect(0, 0, SIZE, SIZE);
    }

    if (paused && run) {
      ctx.fillStyle = "rgba(5, 8, 28, 0.78)";
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = "#ffd11a";
      ctx.font = `20px "Press Start 2P", monospace`;
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", SIZE / 2, SIZE / 2 - 6);
      ctx.fillStyle = "#08d9ff";
      ctx.font = `11px "Silkscreen", monospace`;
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
