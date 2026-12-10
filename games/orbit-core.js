const key = "orbit-core";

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
  id: "orbit-core",
  title: "ORBIT // CORE",
  name: "Orbit Core",
  description: "Spin your mascot shield around a reactor core, parry drones & trigger shockwaves.",
  category: "arcade",
  art: "ORBIT",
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
  shell(`
    <div class="hud">
      <span>SCORE <b id="ocs">0</b></span>
      <span>CORE <b id="ochp">100%</b></span>
      <span>PULSE <b id="ocpulse">0%</b></span>
      <span>COMBO <b id="occmb">x1</b></span>
      <span>BEST <b id="ocbest">${readScore(key)}</b></span>
    </div>
    <div class="neon-wrap">
      <canvas id="occ" class="game-canvas" width="540" height="520"></canvas>
      <div class="center-message" id="oco">
        <div class="pixel-title">ORBIT // CORE</div>
        <div class="message-sub">ORBIT PARRY DEFENSE · SHOCKWAVE PULSE</div>
        <button class="action-btn" id="ocst">ENGAGE ORBIT</button>
      </div>
    </div>
    <div class="game-touch">
      <button data-oc="ccw" aria-label="Orbit counter-clockwise">↺</button>
      <button data-oc="parry" aria-label="Parry dash">PARRY</button>
      <button data-oc="pulse" aria-label="Shockwave">⚡</button>
      <button data-oc="cw" aria-label="Orbit clockwise">↻</button>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="ocpause">PAUSE (P)</button>
      <button class="action-btn small ghost" id="ocrestart">RESTART</button>
    </div>
  `, "Controls: ← → / A-D (or move pointer) to orbit shield · SPACE outer-parry dash · SHIFT / E Shockwave Pulse at 100% · P pauses.");

  const c = document.getElementById("occ");
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  const W = c.width, H = c.height;
  const CX = W / 2, CY = H / 2;

  const sEl = document.getElementById("ocs");
  const hpEl = document.getElementById("ochp");
  const pulseEl = document.getElementById("ocpulse");
  const cmbEl = document.getElementById("occmb");
  const bestEl = document.getElementById("ocbest");
  const oEl = document.getElementById("oco");
  const pauseBtn = document.getElementById("ocpause");
  const restartBtn = document.getElementById("ocrestart");

  const MASCOT_THEMES = {
    bit: { primary: "#38e8ff", accent: "#ffd11a" },
    glow: { primary: "#ff218c", accent: "#c084fc" },
    spark: { primary: "#8cf126", accent: "#ffd11a" },
    rex: { primary: "#ff9e18", accent: "#38e8ff" },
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

  let angle = -Math.PI / 2, parryT = 0, parryCd = 0;
  let coreHp = 100, pulse = 35, score = 0, best = readScore(key), combo = 1, elapsed = 0;
  let enemies = [], rings = [], particles = [], popups = [];
  let spawnT = 0, run = false, paused = false, destroyed = false, raf = 0, last = 0, animT = 0;
  let keys = {};

  function initState() {
    angle = -Math.PI / 2; parryT = 0; parryCd = 0;
    coreHp = 100; pulse = 35; score = 0; combo = 1; elapsed = 0;
    enemies = []; rings = []; particles = []; popups = [];
    spawnT = 0.6; paused = false;
    updateHud();
  }

  function updateHud() {
    sEl.textContent = score;
    hpEl.textContent = `${Math.max(0, Math.round(coreHp))}%`;
    hpEl.style.color = coreHp <= 30 ? "#ff218c" : "";
    pulseEl.textContent = `${Math.min(100, Math.round(pulse))}%`;
    pulseEl.style.color = pulse >= 100 ? "#ffd11a" : "";
    cmbEl.textContent = `x${combo}`;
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
      const sp = 45 + Math.random() * 145;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35, color: col });
    }
  }

  function spawnThreat() {
    const a = Math.random() * Math.PI * 2;
    const isGold = Math.random() < 0.14;
    const isFast = !isGold && elapsed > 18 && Math.random() < 0.3;
    const dist = 280;
    const speed = isGold ? 95 : isFast ? 145 : 92 + Math.min(85, elapsed * 1.6);
    enemies.push({
      x: CX + Math.cos(a) * dist,
      y: CY + Math.sin(a) * dist,
      a,
      dist,
      speed,
      kind: isGold ? "orb" : isFast ? "dart" : "drone",
      color: isGold ? "#ffd11a" : isFast ? "#ff9e18" : "#ff218c"
    });
  }

  function triggerParry() {
    if (!run || paused || parryCd > 0) return;
    parryT = 0.24;
    parryCd = 0.55;
    sfx("dash");
    const r = 82;
    rings.push({ x: CX + Math.cos(angle) * r, y: CY + Math.sin(angle) * r, r: 8, maxR: 42, life: 0.24, maxLife: 0.24, color: "#08d9ff" });
  }

  function triggerPulse() {
    if (!run || paused || pulse < 100) return;
    pulse = 0;
    sfx("powerup");
    rings.push({ x: CX, y: CY, r: 24, maxR: 255, life: 0.42, maxLife: 0.42, color: "#ffd11a" });
    for (let i = enemies.length - 1; i >= 0; i--) {
      const en = enemies[i];
      if (en.kind !== "orb") {
        score += 40 * combo;
        burst(en.x, en.y, en.color, 10);
        enemies.splice(i, 1);
      }
    }
    popups.push({ x: CX, y: CY - 45, text: "SHOCKWAVE!", color: "#ffd11a", life: 0.9 });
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
      <div class="pixel-title small-title">${rec ? "NEW RECORD!" : "CORE BREACHED"}</div>
      <div class="final-score">${score.toLocaleString("en-US")}</div>
      <div class="message-sub">SURVIVED ${Math.floor(elapsed)}s</div>
      <button class="action-btn" id="ocagain">ENGAGE AGAIN</button>`;
    document.getElementById("ocagain").onclick = start;
  }

  function angDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d);
  }

  function loop(t) {
    if (destroyed) return;
    const dt = Math.min(0.033, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;

    if (run && !paused) {
      elapsed += dt;
      if (parryT > 0) parryT = Math.max(0, parryT - dt);
      if (parryCd > 0) parryCd = Math.max(0, parryCd - dt);

      let dir = 0;
      if (keys.arrowleft || keys.a) dir -= 1;
      if (keys.arrowright || keys.d) dir += 1;
      angle += dir * 4.4 * dt;

      spawnT -= dt;
      if (spawnT <= 0) {
        spawnThreat();
        spawnT = Math.max(0.32, 1.08 - elapsed * 0.012);
      }

      const shieldDist = parryT > 0 ? 104 : 80;
      const shieldArc = parryT > 0 ? 0.72 : 0.56;

      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        en.dist -= en.speed * dt;
        en.x = CX + Math.cos(en.a) * en.dist;
        en.y = CY + Math.sin(en.a) * en.dist;

        if (Math.abs(en.dist - shieldDist) < 18 && angDiff(en.a, angle) < shieldArc) {
          enemies.splice(i, 1);
          if (en.kind === "orb") {
            coreHp = Math.min(100, coreHp + 12);
            pulse = Math.min(100, pulse + 22);
            score += 90 * combo;
            sfx("coin");
            popups.push({ x: en.x, y: en.y, text: "+CORE", color: "#ffd11a", life: 0.7 });
          } else {
            combo = Math.min(8, combo + 1);
            const pts = (parryT > 0 ? 85 : 40) * combo;
            score += pts;
            pulse = Math.min(100, pulse + (parryT > 0 ? 18 : 10));
            sfx(parryT > 0 ? "powerup" : "pop");
            burst(en.x, en.y, en.color, parryT > 0 ? 14 : 8);
            popups.push({ x: en.x, y: en.y, text: parryT > 0 ? `PARRY +${pts}` : `+${pts}`, color: parryT > 0 ? "#8cf126" : "#38e8ff", life: 0.7 });
          }
          continue;
        }

        if (en.dist <= 28) {
          enemies.splice(i, 1);
          if (en.kind === "orb") {
            coreHp = Math.min(100, coreHp + 8);
            sfx("coin");
          } else {
            coreHp -= 20;
            combo = 1;
            sfx("crash");
            burst(CX, CY, "#ff218c", 14);
            rings.push({ x: CX, y: CY, r: 22, maxR: 72, life: 0.25, maxLife: 0.25, color: "#ff218c" });
            if (coreHp <= 0) {
              gameOver();
              return;
            }
          }
        }
      }

      updateHud();
    }

    rings.forEach(r => { r.life -= dt; r.r = r.maxR * (1 - Math.max(0, r.life / r.maxLife)); });
    rings = rings.filter(r => r.life > 0);
    particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    particles = particles.filter(p => p.life > 0);
    popups.forEach(pp => { pp.y -= 26 * dt; pp.life -= dt; });
    popups = popups.filter(pp => pp.life > 0);

    drawScene();
    raf = requestAnimationFrame(loop);
  }

  const bgStars = Array.from({ length: 44 }, (_, i) => ({
    x: (i * 89 + 23) % W,
    y: (i * 67 + 41) % H,
    s: i % 4 === 0 ? 2 : 1,
    p: i * 0.9
  }));

  function drawScene() {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#05081c";
    ctx.fillRect(0, 0, W, H);

    for (const st of bgStars) {
      const a = 0.22 + 0.55 * Math.abs(Math.sin(animT * 1.7 + st.p));
      ctx.fillStyle = st.s > 1 ? `rgba(56,232,255,${a.toFixed(2)})` : `rgba(223,229,244,${a.toFixed(2)})`;
      ctx.fillRect(st.x, st.y, st.s, st.s);
    }

    const buddy = getActiveBuddy();
    const theme = MASCOT_THEMES[buddy];
    const lv = window.DHOL_CREW?.getLevel?.(buddy) || 1;

    // Orbit Guide Rings
    window.DHOL_CREW?.drawPixelRing?.(ctx, CX, CY, 80, "#243166", 2, true, animT * 0.4);
    window.DHOL_CREW?.drawPixelRing?.(ctx, CX, CY, 160, "#151d42", 2, true, -animT * 0.2);
    window.DHOL_CREW?.drawPixelRing?.(ctx, CX, CY, 230, "#101736", 1, true, animT * 0.12);

    // Core Reactor
    ctx.fillStyle = theme.primary + "33";
    ctx.fillRect(CX - 30, CY - 30, 60, 60);
    ctx.fillStyle = "#0b1330";
    ctx.fillRect(CX - 24, CY - 24, 48, 48);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(CX - 22, CY - 22, 44, 4);
    ctx.fillRect(CX - 22, CY + 18, 44, 4);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(CX - 24, CY - 6, 4, 12);
    ctx.fillRect(CX + 20, CY - 6, 4, 12);

    window.DHOL_CREW?.drawEvolutionFx?.(ctx, CX, CY, lv, theme.primary, animT * 1000, 32, buddy);
    window.DHOL_CREW?.drawMascotSprite?.(ctx, buddy, lv, CX, CY, 34, animT * 1000, { bobAmp: 1 });

    // Orbiting Arc Shield
    const shieldR = parryT > 0 ? 104 : 80;
    ctx.save();
    ctx.strokeStyle = parryT > 0 ? "#8cf126" : theme.primary;
    ctx.lineWidth = parryT > 0 ? 9 : 7;
    ctx.beginPath();
    ctx.arc(CX, CY, shieldR, angle - 0.52, angle + 0.52);
    ctx.stroke();
    ctx.restore();

    // Enemies & Orbs
    for (const en of enemies) {
      const ex = Math.round(en.x), ey = Math.round(en.y);
      ctx.fillStyle = en.color + "33";
      ctx.fillRect(ex - 11, ey - 11, 22, 22);
      ctx.fillStyle = "#040614";
      ctx.fillRect(ex - 9, ey - 9, 18, 18);
      ctx.fillStyle = en.color;
      if (en.kind === "orb") {
        ctx.fillRect(ex - 3, ey - 9, 6, 18);
        ctx.fillRect(ex - 9, ey - 3, 18, 6);
        ctx.fillRect(ex - 6, ey - 6, 12, 12);
      } else {
        ctx.fillRect(ex - 7, ey - 7, 14, 14);
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ex - 2, ey - 2, 4, 4);
    }

    for (const r of rings) {
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      window.DHOL_CREW?.drawPixelRing?.(ctx, r.x, r.y, r.r, r.color, 3, false);
    }
    ctx.globalAlpha = 1;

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
    keys[k] = true;
    if (["arrowleft", "arrowright", " ", "a", "d", "p", "shift", "e", "enter"].includes(k)) e.preventDefault();
    if (k === "p") togglePause();
    if (k === " " && run) triggerParry();
    if ((k === "shift" || k === "e") && run) triggerPulse();
    if ((k === "enter" || k === " ") && !run) start();
  };
  const onKeyUp = e => { keys[e.key.toLowerCase()] = false; };

  c.addEventListener("pointermove", e => {
    if (!run || paused) return;
    const rect = c.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    angle = Math.atan2(py - CY, px - CX);
  });
  c.addEventListener("pointerdown", e => {
    if (!run) { start(); return; }
    const rect = c.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    angle = Math.atan2(py - CY, px - CX);
    triggerParry();
  });

  document.getElementById("ocst").onclick = start;
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };
  restartBtn.onclick = () => { restartBtn.blur(); start(); };

  document.querySelectorAll("[data-oc]").forEach(b => {
    const act = b.dataset.oc;
    const set = down => {
      if (act === "ccw") keys.arrowleft = down;
      else if (act === "cw") keys.arrowright = down;
      else if (act === "parry" && down) triggerParry();
      else if (act === "pulse" && down) triggerPulse();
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
