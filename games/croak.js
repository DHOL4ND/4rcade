const key = "croak";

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
  id: "croak",
  title: "CROAK HOP",
  name: "Croak Hop",
  description: "Hop traffic, ride logs & diving turtles, and catch Gold Flies with your mascot.",
  category: "adventure",
  art: "CROAK",
  thumbnail: "",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = croak();
}
export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function croak() {
  const COLS = 9, ROWS = 11, CELL = 42;
  const W = COLS * CELL, H = ROWS * CELL;
  const PADS = [0, 2, 4, 6, 8];

  shell(`
    <div class="hud">
      <span>SCORE <b id="cs">0</b></span>
      <span>ROUND <b id="cr">1</b></span>
      <span>STREAK <b id="cst">x1</b></span>
      <span>LIVES <b id="cl">3</b></span>
      <span>STATUS <b id="cstat">READY</b></span>
      <span>BEST <b id="cbest">${readScore("croak")}</b></span>
    </div>
    <div class="neon-wrap croak-wrap">
      <canvas id="ccv" class="game-canvas" width="${W}" height="${H}"></canvas>
      <div class="center-message" id="co">
        <div class="pixel-title small-title">CROAK<br>HOP</div>
        <div class="message-sub">RIDE LOGS · DODGE TURTLES · CATCH GOLD FLIES</div>
        <button class="action-btn" id="cn">START HOP</button>
      </div>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="cpause">PAUSE (P)</button>
    </div>
    <div class="touch">
      <button data-d="up">↑</button>
      <button data-d="left">←</button>
      <button data-d="down">↓</button>
      <button data-d="right">→</button>
    </div>
  `, "Controls: Arrow keys / WASD to hop · P to pause · Watch flashing diving turtles, grab 🛡 Bubble Shields, and catch Gold Flies (+250)!");

  const c = document.getElementById("ccv");
  const x = c.getContext("2d");
  const sEl = document.getElementById("cs");
  const rEl = document.getElementById("cr");
  const stEl = document.getElementById("cst");
  const lEl = document.getElementById("cl");
  const statEl = document.getElementById("cstat");
  const bestEl = document.getElementById("cbest");
  const o = document.getElementById("co");
  const pauseBtn = document.getElementById("cpause");

  const MASCOT_THEMES = {
    bit: { primary: "#08d9ff", glow: "rgba(8, 217, 255, 0.25)" },
    glow: { primary: "#ff218c", glow: "rgba(255, 33, 140, 0.25)" },
    spark: { primary: "#8cf126", glow: "rgba(140, 241, 38, 0.25)" },
    rex: { primary: "#ff9e18", glow: "rgba(255, 158, 24, 0.25)" },
    nova: { primary: "#ffd11a", glow: "rgba(255, 209, 26, 0.28)" },
    void: { primary: "#a855f7", glow: "rgba(168, 85, 247, 0.28)" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  const START_ROW = ROWS - 1, START_COL = 4;
  const RIVER_ROWS = [1, 2, 3, 4];
  const ROAD_ROWS = [6, 7, 8, 9];
  const GOAL_ROW = 0;

  let run = false, paused = false, destroyed = false, raf = 0, last = 0, animT = 0;
  let score = 0, best = readScore("croak"), round = 1, lives = 3, streak = 1, shield = false;
  let bestRowThisLife = START_ROW;
  let frog = { col: START_COL, row: START_ROW, fromX: 0, fromY: 0, toX: 0, toY: 0, hopT: 1, dir: 0 };
  let pads = new Set(), fly = null, flySpawn = 3.5, shieldOrb = null, shieldSpawn = 10;
  let cars = [], logs = [], particles = [], rings = [], popups = [];
  let hopCooldown = 0, dead = false, deathT = 0, invulnT = 0, shake = 0;

  function laneY(r) { return r * CELL + CELL / 2; }
  function colX(cIdx) { return cIdx * CELL + CELL / 2; }

  function burst(xp, yp, color, n = 10) {
    if (particles.length > 130) particles.splice(0, particles.length - 95);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 35 + Math.random() * 115;
      particles.push({ x: xp, y: yp, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35 + Math.random() * 0.35, color });
    }
  }

  function addRing(xp, yp, color, maxR = 34) {
    rings.push({ x: xp, y: yp, r: 4, maxR, color, life: 0.32, maxLife: 0.32 });
  }

  function addPopup(xp, yp, text, color) {
    popups.push({ x: xp, y: yp, text, color, life: 0.9 });
  }

  function updateHud() {
    sEl.textContent = score;
    rEl.textContent = round;
    stEl.textContent = "x" + streak;
    lEl.textContent = Math.max(0, lives);
    statEl.textContent = shield ? "🛡 SHIELD" : (invulnT > 0 ? "SAFE" : "HOP");
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      save(best);
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function initLanes() {
    cars = [];
    logs = [];
    const spdScale = 1 + (round - 1) * 0.13;
    ROAD_ROWS.forEach((r, i) => {
      const dirSign = i % 2 === 0 ? 1 : -1;
      const speed = (62 + i * 24) * dirSign * spdScale;
      const count = 3 + (i % 2);
      const arr = [];
      for (let k = 0; k < count; k++) {
        const isTruck = i === 1 && k % 2 === 0;
        arr.push({
          x: (k * (W / count)) + Math.random() * 28,
          w: isTruck ? 68 : 44 + (i % 2) * 10,
          truck: isTruck
        });
      }
      cars.push({ row: r, speed, items: arr, color: ["#ff218c", "#8d35ff", "#ffd11a", "#08d9ff"][i % 4] });
    });

    RIVER_ROWS.forEach((r, i) => {
      const dirSign = i % 2 === 0 ? -1 : 1;
      const speed = (44 + i * 16) * dirSign * spdScale;
      const isTurtleLane = i === 1 || i === 3;
      const count = isTurtleLane ? 3 : 2 + (i % 2);
      const arr = [];
      for (let k = 0; k < count; k++) {
        arr.push({
          x: (k * (W / count)) + Math.random() * 22,
          w: isTurtleLane ? 78 : 98 + (i % 2) * 20,
          turtle: isTurtleLane && k === 0,
          diveTimer: Math.random() * 5
        });
      }
      logs.push({ row: r, speed, items: arr });
    });
  }

  function resetFrog() {
    const fx = colX(START_COL), fy = laneY(START_ROW);
    frog = { col: START_COL, row: START_ROW, fromX: fx, fromY: fy, toX: fx, toY: fy, hopT: 1, dir: 0 };
    bestRowThisLife = START_ROW;
  }

  function reset() {
    score = 0; round = 1; lives = 3; streak = 1; shield = false;
    pads = new Set(); fly = null; flySpawn = 3.2; shieldOrb = null; shieldSpawn = 9;
    particles = []; rings = []; popups = [];
    dead = false; deathT = 0; hopCooldown = 0; invulnT = 0; shake = 0; paused = false;
    resetFrog();
    initLanes();
    updateHud();
  }

  function start() {
    cancelAnimationFrame(raf);
    reset();
    run = true;
    o.classList.add("hidden");
    last = performance.now();
    sfx("powerup");
    raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (!run) return;
    paused = !paused;
    sfx("pop");
    updateHud();
  }

  function tryMove(dc, dr) {
    if (paused || hopCooldown > 0 || dead) return;
    const prevX = colX(frog.col), prevY = laneY(frog.row);
    const nc = Math.round(frog.col) + dc, nr = frog.row - dr;
    if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) return;
    if (nr === GOAL_ROW && !PADS.includes(nc)) return;
    frog.col = nc; frog.row = nr;
    frog.dir = dc < 0 ? -1 : (dc > 0 ? 1 : frog.dir);
    frog.fromX = prevX; frog.fromY = prevY;
    frog.toX = colX(nc); frog.toY = laneY(nr);
    hopCooldown = 0.105; frog.hopT = 0;
    sfx("jump");
    burst(prevX, prevY + 8, "rgba(255,255,255,0.4)", 4);

    if (nr < bestRowThisLife) {
      score += 10;
      bestRowThisLife = nr;
    }

    if (shieldOrb && nr === shieldOrb.row && Math.abs(nc - shieldOrb.col) < 0.85) {
      shield = true;
      shieldOrb = null;
      score += 60;
      sfx("powerup");
      addRing(colX(nc), laneY(nr), "#08d9ff", 34);
      addPopup(colX(nc), laneY(nr) - 10, "🛡 SHIELD!", "#08d9ff");
    }

    if (nr === GOAL_ROW) {
      if (pads.has(frog.col)) {
        resetFrog();
      } else {
        pads.add(frog.col);
        let gained = 100 * streak;
        if (fly && fly.pad === frog.col) {
          gained += 150 * streak;
          fly = null;
          if (!shield) shield = true;
          sfx("powerup");
          addRing(colX(nc), laneY(0), "#ffd11a", 44);
          addPopup(colX(nc), laneY(0) + 20, `GOLD FLY +${gained}!`, "#ffd11a");
        } else {
          sfx("coin");
          addRing(colX(nc), laneY(0), "#8cf126", 34);
          addPopup(colX(nc), laneY(0) + 20, `+${gained} x${streak}`, "#8cf126");
        }
        score += gained;
        streak = Math.min(4, streak + 1);
        burst(colX(nc), laneY(0), "#8cf126", 14);
        resetFrog();
        if (pads.size >= PADS.length) {
          pads = new Set();
          round++;
          score += 250;
          initLanes();
          sfx("victory");
          addRing(W / 2, H / 2, "#08d9ff", 90);
          addPopup(W / 2, H / 2, `ROUND ${round}! +250`, "#08d9ff");
        }
      }
    }
    updateHud();
  }

  function loseLife(water = false) {
    if (dead || invulnT > 0) return;
    if (shield) {
      shield = false;
      invulnT = 1.4;
      shake = 7;
      sfx("pop");
      const fx = colX(frog.col), fy = laneY(frog.row);
      addRing(fx, fy, "#08d9ff", 44);
      burst(fx, fy, "#08d9ff", 14);
      addPopup(fx, fy - 12, "SHIELD SAVED!", "#08d9ff");
      if (water) {
        frog.row = 5;
        frog.col = Math.max(0, Math.min(COLS - 1, Math.round(frog.col)));
        frog.fromX = colX(frog.col); frog.toX = frog.fromX;
        frog.fromY = laneY(5); frog.toY = frog.fromY;
        frog.hopT = 1;
      }
      updateHud();
      return;
    }

    dead = true; deathT = 0.65; streak = 1; shake = 11;
    lives--;
    sfx("crash");
    burst(colX(frog.col), laneY(frog.row), water ? "#08d9ff" : "#ff218c", 16);
    addRing(colX(frog.col), laneY(frog.row), water ? "#08d9ff" : "#ff218c", 38);
    updateHud();
    if (lives <= 0) endGame();
  }

  function respawn() {
    resetFrog();
    dead = false;
    invulnT = 1.0;
  }

  function endGame() {
    run = false;
    sfx("gameover");
    const record = save(score);
    o.classList.remove("hidden");
    o.innerHTML = `<div class="pixel-title small-title">${record ? "NEW RECORD!" : "GAME OVER"}</div>
      <div class="final-score">${score}</div>
      <div class="message-sub">ROUND ${round} · STREAK RESET</div>
      <button class="action-btn" id="cagain">HOP AGAIN</button>`;
    document.getElementById("cagain").onclick = start;
  }

  function drawMascotHopper(px, py, dir, hopArc, t) {
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    const stretchY = 1 + hopArc * 0.02;
    const squashX = 1 - hopArc * 0.012;

    x.save();
    x.translate(px, py);

    // Ground shadow stays below arc
    x.fillStyle = "rgba(0,0,0,0.35)";
    x.beginPath();
    x.ellipse(0, 12 + hopArc * 0.65, 13 - hopArc * 0.25, 5, 0, 0, Math.PI * 2);
    x.fill();

    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const evoScale = [0.84, 1.0, 1.07, 1.14, 1.22][evoLv - 1] || 1;
    window.DHOL_CREW?.drawEvolutionFx?.(x, 0, 0, evoLv, theme.primary, t, 17);

    if (dir === -1) x.scale(-1, 1);
    x.scale(squashX * evoScale, stretchY * evoScale);

    // Aura & Shield bubble
    x.fillStyle = theme.glow;
    x.beginPath();
    x.arc(0, 0, 19, 0, Math.PI * 2);
    x.fill();

    if (shield) {
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.beginPath();
      x.arc(0, 0, 20 + Math.sin(t / 120) * 1.5, 0, Math.PI * 2);
      x.stroke();
    }

    if (buddy === "bit") {
      // Hopping cyan pixel-visor bot with amphibian legs
      x.fillStyle = "#057ea8";
      x.fillRect(-13, 6, 6, 6);
      x.fillRect(7, 6, 6, 6);
      x.fillStyle = "#08d9ff";
      x.fillRect(-11, -11, 22, 20);
      x.fillStyle = "#071020";
      x.fillRect(-8, -7, 16, 8);
      x.fillStyle = "#ffd11a";
      x.fillRect(-5, -5, 4, 4);
      x.fillRect(2, -5, 4, 4);
      // Antenna
      x.fillStyle = "#8cf126";
      x.fillRect(-1, -16, 2, 5);
      x.fillRect(-3, -18, 6, 3);
    } else if (buddy === "glow") {
      // Hopping magenta phantom frog
      x.fillStyle = "#b01560";
      x.beginPath(); x.ellipse(-12, 8, 5, 4, 0.3, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(12, 8, 5, 4, -0.3, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#ff218c";
      x.beginPath(); x.arc(0, -1, 12, Math.PI, 0); x.lineTo(12, 10); x.lineTo(4, 6); x.lineTo(0, 11); x.lineTo(-4, 6); x.lineTo(-12, 10); x.closePath(); x.fill();
      // Cat/phantom ears
      x.beginPath(); x.moveTo(-11, -6); x.lineTo(-9, -16); x.lineTo(-3, -10); x.fill();
      x.beginPath(); x.moveTo(11, -6); x.lineTo(9, -16); x.lineTo(3, -10); x.fill();
      x.fillStyle = "#ffffff";
      x.beginPath(); x.arc(-4.5, -3, 3.2, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(4.5, -3, 3.2, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#111936";
      x.fillRect(-5, -4, 2, 3); x.fillRect(4, -4, 2, 3);
    } else if (buddy === "spark") {
      // Hopping lime lightning frog
      x.fillStyle = "#5aa812";
      x.beginPath(); x.ellipse(-13, 8, 6, 4, 0.4, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(13, 8, 6, 4, -0.4, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#8cf126";
      x.beginPath(); x.ellipse(0, 1, 13, 11, 0, 0, Math.PI * 2); x.fill();
      // Visor crest
      x.fillStyle = "#ffd11a";
      x.fillRect(-9, -11, 18, 4);
      x.fillStyle = "#111936";
      x.fillRect(-7, -5, 14, 6);
      x.fillStyle = "#08d9ff";
      x.fillRect(-5, -3, 4, 3); x.fillRect(2, -3, 4, 3);
    } else if (buddy === "nova") {
      // NOVA golden star fox hopper
      x.fillStyle = "#b58b00";
      x.fillRect(-13, 6, 6, 6);
      x.fillRect(7, 6, 6, 6);
      x.fillStyle = "#ffd11a";
      x.beginPath(); x.moveTo(-11, -8); x.lineTo(-10, -18); x.lineTo(-4, -10); x.fill();
      x.beginPath(); x.moveTo(11, -8); x.lineTo(10, -18); x.lineTo(4, -10); x.fill();
      x.beginPath(); x.roundRect(-12, -10, 24, 20, 5); x.fill();
      x.fillStyle = "#0a102d";
      x.fillRect(-9, -6, 18, 7);
      x.fillStyle = "#08d9ff";
      x.fillRect(-6, -4, 4, 3);
      x.fillRect(2, -4, 4, 3);
    } else if (buddy === "void") {
      // VOID abyssal violet wyrm hopper
      x.fillStyle = "#6b21a8";
      x.fillRect(-13, 6, 6, 6);
      x.fillRect(7, 6, 6, 6);
      x.fillStyle = "#d8b4fe";
      x.beginPath(); x.moveTo(-11, -8); x.lineTo(-12, -19); x.lineTo(-3, -10); x.fill();
      x.beginPath(); x.moveTo(11, -8); x.lineTo(12, -19); x.lineTo(3, -10); x.fill();
      x.fillStyle = "#a855f7";
      x.beginPath(); x.roundRect(-12, -10, 24, 20, 5); x.fill();
      x.fillStyle = "#0b061a";
      x.fillRect(-9, -6, 18, 7);
      x.fillStyle = "#ff218c";
      x.fillRect(-6, -4, 4, 3);
      x.fillRect(2, -4, 4, 3);
    } else {
      // REX orange cyber-dino hopper
      x.fillStyle = "#c86d0a";
      x.fillRect(-13, 6, 6, 6);
      x.fillRect(7, 6, 6, 6);
      x.fillStyle = "#ff9e18";
      x.beginPath(); x.roundRect(-12, -10, 24, 20, 5); x.fill();
      // Crest spikes
      x.fillStyle = "#ffd11a";
      x.fillRect(-6, -14, 4, 4);
      x.fillRect(2, -14, 4, 4);
      // Goggles
      x.fillStyle = "#111936";
      x.fillRect(-9, -5, 18, 7);
      x.fillStyle = "#8cf126";
      x.fillRect(-6, -3, 5, 3);
      x.fillRect(2, -3, 5, 3);
    }

    x.restore();
  }

  function drawCar(cx, cy, w, color, speed, truck) {
    x.save();
    x.translate(cx, cy);
    if (speed < 0) x.scale(-1, 1);

    // Underglow
    x.fillStyle = color + "2e";
    x.fillRect(-w / 2 - 3, -16, w + 6, 32);

    // Chassis
    x.fillStyle = color;
    x.beginPath();
    x.roundRect(-w / 2, -13, w, 26, 5);
    x.fill();

    if (truck) {
      x.fillStyle = "#111936";
      x.fillRect(-w / 2 + 6, -9, w - 22, 18);
      x.fillStyle = "#e0f2fe";
      x.fillRect(w / 2 - 14, -9, 8, 18);
    } else {
      x.fillStyle = "#111936";
      x.beginPath();
      x.roundRect(-w / 2 + 9, -9, w - 18, 18, 3);
      x.fill();
      x.fillStyle = "rgba(255,255,255,0.22)";
      x.fillRect(-4, -7, 10, 4);
    }

    // Headlight beams + taillights
    x.fillStyle = "rgba(255, 229, 102, 0.2)";
    x.beginPath();
    x.moveTo(w / 2, -10);
    x.lineTo(w / 2 + 24, -15);
    x.lineTo(w / 2 + 24, 15);
    x.lineTo(w / 2, 10);
    x.closePath();
    x.fill();
    x.fillStyle = "#ffd11a";
    x.fillRect(w / 2 - 2, -9, 4, 5);
    x.fillRect(w / 2 - 2, 4, 4, 5);
    x.fillStyle = "#ff218c";
    x.fillRect(-w / 2 - 1, -9, 3, 5);
    x.fillRect(-w / 2 - 1, 4, 3, 5);

    x.restore();
  }

  function drawLog(cx, cy, w, item, t) {
    if (item.turtle) {
      const cycle = item.diveTimer % 7;
      const submerged = cycle > 5.3;
      const warning = cycle > 4.2 && cycle <= 5.3;
      if (submerged) {
        // Ripple rings only
        x.save();
        x.strokeStyle = "rgba(8, 217, 255, 0.45)";
        x.lineWidth = 1.5;
        for (let i = -1; i <= 1; i++) {
          x.beginPath();
          x.arc(cx + i * 22, cy, 8 + Math.sin(t / 120 + i) * 2, 0, Math.PI * 2);
          x.stroke();
        }
        x.restore();
        return;
      }

      x.save();
      x.globalAlpha = warning ? (Math.floor(t / 110) % 2 ? 0.5 : 0.95) : 1;
      for (let i = -1; i <= 1; i++) {
        const tx = cx + i * 24;
        x.fillStyle = "#096957";
        x.beginPath(); x.arc(tx, cy, 11, 0, Math.PI * 2); x.fill();
        x.fillStyle = warning ? "#ffd11a" : "#10b981";
        x.beginPath(); x.arc(tx, cy, 8, 0, Math.PI * 2); x.fill();
        x.strokeStyle = "#064e3b";
        x.lineWidth = 1.5;
        x.stroke();
      }
      x.restore();
      return;
    }

    x.save();
    x.translate(cx, cy);
    x.fillStyle = "rgba(0,0,0,0.35)";
    x.beginPath(); x.roundRect(-w / 2, -10, w, 24, 7); x.fill();
    x.fillStyle = "#7a4a26";
    x.beginPath(); x.roundRect(-w / 2, -13, w, 24, 7); x.fill();
    x.fillStyle = "#9d6b38";
    x.fillRect(-w / 2 + 4, -12, w - 8, 5);
    x.strokeStyle = "#4a2c14"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(-w / 2 + 8, -4); x.lineTo(w / 2 - 8, -4); x.stroke();
    x.beginPath(); x.moveTo(-w / 2 + 8, 4); x.lineTo(w / 2 - 8, 4); x.stroke();
    for (let i = -w / 2 + 14; i < w / 2 - 8; i += 20) {
      x.strokeStyle = "#5c3618";
      x.beginPath(); x.arc(i, -1, 6, 0, Math.PI * 2); x.stroke();
    }
    x.restore();
  }

  function drawScene(t) {
    x.save();
    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    const sy = shake ? (Math.random() - 0.5) * shake : 0;
    x.translate(sx, sy);

    x.fillStyle = "#05081c";
    x.fillRect(-10, -10, W + 20, H + 20);

    // Goal bank + pads
    x.fillStyle = "#0d2b1f";
    x.fillRect(0, 0, W, CELL);
    PADS.forEach(p => {
      const cx = colX(p), cy = laneY(0);
      x.save(); x.translate(cx, cy);
      x.fillStyle = pads.has(p) ? "#1f5a38" : "#123a26";
      x.beginPath(); x.arc(0, 0, 17, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#8cf126"; x.lineWidth = 2; x.stroke();
      if (pads.has(p)) {
        // Lotus bloom
        x.fillStyle = "#ff218c";
        x.beginPath(); x.arc(0, 0, 7, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#ffd11a";
        x.beginPath(); x.arc(0, 0, 3, 0, Math.PI * 2); x.fill();
      } else if (fly && fly.pad === p) {
        const wing = Math.sin(t / 40) * 3;
        x.fillStyle = "rgba(255,209,26,0.28)";
        x.beginPath(); x.arc(0, 0, 12, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#ffd11a";
        x.beginPath(); x.arc(0, 0, 5, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#ffffff";
        x.fillRect(-8, -4 + wing * 0.4, 5, 3);
        x.fillRect(3, -4 - wing * 0.4, 5, 3);
      }
      x.restore();
    });

    // River
    const riverTop = laneY(RIVER_ROWS[0]) - CELL / 2, riverH = RIVER_ROWS.length * CELL;
    const wgrad = x.createLinearGradient(0, riverTop, 0, riverTop + riverH);
    wgrad.addColorStop(0, "#0b2c55"); wgrad.addColorStop(1, "#091f3d");
    x.fillStyle = wgrad; x.fillRect(0, riverTop, W, riverH);
    x.strokeStyle = "rgba(8,217,255,0.12)"; x.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      const wy = riverTop + ((i * 22 + t * 0.03) % riverH);
      x.beginPath(); x.moveTo(0, wy); x.lineTo(W, wy); x.stroke();
    }

    // Median & start safe zones
    x.fillStyle = "#12261a";
    x.fillRect(0, laneY(5) - CELL / 2, W, CELL);
    x.fillStyle = "rgba(140, 241, 38, 0.25)";
    x.fillRect(0, laneY(5) - CELL / 2, W, 2);
    x.fillRect(0, laneY(5) + CELL / 2 - 2, W, 2);

    // Road
    const roadTop = laneY(ROAD_ROWS[0]) - CELL / 2, roadH = ROAD_ROWS.length * CELL;
    x.fillStyle = "#191c33"; x.fillRect(0, roadTop, W, roadH);
    ROAD_ROWS.slice(0, -1).forEach(r => {
      x.strokeStyle = "#3a3f66"; x.setLineDash([16, 14]); x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, laneY(r) + CELL / 2); x.lineTo(W, laneY(r) + CELL / 2); x.stroke();
      x.setLineDash([]);
    });

    // Start row
    x.fillStyle = "#0d2b1f";
    x.fillRect(0, laneY(START_ROW) - CELL / 2, W, CELL);

    // Shield Orb pickup on median
    if (shieldOrb) {
      const ox = colX(shieldOrb.col), oy = laneY(shieldOrb.row);
      const pulse = 1 + Math.sin(t / 160) * 0.14;
      x.save(); x.translate(ox, oy); x.scale(pulse, pulse);
      x.fillStyle = "rgba(8,217,255,0.22)";
      x.beginPath(); x.arc(0, 0, 14, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#08d9ff"; x.lineWidth = 2;
      x.beginPath(); x.arc(0, 0, 10, 0, Math.PI * 2); x.stroke();
      x.fillStyle = "#ffffff";
      x.font = 'bold 10px "Press Start 2P", monospace';
      x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText("S", 0, 1);
      x.restore();
    }

    logs.forEach(lane => lane.items.forEach(it => drawLog(it.x, laneY(lane.row), it.w, it, t)));
    cars.forEach(lane => lane.items.forEach(it => drawCar(it.x, laneY(lane.row), it.w, lane.color, lane.speed, it.truck)));

    if (!dead || Math.floor(deathT * 12) % 2 === 0) {
      if (invulnT <= 0 || Math.floor(invulnT * 14) % 2 === 0) {
        const ht = Math.min(1, frog.hopT);
        const ease = 1 - Math.pow(1 - ht, 3);
        const drawX = ht < 1 ? frog.fromX + (frog.toX - frog.fromX) * ease : colX(frog.col);
        const baseY = ht < 1 ? frog.fromY + (frog.toY - frog.fromY) * ease : laneY(frog.row);
        const arc = Math.sin(ht * Math.PI) * 12;
        drawMascotHopper(drawX, baseY - arc, frog.dir, arc, t);
      }
    }

    rings.forEach(r => {
      const prog = 1 - r.life / r.maxLife;
      x.globalAlpha = Math.max(0, r.life / r.maxLife);
      x.strokeStyle = r.color; x.lineWidth = 2.5;
      x.beginPath(); x.arc(r.x, r.y, r.r + prog * r.maxR, 0, Math.PI * 2); x.stroke();
    });
    x.globalAlpha = 1;

    particles.forEach(pt => {
      x.globalAlpha = Math.max(0, pt.life / 0.7);
      x.fillStyle = pt.color;
      x.fillRect(pt.x, pt.y, 3, 3);
    });
    x.globalAlpha = 1;

    popups.forEach(pp => {
      x.globalAlpha = Math.max(0, pp.life / 0.9);
      x.font = '8px "Press Start 2P"'; x.textAlign = "center"; x.fillStyle = pp.color;
      x.fillText(pp.text, pp.x, pp.y);
    });
    x.globalAlpha = 1;

    if (paused) {
      x.fillStyle = "rgba(5, 8, 28, 0.7)";
      x.fillRect(0, 0, W, H);
      x.fillStyle = "#ffffff";
      x.font = '14px "Press Start 2P"';
      x.textAlign = "center";
      x.fillText("PAUSED", W / 2, H / 2);
    }

    x.restore();
  }

  function update(dt) {
    if (paused) return;
    animT += dt;
    if (hopCooldown > 0) hopCooldown -= dt;
    if (invulnT > 0) invulnT = Math.max(0, invulnT - dt);
    shake = Math.max(0, shake - dt * 28);
    if (frog.hopT < 1) frog.hopT = Math.min(1, frog.hopT + dt * 9.5);

    cars.forEach(lane => {
      lane.items.forEach(it => {
        it.x += lane.speed * dt;
        if (lane.speed > 0 && it.x - it.w / 2 > W) it.x = -it.w / 2;
        if (lane.speed < 0 && it.x + it.w / 2 < 0) it.x = W + it.w / 2;
      });
    });

    logs.forEach(lane => {
      lane.items.forEach(it => {
        it.x += lane.speed * dt;
        if (it.turtle) it.diveTimer += dt;
        if (lane.speed > 0 && it.x - it.w / 2 > W) it.x = -it.w / 2;
        if (lane.speed < 0 && it.x + it.w / 2 < 0) it.x = W + it.w / 2;
      });
    });

    if (fly) {
      fly.life -= dt;
      if (fly.life <= 0) fly = null;
    } else {
      flySpawn -= dt;
      if (flySpawn <= 0) {
        const openPads = PADS.filter(p => !pads.has(p));
        if (openPads.length) {
          fly = { pad: openPads[Math.floor(Math.random() * openPads.length)], life: 8 };
        }
        flySpawn = 5.5 + Math.random() * 4;
      }
    }

    if (shieldOrb) {
      shieldOrb.life -= dt;
      if (shieldOrb.life <= 0) shieldOrb = null;
    } else if (!shield) {
      shieldSpawn -= dt;
      if (shieldSpawn <= 0) {
        shieldOrb = { col: 1 + Math.floor(Math.random() * (COLS - 2)), row: 5, life: 9 };
        shieldSpawn = 12 + Math.random() * 5;
      }
    }

    rings.forEach(r => { r.life -= dt; });
    rings = rings.filter(r => r.life > 0);
    particles.forEach(pt => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; });
    particles = particles.filter(pt => pt.life > 0);
    popups.forEach(pp => { pp.y -= 24 * dt; pp.life -= dt; });
    popups = popups.filter(pp => pp.life > 0);

    if (dead) {
      deathT -= dt;
      if (deathT <= 0 && run) respawn();
      return;
    }

    if (ROAD_ROWS.includes(frog.row)) {
      const lane = cars.find(l => l.row === frog.row);
      const fx = colX(frog.col);
      for (const it of lane.items) {
        if (Math.abs(fx - it.x) < it.w / 2 + 10) {
          loseLife(false);
          break;
        }
      }
    }

    if (RIVER_ROWS.includes(frog.row)) {
      const lane = logs.find(l => l.row === frog.row);
      const fx = colX(frog.col);
      let onLog = false;
      for (const it of lane.items) {
        const turtleSubmerged = it.turtle && (it.diveTimer % 7 > 5.3);
        if (!turtleSubmerged && Math.abs(fx - it.x) < it.w / 2 + 3) {
          onLog = true;
          break;
        }
      }
      if (!onLog) {
        loseLife(true);
      } else {
        frog.col += (lane.speed * dt) / CELL;
        if (frog.col < -0.2 || frog.col > COLS - 0.8) loseLife(true);
      }
    }
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.032, (t - last) / 1000);
    last = t;
    if (run) {
      update(dt);
      drawScene(t);
    } else {
      drawScene(t);
    }
    raf = requestAnimationFrame(loop);
  }

  function onKeyDown(e) {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    if (k === "p") {
      e.preventDefault();
      togglePause();
      return;
    }
    const m = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };
    const d = m[k];
    if (d) {
      e.preventDefault();
      if (!run) { start(); return; }
      if (d === "up") tryMove(0, 1);
      else if (d === "down") tryMove(0, -1);
      else if (d === "left") tryMove(-1, 0);
      else if (d === "right") tryMove(1, 0);
    } else if ((k === "enter" || k === " ") && !run) {
      e.preventDefault();
      start();
    }
  }

  window.addEventListener("keydown", onKeyDown);
  document.querySelectorAll(".touch button").forEach(b => b.onclick = () => {
    if (!run) { start(); return; }
    const d = b.dataset.d;
    if (d === "up") tryMove(0, 1);
    else if (d === "down") tryMove(0, -1);
    else if (d === "left") tryMove(-1, 0);
    else if (d === "right") tryMove(1, 0);
  });
  pauseBtn.onclick = togglePause;
  document.getElementById("cn").onclick = start;

  reset();
  last = performance.now();
  raf = requestAnimationFrame(loop);

  return () => {
    destroyed = true;
    run = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKeyDown);
  };
}
