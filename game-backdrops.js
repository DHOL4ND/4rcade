/* DHØL ARCADE — Bespoke Title Lockups, Emblems & Full-Bleed Animated Backdrops for All Games */

const PRESENTATIONS = {
  neon: {
    kicker: "RETRO SPACE SHOOTER · 100 LEVELS",
    line1: "NEON",
    line2: "INVADERS",
    accent: "#08d9ff",
    accentInk: "#04141f",
    shadow: "#7c1456",
    keyArt: "",
    cta: "LAUNCH FIGHTER",
    hint: "WASD / Arrows Move · Space / Up Fire · Shift Overdrive · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <polygon points="44,6 72,56 44,44 16,56" stroke="#08d9ff" stroke-width="2.5" fill="rgba(8,22,52,0.72)"/>
      <polygon points="44,18 54,40 44,35 34,40" fill="#ff218c"/>
      <rect x="42" y="2" width="4" height="10" fill="#ffd11a"/>
    </svg>`
  },
  "break-void": {
    kicker: "COSMIC BRICK BREAKER · MULTI-BALL",
    line1: "BREAK",
    line2: "//VOID",
    accent: "#ff218c",
    accentInk: "#ffffff",
    shadow: "#4a177d",
    keyArt: "/src/assets/images/break_void_art_1796799881697.jpg",
    cta: "SHATTER VOID",
    hint: "Mouse / A-D Paddle · Space Launch Orb · Catch Wide, Multi & Pierce · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="14" y="14" width="26" height="11" fill="#ff218c"/>
      <rect x="46" y="14" width="26" height="11" fill="#8d35ff"/>
      <rect x="24" y="30" width="26" height="11" fill="#08d9ff"/>
      <rect x="55" y="35" width="10" height="10" fill="#ffd11a"/>
      <rect x="20" y="54" width="48" height="8" stroke="#08d9ff" stroke-width="2" fill="rgba(8,217,255,0.2)"/>
    </svg>`
  },
  "orbit-core": {
    kicker: "REACTOR PARRY DEFENSE · SHOCKWAVE PULSE",
    line1: "ORBIT",
    line2: "//CORE",
    accent: "#38e8ff",
    accentInk: "#04141f",
    shadow: "#2b2075",
    keyArt: "",
    cta: "ENGAGE ORBIT",
    hint: "A / D Orbit · Space Outer-Parry Dash · Shift / E Shockwave Pulse · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="18" y="10" width="52" height="52" stroke="#38e8ff" stroke-width="2" stroke-dasharray="6 4"/>
      <rect x="32" y="24" width="24" height="24" fill="#38e8ff" fill-opacity="0.25" stroke="#38e8ff" stroke-width="2.5"/>
      <rect x="39" y="31" width="10" height="10" fill="#ffd11a"/>
      <polygon points="68,24 76,30 67,35" fill="#ff218c"/>
    </svg>`
  },
  runner: {
    kicker: "HORIZON ENDLESS SPRINT · AIR DASH",
    line1: "STAR",
    line2: "RUNNER",
    accent: "#ffd11a",
    accentInk: "#171002",
    shadow: "#7c1c54",
    keyArt: "/src/assets/images/star_runner_art_1796799882693.jpg",
    cta: "START SPRINT",
    hint: "Space / W Double Jump · Shift / E Air Dash · Down Fast-Fall · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <polygon points="44,8 51,26 70,26 55,37 60,55 44,44 28,55 33,37 18,26 37,26" stroke="#ffd11a" stroke-width="2.5" fill="rgba(255,209,26,0.18)"/>
      <rect x="12" y="61" width="64" height="3" fill="#08d9ff"/>
    </svg>`
  },
  sky: {
    kicker: "STRATOSPHERE JETPACK CLIMB · WRAP WORLD",
    line1: "SKY",
    line2: "BOUND",
    accent: "#38e8ff",
    accentInk: "#04141f",
    shadow: "#4d2380",
    keyArt: "/src/assets/images/sky_bound_art_1796799602216.jpg",
    cta: "IGNITE JETPACK",
    hint: "A / D Steer (Screen Wraps) · Space / W Jetpack Thrust · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="33" y="14" width="22" height="28" fill="rgba(235,244,255,0.14)" stroke="#38e8ff" stroke-width="2.5"/>
      <rect x="38" y="20" width="12" height="8" fill="#38e8ff"/>
      <rect x="36" y="44" width="6" height="13" fill="#ff218c"/>
      <rect x="46" y="44" width="6" height="13" fill="#ffd11a"/>
      <rect x="18" y="61" width="52" height="6" fill="#8d35ff"/>
    </svg>`
  },
  turbo: {
    kicker: "MIDNIGHT HIGHWAY RACER · NEAR-MISS NITRO",
    line1: "TURBO",
    line2: "DASH",
    accent: "#ffb627",
    accentInk: "#170b02",
    shadow: "#8a1848",
    keyArt: "",
    cta: "START ENGINE",
    hint: "A / D or Tap Lanes Steer · Space Manual Nitro Boost · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <polygon points="24,58 36,14 52,14 64,58" stroke="#08d9ff" stroke-width="2" fill="rgba(8,22,52,0.6)"/>
      <rect x="36" y="24" width="16" height="26" fill="#ff218c" stroke="#ffffff" stroke-width="1.5"/>
      <rect x="39" y="29" width="10" height="7" fill="#08d9ff"/>
    </svg>`
  },
  snake: {
    kicker: "CYBER GRID SERPENT · PHASE & SLOW-MO",
    line1: "PIXEL",
    line2: "SNAKE",
    accent: "#8cf126",
    accentInk: "#071403",
    shadow: "#195e44",
    keyArt: "/src/assets/images/pixel_snake_art_1796799602977.jpg",
    cta: "ENTER GRID",
    hint: "WASD / Arrows Turn · Hold Shift / Space Turbo Slither · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="16" y="38" width="14" height="14" fill="#08d9ff" opacity="0.7"/>
      <rect x="32" y="38" width="14" height="14" fill="#08d9ff"/>
      <rect x="32" y="22" width="14" height="14" fill="#8cf126"/>
      <rect x="48" y="22" width="16" height="16" fill="#8cf126" stroke="#ffffff" stroke-width="1.5"/>
      <rect x="68" y="25" width="10" height="10" fill="#ff218c"/>
    </svg>`
  },
  bubble: {
    kicker: "CHROMATIC ORB CANNON · PRISM & BOMB",
    line1: "BUBBLE",
    line2: "BURST",
    accent: "#ff3ca6",
    accentInk: "#ffffff",
    shadow: "#1d3d82",
    keyArt: "/src/assets/images/bubble_burst_art_1796799884422.jpg",
    cta: "LOAD CANNON",
    hint: "Mouse Aim & Click Shoot · C / Shift Swap Orb · Chain Clusters",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="22" y="14" width="20" height="20" fill="#ff218c" stroke="#ff9fd0" stroke-width="2"/>
      <rect x="46" y="14" width="20" height="20" fill="#08d9ff" stroke="#aef6ff" stroke-width="2"/>
      <rect x="33" y="34" width="22" height="22" fill="#ffd11a" stroke="#fff4b3" stroke-width="2"/>
    </svg>`
  },
  croak: {
    kicker: "MOONLIT RIVER CROSSING · BUBBLE SHIELD",
    line1: "CROAK",
    line2: "HOP",
    accent: "#8cf126",
    accentInk: "#071403",
    shadow: "#0c426e",
    keyArt: "/src/assets/images/croak_rush_art_1796799605303.jpg",
    cta: "START HOP",
    hint: "WASD / Arrows Hop · Dodge Traffic & Diving Turtles · Grab Gold Flies · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="24" y="26" width="40" height="34" fill="#185432" stroke="#8cf126" stroke-width="2.5"/>
      <rect x="28" y="16" width="12" height="12" fill="#ffffff" stroke="#8cf126" stroke-width="2"/>
      <rect x="48" y="16" width="12" height="12" fill="#ffffff" stroke="#8cf126" stroke-width="2"/>
      <rect x="32" y="20" width="5" height="5" fill="#07101d"/>
      <rect x="52" y="20" width="5" height="5" fill="#07101d"/>
    </svg>`
  },
  color: {
    kicker: "CASCADE PRISM PUZZLE · MATCH-4 BONUS",
    line1: "COLOR",
    line2: "SWAP",
    accent: "#ffd11a",
    accentInk: "#171002",
    shadow: "#6e1b78",
    keyArt: "",
    cta: "START PUZZLE",
    hint: "Click Tile Then Adjacent Tile to Swap · Match 4+ for +2 Bonus Moves",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="20" y="12" width="20" height="20" fill="rgba(255,33,140,0.22)" stroke="#ff218c" stroke-width="2"/>
      <polygon points="30,16 36,22 30,28 24,22" fill="#ff218c"/>
      <rect x="46" y="12" width="20" height="20" fill="rgba(8,217,255,0.22)" stroke="#08d9ff" stroke-width="2"/>
      <rect x="51" y="17" width="10" height="10" fill="#08d9ff"/>
      <rect x="20" y="38" width="20" height="20" fill="rgba(140,241,38,0.22)" stroke="#8cf126" stroke-width="2"/>
      <polygon points="30,42 36,53 24,53" fill="#8cf126"/>
      <rect x="46" y="38" width="20" height="20" fill="rgba(255,209,26,0.25)" stroke="#ffd11a" stroke-width="2"/>
      <rect x="51" y="43" width="10" height="10" fill="#ffd11a"/>
    </svg>`
  },
  forest: {
    kicker: "ENCHANTED LABYRINTH · BLINK DASH",
    line1: "MYSTIC",
    line2: "FOREST",
    accent: "#8cf126",
    accentInk: "#071403",
    shadow: "#361c6b",
    keyArt: "/src/assets/images/mystic_forest_art_1796799602856.jpg",
    cta: "ENTER FOREST",
    hint: "WASD / Arrows or Tap Tile Move · Space / Shift Blink Dash · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <polygon points="44,8 66,36 44,64 22,36" fill="rgba(140,241,38,0.16)" stroke="#8cf126" stroke-width="2.5"/>
      <polygon points="44,20 56,36 44,52 32,36" fill="#8cf126"/>
      <rect x="18" y="10" width="52" height="52" stroke="#8d35ff" stroke-width="1.5" stroke-dasharray="4 6"/>
    </svg>`
  }
};

export function getGamePresentation(id) {
  return PRESENTATIONS[id] || {
    kicker: "DHØL ARCADE · CABINET EDITION",
    line1: (id || "ARCADE").toUpperCase(),
    line2: "EDITION",
    accent: "#ffb627",
    accentInk: "#170b02",
    shadow: "#351a6e",
    cta: "PLAY GAME",
    hint: "Arrow Keys / WASD Move · Space Action · P Pause",
    emblem: `<svg class="gs-emblem" viewBox="0 0 88 72" fill="none" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="16" y="12" width="56" height="48" stroke="#38e8ff" stroke-width="2.5"/>
      <polygon points="38,26 56,36 38,46" fill="#ffb627"/>
    </svg>`
  };
}

export function startBackdropLoop(canvas, gameId) {
  if (!canvas) return () => {};
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  let W = window.innerWidth;
  let H = window.innerHeight;
  let DPR = Math.min(2, window.devicePixelRatio || 1);
  let raf = 0;
  let t = 0;
  let last = performance.now();
  let stopped = false;

  const resize = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = false;
  };
  resize();
  window.addEventListener("resize", resize);

  const motes = Array.from({ length: 85 }, () => ({
    x: Math.random(),
    y: Math.random(),
    s: 1 + Math.random() * 2,
    sp: 0.008 + Math.random() * 0.018,
    ph: Math.random() * Math.PI * 2
  }));

  function pxRing(cx, cy, r, col, px = 2, dashed = false, rot = 0) {
    const seg = Math.max(14, Math.round(r * 0.65));
    ctx.fillStyle = col;
    for (let i = 0; i < seg; i++) {
      if (dashed && i % 2 === 1) continue;
      const a = rot + (i * Math.PI * 2) / seg;
      ctx.fillRect(Math.round(cx + Math.cos(a) * r - px / 2), Math.round(cy + Math.sin(a) * r - px / 2), px, px);
    }
  }

  function drawScene() {
    ctx.imageSmoothingEnabled = false;
    const baseHue = {
      neon: ["#130938", "#070b22", "#030510"],
      "break-void": ["#1e0c46", "#090a25", "#040511"],
      "orbit-core": ["#0c284f", "#070d26", "#030613"],
      runner: ["#1b1246", "#0a0824", "#040412"],
      sky: ["#122e66", "#091538", "#04081a"],
      turbo: ["#2a0e3b", "#0d0924", "#040411"],
      snake: ["#092b28", "#06121d", "#030710"],
      bubble: ["#0e2b54", "#081230", "#040715"],
      croak: ["#0b2b27", "#07182d", "#030a15"],
      color: ["#260f47", "#0b0d2c", "#040512"],
      forest: ["#0a2f22", "#07141d", "#03070e"]
    }[gameId] || ["#101d47", "#060b20", "#030510"];

    // Stepped 16-bit tonal sky bands
    ctx.fillStyle = baseHue[2];
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = baseHue[1];
    ctx.fillRect(0, Math.round(H * 0.14), W, Math.round(H * 0.72));
    ctx.fillStyle = baseHue[0];
    ctx.fillRect(Math.round(W * 0.34), Math.round(H * 0.2), Math.round(W * 0.66), Math.round(H * 0.56));

    // Quantized ambient pixel stars
    for (const m of motes) {
      const a = 0.2 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 + m.ph));
      const x = Math.round(m.x * W);
      const y = Math.round((((m.y + t * m.sp * (gameId === "sky" ? 1.5 : 0.4)) % 1)) * H);
      const sz = Math.max(2, Math.round(m.s));
      ctx.fillStyle = `rgba(218,234,255,${a.toFixed(2)})`;
      ctx.fillRect(x, y, sz, sz);
    }

    // Bespoke Right-Focal 16-bit Pixel Key-Art Composition per Game
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (gameId === "neon") {
      pxRing(Math.round(W * 0.78), Math.round(H * 0.52), Math.round(Math.min(W, H) * 0.28), "rgba(8,217,255,0.18)", 2, true, t * 0.2);

      // Stepped pixel alien silhouettes
      const aliens = [
        { x: W * 0.54, y: H * 0.30, s: 1.0, col: "#ff218c" },
        { x: W * 0.62, y: H * 0.22, s: 0.75, col: "#ffd11a" },
        { x: W * 0.68, y: H * 0.33, s: 0.88, col: "#ff218c" }
      ];
      aliens.forEach((al, idx) => {
        const ax = Math.round(al.x);
        const ay = Math.round(al.y + Math.sin(t * 1.8 + idx) * 6);
        const p = Math.max(3, Math.round(5 * al.s));
        ctx.fillStyle = al.col;
        ctx.fillRect(ax - p * 2, ay - p * 2, p * 4, p);
        ctx.fillRect(ax - p * 3, ay - p, p * 6, p * 2);
        ctx.fillRect(ax - p * 2, ay + p, p, p);
        ctx.fillRect(ax + p, ay + p, p, p);
        ctx.fillStyle = "#080c24";
        ctx.fillRect(ax - p * 1.5, ay - p, p, p);
        ctx.fillRect(ax + p * 0.5, ay - p, p, p);
      });

      // Pixel laser bolts
      ctx.fillStyle = "#08d9ff";
      for (let i = 0; i < 2; i++) {
        const bx = Math.round(W * 0.65 - i * 45 - ((t * 180) % 110) * 0.5);
        const by = Math.round(H * 0.45 - i * 28 - ((t * 110) % 70) * 0.5);
        ctx.fillRect(bx - 16, by - 10, 8, 5);
        ctx.fillRect(bx - 8, by - 5, 8, 5);
        ctx.fillRect(bx, by, 8, 5);
      }

      // Stepped pixel starfighter silhouette banking on right
      ctx.save();
      ctx.translate(Math.round(W * 0.76), Math.round(H * 0.58 + Math.sin(t * 1.4) * 8));
      ctx.rotate(-0.55);
      ctx.fillStyle = "#ffd11a";
      const flameH = Math.round(36 + Math.sin(t * 18) * 8);
      ctx.fillRect(-12, 34, 16, flameH);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(-8, 34, 8, Math.round(flameH * 0.6));
      // Hull blocks
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(-74, 24, 148, 12);
      ctx.fillRect(-46, 6, 92, 18);
      ctx.fillRect(-18, -28, 36, 54);
      ctx.fillRect(-8, -62, 16, 36);
      ctx.fillStyle = "#8aa5d6";
      ctx.fillRect(-68, 26, 136, 8);
      ctx.fillRect(-14, -24, 28, 48);
      ctx.fillStyle = "#162954";
      ctx.fillRect(-8, -20, 16, 18);
      ctx.restore();
    } else if (gameId === "break-void") {
      ctx.save();
      ctx.translate(Math.round(W * 0.71), Math.round(H * 0.36));
      ctx.rotate(-0.18);
      const cols = ["#ff218c", "#8d35ff", "#08d9ff", "#ffd11a"];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 5; c++) {
          if (r === 2 && (c === 1 || c === 3)) continue;
          const bx = Math.round((c - 2) * 58);
          const by = Math.round((r - 1) * 28 + Math.sin(t * 1.5 + c + r) * 3);
          ctx.fillStyle = cols[(c + r) % cols.length];
          ctx.fillRect(bx - 24, by - 9, 48, 18);
          ctx.fillStyle = "rgba(255,255,255,0.34)";
          ctx.fillRect(bx - 24, by - 9, 48, 4);
        }
      }
      ctx.restore();

      // Pixel ricochet trail dots & square energy orb
      ctx.fillStyle = "rgba(8,217,255,0.55)";
      const p1x = W * 0.62, p1y = H * 0.72, p2x = W * 0.75, p2y = H * 0.50;
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        ctx.fillRect(Math.round(p1x + (p2x - p1x) * u) - 2, Math.round(p1y + (p2y - p1y) * u) - 2, 4, 4);
      }
      const ox = Math.round(W * 0.75), oy = Math.round(H * 0.50 + Math.sin(t * 3) * 8);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(ox - 12, oy - 12, 24, 24);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ox - 7, oy - 7, 6, 6);

      // Stepped pixel paddle
      ctx.save();
      ctx.translate(Math.round(W * 0.64), Math.round(H * 0.74));
      ctx.rotate(-0.12);
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(-84, -10, 168, 20);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-76, -6, 152, 4);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(-84, -10, 18, 20);
      ctx.fillRect(66, -10, 18, 20);
      ctx.restore();
    } else if (gameId === "orbit-core") {
      const cx = Math.round(W * 0.72);
      const cy = Math.round(H * 0.5);
      const baseR = Math.round(Math.min(W, H) * 0.26);
      pxRing(cx, cy, Math.round(baseR * 0.55), "rgba(141,53,255,0.35)", 2, false);
      pxRing(cx, cy, baseR, "rgba(56,232,255,0.5)", 3, false);
      pxRing(cx, cy, Math.round(baseR * 1.28), "rgba(141,53,255,0.28)", 2, true, t * 0.3);

      // Core pixel reactor
      const gR = Math.round(54 + Math.sin(t * 2.5) * 4);
      ctx.fillStyle = "rgba(56,232,255,0.18)";
      ctx.fillRect(cx - gR, cy - gR, gR * 2, gR * 2);
      ctx.fillStyle = "#38e8ff";
      ctx.fillRect(cx - 28, cy - 28, 56, 56);
      ctx.fillStyle = "#06102b";
      ctx.fillRect(cx - 14, cy - 14, 28, 28);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(cx - 5, cy - 5, 10, 10);

      // Orbiting pixel sentinel
      const oa = t * 0.9;
      const ox = Math.round(cx + Math.cos(oa) * baseR);
      const oy = Math.round(cy + Math.sin(oa) * baseR);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(ox - 12, oy - 12, 24, 24);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ox - 6, oy - 6, 8, 8);

      // Incoming pixel hazard shards
      for (let i = 0; i < 4; i++) {
        const a = i * 1.55 + 0.4;
        const r = baseR * 1.15 - ((t * 42 + i * 35) % 90);
        const sx = Math.round(cx + Math.cos(a) * r);
        const sy = Math.round(cy + Math.sin(a) * r);
        ctx.fillStyle = "#ff218c";
        ctx.fillRect(sx - 8, sy - 8, 16, 16);
        ctx.fillStyle = "#ffd11a";
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      }
    } else if (gameId === "turbo") {
      // Synthwave scan-cut pixel sun
      const sunX = Math.round(W * 0.72), sunY = Math.round(H * 0.28);
      for (let dy = -60; dy <= 60; dy += 4) {
        if (dy > 8 && Math.floor(dy / 8) % 2 === 0) continue;
        const hw = Math.round(Math.sqrt(Math.max(0, 3600 - dy * dy)));
        ctx.fillStyle = dy < 0 ? "#ffb627" : "#ff5e3a";
        ctx.fillRect(sunX - hw, sunY + dy, hw * 2, 4);
      }

      // Perspective midnight highway polygon
      ctx.fillStyle = "#0d1230";
      ctx.beginPath();
      ctx.moveTo(W * 0.65, H * 0.38);
      ctx.lineTo(W * 0.79, H * 0.38);
      ctx.lineTo(W * 1.04, H);
      ctx.lineTo(W * 0.40, H);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#ff218c";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(W * 0.65, H * 0.38);
      ctx.lineTo(W * 0.40, H);
      ctx.stroke();
      ctx.strokeStyle = "#08d9ff";
      ctx.beginPath();
      ctx.moveTo(W * 0.79, H * 0.38);
      ctx.lineTo(W * 1.04, H);
      ctx.stroke();

      // Scrolling pixel center dashes
      ctx.fillStyle = "#ffd11a";
      const dashOff = (t * 160) % 52;
      for (let y = H * 0.4 + dashOff; y < H; y += 52) {
        ctx.fillRect(Math.round(W * 0.72) - 3, Math.round(y), 6, 26);
      }

      // Pixel GT Racer silhouette
      const carX = Math.round(W * 0.71 + Math.sin(t * 1.4) * 18);
      const carY = Math.round(H * 0.72);
      ctx.fillStyle = "#0a0e29";
      ctx.fillRect(carX - 38, carY - 38, 10, 22);
      ctx.fillRect(carX + 28, carY - 38, 10, 22);
      ctx.fillRect(carX - 38, carY + 14, 10, 24);
      ctx.fillRect(carX + 28, carY + 14, 10, 24);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(carX - 30, carY - 50, 60, 100);
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(carX - 20, carY - 26, 40, 22);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(carX - 22, carY + 50, 10, 22);
      ctx.fillRect(carX + 12, carY + 50, 10, 22);
    } else if (gameId === "sky") {
      const plats = [
        { x: W * 0.56, y: H * 0.72, w: 145, c: "#8d35ff" },
        { x: W * 0.76, y: H * 0.54, w: 155, c: "#08d9ff" },
        { x: W * 0.62, y: H * 0.32, w: 135, c: "#ffd11a" }
      ];
      plats.forEach((p, i) => {
        const py = Math.round(p.y + Math.sin(t * 1.5 + i) * 6);
        const px = Math.round(p.x - p.w / 2);
        const pw = Math.round(p.w);
        ctx.fillStyle = p.c;
        ctx.fillRect(px, py, pw, 14);
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(px, py, pw, 4);
      });

      const jx = Math.round(W * 0.71);
      const jy = Math.round(H * 0.44 + Math.sin(t * 2.2) * 14);
      const fl = Math.round(30 + Math.sin(t * 16) * 8);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(jx - 16, jy + 30, 10, fl);
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(jx + 6, jy + 30, 10, fl);
      ctx.fillStyle = "#eaf2ff";
      ctx.fillRect(jx - 22, jy - 28, 44, 58);
      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(jx - 14, jy - 18, 28, 16);
    } else if (gameId === "runner") {
      ctx.fillStyle = "#110d35";
      ctx.beginPath();
      ctx.moveTo(W * 0.35, H);
      ctx.lineTo(W * 0.48, H * 0.64);
      ctx.lineTo(W * 0.64, H * 0.75);
      ctx.lineTo(W * 0.80, H * 0.56);
      ctx.lineTo(W, H * 0.72);
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#08d9ff";
      ctx.fillRect(Math.round(W * 0.35), Math.round(H * 0.78), Math.round(W * 0.65), 4);

      // Stepped pixel crystal spikes
      [W * 0.78, W * 0.82].forEach(sx => {
        const px = Math.round(sx), py = Math.round(H * 0.78);
        ctx.fillStyle = "#ff218c";
        ctx.fillRect(px + 2, py - 14, 32, 14);
        ctx.fillRect(px + 8, py - 30, 20, 16);
        ctx.fillRect(px + 14, py - 44, 8, 14);
      });

      const rx = Math.round(W * 0.66);
      const ry = Math.round(H * 0.54 + Math.sin(t * 2.8) * 12);
      ctx.fillStyle = "rgba(255,209,26,0.22)";
      ctx.fillRect(rx - 90, ry - 14, 70, 28);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(rx - 22, ry - 22, 44, 44);
      ctx.fillStyle = "#0b0e29";
      ctx.fillRect(rx + 2, ry - 10, 14, 10);
    } else if (gameId === "snake") {
      ctx.strokeStyle = "rgba(8,217,255,0.14)";
      ctx.lineWidth = 1;
      for (let gx = W * 0.44; gx <= W; gx += 46) {
        ctx.beginPath();
        ctx.moveTo(Math.round(gx), Math.round(H * 0.14));
        ctx.lineTo(Math.round(gx - 60), Math.round(H * 0.92));
        ctx.stroke();
      }
      for (let gy = H * 0.18; gy <= H * 0.9; gy += 46) {
        ctx.fillRect(Math.round(W * 0.42), Math.round(gy), Math.round(W * 0.58), 1);
      }

      const segs = [
        [0.54, 0.64], [0.58, 0.64], [0.62, 0.64],
        [0.62, 0.55], [0.62, 0.46], [0.66, 0.46],
        [0.70, 0.46], [0.74, 0.46]
      ];
      segs.forEach(([sx, sy], i) => {
        const yy = Math.round(sy * H + Math.sin(t * 2 + i * 0.5) * 3);
        const xx = Math.round(sx * W);
        ctx.fillStyle = i >= 6 ? "#8cf126" : "#08d9ff";
        ctx.fillRect(xx - 18, yy - 18, 36, 36);
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.fillRect(xx - 14, yy - 14, 10, 6);
      });

      const fx = Math.round(W * 0.84), fy = Math.round(H * 0.46 + Math.sin(t * 3) * 5);
      ctx.fillStyle = "#ff218c";
      ctx.fillRect(fx - 14, fy - 14, 28, 28);
      ctx.fillStyle = "#8cf126";
      ctx.fillRect(fx - 4, fy - 20, 8, 6);
    } else if (gameId === "bubble") {
      const orbs = [
        { x: 0.58, y: 0.24, r: 24, c: "#ff218c" },
        { x: 0.66, y: 0.24, r: 24, c: "#ff218c" },
        { x: 0.74, y: 0.24, r: 24, c: "#08d9ff" },
        { x: 0.82, y: 0.24, r: 24, c: "#8cf126" },
        { x: 0.62, y: 0.34, r: 24, c: "#08d9ff" },
        { x: 0.70, y: 0.34, r: 24, c: "#ffd11a" },
        { x: 0.78, y: 0.34, r: 24, c: "#ff218c" },
        { x: 0.66, y: 0.44, r: 24, c: "#ffd11a" }
      ];
      orbs.forEach((o, i) => {
        const ox = Math.round(o.x * W);
        const oy = Math.round(o.y * H + Math.sin(t * 1.7 + i) * 4);
        ctx.fillStyle = o.c;
        ctx.fillRect(ox - o.r, oy - o.r + 4, o.r * 2, o.r * 2 - 8);
        ctx.fillRect(ox - o.r + 4, oy - o.r, o.r * 2 - 8, o.r * 2);
        ctx.fillStyle = "rgba(255,255,255,0.48)";
        ctx.fillRect(ox - 12, oy - 12, 8, 6);
      });

      // Pixel aim trail & launch orb
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const ax = Math.round(W * 0.70 + (W * 0.64 - W * 0.70) * u);
        const ay = Math.round(H * 0.76 + (H * 0.47 - H * 0.76) * u);
        ctx.fillRect(ax - 3, ay - 3, 6, 6);
      }
      const lx = Math.round(W * 0.70), ly = Math.round(H * 0.76);
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(lx - 22, ly - 18, 44, 36);
      ctx.fillRect(lx - 18, ly - 22, 36, 44);
    } else if (gameId === "croak") {
      ctx.fillStyle = "rgba(184,244,255,0.16)";
      ctx.fillRect(Math.round(W * 0.80) - 44, Math.round(H * 0.24) - 44, 88, 88);

      ctx.fillStyle = "#08294c";
      ctx.fillRect(Math.round(W * 0.38), Math.round(H * 0.38), Math.round(W * 0.62), Math.round(H * 0.34));

      const logs = [
        { x: 0.62, y: 0.46, w: 150 },
        { x: 0.76, y: 0.60, w: 170 }
      ];
      logs.forEach((lg, i) => {
        const lx = Math.round(lg.x * W + Math.sin(t + i * 2) * 22);
        const ly = Math.round(lg.y * H - 16);
        ctx.fillStyle = "#7a4722";
        ctx.fillRect(lx - Math.round(lg.w / 2), ly, lg.w, 32);
        ctx.fillStyle = "#9e6032";
        ctx.fillRect(lx - Math.round(lg.w / 2), ly, lg.w, 6);
      });

      [0.58, 0.72, 0.86].forEach(lx => {
        const px = Math.round(lx * W), py = Math.round(H * 0.28);
        ctx.fillStyle = "#165c36";
        ctx.fillRect(px - 22, py - 18, 44, 36);
        ctx.fillStyle = "#8cf126";
        ctx.fillRect(px - 22, py - 18, 44, 4);
      });

      const fx2 = Math.round(W * 0.72);
      const fy2 = Math.round(H * 0.59 + Math.sin(t * 2.5) * 6);
      ctx.fillStyle = "#8cf126";
      ctx.fillRect(fx2 - 20, fy2 - 18, 40, 36);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(fx2 - 14, fy2 - 24, 10, 10);
      ctx.fillRect(fx2 + 4, fy2 - 24, 10, 10);
      ctx.fillStyle = "#0a0e29";
      ctx.fillRect(fx2 - 11, fy2 - 21, 5, 5);
      ctx.fillRect(fx2 + 7, fy2 - 21, 5, 5);
    } else if (gameId === "color") {
      ctx.save();
      ctx.translate(Math.round(W * 0.71), Math.round(H * 0.5));
      ctx.rotate(-0.12);
      const colors = ["#ff218c", "#08d9ff", "#8cf126", "#ffd11a"];
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const x = (c - 1) * 76;
          const y = Math.round((r - 1) * 76 + Math.sin(t * 1.7 + r + c) * 4);
          const col = colors[(r * 2 + c) % colors.length];
          ctx.fillStyle = "#14193f";
          ctx.fillRect(x - 30, y - 30, 60, 60);
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.strokeRect(x - 30, y - 30, 60, 60);
          ctx.fillStyle = col;
          ctx.fillRect(x - 12, y - 12, 24, 24);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x - 8, y - 8, 6, 6);
        }
      }
      ctx.restore();
    } else {
      const cx = Math.round(W * 0.72);
      const cy = Math.round(H * 0.50);
      pxRing(cx, cy, 118, "rgba(196,108,255,0.48)", 4, false);
      pxRing(cx, cy, 88, "rgba(140,241,38,0.42)", 3, true, t * 0.5);

      // Stepped pixel emerald gem
      const gy = Math.round(cy + Math.sin(t * 2) * 10);
      ctx.fillStyle = "#8cf126";
      ctx.fillRect(cx - 12, gy - 48, 24, 96);
      ctx.fillRect(cx - 24, gy - 32, 48, 64);
      ctx.fillRect(cx - 36, gy - 16, 72, 32);
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.fillRect(cx - 18, gy - 26, 14, 18);
    }
    ctx.restore();
  }

  function loop(now) {
    if (stopped) return;
    const rawDt = (now - last) / 1000;
    last = now;
    t += Math.min(Math.max(rawDt, 0), 0.05);
    drawScene();
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
  };
}
