/* DHØL ARCADE — Interactive Crew, Coin Unlock Economy, Evolution (Lv.1->Lv.5) & Passive Buffs */
(() => {
  const BUDDY_KEY = "dhol_buddy";
  const COINS_KEY = "dhol_coins";
  const UNLOCKED_KEY = "dhol_unlocked";
  const SCAN_KEY = "dhol_scanlines";
  const SFX_KEY = "dhol_sfx";
  const XP_PREFIX = "dhol_xp_";
  const DAILY_XP_PREFIX = "dhol_daily_xp_";
  const OWNER_KEY = "dhol_owner_uid";

  const RANK_TIERS = [
    { tier: "ROOKIE", min: 0, color: "#a6a8c0" },
    { tier: "CHALLENGER", min: 1000, color: "#8cf126" },
    { tier: "ACE PILOT", min: 3000, color: "#08d9ff" },
    { tier: "CYBER MASTER", min: 6000, color: "#c084fc" },
    { tier: "GRANDMASTER", min: 10000, color: "#ff218c" },
    { tier: "ARCADE TITAN", min: 16000, color: "#ffd11a" }
  ];

  const LEVELS = [
    { level: 1, xp: 0,    names: { bit: "BABY CHIP",      glow: "BABY WISP",      spark: "TINY SPARK",      rex: "BABY DINO",      nova: "BABY KIT",          void: "VOID HATCHLING" } },
    { level: 2, xp: 500,  names: { bit: "SCORE BOT",      glow: "SPOOKY GHOST",   spark: "ZAP IMP",         rex: "TURBO RAPTOR",   nova: "STAR FOX",          void: "SHADOW DRAKE" } },
    { level: 3, xp: 1800, names: { bit: "CYBER DROID",    glow: "NIGHT BANSHEE",  spark: "TESLA KNIGHT",    rex: "ARMOR SAUR",     nova: "ASTRAL KITSUNE",    void: "ABYSS WYVERN" } },
    { level: 4, xp: 4500, names: { bit: "MECHA GUARDIAN", glow: "DREAD REAPER",   spark: "THUNDER ARCHON",  rex: "KAIJU REX",      nova: "SOLAR NINE-TAIL",   void: "ECLIPSE DRAGON" } },
    { level: 5, xp: 9500, names: { bit: "OMEGA COLOSSUS", glow: "TERROR PHANTOM", spark: "SUPERNOVA STORM", rex: "ATOMIC GOZILLA", nova: "CELESTIAL KITSUNE", void: "COSMIC LEVIATHAN" } }
  ];

  const GAMES = [
    { id: "neon", title: "Neon Invaders", short: "NEON", cat: "arcade", target: 1500, unit: "pts", isNew: false, tip: "Hold FIRE, grab SPREAD/RAPID/SHIELD drops & press SHIFT when Overdrive hits 100%!" },
    { id: "break-void", title: "Break//Void", short: "BREAK//VOID", cat: "arcade", target: 1200, unit: "pts", isNew: true, tip: "Hit the paddle edges for sharp angles & grab MULTI-BALL!" },
    { id: "orbit-core", title: "Orbit//Core", short: "ORBIT//CORE", cat: "arcade", target: 900, unit: "pts", isNew: true, tip: "Dash-parry darts & mines to charge 100% Shockwave Pulse, then hit SHIFT / E!" },
    { id: "runner", title: "Star Runner", short: "STAR RUNNER", cat: "arcade", target: 600, unit: "pts", isNew: true, tip: "Double Jump mid-air, grab Magnet orbs & tap SHIFT for an invincible Air Dash!" },
    { id: "sky", title: "Skybound", short: "SKYBOUND", cat: "arcade", target: 300, unit: "m", isNew: false, tip: "Screen edges wrap around! Grab Stars for x4 combos & Shields for an air-rescue!" },
    { id: "turbo", title: "Turbo Dash", short: "TURBO DASH", cat: "racing", target: 450, unit: "m", isNew: false, tip: "Chain Near-Misses & Boost Orbs, then hit SPACE for manual Turbo Boost!" },
    { id: "snake", title: "Pixel Snake", short: "PIXEL SNAKE", cat: "arcade", target: 800, unit: "pts", isNew: false, tip: "Chain berries for x5 combos, hold SHIFT to boost & grab ❄ Slow-Mo or 🛡 Phase!" },
    { id: "bubble", title: "Bubble Burst", short: "BUBBLE BURST", cat: "puzzle", target: 700, unit: "pts", isNew: true, tip: "Press C/SHIFT to swap orbs, chain combos & unleash ★ Prism and ✸ Bomb shots!" },
    { id: "croak", title: "Croak Hop", short: "CROAK HOP", cat: "adventure", target: 400, unit: "pts", isNew: true, tip: "Watch flashing diving turtles, grab 🛡 Shields & catch Gold Flies for x4 streaks!" },
    { id: "color", title: "Color Swap", short: "COLOR SWAP", cat: "puzzle", target: 1200, unit: "pts", isNew: false, tip: "Match 4+ tiles for +2 bonus moves & chain x3+ cascades!" },
    { id: "forest", title: "Mystic Forest", short: "MYSTIC FOREST", cat: "adventure", target: 900, unit: "pts", isNew: false, tip: "Chain gems fast for x4 combos & tap SPACE to Blink Dash over wisps and thorns!" }
  ];

  const GAME_MAP = Object.fromEntries(GAMES.map(g => [g.id, g]));

  const CREW = {
    bit: {
      id: "bit",
      name: "BIT",
      role: "01 · SCOREKEEPER",
      cost: 0,
      buffTitle: "BUFF: LIVE SCORE TICKER",
      buffDesc: "Pins a live scrolling high-score ticker below the header.",
      sfx: "coin"
    },
    glow: {
      id: "glow",
      name: "GLOW",
      role: "02 · LAB PHANTOM",
      cost: 150,
      buffTitle: "BUFF: MYSTERY SPOTLIGHT",
      buffDesc: "Highlights new & untried games across the arcade.",
      sfx: "pop"
    },
    spark: {
      id: "spark",
      name: "SPARK",
      role: "03 · POWER CORE",
      cost: 300,
      buffTitle: "BUFF: CARD OVERCHARGE",
      buffDesc: "Charges game cards with power-up FX when hovered.",
      sfx: "powerup"
    },
    rex: {
      id: "rex",
      name: "REX",
      role: "04 · TURBO RACER",
      cost: 500,
      buffTitle: "BUFF: TURBO SCROLL 1.7x",
      buffDesc: "Boosts page scroll speed & background motion pace.",
      sfx: "dash"
    },
    nova: {
      id: "nova",
      name: "NOVA",
      role: "05 · STAR FOX",
      cost: 800,
      buffTitle: "BUFF: COIN MINT +35%",
      buffDesc: "Mints +35% bonus Coins from gameplay & records.",
      sfx: "coin"
    },
    void: {
      id: "void",
      name: "VOID",
      role: "06 · ABYSSAL WYRM",
      cost: 1400,
      buffTitle: "BUFF: HYPER XP +40%",
      buffDesc: "Accelerates mascot evolution XP by +40% every run.",
      sfx: "victory"
    }
  };

  const CREW_ORDER = ["bit", "glow", "spark", "rex", "nova", "void"];
  let libraryObserver = null;
  let turboWheelBound = false;
  let sparkHoverBound = false;
  let lastSparkTime = 0;
  let hydratedUid = null;
  let suppressHighReward = false;
  let latestLeaderboard = [];
  let leaderboardUnsub = null;
  let activeModalKind = null;
  let lastAuthError = "";
  let isLoggingIn = false;
  let devCloudSyncEnabled = false;
  const MABAR_ROOM_KEY = "dhol_mabar_room";
  const MABAR_REWARD_PREFIX = "dhol_mabar_reward_";
  let activeMabarRoomId = "";
  let mabarRoomData = null;
  let mabarPlayers = [];
  let mabarOpenRooms = [];
  let mabarRoomUnsub = null;
  let mabarOpenUnsub = null;
  let mabarError = "";
  let mabarBusy = false;
  let mabarCopied = false;
  let mabarBestScore = 0;
  let mabarLastSyncedScore = -1;
  let mabarLastSyncAt = 0;
  let mabarSyncTimer = null;
  let mabarTickTimer = null;
  let mabarAutoJoinTarget = "";
  let mabarFinishedPopupShown = "";

  function escHtml(val) {
    return String(val ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function safeAvatarUrl(url) {
    const raw = String(url || "").trim();
    return /^https?:\/\//i.test(raw) ? raw : "";
  }

  function getRankInfo(totalScore) {
    if (window.DHOL_AUTH?.getRankInfo) {
      return window.DHOL_AUTH.getRankInfo(totalScore);
    }
    const score = Math.max(0, Math.floor(Number(totalScore) || 0));
    let cur = RANK_TIERS[0];
    let next = RANK_TIERS[1];
    for (let i = 0; i < RANK_TIERS.length; i++) {
      if (score >= RANK_TIERS[i].min) {
        cur = RANK_TIERS[i];
        next = RANK_TIERS[i + 1] || null;
      }
    }
    const pct = next
      ? Math.max(0, Math.min(100, Math.round(((score - cur.min) / (next.min - cur.min)) * 100)))
      : 100;
    return {
      tier: cur.tier,
      color: cur.color,
      min: cur.min,
      nextTier: next ? next.tier : null,
      nextMin: next ? next.min : cur.min,
      pct
    };
  }

  function waitForAuth(timeoutMs = 5000) {
    if (window.DHOL_AUTH) return Promise.resolve(window.DHOL_AUTH);
    return new Promise(resolve => {
      const started = Date.now();
      const onChanged = () => {
        if (window.DHOL_AUTH) {
          window.removeEventListener("dhol:auth-changed", onChanged);
          clearInterval(timer);
          resolve(window.DHOL_AUTH);
        }
      };
      window.addEventListener("dhol:auth-changed", onChanged);
      const timer = setInterval(() => {
        if (window.DHOL_AUTH || Date.now() - started >= timeoutMs) {
          window.removeEventListener("dhol:auth-changed", onChanged);
          clearInterval(timer);
          resolve(window.DHOL_AUTH || null);
        }
      }, 80);
    });
  }

  function triggerCloudSync(immediate = false) {
    window.DHOL_AUTH?.scheduleSync?.(collectLocalState, immediate);
  }

  function readScore(id) {
    try { return Number(localStorage.getItem(`dhol_${id}`)) || 0; } catch { return 0; }
  }

  /* =========================================================
     COIN & UNLOCK SYSTEM
     ========================================================= */
  function getCoins() {
    try {
      const raw = localStorage.getItem(COINS_KEY);
      if (raw === null) {
        // Seed modest starter coins if player already played games before update
        let playedBonus = 0;
        for (const g of GAMES) {
          if (readScore(g.id) > 0) playedBonus += 25;
        }
        localStorage.setItem(COINS_KEY, String(playedBonus));
        return playedBonus;
      }
      return Math.max(0, Math.floor(Number(raw) || 0));
    } catch {
      return 0;
    }
  }

  function setCoins(val, skipSync = false) {
    const next = Math.max(0, Math.floor(val));
    try { localStorage.setItem(COINS_KEY, String(next)); } catch {}
    syncCoinDisplays(next);
    if (!skipSync) triggerCloudSync(false);
    return next;
  }

  function addCoins(amount) {
    const gain = Math.max(0, Math.floor(amount));
    if (!gain) return getCoins();
    return setCoins(getCoins() + gain);
  }

  function spendCoins(amount) {
    const cost = Math.max(0, Math.floor(amount));
    const cur = getCoins();
    if (cur < cost) return false;
    setCoins(cur - cost);
    return true;
  }

  function getUnlocked() {
    try {
      const raw = localStorage.getItem(UNLOCKED_KEY);
      if (!raw) {
        const init = ["bit"];
        localStorage.setItem(UNLOCKED_KEY, JSON.stringify(init));
        return init;
      }
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed.filter(id => CREW[id]) : ["bit"];
      if (!list.includes("bit")) list.unshift("bit");
      return [...new Set(list)];
    } catch {
      return ["bit"];
    }
  }

  function isUnlocked(id) {
    if (id === "bit") return true;
    return getUnlocked().includes(id);
  }

  function unlockBuddy(id) {
    if (!CREW[id]) return { ok: false, reason: "invalid" };
    if (isUnlocked(id)) return { ok: true, already: true, coins: getCoins() };
    const cost = CREW[id].cost || 0;
    if (!spendCoins(cost)) {
      return { ok: false, reason: "insufficient", needed: cost - getCoins(), cost };
    }
    const list = getUnlocked();
    list.push(id);
    try { localStorage.setItem(UNLOCKED_KEY, JSON.stringify([...new Set(list)])); } catch {}
    setBuddy(id, true);
    triggerCloudSync(true);
    window.DHOL_SFX?.play("victory");
    return { ok: true, cost, coins: getCoins() };
  }

  function syncCoinDisplays(val = getCoins()) {
    const numStr = val.toLocaleString("en-US");
    const crewEl = document.getElementById("crew-coins");
    if (crewEl) crewEl.textContent = numStr;
    const headerVal = document.querySelector("#header-coin-wallet b");
    if (headerVal) headerVal.textContent = numStr;
    const libCoins = document.getElementById("lib-coins");
    if (libCoins) libCoins.textContent = numStr;
    const cabCoins = document.getElementById("cab-coins");
    if (cabCoins) cabCoins.textContent = numStr;
  }

  function renderHeaderCoins() {
    const header = document.querySelector(".header");
    if (!header) return;
    let wallet = document.getElementById("header-coin-wallet");
    if (!wallet) {
      wallet = document.createElement("a");
      wallet.id = "header-coin-wallet";
      wallet.className = "coin-wallet";
      wallet.href = "index.html#crew";
      wallet.title = "Your Arcade Coins — unlock new mascots in Meet the Crew!";
      const themeBtn = header.querySelector(".theme-toggle");
      if (themeBtn) themeBtn.insertAdjacentElement("beforebegin", wallet);
      else header.appendChild(wallet);
    }
    wallet.innerHTML = `🪙 <b>${getCoins().toLocaleString("en-US")}</b>`;
  }

  function getBuddy() {
    try {
      const b = localStorage.getItem(BUDDY_KEY);
      if (CREW[b] && isUnlocked(b)) return b;
      return "bit";
    } catch {
      return "bit";
    }
  }

  function setBuddy(id, skipSync = false) {
    if (!CREW[id] || !isUnlocked(id)) return false;
    try { localStorage.setItem(BUDDY_KEY, id); } catch {}
    applyPassiveBuff(id);
    if (!skipSync) triggerCloudSync(false);
    return true;
  }

  function getXp(id = getBuddy()) {
    const key = CREW[id] ? id : "bit";
    try { return Math.max(0, Math.floor(Number(localStorage.getItem(XP_PREFIX + key)) || 0)); } catch { return 0; }
  }

  function getLevelInfo(id = getBuddy()) {
    const key = CREW[id] ? id : "bit";
    const xp = getXp(key);
    let tier = LEVELS[0];
    let nextTier = LEVELS[1];
    for (let i = 0; i < LEVELS.length; i++) {
      if (xp >= LEVELS[i].xp) {
        tier = LEVELS[i];
        nextTier = LEVELS[i + 1] || null;
      }
    }
    const isMax = !nextTier;
    const span = isMax ? 1 : (nextTier.xp - tier.xp);
    const inTier = isMax ? 1 : (xp - tier.xp);
    const progressPct = isMax ? 100 : Math.max(0, Math.min(100, Math.round((inTier / span) * 100)));
    return {
      level: tier.level,
      stageName: tier.names[key],
      xp,
      nextXp: nextTier ? nextTier.xp : tier.xp,
      progressPct,
      isMax
    };
  }

  function getLevel(id = getBuddy()) {
    return getLevelInfo(id).level;
  }

  function addXp(id, amount) {
    const key = CREW[id] ? id : getBuddy();
    const mult = key === "void" ? 1.4 : 1;
    const gain = Math.max(0, Math.floor(amount * mult));
    if (!gain) return { leveledUp: false, actualGain: 0, info: getLevelInfo(key) };
    const before = getLevel(key);
    const nextXp = getXp(key) + gain;
    try { localStorage.setItem(XP_PREFIX + key, String(nextXp)); } catch {}
    const info = getLevelInfo(key);
    triggerCloudSync(info.level > before);
    return { leveledUp: info.level > before, prevLevel: before, actualGain: gain, info };
  }

  function isScanlinesOn() {
    try { return localStorage.getItem(SCAN_KEY) !== "off"; } catch { return true; }
  }

  function setScanlines(on) {
    document.documentElement.dataset.scanlines = on ? "on" : "off";
    try { localStorage.setItem(SCAN_KEY, on ? "on" : "off"); } catch {}
  }

  function isSfxOn() {
    if (window.DHOL_SFX) return !window.DHOL_SFX.isMuted();
    try { return localStorage.getItem(SFX_KEY) !== "off"; } catch { return true; }
  }

  function toggleSfxGlobal() {
    if (window.DHOL_SFX) {
      window.DHOL_SFX.toggle();
      return;
    }
    const next = !isSfxOn();
    try { localStorage.setItem(SFX_KEY, next ? "on" : "off"); } catch {}
  }

  function playMascotSfx(id) {
    window.DHOL_SFX?.play(CREW[id]?.sfx || "coin");
  }

  function getStats() {
    let played = 0;
    let total = 0;
    let bestGame = null;
    const unplayed = [];

    for (const g of GAMES) {
      const sc = readScore(g.id);
      if (sc > 0) {
        played++;
        total += sc;
        if (!bestGame || sc > bestGame.score) {
          bestGame = { ...g, score: sc };
        }
      } else {
        unplayed.push(g);
      }
    }
    return { played, total, bestGame, unplayed };
  }

  function getDailyChallenge() {
    const d = new Date();
    const seed = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    const game = GAMES[hash % GAMES.length];
    const current = readScore(game.id);
    return {
      seed,
      game,
      current,
      target: game.target,
      done: current >= game.target
    };
  }

  function pickSurpriseGame(excludeId = null) {
    const { unplayed } = getStats();
    const pool = (unplayed.length ? unplayed : GAMES).filter(g => g.id !== excludeId);
    const list = pool.length ? pool : GAMES;
    return list[Math.floor(Math.random() * list.length)];
  }

  function pickActionGame(excludeId = null) {
    const pool = GAMES.filter(g => (g.cat === "arcade" || g.cat === "racing") && g.id !== excludeId);
    return pool[Math.floor(Math.random() * pool.length)] || GAMES[0];
  }

  function mascotHtml(id, level = getLevel(id)) {
    const lv = Math.max(1, Math.min(5, level));
    if (id === "glow") {
      return `<div class="mascot glow lv-${lv}">
        <span class="m-aura"></span>
        <span class="m-shroud"><i></i><i></i></span>
        <span class="m-wisp l"></span><span class="m-wisp r"></span>
        <span class="m-ghost-horns"><i></i><i></i></span>
        <span class="m-head"><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-mouth"><i></i><i></i><i></i></i></span>
        <span class="m-claws"><i></i><i></i></span>
        <span class="m-skirt"><i></i><i></i><i></i><i></i></span>
        <span class="m-tail"></span>
      </div>`;
    }
    if (id === "spark") {
      return `<div class="mascot spark lv-${lv}">
        <span class="m-aura"></span>
        <span class="m-volt-wings"><i></i><i></i></span>
        <span class="m-bolt l"></span><span class="m-bolt c"></span><span class="m-bolt r"></span>
        <span class="m-coils"><i></i><i></i></span>
        <span class="m-head"><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-mouth"></i></span>
        <span class="m-arms"><i></i><i></i></span>
        <span class="m-body"><i class="m-core">⚡</i></span>
      </div>`;
    }
    if (id === "rex") {
      return `<div class="mascot rex lv-${lv}">
        <span class="m-aura"></span>
        <span class="m-dorsal"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="m-head"><span class="m-goggles"></span><i class="m-brow"></i><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-snout"><i></i><i></i></i><i class="m-breath"></i></span>
        <span class="m-arms"><i></i><i></i></span>
        <span class="m-body"><i class="m-scarf"></i><i class="m-ribs"></i></span>
        <span class="m-tail"><i></i><i></i></span>
      </div>`;
    }
    if (id === "nova") {
      return `<div class="mascot nova lv-${lv}">
        <span class="m-aura"></span>
        <span class="m-tails"><i></i><i></i><i></i><i></i><i></i></span>
        <span class="m-halo"></span>
        <span class="m-ear l"></span><span class="m-ear r"></span>
        <span class="m-head"><i class="m-crest">✦</i><span class="m-visor"><i class="m-eye l"></i><i class="m-eye r"></i></span></span>
        <span class="m-arms"><i></i><i></i></span>
        <span class="m-body"><i class="m-star">✦</i></span>
      </div>`;
    }
    if (id === "void") {
      return `<div class="mascot void lv-${lv}">
        <span class="m-aura"></span>
        <span class="m-dragon-wings"><i></i><i></i></span>
        <span class="m-horn l"></span><span class="m-horn r"></span>
        <span class="m-subhorn l"></span><span class="m-subhorn r"></span>
        <span class="m-head"><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-fangs"></i></span>
        <span class="m-arms"><i></i><i></i></span>
        <span class="m-body"><i class="m-core">◆</i></span>
        <span class="m-tail"><i></i></span>
      </div>`;
    }
    return `<div class="mascot bit lv-${lv}">
      <span class="m-aura"></span>
      <span class="m-thrusters"><i></i><i></i></span>
      <span class="m-vcrest"><i></i><i></i></span>
      <span class="m-antenna"><i></i><i></i></span>
      <span class="m-ear l"></span><span class="m-ear r"></span>
      <span class="m-cannons"><i></i><i></i></span>
      <span class="m-head"><span class="m-visor"><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-mouth"></i></span></span>
      <span class="m-arms"><i></i><i></i></span>
      <span class="m-body"><i class="m-badge"></i></span>
    </div>`;
  }

  /* =========================================================
     CANVAS EVOLUTION HELPER (Mascot-specific Lv.1->Lv.5 FX)
     ========================================================= */
  function drawEvolutionFx(ctx, x, y, level, color = "#08d9ff", t = 0, radius = 16, buddyId = null) {
    if (!ctx || level <= 1) return;
    const buddy = CREW[buddyId] ? buddyId : getBuddy();
    const sec = t / 1000;
    ctx.save();
    ctx.translate(x, y);

    if (buddy === "glow") {
      // GLOW: Spirit wisps -> shadow cloak tendrils -> terrifying reaper scythes & dread phantom skull ring
      const orbCount = level >= 5 ? 5 : level >= 3 ? 3 : 2;
      for (let i = 0; i < orbCount; i++) {
        const ang = sec * (level >= 4 ? -2.3 : 1.7) + (i * Math.PI * 2) / orbCount;
        const r = radius + (level - 1) * 3.2;
        const ox = Math.cos(ang) * r;
        const oy = Math.sin(ang) * (r * 0.72);
        ctx.fillStyle = i % 2 === 0 ? "#ff218c" : "#08d9ff";
        ctx.globalAlpha = level >= 4 ? 0.85 : 0.65;
        ctx.beginPath();
        ctx.arc(ox, oy, level >= 5 ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (level >= 4) {
        const sweep = Math.sin(sec * 5) * 3;
        ctx.fillStyle = level >= 5 ? "#7a0948" : "#b7127d";
        ctx.globalAlpha = level >= 5 ? 0.68 : 0.45;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.5, -2);
        ctx.lineTo(-radius * 1.55, -radius * 0.9 + sweep);
        ctx.lineTo(-radius * 1.15, radius * 0.65);
        ctx.lineTo(-radius * 1.45, radius * 0.95);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(radius * 0.5, -2);
        ctx.lineTo(radius * 1.55, -radius * 0.9 + sweep);
        ctx.lineTo(radius * 1.15, radius * 0.65);
        ctx.lineTo(radius * 1.45, radius * 0.95);
        ctx.closePath();
        ctx.fill();
      }
      if (level >= 5) {
        ctx.strokeStyle = "#ff218c";
        ctx.globalAlpha = 0.75;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, radius + 12, sec * 1.5, sec * 1.5 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Spectral horns above head
        ctx.fillStyle = "#ff218c";
        ctx.beginPath();
        ctx.moveTo(-8, -radius - 2); ctx.lineTo(-13, -radius - 12); ctx.lineTo(-3, -radius - 4);
        ctx.moveTo(8, -radius - 2); ctx.lineTo(13, -radius - 12); ctx.lineTo(3, -radius - 4);
        ctx.fill();
      }
    } else if (buddy === "rex") {
      // REX: Turbo raptor stripes -> blazing kaiju dorsal spines -> Atomic Gozilla nuclear charge
      const spineCount = level >= 5 ? 5 : level >= 4 ? 4 : level >= 3 ? 3 : 2;
      ctx.fillStyle = level >= 5 ? "#08d9ff" : "#ff9e18";
      ctx.globalAlpha = level >= 4 ? 0.85 : 0.6;
      for (let i = 0; i < spineCount; i++) {
        const sy = -radius * 0.6 + i * ((radius * 1.2) / Math.max(1, spineCount - 1));
        const sx = -radius * 0.78 - (i === 1 || i === 2 ? 4 : 0);
        ctx.beginPath();
        ctx.moveTo(sx + 6, sy - 4);
        ctx.lineTo(sx - (level >= 5 ? 9 : 6), sy);
        ctx.lineTo(sx + 6, sy + 4);
        ctx.closePath();
        ctx.fill();
      }
      if (level >= 4) {
        ctx.strokeStyle = level >= 5 ? "#08d9ff" : "#ff9e18";
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = level >= 5 ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 7 + Math.sin(sec * 8) * 1.8, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (level >= 5) {
        // Atomic Godzilla dorsal crown glow
        ctx.fillStyle = "#08d9ff";
        ctx.globalAlpha = 0.9;
        const pulse = 3 + Math.sin(sec * 10) * 1.5;
        ctx.beginPath();
        ctx.moveTo(-6, -radius - 1); ctx.lineTo(-4, -radius - 8 - pulse); ctx.lineTo(-1, -radius - 2);
        ctx.lineTo(0, -radius - 11 - pulse); ctx.lineTo(2, -radius - 2);
        ctx.lineTo(5, -radius - 8 - pulse); ctx.lineTo(7, -radius - 1);
        ctx.fill();
      }
    } else if (buddy === "spark") {
      // SPARK: Crackling lightning bolts -> tesla coils -> supernova storm
      ctx.strokeStyle = level >= 4 ? "#ffd11a" : "#8cf126";
      ctx.lineWidth = level >= 5 ? 2.4 : 1.6;
      ctx.globalAlpha = 0.85;
      const bolts = level >= 5 ? 4 : level >= 3 ? 2 : 1;
      for (let i = 0; i < bolts; i++) {
        const a = sec * 4 + (i * Math.PI * 2) / bolts;
        const rx = Math.cos(a) * (radius + 6);
        const ry = Math.sin(a) * (radius + 6);
        ctx.beginPath();
        ctx.moveTo(rx * 0.65, ry * 0.65);
        ctx.lineTo(rx * 0.9 + Math.sin(sec * 20 + i) * 4, ry * 0.9);
        ctx.lineTo(rx * 1.25, ry * 1.25);
        ctx.stroke();
      }
      if (level >= 4) {
        ctx.fillStyle = "#ffd11a";
        ctx.globalAlpha = 0.48;
        const wing = radius * (level >= 5 ? 1.5 : 1.2);
        ctx.beginPath();
        ctx.moveTo(-radius * 0.4, -3); ctx.lineTo(-wing, -radius * 0.9); ctx.lineTo(-wing * 0.65, 2); ctx.lineTo(-wing * 0.9, radius * 0.6); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(radius * 0.4, -3); ctx.lineTo(wing, -radius * 0.9); ctx.lineTo(wing * 0.65, 2); ctx.lineTo(wing * 0.9, radius * 0.6); ctx.closePath(); ctx.fill();
      }
    } else if (buddy === "nova") {
      // NOVA: Fanned golden-pink kitsune tails -> solar disc halo
      const tailCount = level >= 5 ? 7 : level >= 4 ? 5 : level >= 3 ? 3 : 2;
      for (let i = 0; i < tailCount; i++) {
        const spread = (i - (tailCount - 1) / 2) * 0.34 + Math.sin(sec * 4 + i) * 0.08;
        ctx.save();
        ctx.rotate(spread + Math.PI * 0.85);
        ctx.fillStyle = i % 2 === 0 ? "#ffd11a" : "#ff218c";
        ctx.globalAlpha = 0.52;
        ctx.beginPath();
        ctx.ellipse(0, radius * 0.95, 3.5, radius * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (level >= 4) {
        ctx.strokeStyle = "#ffd11a";
        ctx.lineWidth = level >= 5 ? 2.5 : 1.6;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (buddy === "void") {
      // VOID: Obsidian dragon horns, wide abyssal wings & eclipse black-hole ring
      if (level >= 3) {
        const span = radius * (level >= 5 ? 1.65 : level >= 4 ? 1.4 : 1.15);
        const flap = Math.sin(sec * 6.5) * 3;
        ctx.fillStyle = level >= 5 ? "#a855f7" : "#7e22ce";
        ctx.globalAlpha = level >= 5 ? 0.64 : 0.45;
        ctx.beginPath();
        ctx.moveTo(-radius * 0.4, -2); ctx.lineTo(-span, -radius * 0.95 + flap); ctx.lineTo(-span * 0.7, radius * 0.55 + flap * 0.5); ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(radius * 0.4, -2); ctx.lineTo(span, -radius * 0.95 + flap); ctx.lineTo(span * 0.7, radius * 0.55 + flap * 0.5); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = level >= 5 ? "#ff218c" : "#a855f7";
      ctx.globalAlpha = level >= 4 ? 0.8 : 0.48;
      ctx.lineWidth = level >= 5 ? 2.4 : 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, radius + level * 2.5, sec * 2.2, sec * 2.2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // BIT: Digital CRT scan brackets -> mecha shoulder cannons & golden V-crest
      ctx.strokeStyle = color || "#08d9ff";
      ctx.lineWidth = level >= 4 ? 2 : 1.4;
      ctx.globalAlpha = level >= 4 ? 0.72 : 0.45;
      if (level >= 3) {
        const r = radius + (level - 2) * 3.5;
        ctx.save();
        ctx.rotate(sec * 1.4);
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (level >= 4) {
        ctx.fillStyle = "#08d9ff";
        ctx.globalAlpha = 0.65;
        ctx.fillRect(-radius - 7, -10, 6, 12);
        ctx.fillRect(radius + 1, -10, 6, 12);
      }
      if (level >= 5) {
        ctx.fillStyle = "#ffd11a";
        ctx.globalAlpha = 0.95;
        const cy = -radius - 4;
        ctx.beginPath();
        ctx.moveTo(0, cy + 3);
        ctx.lineTo(-10, cy - 6);
        ctx.lineTo(-2, cy);
        ctx.lineTo(0, cy - 4);
        ctx.lineTo(2, cy);
        ctx.lineTo(10, cy - 6);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /* =========================================================
     PASSIVE BUFF ENGINE
     ========================================================= */

  function syncBitTicker(enabled) {
    let ticker = document.getElementById("crew-score-ticker");
    if (!enabled) {
      if (ticker) ticker.remove();
      return;
    }
    const header = document.querySelector(".header");
    if (!header) return;
    if (!ticker) {
      ticker = document.createElement("div");
      ticker.id = "crew-score-ticker";
      ticker.className = "score-ticker";
      ticker.setAttribute("aria-label", "BIT live high score ticker");
      header.insertAdjacentElement("afterend", ticker);
    }

    const stats = getStats();
    const itemsHtml = GAMES.map(g => {
      const sc = readScore(g.id);
      const unit = g.unit === "m" ? "m" : "";
      const val = sc > 0 ? `${sc}${unit}` : "NEW";
      return `<a class="ticker-item ${sc > 0 ? "has-score" : "is-new"}" href="game.html?game=${encodeURIComponent(g.id)}"><b>${g.short}</b> <span>${val}</span></a>`;
    }).join("");
    const summary = `<span class="ticker-summary">BIT LIVE TICKER · ${stats.played}/11 PLAYED · TOTAL ${stats.total}</span>`;

    ticker.innerHTML = `
      <div class="ticker-label">BIT // LIVE</div>
      <div class="ticker-viewport">
        <div class="ticker-track">
          <div class="ticker-seq">${summary}${itemsHtml}</div>
          <div class="ticker-seq" aria-hidden="true">${summary}${itemsHtml}</div>
        </div>
      </div>
    `;
  }

  function extractGameIdFromCard(card) {
    if (card.dataset.game) return card.dataset.game;
    const href = card.getAttribute("href") || card.querySelector("a[href*='game=']")?.getAttribute("href") || "";
    const match = href.match(/[?&]game=([^&#]+)/);
    return match ? decodeURIComponent(match[1]) : "";
  }

  function syncGlowHighlights(enabled) {
    const cards = document.querySelectorAll(".game-cards .game-card, #library .play-card");
    cards.forEach(card => {
      const existingTag = card.querySelector(".glow-mystery-tag");
      if (!enabled) {
        card.classList.remove("glow-highlight");
        if (existingTag) existingTag.remove();
        return;
      }

      const id = extractGameIdFromCard(card);
      const info = GAME_MAP[id];
      const score = id ? readScore(id) : 0;
      const untried = score === 0;
      const mystery = Boolean(info?.isNew || untried);

      card.classList.toggle("glow-highlight", mystery);
      if (mystery) {
        const host = card.querySelector(".game-art, .play-art") || card;
        if (!host.querySelector(".glow-mystery-tag")) {
          const tag = document.createElement("span");
          tag.className = "glow-mystery-tag";
          tag.textContent = untried ? "✦ UNTRIED" : "✦ MYSTERY PICK";
          host.appendChild(tag);
        } else {
          host.querySelector(".glow-mystery-tag").textContent = untried ? "✦ UNTRIED" : "✦ MYSTERY PICK";
        }
      } else if (existingTag) {
        existingTag.remove();
      }
    });
  }

  function bindSparkHover() {
    if (sparkHoverBound) return;
    sparkHoverBound = true;

    document.addEventListener("pointerenter", e => {
      if (getBuddy() !== "spark") return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const card = target.closest(".game-cards .game-card, #library .play-card");
      if (!card) return;

      card.classList.remove("spark-charged");
      void card.offsetWidth;
      card.classList.add("spark-charged");

      const now = performance.now();
      if (now - lastSparkTime > 180) {
        lastSparkTime = now;
        window.DHOL_SFX?.play("step");
      }

      const host = card.querySelector(".game-art, .play-art") || card;
      for (let i = 0; i < 6; i++) {
        const sp = document.createElement("i");
        sp.className = "spark-fx-particle";
        sp.style.left = (15 + Math.random() * 70) + "%";
        sp.style.top = (20 + Math.random() * 60) + "%";
        sp.style.setProperty("--sx", ((Math.random() - 0.5) * 60).toFixed(1) + "px");
        sp.style.setProperty("--sy", (-15 - Math.random() * 45).toFixed(1) + "px");
        host.appendChild(sp);
        setTimeout(() => sp.remove(), 460);
      }
    }, true);
  }

  function bindTurboScroll() {
    if (turboWheelBound) return;
    turboWheelBound = true;

    window.addEventListener("wheel", e => {
      if (getBuddy() !== "rex") return;
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target;
      if (target instanceof Element && target.closest("canvas, .search-results, input, textarea")) return;
      if (Math.abs(e.deltaY) > 0) {
        window.scrollBy({ top: e.deltaY * 0.7, left: 0, behavior: "auto" });
      }
    }, { passive: true });
  }

  function observeLibraryForBuffs() {
    const lib = document.getElementById("library");
    if (!lib || libraryObserver) return;
    libraryObserver = new MutationObserver(() => {
      const id = getBuddy();
      syncGlowHighlights(id === "glow");
    });
    libraryObserver.observe(lib, { childList: true });
  }

  function applyPassiveBuff(forcedId = null) {
    const id = forcedId || getBuddy();
    document.documentElement.dataset.buddy = id;

    syncBitTicker(id === "bit");
    syncGlowHighlights(id === "glow");
    if (id === "spark") bindSparkHover();
    if (id === "rex") bindTurboScroll();
    observeLibraryForBuffs();
  }

  /* =========================================================
     UI RENDERERS
     ========================================================= */

  function heroBubbleText(id) {
    const lvl = getLevelInfo(id);
    const stats = getStats();
    const daily = getDailyChallenge();
    if (id === "bit") {
      return stats.bestGame
        ? `BIT LV.${lvl.level} · ${lvl.stageName}<br>${stats.played}/11 · TOP ${stats.bestGame.score}`
        : `BIT LV.${lvl.level} · ${lvl.stageName}<br>TICKER ACTIVE ↑`;
    }
    if (id === "glow") {
      return `GLOW LV.${lvl.level} · ${lvl.stageName}<br>${stats.unplayed.length ? `${stats.unplayed.length} MYSTERY CARDS` : "ALL 11 TRIED!"}`;
    }
    if (id === "spark") {
      return `SPARK LV.${lvl.level} · ${lvl.stageName}<br>HOVER CARDS FOR FX!`;
    }
    if (id === "nova") {
      return `NOVA LV.${lvl.level} · ${lvl.stageName}<br>+35% BONUS COINS!`;
    }
    if (id === "void") {
      return `VOID LV.${lvl.level} · ${lvl.stageName}<br>+40% HYPER XP!`;
    }
    return daily.done
      ? `REX LV.${lvl.level} · ${lvl.stageName}<br>DAILY CLEARED ✓`
      : `REX LV.${lvl.level} · ${lvl.stageName}<br>TURBO SCROLL 1.7x`;
  }

  function renderHeroBuddy() {
    const wrap = document.querySelector(".hero-buddy");
    if (!wrap) return;
    const id = getBuddy();
    const lv = getLevel(id);
    const unlocked = getUnlocked();
    const hint = unlocked.length > 1
      ? "Click to switch unlocked buddy"
      : "Earn Coins to unlock more mascots in Crew!";
    wrap.dataset.buddy = id;
    wrap.innerHTML = `
      <button class="hero-buddy-trigger" type="button" title="${hint}">
        ${mascotHtml(id, lv)}
      </button>
      <a class="buddy-bubble" href="#crew" title="View Crew, Coin Shop & Evolution">${heroBubbleText(id)}</a>
    `;
    const btn = wrap.querySelector(".hero-buddy-trigger");
    if (btn) {
      btn.addEventListener("click", () => {
        const list = getUnlocked();
        if (list.length <= 1) {
          location.hash = "#crew";
          return;
        }
        const nextIdx = (list.indexOf(getBuddy()) + 1) % list.length;
        const nextId = list[nextIdx];
        setBuddy(nextId);
        playMascotSfx(nextId);
        renderHeroBuddy();
        renderCrewCards();
      });
    }
  }

  function selectBuddy(id, cardEl = null) {
    if (!CREW[id] || !isUnlocked(id)) return;
    setBuddy(id);
    playMascotSfx(id);
    renderHeroBuddy();
    renderCrewCards();
    renderLibraryBar();
    const mascotEl = (cardEl || document.querySelector(`.crew-card[data-buddy="${id}"]`))?.querySelector(".mascot");
    if (mascotEl) {
      mascotEl.classList.remove("buddy-pop");
      void mascotEl.offsetWidth;
      mascotEl.classList.add("buddy-pop");
    }
  }

  function tryUnlockCard(id, cardEl) {
    const res = unlockBuddy(id);
    if (res.ok) {
      renderHeroBuddy();
      renderCrewCards();
      renderLibraryBar();
      syncCoinDisplays();
      const el = document.querySelector(`.crew-card[data-buddy="${id}"]`);
      if (el) {
        el.classList.remove("just-unlocked");
        void el.offsetWidth;
        el.classList.add("just-unlocked");
      }
    } else {
      window.DHOL_SFX?.play("crash");
      if (cardEl) {
        cardEl.classList.remove("shake-denied");
        void cardEl.offsetWidth;
        cardEl.classList.add("shake-denied");
        const btn = cardEl.querySelector(".crew-unlock");
        if (btn) {
          const orig = btn.textContent;
          btn.textContent = `NEED ${res.needed} MORE 🪙`;
          setTimeout(() => { if (btn) btn.textContent = orig; }, 1100);
        }
      }
    }
  }

  function renderCrewCards() {
    const grid = document.querySelector(".crew-grid");
    if (!grid) return;
    const activeId = getBuddy();
    const coins = getCoins();
    const stats = getStats();
    const daily = getDailyChallenge();
    const sfxOn = isSfxOn();
    const scanOn = isScanlinesOn();
    const nextUnplayed = stats.unplayed[0] || GAMES[0];

    syncCoinDisplays(coins);

    grid.querySelectorAll(".crew-card").forEach(card => {
      const id = card.dataset.buddy || (card.classList.contains("bit-card") ? "bit"
        : card.classList.contains("glow-card") ? "glow"
        : card.classList.contains("spark-card") ? "spark"
        : card.classList.contains("rex-card") ? "rex"
        : card.classList.contains("nova-card") ? "nova"
        : card.classList.contains("void-card") ? "void" : null);
      if (!id) return;

      const info = CREW[id];
      const unlocked = isUnlocked(id);
      const lvl = getLevelInfo(id);
      const isActive = unlocked && id === activeId;
      card.classList.toggle("active", isActive);
      card.classList.toggle("active-buddy", isActive);
      card.classList.toggle("is-locked", !unlocked);
      card.dataset.buddy = id;
      card.setAttribute("aria-pressed", isActive ? "true" : "false");

      // Lock / Coin price badge on top right when locked
      let lockTag = card.querySelector(".crew-lock-tag");
      if (!unlocked) {
        if (!lockTag) {
          lockTag = document.createElement("span");
          lockTag.className = "crew-lock-tag";
          card.appendChild(lockTag);
        }
        lockTag.textContent = `🔒 ${info.cost.toLocaleString("en-US")} 🪙`;
      } else if (lockTag) {
        lockTag.remove();
      }

      // Sync card mascot sprite to its current Evolution Level
      let stage = card.querySelector(".mascot-stage");
      const curMascot = card.querySelector(".mascot");
      if (!stage && curMascot) {
        stage = document.createElement("div");
        stage.className = "mascot-stage";
        curMascot.replaceWith(stage);
      }
      if (stage) {
        stage.innerHTML = mascotHtml(id, lvl.level);
      }

      let metaHtml = "";
      let actionHtml = "";

      if (id === "bit") {
        metaHtml = `<div class="crew-stat"><span>PLAYED <b>${stats.played}/11</b></span><span>TOTAL <b>${stats.total}</b></span></div>`;
        const label = stats.unplayed.length ? `TRY ${nextUnplayed.short} →` : `BEAT ${stats.bestGame?.short || "NEON"} →`;
        const targetId = stats.unplayed.length ? nextUnplayed.id : (stats.bestGame?.id || "neon");
        actionHtml = `<a class="crew-action" href="game.html?game=${encodeURIComponent(targetId)}">${label}</a>`;
      } else if (id === "glow") {
        metaHtml = `<div class="crew-stat"><span>UNTRIED <b>${stats.unplayed.length}</b></span><span>MOOD <b>MYSTERY</b></span></div>`;
        actionHtml = `<button class="crew-action" type="button" data-action="surprise">🎲 SURPRISE ME →</button>`;
      } else if (id === "spark") {
        metaHtml = `<div class="crew-stat"><span>SFX <b>${sfxOn ? "ON" : "OFF"}</b></span><span>CRT <b>${scanOn ? "ON" : "OFF"}</b></span></div>`;
        actionHtml = `
          <div class="crew-toggles">
            <button class="crew-mini-btn ${sfxOn ? "on" : ""}" type="button" data-action="toggle-sfx">${sfxOn ? "🔊 SFX ON" : "🔇 SFX OFF"}</button>
            <button class="crew-mini-btn ${scanOn ? "on" : ""}" type="button" data-action="toggle-crt">${scanOn ? "▤ CRT ON" : "▢ CRT OFF"}</button>
          </div>
          <button class="crew-action" type="button" data-action="action-pick">⚡ ACTION DROP →</button>
        `;
      } else if (id === "rex") {
        const unit = daily.game.unit === "m" ? "m" : "";
        metaHtml = `<div class="crew-stat"><span>DAILY <b>${daily.game.short}</b></span><span>${daily.done ? "<b class=\"done\">CLEARED ✓</b>" : `GOAL <b>${daily.target}${unit}</b>`}</span></div>`;
        actionHtml = `<a class="crew-action" href="game.html?game=${encodeURIComponent(daily.game.id)}">${daily.done ? "REPLAY DAILY →" : "ACCEPT CHALLENGE →"}</a>`;
      } else if (id === "nova") {
        metaHtml = `<div class="crew-stat"><span>WALLET <b>${coins} 🪙</b></span><span>BONUS <b>+35%</b></span></div>`;
        actionHtml = `<a class="crew-action" href="games.html">🪙 FARM COINS →</a>`;
      } else if (id === "void") {
        metaHtml = `<div class="crew-stat"><span>STAGE <b>LV.${lvl.level}/5</b></span><span>XP RATE <b>+40%</b></span></div>`;
        actionHtml = `<button class="crew-action" type="button" data-action="action-pick">◆ HUNT TITAN XP →</button>`;
      }

      const xpLabel = lvl.isMax ? "MAX TITAN" : `${lvl.xp.toLocaleString("en-US")}/${lvl.nextXp.toLocaleString("en-US")} XP`;
      const pipsHtml = [1, 2, 3, 4, 5].map(n => `<i class="${n <= lvl.level ? "on" : ""}"></i>`).join("");
      const evoHtml = `
        <div class="crew-evo">
          <div class="crew-evo-top">
            <span class="crew-evo-stage">LV.${lvl.level} · ${lvl.stageName}</span>
            <span class="crew-evo-xp">${xpLabel}</span>
          </div>
          <div class="crew-xp-bar"><span class="crew-xp-fill" style="width:${lvl.progressPct}%"></span></div>
          <div class="crew-evo-pips" aria-label="Evolution tier ${lvl.level} of 5">${pipsHtml}</div>
        </div>
      `;

      const canAfford = coins >= info.cost;
      const bottomButtons = unlocked
        ? `${actionHtml}
           <button class="crew-equip ${isActive ? "is-active" : ""}" type="button" data-equip="${id}">
             ${isActive ? "✓ BUFF ACTIVE" : "★ ACTIVATE BUDDY"}
           </button>`
        : `<button class="crew-unlock ${canAfford ? "can-afford" : "locked-poor"}" type="button" data-unlock="${id}">
             ${canAfford ? `🔓 UNLOCK · ${info.cost.toLocaleString("en-US")} 🪙` : `🔒 NEED ${info.cost.toLocaleString("en-US")} COINS`}
           </button>`;

      let tools = card.querySelector(".crew-tools");
      if (!tools) {
        tools = document.createElement("div");
        tools.className = "crew-tools";
        card.appendChild(tools);
      }
      tools.innerHTML = `
        ${evoHtml}
        <div class="crew-buff-box ${isActive ? "active" : ""}">
          <strong>${info.buffTitle}</strong>
          <span>${info.buffDesc}</span>
        </div>
        ${metaHtml}
        <div class="crew-buttons">
          ${bottomButtons}
        </div>
      `;
    });

    if (!grid.dataset.crewBound) {
      grid.dataset.crewBound = "1";
      grid.addEventListener("click", e => {
        if (e.target.closest("a.crew-action")) return;

        const unlockBtn = e.target.closest("[data-unlock]");
        if (unlockBtn) {
          const uid = unlockBtn.dataset.unlock;
          tryUnlockCard(uid, unlockBtn.closest(".crew-card"));
          return;
        }

        const actionBtn = e.target.closest("[data-action]");
        if (actionBtn) {
          const act = actionBtn.dataset.action;
          if (act === "surprise") {
            playMascotSfx("glow");
            const pick = pickSurpriseGame();
            location.href = `game.html?game=${encodeURIComponent(pick.id)}`;
          } else if (act === "action-pick") {
            playMascotSfx("spark");
            const pick = pickActionGame();
            location.href = `game.html?game=${encodeURIComponent(pick.id)}`;
          } else if (act === "toggle-sfx") {
            toggleSfxGlobal();
            renderHeroBuddy();
            renderCrewCards();
          } else if (act === "toggle-crt") {
            setScanlines(!isScanlinesOn());
            playMascotSfx("spark");
            renderHeroBuddy();
            renderCrewCards();
          }
          return;
        }

        const card = e.target.closest(".crew-card");
        if (!card) return;
        const id = card.dataset.buddy || (card.classList.contains("bit-card") ? "bit"
          : card.classList.contains("glow-card") ? "glow"
          : card.classList.contains("spark-card") ? "spark"
          : card.classList.contains("rex-card") ? "rex"
          : card.classList.contains("nova-card") ? "nova"
          : card.classList.contains("void-card") ? "void" : null);
        if (!id) return;
        if (!isUnlocked(id)) {
          tryUnlockCard(id, card);
        } else {
          selectBuddy(id, card);
        }
      });
    }
  }

  function renderLibraryBar() {
    const hero = document.querySelector(".games-hero");
    if (!hero || !document.getElementById("library")) return;
    let bar = document.querySelector(".crew-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "crew-bar";
      hero.appendChild(bar);
    }

    const id = getBuddy();
    const info = CREW[id];
    const lvl = getLevelInfo(id);
    const daily = getDailyChallenge();
    const unlocked = getUnlocked();
    const xpLabel = lvl.isMax ? "MAX TITAN" : `${lvl.xp}/${lvl.nextXp} XP`;
    const canSwitch = unlocked.length > 1;

    bar.dataset.buddy = id;
    bar.innerHTML = `
      <div class="crew-bar-left">
        <div class="crew-bar-avatar" title="${canSwitch ? "Click to switch unlocked buddy" : "Earn Coins to unlock more mascots"}">${mascotHtml(id, lvl.level)}</div>
        <div class="crew-bar-copy">
          <span class="crew-bar-tag">LV.${lvl.level} · ${lvl.stageName} · ${info.buffTitle}</span>
          <strong>${info.name} · 🪙 <span id="lib-coins">${getCoins().toLocaleString("en-US")}</span></strong>
          <p>${info.buffDesc} (${xpLabel})</p>
        </div>
      </div>
      <div class="crew-bar-actions">
        <button class="crew-bar-btn" type="button" data-lib-act="surprise">🎲 SURPRISE ME</button>
        <a class="crew-bar-btn primary" href="game.html?game=${encodeURIComponent(daily.game.id)}">🏆 DAILY: ${daily.game.short}</a>
        ${canSwitch
          ? `<button class="crew-bar-btn ghost" type="button" data-lib-act="switch">⇄ BUDDY (${unlocked.length}/6)</button>`
          : `<a class="crew-bar-btn ghost" href="index.html#crew">🔓 SHOP (${unlocked.length}/6)</a>`}
      </div>
    `;

    const switchBuddy = () => {
      const list = getUnlocked();
      if (list.length <= 1) return;
      const next = list[(list.indexOf(getBuddy()) + 1) % list.length];
      setBuddy(next);
      playMascotSfx(next);
      renderLibraryBar();
    };
    if (canSwitch) {
      bar.querySelector(".crew-bar-avatar")?.addEventListener("click", switchBuddy);
      bar.querySelector('[data-lib-act="switch"]')?.addEventListener("click", switchBuddy);
    }
    bar.querySelector('[data-lib-act="surprise"]')?.addEventListener("click", () => {
      playMascotSfx("glow");
      const pick = pickSurpriseGame();
      location.href = `game.html?game=${encodeURIComponent(pick.id)}`;
    });
  }

  let cabinetUpdateFn = null;
  let sessionEarnedXp = 0;
  let sessionEarnedCoins = 0;

  function renderCabinetBuddy() {
    const controls = document.getElementById("controls");
    const cabinet = document.querySelector(".cabinet");
    if (!cabinet || !controls) return;

    const params = new URLSearchParams(location.search);
    const gameId = params.get("game") || location.hash.replace("#", "") || "";
    const currentGame = GAME_MAP[gameId];

    let panel = document.querySelector(".cabinet-buddy");
    if (!panel) {
      panel = document.createElement("section");
      panel.className = "cabinet-buddy";
      panel.setAttribute("aria-label", "Arcade buddy companion");
      cabinet.insertAdjacentElement("afterend", panel);
    }

    function updatePanel(customLine = null, celebrate = false, levelUp = false) {
      const id = getBuddy();
      const info = CREW[id];
      const lvl = getLevelInfo(id);
      const stats = getStats();
      const daily = getDailyChallenge();

      let defaultLine = currentGame
        ? `${info.name} TIP: ${currentGame.tip}`
        : `${info.name}: Pick a game to start!`;
      if (!customLine && id === "rex" && currentGame?.id === daily.game.id) {
        const unit = daily.game.unit === "m" ? "m" : "";
        defaultLine = daily.done
          ? `REX: DAILY CHALLENGE CLEARED (${daily.target}${unit})! KEEP PUSHING!`
          : `REX DAILY GOAL: REACH ${daily.target}${unit} IN ${daily.game.short}!`;
      }

      const powerLabel = id === "bit"
        ? `📊 ${stats.played}/11 PLAYED`
        : id === "glow"
        ? "🎲 RANDOM GAME"
        : id === "spark"
        ? (isScanlinesOn() ? "▤ CRT ON" : "▢ CRT OFF")
        : id === "nova"
        ? "🪙 +35% COINS ACTIVE"
        : id === "void"
        ? "◆ +40% XP ACTIVE"
        : `🏆 DAILY: ${daily.game.short}`;

      const xpLabel = lvl.isMax ? "MAX TITAN" : `${lvl.xp}/${lvl.nextXp} XP`;

      panel.dataset.buddy = id;
      panel.classList.toggle("celebrate", celebrate);
      panel.classList.toggle("levelup", levelUp);
      panel.innerHTML = `
        <div class="cab-buddy-avatar" aria-hidden="true">${mascotHtml(id, lvl.level)}</div>
        <div class="cab-buddy-speech">
          <div class="cab-buddy-head">
            <span class="cab-buddy-name">${info.name}</span>
            <span class="cab-buddy-level">LV.${lvl.level} · ${lvl.stageName}</span>
            <span class="cab-buddy-role">${info.buffTitle}</span>
            <span class="cab-run-earn" id="cab-run-earn">RUN: +${sessionEarnedXp} XP · +${sessionEarnedCoins} 🪙</span>
          </div>
          <p class="cab-buddy-text">${customLine || defaultLine}</p>
          <div class="cab-xp-row">
            <div class="cab-xp-bar"><span class="cab-xp-fill" style="width:${lvl.progressPct}%"></span></div>
            <span class="cab-xp-txt">${xpLabel}</span>
            <span class="cab-coin-txt">🪙 <b id="cab-coins">${getCoins().toLocaleString("en-US")}</b></span>
          </div>
        </div>
        <div class="cab-buddy-actions">
          <button class="cab-buddy-btn" type="button" data-cab-act="power">${powerLabel}</button>
          <button class="cab-guide-btn" type="button" data-cab-act="guide">? RULES</button>
        </div>
      `;

      panel.querySelector('[data-cab-act="guide"]')?.addEventListener("click", e => {
        e.currentTarget.blur();
        openModal("guide");
      });

      panel.querySelector('[data-cab-act="power"]')?.addEventListener("click", e => {
        e.currentTarget.blur();
        const cur = getBuddy();
        if (cur === "bit") {
          playMascotSfx("bit");
          const s = getStats();
          const msg = s.bestGame
            ? `BIT REPORT: ${s.played}/11 PLAYED · TOTAL ${s.total} · TOP ${s.bestGame.short} (${s.bestGame.score})`
            : `BIT REPORT: PLAY A GAME TO LOG YOUR FIRST SCORE!`;
          updatePanel(msg);
        } else if (cur === "glow") {
          playMascotSfx("glow");
          const next = pickSurpriseGame(gameId);
          location.href = `game.html?game=${encodeURIComponent(next.id)}`;
        } else if (cur === "spark") {
          const nextScan = !isScanlinesOn();
          setScanlines(nextScan);
          playMascotSfx("spark");
          updatePanel(`SPARK: CRT SCANLINES ${nextScan ? "ENABLED" : "DISABLED"}!`);
        } else if (cur === "nova") {
          playMascotSfx("nova");
          updatePanel(`NOVA: +35% BONUS COINS ACTIVE · WALLET: ${getCoins().toLocaleString("en-US")} COINS!`);
        } else if (cur === "void") {
          playMascotSfx("void");
          const li = getLevelInfo("void");
          updatePanel(`VOID: +40% HYPER XP ACTIVE · ${li.xp}/${li.nextXp} XP!`);
        } else {
          playMascotSfx("rex");
          if (currentGame?.id === daily.game.id) {
            const u = daily.game.unit === "m" ? "m" : "";
            updatePanel(`REX: DAILY TARGET IS ${daily.target}${u} — CURRENT BEST ${readScore(daily.game.id)}${u}!`);
          } else {
            location.href = `game.html?game=${encodeURIComponent(daily.game.id)}`;
          }
        }
      });
    }

    cabinetUpdateFn = updatePanel;

    function syncRunBadge() {
      const badge = document.getElementById("cab-run-earn");
      if (badge) {
        badge.textContent = `RUN: +${sessionEarnedXp} XP · +${sessionEarnedCoins} 🪙`;
      }
    }

    function awardPlayProgress(xpGain, coinGain) {
      const id = getBuddy();
      const coinMult = id === "nova" ? 1.35 : 1;
      const actualCoins = Math.floor(coinGain * coinMult);
      if (actualCoins > 0) {
        sessionEarnedCoins += actualCoins;
        addCoins(actualCoins);
      }

      const res = addXp(id, xpGain);
      sessionEarnedXp += res.actualGain || 0;

      if (res.leveledUp) {
        sessionEarnedCoins += 50;
        addCoins(50);
        window.DHOL_SFX?.play("victory");
        updatePanel(`EVOLVED TO LV.${res.info.level} ${res.info.stageName}! (+50 🪙)`, true, true);
      } else {
        const fill = panel.querySelector(".cab-xp-fill");
        const txt = panel.querySelector(".cab-xp-txt");
        if (fill) fill.style.width = `${res.info.progressPct}%`;
        if (txt) txt.textContent = res.info.isMax ? "MAX TITAN" : `${res.info.xp}/${res.info.nextXp} XP`;
        syncRunBadge();
      }
    }

    updatePanel();

    // Live-refresh ticker, Coin + XP rewards when #high updates on a new record
    const highEl = document.getElementById("high");
    if (highEl && !highEl.dataset.buddyObserved) {
      highEl.dataset.buddyObserved = "1";
      let lastVal = Number(highEl.textContent) || 0;
      const obs = new MutationObserver(() => {
        const nextVal = Number(highEl.textContent) || 0;
        if (suppressHighReward) {
          lastVal = nextVal;
          return;
        }
        if (nextVal > lastVal) {
          lastVal = nextVal;
          const id = getBuddy();
          playMascotSfx(id);
          if (id === "bit") syncBitTicker(true);

          const coinMult = id === "nova" ? 1.35 : 1;
          let coinsEarned = Math.round(25 * coinMult);
          const xpRes = addXp(id, 35);
          let xpEarned = xpRes.actualGain || 0;
          const daily = getDailyChallenge();
          let dailyBonus = false;
          if (currentGame?.id === daily.game.id && daily.done) {
            try {
              const dKey = `${DAILY_XP_PREFIX}${daily.seed}_${id}`;
              if (!localStorage.getItem(dKey)) {
                localStorage.setItem(dKey, "1");
                const dXp = addXp(id, 120);
                xpEarned += dXp.actualGain || 0;
                coinsEarned += Math.round(100 * coinMult);
                dailyBonus = true;
              }
            } catch {}
          }
          if (xpRes.leveledUp) coinsEarned += 50;
          sessionEarnedXp += xpEarned;
          sessionEarnedCoins += coinsEarned;
          addCoins(coinsEarned);
          triggerCloudSync(true);

          if (xpRes.leveledUp) {
            window.DHOL_SFX?.play("victory");
            updatePanel(`EVOLVED TO LV.${xpRes.info.level} ${xpRes.info.stageName}! (+${coinsEarned} 🪙)`, true, true);
          } else {
            const extra = dailyBonus ? `DAILY CLEARED! +${coinsEarned} 🪙` : `+${coinsEarned} 🪙 · +${xpEarned} XP`;
            updatePanel(`${CREW[id].name}: NEW RECORD ${nextVal}! (${extra})`, true);
          }
        } else {
          lastVal = nextVal;
        }
      });
      obs.observe(highEl, { childList: true, characterData: true, subtree: true });
    }

    // Track in-game HUD score progress for steady Coin + XP earning & Mabar live score sync
    const mountEl = document.getElementById("mount");
    if (mountEl && !mountEl.dataset.xpObserved) {
      mountEl.dataset.xpObserved = "1";
      const isMeterGame = currentGame?.unit === "m";
      const xpRate = isMeterGame ? 0.1 : 0.03;
      const coinRate = isMeterGame ? 0.045 : 0.015;
      let lastScore = 0;
      let sessionXp = 0;
      let sessionCoins = 0;
      let carryXp = 0;
      let carryCoins = 0;
      const SESSION_XP_CAP = 150;
      const SESSION_COIN_CAP = 80;

      const hudObs = new MutationObserver(() => {
        const scoreNode = mountEl.querySelector(".hud span:first-child b, .color-status > div:first-child b");
        if (!scoreNode) return;
        const val = parseInt(String(scoreNode.textContent).replace(/[^0-9]/g, ""), 10) || 0;
        if (val > 0 && activeMabarRoomId && mabarRoomData?.status === "playing") {
          pushMabarLiveScore(val, false);
        }
        if (val < lastScore) {
          lastScore = val;
          sessionXp = 0;
          sessionCoins = 0;
          carryXp = 0;
          carryCoins = 0;
          sessionEarnedXp = 0;
          sessionEarnedCoins = 0;
          syncRunBadge();
          return;
        }
        const delta = val - lastScore;
        if (delta > 0) {
          lastScore = val;
          let grantXp = 0;
          let grantCoins = 0;
          if (sessionXp < SESSION_XP_CAP) {
            carryXp += delta * xpRate;
            if (carryXp >= 1) {
              grantXp = Math.min(Math.floor(carryXp), SESSION_XP_CAP - sessionXp);
              carryXp -= grantXp;
              sessionXp += grantXp;
            }
          }
          if (sessionCoins < SESSION_COIN_CAP) {
            carryCoins += delta * coinRate;
            if (carryCoins >= 1) {
              grantCoins = Math.min(Math.floor(carryCoins), SESSION_COIN_CAP - sessionCoins);
              carryCoins -= grantCoins;
              sessionCoins += grantCoins;
            }
          }
          if (grantXp > 0 || grantCoins > 0) {
            awardPlayProgress(grantXp, grantCoins);
          }
        }
      });
      hudObs.observe(mountEl, { childList: true, characterData: true, subtree: true });
    }
  }

  function hydrateHomeCardScores() {
    document.querySelectorAll(".game-cards .game-card").forEach(card => {
      const id = extractGameIdFromCard(card);
      const badge = card.querySelector(".card-info strong");
      if (!id || !badge) return;
      const sc = readScore(id);
      if (sc > 0) {
        const unit = GAME_MAP[id]?.unit === "m" ? "m" : "";
        badge.textContent = `BEST ${sc.toLocaleString("en-US")}${unit}`;
        badge.classList.add("has-best");
      } else {
        badge.textContent = "PLAY →";
        badge.classList.remove("has-best");
      }
    });
  }

  /* =========================================================
     CLOUD SYNC, GOOGLE AUTH CHIP, PLAYER RANKS & RULES MODAL
     ========================================================= */
  function collectLocalState() {
    const activeBuddy = getBuddy();
    const lvl = getLevel(activeBuddy);
    const stats = getStats();
    const xpMap = {};
    for (const id of CREW_ORDER) {
      xpMap[id] = getXp(id);
    }
    const scores = {};
    for (const g of GAMES) {
      scores[g.id] = readScore(g.id);
    }
    return {
      activeBuddy,
      buddyLevel: lvl,
      coins: getCoins(),
      unlocked: getUnlocked(),
      xpMap,
      scores,
      totalScore: stats.total,
      gamesPlayed: stats.played,
      topGame: stats.bestGame ? stats.bestGame.short : "NONE",
      topScore: stats.bestGame ? stats.bestGame.score : 0
    };
  }

  function hasGuestProgress() {
    if (getCoins() > 0) return true;
    if (getUnlocked().length > 1) return true;
    for (const id of CREW_ORDER) {
      if (getXp(id) > 0) return true;
    }
    for (const g of GAMES) {
      if (readScore(g.id) > 0) return true;
    }
    return false;
  }

  function resetProgressState() {
    try {
      localStorage.setItem(COINS_KEY, "0");
      localStorage.setItem(UNLOCKED_KEY, JSON.stringify(["bit"]));
      localStorage.setItem(BUDDY_KEY, "bit");
      for (const id of CREW_ORDER) {
        localStorage.removeItem(XP_PREFIX + id);
      }
      for (const g of GAMES) {
        localStorage.removeItem(`dhol_${g.id}`);
      }
    } catch {}
  }

  function refreshAllArcadeUi() {
    syncCoinDisplays(getCoins());
    hydrateHomeCardScores();
    applyPassiveBuff();
    renderHeroBuddy();
    renderCrewCards();
    renderLibraryBar();
    if (cabinetUpdateFn) cabinetUpdateFn();
    renderHeaderAuthChip();
    renderDevChip();
    renderRanksBoard();
    if (activeModalKind) {
      renderModalContent();
    }

    const params = new URLSearchParams(location.search);
    const gameId = params.get("game") || location.hash.replace("#", "") || "";
    const highEl = document.getElementById("high");
    if (highEl && gameId && GAME_MAP[gameId]) {
      suppressHighReward = true;
      highEl.textContent = String(readScore(gameId));
      setTimeout(() => { suppressHighReward = false; }, 0);
    }

    window.dispatchEvent(new CustomEvent("dhol:scores-updated"));
  }

  function applyCloudProfile(cloudDoc, allowGuestMerge) {
    if (!cloudDoc) return false;
    let shouldPushBack = allowGuestMerge;

    // 1. Unlocked mascots
    const cloudUnlocked = Array.isArray(cloudDoc.unlocked)
      ? cloudDoc.unlocked.filter(id => CREW[id])
      : ["bit"];
    if (!cloudUnlocked.includes("bit")) cloudUnlocked.unshift("bit");
    const finalUnlocked = allowGuestMerge
      ? [...new Set([...cloudUnlocked, ...getUnlocked()])]
      : [...new Set(cloudUnlocked)];
    try { localStorage.setItem(UNLOCKED_KEY, JSON.stringify(finalUnlocked)); } catch {}

    // 2. Coins
    const cloudCoins = Math.max(0, Math.floor(Number(cloudDoc.coins) || 0));
    const finalCoins = allowGuestMerge ? Math.max(cloudCoins, getCoins()) : cloudCoins;
    try { localStorage.setItem(COINS_KEY, String(finalCoins)); } catch {}

    // 3. Mascot XP
    const cloudXp = cloudDoc.xpMap && typeof cloudDoc.xpMap === "object" ? cloudDoc.xpMap : {};
    for (const id of CREW_ORDER) {
      const cVal = Math.max(0, Math.floor(Number(cloudXp[id]) || 0));
      const lVal = allowGuestMerge ? getXp(id) : 0;
      const merged = Math.max(cVal, lVal);
      if (lVal > cVal) shouldPushBack = true;
      try { localStorage.setItem(XP_PREFIX + id, String(merged)); } catch {}
    }

    // 4. Game Best Scores
    const cloudScores = cloudDoc.scores && typeof cloudDoc.scores === "object" ? cloudDoc.scores : {};
    for (const g of GAMES) {
      const cSc = Math.max(0, Math.floor(Number(cloudScores[g.id]) || 0));
      const lSc = allowGuestMerge ? readScore(g.id) : 0;
      const merged = Math.max(cSc, lSc);
      if (lSc > cSc) shouldPushBack = true;
      try {
        if (merged > 0) localStorage.setItem(`dhol_${g.id}`, String(merged));
        else localStorage.removeItem(`dhol_${g.id}`);
      } catch {}
    }

    // 5. Active Buddy
    const cloudBuddy = CREW[cloudDoc.activeBuddy] && finalUnlocked.includes(cloudDoc.activeBuddy)
      ? cloudDoc.activeBuddy
      : getBuddy();
    try { localStorage.setItem(BUDDY_KEY, CREW[cloudBuddy] ? cloudBuddy : "bit"); } catch {}

    return shouldPushBack;
  }

  async function handleAuthStateChange() {
    const authApi = window.DHOL_AUTH;
    if (!authApi) return;
    const user = authApi.getUser();

    if (!user) {
      if (activeModalKind === "dev") closeModal();
      teardownMabarSubscriptions();
      renderHeaderAuthChip();
      renderDevChip();
      renderRanksBoard();
      renderMabarUi();
      if (activeModalKind === "account" || activeModalKind === "mabar") renderModalContent();
      return;
    }

    renderHeaderAuthChip();
    renderDevChip();
    renderRanksBoard();
    if (activeModalKind === "account") renderModalContent();
    if (activeModalKind === "dev" && !isDevSession()) closeModal();

    if (!user.emailVerified) {
      lastAuthError = "Email Google belum terverifikasi untuk sinkronisasi cloud.";
      renderRanksBoard();
      if (activeModalKind === "account") renderModalContent();
      return;
    }

    if (hydratedUid !== user.uid) {
      hydratedUid = user.uid;
      lastAuthError = "";
      let prevOwner = null;
      try { prevOwner = localStorage.getItem(OWNER_KEY); } catch {}

      if (prevOwner && prevOwner !== user.uid) {
        resetProgressState();
      }
      const allowGuestMerge = (!prevOwner && hasGuestProgress()) || prevOwner === user.uid;

      try {
        const cloudDoc = await authApi.loadUserProfile(user.uid);
        try { localStorage.setItem(OWNER_KEY, user.uid); } catch {}
        if (cloudDoc) {
          const pushNeeded = applyCloudProfile(cloudDoc, allowGuestMerge);
          refreshAllArcadeUi();
          if (pushNeeded) {
            await authApi.writeProfileToCloud(collectLocalState());
          }
        } else {
          // Brand-new player on cloud — upload current state immediately so they join Hall of Fame
          await authApi.writeProfileToCloud(collectLocalState());
          refreshAllArcadeUi();
        }
      } catch (err) {
        lastAuthError = err instanceof Error ? err.message : "Gagal sinkronisasi profil cloud.";
        refreshAllArcadeUi();
      }
    }

    initMabarForAuthenticatedUser();
  }

  function syncLoginButtonStates() {
    document.querySelectorAll('#modal-google-login, [data-rank-act="login"]').forEach(btn => {
      btn.disabled = isLoggingIn;
      btn.textContent = isLoggingIn ? "⏳ MEMBUKA GOOGLE LOGIN..." : "LOGIN WITH GOOGLE";
    });
  }

  async function triggerGoogleLogin() {
    if (isLoggingIn) return;
    isLoggingIn = true;
    lastAuthError = "";

    try {
      let signInPromise = null;
      if (window.DHOL_AUTH) {
        // Call signIn() synchronously inside the click handler to keep browser popup activation intact.
        signInPromise = window.DHOL_AUTH.signIn();
      }
      syncLoginButtonStates();

      if (!signInPromise) {
        const authApi = await waitForAuth(5000);
        if (!authApi) {
          lastAuthError = "Layanan login belum siap. Muat ulang halaman lalu coba lagi.";
          return;
        }
        signInPromise = authApi.signIn();
      }

      const res = await signInPromise;
      if (!res?.ok) {
        lastAuthError = res?.error || "Login gagal.";
        return;
      }
      window.DHOL_SFX?.play("coin");
      await handleAuthStateChange();
    } catch (err) {
      lastAuthError = err instanceof Error ? err.message : "Login gagal.";
    } finally {
      isLoggingIn = false;
      renderHeaderAuthChip();
      renderDevChip();
      renderRanksBoard();
      if (activeModalKind) renderModalContent();
    }
  }

  async function triggerLogout() {
    const authApi = window.DHOL_AUTH;
    if (!authApi) return;
    lastAuthError = "";
    await authApi.signOut();
    try { localStorage.removeItem(OWNER_KEY); } catch {}
    hydratedUid = null;
    resetProgressState();
    refreshAllArcadeUi();
    if (activeModalKind === "account") renderModalContent();
  }

  function renderHeaderAuthChip() {
    const header = document.querySelector(".header");
    if (!header) return;

    let chip = document.getElementById("header-auth-chip");
    if (!chip) {
      chip = document.createElement("button");
      chip.id = "header-auth-chip";
      chip.type = "button";
      const wallet = document.getElementById("header-coin-wallet");
      const themeBtn = header.querySelector(".theme-toggle");
      if (wallet) wallet.insertAdjacentElement("beforebegin", chip);
      else if (themeBtn) themeBtn.insertAdjacentElement("beforebegin", chip);
      else header.appendChild(chip);

      chip.addEventListener("click", () => {
        openModal("account");
      });
    }

    const user = window.DHOL_AUTH?.getUser() || null;
    const stats = getStats();
    const rank = getRankInfo(stats.total);

    if (!user) {
      chip.className = "auth-chip is-guest";
      chip.title = "Login with Google to save your Coins, Mascots & Rank";
      chip.innerHTML = `🎮 LOGIN`;
      return;
    }

    const photo = safeAvatarUrl(user.photoURL);
    const avatarHtml = photo
      ? `<img class="auth-avatar" src="${escHtml(photo)}" alt="" referrerpolicy="no-referrer">`
      : "";
    chip.className = "auth-chip";
    chip.title = `${user.displayName} · ${rank.tier} (${stats.total.toLocaleString("en-US")} pts)`;
    chip.innerHTML = `
      ${avatarHtml}
      <span class="auth-name">${escHtml(user.displayName)}</span>
      <span class="auth-rank-badge" style="border-color:${rank.color};color:${rank.color}">${escHtml(rank.tier)}</span>
    `;
  }

  function renderRanksBoard() {
    const board = document.getElementById("ranks-board");
    if (!board) return;

    const myCard = board.querySelector(".my-rank-card");
    const lbList = document.getElementById("leaderboard-list");
    const user = window.DHOL_AUTH?.getUser() || null;
    const syncStatus = window.DHOL_AUTH?.getSyncStatus?.() || "idle";
    const stats = getStats();
    const rank = getRankInfo(stats.total);

    let globalPos = "--";
    if (user && latestLeaderboard.length) {
      const idx = latestLeaderboard.findIndex(e => e.uid === user.uid);
      if (idx >= 0) globalPos = `#${idx + 1}`;
    }

    if (myCard) {
      const avatarUrl = user ? safeAvatarUrl(user.photoURL) : "";
      const avatarEl = avatarUrl
        ? `<img class="my-rank-avatar" src="${escHtml(avatarUrl)}" alt="" referrerpolicy="no-referrer">`
        : `<div class="my-rank-avatar">${user ? escHtml(user.displayName.charAt(0).toUpperCase()) : "G"}</div>`;

      const nextText = rank.nextTier
        ? `NEXT: ${rank.nextTier} (${rank.nextMin.toLocaleString("en-US")})`
        : "MAX RANK TIER";

      const syncLabel = syncStatus === "syncing"
        ? "⏳ SYNCING TO CLOUD..."
        : syncStatus === "error"
        ? "⚠ SYNC ERROR — CLICK SYNC NOW"
        : "✓ CLOUD RANK & PROGRESS SYNCED";

      myCard.innerHTML = `
        <div class="my-rank-head">
          ${avatarEl}
          <div class="my-rank-meta">
            <strong>${user ? escHtml(user.displayName) : "GUEST PLAYER"}</strong>
            <span>${user ? `ACTIVE BUDDY: ${CREW[getBuddy()].name} LV.${getLevel(getBuddy())}` : "Login to save your rank across devices"}</span>
          </div>
        </div>
        <div class="my-rank-tier-box">
          <div class="my-rank-tier-top">
            <span class="my-rank-tier-name" style="color:${rank.color}">${escHtml(rank.tier)}</span>
            <span>${escHtml(nextText)}</span>
          </div>
          <div class="rank-progress-bar"><span class="rank-progress-fill" style="width:${rank.pct}%"></span></div>
        </div>
        <div class="my-rank-stats">
          <div class="my-rank-stat"><small>GLOBAL</small><b>${globalPos}</b></div>
          <div class="my-rank-stat"><small>TOTAL PTS</small><b>${stats.total.toLocaleString("en-US")}</b></div>
          <div class="my-rank-stat"><small>PLAYED</small><b>${stats.played}/11</b></div>
        </div>
        ${lastAuthError ? `<div class="dhol-modal-error">${escHtml(lastAuthError)}</div>` : ""}
        <div class="my-rank-actions">
          ${user
            ? `<button class="rank-btn" type="button" data-rank-act="sync">↻ SYNC NOW</button>
               <button class="rank-btn ghost" type="button" data-rank-act="logout">SIGN OUT</button>`
            : `<button class="rank-btn pink" type="button" data-rank-act="login" ${isLoggingIn ? "disabled" : ""}>${isLoggingIn ? "⏳ MEMBUKA GOOGLE LOGIN..." : "LOGIN WITH GOOGLE"}</button>
               <button class="rank-btn ghost" type="button" data-rank-act="guide">? RULES</button>`}
        </div>
        ${user ? `<p class="rank-sync-note">${syncLabel}</p>` : ""}
      `;

      myCard.querySelector('[data-rank-act="login"]')?.addEventListener("click", triggerGoogleLogin);
      myCard.querySelector('[data-rank-act="logout"]')?.addEventListener("click", triggerLogout);
      myCard.querySelector('[data-rank-act="guide"]')?.addEventListener("click", () => openModal("guide"));
      myCard.querySelector('[data-rank-act="sync"]')?.addEventListener("click", async () => {
        if (!window.DHOL_AUTH) return;
        try {
          await window.DHOL_AUTH.writeProfileToCloud(collectLocalState());
          window.DHOL_SFX?.play("coin");
        } catch (err) {
          lastAuthError = err instanceof Error ? err.message : "Sync failed.";
        }
        renderRanksBoard();
      });
    }

    if (lbList) {
      if (!latestLeaderboard.length) {
        lbList.innerHTML = `<div class="lb-empty">NO RANKED PLAYERS YET — BE THE FIRST TO LOGIN &amp; SET A SCORE!</div>`;
        return;
      }
      lbList.innerHTML = latestLeaderboard.map((entry, idx) => {
        const pos = idx + 1;
        const isMe = user && entry.uid === user.uid;
        const topClass = pos === 1 ? "top-1" : pos === 2 ? "top-2" : pos === 3 ? "top-3" : "";
        const entryScore = Number(entry.totalScore || 0);
        const tierInfo = getRankInfo(entryScore);
        const photo = safeAvatarUrl(entry.photoURL);
        const name = String(entry.displayName || "PLAYER");
        const avatar = photo
          ? `<img class="lb-avatar" src="${escHtml(photo)}" alt="" referrerpolicy="no-referrer">`
          : `<span class="lb-avatar">${escHtml(name.charAt(0).toUpperCase())}</span>`;
        const buddyCode = CREW[entry.activeBuddy]?.name || "BIT";
        const buddyLv = Math.max(1, Math.min(5, Number(entry.buddyLevel) || 1));
        const topGame = entry.topGame && entry.topGame !== "NONE"
          ? `TOP ${entry.topGame} (${Number(entry.topScore || 0).toLocaleString("en-US")})`
          : "NO RECORDS YET";

        return `
          <div class="lb-row ${topClass} ${isMe ? "is-me" : ""}">
            <span class="lb-pos">#${pos}</span>
            <div class="lb-player">
              ${avatar}
              <div class="lb-player-text">
                <strong>${escHtml(name)}${isMe ? " (YOU)" : ""}</strong>
                <span>${escHtml(buddyCode)} LV.${buddyLv} · ${escHtml(topGame)}</span>
              </div>
            </div>
            <span class="lb-tier" style="color:${tierInfo.color}">${escHtml(entry.rankTier || tierInfo.tier)}</span>
            <span class="lb-games">${Number(entry.gamesPlayed || 0)}/11</span>
            <span class="lb-score">${entryScore.toLocaleString("en-US")}</span>
          </div>
        `;
      }).join("");
    }
  }

  function ensureModal() {
    let backdrop = document.getElementById("dhol-modal-backdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "dhol-modal-backdrop";
      backdrop.className = "dhol-modal-backdrop";
      backdrop.hidden = true;
      backdrop.innerHTML = `
        <div class="dhol-modal" role="dialog" aria-modal="true" aria-labelledby="dhol-modal-title">
          <button class="dhol-modal-close" type="button" aria-label="Close modal">×</button>
          <div id="dhol-modal-body"></div>
        </div>
      `;
      document.body.appendChild(backdrop);

      backdrop.addEventListener("click", e => {
        if (e.target === backdrop || e.target.closest(".dhol-modal-close")) {
          closeModal();
        }
      });
      window.addEventListener("keydown", e => {
        if (e.key === "Escape" && !backdrop.hidden) closeModal();
      });
    }
    return backdrop;
  }

  function closeModal() {
    const backdrop = document.getElementById("dhol-modal-backdrop");
    if (backdrop) backdrop.hidden = true;
    const prev = activeModalKind;
    activeModalKind = null;
    if (prev === "mabar" && !document.getElementById("mabar-lobby-mount")) {
      stopOpenRoomsSubscription();
    }
  }

  function openModal(kind) {
    if (kind === "dev" && !isDevSession()) return;
    ensureModal();
    activeModalKind = kind;
    lastAuthError = "";
    if (kind === "mabar") {
      mabarError = "";
      subscribeOpenRoomsIfNeeded();
    }
    renderModalContent();
    document.getElementById("dhol-modal-backdrop").hidden = false;
  }

  function renderModalContent() {
    const body = document.getElementById("dhol-modal-body");
    if (!body) return;

    if (activeModalKind === "dev") {
      if (!isDevSession()) {
        closeModal();
        return;
      }
      renderDevModal(body);
      return;
    }

    if (activeModalKind === "mabar") {
      renderMabarModal(body);
      return;
    }

    if (activeModalKind === "guide") {
      body.innerHTML = `
        <span class="econ-kicker">DHØL ARCADE // PROGRESSION GUIDE</span>
        <h3 id="dhol-modal-title">EVOLUTION &amp; COIN SYSTEM</h3>
        <p>Every mascot has its own Lv.1 → Lv.5 evolution path — growing from tiny cute hatchlings into towering titans, ghosts, kaiju &amp; dragons.</p>
        <div class="dhol-modal-grid">
          <div class="econ-card">
            <span class="econ-kicker">01 · UNIQUE MASCOT PATHS</span>
            <h4>LV.1 → LV.5 IDENTITIES</h4>
            <ul>
              <li><b>BIT</b><span>Baby Chip → Omega Colossus Robot</span></li>
              <li><b>GLOW</b><span>Baby Wisp → Terror Phantom Ghost</span></li>
              <li><b>SPARK</b><span>Tiny Spark → Supernova Storm</span></li>
              <li><b>REX</b><span>Baby Dino → Atomic Gozilla</span></li>
              <li><b>NOVA</b><span>Baby Kit → Celestial Nine-Tail Fox</span></li>
              <li><b>VOID</b><span>Hatchling → Cosmic Leviathan Dragon</span></li>
            </ul>
          </div>
          <div class="econ-card">
            <span class="econ-kicker">02 · XP THRESHOLDS &amp; 🪙 REWARDS</span>
            <h4>LEVEL UP &amp; COINS</h4>
            <ul>
              <li><b>LEVELS</b><span>0 / 500 / 1,800 / 4,500 / 9,500 XP</span></li>
              <li><b>SCORE PLAY</b><span>+3 XP &amp; +1.5 🪙 / 100 pts</span></li>
              <li><b>METER GAMES</b><span>+1 XP &amp; +0.45 🪙 / 10m</span></li>
              <li><b>NEW RECORD</b><span>+35 XP &amp; +25 🪙</span></li>
              <li><b>DAILY CLEAR</b><span>+120 XP &amp; +100 🪙</span></li>
              <li><b>LEVEL UP</b><span>+50 🪙 Bonus</span></li>
            </ul>
          </div>
        </div>
        <div class="econ-card">
          <span class="econ-kicker">03 · PLAYER RANK TIERS &amp; MASCOT SHOP</span>
          <h4>GLOBAL RANK &amp; UNLOCKS</h4>
          <ul>
            <li><b>RANK TIERS</b><span>ROOKIE (0) · CHALLENGER (1k) · ACE PILOT (3k) · CYBER MASTER (6k) · GRANDMASTER (10k) · TITAN (16k+)</span></li>
            <li><b>MASCOT SHOP</b><span>BIT (Free) · GLOW (150 🪙) · SPARK (300 🪙) · REX (500 🪙) · NOVA (800 🪙, +35% Coins) · VOID (1,400 🪙, +40% XP)</span></li>
          </ul>
        </div>
      `;
      return;
    }

    // Account & Player Rank Modal
    const user = window.DHOL_AUTH?.getUser() || null;
    const syncStatus = window.DHOL_AUTH?.getSyncStatus?.() || "idle";
    const stats = getStats();
    const rank = getRankInfo(stats.total);
    const activeId = getBuddy();
    const lvl = getLevelInfo(activeId);

    if (!user) {
      body.innerHTML = `
        <span class="econ-kicker">CLOUD SAVE // GOOGLE LOGIN</span>
        <h3 id="dhol-modal-title">SAVE YOUR PLAYER RANK</h3>
        <p>Sign in with your Google account to save your high scores, Coins, unlocked Mascots, Evolution Levels, and compete on the global Hall of Fame leaderboard.</p>
        <div class="my-rank-tier-box">
          <div class="my-rank-tier-top">
            <span class="my-rank-tier-name" style="color:${rank.color}">GUEST · ${escHtml(rank.tier)}</span>
            <span>${stats.total.toLocaleString("en-US")} TOTAL PTS</span>
          </div>
          <div class="rank-progress-bar"><span class="rank-progress-fill" style="width:${rank.pct}%"></span></div>
        </div>
        ${lastAuthError ? `<div class="dhol-modal-error">${escHtml(lastAuthError)}</div>` : ""}
        <div class="my-rank-actions">
          <button class="rank-btn pink" type="button" id="modal-google-login" ${isLoggingIn ? "disabled" : ""}>${isLoggingIn ? "⏳ MEMBUKA GOOGLE LOGIN..." : "LOGIN WITH GOOGLE"}</button>
          <button class="rank-btn ghost" type="button" id="modal-open-guide">? LEVEL &amp; COIN RULES</button>
        </div>
      `;
      body.querySelector("#modal-google-login")?.addEventListener("click", triggerGoogleLogin);
      body.querySelector("#modal-open-guide")?.addEventListener("click", () => openModal("guide"));
      return;
    }

    const avatarUrl = safeAvatarUrl(user.photoURL);
    const avatarHtml = avatarUrl
      ? `<img class="my-rank-avatar" src="${escHtml(avatarUrl)}" alt="" referrerpolicy="no-referrer">`
      : `<div class="my-rank-avatar">${escHtml(user.displayName.charAt(0).toUpperCase())}</div>`;

    const nextText = rank.nextTier
      ? `NEXT: ${rank.nextTier} (${rank.nextMin.toLocaleString("en-US")})`
      : "MAX RANK TIER";

    body.innerHTML = `
      <span class="econ-kicker">PLAYER PROFILE // CLOUD SYNCED</span>
      <h3 id="dhol-modal-title">${escHtml(user.displayName)}</h3>
      <div class="my-rank-head">
        ${avatarHtml}
        <div class="my-rank-meta">
          <strong>${escHtml(rank.tier)}</strong>
          <span>${CREW[activeId].name} LV.${lvl.level} (${lvl.stageName}) · 🪙 ${getCoins().toLocaleString("en-US")}</span>
        </div>
      </div>
      <div class="my-rank-tier-box">
        <div class="my-rank-tier-top">
          <span class="my-rank-tier-name" style="color:${rank.color}">${escHtml(rank.tier)}</span>
          <span>${escHtml(nextText)}</span>
        </div>
        <div class="rank-progress-bar"><span class="rank-progress-fill" style="width:${rank.pct}%"></span></div>
      </div>
      <div class="my-rank-stats">
        <div class="my-rank-stat"><small>TOTAL PTS</small><b>${stats.total.toLocaleString("en-US")}</b></div>
        <div class="my-rank-stat"><small>PLAYED</small><b>${stats.played}/11</b></div>
        <div class="my-rank-stat"><small>MASCOTS</small><b>${getUnlocked().length}/6</b></div>
      </div>
      ${lastAuthError ? `<div class="dhol-modal-error">${escHtml(lastAuthError)}</div>` : ""}
      <div class="my-rank-actions">
        <button class="rank-btn" type="button" id="modal-sync-now">↻ SYNC NOW (${escHtml(syncStatus.toUpperCase())})</button>
        <a class="rank-btn ghost" href="index.html#ranks" id="modal-go-ranks">🏆 LEADERBOARD</a>
        <button class="rank-btn ghost" type="button" id="modal-sign-out">SIGN OUT</button>
      </div>
    `;

    body.querySelector("#modal-sync-now")?.addEventListener("click", async () => {
      if (!window.DHOL_AUTH) return;
      try {
        await window.DHOL_AUTH.writeProfileToCloud(collectLocalState());
        window.DHOL_SFX?.play("coin");
      } catch (err) {
        lastAuthError = err instanceof Error ? err.message : "Sync failed.";
      }
      renderModalContent();
    });
    body.querySelector("#modal-go-ranks")?.addEventListener("click", closeModal);
    body.querySelector("#modal-sign-out")?.addEventListener("click", triggerLogout);
  }

  function initLeaderboardSubscription() {
    if (!document.getElementById("ranks-board") || leaderboardUnsub) return;
    if (!window.DHOL_AUTH?.isReady?.() || !window.DHOL_AUTH?.subscribeLeaderboard) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      window.addEventListener("online", initLeaderboardSubscription, { once: true });
      return;
    }
    try {
      leaderboardUnsub = window.DHOL_AUTH.subscribeLeaderboard(entries => {
        latestLeaderboard = Array.isArray(entries) ? entries : [];
        renderRanksBoard();
      });
    } catch (err) {
      lastAuthError = err instanceof Error ? err.message : "Leaderboard unavailable.";
      renderRanksBoard();
    }
  }

  /* =========================================================
     DEVELOPER CHEAT CONSOLE (Verified Developer Account Only)
     ========================================================= */
  let devToastMsg = "";
  let devResetConfirm = false;

  function isDevSession() {
    return Boolean(window.DHOL_AUTH?.isDeveloper?.());
  }

  function maybeDevCloudSync() {
    if (devCloudSyncEnabled && isDevSession()) {
      triggerCloudSync(true);
    }
  }

  function renderDevChip() {
    const header = document.querySelector(".header");
    if (!header) return;
    const existing = document.getElementById("header-dev-chip");
    if (!isDevSession()) {
      if (existing) existing.remove();
      syncFocusBarDevBtn();
      return;
    }
    let chip = existing;
    if (!chip) {
      chip = document.createElement("button");
      chip.id = "header-dev-chip";
      chip.type = "button";
      chip.className = "dev-chip";
      chip.title = "Verified Developer Console";
      chip.textContent = "🛠 DEV";
      const authChip = document.getElementById("header-auth-chip");
      const wallet = document.getElementById("header-coin-wallet");
      if (authChip) authChip.insertAdjacentElement("afterend", chip);
      else if (wallet) wallet.insertAdjacentElement("beforebegin", chip);
      else header.appendChild(chip);

      chip.addEventListener("click", () => {
        if (!isDevSession()) return;
        devToastMsg = "";
        devResetConfirm = false;
        openModal("dev");
      });
    }
    syncFocusBarDevBtn();
  }

  function syncFocusBarDevBtn() {
    const barDevBtn = document.getElementById("focus-dev-btn");
    if (barDevBtn) barDevBtn.hidden = !isDevSession();
  }

  function setDevGameScore(gameId, scoreVal) {
    if (!GAME_MAP[gameId]) return;
    const next = Math.max(0, Math.floor(scoreVal));
    try {
      if (next > 0) localStorage.setItem(`dhol_${gameId}`, String(next));
      else localStorage.removeItem(`dhol_${gameId}`);
    } catch {}
    const highEl = document.getElementById("high");
    const params = new URLSearchParams(location.search);
    const activeId = params.get("game") || location.hash.replace("#", "") || "";
    if (highEl && activeId === gameId) {
      suppressHighReward = true;
      highEl.textContent = String(next);
      setTimeout(() => { suppressHighReward = false; }, 0);
    }
  }

  function renderDevModal(body) {
    if (!isDevSession()) {
      closeModal();
      return;
    }
    const id = getBuddy();
    const lvl = getLevelInfo(id);
    const stats = getStats();
    const daily = getDailyChallenge();
    const params = new URLSearchParams(location.search);
    const curGameId = params.get("game") || location.hash.replace("#", "") || "";
    const curGame = GAME_MAP[curGameId] || null;

    const buddyButtons = CREW_ORDER.map(bid => `
      <button class="dev-btn ${bid === id ? "active" : ""}" type="button" data-dev-buddy="${bid}">
        ${CREW[bid].name}
      </button>
    `).join("");

    body.innerHTML = `
      <span class="econ-kicker">DHØL // ✓ VERIFIED DEVELOPER SESSION</span>
      <h3 id="dhol-modal-title">DEV TOOLS &amp; CHEATS</h3>
      <p>Active: <b>${CREW[id].name} LV.${lvl.level}</b> (${lvl.xp.toLocaleString("en-US")} XP) · Coins: <b>${getCoins().toLocaleString("en-US")} 🪙</b> · Total Score: <b>${stats.total.toLocaleString("en-US")}</b></p>
      ${devToastMsg ? `<div class="dev-toast">${escHtml(devToastMsg)}</div>` : ""}

      <div class="dev-section">
        <span class="dev-section-title">01 · COINS &amp; MASCOT UNLOCKS</span>
        <div class="dev-grid">
          <button class="dev-btn gold" type="button" data-dev="coins-1k">+1,000 🪙 COINS</button>
          <button class="dev-btn gold" type="button" data-dev="coins-10k">+10,000 🪙 COINS</button>
          <button class="dev-btn lime" type="button" data-dev="unlock-all">🔓 UNLOCK ALL 6 MASCOTS</button>
          <button class="dev-btn" type="button" data-dev="coins-0">SET 0 🪙 COINS</button>
        </div>
      </div>

      <div class="dev-section">
        <span class="dev-section-title">02 · EVOLUTION XP &amp; QUICK BUDDY</span>
        <div class="dev-grid" style="margin-bottom:8px">
          <button class="dev-btn pink" type="button" data-dev="xp-500">+500 XP (${CREW[id].name})</button>
          <button class="dev-btn pink" type="button" data-dev="xp-2500">+2,500 XP (${CREW[id].name})</button>
          <button class="dev-btn gold" type="button" data-dev="max-active">★ LV.5 TITAN (${CREW[id].name})</button>
          <button class="dev-btn gold" type="button" data-dev="max-all">★ ALL 6 LV.5 TITAN</button>
        </div>
        <div class="dev-buddy-row">${buddyButtons}</div>
      </div>

      <div class="dev-section">
        <span class="dev-section-title">03 · SCORES, DAILY &amp; SANDBOX SYNC</span>
        <div class="dev-grid">
          ${curGame
            ? `<button class="dev-btn lime" type="button" data-dev="score-1k">+1,000 BEST (${escHtml(curGame.short)})</button>
               <button class="dev-btn lime" type="button" data-dev="score-5k">+5,000 BEST (${escHtml(curGame.short)})</button>`
            : `<button class="dev-btn lime" type="button" data-dev="rank-3k">+3,000 TOTAL RANK PTS</button>
               <button class="dev-btn lime" type="button" data-dev="rank-10k">+10,000 TOTAL RANK PTS</button>`}
          <button class="dev-btn" type="button" data-dev="clear-daily">🏆 CLEAR DAILY (${escHtml(daily.game.short)})</button>
          <button class="dev-btn ${devCloudSyncEnabled ? "gold" : ""}" type="button" data-dev="toggle-cloud-sync">
            ${devCloudSyncEnabled ? "☁ CLOUD SYNC: ON (LIVE)" : "🛡 CLOUD SYNC: OFF (SANDBOX)"}
          </button>
          <button class="dev-btn" type="button" data-dev="force-sync" style="grid-column:1/-1">☁ FORCE CLOUD SYNC NOW</button>
          <button class="dev-btn danger ${devResetConfirm ? "confirming" : ""}" type="button" data-dev="reset-all" style="grid-column:1/-1">
            ${devResetConfirm ? "⚠ CLICK AGAIN TO CONFIRM FULL RESET" : "🗑 RESET ALL LOCAL PROGRESS"}
          </button>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-dev-buddy]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (!isDevSession()) {
          closeModal();
          return;
        }
        const bid = btn.dataset.devBuddy;
        const list = getUnlocked();
        if (!list.includes(bid)) {
          list.push(bid);
          try { localStorage.setItem(UNLOCKED_KEY, JSON.stringify([...new Set(list)])); } catch {}
        }
        setBuddy(bid, !devCloudSyncEnabled);
        maybeDevCloudSync();
        playMascotSfx(bid);
        devToastMsg = `Switched buddy to ${CREW[bid].name}.`;
        refreshAllArcadeUi();
        renderModalContent();
      });
    });

    body.querySelectorAll("[data-dev]").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!isDevSession()) {
          closeModal();
          return;
        }
        const act = btn.dataset.dev;
        const activeId = getBuddy();
        devResetConfirm = act === "reset-all" ? !devResetConfirm : false;
        const skipSync = !devCloudSyncEnabled;

        if (act === "toggle-cloud-sync") {
          devCloudSyncEnabled = !devCloudSyncEnabled;
          devToastMsg = devCloudSyncEnabled
            ? "Cloud Sync ON: Cheat changes will sync to leaderboard."
            : "Sandbox Mode ON: Cheat changes stay local only.";
          renderModalContent();
          return;
        } else if (act === "coins-1k") {
          setCoins(getCoins() + 1000, skipSync);
          maybeDevCloudSync();
          devToastMsg = "+1,000 Coins added!";
        } else if (act === "coins-10k") {
          setCoins(getCoins() + 10000, skipSync);
          maybeDevCloudSync();
          devToastMsg = "+10,000 Coins added!";
        } else if (act === "coins-0") {
          setCoins(0, skipSync);
          maybeDevCloudSync();
          devToastMsg = "Coins set to 0.";
        } else if (act === "unlock-all") {
          try { localStorage.setItem(UNLOCKED_KEY, JSON.stringify([...CREW_ORDER])); } catch {}
          maybeDevCloudSync();
          devToastMsg = "All 6 mascots unlocked!";
        } else if (act === "xp-500") {
          try { localStorage.setItem(XP_PREFIX + activeId, String(getXp(activeId) + 500)); } catch {}
          maybeDevCloudSync();
          devToastMsg = `+500 XP granted to ${CREW[activeId].name}.`;
        } else if (act === "xp-2500") {
          try { localStorage.setItem(XP_PREFIX + activeId, String(getXp(activeId) + 2500)); } catch {}
          maybeDevCloudSync();
          devToastMsg = `+2,500 XP granted to ${CREW[activeId].name}.`;
        } else if (act === "max-active") {
          try { localStorage.setItem(XP_PREFIX + activeId, "9500"); } catch {}
          maybeDevCloudSync();
          devToastMsg = `${CREW[activeId].name} evolved to LV.5 TITAN!`;
        } else if (act === "max-all") {
          try {
            localStorage.setItem(UNLOCKED_KEY, JSON.stringify([...CREW_ORDER]));
            for (const bid of CREW_ORDER) {
              localStorage.setItem(XP_PREFIX + bid, "9500");
            }
          } catch {}
          maybeDevCloudSync();
          devToastMsg = "All 6 mascots unlocked & evolved to LV.5 TITAN!";
        } else if (act === "score-1k" && curGame) {
          setDevGameScore(curGame.id, readScore(curGame.id) + 1000);
          maybeDevCloudSync();
          devToastMsg = `+1,000 Best Score added to ${curGame.short}!`;
        } else if (act === "score-5k" && curGame) {
          setDevGameScore(curGame.id, readScore(curGame.id) + 5000);
          maybeDevCloudSync();
          devToastMsg = `+5,000 Best Score added to ${curGame.short}!`;
        } else if (act === "rank-3k") {
          for (let i = 0; i < 6; i++) {
            const g = GAMES[i];
            setDevGameScore(g.id, readScore(g.id) + 500);
          }
          maybeDevCloudSync();
          devToastMsg = "+3,000 total score added across 6 games!";
        } else if (act === "rank-10k") {
          for (let i = 0; i < 10; i++) {
            const g = GAMES[i];
            setDevGameScore(g.id, readScore(g.id) + 1000);
          }
          maybeDevCloudSync();
          devToastMsg = "+10,000 total score added across 10 games!";
        } else if (act === "clear-daily") {
          const curBest = readScore(daily.game.id);
          if (curBest < daily.target) setDevGameScore(daily.game.id, daily.target);
          try { localStorage.setItem(XP_PREFIX + activeId, String(getXp(activeId) + 120)); } catch {}
          setCoins(getCoins() + 100, skipSync);
          maybeDevCloudSync();
          devToastMsg = `Daily (${daily.game.short}) cleared! +120 XP & +100 🪙.`;
        } else if (act === "force-sync") {
          if (!window.DHOL_AUTH?.getUser() || !isDevSession()) {
            devToastMsg = "Login with verified developer Google account first.";
          } else {
            try {
              await window.DHOL_AUTH.writeProfileToCloud(collectLocalState());
              devToastMsg = "Cloud profile & leaderboard synced!";
            } catch (err) {
              devToastMsg = err instanceof Error ? err.message : "Sync failed.";
            }
          }
        } else if (act === "reset-all") {
          if (devResetConfirm) {
            devToastMsg = "Click Reset once more to confirm.";
            renderModalContent();
            return;
          }
          resetProgressState();
          maybeDevCloudSync();
          devToastMsg = "All local progress reset to starter state.";
        }

        window.DHOL_SFX?.play("coin");
        refreshAllArcadeUi();
        renderModalContent();
      });
    });
  }

  /* =========================================================
     FOCUS / FULL-SCREEN PLAY MODE (game.html)
     ========================================================= */
  function setupFocusMode() {
    const cabinet = document.querySelector(".cabinet");
    const mount = document.getElementById("mount");
    const focusToggleBtn = document.getElementById("focus-toggle");
    if (!cabinet || !mount || !focusToggleBtn) return;

    let bar = document.getElementById("focus-exit-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "focus-exit-bar";
      bar.className = "focus-bar";
      bar.innerHTML = `
        <div class="focus-bar-left">
          <span class="focus-bar-title" id="focus-game-title">DHØL ARCADE</span>
          <span class="focus-bar-best">BEST <b id="focus-high">${escHtml(document.getElementById("high")?.textContent || "0")}</b></span>
        </div>
        <div class="focus-bar-actions">
          <button class="focus-bar-btn mabar" id="focus-mabar-btn" type="button">⚔ MABAR</button>
          <button class="focus-bar-btn dev" id="focus-dev-btn" type="button" ${isDevSession() ? "" : "hidden"}>🛠 DEV</button>
          <button class="focus-bar-btn" id="focus-sfx-btn" type="button">${isSfxOn() ? "🔊 SFX" : "🔇 MUTE"}</button>
          <button class="focus-bar-btn" id="focus-native-btn" type="button" title="Toggle OS Fullscreen">⛶ FULLSCREEN</button>
          <button class="focus-bar-btn exit" id="focus-exit-btn" type="button">✕ EXIT FOCUS (ESC)</button>
        </div>
      `;
      cabinet.insertAdjacentElement("afterbegin", bar);
    }

    const syncBarInfo = () => {
      const titleEl = document.getElementById("title");
      const barTitle = document.getElementById("focus-game-title");
      if (titleEl && barTitle) barTitle.textContent = titleEl.textContent || "DHØL ARCADE";
      const highEl = document.getElementById("high");
      const barHigh = document.getElementById("focus-high");
      if (highEl && barHigh) barHigh.textContent = highEl.textContent || "0";
      const sfxBtn = document.getElementById("focus-sfx-btn");
      if (sfxBtn) sfxBtn.textContent = isSfxOn() ? "🔊 SFX" : "🔇 MUTE";
      syncFocusBarDevBtn();
    };

    const fitCanvasToViewport = () => {
      const canvas = mount.querySelector("canvas");
      if (!canvas) return;
      const playUi = mount.querySelector(".play-ui");
      const wrap = canvas.parentElement && canvas.parentElement !== playUi ? canvas.parentElement : null;

      if (document.documentElement.dataset.focusMode !== "on") {
        canvas.style.width = "";
        canvas.style.height = "";
        if (wrap) wrap.style.width = "";
        return;
      }

      const screenEl = mount.querySelector(".screen") || mount;
      const screenRect = screenEl.getBoundingClientRect();
      let usedH = 20;
      if (playUi) {
        for (const child of playUi.children) {
          if (child === canvas || child.contains(canvas)) continue;
          const cs = getComputedStyle(child);
          if (cs.display === "none") continue;
          usedH += child.getBoundingClientRect().height
            + (parseFloat(cs.marginTop) || 0)
            + (parseFloat(cs.marginBottom) || 0);
        }
      }

      const cw = Number(canvas.width) || 720;
      const ch = Number(canvas.height) || 480;
      const availW = Math.max(200, (screenRect.width || window.innerWidth) - 24);
      const availH = Math.max(180, (screenRect.height || (window.innerHeight - 64)) - usedH);
      const scale = Math.min(availW / cw, availH / ch);
      const targetW = Math.max(180, Math.floor(cw * scale));
      const targetH = Math.max(140, Math.floor(ch * scale));

      canvas.style.width = `${targetW}px`;
      canvas.style.height = `${targetH}px`;
      if (wrap) {
        wrap.style.width = `${targetW}px`;
        wrap.style.maxWidth = "100%";
      }
    };

    const setFocusMode = (on, attemptNative = false) => {
      document.documentElement.dataset.focusMode = on ? "on" : "off";
      focusToggleBtn.setAttribute("aria-pressed", String(on));
      focusToggleBtn.textContent = on ? "✕ EXIT FOCUS" : "⛶ FOCUS FULL";
      syncBarInfo();
      requestAnimationFrame(() => {
        fitCanvasToViewport();
        setTimeout(fitCanvasToViewport, 80);
      });

      if (on && attemptNative && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (!on && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    };

    focusToggleBtn.addEventListener("click", e => {
      e.currentTarget.blur();
      const next = document.documentElement.dataset.focusMode !== "on";
      setFocusMode(next, true);
    });

    document.getElementById("focus-exit-btn")?.addEventListener("click", () => {
      setFocusMode(false, false);
    });

    document.getElementById("focus-native-btn")?.addEventListener("click", e => {
      e.currentTarget.blur();
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    });

    document.getElementById("focus-sfx-btn")?.addEventListener("click", e => {
      e.currentTarget.blur();
      toggleSfxGlobal();
      const mainSfx = document.getElementById("sfx-toggle");
      if (mainSfx) {
        const on = isSfxOn();
        mainSfx.textContent = on ? "🔊 SFX ON" : "🔇 SFX OFF";
        mainSfx.classList.toggle("muted", !on);
        mainSfx.setAttribute("aria-pressed", String(on));
      }
      syncBarInfo();
    });

    document.getElementById("focus-dev-btn")?.addEventListener("click", () => {
      devToastMsg = "";
      devResetConfirm = false;
      openModal("dev");
    });

    document.getElementById("focus-mabar-btn")?.addEventListener("click", () => {
      openModal("mabar");
    });

    window.addEventListener("resize", fitCanvasToViewport);
    window.addEventListener("orientationchange", () => setTimeout(fitCanvasToViewport, 120));
    document.addEventListener("fullscreenchange", () => setTimeout(fitCanvasToViewport, 80));
    window.addEventListener("keydown", e => {
      const active = document.activeElement;
      if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable)) return;

      if (e.key === "Escape" && document.documentElement.dataset.focusMode === "on") {
        const modal = document.getElementById("dhol-modal-backdrop");
        if (!modal || modal.hidden) {
          e.preventDefault();
          setFocusMode(false, false);
        }
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "f") {
        const modal = document.getElementById("dhol-modal-backdrop");
        if (modal && !modal.hidden) return;
        e.preventDefault();
        const next = document.documentElement.dataset.focusMode !== "on";
        setFocusMode(next, true);
      }
    });

    const mountObs = new MutationObserver(() => {
      syncBarInfo();
      fitCanvasToViewport();
    });
    mountObs.observe(mount, { childList: true, subtree: true });

    const highEl = document.getElementById("high");
    if (highEl) {
      new MutationObserver(syncBarInfo).observe(highEl, { childList: true, characterData: true, subtree: true });
    }
    const titleEl = document.getElementById("title");
    if (titleEl) {
      new MutationObserver(syncBarInfo).observe(titleEl, { childList: true, characterData: true, subtree: true });
    }
  }

  /* =========================================================
     MABAR MULTIPLAYER ENGINE (Real-Time Rooms & Score Sprint)
     ========================================================= */
  function normalizeMabarCode(raw) {
    return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  }

  function getStoredMabarRoom() {
    const params = new URLSearchParams(location.search);
    const fromUrl = normalizeMabarCode(params.get("room") || "");
    if (fromUrl.length === 6) return fromUrl;
    try {
      const saved = normalizeMabarCode(sessionStorage.getItem(MABAR_ROOM_KEY) || "");
      return saved.length === 6 ? saved : "";
    } catch {
      return "";
    }
  }

  function setStoredMabarRoom(code) {
    const clean = normalizeMabarCode(code);
    activeMabarRoomId = clean.length === 6 ? clean : "";
    try {
      if (activeMabarRoomId) sessionStorage.setItem(MABAR_ROOM_KEY, activeMabarRoomId);
      else sessionStorage.removeItem(MABAR_ROOM_KEY);
    } catch {}
  }

  function getBuddyMetaForMabar() {
    const id = getBuddy();
    return { activeBuddy: id, buddyLevel: getLevel(id) };
  }

  function formatMabarClock(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }

  function getMabarRemainingSec(room) {
    if (!room) return 0;
    const dur = Math.max(30, Math.min(300, Number(room.durationSec) || 90));
    if (room.status !== "playing") return room.status === "finished" ? 0 : dur;
    const startMs = room.startedAt?.toMillis ? room.startedAt.toMillis() : Date.now();
    const elapsed = Math.max(0, Math.floor((Date.now() - startMs) / 1000));
    return Math.max(0, dur - elapsed);
  }

  function getMabarShareUrl(room) {
    const gameId = GAME_MAP[room?.gameId] ? room.gameId : "neon";
    const roomId = normalizeMabarCode(room?.roomId || activeMabarRoomId);
    const base = location.origin && location.origin !== "null"
      ? location.origin
      : location.href.replace(/\/[^/]*(\?.*)?$/, "");
    return `${base}/game.html?game=${encodeURIComponent(gameId)}&room=${encodeURIComponent(roomId)}`;
  }

  function stopOpenRoomsSubscription() {
    if (mabarOpenUnsub) {
      mabarOpenUnsub();
      mabarOpenUnsub = null;
    }
  }

  function teardownMabarSubscriptions() {
    stopOpenRoomsSubscription();
    if (mabarRoomUnsub) {
      mabarRoomUnsub();
      mabarRoomUnsub = null;
    }
    if (mabarTickTimer) {
      clearInterval(mabarTickTimer);
      mabarTickTimer = null;
    }
    if (mabarSyncTimer) {
      clearTimeout(mabarSyncTimer);
      mabarSyncTimer = null;
    }
    mabarRoomData = null;
    mabarPlayers = [];
    mabarOpenRooms = [];
    mabarBestScore = 0;
    mabarLastSyncedScore = -1;
  }

  function subscribeOpenRoomsIfNeeded() {
    const authApi = window.DHOL_AUTH;
    const user = authApi?.getUser?.();
    if (!user || !user.emailVerified || !authApi?.subscribeOpenMabarRooms) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    const needsOpenLobby = Boolean(document.getElementById("mabar-lobby-mount")) || activeModalKind === "mabar";
    if (!needsOpenLobby || mabarOpenUnsub) return;

    try {
      mabarOpenUnsub = authApi.subscribeOpenMabarRooms(
        rooms => {
          mabarOpenRooms = Array.isArray(rooms) ? rooms : [];
          renderMabarUi();
        },
        err => {
          mabarError = err instanceof Error ? err.message : "Gagal memuat daftar room.";
          renderMabarUi();
        }
      );
    } catch {}
  }

  function grantMabarRewardsOnce(room, players) {
    const user = window.DHOL_AUTH?.getUser?.();
    if (!user || !room?.roomId || !Array.isArray(players)) return null;
    const inMatch = players.some(p => p.uid === user.uid);
    if (!inMatch) return null;

    const rKey = `${MABAR_REWARD_PREFIX}${room.roomId}`;
    try {
      if (localStorage.getItem(rKey)) return null;
      localStorage.setItem(rKey, "1");
    } catch {
      return null;
    }

    const isWinner = players.length >= 2 && room.winnerUid === user.uid && Number(room.winnerScore) > 0;
    const baseCoins = isWinner ? 60 : 25;
    const baseXp = isWinner ? 80 : 40;
    const buddyId = getBuddy();
    const coinMult = buddyId === "nova" ? 1.35 : 1;
    const coinsEarned = Math.round(baseCoins * coinMult);
    addCoins(coinsEarned);
    const xpRes = addXp(buddyId, baseXp);
    window.DHOL_SFX?.play(isWinner ? "victory" : "coin");
    refreshAllArcadeUi();
    return { isWinner, coinsEarned, xpEarned: xpRes.actualGain || baseXp };
  }

  function pushMabarLiveScore(rawScore, force = false) {
    const authApi = window.DHOL_AUTH;
    if (!authApi?.syncMabarScore || !activeMabarRoomId || !mabarRoomData) return;
    if (mabarRoomData.status !== "playing") return;

    const scoreVal = Math.max(0, Math.floor(Number(rawScore) || 0));
    if (scoreVal > mabarBestScore) mabarBestScore = scoreVal;
    const targetScore = mabarBestScore;

    if (!force && targetScore <= mabarLastSyncedScore) return;
    const now = Date.now();
    const waitMs = force ? 0 : Math.max(0, 1500 - (now - mabarLastSyncAt));

    if (waitMs === 0) {
      if (mabarSyncTimer) {
        clearTimeout(mabarSyncTimer);
        mabarSyncTimer = null;
      }
      mabarLastSyncedScore = targetScore;
      mabarLastSyncAt = now;
      void authApi.syncMabarScore(activeMabarRoomId, targetScore, force, getBuddyMetaForMabar()).catch(() => {});
      return;
    }

    if (!mabarSyncTimer) {
      mabarSyncTimer = setTimeout(() => {
        mabarSyncTimer = null;
        if (!activeMabarRoomId || mabarRoomData?.status !== "playing") return;
        mabarLastSyncedScore = mabarBestScore;
        mabarLastSyncAt = Date.now();
        void authApi.syncMabarScore(activeMabarRoomId, mabarBestScore, false, getBuddyMetaForMabar()).catch(() => {});
      }, waitMs);
    }
  }

  async function finalizeMabarMatchIfDue() {
    const authApi = window.DHOL_AUTH;
    if (!authApi?.finishMabarMatch || !activeMabarRoomId || !mabarRoomData) return;
    if (mabarRoomData.status !== "playing") return;
    if (getMabarRemainingSec(mabarRoomData) > 0) return;

    // Flush final score before picking winner
    const sorted = [...mabarPlayers].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
    const user = authApi.getUser();
    const myBest = mabarBestScore;
    if (user) {
      const meIdx = sorted.findIndex(p => p.uid === user.uid);
      if (meIdx >= 0 && myBest > Number(sorted[meIdx].score || 0)) {
        sorted[meIdx] = { ...sorted[meIdx], score: myBest };
        sorted.sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
      }
      try {
        await authApi.syncMabarScore(activeMabarRoomId, myBest, true, getBuddyMetaForMabar());
      } catch {}
    }
    const top = sorted[0] || {
      uid: user?.uid || "player",
      displayName: user?.displayName || "PLAYER",
      score: myBest
    };
    try {
      await authApi.finishMabarMatch(activeMabarRoomId, {
        winnerUid: String(top.uid || "player"),
        winnerName: String(top.displayName || "PLAYER"),
        winnerScore: Number(top.score || 0)
      });
    } catch {}
  }

  function attachMabarRoom(code) {
    const clean = normalizeMabarCode(code);
    const authApi = window.DHOL_AUTH;
    if (!clean || !authApi?.subscribeMabarRoom) return;
    if (mabarRoomUnsub) {
      mabarRoomUnsub();
      mabarRoomUnsub = null;
    }
    if (mabarTickTimer) {
      clearInterval(mabarTickTimer);
      mabarTickTimer = null;
    }

    setStoredMabarRoom(clean);
    mabarBestScore = 0;
    mabarLastSyncedScore = -1;
    mabarFinishedPopupShown = "";

    mabarRoomUnsub = authApi.subscribeMabarRoom(
      clean,
      room => {
        if (!room) {
          setStoredMabarRoom("");
          mabarRoomData = null;
          mabarPlayers = [];
          mabarError = "Room sudah ditutup atau tidak ditemukan.";
          renderMabarUi();
          return;
        }
        mabarRoomData = room;

        if (room.status === "playing") {
          const isGamePage = Boolean(document.getElementById("mount"));
          const pageGame = new URLSearchParams(location.search).get("game") || "";
          const pageRoom = normalizeMabarCode(new URLSearchParams(location.search).get("room") || "");
          if (!isGamePage || pageGame !== room.gameId || pageRoom !== room.roomId) {
            location.href = `game.html?game=${encodeURIComponent(room.gameId)}&room=${encodeURIComponent(room.roomId)}`;
            return;
          }
          if (!mabarTickTimer) {
            mabarTickTimer = setInterval(() => {
              const clockEl = document.getElementById("mabar-live-clock");
              if (clockEl && mabarRoomData) {
                clockEl.textContent = formatMabarClock(getMabarRemainingSec(mabarRoomData));
              }
              if (mabarRoomData?.status === "playing" && getMabarRemainingSec(mabarRoomData) <= 0) {
                clearInterval(mabarTickTimer);
                mabarTickTimer = null;
                void finalizeMabarMatchIfDue();
              }
            }, 500);
          }
        } else if (mabarTickTimer) {
          clearInterval(mabarTickTimer);
          mabarTickTimer = null;
        }

        if (room.status === "finished") {
          grantMabarRewardsOnce(room, mabarPlayers);
          if (document.getElementById("mount") && mabarFinishedPopupShown !== room.roomId) {
            mabarFinishedPopupShown = room.roomId;
            openModal("mabar");
          }
        }
        renderMabarUi();
      },
      players => {
        mabarPlayers = Array.isArray(players) ? players : [];
        if (mabarRoomData?.status === "finished") {
          grantMabarRewardsOnce(mabarRoomData, mabarPlayers);
        }
        renderMabarUi();
      },
      err => {
        mabarError = err instanceof Error ? err.message : "Koneksi Mabar terganggu.";
        renderMabarUi();
      }
    );
  }

  async function initMabarForAuthenticatedUser() {
    const authApi = window.DHOL_AUTH;
    const user = authApi?.getUser?.();
    if (!user || !user.emailVerified) return;

    subscribeOpenRoomsIfNeeded();

    const params = new URLSearchParams(location.search);
    const urlRoom = normalizeMabarCode(params.get("room") || "");
    const targetRoom = urlRoom.length === 6 ? urlRoom : getStoredMabarRoom();

    if (targetRoom && targetRoom !== activeMabarRoomId) {
      if (urlRoom.length === 6 && mabarAutoJoinTarget !== urlRoom) {
        mabarAutoJoinTarget = urlRoom;
        try {
          await authApi.joinMabarRoom(urlRoom, getBuddyMetaForMabar());
          attachMabarRoom(urlRoom);
        } catch (err) {
          mabarError = err instanceof Error ? err.message : "Gagal bergabung ke room.";
          setStoredMabarRoom("");
          renderMabarUi();
        }
      } else {
        attachMabarRoom(targetRoom);
      }
    }
    renderMabarUi();
  }

  async function handleCreateMabarRoom(gameId, durationSec, isPublic) {
    const authApi = window.DHOL_AUTH;
    if (!authApi?.createMabarRoom || mabarBusy) return;
    mabarBusy = true;
    mabarError = "";
    renderMabarUi();
    try {
      const g = GAME_MAP[gameId] || GAMES[0];
      const res = await authApi.createMabarRoom({
        gameId: g.id,
        gameTitle: g.title,
        durationSec,
        isPublic,
        ...getBuddyMetaForMabar()
      });
      window.DHOL_SFX?.play("coin");
      attachMabarRoom(res.roomId);
      if (document.getElementById("mount") && g.id !== (new URLSearchParams(location.search).get("game") || "")) {
        location.href = `game.html?game=${encodeURIComponent(g.id)}&room=${encodeURIComponent(res.roomId)}`;
      }
    } catch (err) {
      mabarError = err instanceof Error ? err.message : "Gagal membuat room.";
    } finally {
      mabarBusy = false;
      renderMabarUi();
    }
  }

  async function handleJoinMabarRoom(codeInput) {
    const authApi = window.DHOL_AUTH;
    if (!authApi?.joinMabarRoom || mabarBusy) return;
    const code = normalizeMabarCode(codeInput);
    if (code.length !== 6) {
      mabarError = "Masukkan 6 karakter kode room (contoh: AB12CD).";
      renderMabarUi();
      return;
    }
    mabarBusy = true;
    mabarError = "";
    renderMabarUi();
    try {
      const res = await authApi.joinMabarRoom(code, getBuddyMetaForMabar());
      window.DHOL_SFX?.play("coin");
      attachMabarRoom(res.roomId);
      const isGamePage = Boolean(document.getElementById("mount"));
      if (isGamePage && res.room?.gameId) {
        const curGame = new URLSearchParams(location.search).get("game") || "";
        if (curGame !== res.room.gameId || normalizeMabarCode(new URLSearchParams(location.search).get("room") || "") !== res.roomId) {
          location.href = `game.html?game=${encodeURIComponent(res.room.gameId)}&room=${encodeURIComponent(res.roomId)}`;
        }
      }
    } catch (err) {
      mabarError = err instanceof Error ? err.message : "Gagal bergabung ke room.";
    } finally {
      mabarBusy = false;
      renderMabarUi();
    }
  }

  async function handleLeaveMabarRoom() {
    const authApi = window.DHOL_AUTH;
    const code = activeMabarRoomId;
    if (!code) return;
    mabarBusy = true;
    mabarError = "";
    try {
      if (mabarRoomData?.status === "waiting" && authApi?.leaveMabarRoom) {
        await authApi.leaveMabarRoom(code);
      }
    } catch (err) {
      mabarError = err instanceof Error ? err.message : "Gagal keluar dari room.";
    } finally {
      if (mabarRoomUnsub) {
        mabarRoomUnsub();
        mabarRoomUnsub = null;
      }
      if (mabarTickTimer) {
        clearInterval(mabarTickTimer);
        mabarTickTimer = null;
      }
      setStoredMabarRoom("");
      mabarRoomData = null;
      mabarPlayers = [];
      mabarBusy = false;
      subscribeOpenRoomsIfNeeded();
      renderMabarUi();
    }
  }

  function copyMabarInvite(room) {
    const url = getMabarShareUrl(room);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        mabarCopied = true;
        renderMabarUi();
        setTimeout(() => { mabarCopied = false; renderMabarUi(); }, 1800);
      }).catch(() => {});
    }
  }

  function buildMabarRoomViewHtml(room, players, user) {
    const isHost = user && room.hostUid === user.uid;
    const me = user ? players.find(p => p.uid === user.uid) : null;
    const myReady = Boolean(me?.ready);
    const readyCount = players.filter(p => p.ready).length;
    const status = String(room.status || "waiting");
    const gameMeta = GAME_MAP[room.gameId] || GAMES[0];
    const remaining = getMabarRemainingSec(room);
    const shareUrl = getMabarShareUrl(room);

    const gameOpts = GAMES.map(g =>
      `<option value="${g.id}" ${g.id === room.gameId ? "selected" : ""}>${escHtml(g.title)}</option>`
    ).join("");
    const durOpts = [60, 90, 180].map(sec =>
      `<option value="${sec}" ${Number(room.durationSec) === sec ? "selected" : ""}>${sec}s (${sec === 60 ? "Blitz" : sec === 90 ? "Standard" : "Marathon"})</option>`
    ).join("");

    const playersHtml = players.map((p, idx) => {
      const isMe = user && p.uid === user.uid;
      const isSeatHost = p.uid === room.hostUid;
      const photo = safeAvatarUrl(p.photoURL);
      const avatar = photo
        ? `<img class="mabar-p-avatar" src="${escHtml(photo)}" alt="" referrerpolicy="no-referrer">`
        : `<span class="mabar-p-avatar">${escHtml(String(p.displayName || "P").charAt(0).toUpperCase())}</span>`;
      const buddyName = CREW[p.activeBuddy]?.name || "BIT";
      const buddyLv = Math.max(1, Math.min(5, Number(p.buddyLevel) || 1));
      const rightBadge = status === "waiting"
        ? `<span class="mabar-p-badge ${p.ready ? "is-ready" : ""}">${p.ready ? "✓ READY" : "⏳ WAIT"}</span>`
        : `<span class="mabar-p-score ${idx === 0 ? "top" : ""}">${idx === 0 ? "👑 " : ""}${Number(p.score || 0).toLocaleString("en-US")}${gameMeta.unit === "m" ? "m" : ""}</span>`;
      return `
        <div class="mabar-player-row ${isMe ? "is-me" : ""}">
          <div class="mabar-player-left">
            ${avatar}
            <div class="mabar-player-meta">
              <strong>${escHtml(p.displayName || "PLAYER")}${isMe ? " (YOU)" : ""}${isSeatHost ? " · HOST" : ""}</strong>
              <span>${escHtml(buddyName)} LV.${buddyLv}</span>
            </div>
          </div>
          ${rightBadge}
        </div>
      `;
    }).join("");

    const sorted = [...players].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
    const winner = sorted[0];

    return `
      <div class="mabar-room-panel">
        <div class="mabar-room-top">
          <div>
            <span class="econ-kicker">${room.isPublic ? "🌐 PUBLIC ROOM" : "🔒 PRIVATE ROOM"} · ${players.length}/${Number(room.maxPlayers || 4)} PLAYERS</span>
            <div class="mabar-code-row">
              <strong class="mabar-code">${escHtml(room.roomId)}</strong>
              <button class="mabar-mini-btn" type="button" data-mabar-act="copy">${mabarCopied ? "✓ COPIED!" : "📋 COPY LINK"}</button>
            </div>
          </div>
          <div class="mabar-status-pill status-${escHtml(status)}">
            ${status === "waiting" ? `WAITING (${readyCount}/${players.length} READY)` : status === "playing" ? `LIVE · ⏱ ${formatMabarClock(remaining)}` : "🏆 MATCH FINISHED"}
          </div>
        </div>

        <div class="mabar-share-box">
          <small>INVITE LINK:</small>
          <input type="text" readonly value="${escHtml(shareUrl)}" aria-label="Mabar invite link" onclick="this.select()">
        </div>

        ${status === "waiting" && isHost ? `
          <div class="mabar-settings-grid">
            <label>GAME
              <select id="mabar-host-game">${gameOpts}</select>
            </label>
            <label>DURATION
              <select id="mabar-host-dur">${durOpts}</select>
            </label>
            <label>VISIBILITY
              <select id="mabar-host-vis">
                <option value="public" ${room.isPublic ? "selected" : ""}>PUBLIC LOBBY</option>
                <option value="private" ${!room.isPublic ? "selected" : ""}>PRIVATE CODE</option>
              </select>
            </label>
          </div>
        ` : `
          <div class="mabar-match-meta">
            <span>GAME: <b>${escHtml(gameMeta.title)}</b></span>
            <span>DURATION: <b>${Number(room.durationSec || 90)}s</b></span>
            <span>REWARD: <b>WIN +60 🪙 · PLAY +25 🪙</b></span>
          </div>
        `}

        ${status === "finished" ? `
          <div class="mabar-result-banner">
            <span class="econ-kicker">FINAL RESULT</span>
            <h4>🏆 ${escHtml(room.winnerName || winner?.displayName || "WINNER")} WINS (${Number(room.winnerScore ?? winner?.score ?? 0).toLocaleString("en-US")}${gameMeta.unit === "m" ? "m" : " PTS"})</h4>
            <p>${players.length >= 2 ? "Bonus Mabar Coins & Mascot XP telah ditambahkan ke akunmu!" : "Main minimal 2 pemain untuk klaim hadiah juara penuh."}</p>
          </div>
        ` : ""}

        <div class="mabar-player-list">${playersHtml}</div>

        ${mabarError ? `<div class="dhol-modal-error">${escHtml(mabarError)}</div>` : ""}

        <div class="mabar-room-actions">
          ${status === "waiting" ? `
            <button class="rank-btn ${myReady ? "ghost" : ""}" type="button" data-mabar-act="ready" ${mabarBusy ? "disabled" : ""}>
              ${myReady ? "✓ READY (TAP TO UNREADY)" : "TAP READY"}
            </button>
            ${isHost ? `
              <button class="rank-btn pink" type="button" data-mabar-act="start" ${mabarBusy || players.length < 2 ? "disabled" : ""}>
                ${players.length < 2 ? "WAIT 2+ PLAYERS..." : "▶ START MABAR!"}
              </button>
            ` : `
              <a class="rank-btn ghost" href="game.html?game=${encodeURIComponent(room.gameId)}&room=${encodeURIComponent(room.roomId)}">OPEN GAME CABINET →</a>
            `}
            <button class="rank-btn ghost" type="button" data-mabar-act="leave" ${mabarBusy ? "disabled" : ""}>LEAVE ROOM</button>
          ` : status === "playing" ? `
            <a class="rank-btn pink" href="game.html?game=${encodeURIComponent(room.gameId)}&room=${encodeURIComponent(room.roomId)}">🚀 ENTER LIVE MATCH →</a>
            <button class="rank-btn ghost" type="button" data-mabar-act="leave">EXIT VIEW</button>
          ` : `
            ${isHost ? `<button class="rank-btn pink" type="button" data-mabar-act="rematch" ${mabarBusy ? "disabled" : ""}>⚔ REMATCH (NEW ROOM)</button>` : ""}
            <button class="rank-btn ghost" type="button" data-mabar-act="leave">BACK TO LOBBY</button>
          `}
        </div>
      </div>
    `;
  }

  function buildMabarLobbyHtml(defaultGameId) {
    const gameOpts = GAMES.map(g =>
      `<option value="${g.id}" ${g.id === defaultGameId ? "selected" : ""}>${escHtml(g.title)} (${escHtml(g.cat.toUpperCase())})</option>`
    ).join("");

    const openHtml = mabarOpenRooms.length
      ? mabarOpenRooms.map(r => {
          const g = GAME_MAP[r.gameId] || GAMES[0];
          const count = Number(r.playerCount || 1);
          const maxP = Number(r.maxPlayers || 4);
          return `
            <div class="mabar-open-row">
              <div class="mabar-open-info">
                <strong>${escHtml(g.title)} · <b>${escHtml(r.roomId)}</b></strong>
                <span>HOST: ${escHtml(r.hostName || "PLAYER")} · ${count}/${maxP} PLAYERS · ${Number(r.durationSec || 90)}s</span>
              </div>
              <button class="mabar-join-btn" type="button" data-mabar-join="${escHtml(r.roomId)}" ${mabarBusy || count >= maxP ? "disabled" : ""}>
                ${count >= maxP ? "FULL" : "JOIN →"}
              </button>
            </div>
          `;
        }).join("")
      : `<div class="mabar-open-empty">Belum ada room publik yang menunggu. Buat room baru &amp; bagikan kodenya!</div>`;

    return `
      <div class="mabar-grid">
        <div class="mabar-card">
          <span class="econ-kicker">HOST BATTLE</span>
          <h4>CREATE MABAR ROOM</h4>
          <form class="mabar-form" data-mabar-form="create">
            <label>CHOOSE GAME
              <select name="gameId">${gameOpts}</select>
            </label>
            <div class="mabar-form-row">
              <label>DURATION
                <select name="durationSec">
                  <option value="60">60s Blitz</option>
                  <option value="90" selected>90s Standard</option>
                  <option value="180">180s Marathon</option>
                </select>
              </label>
              <label>ROOM TYPE
                <select name="isPublic">
                  <option value="public" selected>🌐 Public Lobby</option>
                  <option value="private">🔒 Private Code</option>
                </select>
              </label>
            </div>
            <button class="rank-btn pink" type="submit" ${mabarBusy ? "disabled" : ""}>⚔ CREATE MABAR ROOM</button>
          </form>
        </div>
        <div class="mabar-card">
          <span class="econ-kicker">JOIN FRIEND</span>
          <h4>ENTER ROOM CODE</h4>
          <form class="mabar-join-form" data-mabar-form="join">
            <input name="code" type="text" maxlength="6" placeholder="KODE 6 DIGIT (MIS. AB12CD)" autocomplete="off" spellcheck="false" required>
            <button class="rank-btn" type="submit" ${mabarBusy ? "disabled" : ""}>JOIN →</button>
          </form>
          <div class="mabar-open-head"><span>🌐 OPEN PUBLIC ROOMS</span><span>LIVE</span></div>
          <div class="mabar-open-list">${openHtml}</div>
        </div>
      </div>
      ${mabarError ? `<div class="dhol-modal-error" style="margin-top:12px">${escHtml(mabarError)}</div>` : ""}
    `;
  }

  function wireMabarHandlers(container) {
    if (!container) return;
    const authApi = window.DHOL_AUTH;

    container.querySelector('[data-mabar-act="login"]')?.addEventListener("click", triggerGoogleLogin);
    container.querySelector('[data-mabar-act="copy"]')?.addEventListener("click", () => {
      if (mabarRoomData) copyMabarInvite(mabarRoomData);
    });
    container.querySelector('[data-mabar-act="leave"]')?.addEventListener("click", () => {
      void handleLeaveMabarRoom();
    });
    container.querySelector('[data-mabar-act="ready"]')?.addEventListener("click", async () => {
      if (!authApi?.setMabarReady || !activeMabarRoomId) return;
      const user = authApi.getUser();
      const me = user ? mabarPlayers.find(p => p.uid === user.uid) : null;
      await authApi.setMabarReady(activeMabarRoomId, !me?.ready, getBuddyMetaForMabar());
    });
    container.querySelector('[data-mabar-act="start"]')?.addEventListener("click", async () => {
      if (!authApi?.startMabarMatch || !activeMabarRoomId) return;
      mabarBusy = true;
      renderMabarUi();
      try {
        await authApi.startMabarMatch(activeMabarRoomId);
      } catch (err) {
        mabarError = err instanceof Error ? err.message : "Gagal memulai Mabar.";
      } finally {
        mabarBusy = false;
        renderMabarUi();
      }
    });
    container.querySelector('[data-mabar-act="rematch"]')?.addEventListener("click", async () => {
      const prevGame = mabarRoomData?.gameId || "neon";
      const prevDur = Number(mabarRoomData?.durationSec) || 90;
      const prevPub = mabarRoomData?.isPublic !== false;
      await handleLeaveMabarRoom();
      await handleCreateMabarRoom(prevGame, prevDur, prevPub);
    });

    const hostGame = container.querySelector("#mabar-host-game");
    const hostDur = container.querySelector("#mabar-host-dur");
    const hostVis = container.querySelector("#mabar-host-vis");
    if (hostGame && hostDur && hostVis) {
      const pushSettings = () => {
        const gid = hostGame.value;
        const g = GAME_MAP[gid] || GAMES[0];
        void authApi?.updateMabarRoomSettings?.(activeMabarRoomId, {
          gameId: g.id,
          gameTitle: g.title,
          durationSec: Number(hostDur.value) || 90,
          isPublic: hostVis.value === "public"
        });
      };
      hostGame.addEventListener("change", pushSettings);
      hostDur.addEventListener("change", pushSettings);
      hostVis.addEventListener("change", pushSettings);
    }

    container.querySelector('[data-mabar-form="create"]')?.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      void handleCreateMabarRoom(
        String(fd.get("gameId") || "neon"),
        Number(fd.get("durationSec") || 90),
        String(fd.get("isPublic")) === "public"
      );
    });

    container.querySelector('[data-mabar-form="join"]')?.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      void handleJoinMabarRoom(String(fd.get("code") || ""));
    });

    container.querySelectorAll("[data-mabar-join]").forEach(btn => {
      btn.addEventListener("click", () => {
        void handleJoinMabarRoom(btn.dataset.mabarJoin || "");
      });
    });
  }

  function renderMabarModal(body) {
    const user = window.DHOL_AUTH?.getUser() || null;
    const pageGame = new URLSearchParams(location.search).get("game") || "";
    const defaultGameId = GAME_MAP[pageGame] ? pageGame : "neon";

    if (!user) {
      body.innerHTML = `
        <span class="econ-kicker">DHØL // ONLINE MULTIPLAYER</span>
        <h3 id="dhol-modal-title">⚔ MABAR ARENA</h3>
        <p>Login dengan akun Google terlebih dahulu untuk membuat room, mengajak teman lewat kode 6 digit, dan bertanding skor real-time.</p>
        ${mabarError ? `<div class="dhol-modal-error">${escHtml(mabarError)}</div>` : ""}
        <div class="my-rank-actions">
          <button class="rank-btn pink" type="button" data-mabar-act="login" ${isLoggingIn ? "disabled" : ""}>${isLoggingIn ? "⏳ MEMBUKA GOOGLE LOGIN..." : "LOGIN WITH GOOGLE"}</button>
        </div>
      `;
      wireMabarHandlers(body);
      return;
    }

    const inner = activeMabarRoomId && mabarRoomData
      ? buildMabarRoomViewHtml(mabarRoomData, mabarPlayers, user)
      : buildMabarLobbyHtml(defaultGameId);

    body.innerHTML = `
      <span class="econ-kicker">DHØL // ONLINE MULTIPLAYER</span>
      <h3 id="dhol-modal-title">${activeMabarRoomId && mabarRoomData ? `⚔ MABAR ROOM ${escHtml(activeMabarRoomId)}` : "⚔ MABAR ARENA"}</h3>
      ${inner}
    `;
    wireMabarHandlers(body);
  }

  function renderMabarSection() {
    const mount = document.getElementById("mabar-lobby-mount");
    if (!mount) return;
    const user = window.DHOL_AUTH?.getUser() || null;
    if (!user) {
      mount.innerHTML = `
        <div class="mabar-guest-box">
          <div>
            <span class="econ-kicker">REAL-TIME MULTIPLAYER BATTLE</span>
            <h4>MAIN BARENG TEMAN SECARA LIVE</h4>
            <p>Login dengan Google untuk membuat room, masuk ke room publik, atau tanding skor 2–4 pemain secara real-time di 11 game.</p>
          </div>
          <button class="rank-btn pink" type="button" data-mabar-act="login" ${isLoggingIn ? "disabled" : ""}>${isLoggingIn ? "⏳ MEMBUKA GOOGLE LOGIN..." : "LOGIN WITH GOOGLE"}</button>
        </div>
      `;
      wireMabarHandlers(mount);
      return;
    }

    mount.innerHTML = activeMabarRoomId && mabarRoomData
      ? buildMabarRoomViewHtml(mabarRoomData, mabarPlayers, user)
      : buildMabarLobbyHtml("neon");
    wireMabarHandlers(mount);
  }

  function renderMabarBattleBar() {
    const cabinet = document.querySelector(".cabinet");
    const mount = document.getElementById("mount");
    if (!cabinet || !mount) return;

    let bar = document.getElementById("mabar-battle-bar");
    const toggleBtn = document.getElementById("mabar-toggle");
    const focusMabarBtn = document.getElementById("focus-mabar-btn");

    if (toggleBtn) {
      toggleBtn.textContent = activeMabarRoomId ? `⚔ ROOM ${activeMabarRoomId}` : "⚔ MABAR";
      toggleBtn.classList.toggle("active", Boolean(activeMabarRoomId));
    }
    if (focusMabarBtn) {
      focusMabarBtn.textContent = activeMabarRoomId ? `⚔ ${activeMabarRoomId}` : "⚔ MABAR";
    }

    const user = window.DHOL_AUTH?.getUser() || null;
    const urlRoom = normalizeMabarCode(new URLSearchParams(location.search).get("room") || "");
    if (!activeMabarRoomId && !urlRoom) {
      if (bar) bar.remove();
      return;
    }

    if (!bar) {
      bar = document.createElement("div");
      bar.id = "mabar-battle-bar";
      bar.className = "mabar-battle-bar";
      mount.insertAdjacentElement("beforebegin", bar);
    }

    if (!user) {
      bar.innerHTML = `
        <div class="mabar-bb-left">
          <span class="mabar-bb-code">⚔ ROOM ${escHtml(urlRoom || activeMabarRoomId)}</span>
          <span class="mabar-bb-note">Login dengan Google untuk bergabung ke match Mabar!</span>
        </div>
        <button class="mabar-bb-btn pink" type="button" data-mabar-act="login">LOGIN WITH GOOGLE</button>
      `;
      wireMabarHandlers(bar);
      return;
    }

    if (!mabarRoomData) {
      bar.innerHTML = `
        <div class="mabar-bb-left">
          <span class="mabar-bb-code">⚔ ROOM ${escHtml(activeMabarRoomId || urlRoom)}</span>
          <span class="mabar-bb-note">${mabarError ? escHtml(mabarError) : "Menghubungkan ke room Mabar..."}</span>
        </div>
        <button class="mabar-bb-btn" type="button" data-mabar-act="open-lobby">LOBBY</button>
      `;
      bar.querySelector('[data-mabar-act="open-lobby"]')?.addEventListener("click", () => openModal("mabar"));
      return;
    }

    const status = String(mabarRoomData.status || "waiting");
    const isHost = user.uid === mabarRoomData.hostUid;
    const me = mabarPlayers.find(p => p.uid === user.uid);
    const remaining = getMabarRemainingSec(mabarRoomData);
    const gameMeta = GAME_MAP[mabarRoomData.gameId] || GAMES[0];
    const sorted = [...mabarPlayers].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));

    const chipsHtml = sorted.map((p, i) => {
      const isMe = p.uid === user.uid;
      const unit = gameMeta.unit === "m" ? "m" : "";
      return `
        <div class="mabar-bb-chip ${isMe ? "is-me" : ""} ${i === 0 && status !== "waiting" ? "is-lead" : ""}">
          <span class="mabar-bb-pos">${status === "waiting" ? (p.ready ? "✓" : "⏳") : `#${i + 1}`}</span>
          <span class="mabar-bb-name">${escHtml(String(p.displayName || "P").slice(0, 14))}</span>
          <b class="mabar-bb-score">${status === "waiting" ? (CREW[p.activeBuddy]?.name || "BIT") : `${Number(p.score || 0).toLocaleString("en-US")}${unit}`}</b>
        </div>
      `;
    }).join("");

    let actionBtn = "";
    if (status === "waiting") {
      if (isHost) {
        actionBtn = `<button class="mabar-bb-btn pink" type="button" data-mabar-act="start" ${mabarPlayers.length < 2 || mabarBusy ? "disabled" : ""}>${mabarPlayers.length < 2 ? "WAIT 2+..." : "▶ START"}</button>`;
      } else {
        actionBtn = `<button class="mabar-bb-btn ${me?.ready ? "" : "pink"}" type="button" data-mabar-act="ready">${me?.ready ? "✓ READY" : "READY?"}</button>`;
      }
    }

    bar.innerHTML = `
      <div class="mabar-bb-left">
        <span class="mabar-bb-code">⚔ ${escHtml(mabarRoomData.roomId)}</span>
        <span class="mabar-bb-timer ${status === "playing" && remaining <= 10 ? "urgent" : ""}" id="mabar-live-clock">
          ${status === "waiting" ? "WAITING" : status === "finished" ? "FINISHED" : formatMabarClock(remaining)}
        </span>
      </div>
      <div class="mabar-bb-players">${chipsHtml}</div>
      <div class="mabar-bb-actions">
        ${actionBtn}
        <button class="mabar-bb-btn" type="button" data-mabar-act="copy">${mabarCopied ? "✓ COPIED" : "📋 INVITE"}</button>
        <button class="mabar-bb-btn" type="button" data-mabar-act="open-lobby">ROOM</button>
      </div>
    `;
    wireMabarHandlers(bar);
    bar.querySelector('[data-mabar-act="open-lobby"]')?.addEventListener("click", () => openModal("mabar"));
  }

  function renderMabarUi() {
    renderMabarSection();
    renderMabarBattleBar();
    if (activeModalKind === "mabar") {
      renderModalContent();
    }
  }

  window.DHOL_CREW = {
    getBuddy,
    setBuddy,
    getActiveBuff: getBuddy,
    getCoins,
    addCoins,
    spendCoins,
    getUnlocked,
    isUnlocked,
    unlockBuddy,
    getXp,
    getLevel,
    getLevelInfo,
    drawEvolutionFx,
    openGuide: () => openModal("guide"),
    openAccount: () => openModal("account"),
    openMabar: () => openModal("mabar")
  };

  window.addEventListener("dhol:auth-changed", () => {
    renderDevChip();
    void handleAuthStateChange();
    initLeaderboardSubscription();
    subscribeOpenRoomsIfNeeded();
  });

  window.addEventListener("pagehide", () => {
    if (window.DHOL_AUTH?.getUser()) {
      window.DHOL_AUTH.scheduleSync(collectLocalState, true);
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    setScanlines(isScanlinesOn());
    renderHeaderCoins();
    renderHeaderAuthChip();
    renderDevChip();
    hydrateHomeCardScores();
    applyPassiveBuff();
    renderHeroBuddy();
    renderCrewCards();
    renderLibraryBar();
    renderCabinetBuddy();
    setupFocusMode();
    renderRanksBoard();
    renderMabarUi();

    document.getElementById("open-system-guide")?.addEventListener("click", () => {
      openModal("guide");
    });
    document.getElementById("mabar-toggle")?.addEventListener("click", () => {
      openModal("mabar");
    });
    document.getElementById("open-mabar-btn")?.addEventListener("click", () => {
      openModal("mabar");
    });

    if (window.DHOL_AUTH?.isReady?.()) {
      void handleAuthStateChange();
    }
    initLeaderboardSubscription();
  });
})();
