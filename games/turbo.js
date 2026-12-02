const key = "turbo";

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
  id: "turbo",
  title: "TURBO DASH",
  name: "Turbo Dash",
  description: "Pilot your mascot racer, trigger Turbo Boost, and chain near-misses.",
  category: "racing",
  art: "TURBO",
  thumbnail: "",
  version: "2.0.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = turbo();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function turbo() {
  shell(`
    <div class="hud">
      <span>DIST <b id="ds">0</b>m</span>
      <span>SPEED <b id="spd">1.0x</b></span>
      <span>BOOST <b id="tbst">40</b>%</span>
      <span>SHIELD <b id="tsh">OFF</b></span>
      <span>BEST <b id="tbest">${readScore("turbo")}</b>m</span>
    </div>
    <div class="neon-wrap turbo-wrap">
      <canvas id="tc" class="game-canvas" width="520" height="560"></canvas>
      <div class="center-message" id="to">
        <div class="pixel-title small-title">TURBO<br>DASH</div>
        <div class="message-sub">MASCOT RACERS · NEAR-MISS COMBO · MANUAL BOOST</div>
        <button class="action-btn" id="ts">START ENGINE</button>
      </div>
    </div>
    <div class="game-actions">
      <button class="action-btn small ghost" id="tboost">⚡ BOOST (SPACE)</button>
      <button class="action-btn small ghost" id="tpause">PAUSE (P)</button>
    </div>
    <div class="game-touch turbo-touch">
      <button data-lane="left" aria-label="Lane left">←</button>
      <button data-lane="boost" aria-label="Turbo boost">⚡</button>
      <button data-lane="right" aria-label="Lane right">→</button>
    </div>
  `, "Controls: ← → or A/D (or tap left/right side of road) to change lanes. SPACE / W / ↑ triggers manual Turbo Boost when charge >= 35%! Pass close for Near-Miss combos (+25m x combo). Grab Nitro (N), Shield (S), and Boost Orbs (◆).");

  const c = document.getElementById("tc");
  const x = c.getContext("2d");
  const d = document.getElementById("ds");
  const spd = document.getElementById("spd");
  const bstEl = document.getElementById("tbst");
  const shEl = document.getElementById("tsh");
  const bestEl = document.getElementById("tbest");
  const o = document.getElementById("to");
  const boostBtn = document.getElementById("tboost");
  const pauseBtn = document.getElementById("tpause");

  const W = c.width;
  const H = c.height;

  const RACER_THEMES = {
    bit: { name: "BIT FORMULA", body: "#08d9ff", accent: "#ffffff", flameA: "#08d9ff", flameB: "#ff218c" },
    glow: { name: "GLOW PHANTOM GT", body: "#ff218c", accent: "#ff9ed0", flameA: "#ff218c", flameB: "#8d35ff" },
    spark: { name: "SPARK VOLT", body: "#8cf126", accent: "#ffd11a", flameA: "#8cf126", flameB: "#08d9ff" },
    rex: { name: "REX TURBO RIG", body: "#ff9e18", accent: "#08d9ff", flameA: "#ffd11a", flameB: "#ff218c" },
    nova: { name: "NOVA STAR GT", body: "#ffd11a", accent: "#08d9ff", flameA: "#ffd11a", flameB: "#08d9ff" },
    void: { name: "VOID ABYSS GT", body: "#a855f7", accent: "#ff218c", flameA: "#d8b4fe", flameB: "#ff218c" }
  };

  function getActiveBuddy() {
    try {
      const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
      return RACER_THEMES[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  let lane = 1, traffic = [], pickups = [], particles = [], rings = [], popups = [];
  let dist = 0, best = readScore("turbo"), run = false, paused = false, destroyed = false;
  let last = 0, raf = 0, animT = 0, spawn = 0, pickupSpawn = 1.6, roadOffset = 0, skyScroll = 0;
  let shake = 0, crashFlash = 0, nitroT = 0, boostCharge = 40, shield = false, invulnT = 0;
  let nearMisses = 0, missCombo = 1, missComboT = 0;
  const player = { x: 65 + 130 + 65, y: 465, w: 58, h: 94 };

  function laneX(l) { return 65 + l * 130 + 65; }

  function burst(xp, yp, color, n = 10) {
    if (particles.length > 160) particles.splice(0, particles.length - 120);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 140;
      particles.push({ x: xp, y: yp, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.28 + Math.random() * 0.28, color });
    }
  }

  function addRing(xp, yp, color, maxR = 48) {
    rings.push({ x: xp, y: yp, r: 6, maxR, color, life: 0.32, maxLife: 0.32 });
  }

  function addPopup(xp, yp, text, color) {
    popups.push({ x: xp, y: yp, text, color, life: 0.85 });
  }

  function changeLane(delta) {
    if (!run || paused) return;
    const nl = Math.max(0, Math.min(2, lane + delta));
    if (nl !== lane) {
      lane = nl;
      sfx("dash");
      const theme = RACER_THEMES[getActiveBuddy()];
      burst(player.x, player.y + 34, theme.body, 7);
    }
  }

  function triggerBoost() {
    if (!run || paused) return;
    if (boostCharge < 35) {
      addPopup(player.x, player.y - 54, "LOW BOOST", "#a6a8c0");
      return;
    }
    boostCharge = Math.max(0, boostCharge - 45);
    nitroT = Math.max(nitroT, 1.85);
    shake = Math.max(shake, 4);
    sfx("powerup");
    const theme = RACER_THEMES[getActiveBuddy()];
    addRing(player.x, player.y, theme.flameA, 54);
    burst(player.x, player.y + 42, "#ffd11a", 14);
    addPopup(player.x, player.y - 60, "TURBO BOOST!", "#ffd11a");
    updateHud();
  }

  function updateHud() {
    const fl = Math.floor(dist);
    d.textContent = fl;
    spd.textContent = ((1 + dist / 180) * (nitroT > 0 ? 1.45 : 1)).toFixed(1) + "x";
    bstEl.textContent = Math.floor(boostCharge);
    bstEl.style.color = boostCharge >= 35 ? "#ffd11a" : "";
    shEl.textContent = shield ? "READY" : "OFF";
    shEl.style.color = shield ? "#8cf126" : "";
    if (fl > best) {
      best = fl;
      bestEl.textContent = best;
      save(best);
    }
    boostBtn.disabled = !run || boostCharge < 35;
    boostBtn.textContent = boostCharge >= 35 ? `⚡ BOOST (${Math.floor(boostCharge)}%)` : `⚡ CHARGE ${Math.floor(boostCharge)}%`;
    pauseBtn.textContent = paused ? "RESUME (P)" : "PAUSE (P)";
  }

  function start() {
    cancelAnimationFrame(raf);
    lane = 1;
    player.x = laneX(1);
    traffic = []; pickups = []; particles = []; rings = []; popups = [];
    dist = 0; roadOffset = 0; spawn = 0; pickupSpawn = 1.4;
    shake = 0; crashFlash = 0; nitroT = 0; boostCharge = 45;
    shield = false; invulnT = 0; nearMisses = 0; missCombo = 1; missComboT = 0;
    paused = false; run = true;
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

  function drawTrafficCar(cx, cy, type) {
    const colors = [
      ["#08d9ff", "#ffffff"],
      ["#ffd11a", "#ff218c"],
      ["#8d35ff", "#08d9ff"]
    ][type];
    const scale = type === 2 ? 1.04 : 0.9;

    x.save();
    x.translate(cx, cy);
    x.scale(scale, scale);

    x.fillStyle = "rgba(0,0,0,0.45)";
    x.fillRect(-30, -45, 60, 94);

    // Wheels
    x.fillStyle = "#090b18";
    x.fillRect(-29, -27, 9, 26); x.fillRect(20, -27, 9, 26);
    x.fillRect(-29, 13, 9, 26); x.fillRect(20, 13, 9, 26);

    // Body
    x.fillStyle = colors[0];
    if (type === 2) {
      // Heavy Cyber Van
      x.fillRect(-24, -46, 48, 92);
      x.fillStyle = colors[1];
      x.fillRect(-20, -38, 40, 8);
      x.fillRect(-20, 28, 40, 8);
    } else {
      x.beginPath();
      x.moveTo(-19, -45); x.lineTo(19, -45); x.lineTo(27, -26); x.lineTo(23, 37);
      x.lineTo(13, 46); x.lineTo(-13, 46); x.lineTo(-23, 37); x.lineTo(-27, -26);
      x.closePath();
      x.fill();
      x.fillStyle = colors[1];
      x.fillRect(-16, -40, 32, 7);
    }

    // Windshield & taillights
    x.fillStyle = "#111a38";
    x.fillRect(-16, -24, 32, 18);
    x.fillStyle = "#ff218c";
    x.fillRect(-18, 34, 9, 5);
    x.fillRect(9, 34, 9, 5);

    x.restore();
  }

  function drawMascotRacer(cx, cy, tilt) {
    const buddy = getActiveBuddy();
    const theme = RACER_THEMES[buddy];
    const flameLen = nitroT > 0 ? 30 + Math.sin(animT * 45) * 6 : 16 + Math.sin(animT * 30) * 3;

    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const evoScale = [0.85, 1.0, 1.07, 1.14, 1.22][evoLv - 1] || 1;

    x.save();
    x.translate(cx, cy);
    if (tilt) x.rotate(tilt);
    window.DHOL_CREW?.drawEvolutionFx?.(x, 0, 0, evoLv, theme.body, animT * 1000, 32);
    x.scale(evoScale, evoScale);

    // Underglow
    x.fillStyle = (nitroT > 0 ? "#ffd11a" : theme.body) + "33";
    x.fillRect(-33, -48, 66, 100);

    if (shield) {
      x.strokeStyle = "#8cf126";
      x.lineWidth = 3;
      x.beginPath();
      x.ellipse(0, 0, 37, 57, 0, 0, Math.PI * 2);
      x.stroke();
    }

    // Wheels
    x.fillStyle = "#090b18";
    x.fillRect(-29, -27, 9, 27); x.fillRect(20, -27, 9, 27);
    x.fillRect(-29, 13, 9, 27); x.fillRect(20, 13, 9, 27);
    x.fillStyle = "#353d63";
    x.fillRect(-27, -20, 5, 13); x.fillRect(22, -20, 5, 13);
    x.fillRect(-27, 20, 5, 13); x.fillRect(22, 20, 5, 13);

    // Flames
    x.fillStyle = nitroT > 0 ? "#ffd11a" : theme.flameA;
    x.fillRect(-14, 45, 9, flameLen);
    x.fillRect(5, 45, 9, flameLen);
    x.fillStyle = theme.flameB;
    x.fillRect(-11, 49, 4, flameLen - 5);
    x.fillRect(7, 49, 4, flameLen - 5);

    if (buddy === "glow") {
      // GLOW Phantom GT
      x.fillStyle = "#ff218c";
      x.beginPath();
      x.moveTo(0, -48); x.lineTo(25, -20); x.lineTo(24, 38); x.lineTo(12, 46);
      x.lineTo(0, 38); x.lineTo(-12, 46); x.lineTo(-24, 38); x.lineTo(-25, -20);
      x.closePath();
      x.fill();

      // Ghost canopy + glowing eyes
      x.fillStyle = "#180a29";
      x.beginPath();
      x.arc(0, -14, 15, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = "#ffffff";
      x.beginPath();
      x.arc(-5, -16, 3.5, 0, Math.PI * 2);
      x.arc(5, -16, 3.5, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = "#ff9ed0";
      x.fillRect(-20, 26, 40, 5);
    } else if (buddy === "spark") {
      // SPARK Volt Speedster
      x.fillStyle = "#ffd11a";
      x.beginPath();
      x.moveTo(-25, -44); x.lineTo(-12, -20); x.lineTo(-22, -16);
      x.moveTo(25, -44); x.lineTo(12, -20); x.lineTo(22, -16);
      x.fill();

      x.fillStyle = "#8cf126";
      x.beginPath();
      x.moveTo(-16, -44); x.lineTo(16, -44); x.lineTo(24, -18);
      x.lineTo(21, 42); x.lineTo(-21, 42); x.lineTo(-24, -18);
      x.closePath();
      x.fill();

      // Exposed lightning reactor hood
      x.fillStyle = "#091408";
      x.fillRect(-13, -24, 26, 22);
      x.fillStyle = "#ffd11a";
      x.fillRect(-3, -20, 6, 14);
      x.fillRect(-20, 26, 40, 5);
    } else if (buddy === "rex") {
      // REX Turbo Dino Rig
      x.fillStyle = "#ff9e18";
      x.fillRect(-23, -44, 46, 90);

      // Yellow dorsal spikes down spine
      x.fillStyle = "#ffd11a";
      for (let i = 0; i < 3; i++) {
        x.fillRect(-4, -2 + i * 13, 8, 8);
      }

      // Cyan goggle windshield
      x.fillStyle = "#12163a";
      x.fillRect(-18, -30, 36, 18);
      x.strokeStyle = "#08d9ff";
      x.lineWidth = 2.5;
      x.strokeRect(-18, -30, 36, 18);
      x.fillStyle = "#ffd11a";
      x.fillRect(-11, -24, 7, 5);
      x.fillRect(4, -24, 7, 5);

      // Checkered racing trim
      x.fillStyle = "#ffffff";
      x.fillRect(-20, 32, 8, 5); x.fillRect(-4, 32, 8, 5); x.fillRect(12, 32, 8, 5);
    } else if (buddy === "nova") {
      // NOVA Star GT
      x.fillStyle = "#fff199";
      x.beginPath();
      x.moveTo(-24, -42); x.lineTo(-13, -18); x.lineTo(-22, -14);
      x.moveTo(24, -42); x.lineTo(13, -18); x.lineTo(22, -14);
      x.fill();

      x.fillStyle = "#ffd11a";
      x.beginPath();
      x.moveTo(0, -49); x.lineTo(23, -22); x.lineTo(22, 42);
      x.lineTo(-22, 42); x.lineTo(-23, -22);
      x.closePath();
      x.fill();

      x.fillStyle = "#0a102d";
      x.fillRect(-14, -24, 28, 18);
      x.fillStyle = "#08d9ff";
      x.fillRect(-9, -17, 6, 4);
      x.fillRect(3, -17, 6, 4);
      x.fillRect(-20, 26, 40, 5);
    } else if (buddy === "void") {
      // VOID Abyss GT
      x.fillStyle = "#d8b4fe";
      x.beginPath();
      x.moveTo(-22, -46); x.lineTo(-10, -22); x.lineTo(-21, -16);
      x.moveTo(22, -46); x.lineTo(10, -22); x.lineTo(21, -16);
      x.fill();

      x.fillStyle = "#a855f7";
      x.beginPath();
      x.moveTo(0, -47); x.lineTo(24, -19); x.lineTo(20, 44);
      x.lineTo(0, 37); x.lineTo(-20, 44); x.lineTo(-24, -19);
      x.closePath();
      x.fill();

      x.fillStyle = "#0b061a";
      x.fillRect(-14, -23, 28, 17);
      x.fillStyle = "#ff218c";
      x.fillRect(-8, -16, 5, 4);
      x.fillRect(3, -16, 5, 4);
      x.fillRect(-18, 25, 36, 5);
    } else {
      // BIT Cyber Formula
      x.fillStyle = "#08d9ff";
      x.beginPath();
      x.moveTo(0, -49); x.lineTo(22, -26); x.lineTo(25, 36);
      x.lineTo(14, 46); x.lineTo(-14, 46); x.lineTo(-25, 36); x.lineTo(-22, -26);
      x.closePath();
      x.fill();

      // Front wing & rear spoiler
      x.fillStyle = "#ffffff";
      x.fillRect(-24, -40, 48, 5);
      x.fillStyle = "#ff218c";
      x.fillRect(-22, 32, 44, 6);

      // Dark BIT visor cockpit with LED eyes
      x.fillStyle = "#090f2b";
      x.fillRect(-13, -24, 26, 18);
      x.fillStyle = "#08d9ff";
      x.fillRect(-8, -17, 5, 4);
      x.fillRect(3, -17, 5, 4);
    }

    // Headlights
    x.fillStyle = "#ffd11a";
    x.fillRect(-19, -44, 7, 5);
    x.fillRect(12, -44, 7, 5);

    x.restore();
  }

  function drawRoad() {
    x.fillStyle = "#070a20";
    x.fillRect(0, 0, W, H);

    // Synthwave skyline & neon grid on shoulders
    for (let i = 0; i < 18; i++) {
      const bx = ((i * 34 - skyScroll * 0.25) % (W + 40)) - 20;
      const bh = 32 + (i * 19) % 68;
      x.fillStyle = i % 3 === 0 ? "#12163a" : "#0d1230";
      x.fillRect(bx, 118 - bh, 24, bh);
      if (i % 2 === 0) {
        x.fillStyle = "#08d9ff44";
        x.fillRect(bx + 5, 122 - bh, 3, 3);
        x.fillRect(bx + 14, 134 - bh, 3, 3);
      }
    }

    // Asphalt highway
    x.fillStyle = "#171c3a";
    x.fillRect(65, 0, 390, H);
    x.fillStyle = "#252a4b";
    x.fillRect(65, 0, 8, H);
    x.fillRect(447, 0, 8, H);
    x.fillStyle = "#ff218c";
    x.fillRect(62, 0, 3, H);
    x.fillStyle = "#08d9ff";
    x.fillRect(455, 0, 3, H);

    x.strokeStyle = "#e8eaf2";
    x.lineWidth = 5;
    x.setLineDash([34, 28]);
    x.lineDashOffset = -roadOffset;
    [195, 325].forEach(v => {
      x.beginPath();
      x.moveTo(v, 0);
      x.lineTo(v, H);
      x.stroke();
    });
    x.setLineDash([]);

    for (let i = 0; i < 5; i++) {
      const yy = ((i * 145 + roadOffset * 1.5) % 650) - 80;
      x.fillStyle = i % 2 ? "#08d9ff38" : "#ff218c38";
      x.beginPath();
      x.moveTo(105, yy); x.lineTo(120, yy + 18); x.lineTo(105, yy + 18);
      x.lineTo(105, yy + 31); x.lineTo(92, yy + 15); x.lineTo(105, yy + 15);
      x.closePath();
      x.fill();
    }

    if (nitroT > 0 || dist > 180) {
      x.strokeStyle = nitroT > 0 ? "#ffd11a55" : "#08d9ff28";
      x.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const ly = ((i * 95 + roadOffset * 2.8) % 620) - 40;
        const lx = i % 2 === 0 ? 28 : 492;
        x.beginPath();
        x.moveTo(lx, ly);
        x.lineTo(lx, ly + 42);
        x.stroke();
      }
    }
  }

  function drawScene(tilt = 0) {
    drawRoad();

    const sx = shake ? (Math.random() - 0.5) * shake : 0;
    const sy = shake ? (Math.random() - 0.5) * shake : 0;
    x.save();
    x.translate(sx, sy);

    pickups.forEach(pk => {
      const px = laneX(pk.lane);
      const col = pk.kind === "shield" ? "#8cf126" : pk.kind === "nitro" ? "#ffd11a" : "#08d9ff";
      const lbl = pk.kind === "shield" ? "S" : pk.kind === "nitro" ? "N" : "◆";
      x.fillStyle = col + "33";
      x.beginPath(); x.arc(px, pk.y, 19, 0, Math.PI * 2); x.fill();
      x.fillStyle = col;
      x.beginPath(); x.arc(px, pk.y, 13, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#05081c";
      x.font = '10px "Press Start 2P"';
      x.textAlign = "center";
      x.fillText(lbl, px, pk.y + 4);
    });

    traffic.forEach(a => {
      drawTrafficCar(laneX(a.lane), a.y, a.type);
    });

    if (invulnT <= 0 || Math.floor(invulnT * 16) % 2 === 0) {
      drawMascotRacer(player.x, player.y, tilt);
    }

    rings.forEach(r => {
      x.globalAlpha = Math.max(0, r.life / r.maxLife);
      x.strokeStyle = r.color;
      x.lineWidth = 2;
      x.beginPath(); x.arc(r.x, r.y, r.r, 0, Math.PI * 2); x.stroke();
    });
    x.globalAlpha = 1;

    particles.forEach(pt => {
      x.globalAlpha = Math.max(0, pt.life / 0.56);
      x.fillStyle = pt.color;
      x.fillRect(pt.x, pt.y, 3, 3);
    });
    x.globalAlpha = 1;

    popups.forEach(pp => {
      x.globalAlpha = Math.max(0, pp.life / 0.85);
      x.font = '9px "Press Start 2P"';
      x.textAlign = "center";
      x.fillStyle = pp.color;
      x.fillText(pp.text, pp.x, pp.y);
    });
    x.globalAlpha = 1;

    x.restore();

    if (crashFlash > 0) {
      x.fillStyle = `rgba(255, 33, 140, ${crashFlash * 0.24})`;
      x.fillRect(0, 0, W, H);
    }

    // Active mascot racer label
    const theme = RACER_THEMES[getActiveBuddy()];
    x.font = '8px "DM Mono", monospace';
    x.fillStyle = theme.body + "dd";
    x.textAlign = "right";
    x.fillText(theme.name, W - 12, H - 12);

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
    const dt = Math.min(0.035, Math.max(0.001, (t - (last || t)) / 1000));
    last = t;
    animT += dt;

    if (!run) {
      roadOffset += dt * 75;
      drawScene(0);
      raf = requestAnimationFrame(loop);
      return;
    }

    if (paused) {
      drawScene(0);
      raf = requestAnimationFrame(loop);
      return;
    }

    const boostMult = nitroT > 0 ? 1.48 : 1;
    const speed = (20 + dist * 0.042) * boostMult;
    dist += dt * speed;
    roadOffset += dt * (205 + dist * 2.4) * boostMult;
    skyScroll += dt * 14 * boostMult;
    spawn -= dt * boostMult;
    pickupSpawn -= dt;
    nitroT = Math.max(0, nitroT - dt);
    boostCharge = Math.min(100, boostCharge + dt * 4.5);
    invulnT = Math.max(0, invulnT - dt);
    shake = Math.max(0, shake - dt * 30);
    crashFlash = Math.max(0, crashFlash - dt * 2.5);

    if (missComboT > 0) {
      missComboT -= dt;
      if (missComboT <= 0) missCombo = 1;
    }

    if (spawn <= 0) {
      const blockedNearTop = new Set(traffic.filter(a => a.y < 170).map(a => a.lane));
      const free = [0, 1, 2].filter(l => !blockedNearTop.has(l) && !traffic.some(a => a.lane === l && a.y < 135));
      if (free.length >= 2 || (free.length === 1 && blockedNearTop.size < 2)) {
        const tl = free[Math.floor(Math.random() * free.length)];
        const type = Math.floor(Math.random() * 3);
        traffic.push({
          lane: tl, y: -110, w: 52, h: type === 2 ? 90 : 82, type,
          speed: (125 + Math.random() * 65 + dist * 0.12) * boostMult,
          nearChecked: false
        });
      }
      spawn = Math.max(0.42, 1.02 - dist * 0.0014);
    }

    if (pickupSpawn <= 0) {
      const clearLanes = [0, 1, 2].filter(l => !traffic.some(a => a.lane === l && a.y < 140));
      if (clearLanes.length) {
        const pl = clearLanes[Math.floor(Math.random() * clearLanes.length)];
        const r = Math.random();
        const kind = (!shield && r < 0.25) ? "shield" : r < 0.62 ? "nitro" : "orb";
        pickups.push({ lane: pl, y: -50, kind, speed: 165 * boostMult });
      }
      pickupSpawn = 2.6 + Math.random() * 2.1;
    }

    traffic.forEach(a => a.y += a.speed * dt);
    traffic = traffic.filter(a => a.y < 650);
    pickups.forEach(pk => pk.y += pk.speed * dt);
    pickups = pickups.filter(pk => pk.y < 620);

    const targetX = laneX(lane);
    const dx = targetX - player.x;
    player.x += dx * Math.min(1, dt * 16);
    const tilt = Math.max(-0.18, Math.min(0.18, dx * 0.0022));

    traffic.forEach(a => {
      if (!a.nearChecked && a.y > player.y - 20 && a.y < player.y + 45) {
        a.nearChecked = true;
        if (Math.abs(a.lane - lane) === 1) {
          missCombo = missComboT > 0 ? Math.min(4, missCombo + 1) : 1;
          missComboT = 3.8;
          const bonus = 25 * missCombo;
          dist += bonus;
          boostCharge = Math.min(100, boostCharge + 14);
          nearMisses++;
          sfx("coin");
          addPopup(player.x, player.y - 60, missCombo > 1 ? `CLOSE x${missCombo}! +${bonus}m` : `CLOSE! +${bonus}m`, "#08d9ff");
        }
      }
    });

    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      if (Math.abs(player.x - laneX(pk.lane)) < 38 && Math.abs(player.y - pk.y) < 56) {
        pickups.splice(i, 1);
        if (pk.kind === "shield") {
          shield = true;
          sfx("powerup");
          addRing(player.x, player.y, "#8cf126", 46);
          burst(player.x, player.y, "#8cf126", 12);
          addPopup(player.x, player.y - 64, "SHIELD ON!", "#8cf126");
        } else if (pk.kind === "nitro") {
          nitroT = 2.4;
          dist += 40;
          boostCharge = Math.min(100, boostCharge + 30);
          sfx("powerup");
          addRing(player.x, player.y, "#ffd11a", 50);
          burst(player.x, player.y, "#ffd11a", 14);
          addPopup(player.x, player.y - 64, "NITRO +40m", "#ffd11a");
        } else {
          boostCharge = Math.min(100, boostCharge + 28);
          dist += 20;
          sfx("coin");
          burst(player.x, player.y, "#08d9ff", 10);
          addPopup(player.x, player.y - 60, "+28% BOOST", "#08d9ff");
        }
      }
    }

    if (invulnT <= 0) {
      for (let i = traffic.length - 1; i >= 0; i--) {
        const a = traffic[i];
        if (Math.abs(player.x - laneX(a.lane)) < 39 && Math.abs(player.y - a.y) < 70) {
          if (shield) {
            shield = false;
            invulnT = 1.1;
            shake = 10;
            crashFlash = 0.6;
            traffic.splice(i, 1);
            sfx("crash");
            addRing(player.x, player.y, "#8cf126", 54);
            burst(player.x, player.y, "#8cf126", 16);
            addPopup(player.x, player.y - 64, "SHIELD SAVED!", "#8cf126");
            break;
          }
          run = false;
          shake = 15;
          crashFlash = 1;
          sfx("crash");
          sfx("gameover");
          const final = Math.floor(dist);
          const record = save(final);
          if (record) best = final;
          updateHud();
          o.classList.remove("hidden");
          o.innerHTML = `<div class="pixel-title small-title">${record ? "NEW RECORD!" : "CRASH!"}</div>
            <div class="final-score">${final}m</div>
            <div class="message-sub">NEAR MISSES: ${nearMisses} · SPEED ${(1 + dist / 180).toFixed(1)}x</div>
            <button class="action-btn" id="ta">DRIVE AGAIN</button>`;
          document.getElementById("ta").onclick = start;
          drawScene(tilt);
          return;
        }
      }
    }

    rings.forEach(r => { r.life -= dt; r.r = r.maxR * (1 - Math.max(0, r.life / r.maxLife)); });
    rings = rings.filter(r => r.life > 0);
    particles.forEach(pt => { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; });
    particles = particles.filter(pt => pt.life > 0);
    popups.forEach(pp => { pp.y -= 32 * dt; pp.life -= dt; });
    popups = popups.filter(pp => pp.life > 0);

    drawScene(tilt);
    updateHud();
    raf = requestAnimationFrame(loop);
  }

  const onKeyDown = e => {
    if (isTyping(e)) return;
    const k = e.key.toLowerCase();
    if (k === "p") { e.preventDefault(); togglePause(); return; }
    if (e.key === "ArrowLeft" || k === "a") { e.preventDefault(); if (run) changeLane(-1); }
    if (e.key === "ArrowRight" || k === "d") { e.preventDefault(); if (run) changeLane(1); }
    if (k === " " || k === "w" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!run) start();
      else triggerBoost();
    }
    if (k === "enter" && !run) { e.preventDefault(); start(); }
  };

  c.addEventListener("pointerdown", e => {
    if (!run) { start(); return; }
    const rect = c.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const targetLane = px < 195 ? 0 : px < 325 ? 1 : 2;
    if (targetLane !== lane) changeLane(targetLane > lane ? 1 : -1);
  });

  document.getElementById("ts").onclick = start;
  boostBtn.onclick = () => { boostBtn.blur(); triggerBoost(); };
  pauseBtn.onclick = () => { pauseBtn.blur(); togglePause(); };

  document.querySelectorAll(".turbo-touch button").forEach(b => {
    b.onclick = () => {
      b.blur();
      if (!run) { start(); return; }
      if (b.dataset.lane === "boost") triggerBoost();
      else changeLane(b.dataset.lane === "left" ? -1 : 1);
    };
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
