/*
 * DHØL Arcade — BREAK//VOID
 * One-file game module.
 */

const key = "break-void";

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

export const gameInfo = {
  id: "break-void",
  title: "BREAK//VOID",
  name: "Break//Void",
  description: "Break the grid. Control the void.",
  category: "arcade",
  art: "BREAK//VOID",
  thumbnail: "",
  version: "1.2.0"
};

export function init() {
  const mount = document.getElementById("mount");
  const controls = document.getElementById("controls");
  if (!mount) return;
  if (controls) {
    controls.textContent = "Controls: ← → / A-D or move mouse/pointer on canvas · SPACE to launch · P to pause · Catch drops: WIDE, MULTI, PIERCE, +1 LIFE.";
  }

  mount.innerHTML = `
    <div class="screen">
      <div class="play-ui breakvoid-ui">
        <div class="hud">
          <span>SCORE <b id="bv-score">0</b></span>
          <span>LEVEL <b id="bv-level">1</b></span>
          <span>COMBO <b id="bv-combo">x1</b></span>
          <span>LIVES <b id="bv-lives">♥ ♥ ♥</b></span>
          <span>BEST <b>${readScore("break-void")}</b></span>
        </div>
        <div class="neon-wrap">
          <canvas id="breakvoid-canvas" class="game-canvas" width="720" height="480"></canvas>
          <div class="center-message" id="bv-message">
            <div class="pixel-title">BREAK<br>//VOID</div>
            <div class="message-sub">BREAK THE GRID · CATCH POWER-UPS</div>
            <button class="action-btn" id="bv-start">INSERT COIN / START</button>
          </div>
        </div>
        <div class="game-touch">
          <button id="bv-left">←</button>
          <button id="bv-fire">LAUNCH</button>
          <button id="bv-right">→</button>
        </div>
        <div class="game-actions">
          <button class="action-btn small" id="bv-pause">PAUSE</button>
          <button class="action-btn small ghost" id="bv-restart">RESTART</button>
        </div>
      </div>
    </div>
  `;

  const canvas = document.getElementById("breakvoid-canvas");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("bv-score");
  const levelEl = document.getElementById("bv-level");
  const comboEl = document.getElementById("bv-combo");
  const livesEl = document.getElementById("bv-lives");
  const message = document.getElementById("bv-message");
  const pauseBtn = document.getElementById("bv-pause");

  const W = canvas.width, H = canvas.height;
  const keys = {};
  let paddle, balls, blocks, particles, powerups, popups, stars;
  let score = 0, level = 1, combo = 1, lives = 3, state = "menu";
  let raf = 0, last = 0, levelTimer = 0, wideTimer = 0, pierceTimer = 0, shake = 0;

  const palettes = [
    ["#08d9ff", "#8d35ff", "#ff218c"],
    ["#ffd11a", "#08d9ff", "#ff218c"],
    ["#8d35ff", "#08d9ff", "#8cf126"]
  ];

  function makeLevel() {
    blocks = [];
    const rows = Math.min(4 + Math.floor((level - 1) / 3), 7);
    const cols = 10;
    const gap = 5;
    const bw = 60, bh = 20;
    const startX = (W - (cols * bw + (cols - 1) * gap)) / 2;
    const startY = 55;
    const colors = palettes[(level - 1) % palettes.length];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const skip =
          level % 4 === 0 ? (r === 1 && c > 1 && c < 8) :
          level % 4 === 1 ? ((r + c) % 5 === 0) :
          level % 4 === 2 ? (c === 4 || c === 5) :
          false;

        if (skip) continue;

        const specialRoll = (r * 7 + c * 11 + level) % 17;
        let type = "normal";
        let hp = 1;

        if (specialRoll === 0 && level >= 2) {
          type = "shield";
          hp = 2 + Math.floor(level / 8);
        } else if (specialRoll === 1) {
          type = "energy";
        } else if (specialRoll === 2 && level >= 3) {
          type = "void";
        }

        blocks.push({
          x: startX + c * (bw + gap),
          y: startY + r * (bh + gap),
          w: bw,
          h: bh,
          hp,
          maxHp: hp,
          type,
          color: colors[(r + c) % colors.length],
          alive: true
        });
      }
    }
  }

  function resetBall() {
    paddle = { x: W / 2 - 58, y: H - 32, w: 116, h: 12, speed: 500 };
    balls = [{
      x: paddle.x + paddle.w / 2,
      y: paddle.y - 9,
      r: 7,
      vx: (Math.random() > .5 ? 1 : -1) * 230,
      vy: -320,
      stuck: true,
      trail: []
    }];
  }

  function initPreview() {
    cancelAnimationFrame(raf);
    score = 0;
    level = 1;
    combo = 1;
    lives = 3;
    wideTimer = 0;
    pierceTimer = 0;
    shake = 0;
    particles = [];
    powerups = [];
    popups = [];
    stars = Array.from({length: 70}, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: .5 + Math.random() * 1.5,
      v: 10 + Math.random() * 25
    }));
    resetBall();
    makeLevel();
    updateHud();
    draw();
  }

  function reset() {
    initPreview();
    state = "playing";
    pauseBtn.textContent = "PAUSE";
    message.classList.add("hidden");
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function nextLevel() {
    if (level >= 20) {
      state = "victory";
      sfx("victory");
      pauseBtn.textContent = "PAUSE";
      const record = save(score);
      message.classList.remove("hidden");
      message.innerHTML = `
        <div class="pixel-title">${record ? "NEW RECORD!" : "VOID<br>BREACHED"}</div>
        <div class="message-sub">20 LEVELS CLEARED</div>
        <div class="final-score">${String(score).padStart(6, "0")}</div>
        <button class="action-btn" id="bv-again">PLAY AGAIN</button>
      `;
      document.getElementById("bv-again").onclick = reset;
      return;
    }

    level++;
    score += 100 * level;
    combo = 1;
    powerups = [];
    sfx("clear");
    makeLevel();
    resetBall();
    levelTimer = 1.5;
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = score;
    levelEl.textContent = level;
    comboEl.textContent = `x${combo}`;
    livesEl.textContent = "♥ ".repeat(Math.max(0, lives)).trim() || "—";
  }

  function burst(x, y, color, count = 10) {
    if (particles.length > 160) particles.splice(0, particles.length - 130);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 50 + Math.random() * 170;
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: .32 + Math.random() * .32,
        color
      });
    }
  }

  function spawnPowerup(x, y, force = false) {
    if (!force && Math.random() > 0.16) return;
    const r = Math.random();
    const type = r < 0.34 ? "wide" : r < 0.66 ? "multi" : r < 0.9 ? "pierce" : "life";
    powerups.push({ x, y, vy: 120, type, r: 10 });
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, life: .8 });
  }

  function releaseBalls() {
    let launched = false;
    balls.forEach(b => {
      if (b.stuck) {
        b.stuck = false;
        b.vy = -330;
        launched = true;
      }
    });
    if (launched) sfx("shoot");
  }

  function launch() {
    if (state === "menu" || state === "lost" || state === "victory") reset();
    else if (state === "playing") releaseBalls();
  }

  document.getElementById("bv-start").onclick = launch;
  document.getElementById("bv-restart").onclick = reset;

  pauseBtn.onclick = () => {
    if (state === "playing") {
      state = "paused";
      pauseBtn.textContent = "RESUME";
      message.classList.remove("hidden");
      message.innerHTML = `<div class="pixel-title small-title">PAUSED</div><div class="message-sub">PRESS P TO CONTINUE</div>`;
    } else if (state === "paused") {
      state = "playing";
      pauseBtn.textContent = "PAUSE";
      message.classList.add("hidden");
      last = performance.now();
    }
  };

  function setKey(k, value) {
    keys[k] = value;
  }

  const leftBtn = document.getElementById("bv-left");
  const rightBtn = document.getElementById("bv-right");
  leftBtn.onpointerdown = () => setKey("left", true);
  leftBtn.onpointerup = () => setKey("left", false);
  leftBtn.onpointercancel = () => setKey("left", false);
  leftBtn.onpointerleave = () => setKey("left", false);
  rightBtn.onpointerdown = () => setKey("right", true);
  rightBtn.onpointerup = () => setKey("right", false);
  rightBtn.onpointercancel = () => setKey("right", false);
  rightBtn.onpointerleave = () => setKey("right", false);
  document.getElementById("bv-fire").onclick = launch;

  canvas.addEventListener("pointermove", e => {
    if (state !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (W / rect.width);
    paddle.x = Math.max(8, Math.min(W - paddle.w - 8, px - paddle.w / 2));
  });
  canvas.addEventListener("pointerdown", () => {
    if (state === "playing") releaseBalls();
  });

  const keyDown = e => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (["arrowleft", "arrowright", "a", "d", " ", "p", "enter"].includes(k)) {
      e.preventDefault();
    }
    if (k === "p") {
      pauseBtn.click();
    }
    if (k === "enter" || k === " ") {
      launch();
    }
  };
  const keyUp = e => { keys[e.key.toLowerCase()] = false; };

  document.addEventListener("keydown", keyDown);
  document.addEventListener("keyup", keyUp);

  function update(dt) {
    if (state !== "playing") return;

    levelTimer = Math.max(0, levelTimer - dt);
    wideTimer = Math.max(0, wideTimer - dt);
    pierceTimer = Math.max(0, pierceTimer - dt);
    shake = Math.max(0, shake - dt * 28);

    const targetW = wideTimer > 0 ? 168 : 116;
    if (paddle.w !== targetW) {
      const center = paddle.x + paddle.w / 2;
      paddle.w = targetW;
      paddle.x = Math.max(8, Math.min(W - paddle.w - 8, center - paddle.w / 2));
    }

    stars.forEach(s => {
      s.y += s.v * dt;
      if (s.y > H) s.y = -2;
    });

    if (keys.arrowleft || keys.a || keys.left) paddle.x -= paddle.speed * dt;
    if (keys.arrowright || keys.d || keys.right) paddle.x += paddle.speed * dt;
    paddle.x = Math.max(8, Math.min(W - paddle.w - 8, paddle.x));

    for (const ball of balls) {
      if (ball.stuck) {
        ball.x = paddle.x + paddle.w / 2;
        ball.y = paddle.y - ball.r - 1;
        continue;
      }

      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 7) ball.trail.shift();

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x < ball.r) {
        ball.x = ball.r;
        ball.vx = Math.abs(ball.vx);
        sfx("step");
      }
      if (ball.x > W - ball.r) {
        ball.x = W - ball.r;
        ball.vx = -Math.abs(ball.vx);
        sfx("step");
      }
      if (ball.y < ball.r) {
        ball.y = ball.r;
        ball.vy = Math.abs(ball.vy);
        sfx("step");
      }

      // Paddle collision.
      if (
        ball.vy > 0 &&
        ball.x > paddle.x - ball.r &&
        ball.x < paddle.x + paddle.w + ball.r &&
        ball.y + ball.r > paddle.y &&
        ball.y < paddle.y + paddle.h + 8
      ) {
        const hit = Math.max(-1, Math.min(1, (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2)));
        const speed = Math.min(540, Math.hypot(ball.vx, ball.vy) * 1.01);
        const angle = hit * 1.1;
        ball.vx = Math.sin(angle) * speed;
        ball.vy = -Math.max(170, Math.cos(angle) * speed);
        ball.y = paddle.y - ball.r;
        combo = 1;
        sfx("hit");
      }

      // Block collision.
      for (const b of blocks) {
        if (!b.alive) continue;

        if (
          ball.x + ball.r > b.x &&
          ball.x - ball.r < b.x + b.w &&
          ball.y + ball.r > b.y &&
          ball.y - ball.r < b.y + b.h
        ) {
          if (pierceTimer <= 0 || b.hp > 1) {
            const prevY = ball.y - ball.vy * dt;
            if (prevY + ball.r <= b.y || prevY - ball.r >= b.y + b.h) {
              ball.vy *= -1;
            } else {
              ball.vx *= -1;
            }
            if (Math.abs(ball.vy) < 130) {
              ball.vy = Math.sign(ball.vy || -1) * 150;
            }
          }

          if (b.type === "void") {
            ball.vx += (Math.random() - .5) * 150;
            shake = 6;
          }

          b.hp--;
          burst(ball.x, ball.y, b.color, b.hp <= 0 ? 14 : 6);

          if (b.hp <= 0) {
            b.alive = false;
            combo = Math.min(99, combo + 1);
            const gained = (b.type === "energy" ? 75 : b.type === "void" ? 100 : 25) * combo;
            score += gained;
            sfx("pop");
            spawnPowerup(b.x + b.w / 2, b.y + b.h / 2, b.type === "energy");
            if (combo >= 4) addPopup(b.x + b.w / 2, b.y, `+${gained}`, "#ffd11a");

            if (b.type === "void") {
              ball.vx *= 1.06;
              ball.vy *= 1.06;
            }
          } else {
            sfx("hit");
          }
          break;
        }
      }
    }

    balls = balls.filter(b => b.y <= H + 20);
    if (balls.length === 0) {
      lives--;
      combo = 1;
      sfx("crash");
      if (lives <= 0) {
        state = "lost";
        sfx("gameover");
        pauseBtn.textContent = "PAUSE";
        const record = save(score);
        message.classList.remove("hidden");
        message.innerHTML = `
          <div class="pixel-title">${record ? "NEW RECORD!" : "VOID GOT YOU"}</div>
          <div class="final-score">${String(score).padStart(6, "0")}</div>
          <button class="action-btn" id="bv-again">TRY AGAIN</button>
        `;
        document.getElementById("bv-again").onclick = reset;
        updateHud();
        return;
      }
      resetBall();
    }

    // Falling power-ups.
    powerups.forEach(p => {
      p.y += p.vy * dt;
      if (
        p.x + p.r > paddle.x &&
        p.x - p.r < paddle.x + paddle.w &&
        p.y + p.r > paddle.y &&
        p.y - p.r < paddle.y + paddle.h
      ) {
        p.y = H + 99;
        sfx("powerup");
        if (p.type === "wide") {
          wideTimer = 10;
          addPopup(paddle.x + paddle.w / 2, paddle.y - 12, "WIDE!", "#08d9ff");
        } else if (p.type === "pierce") {
          pierceTimer = 8;
          addPopup(paddle.x + paddle.w / 2, paddle.y - 12, "PIERCE!", "#ffd11a");
        } else if (p.type === "life") {
          lives = Math.min(4, lives + 1);
          addPopup(paddle.x + paddle.w / 2, paddle.y - 12, "+1 LIFE", "#8cf126");
        } else if (p.type === "multi" && balls.length < 4) {
          const src = balls[0];
          balls.push({
            x: src.x, y: src.y, r: src.r,
            vx: -src.vx || 220, vy: -Math.abs(src.vy || 300),
            stuck: false, trail: []
          });
          addPopup(paddle.x + paddle.w / 2, paddle.y - 12, "MULTI!", "#ff218c");
        }
      }
    });
    powerups = powerups.filter(p => p.y < H + 30);

    if (blocks.every(b => !b.alive)) nextLevel();

    particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    particles = particles.filter(p => p.life > 0);
    popups.forEach(p => { p.y -= 28 * dt; p.life -= dt; });
    popups = popups.filter(p => p.life > 0);
    updateHud();
  }

  function draw() {
    ctx.save();
    const sx = shake ? (Math.random() - .5) * shake : 0;
    const sy = shake ? (Math.random() - .5) * shake : 0;
    ctx.translate(sx, sy);

    ctx.fillStyle = "#05081c";
    ctx.fillRect(-10, -10, W + 20, H + 20);

    stars.forEach(s => {
      ctx.globalAlpha = .2 + s.s / 3;
      ctx.fillStyle = s.s > 1.3 ? "#08d9ff" : "#ffffff";
      ctx.fillRect(s.x, s.y, s.s, s.s);
    });
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "#151a40";
    ctx.lineWidth = 1;
    for (let y = H - 100; y < H; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    blocks.forEach(b => {
      if (!b.alive) return;
      let color = b.color;
      if (b.type === "void") color = "#8d35ff";
      if (b.type === "energy") color = "#ffd11a";
      if (b.type === "shield" && b.hp < b.maxHp) color = "#ffffff";

      ctx.fillStyle = color + "28";
      ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
      ctx.fillStyle = color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = "#05081c";
      ctx.fillRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);

      ctx.fillStyle = color;
      if (b.type === "void") {
        ctx.beginPath();
        ctx.arc(b.x + b.w / 2, b.y + b.h / 2, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.type === "energy") {
        ctx.fillRect(b.x + b.w / 2 - 2, b.y + 4, 4, b.h - 8);
      } else {
        ctx.fillRect(b.x + 5, b.y + 5, b.w - 10, 3);
      }
    });

    powerups.forEach(p => {
      const col = p.type === "wide" ? "#08d9ff" : p.type === "multi" ? "#ff218c" : p.type === "pierce" ? "#ffd11a" : "#8cf126";
      const lbl = p.type === "wide" ? "W" : p.type === "multi" ? "M" : p.type === "pierce" ? "P" : "+";
      ctx.fillStyle = col + "33";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#05081c";
      ctx.font = '8px "Press Start 2P"'; ctx.textAlign = "center";
      ctx.fillText(lbl, p.x, p.y + 3);
    });

    // Paddle.
    ctx.save();
    ctx.shadowBlur = 16;
    ctx.shadowColor = wideTimer > 0 ? "#8cf126" : "#08d9ff";
    ctx.fillStyle = wideTimer > 0 ? "#8cf126" : "#08d9ff";
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(paddle.x + 8, paddle.y + 3, paddle.w - 16, 3);
    ctx.restore();

    // Balls + motion trail.
    balls.forEach(ball => {
      const col = pierceTimer > 0 ? "#ffd11a" : "#ff218c";
      ball.trail.forEach((pt, idx) => {
        ctx.globalAlpha = ((idx + 1) / ball.trail.length) * .35;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ball.r * .75, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.shadowBlur = 16;
      ctx.shadowColor = col;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ball.x - 2, ball.y - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / .65);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 3, 3);
    });
    ctx.globalAlpha = 1;

    popups.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / .8);
      ctx.font = '9px "Press Start 2P"';
      ctx.textAlign = "center";
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    });
    ctx.globalAlpha = 1;

    if (balls.some(b => b.stuck) && state === "playing") {
      ctx.textAlign = "center";
      ctx.font = '10px "DM Mono"';
      ctx.fillStyle = "#08d9ff";
      ctx.fillText("PRESS SPACE OR CLICK TO LAUNCH", W / 2, H - 56);
    }

    if (levelTimer > 0 && state === "playing") {
      ctx.textAlign = "center";
      ctx.font = '12px "Press Start 2P"';
      ctx.fillStyle = "#ffd11a";
      ctx.fillText(`LEVEL ${level}`, W / 2, 38);
    }
    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(.033, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  initPreview();

  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("keydown", keyDown);
    document.removeEventListener("keyup", keyUp);
  };
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {}
