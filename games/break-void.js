const key = "break-void";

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
  id: "break-void",
  title: "BREAK // VOID",
  name: "Break Void",
  description: "Smash cosmic void brick walls with Wide, Multi-Ball, Pierce & Slow capsules.",
  category: "arcade",
  art: "VOID",
  thumbnail: "/src/assets/images/break_void_art_1796799881697.jpg",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = breakVoid();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function breakVoid() {
  shell(`
    <div class="hud">
      <span>SCORE <b id="bvs">0</b></span>
      <span>STAGE <b id="bvlv">1</b></span>
      <span>COMBO <b id="bvcmb">x1</b></span>
      <span>LIVES <b id="bvlife">♥ ♥ ♥</b></span>
      <span>BEST <b id="bvbest">${readScore(key)}</b></span>
    </div>
    <div class="neon-wrap">
      <canvas id="bvc" class="game-canvas" width="700" height="480"></canvas>
      <div class="center-message" id="bvo">
        <div class="pixel-title">BREAK // VOID</div>
        <div class="message-sub">MASCOT DEFLECTOR · WIDE · MULTI-BALL · PIERCE</div>
        <button class="action-btn" id="bvst">SHATTER VOID</button>
      </div>
    </div>
    <div class="game-touch">
      <button data-bv="left" aria-label="Move left">←</button>
      <button data-bv="launch" aria-label="Launch">LAUNCH</button>
      <button data-bv="right" aria-label="Move right">→</button>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="bvpause">PAUSE (P)</button>
      <button class="action-btn small ghost" id="bvrestart">RESTART</button>
    </div>
  `, "Controls: ← → / A-D or Mouse/Drag to move paddle · SPACE launches orb · Catch WIDE, MULTI, PIERCE & SLOW capsules · P pauses.");

  const c = document.getElementById("bvc");
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const W = c.width, H = c.height;

  const sEl = document.getElementById("bvs");
  const lvEl = document.getElementById("bvlv");
  const cmbEl = document.getElementById("bvcmb");
  const lifeEl = document.getElementById("bvlife");
  const bestEl = document.getElementById("bvbest");
  const oEl = document.getElementById("bvo");
  const pauseBtn = document.getElementById("bvpause");
  const restartBtn = document.getElementById("bvrestart");

  const MASCOT_THEMES = {
    bit: { primary: "#08d9ff", accent: "#ffd11a" },
    glow: { primary: "#ff218c", accent: "#c084fc" },
    spark: { primary: "#8cf126", accent: "#ffd11a" },
    rex: { primary: "#ff9e18", accent: "#08d9ff" },
    nova: { primary: "#ffd11a", accent: "#ff218c" },
    void: { primary: "#a855f7", accent: "#ff218c" },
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

  let paddle, balls, bricks, drops, particles, popups;
  let score = 0, best = readScore(key), stage = 1, lives = 3, combo = 1;
  let wideT = 0, pierceT = 0, slowT = 0;
  let run = false, paused = false, destroyed = false, raf = 0, last = 0, animT = 0;
  let keys = {}, pointerX = null;

  const BRICK_COLORS = ["#ff218c", "#8d35ff", "#08d9ff", "#8cf126", "#ffd11a"];

  function buildStage(st) {
    bricks = [];
    const cols = 10;
    const rows = Math.min(7, 4 + Math.floor((st - 1) / 2));
    const bw = 58, bh = 18, gapX = 6, gapY = 6;
    const startX = (W - (cols * bw + (cols - 1) * gapX)) / 2;
    const startY = 56;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if ((st % 3 === 2) && (r + col) % 5 === 0) continue;
        const hp = r === 0 && st >= 2 ? 2 : r === 1 && st >= 4 ? 2 : 1;
        bricks.push({
          x: startX + col * (bw + gapX),
          y: startY + r * (bh + gapY),
          w: bw,
          h: bh,
          hp,
          maxHp: hp,
          color: BRICK_COLORS[r % BRICK_COLORS.length],
          flash: 0
        });
      }
    }
  }

  function spawnBall(stuck = true, bx = paddle.x + paddle.w / 2, by = paddle.y - 8, vx = 180, vy = -330) {
    balls.push({ x: bx, y: by, r: 7, vx, vy, stuck });
  }

  function initState() {
    score = 0; stage = 1; lives = 3; combo = 1;
    wideT = 0; pierceT = 0; slowT = 0; paused = false;
    paddle = { x: W / 2 - 58, y: H - 36, baseW: 116, w: 116, h: 14 };
    balls = []; drops = []; particles = []; popups = [];
    buildStage(1);
    spawnBall(true);
    updateHud();
  }

  function updateHud() {
    sEl.textContent = score;
    lvEl.textContent = stage;
    cmbEl.textContent = `x${combo}`;
    lifeEl.textContent = "♥ ".repeat(Math.max(0, lives)).trim() || "—";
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
      const sp = 40 + Math.random() * 140;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35 + Math.random() * 0.25, color: col });
    }
  }

  function launchStuckBalls() {
    let launched = false;
    for (const b of balls) {
      if (b.stuck) {
        b.stuck = false;
        const speed = 370 + stage * 18;
        const ang = -Math.PI / 2 + (Math.random() - 0.5) * 0.45;
        b.vx = Math.cos(ang) * speed;
        b.vy = Math.sin(ang) * speed;
        launched = true;
      }
    }
    if (launched) sfx("shoot");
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

  function nextStage() {
    stage++;
    score += 250;
    combo = 1;
    drops = [];
    balls = [];
    buildStage(stage);
    spawnBall(true);
    sfx("victory");
    popups.push({ x: W / 2, y: H / 2, text: `STAGE ${stage}!`, color: "#ffd11a", life: 1.2 });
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
      <div class="pixel-title small-title">${rec ? "NEW RECORD!" : "VOID BREACHED"}</div>
      <div class="final-score">${score.toLocaleString("en-US")}</div>
      <div class="message-sub">STAGE ${stage} REACHED</div>
      <button class="action-btn" id="bvagain">PLAY AGAIN</button>`;
    document.getElementById("bvagain").onclick = start;
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.033, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;

    if (run && !paused) {
      if (wideT > 0) wideT = Math.max(0, wideT - dt);
      if (pierceT > 0) pierceT = Math.max(0, pierceT - dt);
      if (slowT > 0) slowT = Math.max(0, slowT - dt);

      paddle.w = wideT > 0 ? 168 : paddle.baseW;
      let move = 0;
      if (keys.arrowleft || keys.a) move -= 1;
      if (keys.arrowright || keys.d) move += 1;
      if (move !== 0) {
        paddle.x += move * 500 * dt;
      } else if (pointerX !== null) {
        paddle.x += (pointerX - paddle.w / 2 - paddle.x) * Math.min(1, dt * 20);
      }
      paddle.x = Math.max(12, Math.min(W - paddle.w - 12, paddle.x));

      const spdScale = slowT > 0 ? 0.72 : 1;

      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (b.stuck) {
          b.x = paddle.x + paddle.w / 2;
          b.y = paddle.y - b.r - 1;
          continue;
        }
        b.x += b.vx * spdScale * dt;
        b.y += b.vy * spdScale * dt;

        if (b.x - b.r < 10) { b.x = 10 + b.r; b.vx = Math.abs(b.vx); sfx("step"); }
        if (b.x + b.r > W - 10) { b.x = W - 10 - b.r; b.vx = -Math.abs(b.vx); sfx("step"); }
        if (b.y - b.r < 10) { b.y = 10 + b.r; b.vy = Math.abs(b.vy); sfx("step"); }

        // Paddle bounce
        if (b.vy > 0 && b.y + b.r >= paddle.y && b.y - b.r <= paddle.y + paddle.h && b.x >= paddle.x - 4 && b.x <= paddle.x + paddle.w + 4) {
          const hitNorm = ((b.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2));
          const clamped = Math.max(-0.92, Math.min(0.92, hitNorm));
          const mag = Math.min(540, Math.hypot(b.vx, b.vy) * 1.01);
          const ang = -Math.PI / 2 + clamped * 1.05;
          b.vx = Math.cos(ang) * mag;
          b.vy = Math.sin(ang) * mag;
          b.y = paddle.y - b.r - 1;
          combo = 1;
          sfx("jump");
          burst(b.x, paddle.y, MASCOT_THEMES[getActiveBuddy()].primary, 6);
        }

        // Brick collisions
        for (let j = bricks.length - 1; j >= 0; j--) {
          const br = bricks[j];
          if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
            if (pierceT <= 0) {
              const ox = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r));
              const oy = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
              if (ox < oy) b.vx *= -1;
              else b.vy *= -1;
            }
            br.hp--;
            br.flash = 0.09;
            if (br.hp <= 0) {
              bricks.splice(j, 1);
              combo = Math.min(10, combo + 1);
              const pts = 25 * combo;
              score += pts;
              sfx("pop");
              burst(br.x + br.w / 2, br.y + br.h / 2, br.color, 10);
              popups.push({ x: br.x + br.w / 2, y: br.y, text: `+${pts}`, color: br.color, life: 0.6 });
              if (Math.random() < 0.22) {
                const kinds = ["wide", "multi", "pierce", "slow"];
                const kind = kinds[Math.floor(Math.random() * kinds.length)];
                drops.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, vy: 135, kind });
              }
            } else {
              sfx("hit");
              score += 10;
            }
            break;
          }
        }

        if (b.y - b.r > H + 12) {
          balls.splice(i, 1);
        }
      }

      if (balls.length === 0) {
        lives--;
        combo = 1;
        sfx("crash");
        if (lives <= 0) {
          gameOver();
          return;
        }
        spawnBall(true);
      }

      // Drops
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.vy * dt;
        if (d.x > paddle.x - 10 && d.x < paddle.x + paddle.w + 10 && d.y > paddle.y - 10 && d.y < paddle.y + paddle.h + 10) {
          drops.splice(i, 1);
          sfx("powerup");
          if (d.kind === "wide") { wideT = 11; popups.push({ x: d.x, y: paddle.y - 12, text: "WIDE!", color: "#08d9ff", life: 0.9 }); }
          else if (d.kind === "pierce") { pierceT = 8; popups.push({ x: d.x, y: paddle.y - 12, text: "PIERCE!", color: "#ff218c", life: 0.9 }); }
          else if (d.kind === "slow") { slowT = 8; popups.push({ x: d.x, y: paddle.y - 12, text: "SLOW ORB", color: "#8cf126", life: 0.9 }); }
          else {
            const ref = balls[0] || { x: paddle.x + paddle.w / 2, y: paddle.y - 10 };
            spawnBall(false, ref.x, ref.y, -210, -340);
            spawnBall(false, ref.x, ref.y, 210, -340);
            popups.push({ x: d.x, y: paddle.y - 12, text: "MULTI-BALL!", color: "#ffd11a", life: 0.9 });
          }
        } else if (d.y > H + 20) {
          drops.splice(i, 1);
        }
      }

      bricks.forEach(br => { if (br.flash > 0) br.flash = Math.max(0, br.flash - dt); });

      if (bricks.length === 0) {
        nextStage();
      }
      updateHud();
    }

    particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    particles = particles.filter(p => p.life > 0);
    popups.forEach(pp => { pp.y -= 28 * dt; pp.life -= dt; });
    popups = popups.filter(pp => pp.life > 0);

    drawScene();
    raf = requestAnimationFrame(loop);
  }

  const bgStars = Array.from({ length: 42 }, (_, i) => ({
    x: (i * 97 + 31) % W,
    y: (i * 53 + 19) % (H - 60),
    s: i % 5 === 0 ? 2 : 1,
    p: i * 0.7
  }));

  function drawScene() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#05081c";
    ctx.fillRect(0, 0, W, H);

    // Subtle 16-bit grid & twinkling cosmic stars
    ctx.fillStyle = "#0e1538";
    for (let gx = 0; gx < W; gx += 35) ctx.fillRect(gx, 0, 1, H);
    for (let gy = 0; gy < H; gy += 35) ctx.fillRect(0, gy, W, 1);

    for (const st of bgStars) {
      const a = 0.25 + 0.55 * Math.abs(Math.sin(animT * 1.8 + st.p));
      ctx.fillStyle = st.s > 1 ? `rgba(8,217,255,${a.toFixed(2)})` : `rgba(223,229,244,${a.toFixed(2)})`;
      ctx.fillRect(st.x, st.y, st.s, st.s);
    }

    // Border walls
    ctx.fillStyle = "#263166";
    ctx.fillRect(0, 0, W, 10);
    ctx.fillRect(0, 0, 10, H);
    ctx.fillRect(W - 10, 0, 10, H);
    ctx.fillStyle = "#4d629c";
    ctx.fillRect(10, 8, W - 20, 2);

    // Bricks
    for (const br of bricks) {
      const col = br.flash > 0 ? "#ffffff" : br.color;
      ctx.fillStyle = "#040614";
      ctx.fillRect(br.x - 1, br.y - 1, br.w + 2, br.h + 2);
      ctx.fillStyle = col;
      ctx.fillRect(br.x, br.y, br.w, br.h);
      ctx.fillStyle = "rgba(255,255,255,0.38)";
      ctx.fillRect(br.x, br.y, br.w, 3);
      ctx.fillStyle = "rgba(4,6,20,0.35)";
      ctx.fillRect(br.x, br.y + br.h - 3, br.w, 3);
      if (br.hp > 1) {
        ctx.fillStyle = "#05081c";
        ctx.fillRect(br.x + br.w / 2 - 6, br.y + 6, 12, 6);
        ctx.fillStyle = "#ffd11a";
        ctx.fillRect(br.x + br.w / 2 - 4, br.y + 7, 8, 4);
      }
    }

    // Drops
    for (const d of drops) {
      const col = d.kind === "wide" ? "#08d9ff" : d.kind === "multi" ? "#ffd11a" : d.kind === "pierce" ? "#ff218c" : "#8cf126";
      const lbl = d.kind[0].toUpperCase();
      ctx.fillStyle = col + "33";
      ctx.fillRect(Math.round(d.x - 13), Math.round(d.y - 11), 26, 22);
      ctx.fillStyle = "#040714";
      ctx.fillRect(Math.round(d.x - 11), Math.round(d.y - 9), 22, 18);
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(d.x - 9), Math.round(d.y - 7), 18, 14);
      ctx.fillStyle = "#05081c";
      ctx.font = '8px "Press Start 2P"';
      ctx.textAlign = "center";
      ctx.fillText(lbl, Math.round(d.x + 1), Math.round(d.y + 4));
    }

    // Mascot Paddle
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    const lv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const px = Math.round(paddle.x), py = Math.round(paddle.y);

    ctx.fillStyle = "#040714";
    ctx.fillRect(px - 2, py - 2, paddle.w + 4, paddle.h + 4);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(px, py, paddle.w, paddle.h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px + 4, py + 2, paddle.w - 8, 3);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(px, py, 10, paddle.h);
    ctx.fillRect(px + paddle.w - 10, py, 10, paddle.h);

    window.DHOL_CREW?.drawMascotSprite?.(ctx, buddy, lv, px + paddle.w / 2, py - 12, 28, animT * 1000, { bobAmp: 0 });

    // Balls
    for (const b of balls) {
      const col = pierceT > 0 ? "#ff218c" : "#ffd11a";
      ctx.fillStyle = col + "44";
      ctx.fillRect(Math.round(b.x - b.r - 3), Math.round(b.y - b.r - 3), b.r * 2 + 6, b.r * 2 + 6);
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(b.x - b.r), Math.round(b.y - b.r), b.r * 2, b.r * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(b.x - 3), Math.round(b.y - 3), 4, 4);
    }

    // Particles & Popups
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / 0.55);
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
    ctx.fillText(`${buddy.toUpperCase()} · LV${lv}`, W - 16, H - 8);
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
    keys[k] = true;
    if (["arrowleft", "arrowright", " ", "a", "d", "p", "enter"].includes(k)) e.preventDefault();
    if (k === "p") togglePause();
    if (k === " " && run && !paused) launchStuckBalls();
    if ((k === "enter" || k === " ") && !run) start();
  };
  const onKeyUp = e => { keys[e.key.toLowerCase()] = false; };

  c.addEventListener("pointermove", e => {
    const rect = c.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width) * W;
  });
  c.addEventListener("pointerdown", e => {
    const rect = c.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width) * W;
    if (!run) start();
    else if (!paused) launchStuckBalls();
  });

  document.getElementById("bvst").onclick = start;
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };
  restartBtn.onclick = () => { restartBtn.blur(); start(); };

  document.querySelectorAll("[data-bv]").forEach(b => {
    const act = b.dataset.bv;
    const set = down => {
      if (act === "left") keys.arrowleft = down;
      else if (act === "right") keys.arrowright = down;
      else if (down) {
        if (!run) start();
        else launchStuckBalls();
      }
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
  };
}
