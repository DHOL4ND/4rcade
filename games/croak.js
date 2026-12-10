const key = "croak";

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

export const gameInfo = {
  id: "croak",
  title: "CROAK HOP",
  name: "Croak Hop",
  description: "Hop across neon highways and moonlit log rivers to claim lilypad crowns.",
  category: "adventure",
  art: "CROAK",
  thumbnail: "/src/assets/images/croak_rush_art_1796799605303.jpg",
  version: "2.1.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = croakHop();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function pxCoinSvg() {
  return `<svg class="croak-px-icon" viewBox="0 0 14 14" aria-hidden="true">
    <rect x="4" y="1" width="6" height="12" fill="#ffd11a"/>
    <rect x="2" y="3" width="10" height="8" fill="#ffd11a"/>
    <rect x="1" y="5" width="12" height="4" fill="#e5a000"/>
    <rect x="3" y="3" width="8" height="8" fill="#ffd11a"/>
    <rect x="6" y="4" width="2" height="6" fill="#fff3b0"/>
  </svg>`;
}

function pxFlagSvg() {
  return `<svg class="croak-px-icon" viewBox="0 0 14 14" aria-hidden="true">
    <rect x="2" y="1" width="2" height="12" fill="#c5d1ef"/>
    <rect x="4" y="2" width="3" height="3" fill="#ffffff"/>
    <rect x="7" y="2" width="3" height="3" fill="#0b1024"/>
    <rect x="10" y="2" width="2" height="3" fill="#ffffff"/>
    <rect x="4" y="5" width="3" height="3" fill="#0b1024"/>
    <rect x="7" y="5" width="3" height="3" fill="#ffffff"/>
    <rect x="10" y="5" width="2" height="3" fill="#0b1024"/>
  </svg>`;
}

function pxPadSvg() {
  return `<svg class="croak-px-icon" viewBox="0 0 14 14" aria-hidden="true">
    <rect x="3" y="2" width="8" height="10" fill="#238843"/>
    <rect x="1" y="4" width="12" height="6" fill="#238843"/>
    <rect x="3" y="3" width="8" height="7" fill="#8cf126"/>
    <rect x="7" y="2" width="3" height="4" fill="#0b1024"/>
    <rect x="4" y="5" width="2" height="2" fill="#ff218c"/>
  </svg>`;
}

function pxHeartSvg(filled) {
  const fill = filled ? "#ff218c" : "#243058";
  const hi = filled ? "#ff9ed2" : "#36467a";
  return `<svg class="croak-px-icon" viewBox="0 0 14 14" aria-hidden="true">
    <rect x="2" y="2" width="4" height="2" fill="${fill}"/>
    <rect x="8" y="2" width="4" height="2" fill="${fill}"/>
    <rect x="1" y="4" width="12" height="3" fill="${fill}"/>
    <rect x="2" y="7" width="10" height="2" fill="${fill}"/>
    <rect x="4" y="9" width="6" height="2" fill="${fill}"/>
    <rect x="6" y="11" width="2" height="2" fill="${fill}"/>
    <rect x="3" y="3" width="2" height="2" fill="${hi}"/>
  </svg>`;
}

