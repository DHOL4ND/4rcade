const key = "runner";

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
  id: "runner",
  title: "STAR RUNNER",
  name: "Star Runner",
  description: "Dash, double-jump, and collect star streaks with your active mascot.",
  category: "arcade",
  art: "RUNNER",
  thumbnail: "",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = runner();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function runner() {
  const W = 640, H = 320, GY = 246;
  shell(`
    <div class="hud">
      <span>SCORE <b id="rs">0</b></span>
      <span>STARS <b id="rc">0</b></span>
      <span>STREAK <b id="rst">x1</b></span>
      <span>STATUS <b id="rstat">READY</b></span>
      <span>BEST <b id="rbest">${readScore("runner")}</b></span>
    </div>
    <div class="neon-wrap runner-wrap">
      <canvas id="rcv" class="game-canvas" width="${W}" height="${H}"></canvas>
      <div class="center-message" id="ro">
        <div class="pixel-title small-title">STAR<br>RUNNER</div>
        <div class="message-sub">DOUBLE JUMP · AIR DASH (SHIFT) · MAGNET & SHIELDS</div>
        <button class="action-btn" id="rn">START RUN</button>
      </div>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="rdash">⚡ DASH READY (SHIFT)</button>
      <button class="action-btn small ghost" id="rpause">PAUSE (P)</button>
    </div>
    <div class="game-touch runner-touch">
      <button data-action="jump">▲ JUMP</button>
      <button data-action="dash">⚡ DASH</button>
      <button data-action="drop">▼ DROP</button>
    </div>
  `, "Controls: Space / Up / W to jump (press again mid-air to Double Jump!) · SHIFT / E for invincible Air Dash · Down / S to fast-fall · P to pause · Grab Stars, Magnet Orbs (M), and Shields (+).");

  const c = document.getElementById("rcv");
  const x = c.getContext("2d");
  const s = document.getElementById("rs");
  const cc = document.getElementById("rc");
  const stEl = document.getElementById("rst");
  const statEl = document.getElementById("rstat");
  const bestEl = document.getElementById("rbest");
  const o = document.getElementById("ro");
  const dashBtn = document.getElementById("rdash");
  const pauseBtn = document.getElementById("rpause");

  const MASCOT_THEMES = {
    bit: { name: "BIT", primary: "#08d9ff", dashRgb: "8, 217, 255" },
    glow: { name: "GLOW", primary: "#ff218c", dashRgb: "255, 33, 140" },
    spark: { name: "SPARK", primary: "#8cf126", dashRgb: "140, 241, 38" },
    rex: { name: "REX", primary: "#ff9e18", dashRgb: "255, 158, 24" },
    nova: { name: "NOVA", primary: "#ffd11a", dashRgb: "255, 209, 26" },
    void: { name: "VOID", primary: "#a855f7", dashRgb: "168, 85, 247" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  let run = false, paused = false, destroyed = false, raf = 0, last = 0, animT = 0;
  let dist = 0, best = readScore("runner"), coins = 0, streak = 1, shield = false, magnetT = 0;
  let jumpsLeft = 2, speed = 315, vy = 0, py = GY, onGround = true, jumpAnim = 0, legPhase = 0;
  let dashT = 0, dashCd = 0;
  let obstacles = [], stars = [], particles = [], afterimages = [], rings = [], popups = [];
  let spawnGap = 0, shake = 0;
  const player = { x: 84, w: 30, h: 34 };
  const GRAV = 1950, JUMPV = -640;

  function burst(xp, yp, color, n = 8) {
    if (particles.length > 150) particles.splice(0, particles.length - 115);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 140;
      particles.push({ x: xp, y: yp, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 + Math.random() * 0.32, color });
    }
  }

  function addRing(xp, yp, color, maxR = 36) {
    rings.push({ x: xp, y: yp, r: 4, maxR, color, life: 0.3, maxLife: 0.3 });
  }

  function currentScore() {
    return Math.floor(dist / 10) + coins * 50;
  }

  function updateHud() {
    const sc = currentScore();
    s.textContent = sc;
    cc.textContent = coins;
    stEl.textContent = "x" + streak;
    const statusParts = [];
    if (shield) statusParts.push("🛡");
    if (magnetT > 0) statusParts.push(`🧲${Math.ceil(magnetT)}s`);
    statEl.textContent = statusParts.length ? statusParts.join(" ") : (dashT > 0 ? "DASH!" : "READY");
    if (sc > best) {
      best = sc;
      bestEl.textContent = best;
      save(best);
    }
    if (dashCd > 0) {
      dashBtn.textContent = `⚡ DASH ${dashCd.toFixed(1)}s`;
      dashBtn.disabled = true;
    } else {
      dashBtn.textContent = "⚡ DASH READY (SHIFT)";
      dashBtn.disabled = !run;
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function reset() {
    dist = 0; coins = 0; streak = 1; shield = false; magnetT = 0;
    jumpsLeft = 2; speed = 315; vy = 0; py = GY; onGround = true; jumpAnim = 0;
    dashT = 0; dashCd = 0; paused = false;
    obstacles = []; stars = []; particles = []; afterimages = []; rings = []; popups = [];
    spawnGap = 0.9; shake = 0;
    updateHud();
  }

  function jump() {
    if (!run) { start(); return; }
    if (paused) return;
    if (jumpsLeft > 0) {
      vy = jumpsLeft === 2 ? JUMPV : JUMPV * 0.92;
      onGround = false;
      jumpsLeft--;
      jumpAnim = 1;
      sfx("jump");
      const theme = MASCOT_THEMES[getActiveBuddy()];
      burst(player.x, py + 18, jumpsLeft === 0 ? theme.primary : "#ffd11a", 8);
      if (jumpsLeft === 0) addRing(player.x, py + 14, theme.primary, 28);
    }
  }

  function triggerDash() {
    if (!run || paused) return;
    if (dashCd > 0 || dashT > 0) return;
    const theme = MASCOT_THEMES[getActiveBuddy()];
    dashT = 0.28;
    dashCd = 2.2;
    vy = Math.min(vy, 0);
    sfx("dash");
    addRing(player.x, py, theme.primary, 40);
    burst(player.x, py, theme.primary, 12);
    popups.push({ x: player.x + 18, y: py - 24, text: "DASH!", color: theme.primary, life: 0.65 });
    updateHud();
  }

  function fastFall() {
    if (!run || paused || onGround) return;
    vy = Math.max(vy, 590);
  }

  function togglePause() {
    if (!run) return;
    paused = !paused;
    sfx("pop");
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

  function spawnObstacle() {
    const r = Math.random();
    if (dist > 1400 && r < 0.22) {
      // Hovering Cyber Drone (jump over cleanly)
      obstacles.push({ x: W + 40, w: 30, h: 24, type: "drone", hoverY: GY - 48 });
      return;
    }
    const type = r < 0.68 ? "spike" : "cluster";
    const width = type === "spike" ? 22 : 36 + Math.random() * 22;
    obstacles.push({ x: W + 40, w: width, h: type === "spike" ? 30 : 26, type });
  }

  function maybeSpawnStar() {
    const r = Math.random();
    if (r < 0.72) {
      const high = Math.random() < 0.5;
      const roll = Math.random();
      const kind = (!shield && roll < 0.08) ? "shield" : (magnetT <= 0 && roll < 0.16) ? "magnet" : roll < 0.28 ? "gem" : "star";
      stars.push({ x: W + 68 + Math.random() * 36, y: high ? GY - 98 : GY - 42, r: 9, taken: false, kind });
    }
  }

  function drawBackground(t) {
    const grad = x.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#100836");
    grad.addColorStop(0.6, "#1b1250");
    grad.addColorStop(1, "#05081c");
    x.fillStyle = grad;
    x.fillRect(0, 0, W, H);

    // Glowing synthwave moon
    x.fillStyle = "rgba(255, 33, 140, 0.14)";
    x.beginPath();
    x.arc(W * 0.78, 76, 46, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "rgba(255, 209, 26, 0.22)";
    x.beginPath();
    x.arc(W * 0.78, 76, 32, 0, Math.PI * 2);
    x.fill();

    for (let i = 0; i < 28; i++) {
      const sx = (i * 57 + (t * 0.012 * (i % 3 + 1)) % W + W) % W;
      const sy = (i * 41) % 150 + 10;
      const tw = 0.4 + Math.sin(t / 280 + i) * 0.4 + 0.3;
      x.fillStyle = `rgba(255,255,255,${Math.max(0.15, tw)})`;
      x.fillRect(sx, sy, 2, 2);
    }

    x.fillStyle = "#181a44";
    for (let i = 0; i < 6; i++) {
      const hx = ((i * 160 - (dist * 0.35) % 160) + W) % (W + 160) - 80;
      x.beginPath(); x.moveTo(hx, GY + 4); x.quadraticCurveTo(hx + 80, GY - 70, hx + 160, GY + 4); x.fill();
    }
    x.fillStyle = "#221f57";
    for (let i = 0; i < 7; i++) {
      const hx = ((i * 135 - (dist * 0.7) % 135) + W) % (W + 135) - 70;
      x.beginPath(); x.moveTo(hx, GY + 4); x.quadraticCurveTo(hx + 65, GY - 38, hx + 135, GY + 4); x.fill();
    }

    if ((speed > 430 || dashT > 0) && run) {
      x.strokeStyle = dashT > 0 ? "#ffd11a44" : "#08d9ff24";
      x.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const lx = ((i * 140 - (dist * 1.5) % 140) + W) % W;
        const ly = 42 + i * 34;
        x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + 32, ly); x.stroke();
      }
    }

    x.fillStyle = "#0c0f2c";
    x.fillRect(0, GY + 4, W, H - GY - 4);
    x.strokeStyle = "#343b7a";
    x.lineWidth = 3;
    x.beginPath(); x.moveTo(0, GY + 4); x.lineTo(W, GY + 4); x.stroke();

    x.fillStyle = "#232852";
    for (let i = -1; i < 22; i++) {
      const gx = (i * 34 - (dist % 34));
      x.fillRect(gx, GY + 10, 18, 4);
    }
  }

  function drawMascotRunner() {
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];

    // Dash afterimages
    afterimages.forEach(a => {
      x.globalAlpha = Math.max(0, a.life / 0.26) * 0.45;
      x.fillStyle = `rgb(${a.rgb})`;
      x.beginPath();
      x.arc(a.x, a.y, 14, 0, Math.PI * 2);
      x.fill();
    });
    x.globalAlpha = 1;

    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const evoScale = [0.84, 1.0, 1.08, 1.16, 1.24][evoLv - 1] || 1;

    x.save();
    x.translate(player.x, py);
    window.DHOL_CREW?.drawEvolutionFx?.(x, 0, -2, evoLv, theme.primary, animT * 1000, 18);
    const squish = jumpAnim > 0 ? 1 - jumpAnim * 0.12 : 1;
    x.scale(evoScale, squish * evoScale);
    if (dashT > 0) x.rotate(0.18);

    if (shield) {
      x.strokeStyle = "#8cf126";
      x.lineWidth = 2.5;
      x.beginPath(); x.arc(0, -2, 26, 0, Math.PI * 2); x.stroke();
    }
    if (magnetT > 0) {
      x.strokeStyle = "rgba(8, 217, 255, 0.45)";
      x.lineWidth = 1.5;
      x.setLineDash([4, 4]);
      x.beginPath(); x.arc(0, -2, 31, animT * 4, animT * 4 + Math.PI * 2); x.stroke();
      x.setLineDash([]);
    }

    const step = onGround ? Math.sin(legPhase) : 0;

    if (buddy === "glow") {
      // GLOW Phantom Runner
      const hover = Math.sin(animT * 9) * 2.5;
      x.translate(0, hover);
      x.fillStyle = "#ff218c";
      x.beginPath();
      x.arc(0, -8, 15, Math.PI, 0);
      x.lineTo(15, 16);
      x.lineTo(7, 10);
      x.lineTo(0, 17);
      x.lineTo(-7, 10);
      x.lineTo(-15, 16);
      x.closePath();
      x.fill();
      // White ghost eyes
      x.fillStyle = "#ffffff";
      x.beginPath();
      x.arc(-3, -8, 4, 0, Math.PI * 2);
      x.arc(7, -8, 4, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = "#0a0e29";
      x.fillRect(-2, -9, 2.5, 3);
      x.fillRect(8, -9, 2.5, 3);
    } else if (buddy === "spark") {
      // SPARK Volt Imp Runner
      x.fillStyle = "#ffd11a";
      x.beginPath();
      x.moveTo(-8, -22); x.lineTo(-13, -32); x.lineTo(-3, -24);
      x.moveTo(8, -22); x.lineTo(13, -32); x.lineTo(3, -24);
      x.fill();

      x.fillStyle = "#8cf126";
      x.fillRect(-13, -22, 26, 18);
      x.fillStyle = "#091408";
      x.fillRect(-5, -16, 4, 4);
      x.fillRect(5, -16, 4, 4);

      x.fillStyle = "#0a1408";
      x.strokeStyle = "#8cf126";
      x.lineWidth = 2;
      x.fillRect(-10, -4, 20, 15);
      x.strokeRect(-10, -4, 20, 15);
      x.fillStyle = "#ffd11a";
      x.fillRect(-2, 0, 4, 7);

      x.fillStyle = "#8cf126";
      x.fillRect(-9, 11 + step * 3, 6, 9 - step * 3);
      x.fillRect(3, 11 - step * 3, 6, 9 + step * 3);
    } else if (buddy === "rex") {
      // REX Turbo Dino Runner (classic dino silhouette + cyan goggles)
      x.fillStyle = "#ff9e18";
      x.fillRect(-19, 3, 8, 7); // tail
      x.fillStyle = "#ffd11a";
      x.fillRect(-15, -18, 4, 5);
      x.fillRect(-15, -10, 4, 5);

      x.fillStyle = "#ff9e18";
      x.fillRect(-12, -22, 25, 22);
      x.fillRect(7, -14, 11, 10);

      // Cyan racing goggles
      x.fillStyle = "#12163a";
      x.fillRect(-9, -18, 22, 7);
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 1.8;
      x.strokeRect(-9, -18, 22, 7);
      x.fillStyle = "#ffd11a";
      x.fillRect(4, -16, 4, 3);

      // Checkered scarf + body
      x.fillStyle = "#ffffff";
      x.fillRect(-10, 1, 5, 4);
      x.fillRect(0, 1, 5, 4);
      x.fillStyle = "#ff9e18";
      x.fillRect(-10, 0, 20, 11);

      x.fillStyle = "#d97800";
      x.fillRect(-9, 11 + step * 3, 7, 9 - step * 3);
      x.fillRect(3, 11 - step * 3, 7, 9 + step * 3);
    } else if (buddy === "nova") {
      // NOVA Star Fox Runner
      x.fillStyle = "#ffd11a";
      x.fillRect(-19, 2, 8, 6); // fox tail
      x.beginPath();
      x.moveTo(-10, -22); x.lineTo(-14, -33); x.lineTo(-2, -23);
      x.moveTo(10, -22); x.lineTo(14, -33); x.lineTo(2, -23);
      x.fill();

      x.fillStyle = "#ffd11a";
      x.fillRect(-13, -22, 26, 18);
      x.fillStyle = "#0a102d";
      x.fillRect(-8, -17, 19, 8);
      x.fillStyle = "#08d9ff";
      x.fillRect(-3, -15, 4, 4);
      x.fillRect(5, -15, 4, 4);

      x.fillStyle = "#161233";
      x.strokeStyle = "#ffd11a";
      x.lineWidth = 2;
      x.fillRect(-10, -4, 20, 15);
      x.strokeRect(-10, -4, 20, 15);
      x.fillStyle = "#08d9ff";
      x.fillRect(-2, 0, 5, 6);

      x.fillStyle = "#ffd11a";
      x.fillRect(-9, 11 + step * 3, 6, 9 - step * 3);
      x.fillRect(3, 11 - step * 3, 6, 9 + step * 3);
    } else if (buddy === "void") {
      // VOID Abyssal Wyrm Runner
      x.fillStyle = "#d8b4fe";
      x.beginPath();
      x.moveTo(-9, -22); x.lineTo(-15, -34); x.lineTo(-2, -23);
      x.moveTo(9, -22); x.lineTo(15, -34); x.lineTo(2, -23);
      x.fill();

      x.fillStyle = "#a855f7";
      x.fillRect(-13, -22, 26, 18);
      x.fillStyle = "#0b061a";
      x.fillRect(-8, -17, 19, 8);
      x.fillStyle = "#ff218c";
      x.fillRect(-3, -15, 4, 4);
      x.fillRect(5, -15, 4, 4);

      x.fillStyle = "#0f0826";
      x.strokeStyle = "#a855f7";
      x.lineWidth = 2;
      x.fillRect(-10, -4, 20, 15);
      x.strokeRect(-10, -4, 20, 15);
      x.fillStyle = "#ff218c";
      x.beginPath(); x.arc(0, 4, 3.2, 0, Math.PI * 2); x.fill();

      x.fillStyle = "#a855f7";
      x.fillRect(-9, 11 + step * 3, 6, 9 - step * 3);
      x.fillRect(3, 11 - step * 3, 6, 9 + step * 3);
    } else {
      // BIT Cyber Bot Runner
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.beginPath(); x.moveTo(0, -23); x.lineTo(0, -30); x.stroke();
      x.fillStyle = "#ffd11a";
      x.beginPath(); x.arc(0, -31, 2.8, 0, Math.PI * 2); x.fill();

      x.fillStyle = "#08d9ff";
      x.fillRect(-13, -23, 26, 19);
      x.fillStyle = "#090f2b";
      x.fillRect(-8, -19, 20, 11);
      x.fillStyle = "#ffffff";
      x.fillRect(-3, -16, 4, 4);
      x.fillRect(5, -16, 4, 4);

      x.fillStyle = "#10163b";
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.fillRect(-10, -4, 20, 15);
      x.strokeRect(-10, -4, 20, 15);
      x.fillStyle = "#ff218c";
      x.fillRect(-3, 2, 6, 4);

      x.fillStyle = "#08d9ff";
      x.fillRect(-9, 11 + step * 3, 6, 9 - step * 3);
      x.fillRect(3, 11 - step * 3, 6, 9 + step * 3);
    }

    x.restore();
  }

  function drawObstacle(ob) {
    const bx = ob.x;
    if (ob.type === "drone") {
      const cy = ob.hoverY + Math.sin(animT * 8 + ob.x * 0.05) * 4;
      x.save();
      x.translate(bx + ob.w / 2, cy);
      x.fillStyle = "#ff218c33";
      x.beginPath(); x.arc(0, 0, 20, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#ff218c";
      x.fillRect(-14, -8, 28, 16);
      x.fillStyle = "#ffd11a";
      x.fillRect(-18, -3, 6, 6);
      x.fillRect(12, -3, 6, 6);
      x.fillStyle = "#ffffff";
      x.fillRect(-4, -3, 8, 6);
      x.restore();
      return;
    }

    x.save();
    x.translate(bx, GY + 4);
    if (ob.type === "spike") {
      x.fillStyle = "#ff218c44";
      x.beginPath(); x.moveTo(-2, 0); x.lineTo(ob.w / 2, -ob.h - 4); x.lineTo(ob.w + 2, 0); x.closePath(); x.fill();
      x.fillStyle = "#ff218c";
      x.beginPath(); x.moveTo(0, 0); x.lineTo(ob.w / 2, -ob.h); x.lineTo(ob.w, 0); x.closePath(); x.fill();
      x.fillStyle = "#ff77b7";
      x.beginPath(); x.moveTo(ob.w * 0.3, -ob.h * 0.2); x.lineTo(ob.w / 2, -ob.h); x.lineTo(ob.w * 0.62, -ob.h * 0.2); x.closePath(); x.fill();
    } else {
      const n = Math.max(2, Math.round(ob.w / 20));
      for (let i = 0; i < n; i++) {
        const sw = ob.w / n;
        x.fillStyle = i % 2 === 0 ? "#ff218c" : "#c4176f";
        x.beginPath(); x.moveTo(i * sw, 0); x.lineTo(i * sw + sw / 2, -ob.h); x.lineTo(i * sw + sw, 0); x.closePath(); x.fill();
      }
    }
    x.restore();
  }

  function drawStar(st, t) {
    if (st.taken) return;
    const pulse = 1 + Math.sin(t / 150 + st.x) * 0.14;
    const col = st.kind === "shield" ? "#8cf126" : st.kind === "magnet" ? "#c46cff" : st.kind === "gem" ? "#ffd11a" : "#08d9ff";
    x.save();
    x.translate(st.x, st.y);
    x.scale(pulse, pulse);
    x.fillStyle = col + "33";
    x.beginPath(); x.arc(0, 0, st.r + 4, 0, Math.PI * 2); x.fill();
    x.fillStyle = col;
    if (st.kind === "shield" || st.kind === "magnet") {
      x.beginPath(); x.arc(0, 0, st.r, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#05081c";
      x.font = '8px "Press Start 2P"';
      x.textAlign = "center";
      x.fillText(st.kind === "shield" ? "+" : "M", 0, 3);
    } else if (st.kind === "gem") {
      x.beginPath();
      x.moveTo(0, -st.r); x.lineTo(st.r * 0.78, 0); x.lineTo(0, st.r); x.lineTo(-st.r * 0.78, 0);
      x.closePath();
      x.fill();
    } else {
      x.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (-Math.PI / 2) + i * (Math.PI * 2 / 5);
        const a2 = a + Math.PI / 5;
        x.lineTo(Math.cos(a) * st.r, Math.sin(a) * st.r);
        x.lineTo(Math.cos(a2) * st.r * 0.42, Math.sin(a2) * st.r * 0.42);
      }
      x.closePath();
      x.fill();
    }
    x.restore();
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function endRun() {
    run = false;
    paused = false;
    sfx("gameover");
    const finalScore = currentScore();
    const record = save(finalScore);
    if (record) best = finalScore;
    updateHud();
    o.classList.remove("hidden");
    o.innerHTML = `<div class="pixel-title small-title">${record ? "NEW RECORD!" : "GAME OVER"}</div>
      <div class="final-score">${finalScore}</div>
      <div class="message-sub">STARS COLLECTED: ${coins}</div>
      <button class="action-btn" id="ragain">RUN AGAIN</button>`;
    document.getElementById("ragain").onclick = start;
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.032, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;

    if (!run) {
      dist += dt * 95;
      legPhase += dt * 11;
      drawBackground(t);
      drawMascotRunner();
      raf = requestAnimationFrame(loop);
      return;
    }

    if (paused) {
      drawBackground(t);
      obstacles.forEach(drawObstacle);
      stars.forEach(st => drawStar(st, t));
      drawMascotRunner();
      x.fillStyle = "rgba(5, 8, 28, 0.72)";
      x.fillRect(0, 0, W, H);
      x.fillStyle = "#ffd11a";
      x.font = '18px "Press Start 2P"';
      x.textAlign = "center";
      x.fillText("PAUSED", W / 2, H / 2 - 4);
      x.fillStyle = "#08d9ff";
      x.font = '10px "DM Mono"';
      x.fillText("PRESS P TO RESUME", W / 2, H / 2 + 22);
      raf = requestAnimationFrame(loop);
      return;
    }

    const baseSpeed = Math.min(720, 315 + dist * 0.032);
    speed = dashT > 0 ? baseSpeed * 1.48 : baseSpeed;
    dist += dt * speed;
    legPhase += dt * (onGround ? 15 : 0);
    if (jumpAnim > 0) jumpAnim = Math.max(0, jumpAnim - dt * 3);
    if (magnetT > 0) magnetT = Math.max(0, magnetT - dt);
    shake = Math.max(0, shake - dt * 30);

    const prevCd = dashCd;
    if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);
    if (dashT > 0) {
      dashT = Math.max(0, dashT - dt);
      const theme = MASCOT_THEMES[getActiveBuddy()];
      afterimages.push({ x: player.x, y: py, life: 0.26, rgb: theme.dashRgb });
    } else {
      const wasGround = onGround;
      vy += GRAV * dt;
      py += vy * dt;
      if (py >= GY) {
        py = GY;
        vy = 0;
        onGround = true;
        jumpsLeft = 2;
        if (!wasGround) burst(player.x, GY + 18, "#3a4176", 4);
      }
    }

    spawnGap -= dt * (speed / 315);
    if (spawnGap <= 0) {
      spawnObstacle();
      maybeSpawnStar();
      spawnGap = 0.8 + Math.random() * 0.6;
    }

    obstacles.forEach(ob => ob.x -= speed * dt);
    obstacles = obstacles.filter(ob => ob.x > -60);

    stars.forEach(st => {
      st.x -= speed * dt;
      if (!st.taken && magnetT > 0 && st.kind !== "shield" && st.kind !== "magnet") {
        const dx = player.x - st.x;
        const dy = (py - 8) - st.y;
        const d = Math.hypot(dx, dy);
        if (d < 190 && d > 1) {
          st.x += (dx / d) * 320 * dt;
          st.y += (dy / d) * 320 * dt;
        }
      }
      if (!st.taken && st.x < player.x - 42) {
        st.taken = true;
        if (st.kind === "star" || st.kind === "gem") {
          streak = 1;
        }
      }
    });
    stars = stars.filter(st => st.x > -50);

    afterimages.forEach(a => a.life -= dt);
    afterimages = afterimages.filter(a => a.life > 0);
    rings.forEach(r => { r.life -= dt; r.r = r.maxR * (1 - Math.max(0, r.life / r.maxLife)); });
    rings = rings.filter(r => r.life > 0);
    particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    particles = particles.filter(p => p.life > 0);
    popups.forEach(p => { p.y -= 26 * dt; p.life -= dt; });
    popups = popups.filter(p => p.life > 0);

    drawBackground(t);

    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    x.save();
    x.translate(sx, 0);

    obstacles.forEach(drawObstacle);
    stars.forEach(st => drawStar(st, t));
    drawMascotRunner();

    rings.forEach(r => {
      x.globalAlpha = Math.max(0, r.life / r.maxLife);
      x.strokeStyle = r.color;
      x.lineWidth = 2;
      x.beginPath(); x.arc(r.x, r.y, r.r, 0, Math.PI * 2); x.stroke();
    });
    x.globalAlpha = 1;

    particles.forEach(p => {
      x.globalAlpha = Math.max(0, p.life / 0.6);
      x.fillStyle = p.color;
      x.fillRect(p.x, p.y, 3, 3);
    });
    x.globalAlpha = 1;

    popups.forEach(p => {
      x.globalAlpha = Math.max(0, p.life / 0.7);
      x.font = '8px "Press Start 2P"';
      x.textAlign = "center";
      x.fillStyle = p.color;
      x.fillText(p.text, p.x, p.y);
    });
    x.globalAlpha = 1;

    if (dashT <= 0) {
      const pl = { x: player.x - 11, y: py - 12, w: 22, h: 22 + (py >= GY ? 10 : 0) };
      for (const ob of obstacles) {
        const oy = ob.type === "drone" ? ob.hoverY - 8 : GY + 4 - ob.h + 2;
        const oh = ob.type === "drone" ? 16 : ob.h - 2;
        if (rectsOverlap(pl.x, pl.y, pl.w, pl.h, ob.x + 2, oy, ob.w - 4, oh)) {
          if (shield) {
            shield = false;
            ob.x = -100;
            shake = 7;
            sfx("crash");
            addRing(player.x, py, "#8cf126", 44);
            burst(player.x, py, "#8cf126", 14);
            popups.push({ x: player.x, y: py - 24, text: "SHIELD SAVED!", color: "#8cf126", life: 0.8 });
          } else {
            shake = 10;
            x.restore();
            endRun();
            return;
          }
        }
      }
    }

    for (const st of stars) {
      if (!st.taken && Math.abs(player.x - st.x) < 26 && Math.abs(py - 8 - st.y) < 30) {
        st.taken = true;
        if (st.kind === "shield") {
          shield = true;
          sfx("powerup");
          addRing(st.x, st.y, "#8cf126", 34);
          popups.push({ x: st.x, y: st.y, text: "SHIELD!", color: "#8cf126", life: 0.8 });
        } else if (st.kind === "magnet") {
          magnetT = 8.0;
          sfx("powerup");
          addRing(st.x, st.y, "#c46cff", 34);
          popups.push({ x: st.x, y: st.y, text: "MAGNET!", color: "#c46cff", life: 0.8 });
        } else {
          const mult = st.kind === "gem" ? 3 : 1;
          coins += streak * mult;
          streak = Math.min(4, streak + 1);
          sfx(st.kind === "gem" ? "powerup" : "coin");
          burst(st.x, st.y, st.kind === "gem" ? "#ffd11a" : "#08d9ff", 10);
          popups.push({
            x: st.x,
            y: st.y,
            text: "+" + (50 * streak * mult),
            color: st.kind === "gem" ? "#ffd11a" : "#08d9ff",
            life: 0.7
          });
        }
      }
    }

    x.restore();
    if (prevCd > 0 || dashCd === 0 || Math.floor(animT * 10) % 2 === 0) updateHud();
    raf = requestAnimationFrame(loop);
  }

  const onKeyDown = e => {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    if (k === "p") { e.preventDefault(); togglePause(); return; }
    if (e.key === " " || e.key === "ArrowUp" || k === "w") { e.preventDefault(); jump(); }
    if (e.key === "ArrowDown" || k === "s") { e.preventDefault(); fastFall(); }
    if (k === "shift" || k === "e") { e.preventDefault(); triggerDash(); }
    if (k === "enter" && !run) { e.preventDefault(); start(); }
  };

  document.getElementById("rn").onclick = start;
  dashBtn.onclick = () => { dashBtn.blur(); triggerDash(); };
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };
  c.addEventListener("pointerdown", jump);
  document.querySelectorAll(".runner-touch button").forEach(b => b.onclick = () => {
    b.blur();
    if (b.dataset.action === "drop") fastFall();
    else if (b.dataset.action === "dash") triggerDash();
    else jump();
  });

  window.addEventListener("keydown", onKeyDown);

  last = performance.now();
  raf = requestAnimationFrame(loop);

  return () => {
    destroyed = true;
    run = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKeyDown);
  };
}
