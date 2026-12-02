/*
 * DHØL Arcade — ORBIT//CORE
 * One-file game module.
 */

const key = "orbit-core";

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

export const gameInfo = {
  id: "orbit-core",
  title: "ORBIT//CORE",
  name: "Orbit//Core",
  description: "Parry hazards in orbit, unleash Shockwave Pulse, and guard the reactor with your mascot.",
  category: "arcade",
  art: "ORBIT//CORE",
  thumbnail: "",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = orbitCore();
}

export function update() {}
export function draw() {}
export function input() {}

export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function orbitCore() {
  const mount = document.getElementById("mount");
  const controls = document.getElementById("controls");
  if (!mount) return () => {};
  if (controls) {
    controls.textContent = "Controls: ← → or A/D to orbit · SPACE / DASH to outer-orbit parry threats & mines · SHIFT / E to unleash charged Shockwave Pulse · P to pause.";
  }

  mount.innerHTML = `
    <div class="screen">
      <div class="play-ui">
        <div class="hud">
          <span>SCORE <b id="oc-score">0</b></span>
          <span>TIME <b id="oc-time">0.0</b></span>
          <span>CORE <b id="oc-hp">100%</b></span>
          <span>COMBO <b id="oc-combo">x1</b></span>
          <span>PULSE <b id="oc-pulse">0%</b></span>
          <span>BEST <b id="oc-best">${readScore("orbit-core")}</b></span>
        </div>
        <div class="neon-wrap">
          <canvas id="orbit-core-canvas" class="game-canvas" width="720" height="480"></canvas>
          <div class="center-message" id="oc-message">
            <div class="pixel-title">ORBIT<br>//CORE</div>
            <div class="message-sub">PARRY SHARDS · CHARGE PULSE · GUARD THE CORE</div>
            <button class="action-btn" id="oc-start">INSERT COIN / START</button>
          </div>
        </div>
        <div class="game-touch">
          <button id="oc-left">←</button>
          <button id="oc-dash">⚡ DASH</button>
          <button id="oc-pulse-btn">◎ PULSE</button>
          <button id="oc-right">→</button>
        </div>
        <div class="game-actions">
          <button class="action-btn small" id="oc-pause">PAUSE (P)</button>
          <button class="action-btn small ghost" id="oc-restart">RESTART</button>
        </div>
      </div>
    </div>
  `;

  const canvas = document.getElementById("orbit-core-canvas");
  const ctx = canvas.getContext("2d");
  const scoreEl = document.getElementById("oc-score");
  const timeEl = document.getElementById("oc-time");
  const hpEl = document.getElementById("oc-hp");
  const comboEl = document.getElementById("oc-combo");
  const pulseEl = document.getElementById("oc-pulse");
  const bestEl = document.getElementById("oc-best");
  const message = document.getElementById("oc-message");
  const pauseBtn = document.getElementById("oc-pause");
  const pulseBtn = document.getElementById("oc-pulse-btn");

  const MASCOT_THEMES = {
    bit: { primary: "#08d9ff", glow: "rgba(8, 217, 255, 0.28)" },
    glow: { primary: "#ff218c", glow: "rgba(255, 33, 140, 0.28)" },
    spark: { primary: "#8cf126", glow: "rgba(140, 241, 38, 0.28)" },
    rex: { primary: "#ff9e18", glow: "rgba(255, 158, 24, 0.28)" },
    nova: { primary: "#ffd11a", glow: "rgba(255, 209, 26, 0.30)" },
    void: { primary: "#a855f7", glow: "rgba(168, 85, 247, 0.30)" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return MASCOT_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  const W = canvas.width, H = canvas.height;
  const cx = W / 2, cy = H / 2;
  const keys = {};
  let raf = 0, last = 0, animT = 0, destroyed = false, state = "menu";
  let score = 0, best = readScore("orbit-core"), survived = 0, coreHp = 100, combo = 1, shake = 0;
  let angle = 0, orbitRadius = 135, dash = 0, dashCooldown = 0, pulseCharge = 0;
  let hazards = [], particles = [], afterimages = [], rings = [], popups = [], stars = [];

  function initStars() {
    stars = Array.from({ length: 95 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      s: 0.6 + Math.random() * 1.8,
      a: 0.2 + Math.random() * 0.65,
      tw: Math.random() * 6
    }));
  }

  function updateHud() {
    scoreEl.textContent = score;
    timeEl.textContent = survived.toFixed(1);
    hpEl.textContent = `${Math.round(coreHp)}%`;
    comboEl.textContent = `x${combo}`;
    pulseEl.textContent = `${Math.min(100, Math.round(pulseCharge))}%`;
    pulseBtn.disabled = pulseCharge < 100 || state !== "playing";
    if (score > best) {
      best = score;
      bestEl.textContent = best;
      save(best);
    }
  }

  function reset() {
    score = 0;
    survived = 0;
    coreHp = 100;
    combo = 1;
    shake = 0;
    angle = 0;
    orbitRadius = 135;
    dash = 0;
    dashCooldown = 0;
    pulseCharge = 0;

    hazards = [];
    particles = [];
    afterimages = [];
    rings = [];
    popups = [];

    pauseBtn.textContent = "PAUSE (P)";
    state = "playing";
    message.classList.add("hidden");
    sfx("powerup");
    updateHud();
  }

  function playerPosition() {
    return {
      x: cx + Math.cos(angle) * orbitRadius,
      y: cy + Math.sin(angle) * orbitRadius
    };
  }

  function triggerDash() {
    if (state !== "playing" || dash > 0 || dashCooldown > 0) return;
    dash = 0.55;
    dashCooldown = 0.9;
    sfx("dash");
    const p = playerPosition();
    const theme = MASCOT_THEMES[getActiveBuddy()];
    rings.push({ x: p.x, y: p.y, r: 10, life: 0.35, maxLife: 0.35, color: "#ffd11a" });
    burst(p.x, p.y, theme.primary, 10);
  }

  function triggerPulse() {
    if (state !== "playing" || pulseCharge < 100) return;
    pulseCharge = 0;
    shake = 12;
    sfx("victory");
    rings.push({ x: cx, y: cy, r: 28, life: 0.55, maxLife: 0.55, color: "#08d9ff", speed: 460 });
    rings.push({ x: cx, y: cy, r: 18, life: 0.45, maxLife: 0.45, color: "#ffd11a", speed: 340 });

    let cleared = 0;
    hazards.forEach(h => {
      if (h.kind !== "orb" && h.radius > 0 && h.radius < 265) {
        const hx = cx + Math.cos(h.a) * h.radius;
        const hy = cy + Math.sin(h.a) * h.radius;
        burst(hx, hy, "#08d9ff", 12);
        h.radius = -100;
        cleared++;
      }
    });
    const bonus = cleared * 120;
    if (bonus > 0) {
      score += bonus;
      popups.push({ x: cx, y: cy - 42, text: `PULSE BLAST +${bonus}!`, color: "#08d9ff", life: 1.0 });
    } else {
      popups.push({ x: cx, y: cy - 42, text: "SHOCKWAVE PULSE!", color: "#ffd11a", life: 0.85 });
    }
    updateHud();
  }

  function spawnHazard() {
    const a = Math.random() * Math.PI * 2;
    const radius = 240 + Math.random() * 45;
    const roll = Math.random();
    let kind = "shard";
    if (roll < 0.14) kind = "orb";
    else if (roll < 0.25 && survived > 16) kind = "mine";
    else if (roll < 0.42 && survived > 8) kind = "fast";

    hazards.push({
      kind,
      a,
      radius,
      speed: kind === "fast"
        ? 90 + Math.min(135, survived * 2.3)
        : kind === "mine"
          ? 34 + Math.min(80, survived * 1.4)
          : 44 + Math.min(125, survived * 2.1) + Math.random() * 28,
      size: kind === "orb" ? 9 : kind === "fast" ? 7 : kind === "mine" ? 13 : 9 + Math.random() * 5,
      damage: kind === "mine" ? 18 : kind === "fast" ? 10 : 8 + Math.random() * 5,
      spin: (Math.random() - 0.5) * 3.5
    });
  }

  function burst(x, y, color, amount = 12) {
    if (particles.length > 180) particles.splice(0, particles.length - 140);
    for (let i = 0; i < amount; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 40 + Math.random() * 170;
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.3 + Math.random() * 0.45,
        color
      });
    }
  }

  function start() {
    if (state === "menu" || state === "lost") reset();
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseBtn.textContent = "RESUME (P)";
      message.classList.remove("hidden");
      message.innerHTML =
        `<div class="pixel-title small-title">PAUSED</div>
         <div class="message-sub">PRESS P TO CONTINUE</div>`;
    } else if (state === "paused") {
      state = "playing";
      pauseBtn.textContent = "PAUSE (P)";
      message.classList.add("hidden");
      last = performance.now();
    }
  }

  document.getElementById("oc-start").onclick = start;
  document.getElementById("oc-restart").onclick = reset;
  pauseBtn.onclick = togglePause;
  pulseBtn.onclick = triggerPulse;

  const leftBtn = document.getElementById("oc-left");
  const rightBtn = document.getElementById("oc-right");
  leftBtn.onpointerdown = () => keys.left = true;
  leftBtn.onpointerup = () => keys.left = false;
  leftBtn.onpointercancel = () => keys.left = false;
  leftBtn.onpointerleave = () => keys.left = false;
  rightBtn.onpointerdown = () => keys.right = true;
  rightBtn.onpointerup = () => keys.right = false;
  rightBtn.onpointercancel = () => keys.right = false;
  rightBtn.onpointerleave = () => keys.right = false;
  document.getElementById("oc-dash").onclick = triggerDash;

  const keyDown = e => {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    keys[k] = true;

    if (["arrowleft", "arrowright", "a", "d", " ", "p", "enter", "shift", "e"].includes(k)) {
      e.preventDefault();
    }

    if (k === "p") togglePause();
    if (k === "shift" || k === "e") triggerPulse();

    if (k === " " || k === "enter") {
      if (state === "menu" || state === "lost") start();
      else if (state === "playing") triggerDash();
    }
  };

  const keyUp = e => {
    keys[e.key.toLowerCase()] = false;
  };

  document.addEventListener("keydown", keyDown);
  document.addEventListener("keyup", keyUp);

  function update(dt) {
    animT += dt;
    if (state !== "playing") return;

    survived += dt;
    score += Math.floor(dt * 14);
    shake = Math.max(0, shake - dt * 28);
    if (dashCooldown > 0 && dash <= 0) dashCooldown = Math.max(0, dashCooldown - dt);

    const rotationSpeed = dash > 0 ? 3.35 : 2.45;
    if (keys.arrowleft || keys.a || keys.left) angle -= rotationSpeed * dt;
    if (keys.arrowright || keys.d || keys.right) angle += rotationSpeed * dt;

    if (dash > 0) {
      dash -= dt;
      orbitRadius += (182 - orbitRadius) * Math.min(1, dt * 17);
      const p = playerPosition();
      afterimages.push({ x: p.x, y: p.y, a: angle, life: 0.16, maxLife: 0.16 });
    } else {
      orbitRadius += (135 - orbitRadius) * Math.min(1, dt * 14);
    }

    if (Math.random() < Math.min(0.065, dt * (0.7 + survived / 65))) {
      spawnHazard();
    }

    const p = playerPosition();

    hazards.forEach(h => {
      h.radius -= h.speed * dt;
      h.a += h.spin * dt;

      const hx = cx + Math.cos(h.a) * h.radius;
      const hy = cy + Math.sin(h.a) * h.radius;
      const distance = Math.hypot(hx - p.x, hy - p.y);

      if (distance < h.size + (dash > 0 ? 20 : 14)) {
        h.radius = -100;
        if (h.kind === "orb") {
          coreHp = Math.min(100, coreHp + 12);
          pulseCharge = Math.min(100, pulseCharge + 15);
          const pts = 120 * combo;
          score += pts;
          sfx("coin");
          burst(hx, hy, "#8cf126", 14);
          popups.push({ x: hx, y: hy, text: `+12% / +${pts}`, color: "#8cf126", life: 0.85 });
        } else if (dash > 0) {
          combo = Math.min(8, combo + 1);
          const isMine = h.kind === "mine";
          pulseCharge = Math.min(100, pulseCharge + (isMine ? 35 : 20));
          const pts = (isMine ? 220 : 100) * combo;
          score += pts;
          sfx("pop");
          burst(hx, hy, isMine ? "#8d35ff" : "#08d9ff", 16);
          rings.push({ x: hx, y: hy, r: 8, life: 0.3, maxLife: 0.3, color: isMine ? "#ffd11a" : "#08d9ff" });
          popups.push({ x: hx, y: hy, text: `${isMine ? "MINE " : ""}+${pts} x${combo}`, color: "#ffd11a", life: 0.8 });
        } else {
          coreHp -= h.damage;
          combo = 1;
          shake = 10;
          sfx("crash");
          burst(p.x, p.y, "#ff218c", 16);
        }
      }

      if (h.radius < 28 && h.radius > -80) {
        h.radius = -100;
        if (h.kind !== "orb") {
          coreHp -= h.damage * 0.65;
          combo = 1;
          shake = 6;
          sfx("hit");
          burst(cx, cy, "#ffd11a", 10);
        }
      }
    });

    hazards = hazards.filter(h => h.radius > -80);

    if (coreHp <= 0) {
      coreHp = 0;
      state = "lost";
      sfx("gameover");
      pauseBtn.textContent = "PAUSE (P)";
      const record = save(score);
      message.classList.remove("hidden");
      message.innerHTML = `
        <div class="pixel-title">${record ? "NEW RECORD!" : "CORE LOST"}</div>
        <div class="final-score">${String(score).padStart(6, "0")}</div>
        <div class="message-sub">SURVIVED ${survived.toFixed(1)} SEC</div>
        <button class="action-btn" id="oc-again">TRY AGAIN</button>
      `;
      document.getElementById("oc-again").onclick = reset;
    }

    afterimages.forEach(a => { a.life -= dt; });
    afterimages = afterimages.filter(a => a.life > 0);
    rings.forEach(r => { r.r += (r.speed || 105) * dt; r.life -= dt; });
    rings = rings.filter(r => r.life > 0);
    popups.forEach(pp => { pp.y -= 24 * dt; pp.life -= dt; });
    popups = popups.filter(pp => pp.life > 0);
    particles.forEach(particle => {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.life -= dt;
    });
    particles = particles.filter(particle => particle.life > 0);

    updateHud();
  }

  function drawMascotOrbiter(px, py, buddy, isDashing) {
    const theme = MASCOT_THEMES[buddy];
    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const evoScale = [0.85, 1.0, 1.08, 1.16, 1.25][evoLv - 1] || 1;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + Math.PI / 2);
    window.DHOL_CREW?.drawEvolutionFx?.(ctx, 0, 0, evoLv, isDashing ? "#ffd11a" : theme.primary, animT * 1000, 14);
    ctx.scale(evoScale, evoScale);

    // Shield / outer glow
    ctx.fillStyle = isDashing ? "rgba(255, 209, 26, 0.35)" : theme.glow;
    ctx.beginPath();
    ctx.arc(0, 0, isDashing ? 18 : 15, 0, Math.PI * 2);
    ctx.fill();

    // Pod ring
    ctx.strokeStyle = isDashing ? "#ffd11a" : theme.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();

    // Thruster flame behind pod
    ctx.fillStyle = isDashing ? "#ffd11a" : "#08d9ff";
    ctx.beginPath();
    ctx.moveTo(-4, 11);
    ctx.lineTo(0, 18 + Math.sin(animT * 28) * 3);
    ctx.lineTo(4, 11);
    ctx.closePath();
    ctx.fill();

    if (buddy === "bit") {
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = "#071020";
      ctx.fillRect(-5, -4, 10, 5);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(-4, -3, 3, 3);
      ctx.fillRect(1, -3, 3, 3);
    } else if (buddy === "glow") {
      ctx.fillStyle = "#ff218c";
      ctx.beginPath(); ctx.arc(0, -1, 8, Math.PI, 0); ctx.lineTo(8, 7); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-4, -3, 2, 3);
      ctx.fillRect(2, -3, 2, 3);
    } else if (buddy === "spark") {
      ctx.fillStyle = "#8cf126";
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(-6, -8, 12, 3);
      ctx.fillStyle = "#111936";
      ctx.fillRect(-5, -3, 10, 4);
    } else if (buddy === "nova") {
      ctx.fillStyle = "#ffd11a";
      ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(-9, -13); ctx.lineTo(-2, -7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(7, -7); ctx.lineTo(9, -13); ctx.lineTo(2, -7); ctx.fill();
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = "#0a102d";
      ctx.fillRect(-5, -4, 10, 5);
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(-4, -3, 3, 2);
      ctx.fillRect(1, -3, 3, 2);
    } else if (buddy === "void") {
      ctx.fillStyle = "#d8b4fe";
      ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(-10, -14); ctx.lineTo(-2, -7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(7, -7); ctx.lineTo(10, -14); ctx.lineTo(2, -7); ctx.fill();
      ctx.fillStyle = "#a855f7";
      ctx.beginPath(); ctx.roundRect(-8, -7, 16, 14, 4); ctx.fill();
      ctx.fillStyle = "#0b061a";
      ctx.fillRect(-6, -4, 12, 5);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(-4, -3, 3, 2);
      ctx.fillRect(1, -3, 3, 2);
    } else {
      ctx.fillStyle = "#ff9e18";
      ctx.beginPath(); ctx.roundRect(-8, -7, 16, 14, 3); ctx.fill();
      ctx.fillStyle = "#111936";
      ctx.fillRect(-6, -4, 12, 5);
      ctx.fillStyle = "#8cf126";
      ctx.fillRect(-4, -3, 3, 2);
      ctx.fillRect(1, -3, 3, 2);
    }

    ctx.restore();
  }

  function draw() {
    ctx.save();
    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    const sy = shake ? (Math.random() - 0.5) * shake : 0;
    ctx.translate(sx, sy);

    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, 340);
    bg.addColorStop(0, "#0b143c");
    bg.addColorStop(1, "#040616");
    ctx.fillStyle = bg;
    ctx.fillRect(-10, -10, W + 20, H + 20);

    stars.forEach(s => {
      ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(animT * 2 + s.tw));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(s.x, s.y, s.s, s.s);
    });
    ctx.globalAlpha = 1;

    // Orbit tracks
    ctx.strokeStyle = "#18204c";
    ctx.lineWidth = 1;
    [72, 135, 182, 232].forEach(r => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.save();
    ctx.setLineDash([8, 12]);
    ctx.lineDashOffset = -animT * 28;
    ctx.strokeStyle = "#8d35ff";
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(cx, cy, 135, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Outer parry ring indicator
    if (dash > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 209, 26, 0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, 182, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Core reactor
    const coreColor = coreHp > 50 ? "#08d9ff" : coreHp > 25 ? "#ffd11a" : "#ff218c";
    ctx.save();
    ctx.fillStyle = coreColor + "26";
    ctx.beginPath();
    ctx.arc(cx, cy, 38 + Math.sin(animT * 4) * 3, 0, Math.PI * 2);
    ctx.fill();

    // Rotating containment brackets around core
    ctx.strokeStyle = pulseCharge >= 100 ? "#ffd11a" : coreColor;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const a0 = animT * 1.4 + i * ((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(cx, cy, 33, a0, a0 + 1.15);
      ctx.stroke();
    }

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 + Math.sin(animT * 4) * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#05081c";
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.restore();

    // Hazards & orbs
    hazards.forEach(h => {
      const x = cx + Math.cos(h.a) * h.radius;
      const y = cy + Math.sin(h.a) * h.radius;
      if (h.kind === "orb") {
        ctx.fillStyle = "#8cf12633";
        ctx.beginPath(); ctx.arc(x, y, h.size + 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#8cf126";
        ctx.beginPath(); ctx.arc(x, y, h.size, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(x - 2, y - 2, 2.5, 0, Math.PI * 2); ctx.fill();
      } else if (h.kind === "mine") {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(animT * 2.5);
        ctx.fillStyle = "rgba(141, 53, 255, 0.28)";
        ctx.beginPath(); ctx.arc(0, 0, h.size + 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#8d35ff";
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3;
          const vx = Math.cos(ang) * h.size;
          const vy = Math.sin(ang) * h.size;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffd11a";
        ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else {
        const col = h.kind === "fast" ? "#08d9ff" : "#ff218c";
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(h.a * 2);
        ctx.fillStyle = col + "33";
        ctx.beginPath();
        ctx.moveTo(0, -(h.size + 4)); ctx.lineTo(h.size + 4, 0); ctx.lineTo(0, h.size + 4); ctx.lineTo(-(h.size + 4), 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(0, -h.size); ctx.lineTo(h.size, 0); ctx.lineTo(0, h.size); ctx.lineTo(-h.size, 0);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    });

    // Afterimages
    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    afterimages.forEach(ai => {
      ctx.globalAlpha = (ai.life / ai.maxLife) * 0.4;
      ctx.fillStyle = theme.primary;
      ctx.beginPath();
      ctx.arc(ai.x, ai.y, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    rings.forEach(r => {
      ctx.globalAlpha = Math.max(0, r.life / (r.maxLife || 0.35));
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    // Player Mascot Orbiter
    const p = playerPosition();
    drawMascotOrbiter(p.x, p.y, buddy, dash > 0);

    particles.forEach(particle => {
      ctx.globalAlpha = Math.max(0, particle.life / 0.75);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, 3, 3);
    });
    ctx.globalAlpha = 1;

    popups.forEach(pp => {
      ctx.globalAlpha = Math.max(0, pp.life / 0.85);
      ctx.font = '8px "Press Start 2P"';
      ctx.textAlign = "center";
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, pp.x, pp.y);
    });
    ctx.globalAlpha = 1;

    // Core HP, Dash & Pulse bars
    const bw = 220, bh = 7, bx = W / 2 - bw / 2, by = H - 22;
    ctx.fillStyle = "#151a40";
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = coreColor;
    ctx.fillRect(bx, by, bw * (coreHp / 100), bh);

    const dashReady = dash > 0 ? 1 : 1 - dashCooldown / 0.9;
    ctx.fillStyle = "#151a40";
    ctx.fillRect(bx, by - 9, bw / 2 - 4, 4);
    ctx.fillStyle = dashCooldown <= 0 ? "#ffd11a" : "#8d35ff";
    ctx.fillRect(bx, by - 9, (bw / 2 - 4) * Math.max(0, Math.min(1, dashReady)), 4);

    ctx.fillStyle = "#151a40";
    ctx.fillRect(bx + bw / 2 + 4, by - 9, bw / 2 - 4, 4);
    ctx.fillStyle = pulseCharge >= 100 ? "#08d9ff" : "#3b82f6";
    ctx.fillRect(bx + bw / 2 + 4, by - 9, (bw / 2 - 4) * Math.min(1, pulseCharge / 100), 4);

    ctx.restore();
  }

  function loop(now) {
    if (destroyed) return;
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  initStars();
  last = performance.now();
  raf = requestAnimationFrame(loop);

  return () => {
    destroyed = true;
    cancelAnimationFrame(raf);
    document.removeEventListener("keydown", keyDown);
    document.removeEventListener("keyup", keyUp);
  };
}
