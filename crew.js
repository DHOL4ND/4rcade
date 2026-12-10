// DHØL Arcade — 10-Mascot Crew System, Pixel Renderer, Theme Engine, Cloud Sync & Mabar Rooms

(function () {
  "use strict";

  const LEVELS = [0, 120, 320, 650, 1100]; // Lv.1..Lv.5 thresholds
  const GAME_IDS = [
    "neon", "break-void", "orbit-core", "runner",
    "sky", "turbo", "snake", "bubble",
    "croak", "color", "forest", "starshield"
  ];
  const GAME_TITLES = {
    starshield: "STARSHIELD // VANGUARD",
    neon: "NEON INVADERS",
    "break-void": "BREAK VOID",
    "orbit-core": "ORBIT CORE",
    runner: "STAR RUNNER",
    sky: "SKYBOUND",
    turbo: "TURBO RUSH",
    snake: "PIXEL SNAKE",
    bubble: "BUBBLE BURST",
    croak: "CROAK HOP",
    color: "COLOR SWAP",
    forest: "MYSTIC FOREST"
  };

  const EXTRA = window.DHOL_EXTRA_MASCOTS || { META: {}, IDS: [] };

  const ROSTER = [
    {
      id: "bit",
      name: "BIT",
      fullName: "BIT CYCLOPS",
      role: "STARTER PILOT",
      perk: "Balanced cyber companion · Unlocked from start",
      price: 0,
      coinMult: 1.0,
      xpMult: 1.0,
      primary: "#08d9ff",
      secondary: "#ffd11a",
      dark: "#0d1638",
      eye: "#ffffff",
      aura: "#38e8ff"
    },
    {
      id: "glow",
      name: "GLOW",
      fullName: "GLOW PHANTOM",
      role: "NEON SPECTER",
      perk: "+15% Coins across all arcade runs",
      price: 120,
      coinMult: 1.15,
      xpMult: 1.05,
      primary: "#ff218c",
      secondary: "#c084fc",
      dark: "#240a24",
      eye: "#fff0f8",
      aura: "#ff5ca8"
    },
    {
      id: "spark",
      name: "SPARK",
      fullName: "SPARK VOLT",
      role: "PULSE DYNAMO",
      perk: "+20% XP for rapid mascot evolution",
      price: 180,
      coinMult: 1.05,
      xpMult: 1.2,
      primary: "#8cf126",
      secondary: "#ffd11a",
      dark: "#0c2214",
      eye: "#ffffff",
      aura: "#b6ff66"
    },
    {
      id: "rex",
      name: "REX",
      fullName: "REX TURBO",
      role: "DINO KNIGHT",
      perk: "+20% Coins & fiery cabinet styling",
      price: 240,
      coinMult: 1.2,
      xpMult: 1.1,
      primary: "#ff9e18",
      secondary: "#ff218c",
      dark: "#261206",
      eye: "#fffbeb",
      aura: "#ffb84d"
    },
    {
      id: "nova",
      name: "NOVA",
      fullName: "NOVA STARFOX",
      role: "SOLAR ACE",
      perk: "+35% Coins & Golden Starlight theme",
      price: 300,
      coinMult: 1.35,
      xpMult: 1.15,
      primary: "#ffd11a",
      secondary: "#08d9ff",
      dark: "#241904",
      eye: "#08d9ff",
      aura: "#ffe566"
    },
    {
      id: "void",
      name: "VOID",
      fullName: "VOID WYRM",
      role: "ABYSS DRIFTER",
      perk: "+40% Mascot XP & Void Violet aura",
      price: 360,
      coinMult: 1.1,
      xpMult: 1.4,
      primary: "#a855f7",
      secondary: "#ff218c",
      dark: "#180a2b",
      eye: "#38e8ff",
      aura: "#d8b4fe"
    },
    EXTRA.META.panda || {
      id: "panda",
      name: "PANDA",
      fullName: "BAMBOO MONK",
      role: "ZEN BRAWLER",
      perk: "+25% Coins & +25% XP across every cabinet",
      price: 280,
      coinMult: 1.25,
      xpMult: 1.25,
      primary: "#22c55e",
      secondary: "#f8fafc",
      dark: "#0f172a",
      eye: "#4ade80",
      aura: "#4ade80"
    },
    EXTRA.META.werewolf || {
      id: "werewolf",
      name: "WEREWOLF",
      fullName: "BLOOD LYCAN",
      role: "APEX HUNTER",
      perk: "+45% Mascot XP gain per run",
      price: 340,
      coinMult: 1.0,
      xpMult: 1.45,
      primary: "#ef4444",
      secondary: "#fde047",
      dark: "#1f1215",
      eye: "#fde047",
      aura: "#f87171"
    },
    EXTRA.META.rabbit || {
      id: "rabbit",
      name: "RABBIT",
      fullName: "CYBER HARE",
      role: "TREASURE HOPPER",
      perk: "+45% Coin drops from all arcade scores",
      price: 260,
      coinMult: 1.45,
      xpMult: 1.05,
      primary: "#f472b6",
      secondary: "#38e8ff",
      dark: "#261026",
      eye: "#38e8ff",
      aura: "#f9a8d4"
    },
    EXTRA.META.skull || {
      id: "skull",
      name: "SKULL",
      fullName: "BONE REAPER",
      role: "SOUL COLLECTOR",
      perk: "+50% XP & +35% Coins master bonus",
      price: 420,
      coinMult: 1.35,
      xpMult: 1.5,
      primary: "#2dd4bf",
      secondary: "#f1f5f9",
      dark: "#0c1f21",
      eye: "#2dd4bf",
      aura: "#5eead4"
    }
  ];

  const ROSTER_MAP = Object.fromEntries(ROSTER.map((m) => [m.id, m]));
  const VALID_IDS = new Set(ROSTER.map((m) => m.id));

  // Base 6 mascot pixel sprites (16x16 grids, strictly symmetric eye rows)
  const BASE_SPRITES = {
    bit: [
      "......OOOO......",
      "......OAAO......",
      "...OOOOOOOOOO...",
      "..OBBBBBBBBBBO..",
      ".OBBHHHHHHHHBBO.",
      ".OBBBOOOOOOBBBO.",
      ".OBBOEBBOEBOBBO.",
      ".OBBBOOOOOOBBBO.",
      "..OBBBBBBBBBBO..",
      "..OAAABBBBAAAO..",
      ".OOAABBBBBAAOO..",
      ".OBBBBBBBBBBBBO.",
      "..OBBBBBBBBBBO..",
      "..OBBO....OBBO..",
      "..OAAO....OAAO..",
      "..OOOO....OOOO.."
    ],
    glow: [
      "....OOOOOOOO....",
      "..OOBBBBBBBBOO..",
      ".OBBHHHHHHHHBBO.",
      ".OBBBBBBBBBBBBO.",
      "OBBBBBBBBBBBBBBO",
      "OBBBOEBBOEBOBBBO",
      "OBBBBBBBBBBBBBBO",
      "OBBBOAAAAAAOBBBO",
      "OBBBBBBBBBBBBBBO",
      "OBBBBBBBBBBBBBBO",
      "OBBBBBBBBBBBBBBO",
      "OBBBBOOBBBBOOBBO",
      "OBBO..OBBO..OBBO",
      ".OO....OO....OO.",
      "................",
      "................"
    ],
    spark: [
      "....OO....OO....",
      "...OAAO..OAAO...",
      "..OBBBBOOOBBBO..",
      "..OBBBBBBBBBBO..",
      ".OBBHHHHHHHHBBO.",
      ".OBBBOEBBOEBOBO.",
      ".OBBBBBGGGBBBBO.",
      "..OBBBBBBBBBBO..",
      "..OAAABBBBAAAO..",
      ".OOAABBBBBAAOO..",
      ".OAAABBBBBAAAO..",
      "..OAAABBBBAAAO..",
      "...OBBO..OBBO...",
      "...OBBO..OBBO...",
      "...OAAO..OAAO...",
      "...OOOO..OOOO..."
    ],
    rex: [
      "...OOOOOO.......",
      "..OBBBBBBOO.....",
      ".OBBHHHHHHHHBO..",
      ".OBBBOEBBOEBBO..",
      ".OBBBBBBBBBBBBO.",
      ".OBBBGGGGGGGGO..",
      "..OBBBBBBBBBBO..",
      "..OAAABBBBAAAO..",
      ".OOAABBBBBAAOO..",
      ".OBBBBBBBBBBBBO.",
      "OOBBBBBBBBBBBBO.",
      "OOBBBOOOOOOBBBO.",
      "...OBBO..OBBO...",
      "...OBBO..OBBO...",
      "...OAAO..OAAO...",
      "...OOOO..OOOO..."
    ],
    nova: [
      ".OO..........OO.",
      ".OBAO......OBAO.",
      ".OBBAOOOOOOABBO.",
      "..OBBBBBBBBBBO..",
      ".OBBHHHHHHHHBBO.",
      ".OBBBOEBBOEBOBO.",
      ".OBBBBBGGGBBBBO.",
      "..OBBBBBBBBBBO..",
      "..OAAABBBBAAAO..",
      ".OOAAABBBBAAAOO.",
      ".OBBBAAAAAAABBO.",
      "..OBBBBBBBBBBO..",
      "...OBBO..OBBO...",
      "...OBBO..OBBO...",
      "...OAAO..OAAO...",
      "...OOOO..OOOO..."
    ],
    void: [
      ".OO..........OO.",
      ".OAAO......OAAO.",
      "..OAAOOOOOOAAO..",
      "..OBBBBBBBBBBO..",
      ".OBBHHHHHHHHBBO.",
      ".OBBBOEBBOEBOBO.",
      ".OBBBBBBBBBBBBO.",
      "..OBBAAAAAABBO..",
      "..OAAABBBBAAAO..",
      ".OOAABBBBBAAOO..",
      ".OBBBBBBBBBBBBO.",
      "..OBBBBBBBBBBO..",
      "..OBBO....OBBO..",
      "..OBBO....OBBO..",
      "..OAAO....OAAO..",
      "..OOOO....OOOO.."
    ]
  };

  const BASE_PALETTES = {
    bit: { O: "#061126", B: "#08d9ff", A: "#ffd11a", H: "#a5f3fc", E: "#ffffff", G: "#ff218c" },
    glow: { O: "#1a051d", B: "#ff218c", A: "#c084fc", H: "#ff9ed2", E: "#ffffff", G: "#ffd11a" },
    spark: { O: "#071a10", B: "#8cf126", A: "#ffd11a", H: "#d9ff9e", E: "#ffffff", G: "#08d9ff" },
    rex: { O: "#210e04", B: "#ff9e18", A: "#ff218c", H: "#ffd591", E: "#ffffff", G: "#fef08a" },
    nova: { O: "#1f1503", B: "#ffd11a", A: "#08d9ff", H: "#fef08a", E: "#08d9ff", G: "#ff218c" },
    void: { O: "#130724", B: "#a855f7", A: "#ff218c", H: "#e9d5ff", E: "#38e8ff", G: "#ffd11a" }
  };

  function safeGet(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch {}
  }

  function getBuddy() {
    const raw = safeGet("dhol_buddy", "bit");
    return VALID_IDS.has(raw) ? raw : "bit";
  }

  function getBuddyMeta(id) {
    return ROSTER_MAP[VALID_IDS.has(id) ? id : "bit"] || ROSTER[0];
  }

  function getUnlocked() {
    try {
      const raw = JSON.parse(safeGet("dhol_unlocked", '["bit"]'));
      const list = Array.isArray(raw) ? raw.filter((id) => VALID_IDS.has(id)) : ["bit"];
      if (!list.includes("bit")) list.unshift("bit");
      return [...new Set(list)];
    } catch {
      return ["bit"];
    }
  }

  function setUnlocked(list) {
    const clean = [...new Set(["bit", ...(list || []).filter((id) => VALID_IDS.has(id))])];
    safeSet("dhol_unlocked", JSON.stringify(clean));
  }

  function getCoins() {
    const n = Number(safeGet("dhol_coins", "0"));
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }

  function addCoins(delta) {
    const next = Math.max(0, getCoins() + Math.round(Number(delta) || 0));
    safeSet("dhol_coins", next);
    refreshUiState();
    return next;
  }

  function getXp(id = getBuddy()) {
    const bid = VALID_IDS.has(id) ? id : "bit";
    const n = Number(safeGet(`dhol_xp_${bid}`, "0"));
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }

  function getLevel(id = getBuddy()) {
    const xp = getXp(id);
    let lv = 1;
    for (let i = 0; i < LEVELS.length; i++) {
      if (xp >= LEVELS[i]) lv = i + 1;
    }
    return Math.min(5, lv);
  }

  function addXp(id, amount) {
    const bid = VALID_IDS.has(id) ? id : getBuddy();
    const prevLv = getLevel(bid);
    const nextXp = Math.max(0, getXp(bid) + Math.round(Number(amount) || 0));
    safeSet(`dhol_xp_${bid}`, nextXp);
    const nextLv = getLevel(bid);
    if (nextLv > prevLv) {
      window.DHOL_SFX?.play?.("victory");
    }
    refreshUiState();
    return nextXp;
  }

  function setBuddy(id) {
    if (!VALID_IDS.has(id)) return false;
    const unlocked = getUnlocked();
    if (!unlocked.includes(id)) return false;
    safeSet("dhol_buddy", id);
    document.documentElement.dataset.buddy = id;
    window.DHOL_SFX?.play?.("step");
    refreshUiState();
    syncCloud(true);
    return true;
  }

  function getTheme() {
    const raw = safeGet("dhol_theme", "dark");
    return raw === "light" ? "light" : "dark";
  }

  function setTheme(theme) {
    const next = theme === "light" ? "light" : "dark";
    safeSet("dhol_theme", next);
    document.documentElement.dataset.theme = next;
    syncThemeButton();
  }

  function syncThemeButton() {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    const light = getTheme() === "light";
    btn.textContent = light ? "☀ LIGHT" : "☾ DARK";
  }

  /* =========================================================
     PIXEL CANVAS DRAWING API (used by all games + UI stages)
     ========================================================= */
  function drawPixelRing(ctx, cx, cy, r, col, px = 2, dashed = false, rot = 0) {
    if (!ctx || r <= 0) return;
    const step = Math.max(2, Math.round(px));
    const segs = Math.max(12, Math.round((r * 2 * Math.PI) / (step * 2.2)));
    const ix = Math.round(cx);
    const iy = Math.round(cy);
    ctx.fillStyle = col;
    for (let i = 0; i < segs; i++) {
      if (dashed && i % 2 === 1) continue;
      const a = rot + (i * Math.PI * 2) / segs;
      ctx.fillRect(
        ix + Math.round(Math.cos(a) * r) - 1,
        iy + Math.round(Math.sin(a) * r) - 1,
        step,
        step
      );
    }
  }

  function drawEvolutionFx(ctx, cx, cy, lv, primaryCol, timeMs, radius = 22, buddyId = "bit") {
    if (!ctx || lv < 2) return;
    const meta = getBuddyMeta(buddyId);
    const col = primaryCol || meta.primary;
    const sec = meta.secondary || "#ffd11a";
    const t = (timeMs || 0) * 0.001;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (lv >= 2) {
      for (let i = 0; i < 4; i++) {
        const a = t * 1.9 + (i * Math.PI) / 2;
        const sx = Math.round(cx + Math.cos(a) * (radius + 2));
        const sy = Math.round(cy + Math.sin(a) * (radius + 2));
        ctx.fillStyle = i % 2 === 0 ? col : sec;
        ctx.fillRect(sx - 1, sy - 1, 3, 3);
      }
    }

    if (lv >= 3) {
      drawPixelRing(ctx, cx, cy, radius + 5, col + "88", 2, true, t * 1.3);
    }

    if (lv >= 4) {
      drawPixelRing(ctx, cx, cy, radius + 9, sec + "66", 2, false, -t * 1.6);
    }

    if (lv >= 5) {
      for (let i = 0; i < 6; i++) {
        const a = -t * 2.6 + (i * Math.PI) / 3;
        const ox = Math.round(cx + Math.cos(a) * (radius + 12));
        const oy = Math.round(cy + Math.sin(a) * (radius + 12));
        ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#ffd11a";
        ctx.fillRect(ox - 2, oy - 2, 4, 4);
      }
    }

    ctx.restore();
  }

  const CUTOUT_LEVELS = {
    bit: [1, 4],
    glow: [2, 3, 5],
    nova: [2, 3, 5],
    rex: [1, 2, 3, 4],
    spark: [1, 3, 5],
    void: [1, 2, 4, 5],
    panda: [1],
    werewolf: [1],
    rabbit: [1],
    skull: [1]
  };

  const cutoutCache = new Map();

  function getCutoutPath(id, lv) {
    const levels = CUTOUT_LEVELS[id];
    if (!levels || !levels.length) return "";
    const level = Math.max(1, Math.min(5, Math.floor(Number(lv) || 1)));
    let chosen = levels[0];
    for (const candidate of levels) {
      if (candidate <= level) chosen = candidate;
    }
    return `/src/assets/images/${id}_cutout_lv${chosen}.png`;
  }

  function getCutoutImage(id, lv) {
    const src = getCutoutPath(id, lv);
    if (!src) return null;
    let img = cutoutCache.get(src);
    if (!img) {
      img = new Image();
      img.decoding = "async";
      img.src = src;
      cutoutCache.set(src, img);
    }
    return img;
  }

  function preloadCutouts() {
    for (const [id, levels] of Object.entries(CUTOUT_LEVELS)) {
      for (const lv of levels) {
        getCutoutImage(id, lv);
      }
    }
  }
  preloadCutouts();

  function drawMascotSprite(ctx, buddyId, lv, cx, cy, sizePx, timeMs, opts = {}) {
    if (!ctx) return false;
    const bid = VALID_IDS.has(buddyId) ? buddyId : "bit";
    const level = Math.max(1, Math.min(5, Math.floor(Number(lv) || 1)));

    const meta = getBuddyMeta(bid);
    const bobAmp = opts.bobAmp ?? 2;
    const squashX = opts.squashX ?? 1;
    const squashY = opts.squashY ?? 1;
    const t = (timeMs || 0) * 0.001;
    const bob = bobAmp ? Math.round(Math.sin(t * 4.2) * bobAmp) : 0;

    // Prefer detailed pixel-art cutout PNG when available and sufficiently sized
    const cutoutImg = !opts.forcePixelGrid && sizePx >= 26 ? getCutoutImage(bid, level) : null;
    if (cutoutImg && cutoutImg.complete && cutoutImg.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(cx), Math.round(cy + bob));
      if (opts.rot) ctx.rotate(opts.rot);
      if (opts.flipX) ctx.scale(-1, 1);
      ctx.scale(squashX, squashY);

      const targetH = Math.round(sizePx * 1.24);
      const ratio = cutoutImg.naturalWidth / cutoutImg.naturalHeight;
      const targetW = Math.max(8, Math.round(targetH * ratio));

      if (opts.shadow) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.44)";
        const sw = Math.round(targetW * 0.72);
        ctx.fillRect(Math.round(-sw / 2), Math.round(targetH * 0.44), sw, Math.max(3, Math.round(sizePx * 0.09)));
      }

      ctx.drawImage(
        cutoutImg,
        Math.round(-targetW / 2),
        Math.round(-targetH / 2),
        targetW,
        targetH
      );
      ctx.restore();
      return true;
    }

    if (EXTRA.IDS?.includes(bid) && typeof EXTRA.drawExtraSprite === "function") {
      return EXTRA.drawExtraSprite(ctx, bid, level, cx, cy, sizePx, timeMs, opts);
    }

    const grid = BASE_SPRITES[bid] || BASE_SPRITES.bit;
    const pal = BASE_PALETTES[bid] || BASE_PALETTES.bit;
    const blink = (t % 3.8) > 3.66;

    const px = Math.max(1, sizePx / 16);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(cx), Math.round(cy + bob));
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.flipX) ctx.scale(-1, 1);
    ctx.scale(squashX, squashY);

    if (opts.shadow) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.fillRect(Math.round(-6 * px), Math.round(7.4 * px), Math.round(12 * px), Math.max(2, Math.round(px * 1.2)));
    }

    const ox = -8 * px;
    const oy = -8 * px;

    if (level >= 5) {
      const flap = Math.round(Math.sin(t * 7) * px);
      ctx.fillStyle = meta.aura;
      ctx.fillRect(Math.round(ox - 3 * px), Math.round(oy + 6 * px + flap), Math.ceil(3 * px), Math.ceil(5 * px));
      ctx.fillRect(Math.round(-ox), Math.round(oy + 6 * px + flap), Math.ceil(3 * px), Math.ceil(5 * px));
    }

    for (let r = 0; r < 16; r++) {
      const row = grid[r];
      for (let c = 0; c < 16; c++) {
        const ch = row[c];
        if (ch === ".") continue;
        ctx.fillStyle = ch === "E" && blink ? pal.O : (pal[ch] || pal.B);
        ctx.fillRect(
          Math.floor(ox + c * px),
          Math.floor(oy + r * px),
          Math.ceil(px),
          Math.ceil(px)
        );
      }
    }

    if (level >= 2) {
      ctx.fillStyle = meta.secondary;
      ctx.fillRect(Math.floor(ox + 3 * px), Math.floor(oy + 3 * px), Math.ceil(10 * px), Math.max(1, Math.ceil(px * 0.85)));
    }

    if (level >= 3) {
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(Math.floor(-ox - px), Math.floor(oy + 7 * px), Math.ceil(px * 1.3), Math.ceil(5.5 * px));
      ctx.fillStyle = meta.primary;
      ctx.fillRect(Math.floor(-ox - px * 1.4), Math.floor(oy + 5.5 * px), Math.ceil(px * 2), Math.ceil(px * 1.6));
    }

    if (level >= 4) {
      const crownY = Math.floor(oy - 2.4 * px + Math.round(Math.sin(t * 5)));
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(Math.floor(-3 * px), crownY + Math.ceil(px), Math.ceil(6 * px), Math.ceil(px * 1.1));
      ctx.fillRect(Math.floor(-3 * px), crownY, Math.ceil(px * 1.1), Math.ceil(px));
      ctx.fillRect(Math.floor(-0.55 * px), crownY - Math.ceil(px * 0.5), Math.ceil(px * 1.1), Math.ceil(px * 1.4));
      ctx.fillRect(Math.floor(1.9 * px), crownY, Math.ceil(px * 1.1), Math.ceil(px));
    }

    ctx.restore();
    return true;
  }

  /* =========================================================
     CLOUD SYNC & PROFILE MERGE
     ========================================================= */
  function readAllLocalScores() {
    const scores = {};
    for (const gid of GAME_IDS) {
      const n = Number(safeGet(`dhol_${gid}`, "0"));
      scores[gid] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
    }
    return scores;
  }

  function readStreakData() {
    try {
      const parsed = JSON.parse(safeGet("dhol_daily_streak", "{}"));
      return {
        count: Math.max(0, Math.floor(Number(parsed.count) || 0)),
        best: Math.max(0, Math.floor(Number(parsed.best) || 0)),
        lastDate: typeof parsed.lastDate === "string" ? parsed.lastDate : ""
      };
    } catch {
      return { count: 0, best: 0, lastDate: "" };
    }
  }

  function buildSyncPayload() {
    const buddy = getBuddy();
    const scores = readAllLocalScores();
    const xpMap = {};
    for (const m of ROSTER) {
      xpMap[m.id] = getXp(m.id);
    }
    let totalScore = 0;
    let gamesPlayed = 0;
    let topGame = "NONE";
    let topScore = 0;
    for (const gid of GAME_IDS) {
      const v = scores[gid] || 0;
      totalScore += v;
      if (v > 0) {
        gamesPlayed++;
        if (v > topScore) {
          topScore = v;
          topGame = gid.toUpperCase();
        }
      }
    }
    const streak = readStreakData();
    return {
      activeBuddy: buddy,
      buddyLevel: getLevel(buddy),
      coins: getCoins(),
      unlocked: getUnlocked(),
      xpMap,
      scores,
      totalScore,
      gamesPlayed,
      topGame,
      topScore,
      streakCount: streak.count,
      bestStreak: streak.best,
      lastStreakDate: streak.lastDate
    };
  }

  function syncCloud(immediate = false) {
    try {
      window.DHOL_AUTH?.scheduleSync?.(buildSyncPayload, immediate);
    } catch {}
  }

  function mergeCloudProfile(cloud) {
    if (!cloud || typeof cloud !== "object") return;
    const localCoins = getCoins();
    const cloudCoins = Math.max(0, Math.floor(Number(cloud.coins) || 0));
    if (cloudCoins > localCoins) safeSet("dhol_coins", cloudCoins);

    const mergedUnlocked = new Set([...getUnlocked(), ...(Array.isArray(cloud.unlocked) ? cloud.unlocked : [])]);
    setUnlocked([...mergedUnlocked]);

    if (cloud.xpMap && typeof cloud.xpMap === "object") {
      for (const m of ROSTER) {
        const cx = Math.max(0, Math.floor(Number(cloud.xpMap[m.id]) || 0));
        if (cx > getXp(m.id)) safeSet(`dhol_xp_${m.id}`, cx);
      }
    }

    if (cloud.scores && typeof cloud.scores === "object") {
      for (const gid of GAME_IDS) {
        const cs = Math.max(0, Math.floor(Number(cloud.scores[gid]) || 0));
        const ls = Math.max(0, Math.floor(Number(safeGet(`dhol_${gid}`, "0")) || 0));
        if (cs > ls) safeSet(`dhol_${gid}`, cs);
      }
    }

    if (cloud.activeBuddy && VALID_IDS.has(cloud.activeBuddy) && getUnlocked().includes(cloud.activeBuddy)) {
      safeSet("dhol_buddy", cloud.activeBuddy);
      document.documentElement.dataset.buddy = cloud.activeBuddy;
    }

    const ls = readStreakData();
    const csCount = Math.max(0, Math.floor(Number(cloud.streakCount) || 0));
    const csBest = Math.max(csCount, Math.floor(Number(cloud.bestStreak) || 0));
    const csDate = typeof cloud.lastStreakDate === "string" ? cloud.lastStreakDate : "";
    if (csDate >= ls.lastDate && (csCount > ls.count || csBest > ls.best || csDate > ls.lastDate)) {
      safeSet("dhol_daily_streak", JSON.stringify({
        count: Math.max(ls.count, csCount),
        best: Math.max(ls.best, csBest),
        lastDate: csDate || ls.lastDate
      }));
    }

    refreshUiState();
    window.dispatchEvent(new Event("dhol:scores-updated"));
  }

  /* =========================================================
     CREW ROSTER & DASHBOARD SPOTLIGHT RENDERING
     ========================================================= */
  let crewRenderLoops = [];

  function stopCrewLoops() {
    crewRenderLoops.forEach((id) => cancelAnimationFrame(id));
    crewRenderLoops = [];
  }

  function renderHeroAndLibraryBuddy() {
    const active = getBuddy();
    const meta = getBuddyMeta(active);
    const lv = getLevel(active);
    const xp = getXp(active);
    const nextFloor = LEVELS[Math.min(4, lv)] || LEVELS[4];
    const xpLabel = lv >= 5 ? "MAX LEVEL" : `${xp}/${nextFloor} XP`;

    const tickerBuddy = document.getElementById("ticker-buddy");
    if (tickerBuddy) tickerBuddy.textContent = `${meta.name} LV.${lv}`;

    const heroTitle = document.getElementById("hero-buddy-title");
    const heroPerk = document.getElementById("hero-buddy-perk");
    if (heroTitle) heroTitle.textContent = `${meta.fullName} · LV.${lv}`;
    if (heroPerk) heroPerk.textContent = `${meta.perk} (${xpLabel})`;

    const libName = document.getElementById("library-buddy-name");
    const libSub = document.getElementById("library-buddy-sub");
    if (libName) libName.textContent = `${meta.fullName} · LV.${lv}`;
    if (libSub) libSub.textContent = meta.perk;
  }

  function renderCrewGrid() {
    const grid = document.getElementById("crew-grid");
    if (!grid) return;

    const active = getBuddy();
    const unlocked = new Set(getUnlocked());
    const coins = getCoins();

    grid.innerHTML = ROSTER.map((m) => {
      const isUnlocked = unlocked.has(m.id);
      const isActive = m.id === active;
      const lv = getLevel(m.id);
      const xp = getXp(m.id);
      const floor = LEVELS[lv - 1] || 0;
      const ceil = LEVELS[lv] || LEVELS[4];
      const pct = lv >= 5 ? 100 : Math.min(100, Math.max(4, Math.round(((xp - floor) / Math.max(1, ceil - floor)) * 100)));

      return `
        <article class="crew-card ${isActive ? "active" : ""} ${!isUnlocked ? "locked" : ""}" data-buddy-card="${m.id}">
          <div class="crew-stage">
            <span class="crew-lv">LV.${lv}</span>
            <canvas class="crew-canvas" data-crew-canvas="${m.id}" width="96" height="96"></canvas>
          </div>
          <div>
            <h3 class="crew-name">${m.name}</h3>
            <div class="crew-role">${m.role}</div>
          </div>
          <p class="crew-perk">${m.perk}</p>
          <div class="crew-xp-bar" title="${lv >= 5 ? "MAX LEVEL" : `${xp}/${ceil} XP`}">
            <div class="crew-xp-fill" style="width:${pct}%;background:${m.primary}"></div>
          </div>
          <div class="crew-actions">
            ${isUnlocked
              ? `<button class="px-btn ${isActive ? "primary" : ""}" type="button" data-action="select" data-id="${m.id}">${isActive ? "ACTIVE" : "SELECT"}</button>
                 <button class="px-btn gold" type="button" data-action="feed" data-id="${m.id}" ${lv >= 5 || coins < 25 ? "disabled" : ""}>${lv >= 5 ? "MAX" : "+XP (25)"}</button>`
              : `<button class="px-btn gold" type="button" data-action="unlock" data-id="${m.id}" ${coins < m.price ? "disabled" : ""}>UNLOCK ${m.price} 🪙</button>`
            }
          </div>
        </article>
      `;
    }).join("");

    grid.querySelectorAll("button[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        if (action === "select") {
          setBuddy(id);
        } else if (action === "unlock") {
          const meta = getBuddyMeta(id);
          if (getCoins() >= meta.price) {
            addCoins(-meta.price);
            setUnlocked([...getUnlocked(), id]);
            setBuddy(id);
            window.DHOL_SFX?.play?.("powerup");
            syncCloud(true);
          }
        } else if (action === "feed") {
          if (getCoins() >= 25 && getLevel(id) < 5) {
            addCoins(-25);
            addXp(id, 100);
            window.DHOL_SFX?.play?.("coin");
            syncCloud(true);
          }
        }
      });
    });
  }

  function startCanvasAnimations() {
    stopCrewLoops();
    const heroCanvas = document.getElementById("hero-buddy-canvas");
    const libCanvas = document.getElementById("library-buddy-canvas");
    const cardCanvases = Array.from(document.querySelectorAll("canvas[data-crew-canvas]"));

    if (!heroCanvas && !libCanvas && !cardCanvases.length) return;

    const frame = (now) => {
      const active = getBuddy();
      const activeMeta = getBuddyMeta(active);
      const activeLv = getLevel(active);

      if (heroCanvas) {
        const hctx = heroCanvas.getContext("2d");
        hctx.clearRect(0, 0, heroCanvas.width, heroCanvas.height);
        drawEvolutionFx(hctx, 86, 86, activeLv, activeMeta.primary, now, 54, active);
        drawMascotSprite(hctx, active, activeLv, 86, 88, 96, now, { bobAmp: 3, shadow: true });
      }

      if (libCanvas) {
        const lctx = libCanvas.getContext("2d");
        lctx.clearRect(0, 0, libCanvas.width, libCanvas.height);
        drawMascotSprite(lctx, active, activeLv, 24, 25, 30, now, { bobAmp: 1 });
      }

      for (const c of cardCanvases) {
        const id = c.dataset.crewCanvas;
        const meta = getBuddyMeta(id);
        const lv = getLevel(id);
        const cctx = c.getContext("2d");
        cctx.clearRect(0, 0, c.width, c.height);
        drawEvolutionFx(cctx, 48, 48, lv, meta.primary, now, 30, id);
        drawMascotSprite(cctx, id, lv, 48, 50, 50, now, { bobAmp: 2, shadow: true });
      }

      crewRenderLoops = [requestAnimationFrame(frame)];
    };

    crewRenderLoops = [requestAnimationFrame(frame)];
  }

  function refreshUiState() {
    const coins = getCoins();
    const coinBalance = document.getElementById("coin-balance");
    const crewCoins = document.getElementById("crew-coins");
    if (coinBalance) coinBalance.textContent = coins.toLocaleString("en-US");
    if (crewCoins) crewCoins.textContent = coins.toLocaleString("en-US");

    document.documentElement.dataset.buddy = getBuddy();
    syncThemeButton();
    renderHeroAndLibraryBuddy();
    renderCrewGrid();
    startCanvasAnimations();

    const feedBtn = document.getElementById("hero-buddy-feed");
    if (feedBtn) {
      const b = getBuddy();
      const lv = getLevel(b);
      feedBtn.disabled = lv >= 5 || coins < 25;
      feedBtn.textContent = lv >= 5 ? "MAX LEVEL" : "+100 XP (25 🪙)";
    }
  }

  /* =========================================================
     MODAL & MABAR REAL-TIME MULTIPLAYER SYSTEM
     ========================================================= */
  let currentMabarRoomCode = "";
  try {
    currentMabarRoomCode = sessionStorage.getItem("dhol_mabar_room") || "";
  } catch {}
  let modalRoomUnsub = null;
  let openRoomsUnsub = null;
  let barRoomUnsub = null;
  let mabarTimerInterval = null;
  let lastMabarState = { room: null, players: [] };

  function escapeHtml(v) {
    return String(v || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function setActiveRoomCode(code) {
    currentMabarRoomCode = code ? String(code).trim().toUpperCase() : "";
    try {
      if (currentMabarRoomCode) sessionStorage.setItem("dhol_mabar_room", currentMabarRoomCode);
      else sessionStorage.removeItem("dhol_mabar_room");
    } catch {}
    syncMabarButtons();
    mountGameMabarBar();
  }

  function syncMabarButtons() {
    const active = Boolean(currentMabarRoomCode);
    ["mabar-toggle", "hero-mabar-btn", "gs-title-mabar"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle("active", active);
      el.textContent = active ? `⚔ ${currentMabarRoomCode}` : "⚔ MABAR";
    });
  }

  function closeModal() {
    const bd = document.getElementById("dhol-modal-backdrop");
    if (bd) {
      bd.hidden = true;
      bd.innerHTML = "";
    }
    if (modalRoomUnsub) {
      modalRoomUnsub();
      modalRoomUnsub = null;
    }
    if (openRoomsUnsub) {
      openRoomsUnsub();
      openRoomsUnsub = null;
    }
  }

  function getActiveGameFromUrl() {
    const p = new URLSearchParams(window.location.search);
    const g = p.get("game");
    if (g && GAME_TITLES[g]) return g;
    if (window.location.pathname.includes("starshield")) return "starshield";
    return "neon";
  }

  function openMabarModal() {
    const bd = document.getElementById("dhol-modal-backdrop");
    if (!bd) return;

    const auth = window.DHOL_AUTH;
    const user = auth?.getUser?.();

    bd.hidden = false;
    bd.innerHTML = `
      <div class="dhol-modal-card" role="dialog" aria-modal="true" aria-label="Live Mabar Multiplayer">
        <div class="dhol-modal-head">
          <h3>⚔ LIVE MABAR ROOMS</h3>
          <button class="dhol-modal-close" id="mabar-close-btn" type="button">✕ CLOSE</button>
        </div>
        <div id="mabar-modal-body"></div>
      </div>
    `;

    document.getElementById("mabar-close-btn").onclick = closeModal;
    bd.onclick = (e) => { if (e.target === bd) closeModal(); };

    const body = document.getElementById("mabar-modal-body");
    if (!user || !user.emailVerified) {
      body.innerHTML = `
        <div class="mabar-box">
          <p style="margin:0;font-size:11px">Sign in with Google to create or join live 4-player Mabar arcade matches with real-time scoreboards.</p>
          <div class="mabar-row">
            <button class="button primary" id="mabar-login-btn" type="button">LOGIN WITH GOOGLE</button>
          </div>
          <p id="mabar-err" style="margin:0;color:var(--pink);font-size:10px"></p>
        </div>
      `;
      document.getElementById("mabar-login-btn").onclick = async () => {
        const res = await auth?.signIn?.();
        if (res?.ok) openMabarModal();
        else if (res?.error) document.getElementById("mabar-err").textContent = res.error;
      };
      return;
    }

    if (currentMabarRoomCode) {
      renderMabarRoomView(body, currentMabarRoomCode);
    } else {
      renderMabarLobbyView(body);
    }
  }

  function renderMabarLobbyView(body) {
    const auth = window.DHOL_AUTH;
    const defaultGame = getActiveGameFromUrl();
    const buddy = getBuddy();
    const lv = getLevel(buddy);

    body.innerHTML = `
      <div class="mabar-grid">
        <div class="mabar-box">
          <strong style="font-size:11px;color:var(--accent)">CREATE MATCH ROOM</strong>
          <div class="mabar-row">
            <select class="mabar-select" id="mb-game" style="flex:1">
              ${GAME_IDS.map((id) => `<option value="${id}" ${id === defaultGame ? "selected" : ""}>${GAME_TITLES[id]}</option>`).join("")}
            </select>
            <select class="mabar-select" id="mb-dur">
              <option value="60">60 SEC</option>
              <option value="90" selected>90 SEC</option>
              <option value="120">120 SEC</option>
              <option value="180">180 SEC</option>
            </select>
          </div>
          <div class="mabar-row">
            <label style="font-size:10px;display:inline-flex;align-items:center;gap:6px">
              <input type="checkbox" id="mb-public" checked> Public Lobby
            </label>
            <button class="button primary" id="mb-create-btn" type="button" style="margin-left:auto">CREATE ROOM</button>
          </div>
        </div>

        <div class="mabar-box">
          <strong style="font-size:11px;color:var(--yellow)">JOIN BY ROOM CODE</strong>
          <div class="mabar-row">
            <input class="mabar-input" id="mb-join-code" maxlength="6" placeholder="6-CHAR CODE" style="flex:1;text-transform:uppercase">
            <button class="px-btn primary" id="mb-join-btn" type="button">JOIN ROOM</button>
          </div>
          <p id="mb-lobby-err" style="margin:0;color:var(--pink);font-size:10px"></p>
        </div>

        <div class="mabar-box">
          <strong style="font-size:11px;color:var(--lime)">OPEN PUBLIC ROOMS</strong>
          <div id="mb-open-list" style="display:flex;flex-direction:column;gap:6px;font-size:10px;color:var(--muted)">Loading open rooms...</div>
        </div>
      </div>
    `;

    const errEl = document.getElementById("mb-lobby-err");
    document.getElementById("mb-create-btn").onclick = async () => {
      const gameId = document.getElementById("mb-game").value;
      const durationSec = Number(document.getElementById("mb-dur").value) || 90;
      const isPublic = document.getElementById("mb-public").checked;
      errEl.textContent = "";
      try {
        const res = await auth.createMabarRoom({
          gameId,
          gameTitle: GAME_TITLES[gameId] || gameId.toUpperCase(),
          durationSec,
          isPublic,
          activeBuddy: buddy,
          buddyLevel: lv
        });
        setActiveRoomCode(res.roomId);
        renderMabarRoomView(body, res.roomId);
      } catch (e) {
        errEl.textContent = e.message || "Could not create room.";
      }
    };

    document.getElementById("mb-join-btn").onclick = async () => {
      const code = document.getElementById("mb-join-code").value;
      errEl.textContent = "";
      try {
        const res = await auth.joinMabarRoom(code, { activeBuddy: buddy, buddyLevel: lv });
        setActiveRoomCode(res.roomId);
        renderMabarRoomView(body, res.roomId);
      } catch (e) {
        errEl.textContent = e.message || "Could not join room.";
      }
    };

    if (openRoomsUnsub) openRoomsUnsub();
    openRoomsUnsub = auth.subscribeOpenMabarRooms(
      (rooms) => {
        const listEl = document.getElementById("mb-open-list");
        if (!listEl) return;
        if (!rooms.length) {
          listEl.innerHTML = `<span style="color:var(--muted)">No open rooms right now. Create one above!</span>`;
          return;
        }
        listEl.innerHTML = rooms.map((r) => `
          <div class="mabar-room-item">
            <div>
              <strong style="color:var(--yellow)">${escapeHtml(r.roomId)}</strong> · ${escapeHtml(r.gameTitle || r.gameId)}
              <div style="color:var(--muted);margin-top:2px">Host: ${escapeHtml(r.hostName)} · ${Number(r.playerCount || 1)}/${Number(r.maxPlayers || 4)} Players</div>
            </div>
            <button class="px-btn" type="button" data-join-open="${escapeHtml(r.roomId)}">JOIN</button>
          </div>
        `).join("");
        listEl.querySelectorAll("[data-join-open]").forEach((b) => {
          b.onclick = async () => {
            try {
              const res = await auth.joinMabarRoom(b.dataset.joinOpen, { activeBuddy: buddy, buddyLevel: lv });
              setActiveRoomCode(res.roomId);
              renderMabarRoomView(body, res.roomId);
            } catch (e) {
              errEl.textContent = e.message || "Failed to join room.";
            }
          };
        });
      },
      () => {}
    );
  }

  function renderMabarRoomView(body, code) {
    const auth = window.DHOL_AUTH;
    const user = auth?.getUser?.();
    if (openRoomsUnsub) {
      openRoomsUnsub();
      openRoomsUnsub = null;
    }
    if (modalRoomUnsub) modalRoomUnsub();

    body.innerHTML = `<div class="mabar-box"><span style="font-size:11px;color:var(--muted)">Connecting to room ${escapeHtml(code)}...</span></div>`;

    let roomState = null;
    let playersState = [];

    const drawRoom = () => {
      if (!document.getElementById("dhol-modal-backdrop") || document.getElementById("dhol-modal-backdrop").hidden) return;
      if (!roomState) {
        body.innerHTML = `
          <div class="mabar-box">
            <p style="margin:0;font-size:11px">Room <b>${escapeHtml(code)}</b> is no longer active.</p>
            <button class="px-btn" id="mb-back-lobby" type="button">BACK TO LOBBY</button>
          </div>
        `;
        document.getElementById("mb-back-lobby").onclick = () => {
          setActiveRoomCode("");
          renderMabarLobbyView(body);
        };
        return;
      }

      const isHost = user && roomState.hostUid === user.uid;
      const me = playersState.find((p) => p.uid === user?.uid);
      const targetHref = roomState.gameId === "starshield"
        ? "starshield.html"
        : `game.html?game=${encodeURIComponent(roomState.gameId || "neon")}`;

      body.innerHTML = `
        <div class="mabar-grid">
          <div class="mabar-box">
            <div class="mabar-row" style="justify-content:space-between">
              <div>
                <div style="font-size:10px;color:var(--muted)">ROOM CODE</div>
                <strong style="font-family:'Press Start 2P';font-size:16px;color:var(--yellow)">${escapeHtml(roomState.roomId)}</strong>
              </div>
              <div style="text-align:right">
                <div style="font-size:10px;color:var(--accent)">${escapeHtml(roomState.gameTitle)}</div>
                <div style="font-size:10px;color:var(--muted)">STATUS: <b>${escapeHtml(String(roomState.status || "waiting").toUpperCase())}</b> · ${Number(roomState.durationSec || 90)}s</div>
              </div>
            </div>
            <div class="mabar-row">
              ${me && roomState.status === "waiting" ? `<button class="px-btn ${me.ready ? "primary" : ""}" id="mb-ready-btn" type="button">${me.ready ? "✓ READY" : "SET READY"}</button>` : ""}
              ${isHost && roomState.status === "waiting" ? `<button class="button primary" id="mb-start-btn" type="button">START MATCH</button>` : ""}
              <a class="px-btn primary" href="${targetHref}">OPEN GAME →</a>
              <button class="px-btn" id="mb-leave-btn" type="button">LEAVE ROOM</button>
            </div>
            <p id="mb-room-err" style="margin:0;color:var(--pink);font-size:10px"></p>
          </div>

          <div class="mabar-box">
            <strong style="font-size:11px;color:var(--accent)">PLAYERS (${playersState.length}/${Number(roomState.maxPlayers || 4)})</strong>
            ${playersState.map((p, idx) => `
              <div class="mabar-room-item">
                <span>#${idx + 1} <b>${escapeHtml(p.displayName)}</b> · ${escapeHtml(String(p.activeBuddy || "bit").toUpperCase())} LV.${Number(p.buddyLevel || 1)}</span>
                <span style="color:${p.ready ? "var(--lime)" : "var(--yellow)"}">${roomState.status === "waiting" ? (p.ready ? "READY" : "WAITING") : `${Number(p.score || 0).toLocaleString("en-US")} PTS`}</span>
              </div>
            `).join("")}
          </div>
        </div>
      `;

      const errEl = document.getElementById("mb-room-err");
      const readyBtn = document.getElementById("mb-ready-btn");
      if (readyBtn) {
        readyBtn.onclick = async () => {
          try {
            await auth.setMabarReady(code, !me.ready, { activeBuddy: getBuddy(), buddyLevel: getLevel() });
          } catch (e) { errEl.textContent = e.message || "Error updating ready state."; }
        };
      }
      const startBtn = document.getElementById("mb-start-btn");
      if (startBtn) {
        startBtn.onclick = async () => {
          try {
            await auth.startMabarMatch(code);
          } catch (e) { errEl.textContent = e.message || "Could not start match."; }
        };
      }
      const leaveBtn = document.getElementById("mb-leave-btn");
      if (leaveBtn) {
        leaveBtn.onclick = async () => {
          try { await auth.leaveMabarRoom(code); } catch {}
          setActiveRoomCode("");
          renderMabarLobbyView(body);
        };
      }
    };

    modalRoomUnsub = auth.subscribeMabarRoom(
      code,
      (room) => { roomState = room; drawRoom(); },
      (players) => { playersState = players; drawRoom(); },
      () => {}
    );
  }

  function mountGameMabarBar() {
    const mount = document.getElementById("mabar-battle-mount");
    if (!mount) return;
    if (barRoomUnsub) {
      barRoomUnsub();
      barRoomUnsub = null;
    }
    if (mabarTimerInterval) {
      clearInterval(mabarTimerInterval);
      mabarTimerInterval = null;
    }

    const auth = window.DHOL_AUTH;
    if (!currentMabarRoomCode || !auth?.getUser?.()?.emailVerified) {
      mount.innerHTML = "";
      return;
    }

    const renderBar = () => {
      const { room, players } = lastMabarState;
      if (!room) {
        mount.innerHTML = "";
        return;
      }
      const user = auth.getUser();
      const startedMs = room.startedAt?.toMillis?.() || 0;
      const dur = Number(room.durationSec || 90);
      let remain = dur;
      if (room.status === "playing" && startedMs) {
        remain = Math.max(0, Math.ceil((startedMs + dur * 1000 - Date.now()) / 1000));
      } else if (room.status === "finished") {
        remain = 0;
      }

      const leader = players[0];
      const isHost = user && room.hostUid === user.uid;

      mount.innerHTML = `
        <div class="mabar-battle-bar">
          <div class="mabar-bb-left">
            <span class="mabar-bb-code">⚔ ${escapeHtml(room.roomId)}</span>
            <span class="mabar-bb-note">${escapeHtml(room.gameTitle)} · ${escapeHtml(String(room.status || "waiting").toUpperCase())}</span>
            <span class="mabar-bb-timer ${remain <= 15 && room.status === "playing" ? "urgent" : ""}">${remain}s</span>
          </div>
          <div class="mabar-bb-players">
            ${players.map((p, i) => `
              <span class="mabar-bb-chip ${user && p.uid === user.uid ? "is-me" : ""} ${i === 0 ? "is-lead" : ""}">
                <span class="mabar-bb-pos">#${i + 1}</span>
                <span class="mabar-bb-name">${escapeHtml(p.displayName)}</span>
                <span class="mabar-bb-score">${Number(p.score || 0).toLocaleString("en-US")}</span>
              </span>
            `).join("")}
          </div>
          <div class="mabar-bb-actions">
            ${isHost && room.status === "playing" && remain === 0
              ? `<button class="mabar-bb-btn pink" id="mabar-bb-finish" type="button">FINISH</button>`
              : ""}
            <button class="mabar-bb-btn" id="mabar-bb-modal" type="button">ROOM</button>
          </div>
        </div>
      `;

      const finBtn = document.getElementById("mabar-bb-finish");
      if (finBtn && leader) {
        finBtn.onclick = () => {
          auth.finishMabarMatch(room.roomId, {
            winnerUid: leader.uid,
            winnerName: leader.displayName,
            winnerScore: Number(leader.score || 0)
          }).catch(() => {});
        };
      }
      const modalBtn = document.getElementById("mabar-bb-modal");
      if (modalBtn) modalBtn.onclick = openMabarModal;
    };

    barRoomUnsub = auth.subscribeMabarRoom(
      currentMabarRoomCode,
      (room) => { lastMabarState.room = room; renderBar(); },
      (players) => { lastMabarState.players = players; renderBar(); },
      () => {}
    );
    mabarTimerInterval = setInterval(renderBar, 1000);
  }

  /* =========================================================
     IN-GAME SCORE REWARD OBSERVER & AUTH WIRING
     ========================================================= */
  let lastRecordedScores = readAllLocalScores();

  function handleLocalScoreDelta() {
    const cur = readAllLocalScores();
    const buddy = getBuddy();
    const meta = getBuddyMeta(buddy);

    for (const gid of GAME_IDS) {
      if (gid === "starshield") continue; // starshield handles its own grantRunRewards
      const prev = lastRecordedScores[gid] || 0;
      const now = cur[gid] || 0;
      if (now > prev) {
        const diff = now - prev;
        const rawCoins = Math.min(80, Math.max(8, Math.round(diff / 18)));
        const rawXp = Math.min(120, Math.max(12, Math.round(diff / 14)));
        addCoins(Math.round(rawCoins * (meta.coinMult || 1)));
        addXp(buddy, Math.round(rawXp * (meta.xpMult || 1)));
      }
    }
    lastRecordedScores = cur;
    syncCloud(true);

    if (currentMabarRoomCode && lastMabarState.room?.status === "playing") {
      const gid = getActiveGameFromUrl();
      const scoreNow = cur[gid] || 0;
      window.DHOL_AUTH?.syncMabarScore?.(currentMabarRoomCode, scoreNow, false, {
        activeBuddy: buddy,
        buddyLevel: getLevel(buddy)
      }).catch(() => {});
    }
  }

  function syncAuthUi(detail) {
    const user = detail?.user ?? window.DHOL_AUTH?.getUser?.() ?? null;
    const status = detail?.syncStatus ?? window.DHOL_AUTH?.getSyncStatus?.() ?? "idle";
    const btn = document.getElementById("auth-btn");
    const syncLabel = document.getElementById("sync-status-label");

    if (btn) {
      btn.textContent = user ? `${user.displayName.slice(0, 14).toUpperCase()} · OUT` : "LOGIN GOOGLE";
    }
    if (syncLabel) {
      if (!user) syncLabel.textContent = "LOCAL SAVE";
      else if (status === "syncing") syncLabel.textContent = "SYNCING CLOUD...";
      else if (status === "error") syncLabel.textContent = "CLOUD SYNC RETRY";
      else syncLabel.textContent = "CLOUD SAVED";
    }
  }

  let loadedUid = "";
  async function handleAuthChange(detail) {
    syncAuthUi(detail);
    const user = detail?.user ?? window.DHOL_AUTH?.getUser?.() ?? null;
    if (user && loadedUid !== user.uid && window.DHOL_AUTH?.loadUserProfile) {
      loadedUid = user.uid;
      try {
        const cloud = await window.DHOL_AUTH.loadUserProfile(user.uid);
        if (cloud) mergeCloudProfile(cloud);
        syncCloud(true);
      } catch {}
    } else if (!user) {
      loadedUid = "";
    }
    mountGameMabarBar();
  }

  window.addEventListener("dhol:auth-changed", (ev) => {
    void handleAuthChange(ev.detail || {});
  });

  function wireControls() {
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        setTheme(getTheme() === "light" ? "dark" : "light");
        window.DHOL_SFX?.play?.("step");
      });
    }

    const feedBtn = document.getElementById("hero-buddy-feed");
    if (feedBtn) {
      feedBtn.addEventListener("click", () => {
        const b = getBuddy();
        if (getCoins() >= 25 && getLevel(b) < 5) {
          addCoins(-25);
          addXp(b, 100);
          window.DHOL_SFX?.play?.("powerup");
          syncCloud(true);
        }
      });
    }

    ["mabar-toggle", "hero-mabar-btn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", openMabarModal);
    });

    const authBtn = document.getElementById("auth-btn");
    if (authBtn) {
      authBtn.addEventListener("click", async () => {
        const auth = window.DHOL_AUTH;
        if (!auth) return;
        if (auth.getUser()) {
          await auth.signOut();
        } else {
          await auth.signIn();
        }
      });
    }

    const coinsPill = document.getElementById("coins-pill");
    if (coinsPill) {
      coinsPill.addEventListener("click", () => {
        const crewSec = document.getElementById("crew-section");
        if (crewSec) crewSec.scrollIntoView({ behavior: "smooth" });
        else window.location.href = "index.html#crew-section";
      });
    }

    const highEl = document.getElementById("high");
    if (highEl) {
      new MutationObserver(() => {
        handleLocalScoreDelta();
        window.dispatchEvent(new Event("dhol:scores-updated"));
      }).observe(highEl, { childList: true, characterData: true, subtree: true });
    }

    window.addEventListener("dhol:scores-updated", () => {
      lastRecordedScores = readAllLocalScores();
      refreshUiState();
    });

    if (window.DHOL_AUTH) {
      void handleAuthChange({});
    }
  }

  // Expose Public API
  window.DHOL_CREW = Object.freeze({
    ROSTER,
    LEVELS,
    getBuddy,
    setBuddy,
    getBuddyMeta,
    getLevel,
    getXp,
    addXp,
    getCoins,
    addCoins,
    getUnlocked,
    setUnlocked,
    getRoster: () => ROSTER,
    getTheme,
    setTheme,
    getCutoutPath,
    drawPixelRing,
    drawEvolutionFx,
    drawMascotSprite,
    openMabarModal,
    syncCloud,
    buildSyncPayload
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      setTheme(getTheme());
      wireControls();
      syncMabarButtons();
      refreshUiState();
      mountGameMabarBar();
    });
  } else {
    setTheme(getTheme());
    wireControls();
    syncMabarButtons();
    refreshUiState();
    mountGameMabarBar();
  }
})();