function croakHop() {
  const mount = document.getElementById("mount");
  const controls = document.getElementById("controls");
  if (controls) {
    controls.textContent = "Controls: WASD / Arrows or D-Pad to hop · Dodge traffic & diving turtles · Ride logs to reach 5 Lilypads · Grab Gold Flies for Bubble Shield · P Pauses.";
  }

  mount.innerHTML = `
    <div class="screen croak-screen">
      <svg class="croak-constellation left" viewBox="0 0 150 300" aria-hidden="true">
        <polyline points="28,44 74,82 42,146 98,202 52,256" fill="none" stroke="#8cf126" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.45"/>
        <circle cx="28" cy="44" r="3" fill="#8cf126"/><circle cx="74" cy="82" r="4" fill="#ffd11a"/>
        <circle cx="42" cy="146" r="3" fill="#38e8ff"/><circle cx="98" cy="202" r="3" fill="#8cf126"/>
        <circle cx="52" cy="256" r="3" fill="#ffd11a"/>
      </svg>
      <svg class="croak-constellation right" viewBox="0 0 150 300" aria-hidden="true">
        <polyline points="116,42 70,96 106,154 58,214 96,262" fill="none" stroke="#38e8ff" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.45"/>
        <circle cx="116" cy="42" r="3" fill="#38e8ff"/><circle cx="70" cy="96" r="4" fill="#8cf126"/>
        <circle cx="106" cy="154" r="3" fill="#ffd11a"/><circle cx="58" cy="214" r="3" fill="#38e8ff"/>
        <circle cx="96" cy="262" r="3" fill="#ffd11a"/>
      </svg>

      <div class="play-ui croak-play-ui">
        <div class="hud croak-hud">
          <div class="croak-hud-item">${pxCoinSvg()}<small>SCORE</small><b id="cs">0</b></div>
          <div class="croak-hud-item">${pxFlagSvg()}<small>ROUND</small><b id="cround">1</b></div>
          <div class="croak-hud-item">${pxPadSvg()}<small>PADS</small><b id="cpads">0/5</b></div>
          <div class="croak-hud-item"><small>LIVES</small><span class="croak-hearts" id="clife"></span></div>
          <div class="croak-hud-item"><span class="croak-status-badge" id="cstate" data-state="safe">READY</span></div>
          <div class="croak-hud-item"><small>BEST</small><b id="cbest">${readScore(key)}</b></div>
        </div>

        <div class="croak-wrap">
          <span class="croak-rivet tl" aria-hidden="true"></span>
          <span class="croak-rivet tr" aria-hidden="true"></span>
          <span class="croak-side-badge left" aria-hidden="true">
            <svg class="croak-side-emblem" viewBox="0 0 16 16">
              <rect x="3" y="3" width="4" height="3" fill="#8cf126"/>
              <rect x="9" y="3" width="4" height="3" fill="#8cf126"/>
              <rect x="2" y="5" width="12" height="8" fill="#5bd11a"/>
              <rect x="3" y="6" width="10" height="5" fill="#8cf126"/>
              <rect x="4" y="4" width="2" height="2" fill="#071124"/>
              <rect x="10" y="4" width="2" height="2" fill="#071124"/>
              <rect x="5" y="10" width="6" height="2" fill="#ffd11a"/>
            </svg>
          </span>
          <span class="croak-side-badge right" aria-hidden="true">
            <svg class="croak-side-emblem" viewBox="0 0 16 16">
              <rect x="3" y="9" width="10" height="4" fill="#238843"/>
              <rect x="2" y="10" width="12" height="2" fill="#8cf126"/>
              <rect x="6" y="3" width="4" height="6" fill="#ff218c"/>
              <rect x="4" y="5" width="8" height="4" fill="#ff73b9"/>
              <rect x="7" y="4" width="2" height="3" fill="#ffd11a"/>
            </svg>
          </span>

          <div class="croak-canvas-box">
            <canvas id="cc" class="game-canvas" width="660" height="484"></canvas>
            <div class="center-message" id="co">
              <div class="pixel-title">CROAK HOP</div>
              <div class="message-sub">CROSS HIGHWAYS · RIDE LOGS · FILL 5 LILYPADS</div>
              <button class="action-btn" id="cst">START HOP</button>
            </div>
          </div>
        </div>

        <div class="croak-controls-dock">
          <div class="game-actions croak-pause-row">
            <button class="action-btn small" id="cpause">PAUSE (P)</button>
            <button class="action-btn small" id="crestart">RESTART</button>
          </div>
          <div class="game-touch croak-dpad">
            <button data-cr="left" aria-label="Hop left">←</button>
            <button data-cr="up" aria-label="Hop forward">↑</button>
            <button data-cr="down" aria-label="Hop back">↓</button>
            <button data-cr="right" aria-label="Hop right">→</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const canvas = document.getElementById("cc");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const W = canvas.width;  // 660
  const H = canvas.height; // 484
  const ROWS = 11;
  const ROW_H = H / ROWS; // 44px per lane
  const COLS = 15;
  const COL_W = W / COLS; // 44px per step

  const sEl = document.getElementById("cs");
  const roundEl = document.getElementById("cround");
  const padsEl = document.getElementById("cpads");
  const lifeEl = document.getElementById("clife");
  const stateEl = document.getElementById("cstate");
  const bestEl = document.getElementById("cbest");
  const oEl = document.getElementById("co");
  const pauseBtn = document.getElementById("cpause");
  const restartBtn = document.getElementById("crestart");

  const MASCOT_THEMES = {
    bit: { primary: "#08d9ff", accent: "#ffd11a" },
    glow: { primary: "#ff218c", accent: "#c084fc" },
    spark: { primary: "#8cf126", accent: "#ffd11a" },
    rex: { primary: "#ff9e18", accent: "#08d9ff" },
    nova: { primary: "#ffd11a", accent: "#ff218c" },
    void: { primary: "#a855f7", accent: "#38e8ff" },
    panda: { primary: "#22c55e", accent: "#f8fafc" },
    werewolf: { primary: "#ef4444", accent: "#fde047" },
    rabbit: { primary: "#f472b6", accent: "#38e8ff" },
    skull: { primary: "#2dd4bf", accent: "#f1f5f9" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch { return "bit"; }
  }

  const PAD_COLS = [1, 4, 7, 10, 13];
  const FIREFLIES = Array.from({ length: 14 }, (_, i) => ({
    x: (i * 53 + 27) % W,
    row: i % 2 === 0 ? 5 : 10,
    phase: i * 1.1
  }));

  let score = 0, best = readScore(key), round = 1, lives = 3;
  let pads = [false, false, false, false, false];
  let frog = {
    x: 7 * COL_W + COL_W / 2,
    fromX: 7 * COL_W + COL_W / 2,
    row: 10,
    fromRow: 10,
    maxRow: 10,
    hopT: 0,
    dirX: 1,
    shield: false
  };
  let lanes = [], fly = null, particles = [], popups = [];
  let run = false, paused = false, destroyed = false, raf = 0, last = 0, animT = 0;

  function buildLanes(rNum) {
    const spdScale = 1 + (rNum - 1) * 0.14;
    lanes = [];
    // River rows 1..4
    const riverConfigs = [
      { row: 1, vx: 82 * spdScale, kind: "log", len: 132, count: 3 },
      { row: 2, vx: -98 * spdScale, kind: "turtle", len: 96, count: 3, diveCycle: 5.5 },
      { row: 3, vx: 112 * spdScale, kind: "log", len: 148, count: 2 },
      { row: 4, vx: -78 * spdScale, kind: "turtle", len: 112, count: 3, diveCycle: 6.5 }
    ];
    for (const cfg of riverConfigs) {
      const items = [];
      const spacing = W / cfg.count;
      for (let i = 0; i < cfg.count; i++) {
        items.push({
          x: i * spacing + (cfg.row * 37) % 60,
          w: cfg.len,
          diveOffset: i * 1.6
        });
      }
      lanes.push({ ...cfg, items });
    }

    // Road rows 6..9
    const roadConfigs = [
      { row: 6, vx: -135 * spdScale, kind: "car", w: 68, count: 3, color: "#08d9ff" },
      { row: 7, vx: 98 * spdScale, kind: "truck", w: 108, count: 2, color: "#8d35ff" },
      { row: 8, vx: -165 * spdScale, kind: "racer", w: 58, count: 3, color: "#ff218c" },
      { row: 9, vx: 110 * spdScale, kind: "car", w: 70, count: 3, color: "#ffd11a" }
    ];
    for (const cfg of roadConfigs) {
      const items = [];
      const spacing = W / cfg.count;
      for (let i = 0; i < cfg.count; i++) {
        items.push({ x: i * spacing + (cfg.row * 43) % 50, w: cfg.w });
      }
      lanes.push({ ...cfg, items });
    }
  }

  function resetFrog(keepShield = false) {
    const startX = 7 * COL_W + COL_W / 2;
    frog = {
      x: startX,
      fromX: startX,
      row: 10,
      fromRow: 10,
      maxRow: 10,
      hopT: 0,
      dirX: 1,
      shield: keepShield ? frog.shield : false
    };
  }

  function spawnFly() {
    const row = 1 + Math.floor(Math.random() * 4);
    const col = 1 + Math.floor(Math.random() * (COLS - 2));
    fly = { x: col * COL_W + COL_W / 2, y: row * ROW_H + ROW_H / 2, row, life: 10 };
  }

  function initState() {
    score = 0; round = 1; lives = 3;
    pads = [false, false, false, false, false];
    paused = false; particles = []; popups = [];
    buildLanes(1);
    resetFrog(false);
    spawnFly();
    updateHud();
  }

  function updateHud() {
    sEl.textContent = score;
    roundEl.textContent = round;
    padsEl.textContent = `${pads.filter(Boolean).length}/5`;
    lifeEl.innerHTML = [0, 1, 2].map(i => pxHeartSvg(i < lives)).join("");
    if (paused) {
      stateEl.textContent = "PAUSED";
      stateEl.dataset.state = "paused";
    } else if (frog.shield) {
      stateEl.textContent = "BUBBLE SHIELD";
      stateEl.dataset.state = "shield";
    } else if (frog.row === 10 || frog.row === 5) {
      stateEl.textContent = "SAFE BANK";
      stateEl.dataset.state = "safe";
    } else {
      stateEl.textContent = "CROSSING";
      stateEl.dataset.state = "active";
    }
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      save(best);
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function burst(x, y, col, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 120;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35, color: col });
    }
  }

  function loseLife(reason) {
    if (frog.shield) {
      frog.shield = false;
      sfx("powerup");
      burst(frog.x, frog.row * ROW_H + ROW_H / 2, "#08d9ff", 14);
      popups.push({ x: frog.x, y: frog.row * ROW_H, text: "SHIELD SAVED!", color: "#08d9ff", life: 0.85 });
      resetFrog(false);
      updateHud();
      return;
    }
    lives--;
    sfx("crash");
    burst(frog.x, frog.row * ROW_H + ROW_H / 2, "#ff218c", 14);
    popups.push({ x: frog.x, y: frog.row * ROW_H, text: reason, color: "#ff218c", life: 0.8 });
    if (lives <= 0) {
      gameOver();
    } else {
      resetFrog(false);
      updateHud();
    }
  }

  function getRenderPos() {
    const t = 1 - Math.max(0, Math.min(1, frog.hopT));
    const ease = t < 1 ? 1 - Math.pow(1 - t, 2) : 1;
    const rx = frog.fromX + (frog.x - frog.fromX) * ease;
    const rRow = frog.fromRow + (frog.row - frog.fromRow) * ease;
    return { x: rx, y: rRow * ROW_H + ROW_H / 2 };
  }

  function hop(dx, dy) {
    if (!run || paused) return;
    const nx = Math.max(COL_W / 2, Math.min(W - COL_W / 2, frog.x + dx * COL_W));
    const ny = Math.max(0, Math.min(ROWS - 1, frog.row + dy));
    if (dx !== 0) frog.dirX = dx > 0 ? 1 : -1;
    if (nx === frog.x && ny === frog.row) return;
    const cur = getRenderPos();
    frog.fromX = cur.x;
    frog.fromRow = cur.y / ROW_H - 0.5;
    frog.x = nx;
    frog.row = ny;
    frog.hopT = 1;
    sfx("jump");

    if (frog.row < frog.maxRow) {
      frog.maxRow = frog.row;
      score += 15;
    }

    // Check reaching top Lilypad Goal row (row 0)
    if (frog.row === 0) {
      let landedIdx = -1;
      for (let i = 0; i < PAD_COLS.length; i++) {
        const px = PAD_COLS[i] * COL_W + COL_W / 2;
        if (Math.abs(frog.x - px) <= COL_W * 0.65) {
          landedIdx = i;
          break;
        }
      }
      if (landedIdx >= 0 && !pads[landedIdx]) {
        pads[landedIdx] = true;
        score += 150;
        sfx("coin");
        burst(PAD_COLS[landedIdx] * COL_W + COL_W / 2, ROW_H / 2, "#8cf126", 16);
        popups.push({ x: PAD_COLS[landedIdx] * COL_W + COL_W / 2, y: ROW_H, text: "+150 PAD!", color: "#8cf126", life: 0.9 });

        if (pads.every(Boolean)) {
          round++;
          score += 400;
          pads = [false, false, false, false, false];
          buildLanes(round);
          sfx("victory");
          popups.push({ x: W / 2, y: H / 2, text: `ROUND ${round} +400!`, color: "#ffd11a", life: 1.2 });
        }
        resetFrog(frog.shield);
      } else {
        loseLife("MISSED PAD!");
        return;
      }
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
      <div class="pixel-title small-title">${rec ? "NEW RECORD!" : "SPLASHED"}</div>
      <div class="final-score">${score.toLocaleString("en-US")}</div>
      <div class="message-sub">ROUND ${round} REACHED</div>
      <button class="action-btn" id="cagain">HOP AGAIN</button>`;
    document.getElementById("cagain").onclick = start;
  }

  function isTurtleSubmerged(lane, item) {
    if (lane.kind !== "turtle" || !lane.diveCycle) return false;
    const phase = ((animT + item.diveOffset) % lane.diveCycle) / lane.diveCycle;
    return phase > 0.78;
  }

  function drawMascotHopper(cx, cy) {
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    const lv = window.DHOL_CREW?.getLevel?.(buddy) || 1;

    const hopArc = frog.hopT > 0 ? Math.sin(frog.hopT * Math.PI) : 0;
    const squashX = 1 - hopArc * 0.14;
    const squashY = 1 + hopArc * 0.18;

    ctx.save();
    // Ground drop shadow under hopper
    const shadowW = Math.max(10, Math.round(22 - hopArc * 8));
    ctx.fillStyle = "rgba(4, 7, 20, 0.55)";
    ctx.fillRect(Math.round(cx - shadowW / 2), Math.round(cy + 11), shadowW, 5);

    window.DHOL_CREW?.drawEvolutionFx?.(ctx, cx, cy - hopArc * 7, lv, theme.primary, animT * 1000, 18, buddy);
    if (frog.shield) {
      window.DHOL_CREW?.drawPixelRing?.(ctx, cx, cy - hopArc * 7, 20, "#08d9ff", 2, true, animT * 3);
    }
    const drew = window.DHOL_CREW?.drawMascotSprite?.(
      ctx,
      buddy,
      lv,
      cx,
      cy - hopArc * 7,
      34,
      animT * 1000,
      { bobAmp: 0, squashX, squashY, flipX: frog.dirX < 0 }
    );
    if (!drew) {
      ctx.fillStyle = theme.primary;
      ctx.fillRect(Math.round(cx - 12 * squashX), Math.round(cy - 12 * squashY), Math.round(24 * squashX), Math.round(24 * squashY));
    }
    ctx.restore();
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.033, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;

    if (run && !paused) {
      if (frog.hopT > 0) frog.hopT = Math.max(0, frog.hopT - dt * 8.5);

      // Update lanes
      for (const lane of lanes) {
        for (const item of lane.items) {
          item.x += lane.vx * dt;
          if (lane.vx > 0 && item.x > W + 40) item.x = -item.w - 30;
          if (lane.vx < 0 && item.x + item.w < -40) item.x = W + 30;
        }
      }

      // River & Road collisions settle once hop lands past peak
      if (frog.row >= 1 && frog.row <= 4 && frog.hopT < 0.25) {
        const lane = lanes.find(l => l.row === frog.row);
        let riding = false;
        if (lane) {
          for (const item of lane.items) {
            if (isTurtleSubmerged(lane, item)) continue;
            if (frog.x >= item.x + 6 && frog.x <= item.x + item.w - 6) {
              riding = true;
              frog.x += lane.vx * dt;
              frog.fromX += lane.vx * dt;
              break;
            }
          }
        }
        if (!riding || frog.x < 10 || frog.x > W - 10) {
          loseLife("SPLASH!");
          if (!run) { drawScene(); raf = requestAnimationFrame(loop); return; }
        }
      } else if (frog.row >= 6 && frog.row <= 9 && frog.hopT < 0.35) {
        const lane = lanes.find(l => l.row === frog.row);
        if (lane) {
          for (const item of lane.items) {
            if (frog.x + 12 > item.x && frog.x - 12 < item.x + item.w) {
              loseLife("BONK!");
              if (!run) { drawScene(); raf = requestAnimationFrame(loop); return; }
              break;
            }
          }
        }
      }

      // Gold Fly pickup
      if (fly) {
        fly.life -= dt;
        const pos = getRenderPos();
        if (Math.hypot(pos.x - fly.x, pos.y - fly.y) < 24) {
          score += 75;
          frog.shield = true;
          sfx("powerup");
          burst(fly.x, fly.y, "#ffd11a", 12);
          popups.push({ x: fly.x, y: fly.y - 10, text: "+75 SHIELD!", color: "#ffd11a", life: 0.9 });
          fly = null;
          updateHud();
        } else if (fly.life <= 0) {
          spawnFly();
        }
      } else if (Math.random() < 0.01) {
        spawnFly();
      }
    }

    particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    particles = particles.filter(p => p.life > 0);
    popups.forEach(pp => { pp.y -= 26 * dt; pp.life -= dt; });
    popups = popups.filter(pp => pp.life > 0);

    drawScene();
    raf = requestAnimationFrame(loop);
  }

  function drawScene() {
    ctx.imageSmoothingEnabled = false;

    // Row 0: Moonlit Lilypad Goal Bank
    ctx.fillStyle = "#0b2419";
    ctx.fillRect(0, 0, W, ROW_H);
    ctx.fillStyle = "#123b28";
    ctx.fillRect(0, 0, W, 6);
    // Reeds between goal bays
    for (let c = 0; c < COLS; c++) {
      if (!PAD_COLS.includes(c)) {
        const rx = c * COL_W;
        ctx.fillStyle = "#16462f";
        ctx.fillRect(rx + 6, 8, 32, ROW_H - 12);
        ctx.fillStyle = "#2b6b47";
        ctx.fillRect(rx + 12, 12, 4, 18);
        ctx.fillRect(rx + 26, 10, 4, 20);
        ctx.fillStyle = "#7a4f2b";
        ctx.fillRect(rx + 12, 8, 4, 6);
        ctx.fillRect(rx + 26, 6, 4, 6);
      }
    }
    PAD_COLS.forEach((col, i) => {
      const px = col * COL_W + COL_W / 2;
      const py = ROW_H / 2;
      // Water cove pocket
      ctx.fillStyle = "#071c3d";
      ctx.fillRect(col * COL_W + 2, 4, COL_W - 4, ROW_H - 4);
      // Pixel circular lilypad
      ctx.fillStyle = pads[i] ? "#ffd11a" : "#1d6338";
      ctx.fillRect(px - 16, py - 12, 32, 24);
      ctx.fillRect(px - 12, py - 15, 24, 30);
      ctx.fillStyle = pads[i] ? "#8cf126" : "#44b358";
      ctx.fillRect(px - 13, py - 10, 26, 20);
      ctx.fillRect(px - 10, py - 12, 20, 24);
      // Lilypad notch
      ctx.fillStyle = "#071c3d";
      ctx.fillRect(px + 2, py - 14, 7, 8);
      if (pads[i]) {
        ctx.fillStyle = "#08140d";
        ctx.font = '11px "Press Start 2P"';
        ctx.textAlign = "center";
        ctx.fillText("★", px, py + 5);
      } else {
        // Pink lotus bud
        ctx.fillStyle = "#ff218c";
        ctx.fillRect(px - 4, py - 3, 8, 6);
        ctx.fillStyle = "#ffd11a";
        ctx.fillRect(px - 2, py - 2, 4, 3);
      }
    });

    // Rows 1..4: Neon Moonlit River
    ctx.fillStyle = "#071c3d";
    ctx.fillRect(0, ROW_H, W, ROW_H * 4);
    for (let r = 1; r <= 4; r++) {
      ctx.fillStyle = r % 2 === 0 ? "#0a254f" : "#082047";
      ctx.fillRect(0, r * ROW_H, W, ROW_H);
      const drift = Math.round((animT * (r % 2 === 0 ? -18 : 22)) % 64);
      ctx.fillStyle = "#38e8ff24";
      for (let x = -64; x < W + 64; x += 64) {
        ctx.fillRect(x + drift, r * ROW_H + 10, 18, 2);
        ctx.fillRect(x + drift + 30, r * ROW_H + 30, 14, 2);
      }
    }

    // Row 5: Safe Mossy Median
    ctx.fillStyle = "#19382a";
    ctx.fillRect(0, 5 * ROW_H, W, ROW_H);
    ctx.fillStyle = "#284d3a";
    for (let x = 0; x < W; x += 33) {
      ctx.fillRect(x + 2, 5 * ROW_H + 6, 29, ROW_H - 12);
    }
    ctx.fillStyle = "#8cf12666";
    ctx.fillRect(0, 5 * ROW_H, W, 3);
    ctx.fillStyle = "#38e8ff33";
    ctx.fillRect(0, 6 * ROW_H - 3, W, 3);

    // Rows 6..9: Cyber Highway
    ctx.fillStyle = "#0f142b";
    ctx.fillRect(0, 6 * ROW_H, W, ROW_H * 4);
    for (let r = 7; r <= 9; r++) {
      const dashShift = Math.round((animT * 24) % 40);
      ctx.fillStyle = r === 8 ? "#ffd11a44" : "#38e8ff33";
      for (let x = -40; x < W + 40; x += 40) {
        ctx.fillRect(x + dashShift, r * ROW_H - 1, 20, 2);
      }
    }

    // Row 10: Starting Riverbank
    ctx.fillStyle = "#19382a";
    ctx.fillRect(0, 10 * ROW_H, W, ROW_H);
    ctx.fillStyle = "#284d3a";
    for (let x = 0; x < W; x += 33) {
      ctx.fillRect(x + 2, 10 * ROW_H + 8, 29, ROW_H - 14);
    }
    ctx.fillStyle = "#8cf12677";
    ctx.fillRect(0, 10 * ROW_H, W, 3);

    // Fireflies on safe mossy banks
    for (const f of FIREFLIES) {
      const pulse = 0.25 + 0.65 * Math.abs(Math.sin(animT * 2.2 + f.phase));
      ctx.fillStyle = `rgba(140, 241, 38, ${pulse.toFixed(2)})`;
      const fx = Math.round(f.x + Math.sin(animT + f.phase) * 5);
      const fy = Math.round(f.row * ROW_H + 14 + Math.cos(animT * 1.4 + f.phase) * 6);
      ctx.fillRect(fx, fy, 3, 3);
    }

    // Draw River Rafts & Road Vehicles
    for (const lane of lanes) {
      const ly = lane.row * ROW_H;
      for (const item of lane.items) {
        const ix = Math.round(item.x);
        if (lane.kind === "log") {
          ctx.fillStyle = "#2e1808";
          ctx.fillRect(ix - 1, ly + 7, item.w + 2, ROW_H - 14);
          ctx.fillStyle = "#6e3d1a";
          ctx.fillRect(ix, ly + 8, item.w, ROW_H - 16);
          ctx.fillStyle = "#9c5e30";
          ctx.fillRect(ix + 4, ly + 10, item.w - 8, ROW_H - 22);
          ctx.fillStyle = "#c4844e";
          ctx.fillRect(ix + 8, ly + 12, item.w - 16, 4);
          // End grain rings + rope ties
          ctx.fillStyle = "#d9a066";
          ctx.fillRect(ix + 2, ly + 12, 4, ROW_H - 24);
          ctx.fillRect(ix + item.w - 6, ly + 12, 4, ROW_H - 24);
          ctx.fillStyle = "#ffd11a";
          ctx.fillRect(ix + 20, ly + 9, 4, ROW_H - 18);
          ctx.fillRect(ix + item.w - 24, ly + 9, 4, ROW_H - 18);
        } else if (lane.kind === "turtle") {
          const sub = isTurtleSubmerged(lane, item);
          const segs = Math.max(2, Math.floor(item.w / 32));
          if (sub) {
            const rip = Math.round((animT * 8) % 4);
            for (let s = 0; s < segs; s++) {
              const tx = ix + s * 32 + 4;
              ctx.strokeStyle = "#38e8ff55";
              ctx.lineWidth = 2;
              ctx.strokeRect(tx + 2 - rip, ly + 12 - rip, 20 + rip * 2, 20 + rip * 2);
            }
          } else {
            const phase = ((animT + item.diveOffset) % lane.diveCycle) / lane.diveCycle;
            const blink = phase > 0.62 && Math.floor(animT * 10) % 2 === 0;
            const paddleOff = Math.round(Math.sin(animT * 7 + item.diveOffset) * 2);
            for (let s = 0; s < segs; s++) {
              const tx = ix + s * 32 + 4;
              // Flippers & head (facing lane.vx)
              ctx.fillStyle = "#165c36";
              ctx.fillRect(tx + 4, ly + 7 + paddleOff, 5, 5);
              ctx.fillRect(tx + 15, ly + 7 - paddleOff, 5, 5);
              ctx.fillRect(tx + 4, ly + 32 - paddleOff, 5, 5);
              ctx.fillRect(tx + 15, ly + 32 + paddleOff, 5, 5);
              ctx.fillStyle = "#8cf126";
              ctx.fillRect(lane.vx < 0 ? tx - 5 : tx + 23, ly + 18, 6, 8);
              // Shell
              ctx.fillStyle = blink ? "#ffd11a" : "#1e7a48";
              ctx.fillRect(tx + 1, ly + 10, 22, 24);
              ctx.fillStyle = blink ? "#fff3b0" : "#8cf126";
              ctx.fillRect(tx + 5, ly + 14, 14, 16);
              ctx.fillStyle = "#0e3b22";
              ctx.fillRect(tx + 9, ly + 18, 6, 8);
            }
          }
        } else {
          const forward = lane.vx > 0;
          // Tires
          ctx.fillStyle = "#040614";
          ctx.fillRect(ix + 6, ly + 5, 11, 5);
          ctx.fillRect(ix + item.w - 17, ly + 5, 11, 5);
          ctx.fillRect(ix + 6, ly + ROW_H - 10, 11, 5);
          ctx.fillRect(ix + item.w - 17, ly + ROW_H - 10, 11, 5);
          // Body outline + chassis
          ctx.fillStyle = "#040614";
          ctx.fillRect(ix - 1, ly + 7, item.w + 2, ROW_H - 14);
          ctx.fillStyle = lane.color;
          ctx.fillRect(ix, ly + 8, item.w, ROW_H - 16);
          ctx.fillStyle = "rgba(255,255,255,0.28)";
          ctx.fillRect(ix + 2, ly + 9, item.w - 4, 3);
          if (lane.kind === "truck") {
            const cabX = forward ? ix + item.w - 28 : ix + 2;
            const cargoX = forward ? ix + 2 : ix + 30;
            ctx.fillStyle = "#18143b";
            ctx.fillRect(cargoX, ly + 11, item.w - 32, ROW_H - 22);
            ctx.fillStyle = "#38e8ff";
            ctx.fillRect(cargoX + 4, ly + 19, item.w - 40, 5);
            ctx.fillStyle = "#0b122b";
            ctx.fillRect(forward ? cabX + 12 : cabX + 4, ly + 12, 10, ROW_H - 24);
          } else {
            const winX = forward ? ix + item.w - 22 : ix + 10;
            ctx.fillStyle = "#0b122b";
            ctx.fillRect(winX, ly + 12, 12, ROW_H - 24);
            ctx.fillStyle = "#38e8ff88";
            ctx.fillRect(winX + 2, ly + 14, 8, ROW_H - 28);
            if (lane.kind === "racer") {
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(ix + 4, ly + 19, item.w - 8, 5);
            }
          }
          // Headlights + taillights
          const headX = forward ? ix + item.w - 3 : ix;
          const tailX = forward ? ix : ix + item.w - 3;
          ctx.fillStyle = "#ffd11a";
          ctx.fillRect(headX, ly + 11, 3, 5);
          ctx.fillRect(headX, ly + ROW_H - 16, 3, 5);
          ctx.fillStyle = "#ff218c";
          ctx.fillRect(tailX, ly + 12, 3, 4);
          ctx.fillRect(tailX, ly + ROW_H - 16, 3, 4);
        }
      }
    }

    // Gold Fly
    if (fly) {
      const fy = Math.round(fly.y + Math.sin(animT * 8) * 3);
      const wing = Math.floor(animT * 24) % 2 === 0 ? 1 : 0;
      ctx.fillStyle = "#ffd11a33";
      ctx.fillRect(Math.round(fly.x - 9), fy - 9, 18, 18);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(fly.x - 9), fy - 4 - wing, 5, 5);
      ctx.fillRect(Math.round(fly.x + 4), fy - 4 - wing, 5, 5);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(Math.round(fly.x - 5), fy - 5, 10, 10);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(fly.x - 2), fy - 2, 4, 4);
    }

    // Mascot Hopper (smooth interpolated position)
    const pos = getRenderPos();
    drawMascotHopper(Math.round(pos.x), Math.round(pos.y));

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / 0.35);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 3, 3);
    }
    ctx.globalAlpha = 1;

    for (const pp of popups) {
      ctx.globalAlpha = Math.max(0, pp.life);
      ctx.font = '9px "Press Start 2P"';
      ctx.textAlign = "center";
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, Math.round(pp.x), Math.round(pp.y));
    }
    ctx.globalAlpha = 1;

    // Subtle bottom-right mascot badge
    const activeBuddy = getActiveBuddy();
    const activeLv = window.DHOL_CREW?.getLevel?.(activeBuddy) || 1;
    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.font = '7px "Silkscreen", monospace';
    ctx.textAlign = "right";
    ctx.fillStyle = "#dfe5f4";
    ctx.fillText(`${activeBuddy.toUpperCase()} · LV${activeLv}`, W - 8, H - 7);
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
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " ", "p", "enter"].includes(k)) {
      e.preventDefault();
    }
    if (k === "p") togglePause();
    else if ((k === "arrowup" || k === "w") && run) hop(0, -1);
    else if ((k === "arrowdown" || k === "s") && run) hop(0, 1);
    else if ((k === "arrowleft" || k === "a") && run) hop(-1, 0);
    else if ((k === "arrowright" || k === "d") && run) hop(1, 0);
    else if ((k === "enter" || k === " ") && !run) start();
  };

  document.getElementById("cst").onclick = start;
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };
  restartBtn.onclick = () => { restartBtn.blur(); start(); };

  document.querySelectorAll("[data-cr]").forEach(b => {
    const act = b.dataset.cr;
    b.onpointerdown = () => {
      if (!run) { start(); return; }
      if (act === "up") hop(0, -1);
      else if (act === "down") hop(0, 1);
      else if (act === "left") hop(-1, 0);
      else if (act === "right") hop(1, 0);
    };
  });

  window.addEventListener("keydown", onKeyDown);

  initState();
  last = performance.now();
  raf = requestAnimationFrame(loop);

  return () => {
    destroyed = true;
    run = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKeyDown);
  };
}
