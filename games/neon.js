const key = "neon";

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
  id: "neon",
  title: "NEON INVADERS",
  name: "Neon Invaders",
  description: "Pilot your mascot starfighter through 100 neon levels & bosses.",
  category: "arcade",
  art: "NEON",
  thumbnail: "",
  version: "2.2.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = neon();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function neon() {
  shell(`
    <div class="hud">
      <span>SCORE <b id="s">0</b></span>
      <span>LEVEL <b id="wave">1</b></span>
      <span>COMBO <b id="combo">x1</b></span>
      <span>CHARGE <b id="charge">0%</b></span>
      <span>LIVES <b id="lives">♥ ♥ ♥</b></span>
      <span>BEST <b id="nbest">${readScore("neon")}</b></span>
    </div>
    <div class="neon-wrap">
      <canvas id="c" class="game-canvas" width="720" height="480"></canvas>
      <div class="center-message" id="message">
        <div class="pixel-title">NEON<br>INVADERS</div>
        <div class="message-sub">100 LEVELS · 6 MONSTER CLASSES · MASCOT STARFIGHTERS</div>
        <button class="action-btn" id="start">INSERT COIN / START</button>
      </div>
    </div>
    <div class="game-touch neon-touch">
      <button data-neon="left" aria-label="Move left">←</button>
      <button data-neon="fire" aria-label="Fire">FIRE</button>
      <button data-neon="over" aria-label="Overdrive">⚡</button>
      <button data-neon="right" aria-label="Move right">→</button>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="overdrive">⚡ OVERDRIVE 0%</button>
      <button class="action-btn small" id="pause">PAUSE</button>
      <button class="action-btn small ghost" id="restart">RESTART</button>
    </div>
  `, "Controls: ← → or A/D (or drag canvas) to pilot · SPACE / W / ↑ to shoot · SHIFT / E for Mascot Overdrive beam at 100% · P to pause · Catch SPREAD, RAPID, SHIELD & +LIFE drops.");

  const canvas = document.getElementById("c");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("s");
  const levelEl = document.getElementById("wave");
  const comboEl = document.getElementById("combo");
  const chargeEl = document.getElementById("charge");
  const livesEl = document.getElementById("lives");
  const bestEl = document.getElementById("nbest");
  const message = document.getElementById("message");
  const startBtn = document.getElementById("start");
  const overBtn = document.getElementById("overdrive");
  const pauseBtn = document.getElementById("pause");
  const restartBtn = document.getElementById("restart");

  const W = canvas.width;
  const H = canvas.height;

  const CHAPTERS = [
    "AWAKENING", "INVASION", "OVERDRIVE", "CHAOS", "COLLAPSE",
    "ASCENSION", "NIGHTMARE", "OVERLOAD", "EXTINCTION", "FINAL ASSAULT"
  ];

  // Preserved enemy roster & stats
  const ENEMY_TYPES = {
    basic: { hp: 1, speed: 1, fire: 1, score: 20, color: "#ff218c", size: 1 },
    fast: { hp: 1, speed: 1.9, fire: 1.25, score: 30, color: "#08d9ff", size: 0.85 },
    shooter: { hp: 2, speed: 0.8, fire: 0.7, score: 45, color: "#ffd11a", size: 1 },
    tank: { hp: 4, speed: 0.55, fire: 0.8, score: 70, color: "#8d35ff", size: 1.25 },
    kamikaze: { hp: 1, speed: 1.7, fire: 0, score: 55, color: "#ff6b35", size: 0.9 },
    elite: { hp: 5, speed: 1.15, fire: 0.65, score: 100, color: "#ffffff", size: 1.15 }
  };

  const SHIP_THEMES = {
    bit: { name: "BIT INTERCEPTOR", primary: "#08d9ff", accent: "#ffd11a", engine: "#ff218c", laser: "#08d9ff" },
    glow: { name: "GLOW PHANTOM", primary: "#ff218c", accent: "#ff85c2", engine: "#8d35ff", laser: "#ff5cb3" },
    spark: { name: "SPARK VOLT", primary: "#8cf126", accent: "#ffd11a", engine: "#08d9ff", laser: "#8cf126" },
    rex: { name: "REX TURBO", primary: "#ff9e18", accent: "#08d9ff", engine: "#ffd11a", laser: "#ff9e18" },
    nova: { name: "NOVA STARFOX", primary: "#ffd11a", accent: "#08d9ff", engine: "#ff218c", laser: "#ffd11a" },
    void: { name: "VOID WYRM", primary: "#a855f7", accent: "#ff218c", engine: "#d8b4fe", laser: "#a855f7" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return SHIP_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  let ship, bullets, enemies, particles, rings, popups, powerups, stars;
  let score = 0, best = readScore("neon"), level = 1, lives = 3, combo = 1, state = "menu";
  let keys = {}, last = 0, animClock = 0, gridScroll = 0;
  let enemyDir = 1, enemyTimer = 0, enemyFire = 0, shotCooldown = 0;
  let shake = 0, flash = 0, levelBanner = 0, boss = null, chapter = 1;
  let spreadTimer = 0, rapidTimer = 0, shieldHits = 0, overdrive = 0, beamTimer = 0, beamX = 0;
  let raf = 0, countdownId = 0, destroyed = false;
  let pointerAimActive = false;

  const debugParam = new URLSearchParams(window.location.search).get("debug");
  const debugBossMatch = debugParam && /^boss(10|20|30|40|50|60|70|80|90|100)$/.exec(debugParam);
  const debugBossLevel = debugBossMatch ? Number(debugBossMatch[1]) : 0;

  function applyDebugBoss() {
    if (!debugBossLevel) return;
    level = debugBossLevel;
    score = 0;
    lives = 3;
    boss = null;
    buildLevel();
    state = "playing";
    message.classList.add("hidden");
    updateHud();
  }

  function createStars() {
    return Array.from({ length: 90 }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: i < 22 ? 1.8 + Math.random() * 1.4 : 0.7 + Math.random() * 1.1,
      v: i < 22 ? 42 + Math.random() * 34 : 12 + Math.random() * 20,
      tint: i % 5 === 0 ? "#08d9ff" : i % 7 === 0 ? "#ff218c" : "#ffffff"
    }));
  }

  function initPreview() {
    score = 0; level = 1; lives = 3; combo = 1; boss = null; chapter = 1;
    spreadTimer = 0; rapidTimer = 0; shieldHits = 0; overdrive = 0; beamTimer = 0;
    stars = createStars();
    particles = []; rings = []; bullets = []; enemies = []; powerups = []; popups = [];
    ship = { x: W / 2 - 24, y: H - 64, w: 48, h: 28, speed: 430, invuln: 0, tilt: 0 };
    updateHud();
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function reset() {
    cancelAnimationFrame(raf);
    score = 0; level = 1; lives = 3; combo = 1; boss = null; chapter = 1;
    spreadTimer = 0; rapidTimer = 0; shieldHits = 0; overdrive = 0; beamTimer = 0;
    stars = createStars();
    particles = []; rings = []; bullets = []; powerups = []; popups = [];
    ship = { x: W / 2 - 24, y: H - 64, w: 48, h: 28, speed: 430, invuln: 0, tilt: 0 };
    pauseBtn.textContent = "PAUSE";
    state = "countdown";
    message.classList.add("hidden");
    buildLevel();
    updateHud();
    const token = ++countdownId;
    countdown(3, token);
    last = performance.now();
    raf = requestAnimationFrame(loop);
    applyDebugBoss();
  }

  // Preserved 100-level progression & enemy unlock pools
  function levelConfig(lvl) {
    const bossLevel = lvl % 10 === 0;
    if (bossLevel) return { boss: true, chapter: Math.ceil(lvl / 10), type: null };
    const pool =
      lvl <= 5 ? ["basic"] :
      lvl <= 9 ? ["basic", "fast"] :
      lvl <= 15 ? ["basic", "fast", "shooter"] :
      lvl <= 20 ? ["basic", "fast", "shooter"] :
      lvl <= 29 ? ["basic", "fast", "shooter", "tank"] :
      lvl <= 39 ? ["fast", "shooter", "tank", "kamikaze"] :
      lvl <= 49 ? ["basic", "shooter", "tank", "kamikaze", "elite"] :
      lvl <= 59 ? ["fast", "shooter", "tank", "kamikaze", "elite"] :
      lvl <= 69 ? ["shooter", "tank", "kamikaze", "elite"] :
      lvl <= 79 ? ["fast", "tank", "kamikaze", "elite"] :
      lvl <= 89 ? ["shooter", "tank", "kamikaze", "elite"] :
      ["fast", "shooter", "tank", "kamikaze", "elite"];
    return { boss: false, chapter: Math.ceil(lvl / 10), pool };
  }

  function buildLevel() {
    enemies = [];
    boss = null;
    chapter = Math.ceil(level / 10);
    const cfg = levelConfig(level);
    if (cfg.boss) {
      spawnBoss(level);
      enemyDir = 1; enemyTimer = 0; enemyFire = 0;
      levelBanner = 2.2;
      return;
    }

    const rows = Math.min(3 + Math.floor(level / 7), 6);
    const cols = 8;
    const gapX = 72, gapY = 43;
    const startX = (W - (cols - 1) * gapX - 34) / 2;
    const startY = 66;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const type = cfg.pool[(r + c + level) % cfg.pool.length];
        const base = ENEMY_TYPES[type];
        const hp = base.hp + Math.floor(Math.max(0, level - 30) / 20);
        enemies.push({
          x: startX + c * gapX,
          y: startY + r * gapY,
          w: 34 * base.size,
          h: 22 * base.size,
          row: r,
          col: c,
          alive: true,
          type,
          hp,
          maxHp: hp,
          hitFlash: 0,
          phase: (r * 0.6) + (c * 0.35)
        });
      }
    }
    enemyDir = 1; enemyTimer = 0; enemyFire = 0; levelBanner = 2.2;
  }

  function spawnBoss(lvl) {
    const n = lvl / 10;
    const hp = 180 + n * 55;
    const bossTypes = [
      "MOTHER SHIP", "HUNTER", "CORE", "OVERLORD", "VOID QUEEN",
      "NEON TITAN", "NIGHTMARE", "OVERLOAD", "EXTINCTION", "THE NEON"
    ];
    boss = {
      type: n,
      name: bossTypes[n - 1],
      x: W / 2 - 78,
      y: 52,
      w: 156,
      h: 72,
      hp,
      maxHp: hp,
      dir: 1,
      fire: 0,
      timer: 0,
      phase: 1,
      pulse: 0,
      hitFlash: 0
    };
    enemies = [];
  }

  function countdown(n, token) {
    if (destroyed || token !== countdownId || state !== "countdown") return;
    if (n <= 0) {
      message.innerHTML = `<div class="go-text">LEVEL ${level}</div><div class="message-sub">${boss ? boss.name : CHAPTERS[chapter - 1]}</div>`;
      sfx("clear");
      setTimeout(() => {
        if (!destroyed && token === countdownId && state === "countdown") {
          message.classList.add("hidden");
          state = "playing";
        }
      }, 520);
      return;
    }
    message.innerHTML = `<div class="count-number">${n}</div>`;
    sfx("step");
    setTimeout(() => countdown(n - 1, token), 560);
  }

  function startGame() { reset(); }
  startBtn.onclick = startGame;
  restartBtn.onclick = startGame;
  pauseBtn.onclick = togglePause;
  overBtn.onclick = () => {
    overBtn.blur();
    triggerOverdrive();
  };

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseBtn.textContent = "RESUME";
      message.classList.remove("hidden");
      message.innerHTML = '<div class="pixel-title small-title">PAUSED</div><div class="message-sub">PRESS P TO CONTINUE</div>';
    } else if (state === "paused") {
      state = "playing";
      pauseBtn.textContent = "PAUSE";
      message.classList.add("hidden");
      last = performance.now();
    }
  }

  function burst(x, y, count, color, power = 1) {
    if (particles.length > 210) particles.splice(0, particles.length - 170);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (40 + Math.random() * 170) * power;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.3 + Math.random() * 0.42,
        max: 0.72,
        color,
        size: 2 + Math.random() * 3.2
      });
    }
  }

  function addRing(x, y, color, maxR = 46) {
    rings.push({ x, y, r: 6, maxR, color, life: 0.34, maxLife: 0.34 });
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, life: 0.85 });
  }

  function shoot() {
    if (shotCooldown > 0 || state !== "playing") return;
    const buddy = getActiveBuddy();
    const theme = SHIP_THEMES[buddy];
    const cx = ship.x + ship.w / 2;
    const col = spreadTimer > 0 ? "#ffd11a" : theme.laser;

    if (spreadTimer > 0) {
      [-1, 0, 1].forEach(dir => bullets.push({
        x: cx - 2, y: ship.y - 12, w: 4, h: 16, vx: dir * 135, vy: -640, enemy: false, color: col
      }));
    } else {
      bullets.push({
        x: cx - 2.5, y: ship.y - 13, w: 5, h: 17, vx: 0, vy: -640, enemy: false, color: col
      });
    }
    shotCooldown = rapidTimer > 0 ? 0.085 : 0.145;
    sfx("shoot");
    burst(cx, ship.y - 2, 4, theme.primary, 0.55);
  }

  function triggerOverdrive() {
    if (state !== "playing" || overdrive < 100 || beamTimer > 0) return;
    const theme = SHIP_THEMES[getActiveBuddy()];
    overdrive = 0;
    beamTimer = 0.52;
    beamX = ship.x + ship.w / 2;
    shake = 9;
    flash = 0.14;
    sfx("dash");
    addRing(beamX, ship.y, theme.primary, 90);
    addPopup(beamX, ship.y - 24, `${theme.name.split(" ")[0]} OVERDRIVE!`, theme.primary);

    // Beam damages all enemies inside wide lane + hits boss heavily
    const halfW = 68;
    if (boss) {
      if (Math.abs((boss.x + boss.w / 2) - beamX) < boss.w / 2 + halfW) {
        boss.hp = Math.max(0, boss.hp - 18);
        boss.hitFlash = 0.18;
        burst(boss.x + boss.w / 2, boss.y + boss.h / 2, 26, theme.primary, 1.5);
        if (boss.hp <= 0) handleBossDefeat();
      }
    } else {
      for (const e of enemies) {
        if (!e.alive) continue;
        const ecx = e.x + e.w / 2;
        if (Math.abs(ecx - beamX) <= halfW + e.w / 2) {
          damageEnemy(e, 6, true);
        }
      }
    }
    updateHud();
  }

  function maybeDropPowerup(x, y) {
    if (Math.random() > 0.15) return;
    const r = Math.random();
    const type = r < 0.36 ? "spread" : r < 0.72 ? "rapid" : r < 0.88 ? "shield" : "life";
    powerups.push({ x, y, vy: 108, type, r: 12, ph: Math.random() * Math.PI * 2 });
  }

  function enemyShoot() {
    if (state !== "playing") return;
    const alive = enemies.filter(e => e.alive);
    if (!alive.length) return;
    const shooters = alive.filter(e => ENEMY_TYPES[e.type].fire > 0);
    if (!shooters.length) return;
    const e = shooters[Math.floor(Math.random() * shooters.length)];
    const base = ENEMY_TYPES[e.type];
    bullets.push({
      x: e.x + e.w / 2 - 2.5,
      y: e.y + e.h,
      w: 5,
      h: 13,
      vx: e.type === "fast" ? (Math.random() - 0.5) * 35 : 0,
      vy: 240 + level * 5,
      enemy: true,
      color: base.color
    });
  }

  function bossShoot() {
    if (!boss || state !== "playing") return;
    const b = boss;
    const cx = b.x + b.w / 2 - 3;
    const by = b.y + b.h;
    const patterns = [
      () => bullets.push({ x: cx, y: by, w: 6, h: 18, vx: 0, vy: 305, enemy: true, color: "#ff218c" }),
      () => [-1, 0, 1].forEach(dx => bullets.push({ x: cx, y: by, w: 6, h: 18, vy: 265, vx: dx * 95, enemy: true, color: "#ffd11a" })),
      () => {
        for (let i = 0; i < 6; i++) {
          const vx = (i - 2.5) * 55;
          bullets.push({ x: cx, y: by, w: 6, h: 18, vy: 275, vx, enemy: true, color: "#8d35ff" });
        }
      }
    ];
    patterns[(b.type - 1) % patterns.length]();
  }

  function damageEnemy(e, dmg, fromBeam = false) {
    e.hp -= dmg;
    e.hitFlash = 0.09;
    shake = Math.max(shake, fromBeam ? 5 : 2.5);
    const t = ENEMY_TYPES[e.type];
    const ex = e.x + e.w / 2;
    const ey = e.y + e.h / 2;
    burst(ex, ey, e.hp <= 0 ? 16 : 5, e.hp <= 0 ? t.color : "#ffd11a", e.hp <= 0 ? 1.15 : 0.8);

    if (e.hp <= 0) {
      e.alive = false;
      combo = Math.min(8, combo + 1);
      const pts = (t.score + level * 3) * combo;
      score += pts;
      if (!fromBeam) overdrive = Math.min(100, overdrive + 7);
      sfx("pop");
      addRing(ex, ey, t.color, 34);
      maybeDropPowerup(ex, ey);
      if (combo >= 3) addPopup(ex, e.y, `+${pts}`, "#ffd11a");
    } else if (!fromBeam) {
      sfx("hit");
    }
  }

  function handleBossDefeat() {
    if (!boss) return;
    score += 1000 + level * 30;
    overdrive = Math.min(100, overdrive + 35);
    sfx("powerup");
    addRing(boss.x + boss.w / 2, boss.y + boss.h / 2, "#ffd11a", 130);
    burst(boss.x + boss.w / 2, boss.y + boss.h / 2, 80, "#ffd11a", 2.2);
    if (level >= 100) victory();
    else nextLevel();
  }

  function hitPlayer() {
    if (ship.invuln > 0 || state !== "playing") return;
    if (shieldHits > 0) {
      shieldHits--;
      ship.invuln = 1.4;
      shake = 7;
      sfx("powerup");
      addRing(ship.x + ship.w / 2, ship.y + ship.h / 2, "#08d9ff", 54);
      addPopup(ship.x + ship.w / 2, ship.y - 12, "SHIELD SAVED!", "#08d9ff");
      updateHud();
      return;
    }

    lives--;
    combo = 1;
    ship.invuln = 2.0;
    shake = 10;
    flash = 0.18;
    sfx("crash");
    addRing(ship.x + ship.w / 2, ship.y + ship.h / 2, "#ff218c", 64);
    burst(ship.x + ship.w / 2, ship.y + ship.h / 2, 28, "#ff218c", 1.3);
    updateHud();
    if (lives <= 0) gameOver();
  }

  function gameOver() {
    state = "gameover";
    sfx("gameover");
    const record = save(score);
    if (record) best = score;
    message.classList.remove("hidden");
    message.innerHTML = `
      <div class="pixel-title">${record ? "NEW RECORD!" : "GAME OVER"}</div>
      <div class="final-score">${String(score).padStart(6, "0")}</div>
      <div class="message-sub">LEVEL ${level} · ${record ? "HIGH SCORE SAVED" : "TRY AGAIN"}</div>
      <button class="action-btn" id="again">PLAY AGAIN</button>`;
    document.getElementById("again").onclick = reset;
    pauseBtn.textContent = "PAUSE";
    updateHud();
  }

  function victory() {
    state = "victory";
    sfx("victory");
    const record = save(score);
    if (record) best = score;
    message.classList.remove("hidden");
    message.innerHTML = `
      <div class="pixel-title">VICTORY!</div>
      <div class="message-sub">THE NEON IS DEFEATED</div>
      <div class="final-score">${String(score).padStart(6, "0")}</div>
      <div class="message-sub">CAMPAIGN COMPLETE · LEVEL 100</div>
      <div class="mascot-row"><span>BIT</span><span>GLOW</span><span>SPARK</span><span>REX</span></div>
      <button class="action-btn" id="again">PLAY AGAIN</button>`;
    document.getElementById("again").onclick = reset;
    updateHud();
  }

  function nextLevel() {
    if (level >= 100) { victory(); return; }
    level++;
    score += 100 + level * 10;
    buildLevel();
    state = "countdown";
    message.classList.remove("hidden");
    const token = ++countdownId;
    countdown(3, token);
    updateHud();
    flash = 0.12;
    burst(W / 2, 120, 32, "#8d35ff", 1.2);
  }

  function updateHud() {
    scoreEl.textContent = score;
    levelEl.textContent = level;
    comboEl.textContent = "x" + combo;
    chargeEl.textContent = `${overdrive}%`;
    chargeEl.style.color = overdrive >= 100 ? "#ffd11a" : "";
    livesEl.textContent = `${"♥ ".repeat(Math.max(0, lives)).trim() || "—"}${shieldHits ? " 🛡" : ""}`;

    if (score > best) {
      best = score;
      bestEl.textContent = best;
      save(best);
    }

    if (overdrive >= 100 && state === "playing") {
      overBtn.textContent = "⚡ OVERDRIVE READY!";
      overBtn.disabled = false;
      overBtn.style.borderColor = "#ffd11a";
      overBtn.style.color = "#ffd11a";
    } else {
      overBtn.textContent = `⚡ OVERDRIVE ${overdrive}%`;
      overBtn.disabled = true;
      overBtn.style.borderColor = "";
      overBtn.style.color = "";
    }
  }

  function updateBoss(dt) {
    if (!boss) return;
    boss.timer += dt;
    boss.fire += dt;
    boss.pulse += dt;
    boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    const speed = 35 + boss.type * 4;
    boss.x += boss.dir * speed * dt;
    if (boss.x < 20) { boss.x = 20; boss.dir = 1; }
    if (boss.x > W - boss.w - 20) { boss.x = W - boss.w - 20; boss.dir = -1; }

    const hpRatio = boss.hp / boss.maxHp;
    boss.phase = hpRatio > 0.66 ? 1 : hpRatio > 0.33 ? 2 : 3;

    const interval = Math.max(0.28, 1.0 - boss.type * 0.035 - boss.phase * 0.08);
    if (boss.fire > interval) {
      boss.fire = 0;
      bossShoot();
    }
  }

  function updateGame(dt) {
    animClock += dt;
    gridScroll = (gridScroll + dt * 54) % 22;
    stars.forEach(s => {
      s.y += s.v * dt * (state === "playing" ? 1 : 0.45);
      if (s.y > H) {
        s.y = -3;
        s.x = Math.random() * W;
      }
    });

    if (state !== "playing") return;

    if (ship.invuln > 0) ship.invuln -= dt;
    shotCooldown = Math.max(0, shotCooldown - dt);
    spreadTimer = Math.max(0, spreadTimer - dt);
    rapidTimer = Math.max(0, rapidTimer - dt);
    beamTimer = Math.max(0, beamTimer - dt);
    enemyTimer += dt;
    enemyFire += dt;
    levelBanner = Math.max(0, levelBanner - dt);
    shake = Math.max(0, shake - dt * 30);
    flash = Math.max(0, flash - dt);

    let moveDir = 0;
    if (keys.arrowleft || keys.a) moveDir -= 1;
    if (keys.arrowright || keys.d) moveDir += 1;
    ship.x += moveDir * ship.speed * dt;
    ship.x = Math.max(10, Math.min(W - ship.w - 10, ship.x));
    ship.tilt += ((moveDir * 0.14) - ship.tilt) * Math.min(1, dt * 14);

    if (keys[" "] || keys.w || keys.arrowup || pointerAimActive) shoot();

    // Subtle thruster trail while moving
    if (Math.random() < 0.45) {
      const theme = SHIP_THEMES[getActiveBuddy()];
      particles.push({
        x: ship.x + ship.w * (0.35 + Math.random() * 0.3),
        y: ship.y + ship.h + 2,
        vx: (Math.random() - 0.5) * 18,
        vy: 60 + Math.random() * 45,
        life: 0.18,
        max: 0.18,
        color: theme.engine,
        size: 2.4
      });
    }

    if (boss) {
      updateBoss(dt);
    } else {
      const alive = enemies.filter(e => e.alive);
      alive.forEach(e => { if (e.hitFlash > 0) e.hitFlash -= dt; });
      const moveSpeed = 22 + level * 2 + Math.max(0, (1 - alive.length / 40)) * 30;
      if (enemyTimer > 0.48) {
        enemyTimer = 0;
        let minX = Infinity, maxX = -Infinity;
        alive.forEach(e => {
          minX = Math.min(minX, e.x);
          maxX = Math.max(maxX, e.x + e.w);
        });
        if ((minX < 22 && enemyDir < 0) || (maxX > W - 22 && enemyDir > 0)) {
          enemyDir *= -1;
          alive.forEach(e => { e.y += 18; });
        }
        alive.forEach(e => {
          const t = ENEMY_TYPES[e.type];
          e.x += enemyDir * moveSpeed * 0.48 * t.speed;
          if (e.type === "kamikaze") e.x += (ship.x - e.x) * 0.035;
        });
      }
      if (enemyFire > Math.max(0.28, 1.15 - level * 0.018)) {
        enemyFire = 0;
        enemyShoot();
      }
    }

    bullets.forEach(b => {
      b.y += b.vy * dt;
      if (b.vx) b.x += b.vx * dt;
    });
    bullets = bullets.filter(b => b.y > -40 && b.y < H + 40 && b.x > -40 && b.x < W + 40);

    for (const b of bullets) {
      if (b.enemy) {
        if (b.x < ship.x + ship.w - 4 && b.x + b.w > ship.x + 4 && b.y < ship.y + ship.h - 2 && b.y + b.h > ship.y + 4) {
          b.y = H + 50;
          hitPlayer();
        }
      } else if (boss) {
        if (b.x < boss.x + boss.w && b.x + b.w > boss.x && b.y < boss.y + boss.h && b.y + b.h > boss.y) {
          b.y = -50;
          boss.hp -= 1;
          boss.hitFlash = 0.08;
          shake = 3;
          overdrive = Math.min(100, overdrive + 1.5);
          sfx("hit");
          burst(b.x, b.y, 6, boss.phase === 3 ? "#ff218c" : "#08d9ff", 1);
          if (boss.hp <= 0) handleBossDefeat();
        }
      } else {
        for (const e of enemies) {
          if (!e.alive) continue;
          if (b.x < e.x + e.w && b.x + b.w > e.x && b.y < e.y + e.h && b.y + b.h > e.y) {
            b.y = -50;
            damageEnemy(e, 1, false);
            break;
          }
        }
      }
    }

    // Powerups
    powerups.forEach(p => {
      p.y += p.vy * dt;
      p.ph += dt * 5;
      if (p.x > ship.x - 10 && p.x < ship.x + ship.w + 10 && p.y > ship.y - 10 && p.y < ship.y + ship.h + 10) {
        p.y = H + 99;
        sfx("powerup");
        addRing(ship.x + ship.w / 2, ship.y + ship.h / 2, "#ffd11a", 46);
        if (p.type === "spread") {
          spreadTimer = 9;
          addPopup(ship.x + ship.w / 2, ship.y - 12, "SPREAD!", "#08d9ff");
        } else if (p.type === "rapid") {
          rapidTimer = 9;
          addPopup(ship.x + ship.w / 2, ship.y - 12, "RAPID!", "#ffd11a");
        } else if (p.type === "shield") {
          shieldHits = Math.min(2, shieldHits + 1);
          addPopup(ship.x + ship.w / 2, ship.y - 12, "SHIELD!", "#08d9ff");
        } else {
          lives = Math.min(4, lives + 1);
          addPopup(ship.x + ship.w / 2, ship.y - 12, "+1 LIFE", "#8cf126");
        }
      }
    });
    powerups = powerups.filter(p => p.y < H + 30);

    if (!boss) {
      const alive = enemies.filter(e => e.alive);
      if (alive.some(e => e.y + e.h > ship.y - 4 || (e.x < ship.x + ship.w && e.x + e.w > ship.x && e.y + e.h > ship.y))) {
        lives = 0;
        gameOver();
      }
      if (enemies.every(e => !e.alive)) nextLevel();
    }

    particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 45 * dt;
      p.life -= dt;
    });
    particles = particles.filter(p => p.life > 0);

    rings.forEach(r => {
      r.life -= dt;
      r.r = r.maxR * (1 - Math.max(0, r.life / r.maxLife));
    });
    rings = rings.filter(r => r.life > 0);

    popups.forEach(p => { p.y -= 28 * dt; p.life -= dt; });
    popups = popups.filter(p => p.life > 0);

    updateHud();
  }

  function drawEnemy(e) {
    const t = ENEMY_TYPES[e.type];
    const color = e.hitFlash > 0 ? "#ffffff" : t.color;
    const cx = e.x + e.w / 2;
    const bob = Math.sin(animClock * 4.5 + e.phase) * 2.2;
    const cy = e.y + e.h / 2 + bob;
    const hw = e.w * 0.5;
    const hh = e.h * 0.5;

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle neon aura
    ctx.fillStyle = color + "24";
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(hw, hh) * 1.18, 0, Math.PI * 2);
    ctx.fill();

    if (e.type === "fast") {
      // Sleek dart interceptor
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, hh);
      ctx.lineTo(hw, -hh * 0.4);
      ctx.lineTo(hw * 0.35, -hh);
      ctx.lineTo(-hw * 0.35, -hh);
      ctx.lineTo(-hw, -hh * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-3, -2, 6, 5);
    } else if (e.type === "shooter") {
      // Twin-turret drone
      ctx.fillStyle = color;
      ctx.fillRect(-hw * 0.85, -hh * 0.65, e.w * 0.85, e.h * 0.55);
      ctx.fillRect(-hw * 0.9, -hh * 0.1, 5, hh * 1.1);
      ctx.fillRect(hw * 0.9 - 5, -hh * 0.1, 5, hh * 1.1);
      ctx.fillStyle = "#080b29";
      ctx.fillRect(-hw * 0.45, -hh * 0.35, e.w * 0.45, 5);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(-3, hh * 0.15, 6, 4);
    } else if (e.type === "tank") {
      // Armored hexagon dreadnought
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-hw * 0.6, -hh);
      ctx.lineTo(hw * 0.6, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(hw * 0.65, hh);
      ctx.lineTo(-hw * 0.65, hh);
      ctx.lineTo(-hw, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffffff66";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(-hw * 0.45, -3, 6, 5);
      ctx.fillRect(hw * 0.45 - 6, -3, 6, 5);
    } else if (e.type === "kamikaze") {
      // Spinning fiery dive-mine
      ctx.rotate(animClock * 5 + e.phase);
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? hw : hw * 0.48;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffd11a";
      ctx.beginPath();
      ctx.arc(0, 0, hw * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === "elite") {
      // Winged white-cyan prism commander
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -hh);
      ctx.lineTo(hw, -hh * 0.15);
      ctx.lineTo(hw * 0.55, hh);
      ctx.lineTo(0, hh * 0.45);
      ctx.lineTo(-hw * 0.55, hh);
      ctx.lineTo(-hw, -hh * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#08d9ff";
      ctx.beginPath();
      ctx.arc(0, 0, hw * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Basic neon invader with animated claw pose
      const claw = Math.sin(animClock * 7 + e.phase) > 0 ? 1 : -1;
      ctx.fillStyle = color;
      ctx.fillRect(-hw * 0.72, -hh * 0.6, e.w * 0.72, e.h * 0.65);
      ctx.fillRect(-hw * 0.5, -hh, 4, hh * 0.45);
      ctx.fillRect(hw * 0.5 - 4, -hh, 4, hh * 0.45);
      ctx.fillRect(-hw, -hh * 0.25 + claw * 2, hw * 0.3, hh * 0.85);
      ctx.fillRect(hw * 0.7, -hh * 0.25 + claw * 2, hw * 0.3, hh * 0.85);
      ctx.fillStyle = "#f7f7fb";
      ctx.fillRect(-hw * 0.38, -hh * 0.3, 4, 4);
      ctx.fillRect(hw * 0.38 - 4, -hh * 0.3, 4, 4);
    }

    // Mini HP bar for multi-HP monsters once damaged
    if (e.maxHp > 1 && e.hp < e.maxHp) {
      ctx.restore();
      ctx.fillStyle = "#090d26";
      ctx.fillRect(e.x, e.y - 6, e.w, 3);
      ctx.fillStyle = t.color;
      ctx.fillRect(e.x, e.y - 6, e.w * Math.max(0, e.hp / e.maxHp), 3);
      return;
    }

    ctx.restore();
  }

  function drawBoss() {
    if (!boss) return;
    const b = boss;
    const glow = b.hitFlash > 0 ? "#ffffff" : b.phase === 3 ? "#ff218c" : b.phase === 2 ? "#ffd11a" : "#8d35ff";
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;

    // Animated halo ring
    ctx.save();
    ctx.strokeStyle = glow + "55";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, b.w * 0.62, b.h * 0.68, 0, animClock * 1.6, animClock * 1.6 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.fillStyle = glow + "2a";
    ctx.fillRect(b.x + 6, b.y + 10, b.w - 12, b.h - 4);

    // Armored wings + core hull
    ctx.fillStyle = glow;
    ctx.fillRect(b.x + 14, b.y + 20, b.w - 28, b.h - 20);
    ctx.fillRect(b.x + 36, b.y + 5, b.w - 72, 20);
    ctx.fillRect(b.x, b.y + 30, 18, 28);
    ctx.fillRect(b.x + b.w - 18, b.y + 30, 18, 28);

    // Eyes & core cannon
    ctx.fillStyle = "#05081c";
    ctx.fillRect(b.x + 30, b.y + 35, 22, 16);
    ctx.fillRect(b.x + b.w - 52, b.y + 35, 22, 16);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(b.x + 36, b.y + 39, 10, 8);
    ctx.fillRect(b.x + b.w - 46, b.y + 39, 10, 8);
    ctx.fillStyle = "#ff218c";
    ctx.fillRect(b.x + b.w / 2 - 18, b.y + b.h - 12, 36, 7);

    // Boss HUD bar
    const barW = 240, barX = W / 2 - barW / 2, barY = 18;
    ctx.fillStyle = "#151a40";
    ctx.fillRect(barX, barY, barW, 9);
    ctx.fillStyle = glow;
    ctx.fillRect(barX, barY, barW * Math.max(0, b.hp / b.maxHp), 9);
    ctx.strokeStyle = "#ffffff44";
    ctx.strokeRect(barX, barY, barW, 9);
    ctx.fillStyle = "#f7f7fb";
    ctx.font = '10px "Press Start 2P"';
    ctx.textAlign = "center";
    ctx.fillText(`${b.name} · PHASE ${b.phase}`, W / 2, 13);
  }

  function drawMascotShip() {
    if (!ship || lives <= 0 || state === "gameover" || state === "victory") return;
    if (ship.invuln > 0 && Math.floor(ship.invuln * 14) % 2 === 0) return;

    const buddy = getActiveBuddy();
    const theme = SHIP_THEMES[buddy];
    const cx = ship.x + ship.w / 2;
    const cy = ship.y + ship.h / 2;
    const flameH = 7 + Math.sin(animClock * 36) * 3;

    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const evoScale = [0.84, 1.0, 1.08, 1.15, 1.24][evoLv - 1] || 1;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ship.tilt);
    window.DHOL_CREW?.drawEvolutionFx?.(ctx, 0, 0, evoLv, theme.primary, animClock * 1000, 18);
    ctx.scale(evoScale, evoScale);

    // Shield bubble if active
    if (shieldHits > 0) {
      ctx.strokeStyle = "#08d9ff";
      ctx.fillStyle = "rgba(8, 217, 255, 0.1)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.shadowBlur = 16;
    ctx.shadowColor = theme.primary;

    if (buddy === "glow") {
      // GLOW PHANTOM: Curved crescent spectral starfighter
      ctx.fillStyle = theme.engine;
      ctx.fillRect(-13, 10, 5, flameH);
      ctx.fillRect(8, 10, 5, flameH);

      ctx.fillStyle = "#ff218c";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(24, 6);
      ctx.lineTo(15, 13);
      ctx.lineTo(6, 6);
      ctx.lineTo(0, 12);
      ctx.lineTo(-6, 6);
      ctx.lineTo(-15, 13);
      ctx.lineTo(-24, 6);
      ctx.closePath();
      ctx.fill();

      // Ghost eye canopy
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-5, -2, 3.3, 0, Math.PI * 2);
      ctx.arc(5, -2, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0a0e29";
      ctx.fillRect(-6, -3, 2.5, 3);
      ctx.fillRect(4, -3, 2.5, 3);
    } else if (buddy === "spark") {
      // SPARK VOLT: Forward-swept electric lightning striker
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(-10, 10, 5, flameH);
      ctx.fillRect(5, 10, 5, flameH);

      // Yellow lightning prongs
      ctx.fillStyle = "#ffd11a";
      ctx.beginPath();
      ctx.moveTo(-22, -13); ctx.lineTo(-13, 4); ctx.lineTo(-20, 8);
      ctx.moveTo(22, -13); ctx.lineTo(13, 4); ctx.lineTo(20, 8);
      ctx.fill();

      // Lime hull
      ctx.fillStyle = "#8cf126";
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(16, 4);
      ctx.lineTo(11, 12);
      ctx.lineTo(-11, 12);
      ctx.lineTo(-16, 4);
      ctx.closePath();
      ctx.fill();

      // Dark reactor cockpit
      ctx.fillStyle = "#091408";
      ctx.fillRect(-6, -5, 12, 9);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(-2, -3, 4, 5);
    } else if (buddy === "rex") {
      // REX TURBO: Armored orange twin-engine gunship with cyan goggle cockpit
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(-14, 11, 6, flameH + 2);
      ctx.fillRect(8, 11, 6, flameH + 2);

      // Yellow wing fins
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(-24, 1, 8, 11);
      ctx.fillRect(16, 1, 8, 11);

      // Orange armored hull
      ctx.fillStyle = "#ff9e18";
      ctx.beginPath();
      ctx.moveTo(-8, -15);
      ctx.lineTo(8, -15);
      ctx.lineTo(20, 4);
      ctx.lineTo(18, 12);
      ctx.lineTo(-18, 12);
      ctx.lineTo(-20, 4);
      ctx.closePath();
      ctx.fill();

      // Cyan racing goggles visor
      ctx.fillStyle = "#12163a";
      ctx.strokeStyle = "#08d9ff";
      ctx.lineWidth = 2;
      ctx.fillRect(-10, -7, 20, 7);
      ctx.strokeRect(-10, -7, 20, 7);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(-6, -5, 4, 3);
      ctx.fillRect(2, -5, 4, 3);
    } else if (buddy === "nova") {
      // NOVA STARFOX: Twin-winged gold interceptor with star crest & cyan visor
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(-12, 10, 5, flameH + 2);
      ctx.fillRect(7, 10, 5, flameH + 2);

      // Fox-ear twin wingtips
      ctx.fillStyle = "#fff199";
      ctx.beginPath();
      ctx.moveTo(-24, -10); ctx.lineTo(-15, 6); ctx.lineTo(-22, 11);
      ctx.moveTo(24, -10); ctx.lineTo(15, 6); ctx.lineTo(22, 11);
      ctx.fill();

      ctx.fillStyle = "#ffd11a";
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(22, 5);
      ctx.lineTo(14, 12);
      ctx.lineTo(-14, 12);
      ctx.lineTo(-22, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#0a102d";
      ctx.fillRect(-9, -4, 18, 7);
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(-6, -2, 4, 3);
      ctx.fillRect(2, -2, 4, 3);
    } else if (buddy === "void") {
      // VOID WYRM: Horned abyssal violet stealth craft with crimson core
      ctx.fillStyle = "#d8b4fe";
      ctx.fillRect(-12, 10, 5, flameH + 2);
      ctx.fillRect(7, 10, 5, flameH + 2);

      ctx.fillStyle = "#d8b4fe";
      ctx.beginPath();
      ctx.moveTo(-18, -16); ctx.lineTo(-8, -2); ctx.lineTo(-21, 7);
      ctx.moveTo(18, -16); ctx.lineTo(8, -2); ctx.lineTo(21, 7);
      ctx.fill();

      ctx.fillStyle = "#a855f7";
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.lineTo(22, 4);
      ctx.lineTo(12, 13);
      ctx.lineTo(0, 8);
      ctx.lineTo(-12, 13);
      ctx.lineTo(-22, 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#0b061a";
      ctx.fillRect(-8, -4, 16, 7);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(-5, -2, 3, 3);
      ctx.fillRect(2, -2, 3, 3);
    } else {
      // BIT INTERCEPTOR: Sleek cyan delta-wing fighter with LED visor
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(-11, 10, 5, flameH);
      ctx.fillRect(6, 10, 5, flameH);

      // Antenna tip nose
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(-2, -18, 4, 5);

      ctx.fillStyle = "#08d9ff";
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(23, 6);
      ctx.lineTo(18, 12);
      ctx.lineTo(-18, 12);
      ctx.lineTo(-23, 6);
      ctx.closePath();
      ctx.fill();

      // Dark BIT visor cockpit
      ctx.fillStyle = "#080d28";
      ctx.fillRect(-9, -4, 18, 8);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-6, -2, 4, 4);
      ctx.fillRect(2, -2, 4, 4);
    }

    ctx.restore();
  }

  function draw() {
    ctx.save();
    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    const sy = shake ? (Math.random() - 0.5) * shake : 0;
    ctx.translate(sx, sy);

    // Space backdrop + subtle nebula glow
    ctx.fillStyle = "#05081c";
    ctx.fillRect(-20, -20, W + 40, H + 40);
    const neb = ctx.createRadialGradient(W * 0.5, H * 0.3, 20, W * 0.5, H * 0.45, W * 0.65);
    neb.addColorStop(0, "rgba(141, 53, 255, 0.16)");
    neb.addColorStop(0.6, "rgba(8, 217, 255, 0.06)");
    neb.addColorStop(1, "transparent");
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, W, H);

    // Parallax starfield
    stars.forEach(s => {
      ctx.globalAlpha = 0.28 + s.s / 3.2;
      ctx.fillStyle = s.tint;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    });
    ctx.globalAlpha = 1;

    // Animated scrolling synthwave floor grid
    ctx.strokeStyle = "#19204e";
    ctx.lineWidth = 1;
    for (let y = H - 110 + gridScroll; y < H; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let x = 0; x <= W; x += 45) {
      ctx.beginPath();
      ctx.moveTo(x, H - 110);
      ctx.lineTo(W / 2 + (x - W / 2) * 0.25, H);
      ctx.stroke();
    }

    // Overdrive Beam column
    if (beamTimer > 0) {
      const theme = SHIP_THEMES[getActiveBuddy()];
      const alpha = Math.min(1, beamTimer * 2.4);
      ctx.fillStyle = theme.primary + "33";
      ctx.fillRect(beamX - 68, 0, 136, ship.y);
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.85})`;
      ctx.fillRect(beamX - 18, 0, 36, ship.y);
    }

    enemies.filter(e => e.alive).forEach(drawEnemy);
    drawBoss();

    powerups.forEach(p => {
      const col = p.type === "spread" ? "#08d9ff" : p.type === "rapid" ? "#ffd11a" : p.type === "shield" ? "#c46cff" : "#8cf126";
      const lbl = p.type === "spread" ? "S" : p.type === "rapid" ? "R" : p.type === "shield" ? "🛡" : "+";
      const pulse = Math.sin(p.ph) * 2;
      ctx.fillStyle = col + "33";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 4 + pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#05081c";
      ctx.font = '9px "Press Start 2P"';
      ctx.textAlign = "center";
      ctx.fillText(lbl, p.x, p.y + 4);
    });

    bullets.forEach(b => {
      const col = b.enemy ? (b.color || "#ff218c") : (b.color || "#08d9ff");
      ctx.fillStyle = col + "44";
      ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
      ctx.fillStyle = col;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(b.x + 1, b.y + 2, Math.max(1, b.w - 2), Math.max(2, b.h - 6));
    });

    drawMascotShip();

    // Shockwave rings
    rings.forEach(r => {
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;

    popups.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / 0.85);
      ctx.font = '9px "Press Start 2P"';
      ctx.textAlign = "center";
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    });
    ctx.globalAlpha = 1;

    // Active powerup timer strips at bottom corners
    if (state === "playing") {
      let barY = H - 14;
      if (spreadTimer > 0) {
        ctx.fillStyle = "#08d9ff";
        ctx.font = '8px "DM Mono", monospace';
        ctx.textAlign = "left";
        ctx.fillText(`SPREAD ${spreadTimer.toFixed(1)}s`, 12, barY);
        barY -= 14;
      }
      if (rapidTimer > 0) {
        ctx.fillStyle = "#ffd11a";
        ctx.font = '8px "DM Mono", monospace';
        ctx.textAlign = "left";
        ctx.fillText(`RAPID ${rapidTimer.toFixed(1)}s`, 12, barY);
      }

      // Mascot ship label at bottom-right
      const theme = SHIP_THEMES[getActiveBuddy()];
      ctx.fillStyle = theme.primary + "cc";
      ctx.font = '8px "DM Mono", monospace';
      ctx.textAlign = "right";
      ctx.fillText(theme.name, W - 12, H - 14);
    }

    if (levelBanner > 0 && state === "playing") {
      ctx.globalAlpha = Math.min(1, levelBanner);
      ctx.textAlign = "center";
      ctx.font = '14px "Press Start 2P"';
      ctx.fillStyle = "#ffd11a";
      ctx.fillText(boss ? `BOSS ${level} · ${boss.name}` : `LEVEL ${level} · ${CHAPTERS[chapter - 1]}`, W / 2, 42);
      ctx.globalAlpha = 1;
    }

    if (flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flash})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.033, Math.max(0.001, (t - last) / 1000));
    last = t;
    updateGame(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  document.querySelectorAll(".neon-touch button").forEach(b => {
    const set = down => {
      if (b.dataset.neon === "left") keys.arrowleft = down;
      else if (b.dataset.neon === "right") keys.arrowright = down;
      else if (b.dataset.neon === "over") { if (down) triggerOverdrive(); }
      else keys[" "] = down;
    };
    b.onpointerdown = () => set(true);
    b.onpointerup = () => set(false);
    b.onpointercancel = () => set(false);
    b.onpointerleave = () => set(false);
  });

  // Canvas pointer steer + autofire while dragging
  canvas.addEventListener("pointerdown", e => {
    if (state !== "playing") return;
    pointerAimActive = true;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    ship.x = Math.max(10, Math.min(W - ship.w - 10, px - ship.w / 2));
  });
  canvas.addEventListener("pointermove", e => {
    if (!pointerAimActive || state !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    ship.x = Math.max(10, Math.min(W - ship.w - 10, px - ship.w / 2));
  });
  const stopAim = () => { pointerAimActive = false; };
  window.addEventListener("pointerup", stopAim);
  window.addEventListener("pointercancel", stopAim);

  const onKeyDown = e => {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowleft", "arrowright", "arrowup", " ", "w", "a", "d", "p", "enter", "shift", "e"].includes(k)) {
      e.preventDefault();
    }
    if (k === "p") togglePause();
    if (k === "shift" || k === "e") triggerOverdrive();
    if (k === "enter" && (state === "menu" || state === "gameover" || state === "victory")) reset();
  };

  const onKeyUp = e => {
    keys[e.key.toLowerCase()] = false;
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  initPreview();

  return () => {
    destroyed = true;
    countdownId++;
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("pointerup", stopAim);
    window.removeEventListener("pointercancel", stopAim);
  };
}
