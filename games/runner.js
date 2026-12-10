const key = "runner";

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
  id: "runner",
  title: "STAR RUNNER",
  name: "Star Runner",
  description: "Endless horizon sprint with double jump, air-dash, crystal spikes & star combos.",
  category: "arcade",
  art: "STAR",
  thumbnail: "/src/assets/images/star_runner_art_1796799882693.jpg",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = starRunner();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function starRunner() {
  shell(`
    <div class="hud">
      <span>SCORE <b id="rrs">0</b></span>
      <span>SPEED <b id="rrspd">1.0x</b></span>
      <span>DASH <b id="rrdash">READY</b></span>
      <span>SHIELD <b id="rrsh">OFF</b></span>
      <span>BEST <b id="rrbest">${readScore(key)}</b></span>
    </div>
    <div class="neon-wrap">
      <canvas id="rrc" class="game-canvas" width="720" height="420"></canvas>
      <div class="center-message" id="rro">
        <div class="pixel-title">STAR RUNNER</div>
        <div class="message-sub">DOUBLE JUMP · AIR DASH · FAST-FALL · STAR COMBOS</div>
        <button class="action-btn" id="rrst">START SPRINT</button>
      </div>
    </div>
    <div class="game-touch">
      <button data-rr="jump" aria-label="Jump">JUMP</button>
      <button data-rr="dash" aria-label="Air Dash">DASH</button>
      <button data-rr="drop" aria-label="Fast Fall">↓</button>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="rrpause">PAUSE (P)</button>
      <button class="action-btn small ghost" id="rrrestart">RESTART</button>
    </div>
  `, "Controls: SPACE / W / ↑ Double Jump · SHIFT / E Air Dash · ↓ / S Fast-Fall · P Pauses.");

  const c = document.getElementById("rrc");
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const W = c.width, H = c.height;
  const GROUND_Y = 342;

  const sEl = document.getElementById("rrs");
  const spdEl = document.getElementById("rrspd");
  const dashEl = document.getElementById("rrdash");
  const shEl = document.getElementById("rrsh");
  const bestEl = document.getElementById("rrbest");
  const oEl = document.getElementById("rro");
  const pauseBtn = document.getElementById("rrpause");
  const restartBtn = document.getElementById("rrrestart");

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

  let player, obstacles, stars, bgStars, particles, popups;
  let score = 0, best = readScore(key), speed = 320, spawnT = 0;
  let run = false, paused = false, destroyed = false, raf = 0, last = 0, animT = 0;
  let scrollX = 0, shield = false;

  function initState() {
    score = 0; speed = 320; spawnT = 0.7; shield = false; paused = false;
    player = { x: 112, y: GROUND_Y - 40, vy: 0, w: 34, h: 40, jumps: 0, dashT: 0, dashCd: 0, invuln: 0, squash: 0 };
    obstacles = []; stars = []; particles = []; popups = [];
    bgStars = Array.from({ length: 65 }, () => ({
      x: Math.random() * W,
      y: Math.random() * (GROUND_Y - 30),
      s: 1 + Math.random() * 2,
      v: 24 + Math.random() * 65
    }));
    updateHud();
  }

  function updateHud() {
    const sc = Math.floor(score);
    sEl.textContent = sc;
    spdEl.textContent = `${(speed / 320).toFixed(1)}x`;
    dashEl.textContent = player.dashCd > 0 ? `${player.dashCd.toFixed(1)}s` : "READY";
    dashEl.style.color = player.dashCd <= 0 ? "#8cf126" : "#ffd11a";
    shEl.textContent = shield ? "ON" : "OFF";
    shEl.style.color = shield ? "#08d9ff" : "";
    if (sc > best) {
      best = sc;
      bestEl.textContent = best;
      save(best);
    }
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function burst(x, y, col, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 140;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35, color: col });
    }
  }

  function doJump() {
    if (!run || paused) return;
    if (player.jumps < 2) {
      player.vy = player.jumps === 0 ? -570 : -510;
      player.jumps++;
      player.squash = 0.8;
      sfx("jump");
      burst(player.x + player.w / 2, player.y + player.h, "#08d9ff", 7);
    }
  }

  function doDash() {
    if (!run || paused || player.dashCd > 0) return;
    player.dashT = 0.24;
    player.dashCd = 1.6;
    player.vy = Math.min(player.vy, 0);
    player.invuln = 0.28;
    sfx("dash");
    burst(player.x, player.y + player.h / 2, "#ffd11a", 12);
    popups.push({ x: player.x + 20, y: player.y - 10, text: "DASH!", color: "#ffd11a", life: 0.6 });
  }

  function doFastFall() {
    if (!run || paused) return;
    if (player.y + player.h < GROUND_Y) {
      player.vy = Math.max(player.vy, 640);
      sfx("step");
    }
  }

  function spawnPattern() {
    const r = Math.random();
    if (r < 0.32) {
      // Crystal spikes
      const count = Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        obstacles.push({ x: W + 30 + i * 28, y: GROUND_Y - 34, w: 24, h: 34, kind: "spike" });
      }
    } else if (r < 0.65) {
      // Hover drone at jump height
      obstacles.push({ x: W + 40, y: GROUND_Y - 82, w: 32, h: 24, kind: "drone" });
    } else {
      // Tall monolith
      obstacles.push({ x: W + 40, y: GROUND_Y - 58, w: 28, h: 58, kind: "pillar" });
    }

    // Star arc
    const arcY = GROUND_Y - 90 - Math.random() * 55;
    const isShield = !shield && Math.random() < 0.14;
    stars.push({
      x: W + 55,
      y: arcY,
      kind: isShield ? "shield" : "star",
      taken: false
    });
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
    const sc = Math.floor(score);
    const rec = save(sc);
    if (rec) best = sc;
    updateHud();
    oEl.classList.remove("hidden");
    oEl.innerHTML = `
      <div class="pixel-title small-title">${rec ? "NEW RECORD!" : "WIPEOUT"}</div>
      <div class="final-score">${sc.toLocaleString("en-US")}</div>
      <div class="message-sub">TOP SPEED ${(speed / 320).toFixed(1)}x</div>
      <button class="action-btn" id="rragain">SPRINT AGAIN</button>`;
    document.getElementById("rragain").onclick = start;
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.033, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;

    bgStars.forEach(st => {
      st.x -= st.v * (run && !paused ? speed / 320 : 0.4) * dt;
      if (st.x < -4) { st.x = W + 4; st.y = Math.random() * (GROUND_Y - 30); }
    });

    if (run && !paused) {
      speed = Math.min(640, speed + 7.5 * dt);
      const effSpeed = player.dashT > 0 ? speed * 1.55 : speed;
      scrollX = (scrollX + effSpeed * dt) % 48;
      score += effSpeed * 0.055 * dt;

      if (player.dashT > 0) player.dashT = Math.max(0, player.dashT - dt);
      if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (player.squash > 0) player.squash = Math.max(0, player.squash - dt * 5);

      if (player.dashT <= 0) {
        player.vy += 1480 * dt;
        player.y += player.vy * dt;
      }

      if (player.y + player.h >= GROUND_Y) {
        if (player.vy > 180) player.squash = 0.7;
        player.y = GROUND_Y - player.h;
        player.vy = 0;
        player.jumps = 0;
      }

      spawnT -= dt;
      if (spawnT <= 0) {
        spawnPattern();
        spawnT = Math.max(0.7, 1.48 - (speed - 320) * 0.0018);
      }

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const ob = obstacles[i];
        ob.x -= effSpeed * dt;
        if (ob.x + ob.w < -20) {
          obstacles.splice(i, 1);
          continue;
        }
        if (
          player.invuln <= 0 &&
          player.x + 6 < ob.x + ob.w - 4 &&
          player.x + player.w - 6 > ob.x + 4 &&
          player.y + 6 < ob.y + ob.h - 4 &&
          player.y + player.h - 4 > ob.y + 4
        ) {
          if (player.dashT > 0) {
            obstacles.splice(i, 1);
            score += 65;
            sfx("pop");
            burst(ob.x + ob.w / 2, ob.y + ob.h / 2, "#ffd11a", 12);
            popups.push({ x: ob.x, y: ob.y, text: "SMASH +65", color: "#ffd11a", life: 0.65 });
          } else if (shield) {
            shield = false;
            player.invuln = 1.0;
            obstacles.splice(i, 1);
            sfx("powerup");
            burst(player.x + player.w / 2, player.y + player.h / 2, "#08d9ff", 14);
            popups.push({ x: player.x, y: player.y - 12, text: "SHIELD SAVED!", color: "#08d9ff", life: 0.8 });
          } else {
            gameOver();
            return;
          }
        }
      }

      for (let i = stars.length - 1; i >= 0; i--) {
        const st = stars[i];
        st.x -= effSpeed * dt;
        if (st.taken || st.x < -20) {
          stars.splice(i, 1);
          continue;
        }
        if (Math.abs((player.x + player.w / 2) - st.x) < 28 && Math.abs((player.y + player.h / 2) - st.y) < 28) {
          st.taken = true;
          if (st.kind === "shield") {
            shield = true;
            sfx("powerup");
            burst(st.x, st.y, "#08d9ff", 12);
            popups.push({ x: st.x, y: st.y - 10, text: "SHIELD!", color: "#08d9ff", life: 0.75 });
          } else {
            score += 45;
            sfx("coin");
            burst(st.x, st.y, "#ffd11a", 10);
            popups.push({ x: st.x, y: st.y - 10, text: "+45", color: "#ffd11a", life: 0.65 });
          }
        }
      }

      updateHud();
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
    ctx.fillStyle = "#05081c";
    ctx.fillRect(0, 0, W, H);

    // Pixel Moon in upper sky
    ctx.fillStyle = "#ffd11a26";
    ctx.fillRect(W - 102, 34, 42, 42);
    ctx.fillStyle = "#ffd11a";
    ctx.fillRect(W - 96, 40, 30, 30);
    ctx.fillStyle = "#05081c";
    ctx.fillRect(W - 84, 42, 20, 22);

    bgStars.forEach(st => {
      ctx.fillStyle = st.s > 2 ? "#08d9ff" : "#94a3b8";
      ctx.fillRect(Math.round(st.x), Math.round(st.y), Math.round(st.s), Math.round(st.s));
    });

    // Horizon skyline silhouettes with pixel lights
    for (let x = -48; x < W + 48; x += 64) {
      const bx = Math.round(x - (scrollX * 0.4) % 64);
      const bh = 38 + (Math.abs(x * 17) % 45);
      ctx.fillStyle = "#0d1436";
      ctx.fillRect(bx, GROUND_Y - bh, 48, bh);
      ctx.fillStyle = "#38e8ff24";
      ctx.fillRect(bx + 8, GROUND_Y - bh + 8, 6, 6);
      ctx.fillRect(bx + 28, GROUND_Y - bh + 18, 6, 6);
    }

    // Track Ground
    ctx.fillStyle = "#0c1330";
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
    ctx.fillStyle = "#08d9ff";
    ctx.fillRect(0, GROUND_Y, W, 3);
    ctx.fillStyle = "#1b285c";
    for (let x = -48; x < W + 48; x += 48) {
      ctx.fillRect(Math.round(x - scrollX), GROUND_Y + 12, 24, 4);
    }

    // Obstacles
    for (const ob of obstacles) {
      const ox = Math.round(ob.x), oy = Math.round(ob.y);
      if (ob.kind === "spike") {
        ctx.fillStyle = "#ff218c";
        ctx.fillRect(ox + 8, oy, 8, 8);
        ctx.fillRect(ox + 4, oy + 8, 16, 10);
        ctx.fillRect(ox, oy + 18, ob.w, 16);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(ox + 10, oy + 4, 4, 8);
      } else if (ob.kind === "drone") {
        ctx.fillStyle = "#ff9e18";
        ctx.fillRect(ox, oy + 4, ob.w, 14);
        ctx.fillStyle = "#38e8ff";
        ctx.fillRect(ox + ob.w - 4, oy + 8, 6, 4);
        ctx.fillStyle = "#05081c";
        ctx.fillRect(ox + 6, oy + 8, 10, 6);
        ctx.fillStyle = "#ffd11a";
        ctx.fillRect(ox + 8, oy + 9, 6, 4);
      } else {
        ctx.fillStyle = "#8d35ff";
        ctx.fillRect(ox, oy, ob.w, ob.h);
        ctx.fillStyle = "#c084fc";
        ctx.fillRect(ox + 2, oy + 2, ob.w - 4, 6);
      }
    }

    // Pickups
    for (const st of stars) {
      const sx = Math.round(st.x), sy = Math.round(st.y + Math.sin(animT * 6) * 3);
      if (st.kind === "shield") {
        ctx.fillStyle = "#08d9ff";
        ctx.fillRect(sx - 9, sy - 9, 18, 18);
        ctx.fillStyle = "#05081c";
        ctx.fillRect(sx - 5, sy - 5, 10, 10);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(sx - 2, sy - 2, 4, 4);
      } else {
        ctx.fillStyle = "#ffd11a";
        ctx.fillRect(sx - 2, sy - 9, 4, 18);
        ctx.fillRect(sx - 9, sy - 2, 18, 4);
        ctx.fillRect(sx - 5, sy - 5, 10, 10);
      }
    }

    // Mascot Runner
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    const lv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const pcx = Math.round(player.x + player.w / 2);
    const pcy = Math.round(player.y + player.h / 2);
    const sx = 1 + player.squash * 0.16;
    const sy = 1 - player.squash * 0.16;

    if (player.dashT > 0) {
      ctx.fillStyle = "#ffd11a88";
      ctx.fillRect(pcx - 42, pcy - 12, 24, 4);
      ctx.fillRect(pcx - 52, pcy + 2, 30, 4);
    }

    if (player.invuln <= 0 || Math.floor(animT * 18) % 2 === 0) {
      window.DHOL_CREW?.drawEvolutionFx?.(ctx, pcx, pcy, lv, theme.primary, animT * 1000, 22, buddy);
      if (shield) {
        window.DHOL_CREW?.drawPixelRing?.(ctx, pcx, pcy, 27, "#08d9ff", 2, true, animT * 3);
      }
      window.DHOL_CREW?.drawMascotSprite?.(ctx, buddy, lv, pcx, pcy, 38, animT * 1000, { bobAmp: 0, squashX: sx, squashY: sy });
    }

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

    ctx.save();
    ctx.globalAlpha = 0.72;
    ctx.font = '7px "Silkscreen", monospace';
    ctx.textAlign = "right";
    ctx.fillStyle = "#dfe5f4";
    ctx.fillText(`${buddy.toUpperCase()} · LV${lv}`, W - 10, H - 8);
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
    if ([" ", "arrowup", "arrowdown", "w", "s", "shift", "e", "p", "enter"].includes(k)) e.preventDefault();
    if (k === "p") togglePause();
    else if ((k === " " || k === "w" || k === "arrowup")) {
      if (!run) start();
      else doJump();
    } else if (k === "shift" || k === "e") {
      doDash();
    } else if (k === "arrowdown" || k === "s") {
      doFastFall();
    } else if (k === "enter" && !run) {
      start();
    }
  };

  c.addEventListener("pointerdown", () => {
    if (!run) start();
    else doJump();
  });

  document.getElementById("rrst").onclick = start;
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };
  restartBtn.onclick = () => { restartBtn.blur(); start(); };

  document.querySelectorAll("[data-rr]").forEach(b => {
    const act = b.dataset.rr;
    b.onpointerdown = () => {
      if (!run) { start(); return; }
      if (act === "jump") doJump();
      else if (act === "dash") doDash();
      else if (act === "drop") doFastFall();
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
