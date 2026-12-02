const key = "bubble";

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
  id: "bubble",
  title: "BUBBLE BURST",
  name: "Bubble Burst",
  description: "Pop neon orbs with your mascot cannon, chain combos, and unleash Prism Bombs.",
  category: "puzzle",
  art: "BUBBLE",
  thumbnail: "",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = bubble();
}
export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function bubble() {
  const COLS = 8, ROWS = 9, CELL = 44, ROWH = CELL * 0.87, MX = 22, MY = 22;
  const W = Math.round(COLS * CELL + CELL / 2 + MX * 2 - CELL * 0.2);
  const H = Math.round(MY + ROWS * ROWH + 150);
  const PALETTE = [
    { c: "#ff218c", g: "#ff9fd0", d: "#b0105c" },
    { c: "#08d9ff", g: "#aef6ff", d: "#0587a3" },
    { c: "#8cf126", g: "#d5ffad", d: "#559e0d" },
    { c: "#ffd11a", g: "#fff4b3", d: "#b38b00" }
  ];
  const SPECIAL_PRISM = 4; // matches any color cluster
  const SPECIAL_BOMB = 5;  // blasts surrounding orbs
  const DANGER_ROW = ROWS - 3;
  const SHOTS_PER_ROW = 6;

  const GUNNER_THEMES = {
    bit: { name: "BIT", primary: "#08d9ff" },
    glow: { name: "GLOW", primary: "#ff218c" },
    spark: { name: "SPARK", primary: "#8cf126" },
    rex: { name: "REX", primary: "#ff9e18" },
    nova: { name: "NOVA", primary: "#ffd11a" },
    void: { name: "VOID", primary: "#a855f7" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return GUNNER_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  shell(`
    <div class="hud">
      <span>SCORE <b id="bs">0</b></span>
      <span>WAVE <b id="bw">1</b></span>
      <span>COMBO <b id="bcm">x1</b></span>
      <span>NEXT ROW <b id="bnr">${SHOTS_PER_ROW}</b></span>
      <span>BEST <b id="bbest">${readScore("bubble")}</b></span>
    </div>
    <div class="neon-wrap bubble-wrap">
      <canvas id="bcv" class="game-canvas" width="${W}" height="${H}"></canvas>
      <div class="center-message" id="bo">
        <div class="pixel-title small-title">BUBBLE<br>BURST</div>
        <div class="message-sub">MASCOT CANNON · COMBO CHAINS · PRISM & BOMB ORBS</div>
        <button class="action-btn" id="bn">START</button>
      </div>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="bpause">PAUSE (P)</button>
      <button class="action-btn small ghost" id="brestart">RESTART</button>
    </div>
    <div class="game-touch bubble-touch">
      <button data-a="left">◀ AIM</button>
      <button data-a="swap">⇄ SWAP</button>
      <button data-a="fire">● FIRE</button>
      <button data-a="right">AIM ▶</button>
    </div>
  `, "Controls: Move mouse (or ← →) to aim, Space/Click to fire, Shift/C (or click SWAP orb) to swap colors. Chain pops for x4 combos and earn ★ Prism & ✸ Bomb orbs! P to pause.");

  const c = document.getElementById("bcv");
  const x = c.getContext("2d");
  const sEl = document.getElementById("bs");
  const wEl = document.getElementById("bw");
  const cmEl = document.getElementById("bcm");
  const nrEl = document.getElementById("bnr");
  const bestEl = document.getElementById("bbest");
  const o = document.getElementById("bo");
  const pauseBtn = document.getElementById("bpause");
  const restartBtn = document.getElementById("brestart");

  let grid = {};
  let run = false, paused = false, destroyed = false, raf = 0, last = 0, animT = 0;
  let score = 0, best = readScore("bubble"), wave = 1, combo = 1, shotsFired = 0, shotsLeft = SHOTS_PER_ROW;
  let aim = 0, recoil = 0;
  const shooterX = W / 2, shooterY = H - 70;
  let current = 0, next = 0;
  let proj = null;
  let popFx = [], rings = [], popups = [];

  function cellPos(r, cIdx) {
    const offset = (r % 2) ? CELL / 2 : 0;
    return { x: MX + cIdx * CELL + offset + CELL / 2, y: MY + r * ROWH + CELL / 2 };
  }
  function maxColsForRow(r) { return COLS - (r % 2 ? 1 : 0); }
  function nearestCell(px, py) {
    let r = Math.round((py - MY - CELL / 2) / ROWH);
    r = Math.max(0, Math.min(ROWS - 1, r));
    const offset = (r % 2) ? CELL / 2 : 0;
    let cIdx = Math.round((px - MX - offset - CELL / 2) / CELL);
    cIdx = Math.max(0, Math.min(maxColsForRow(r) - 1, cIdx));
    return [r, cIdx];
  }
  function neighbors(r, cIdx) {
    if (r % 2 === 0) {
      return [[r, cIdx - 1], [r, cIdx + 1], [r - 1, cIdx - 1], [r - 1, cIdx], [r + 1, cIdx - 1], [r + 1, cIdx]];
    }
    return [[r, cIdx - 1], [r, cIdx + 1], [r - 1, cIdx], [r - 1, cIdx + 1], [r + 1, cIdx], [r + 1, cIdx + 1]];
  }
  function key2(r, cIdx) { return r + "," + cIdx; }
  function inBounds(r, cIdx) { return r >= 0 && r < ROWS && cIdx >= 0 && cIdx < maxColsForRow(r); }

  function colorsInPlay() {
    const set = new Set();
    for (const k in grid) {
      if (grid[k] < 4) set.add(grid[k]);
    }
    return set.size ? [...set] : [0, 1, 2, 3];
  }
  function randomColor() {
    const pool = colorsInPlay();
    if (shotsFired > 0 && shotsFired % 11 === 0) return SPECIAL_PRISM;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function fillWave(rowsCount = 4) {
    grid = {};
    for (let r = 0; r < rowsCount; r++) {
      for (let cIdx = 0; cIdx < maxColsForRow(r); cIdx++) {
        grid[key2(r, cIdx)] = Math.floor(Math.random() * 4);
      }
    }
  }

  function updateHud() {
    sEl.textContent = score;
    wEl.textContent = wave;
    cmEl.textContent = `x${combo}`;
    nrEl.textContent = shotsLeft;
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      save(best);
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function reset() {
    wave = 1; score = 0; combo = 1; shotsFired = 0; shotsLeft = SHOTS_PER_ROW;
    proj = null; popFx = []; rings = []; popups = []; recoil = 0; paused = false;
    fillWave(4);
    current = randomColor();
    next = randomColor();
    aim = 0;
    updateHud();
  }

  function start() {
    cancelAnimationFrame(raf);
    reset();
    run = true;
    o.classList.add("hidden");
    last = performance.now();
    sfx("powerup");
    updateHud();
    raf = requestAnimationFrame(loop);
  }

  function togglePause() {
    if (!run) return;
    paused = !paused;
    sfx("pop");
    updateHud();
  }

  function swapOrb() {
    if (!run || paused || proj) return;
    [current, next] = [next, current];
    sfx("dash");
  }

  function shiftRowsDown() {
    const newGrid = {};
    for (const k in grid) {
      const [r, cIdx] = k.split(",").map(Number);
      const nr = r + 1;
      const nc = Math.min(cIdx, maxColsForRow(nr) - 1);
      if (newGrid[nr + "," + nc] === undefined) {
        newGrid[nr + "," + nc] = grid[k];
      }
    }
    for (let cIdx = 0; cIdx < COLS; cIdx++) {
      if (Math.random() < 0.82) newGrid["0," + cIdx] = Math.floor(Math.random() * 4);
    }
    grid = newGrid;
  }

  function maxRowInPlay() {
    let mr = 0;
    for (const k in grid) {
      const r = +k.split(",")[0];
      if (r > mr) mr = r;
    }
    return mr;
  }

  function checkDanger() {
    for (const k in grid) {
      const r = +k.split(",")[0];
      if (r >= DANGER_ROW) return true;
    }
    return false;
  }

  function floodSameColor(r, cIdx, color) {
    const seen = new Set(), stack = [[r, cIdx]], out = [];
    seen.add(key2(r, cIdx));
    while (stack.length) {
      const [cr, cc2] = stack.pop();
      out.push([cr, cc2]);
      for (const [nr, nc] of neighbors(cr, cc2)) {
        const nk = key2(nr, nc);
        if (inBounds(nr, nc) && !seen.has(nk) && grid[nk] === color) {
          seen.add(nk);
          stack.push([nr, nc]);
        }
      }
    }
    return out;
  }

  function removeFloating() {
    const connected = new Set();
    const stack = [];
    for (let cIdx = 0; cIdx < COLS; cIdx++) {
      const k = key2(0, cIdx);
      if (grid[k] !== undefined) { connected.add(k); stack.push([0, cIdx]); }
    }
    while (stack.length) {
      const [cr, cc2] = stack.pop();
      for (const [nr, nc] of neighbors(cr, cc2)) {
        const nk = key2(nr, nc);
        if (inBounds(nr, nc) && grid[nk] !== undefined && !connected.has(nk)) {
          connected.add(nk);
          stack.push([nr, nc]);
        }
      }
    }
    let dropped = 0;
    for (const k in grid) {
      if (!connected.has(k)) {
        const [r, cIdx] = k.split(",").map(Number);
        const p = cellPos(r, cIdx);
        popFx.push({ x: p.x, y: p.y, color: grid[k], life: 1, fall: true });
        delete grid[k];
        dropped++;
      }
    }
    return dropped;
  }

  function addRing(xp, yp, color, maxR = 46) {
    rings.push({ x: xp, y: yp, r: 6, maxR, color, life: 0.34, maxLife: 0.34 });
  }

  function placeProjectile() {
    const [r, cIdx] = nearestCell(proj.x, proj.y);
    let target = null;
    if (grid[key2(r, cIdx)] === undefined) {
      target = [r, cIdx];
    } else {
      const seen = new Set([key2(r, cIdx)]);
      const stack = [[r, cIdx]];
      outer:
      while (stack.length) {
        const [cr, cc2] = stack.shift();
        for (const [nr, nc] of neighbors(cr, cc2)) {
          const nk = key2(nr, nc);
          if (!inBounds(nr, nc) || seen.has(nk)) continue;
          seen.add(nk);
          if (grid[nk] === undefined) { target = [nr, nc]; break outer; }
          stack.push([nr, nc]);
        }
        if (seen.size > 40) break;
      }
    }

    const shotColor = proj.color;
    proj = null;

    if (!target) {
      grid[key2(r, cIdx)] = shotColor < 4 ? shotColor : 0;
      return true;
    }

    const [tr, tc] = target;
    const hitPos = cellPos(tr, tc);

    if (shotColor === SPECIAL_BOMB) {
      // Blast target + all adjacent cells
      const blastCells = [[tr, tc], ...neighbors(tr, tc)];
      let blasted = 0;
      blastCells.forEach(([br, bc]) => {
        const bk = key2(br, bc);
        if (inBounds(br, bc) && grid[bk] !== undefined) {
          const p = cellPos(br, bc);
          popFx.push({ x: p.x, y: p.y, color: grid[bk], life: 1, fall: false });
          delete grid[bk];
          blasted++;
        }
      });
      const dropped = removeFloating();
      const pts = (blasted * 25 + dropped * 30) * combo;
      score += pts;
      combo = Math.min(4, combo + 1);
      sfx("crash");
      addRing(hitPos.x, hitPos.y, "#ff218c", 80);
      popups.push({ x: hitPos.x, y: hitPos.y, text: `BOOM! +${pts}`, color: "#ff218c", life: 0.95 });
    } else if (shotColor === SPECIAL_PRISM) {
      // Prism adopts the largest matching neighbor color
      let bestGroup = [];
      for (const [nr, nc] of neighbors(tr, tc)) {
        const nk = key2(nr, nc);
        if (inBounds(nr, nc) && grid[nk] !== undefined && grid[nk] < 4) {
          const g = floodSameColor(nr, nc, grid[nk]);
          if (g.length > bestGroup.length) bestGroup = g;
        }
      }
      if (bestGroup.length >= 2) {
        bestGroup.forEach(([gr, gc]) => {
          const p = cellPos(gr, gc);
          popFx.push({ x: p.x, y: p.y, color: grid[key2(gr, gc)], life: 1, fall: false });
          delete grid[key2(gr, gc)];
        });
        const dropped = removeFloating();
        const pts = (bestGroup.length * 20 + dropped * 25) * combo;
        score += pts;
        combo = Math.min(4, combo + 1);
        sfx("clear");
        addRing(hitPos.x, hitPos.y, "#ffd11a", 65);
        popups.push({ x: hitPos.x, y: hitPos.y, text: `PRISM! +${pts}`, color: "#ffd11a", life: 0.95 });
      } else {
        grid[key2(tr, tc)] = randomColor() % 4;
        combo = 1;
        sfx("step");
      }
    } else {
      grid[key2(tr, tc)] = shotColor;
      const group = floodSameColor(tr, tc, shotColor);
      if (group.length >= 3) {
        group.forEach(([gr, gc]) => {
          const p = cellPos(gr, gc);
          popFx.push({ x: p.x, y: p.y, color: grid[key2(gr, gc)], life: 1, fall: false });
          delete grid[key2(gr, gc)];
        });
        const popPts = group.length * 15 * combo;
        score += popPts;
        const dropped = removeFloating();
        const dropPts = dropped * 25 * combo;
        score += dropPts;
        combo = Math.min(4, combo + 1);

        // Reward big pops / combos with a Bomb orb next!
        if ((group.length >= 5 || dropped >= 3) && next < 4) {
          next = SPECIAL_BOMB;
          popups.push({ x: shooterX + 74, y: shooterY - 32, text: "BOMB READY!", color: "#ff218c", life: 0.9 });
        }

        sfx(dropped >= 2 ? "clear" : "pop");
        addRing(hitPos.x, hitPos.y, PALETTE[shotColor].c, 48);
        popups.push({
          x: hitPos.x,
          y: hitPos.y,
          text: `+${popPts + dropPts}${combo > 2 ? ` x${combo - 1}` : ""}${dropped ? " DROP!" : ""}`,
          color: "#8cf126",
          life: 0.9
        });
      } else {
        combo = 1;
        sfx("step");
      }
    }

    if (Object.keys(grid).length === 0) {
      wave++;
      score += 500;
      shotsLeft = Math.max(4, SHOTS_PER_ROW - Math.floor((wave - 1) / 2));
      fillWave(Math.min(5, 4 + Math.floor((wave - 1) / 2)));
      sfx("victory");
      popups.push({ x: W / 2, y: H / 2 - 40, text: `WAVE ${wave}! +500`, color: "#ffd11a", life: 1.3 });
    }

    updateHud();
    return checkDanger();
  }

  function endGame() {
    run = false;
    paused = false;
    sfx("gameover");
    const record = save(score);
    if (record) best = score;
    updateHud();
    o.classList.remove("hidden");
    o.innerHTML = `<div class="pixel-title small-title">${record ? "NEW RECORD!" : "CEILING FELL!"}</div>
      <div class="final-score">${score}</div>
      <div class="message-sub">WAVE ${wave} REACHED</div>
      <button class="action-btn" id="bagain">PLAY AGAIN</button>`;
    document.getElementById("bagain").onclick = start;
  }

  function fire() {
    if (!run) { start(); return; }
    if (paused || proj) return;
    const dx = Math.sin(aim), dy = -Math.cos(aim);
    const speed = 660;
    proj = { x: shooterX, y: shooterY, vx: dx * speed, vy: dy * speed, color: current };
    recoil = 1;
    shotsFired++;
    sfx("shoot");
  }

  function drawBubble(px, py, colorIdx, scale = 1, alpha = 1) {
    x.save();
    x.globalAlpha = alpha;
    x.translate(px, py);
    x.scale(scale, scale);

    if (colorIdx === SPECIAL_PRISM) {
      const hue = (animT * 180) % 360;
      x.fillStyle = `hsla(${hue}, 100%, 65%, 0.28)`;
      x.beginPath(); x.arc(0, 0, CELL * 0.48, 0, Math.PI * 2); x.fill();
      x.fillStyle = `hsl(${hue}, 95%, 60%)`;
      x.beginPath(); x.arc(0, 0, CELL * 0.41, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#ffffff";
      x.font = '11px "Press Start 2P"';
      x.textAlign = "center";
      x.fillText("★", 0, 5);
      x.restore();
      return;
    }

    if (colorIdx === SPECIAL_BOMB) {
      x.fillStyle = "rgba(255, 33, 140, 0.34)";
      x.beginPath(); x.arc(0, 0, CELL * 0.49, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#1a0b24";
      x.strokeStyle = "#ff218c";
      x.lineWidth = 2.5;
      x.beginPath(); x.arc(0, 0, CELL * 0.4, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = "#ffd11a";
      x.font = '11px "Press Start 2P"';
      x.textAlign = "center";
      x.fillText("✸", 0, 5);
      x.restore();
      return;
    }

    const col = PALETTE[colorIdx % PALETTE.length];
    x.fillStyle = col.c + "26";
    x.beginPath(); x.arc(0, 0, CELL * 0.47, 0, Math.PI * 2); x.fill();
    x.fillStyle = col.c;
    x.beginPath(); x.arc(0, 0, CELL * 0.41, 0, Math.PI * 2); x.fill();
    x.strokeStyle = col.d;
    x.lineWidth = 1.5;
    x.stroke();
    x.fillStyle = col.g;
    x.globalAlpha = alpha * 0.9;
    x.beginPath(); x.arc(-CELL * 0.13, -CELL * 0.14, CELL * 0.13, 0, Math.PI * 2); x.fill();
    x.restore();
  }

  function drawMascotGunner() {
    const buddy = getActiveBuddy();
    const theme = GUNNER_THEMES[buddy];
    const ex = Math.sin(aim) * 4;
    const ey = -Math.cos(aim) * 2;
    const kick = recoil * 7;

    // Aim trajectory line
    x.save();
    x.setLineDash([5, 6]);
    const aimColor = current === SPECIAL_PRISM ? "#ffd11a77" : current === SPECIAL_BOMB ? "#ff218c88" : PALETTE[current].c + "66";
    x.strokeStyle = aimColor;
    x.lineWidth = 2;
    let tx = shooterX, ty = shooterY, vx = Math.sin(aim) * 9, vy = -Math.cos(aim) * 9;
    x.beginPath(); x.moveTo(tx, ty);
    for (let i = 0; i < 64; i++) {
      tx += vx; ty += vy;
      if (tx < CELL * 0.42 || tx > W - CELL * 0.42) vx *= -1;
      if (ty < MY) break;
      x.lineTo(tx, ty);
    }
    x.stroke();
    x.setLineDash([]);
    x.restore();

    // Cannon barrel
    x.save();
    x.translate(shooterX, shooterY);
    x.rotate(aim);
    x.fillStyle = "#1b214d";
    x.fillRect(-10, -52 + kick, 20, 40);
    x.fillStyle = theme.primary;
    x.fillRect(-10, -52 + kick, 20, 7);
    x.restore();

    // Mascot Pilot sitting behind cannon base
    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const evoScale = [0.85, 1.0, 1.08, 1.15, 1.24][evoLv - 1] || 1;
    x.save();
    x.translate(shooterX, shooterY + 6);
    window.DHOL_CREW?.drawEvolutionFx?.(x, 0, 0, evoLv, theme.primary, animT * 1000, 26);
    x.scale(evoScale, evoScale);
    x.fillStyle = theme.primary + "22";
    x.beginPath(); x.arc(0, 0, 32, 0, Math.PI * 2); x.fill();

    if (buddy === "glow") {
      x.fillStyle = "#ff218c";
      x.beginPath();
      x.arc(0, -2, 22, Math.PI, 0);
      x.lineTo(22, 18); x.lineTo(-22, 18); x.closePath();
      x.fill();
      x.fillStyle = "#ffffff";
      x.beginPath(); x.arc(-8, -3, 5, 0, Math.PI * 2); x.arc(8, -3, 5, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#0a0e29";
      x.beginPath(); x.arc(-8 + ex * 0.6, -3 + ey, 2.4, 0, Math.PI * 2); x.arc(8 + ex * 0.6, -3 + ey, 2.4, 0, Math.PI * 2); x.fill();
    } else if (buddy === "spark") {
      x.fillStyle = "#ffd11a";
      x.beginPath();
      x.moveTo(-14, -18); x.lineTo(-22, -30); x.lineTo(-6, -20);
      x.moveTo(14, -18); x.lineTo(22, -30); x.lineTo(6, -20);
      x.fill();
      x.fillStyle = "#8cf126";
      x.fillRect(-21, -18, 42, 34);
      x.fillStyle = "#091408";
      x.fillRect(-11 + ex * 0.5, -8 + ey, 6, 6);
      x.fillRect(5 + ex * 0.5, -8 + ey, 6, 6);
    } else if (buddy === "rex") {
      x.fillStyle = "#ffd11a";
      x.fillRect(-25, -12, 6, 8); x.fillRect(-25, 0, 6, 8);
      x.fillStyle = "#ff9e18";
      x.fillRect(-20, -18, 40, 34);
      x.fillStyle = "#12163a";
      x.fillRect(-19, -12, 38, 12);
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.strokeRect(-19, -12, 38, 12);
      x.fillStyle = "#ffd11a";
      x.fillRect(-10 + ex * 0.5, -8 + ey, 5, 5);
      x.fillRect(5 + ex * 0.5, -8 + ey, 5, 5);
    } else if (buddy === "nova") {
      // NOVA Star Fox Gunner
      x.fillStyle = "#ffd11a";
      x.beginPath();
      x.moveTo(-14, -17); x.lineTo(-21, -32); x.lineTo(-5, -19);
      x.moveTo(14, -17); x.lineTo(21, -32); x.lineTo(5, -19);
      x.fill();
      x.fillStyle = "#ffd11a";
      x.fillRect(-21, -18, 42, 34);
      x.fillStyle = "#0a102d";
      x.fillRect(-15, -12, 30, 14);
      x.fillStyle = "#08d9ff";
      x.fillRect(-10 + ex * 0.5, -7 + ey, 5, 5);
      x.fillRect(5 + ex * 0.5, -7 + ey, 5, 5);
    } else if (buddy === "void") {
      // VOID Abyssal Wyrm Gunner
      x.fillStyle = "#d8b4fe";
      x.beginPath();
      x.moveTo(-14, -17); x.lineTo(-23, -33); x.lineTo(-4, -19);
      x.moveTo(14, -17); x.lineTo(23, -33); x.lineTo(4, -19);
      x.fill();
      x.fillStyle = "#a855f7";
      x.fillRect(-21, -18, 42, 34);
      x.fillStyle = "#0b061a";
      x.fillRect(-15, -12, 30, 14);
      x.fillStyle = "#ff218c";
      x.fillRect(-10 + ex * 0.5, -7 + ey, 5, 5);
      x.fillRect(5 + ex * 0.5, -7 + ey, 5, 5);
    } else {
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, -18); x.lineTo(0, -28); x.stroke();
      x.fillStyle = "#ffd11a";
      x.beginPath(); x.arc(0, -29, 3.5, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#08d9ff";
      x.fillRect(-21, -18, 42, 34);
      x.fillStyle = "#090f2b";
      x.fillRect(-15, -12, 30, 14);
      x.fillStyle = "#ffffff";
      x.fillRect(-10 + ex * 0.5, -7 + ey, 5, 5);
      x.fillRect(5 + ex * 0.5, -7 + ey, 5, 5);
    }
    x.restore();

    const bx = Math.sin(aim) * (46 - kick), by = -Math.cos(aim) * (46 - kick);
    drawBubble(shooterX + bx, shooterY + by, current);

    // SWAP orb box
    x.save();
    x.translate(shooterX + 78, shooterY + 2);
    x.strokeStyle = "#2f3666";
    x.lineWidth = 1;
    x.strokeRect(-22, -28, 44, 48);
    x.font = "8px 'DM Mono'";
    x.fillStyle = "#9ca5c8";
    x.textAlign = "center";
    x.fillText("SWAP", 0, -17);
    x.restore();
    drawBubble(shooterX + 78, shooterY + 4, next, 0.62);

    // Active mascot gunner label
    x.font = '8px "DM Mono", monospace';
    x.fillStyle = theme.primary + "cc";
    x.textAlign = "left";
    x.fillText(`GUNNER: ${theme.name}`, 14, H - 12);
  }

  function renderScene(t) {
    x.fillStyle = "#070a20";
    x.fillRect(0, 0, W, H);
    x.strokeStyle = "#101538";
    x.lineWidth = 1;
    for (let i = 0; i < W; i += CELL) {
      x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke();
    }

    const nearDanger = maxRowInPlay() >= DANGER_ROW - 1;
    const dangerAlpha = nearDanger ? (0.28 + Math.abs(Math.sin(t / 150)) * 0.5) : 0.18;
    x.fillStyle = `rgba(255, 33, 140, ${dangerAlpha})`;
    x.fillRect(0, MY + DANGER_ROW * ROWH, W, 4);

    for (const k in grid) {
      const [r, cIdx] = k.split(",").map(Number);
      const p = cellPos(r, cIdx);
      drawBubble(p.x, p.y, grid[k]);
    }

    rings.forEach(r => {
      x.globalAlpha = Math.max(0, r.life / r.maxLife);
      x.strokeStyle = r.color;
      x.lineWidth = 2.5;
      x.beginPath(); x.arc(r.x, r.y, r.r, 0, Math.PI * 2); x.stroke();
    });
    x.globalAlpha = 1;

    popFx.forEach(f => {
      drawBubble(f.x, f.y, f.color, 1 + (1 - f.life) * 0.6, Math.max(0, f.life));
    });

    if (proj) {
      drawBubble(proj.x, proj.y, proj.color);
    }

    drawMascotGunner();

    popups.forEach(pp => {
      x.globalAlpha = Math.max(0, pp.life);
      x.font = '9px "Press Start 2P"';
      x.textAlign = "center";
      x.fillStyle = pp.color;
      x.fillText(pp.text, pp.x, pp.y);
    });
    x.globalAlpha = 1;

    if (paused && run) {
      x.fillStyle = "rgba(5, 8, 28, 0.72)";
      x.fillRect(0, 0, W, H);
      x.fillStyle = "#ffd11a";
      x.font = '18px "Press Start 2P"';
      x.textAlign = "center";
      x.fillText("PAUSED", W / 2, H / 2 - 4);
      x.fillStyle = "#08d9ff";
      x.font = '10px "DM Mono"';
      x.fillText("PRESS P TO RESUME", W / 2, H / 2 + 22);
    }
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.032, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;
    if (recoil > 0) recoil = Math.max(0, recoil - dt * 7);

    if (run && !paused) {
      popFx = popFx.filter(f => f.life > 0);
      popFx.forEach(f => {
        f.life -= dt * 2.2;
        if (f.fall) f.y += dt * 260;
      });
      rings.forEach(r => { r.life -= dt; r.r = r.maxR * (1 - Math.max(0, r.life / r.maxLife)); });
      rings = rings.filter(r => r.life > 0);

      if (proj) {
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        if (proj.x < CELL * 0.42) { proj.x = CELL * 0.42; proj.vx *= -1; sfx("step"); }
        if (proj.x > W - CELL * 0.42) { proj.x = W - CELL * 0.42; proj.vx *= -1; sfx("step"); }

        let hit = proj.y <= MY + CELL * 0.42;
        if (!hit) {
          for (const k in grid) {
            const [r, cIdx] = k.split(",").map(Number);
            const p = cellPos(r, cIdx);
            const dx = p.x - proj.x, dy = p.y - proj.y;
            if (dx * dx + dy * dy < (CELL * 0.82) * (CELL * 0.82)) { hit = true; break; }
          }
        }
        if (hit) {
          const danger = placeProjectile();
          shotsLeft--;
          if (shotsLeft <= 0) {
            shiftRowsDown();
            shotsLeft = Math.max(4, SHOTS_PER_ROW - Math.floor((wave - 1) / 2));
          }
          current = next;
          next = randomColor();
          updateHud();
          if (danger || checkDanger()) { endGame(); }
        }
      }

      popups.forEach(pp => { pp.y -= 28 * dt; pp.life -= dt; });
      popups = popups.filter(pp => pp.life > 0);
    }

    renderScene(t);
    raf = requestAnimationFrame(loop);
  }

  function canvasCoords(clientX, clientY) {
    const rect = c.getBoundingClientRect();
    return {
      px: (clientX - rect.left) * (c.width / rect.width),
      py: (clientY - rect.top) * (c.height / rect.height)
    };
  }

  function setAimFromPointer(clientX) {
    const { px } = canvasCoords(clientX, 0);
    const a = Math.atan2(px - shooterX, shooterY - MY);
    aim = Math.max(-1.15, Math.min(1.15, a * 0.58));
  }

  c.addEventListener("pointermove", e => setAimFromPointer(e.clientX));
  c.addEventListener("pointerdown", e => {
    const { px, py } = canvasCoords(e.clientX, e.clientY);
    if (run && Math.abs(px - (shooterX + 78)) < 28 && Math.abs(py - (shooterY + 2)) < 30) {
      swapOrb();
      return;
    }
    setAimFromPointer(e.clientX);
    fire();
  });

  const onKeyDown = e => {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    if (k === "p") { e.preventDefault(); togglePause(); return; }
    if (e.key === "ArrowLeft" || k === "a") { e.preventDefault(); aim = Math.max(-1.15, aim - 0.08); }
    if (e.key === "ArrowRight" || k === "d") { e.preventDefault(); aim = Math.min(1.15, aim + 0.08); }
    if (e.key === "Shift" || k === "c") { e.preventDefault(); swapOrb(); }
    if (e.key === " ") { e.preventDefault(); fire(); }
    if (e.key === "Enter" && !run) { e.preventDefault(); start(); }
  };

  window.addEventListener("keydown", onKeyDown);
  document.getElementById("bn").onclick = start;
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };
  restartBtn.onclick = () => { restartBtn.blur(); start(); };

  document.querySelectorAll(".bubble-touch button").forEach(b => b.onclick = () => {
    b.blur();
    const a = b.dataset.a;
    if (a === "left") aim = Math.max(-1.15, aim - 0.15);
    else if (a === "right") aim = Math.min(1.15, aim + 0.15);
    else if (a === "swap") swapOrb();
    else fire();
  });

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
