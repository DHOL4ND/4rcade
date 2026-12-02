const key = "sky";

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
  id: "sky",
  title: "SKYBOUND",
  name: "Skybound",
  description: "Soar with your mascot jetpack across neon platforms, stars, and springs.",
  category: "arcade",
  art: "SKY",
  thumbnail: "",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = sky();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function sky() {
  shell(`
    <div class="hud">
      <span>ALTITUDE <b id="ys">0</b>m</span>
      <span>JET FUEL <b id="fuel">100</b>%</span>
      <span>COMBO <b id="ycombo">x1</b></span>
      <span>SHIELD <b id="ysh">OFF</b></span>
      <span>BEST <b id="ybest">${readScore("sky")}</b>m</span>
    </div>
    <div class="neon-wrap sky-wrap">
      <canvas id="yc" class="game-canvas" width="520" height="560"></canvas>
      <div class="center-message" id="yo">
        <div class="pixel-title small-title">SKYBOUND</div>
        <div class="message-sub">MASCOT JETPACK · SPRINGS · STAR COMBOS · AIR SHIELD</div>
        <button class="action-btn" id="yst">LAUNCH</button>
      </div>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="ypause">PAUSE (P)</button>
      <button class="action-btn small ghost" id="yrestart">RESTART</button>
    </div>
    <div class="game-touch sky-touch">
      <button data-sky="left" aria-label="Steer left">←</button>
      <button data-sky="jet" aria-label="Fire jetpack">JET</button>
      <button data-sky="right" aria-label="Steer right">→</button>
    </div>
  `, "Controls: ← → or A/D (or drag canvas) to steer (wraps edges!). SPACE / W / ↑ fires Jetpack. Grab Fuel Cells, Stars (x4 combo), and Air Shields (auto-rescues you from 1 fall!). P to pause.");

  const c = document.getElementById("yc");
  const x = c.getContext("2d");
  const s = document.getElementById("ys");
  const fuelEl = document.getElementById("fuel");
  const comboEl = document.getElementById("ycombo");
  const shEl = document.getElementById("ysh");
  const bestEl = document.getElementById("ybest");
  const o = document.getElementById("yo");
  const pauseBtn = document.getElementById("ypause");
  const restartBtn = document.getElementById("yrestart");

  const W = c.width;
  const H = c.height;

  const MASCOT_THEMES = {
    bit: { name: "BIT JET-BOT", primary: "#08d9ff", flameA: "#08d9ff", flameB: "#ff218c" },
    glow: { name: "GLOW PHANTOM", primary: "#ff218c", flameA: "#ff218c", flameB: "#8d35ff" },
    spark: { name: "SPARK VOLT", primary: "#8cf126", flameA: "#8cf126", flameB: "#ffd11a" },
    rex: { name: "REX ROCKET", primary: "#ff9e18", flameA: "#ffd11a", flameB: "#ff218c" },
    nova: { name: "NOVA STARFOX", primary: "#ffd11a", flameA: "#ffd11a", flameB: "#08d9ff" },
    void: { name: "VOID WYRM", primary: "#a855f7", flameA: "#d8b4fe", flameB: "#ff218c" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  let p, plats, items, stars, clouds;
  let keys = {}, run = false, paused = false, destroyed = false;
  let score = 0, best = readScore("sky"), fuel = 100, combo = 1, comboT = 0, shield = false;
  let raf = 0, last = 0, animT = 0, nextMilestone = 150, pointerSteer = null;
  let particles = [], rings = [], popups = [];

  function makePlatform(yPos, forceNormal = false) {
    const diff = Math.min(1, score / 850);
    let kind = "normal";
    if (!forceNormal) {
      const r = Math.random();
      if (r < 0.13) kind = "spring";
      else if (r < 0.24) kind = "boost";
      else if (score > 140 && r < 0.36) kind = "crumble";
      else if (r < 0.36 + 0.26 * diff) kind = "moving";
    }
    const w = (kind === "spring" ? 84 : 94 + Math.random() * 44) * (1 - diff * 0.16);
    const px = 22 + Math.random() * (W - w - 44);
    const vx = kind === "moving" ? (Math.random() < 0.5 ? 1 : -1) * (68 + Math.random() * 68) : 0;
    return { x: px, y: yPos, w, h: 10, kind, vx, bounce: 0, broken: false };
  }

  function maybeSpawnItem(q) {
    if (q.kind === "spring" || q.kind === "crumble") return;
    const r = Math.random();
    if (r < 0.17) {
      items.push({ x: q.x + q.w / 2, y: q.y - 22, kind: "fuel", r: 9, taken: false });
    } else if (r < 0.33) {
      items.push({ x: q.x + q.w / 2, y: q.y - 22, kind: "star", r: 9, taken: false });
    } else if (!shield && score > 80 && r < 0.38) {
      items.push({ x: q.x + q.w / 2, y: q.y - 22, kind: "shield", r: 10, taken: false });
    }
  }

  function initState() {
    score = 0; fuel = 100; combo = 1; comboT = 0; shield = false;
    particles = []; rings = []; popups = []; items = [];
    nextMilestone = 150; paused = false;
    p = { x: 241, y: 452, vx: 0, vy: 0, w: 38, h: 52, squash: 0 };
    plats = [{ x: 185, y: 515, w: 150, h: 10, kind: "normal", vx: 0, bounce: 0, broken: false }];
    for (let i = 1; i < 15; i++) {
      const q = makePlatform(515 - i * 66, i < 3);
      plats.push(q);
      if (i > 2) maybeSpawnItem(q);
    }
    stars = Array.from({ length: 90 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: 0.9 + Math.random() * 2.1,
      v: 14 + Math.random() * 34
    }));
    clouds = Array.from({ length: 6 }, (_, i) => ({
      x: Math.random() * W,
      y: i * 95 + 20,
      w: 85 + Math.random() * 75,
      vx: (i % 2 === 0 ? 1 : -1) * (8 + Math.random() * 10)
    }));
    updateHud();
  }

  function updateHud() {
    const fl = Math.floor(score);
    s.textContent = fl;
    fuelEl.textContent = Math.floor(fuel);
    fuelEl.style.color = fuel < 25 ? "#ff218c" : "";
    comboEl.textContent = `x${combo}`;
    shEl.textContent = shield ? "ON" : "OFF";
    shEl.style.color = shield ? "#8cf126" : "";
    if (fl > best) {
      best = fl;
      bestEl.textContent = best;
      save(best);
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function start() {
    cancelAnimationFrame(raf);
    initState();
    run = true;
    o.classList.add("hidden");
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

  function burst(xp, yp, n, color) {
    if (particles.length > 160) particles.splice(0, particles.length - 120);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 28 + Math.random() * 95;
      particles.push({ x: xp, y: yp, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.34 + Math.random() * 0.32, color });
    }
  }

  function addRing(xp, yp, color, maxR = 36) {
    rings.push({ x: xp, y: yp, r: 4, maxR, color, life: 0.3, maxLife: 0.3 });
  }

  function addPopup(xp, yp, text, color) {
    popups.push({ x: xp, y: yp, text, color, life: 0.85 });
  }

  function drawMascotJumper(cx, cy, jet) {
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    const tilt = Math.max(-0.22, Math.min(0.22, p.vx * 0.0009));
    const sy = 1 - p.squash * 0.16;
    const sx = 1 + p.squash * 0.14;

    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const evoScale = [0.84, 1.0, 1.08, 1.15, 1.24][evoLv - 1] || 1;

    x.save();
    x.translate(cx, cy);
    x.rotate(tilt);
    window.DHOL_CREW?.drawEvolutionFx?.(x, 0, 0, evoLv, theme.primary, animT * 1000, 20);
    x.scale(sx * evoScale, sy * evoScale);

    // Aura glow
    x.fillStyle = theme.primary + "22";
    x.beginPath();
    x.arc(0, 2, 30, 0, Math.PI * 2);
    x.fill();

    // Air Shield bubble
    if (shield) {
      x.strokeStyle = "#8cf126";
      x.lineWidth = 2.2;
      x.beginPath();
      x.arc(0, 2, 28, 0, Math.PI * 2);
      x.stroke();
    }

    // Jetpack unit behind mascot
    x.fillStyle = "#262d4d";
    x.fillRect(-20, -4, 8, 26);
    x.fillRect(12, -4, 8, 26);
    x.fillStyle = theme.primary;
    x.fillRect(-19, 1, 6, 15);
    x.fillRect(13, 1, 6, 15);

    if (jet) {
      const fLen = 18 + Math.sin(animT * 42) * 5;
      x.fillStyle = theme.flameA;
      x.fillRect(-19, 22, 6, fLen);
      x.fillRect(13, 22, 6, fLen);
      x.fillStyle = theme.flameB;
      x.fillRect(-18, 27, 4, fLen - 5);
      x.fillRect(14, 27, 4, fLen - 5);
    }

    if (buddy === "glow") {
      // GLOW Phantom Jumper
      x.fillStyle = "#ff218c";
      x.beginPath();
      x.arc(0, -10, 15, Math.PI, 0);
      x.lineTo(15, 19);
      x.lineTo(8, 12);
      x.lineTo(0, 20);
      x.lineTo(-8, 12);
      x.lineTo(-15, 19);
      x.closePath();
      x.fill();
      x.fillStyle = "#ffffff";
      x.beginPath();
      x.arc(-5, -10, 4.2, 0, Math.PI * 2);
      x.arc(5, -10, 4.2, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = "#0a0e29";
      x.fillRect(-6, -11, 2.5, 3);
      x.fillRect(4, -11, 2.5, 3);
    } else if (buddy === "spark") {
      // SPARK Volt Jumper
      x.fillStyle = "#ffd11a";
      x.beginPath();
      x.moveTo(-10, -24); x.lineTo(-16, -34); x.lineTo(-5, -26);
      x.moveTo(10, -24); x.lineTo(16, -34); x.lineTo(5, -26);
      x.fill();

      x.fillStyle = "#8cf126";
      x.fillRect(-14, -25, 28, 20);
      x.fillStyle = "#091408";
      x.fillRect(-9, -18, 5, 5);
      x.fillRect(4, -18, 5, 5);

      x.fillStyle = "#0a1408";
      x.fillRect(-11, -4, 22, 22);
      x.strokeStyle = "#8cf126";
      x.lineWidth = 2;
      x.strokeRect(-11, -4, 22, 22);
      x.fillStyle = "#ffd11a";
      x.fillRect(-2, 2, 4, 10);

      x.fillStyle = "#8cf126";
      x.fillRect(-9, 18, 7, 8);
      x.fillRect(2, 18, 7, 8);
    } else if (buddy === "rex") {
      // REX Rocket Dino
      x.fillStyle = "#ffd11a";
      for (let i = 0; i < 3; i++) {
        x.fillRect(-17, -20 + i * 7, 5, 4);
      }
      x.fillStyle = "#ff9e18";
      x.fillRect(-13, -24, 26, 20);
      x.fillRect(6, -15, 11, 9);

      // Cyan goggles
      x.fillStyle = "#12163a";
      x.fillRect(-13, -20, 24, 8);
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.strokeRect(-13, -20, 24, 8);
      x.fillStyle = "#ffd11a";
      x.fillRect(-7, -18, 4, 4);
      x.fillRect(3, -18, 4, 4);

      // Torso + checkered scarf
      x.fillStyle = "#0a0e29";
      x.fillRect(-11, -3, 22, 21);
      x.fillStyle = "#ffffff";
      x.fillRect(-10, -2, 5, 4);
      x.fillRect(0, -2, 5, 4);
      x.fillStyle = "#ff9e18";
      x.fillRect(-9, 18, 7, 8);
      x.fillRect(2, 18, 7, 8);
    } else if (buddy === "nova") {
      // NOVA Star Fox Jumper
      x.fillStyle = "#ffd11a";
      x.beginPath();
      x.moveTo(-12, -24); x.lineTo(-16, -36); x.lineTo(-4, -25);
      x.moveTo(12, -24); x.lineTo(16, -36); x.lineTo(4, -25);
      x.fill();

      x.fillStyle = "#ffd11a";
      x.fillRect(-14, -25, 28, 20);
      x.fillStyle = "#0a102d";
      x.fillRect(-10, -19, 20, 9);
      x.fillStyle = "#08d9ff";
      x.fillRect(-7, -17, 5, 4);
      x.fillRect(2, -17, 5, 4);

      x.fillStyle = "#161233";
      x.fillRect(-11, -4, 22, 22);
      x.strokeStyle = "#ffd11a";
      x.lineWidth = 2;
      x.strokeRect(-11, -4, 22, 22);
      x.fillStyle = "#08d9ff";
      x.fillRect(-3, 3, 6, 8);

      x.fillStyle = "#ffd11a";
      x.fillRect(-9, 18, 7, 8);
      x.fillRect(2, 18, 7, 8);
    } else if (buddy === "void") {
      // VOID Abyssal Wyrm Jumper
      x.fillStyle = "#d8b4fe";
      x.beginPath();
      x.moveTo(-10, -24); x.lineTo(-17, -36); x.lineTo(-3, -25);
      x.moveTo(10, -24); x.lineTo(17, -36); x.lineTo(3, -25);
      x.fill();

      x.fillStyle = "#a855f7";
      x.fillRect(-14, -25, 28, 20);
      x.fillStyle = "#0b061a";
      x.fillRect(-10, -19, 20, 9);
      x.fillStyle = "#ff218c";
      x.fillRect(-7, -17, 4, 4);
      x.fillRect(3, -17, 4, 4);

      x.fillStyle = "#0f0826";
      x.fillRect(-11, -4, 22, 22);
      x.strokeStyle = "#a855f7";
      x.lineWidth = 2;
      x.strokeRect(-11, -4, 22, 22);
      x.fillStyle = "#ff218c";
      x.beginPath(); x.arc(0, 7, 4, 0, Math.PI * 2); x.fill();

      x.fillStyle = "#a855f7";
      x.fillRect(-9, 18, 7, 8);
      x.fillRect(2, 18, 7, 8);
    } else {
      // BIT Jet-Bot
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(0, -25); x.lineTo(0, -33);
      x.stroke();
      x.fillStyle = "#ffd11a";
      x.beginPath();
      x.arc(0, -34, 3, 0, Math.PI * 2);
      x.fill();

      x.fillStyle = "#08d9ff";
      x.fillRect(-14, -25, 28, 20);
      x.fillStyle = "#090f2b";
      x.fillRect(-10, -21, 20, 12);
      x.fillStyle = "#ffffff";
      x.fillRect(-7, -17, 4, 4);
      x.fillRect(3, -17, 4, 4);

      x.fillStyle = "#10163b";
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2;
      x.fillRect(-11, -4, 22, 22);
      x.strokeRect(-11, -4, 22, 22);
      x.fillStyle = "#ff218c";
      x.fillRect(-4, 4, 8, 5);

      x.fillStyle = "#08d9ff";
      x.fillRect(-9, 18, 7, 8);
      x.fillRect(2, 18, 7, 8);
    }

    x.restore();
  }

  function draw() {
    const phase = Math.min(1, score / 900);
    const bg = x.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, phase < 0.4 ? "#05081c" : phase < 0.75 ? "#140933" : "#061b2d");
    bg.addColorStop(1, phase < 0.4 ? "#0b143b" : "#07182d");
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);

    // Subtle aurora clouds
    clouds.forEach(cl => {
      x.fillStyle = "rgba(8, 217, 255, 0.05)";
      x.beginPath();
      x.ellipse(cl.x, cl.y, cl.w * 0.5, 13, 0, 0, Math.PI * 2);
      x.fill();
    });

    stars.forEach(st => {
      x.globalAlpha = 0.25 + st.s / 3.2;
      x.fillStyle = st.s > 2.1 ? "#08d9ff" : "#dfe5f4";
      x.fillRect(st.x, st.y, st.s, st.s);
    });
    x.globalAlpha = 1;

    // Platforms
    plats.forEach(q => {
      if (q.broken) return;
      const bounceOff = q.bounce > 0 ? Math.sin(q.bounce * Math.PI) * 4 : 0;
      const py = q.y + bounceOff;
      let base = "#8d35ff", top = "#c46cff", glow = "#8d35ff33";
      if (q.kind === "moving") { base = "#00a8d6"; top = "#7ef2ff"; glow = "#08d9ff33"; }
      else if (q.kind === "spring") { base = "#e0a800"; top = "#fff2a6"; glow = "#ffd11a44"; }
      else if (q.kind === "boost") { base = "#d91474"; top = "#ff8bc4"; glow = "#ff218c44"; }
      else if (q.kind === "crumble") { base = "#b85c24"; top = "#ffd199"; glow = "#ff9e1833"; }

      x.fillStyle = glow;
      x.fillRect(q.x - 3, py - 3, q.w + 6, q.h + 8);
      x.fillStyle = base;
      x.fillRect(q.x, py, q.w, q.h);
      x.fillStyle = top;
      x.fillRect(q.x, py, q.w, 3);

      if (q.kind === "spring") {
        x.fillStyle = "#ffd11a";
        x.fillRect(q.x + q.w / 2 - 12, py - 5, 24, 5);
        x.fillStyle = "#fff";
        x.fillRect(q.x + q.w / 2 - 8, py - 6, 16, 2);
      } else if (q.kind === "boost") {
        x.fillStyle = "#ff218c";
        x.fillRect(q.x + 8, py - 3, q.w - 16, 3);
      } else if (q.kind === "crumble") {
        x.fillStyle = "#05081c";
        x.fillRect(q.x + q.w * 0.35, py + 2, 2, 6);
        x.fillRect(q.x + q.w * 0.65, py + 1, 2, 7);
      }
    });

    // Collectible items
    items.forEach(it => {
      if (it.taken) return;
      const bob = Math.sin(animT * 5 + it.x) * 3;
      x.save();
      x.translate(it.x, it.y + bob);
      if (it.kind === "fuel") {
        x.fillStyle = "#8cf12633"; x.beginPath(); x.arc(0, 0, it.r + 5, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#8cf126"; x.fillRect(-6, -8, 12, 16);
        x.fillStyle = "#05081c"; x.fillRect(-3, -4, 6, 8);
        x.fillStyle = "#08d9ff"; x.fillRect(-2, -3, 4, 6);
      } else if (it.kind === "shield") {
        x.fillStyle = "#08d9ff33"; x.beginPath(); x.arc(0, 0, it.r + 5, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#08d9ff"; x.beginPath(); x.arc(0, 0, it.r, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#05081c"; x.font = '8px "Press Start 2P"'; x.textAlign = "center";
        x.fillText("S", 0, 3);
      } else {
        // Golden Star Orb
        x.fillStyle = "#ffd11a33"; x.beginPath(); x.arc(0, 0, it.r + 5, 0, Math.PI * 2); x.fill();
        x.fillStyle = "#ffd11a";
        x.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const r = i % 2 === 0 ? it.r : it.r * 0.45;
          if (i === 0) x.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        x.closePath();
        x.fill();
      }
      x.restore();
    });

    rings.forEach(r => {
      x.globalAlpha = Math.max(0, r.life / r.maxLife);
      x.strokeStyle = r.color;
      x.lineWidth = 2;
      x.beginPath();
      x.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      x.stroke();
    });
    x.globalAlpha = 1;

    particles.forEach(pt => {
      x.globalAlpha = Math.max(0, pt.life / 0.65);
      x.fillStyle = pt.color;
      x.fillRect(pt.x, pt.y, 3, 3);
    });
    x.globalAlpha = 1;

    const jetActive = run && !paused && (keys[" "] || keys.w || keys.arrowup) && fuel > 0;
    drawMascotJumper(p.x + 19, p.y + 24, jetActive);

    popups.forEach(pp => {
      x.globalAlpha = Math.max(0, pp.life / 0.85);
      x.font = '9px "Press Start 2P"';
      x.textAlign = "center";
      x.fillStyle = pp.color;
      x.fillText(pp.text, pp.x, pp.y);
    });
    x.globalAlpha = 1;

    // Active Mascot tag + combo bar
    const theme = MASCOT_THEMES[getActiveBuddy()];
    x.font = '8px "DM Mono", monospace';
    x.fillStyle = theme.primary + "cc";
    x.textAlign = "right";
    x.fillText(theme.name, W - 12, H - 12);

    if (score > 0) {
      x.font = '9px "DM Mono"';
      x.fillStyle = "#08d9ff";
      x.textAlign = "center";
      x.fillText("ALTITUDE " + Math.floor(score) + "m", W / 2, 24);
    }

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
    const dt = Math.min(0.033, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;

    stars.forEach(st => {
      st.y += st.v * (run && !paused ? 1 : 0.35) * dt;
      if (st.y > H) { st.y = -4; st.x = Math.random() * W; }
    });
    clouds.forEach(cl => {
      cl.x += cl.vx * dt;
      if (cl.x < -cl.w) cl.x = W + cl.w;
      if (cl.x > W + cl.w) cl.x = -cl.w;
    });

    if (run && !paused) {
      const jet = keys[" "] || keys.w || keys.arrowup;
      let targetVx = 0;
      if (keys.a || keys.arrowleft) targetVx = -245;
      else if (keys.d || keys.arrowright) targetVx = 245;
      else if (pointerSteer !== null) {
        const diffX = pointerSteer - (p.x + p.w / 2);
        if (Math.abs(diffX) > 6) targetVx = Math.max(-255, Math.min(255, diffX * 6));
      }

      p.vx += (targetVx - p.vx) * Math.min(1, dt * 14);
      p.x += p.vx * dt;

      if (p.x < -26) p.x = 508;
      else if (p.x > 508) p.x = -26;

      if (p.squash > 0) p.squash = Math.max(0, p.squash - dt * 5);

      if (jet && fuel > 0) {
        p.vy -= 470 * dt;
        fuel = Math.max(0, fuel - 27 * dt);
        const theme = MASCOT_THEMES[getActiveBuddy()];
        burst(p.x + 19, p.y + 46, 2, Math.random() > 0.5 ? theme.flameA : theme.flameB);
      } else {
        p.vy += 355 * dt;
        fuel = Math.min(100, fuel + 11 * dt);
      }
      p.vy = Math.max(-430, Math.min(360, p.vy));
      p.y += p.vy * dt;

      if (comboT > 0) {
        comboT -= dt;
        if (comboT <= 0) combo = 1;
      }

      plats.forEach(q => {
        if (q.vx) {
          q.x += q.vx * dt;
          if (q.x < 12) { q.x = 12; q.vx = Math.abs(q.vx); }
          else if (q.x + q.w > W - 12) { q.x = W - 12 - q.w; q.vx = -Math.abs(q.vx); }
        }
        if (q.bounce > 0) q.bounce = Math.max(0, q.bounce - dt * 4);
      });

      if (p.y < 215) {
        const dy = 215 - p.y;
        p.y = 215;
        plats.forEach(q => q.y += dy);
        items.forEach(it => it.y += dy);
        clouds.forEach(cl => { cl.y += dy * 0.35; if (cl.y > H + 30) cl.y = -30; });
        score += dy * 0.14;
        if (score >= nextMilestone) {
          addPopup(W / 2, 110, `${nextMilestone}m MILESTONE!`, "#ffd11a");
          sfx("coin");
          nextMilestone += 150;
        }
      }

      if (p.vy > 0) {
        for (const q of plats) {
          if (q.broken) continue;
          if (p.x + 30 > q.x && p.x + 8 < q.x + q.w && p.y + p.h > q.y && p.y + p.h < q.y + 20) {
            p.y = q.y - p.h;
            q.bounce = 1;
            p.squash = 1;
            if (q.kind === "crumble") {
              q.broken = true;
              p.vy = -255;
              sfx("hit");
              burst(q.x + q.w / 2, q.y, 10, "#ff9e18");
            } else if (q.kind === "spring") {
              p.vy = -400;
              fuel = Math.min(100, fuel + 35);
              sfx("powerup");
              addRing(p.x + 19, q.y, "#ffd11a", 42);
              burst(p.x + 19, q.y, 14, "#ffd11a");
              addPopup(p.x + 19, q.y - 16, "SPRING!", "#ffd11a");
            } else if (q.kind === "boost") {
              p.vy = -325;
              fuel = Math.min(100, fuel + 25);
              sfx("dash");
              addRing(p.x + 19, q.y, "#ff218c", 36);
              burst(p.x + 19, q.y, 12, "#ff218c");
              addPopup(p.x + 19, q.y - 16, "BOOST!", "#ff218c");
            } else {
              p.vy = -255;
              fuel = Math.min(100, fuel + 20);
              sfx("jump");
              burst(p.x + 19, q.y, 7, q.kind === "moving" ? "#08d9ff" : "#8d35ff");
            }
            break;
          }
        }
      }

      for (const it of items) {
        if (it.taken) continue;
        if (Math.abs((p.x + 19) - it.x) < 28 && Math.abs((p.y + 26) - it.y) < 32) {
          it.taken = true;
          if (it.kind === "fuel") {
            fuel = Math.min(100, fuel + 38);
            score += 15;
            sfx("powerup");
            burst(it.x, it.y, 12, "#8cf126");
            addPopup(it.x, it.y - 10, "+FUEL +15m", "#8cf126");
          } else if (it.kind === "shield") {
            shield = true;
            sfx("powerup");
            addRing(it.x, it.y, "#08d9ff", 34);
            addPopup(it.x, it.y - 10, "AIR SHIELD!", "#08d9ff");
          } else {
            combo = comboT > 0 ? Math.min(4, combo + 1) : 1;
            comboT = 4.2;
            const bonus = 20 * combo;
            score += bonus;
            sfx("coin");
            burst(it.x, it.y, 14, "#ffd11a");
            addPopup(it.x, it.y - 10, combo > 1 ? `+${bonus}m x${combo}!` : `+${bonus}m`, "#ffd11a");
          }
        }
      }

      let minY = Math.min(...plats.map(v => v.y));
      plats.forEach((q, idx) => {
        if (q.y > H + 10) {
          const nextY = minY - (64 + Math.random() * 14);
          minY = nextY;
          const rep = makePlatform(nextY, false);
          plats[idx] = rep;
          maybeSpawnItem(rep);
        }
      });
      items = items.filter(it => !it.taken && it.y < H + 20);

      if (p.y > H + 22) {
        if (shield) {
          shield = false;
          p.y = H - 30;
          p.vy = -425;
          fuel = Math.min(100, fuel + 45);
          sfx("dash");
          addRing(p.x + 19, H - 20, "#8cf126", 55);
          burst(p.x + 19, H - 20, 20, "#8cf126");
          addPopup(p.x + 19, H - 55, "SHIELD RESCUE!", "#8cf126");
        } else {
          run = false;
          sfx("gameover");
          const final = Math.floor(score);
          const record = save(final);
          if (record) best = final;
          updateHud();
          o.classList.remove("hidden");
          o.innerHTML = `<div class="pixel-title small-title">${record ? "NEW RECORD!" : "LOST IN SPACE"}</div>
            <div class="final-score">${final}m</div>
            <div class="message-sub">JET FUEL ${Math.floor(fuel)}%</div>
            <button class="action-btn" id="ya">LAUNCH AGAIN</button>`;
          document.getElementById("ya").onclick = start;
          return;
        }
      }
      updateHud();
    }

    rings.forEach(r => { r.life -= dt; r.r = r.maxR * (1 - Math.max(0, r.life / r.maxLife)); });
    rings = rings.filter(r => r.life > 0);
    particles.forEach(pt => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; });
    particles = particles.filter(pt => pt.life > 0);
    popups.forEach(pp => { pp.y -= 28 * dt; pp.life -= dt; });
    popups = popups.filter(pp => pp.life > 0);

    draw();
    raf = requestAnimationFrame(loop);
  }

  const onKeyDown = e => {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowleft", "arrowright", "arrowup", " ", "w", "a", "d", "p", "enter"].includes(k)) e.preventDefault();
    if (k === "p") togglePause();
    if ((k === "enter" || k === " ") && !run) start();
  };
  const onKeyUp = e => { keys[e.key.toLowerCase()] = false; };

  c.addEventListener("pointerdown", e => {
    if (!run) { start(); return; }
    const rect = c.getBoundingClientRect();
    pointerSteer = ((e.clientX - rect.left) / rect.width) * W;
  });
  c.addEventListener("pointermove", e => {
    if (pointerSteer === null || !run) return;
    const rect = c.getBoundingClientRect();
    pointerSteer = ((e.clientX - rect.left) / rect.width) * W;
  });
  const endSteer = () => { pointerSteer = null; };
  window.addEventListener("pointerup", endSteer);
  window.addEventListener("pointercancel", endSteer);

  document.getElementById("yst").onclick = start;
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };
  restartBtn.onclick = () => { restartBtn.blur(); start(); };

  document.querySelectorAll(".sky-touch button").forEach(b => {
    const set = down => {
      if (b.dataset.sky === "left") keys.arrowleft = down;
      else if (b.dataset.sky === "right") keys.arrowright = down;
      else keys[" "] = down;
    };
    b.onpointerdown = () => set(true);
    b.onpointerup = () => set(false);
    b.onpointercancel = () => set(false);
    b.onpointerleave = () => set(false);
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
    window.removeEventListener("pointerup", endSteer);
    window.removeEventListener("pointercancel", endSteer);
  };
}
