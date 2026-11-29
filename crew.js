/* DHØL ARCADE — Interactive Crew, Persistent Level/XP Progression (Lv.1..20+) & Passive Buffs */
(() => {
  const BUDDY_KEY = "dhol_buddy";
  const SCAN_KEY = "dhol_scanlines";
  const SFX_KEY = "dhol_sfx";
  const LEVELS_KEY = "dhol_mascot_levels";
  const LEGACY_XP_PREFIX = "dhol_xp_";
  const DAILY_XP_PREFIX = "dhol_daily_xp_";

  // Thresholds at Levels 1, 5, 10, 15, 20 trigger visual evolution swaps (baby -> rookie -> evolved -> mega -> titan)
  const EVO_STAGES = [
    { tier: 1, minLevel: 1,  stageClass: "baby",    titanForms: {}, names: { bit: "BABY BIT",       glow: "BABY WISP",     spark: "BABY SPARK",    rex: "BABY REX" } },
    { tier: 2, minLevel: 5,  stageClass: "rookie",  titanForms: {}, names: { bit: "SCORE BOT",      glow: "LAB PHANTOM",   spark: "VOLT IMP",      rex: "TURBO DINO" } },
    { tier: 3, minLevel: 10, stageClass: "evolved", titanForms: {}, names: { bit: "CYBER MECH",     glow: "WRAITH KNIGHT", spark: "STORM STRIKER", rex: "RAPTOR ACE" } },
    { tier: 4, minLevel: 15, stageClass: "mega",    titanForms: {}, names: { bit: "MEGA ROBOT",     glow: "PHANTOM LORD",  spark: "OVERLORD CORE", rex: "MECHA KAIJU" } },
    {
      tier: 5,
      minLevel: 20,
      stageClass: "titan",
      titanForms: { bit: "titan-robot", glow: "titan-ghost", spark: "titan-storm", rex: "titan-monster" },
      names: { bit: "TITAN ROBOT", glow: "TITAN GHOST", spark: "TITAN STORM", rex: "TITAN MONSTER" }
    }
  ];

  const ALL_STAGE_CLASSES = ["baby", "rookie", "evolved", "mega", "titan", "lv-1", "lv-2", "lv-3", "lv-4", "lv-5", "titan-robot", "titan-ghost", "titan-storm", "titan-monster"];

  function xpForLevel(lv) {
    if (lv <= 1) return 0;
    return Math.round(80 * Math.pow(lv - 1, 1.65));
  }

  function levelFromXp(xp) {
    let lv = 1;
    while (lv < 99 && xp >= xpForLevel(lv + 1)) {
      lv++;
    }
    return lv;
  }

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
      buffTitle: "BUFF: LIVE SCORE TICKER",
      buffDesc: "Pins a live scrolling high-score ticker below the header.",
      sfx: "coin"
    },
    glow: {
      id: "glow",
      name: "GLOW",
      role: "02 · LAB PHANTOM",
      buffTitle: "BUFF: MYSTERY SPOTLIGHT",
      buffDesc: "Highlights new & untried games across the arcade.",
      sfx: "pop"
    },
    spark: {
      id: "spark",
      name: "SPARK",
      role: "03 · POWER CORE",
      buffTitle: "BUFF: CARD OVERCHARGE",
      buffDesc: "Charges game cards with power-up FX when hovered.",
      sfx: "powerup"
    },
    rex: {
      id: "rex",
      name: "REX",
      role: "04 · TURBO RACER",
      buffTitle: "BUFF: TURBO SCROLL 1.7x",
      buffDesc: "Boosts page scroll speed & background motion pace.",
      sfx: "dash"
    }
  };

  const CREW_ORDER = ["bit", "glow", "spark", "rex"];
  let libraryObserver = null;
  let turboWheelBound = false;
  let sparkHoverBound = false;
  let lastSparkTime = 0;

  function readScore(id) {
    try { return Number(localStorage.getItem(`dhol_${id}`)) || 0; } catch { return 0; }
  }

  function getBuddy() {
    try {
      const b = localStorage.getItem(BUDDY_KEY);
      return CREW[b] ? b : "bit";
    } catch {
      return "bit";
    }
  }

  function setBuddy(id) {
    if (!CREW[id]) return;
    try { localStorage.setItem(BUDDY_KEY, id); } catch {}
    applyPassiveBuff(id);
  }

  function loadMascotStore() {
    const fallback = {
      bit: { level: 1, xp: 0 },
      glow: { level: 1, xp: 0 },
      spark: { level: 1, xp: 0 },
      rex: { level: 1, xp: 0 }
    };
    let parsed = null;
    try {
      const raw = localStorage.getItem(LEVELS_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch {}

    const store = {};
    let dirty = !parsed;
    for (const id of CREW_ORDER) {
      const entry = parsed?.[id];
      let xp = Number(entry?.xp);
      let level = Number(entry?.level);

      if (!Number.isFinite(xp)) {
        try { xp = Math.max(0, Math.floor(Number(localStorage.getItem(LEGACY_XP_PREFIX + id)) || 0)); } catch { xp = 0; }
        dirty = true;
      }
      xp = Math.max(0, Math.floor(xp));

      const computedLv = levelFromXp(xp);
      if (!Number.isFinite(level) || level < 1) {
        level = computedLv;
        dirty = true;
      } else if (computedLv > level) {
        level = computedLv;
        dirty = true;
      } else if (level > computedLv && xp < xpForLevel(level)) {
        // Respect explicit manual/saved level property in localStorage by syncing baseline XP
        xp = xpForLevel(level);
        dirty = true;
      }
      store[id] = { level: Math.floor(level), xp };
    }

    if (dirty) {
      try { localStorage.setItem(LEVELS_KEY, JSON.stringify(store)); } catch {}
    }
    return store;
  }

  function saveMascotStore(store) {
    try { localStorage.setItem(LEVELS_KEY, JSON.stringify(store)); } catch {}
  }

  function getXp(id = getBuddy()) {
    const key = CREW[id] ? id : "bit";
    return loadMascotStore()[key].xp;
  }

  function getLevel(id = getBuddy()) {
    const key = CREW[id] ? id : "bit";
    return loadMascotStore()[key].level;
  }

  function getEvoStageForLevel(level) {
    let stage = EVO_STAGES[0];
    for (const s of EVO_STAGES) {
      if (level >= s.minLevel) stage = s;
    }
    return stage;
  }

  function getEvoTier(id = getBuddy()) {
    return getEvoStageForLevel(getLevel(id)).tier;
  }

  function getLevelInfo(id = getBuddy()) {
    const key = CREW[id] ? id : "bit";
    const entry = loadMascotStore()[key];
    const level = entry.level;
    const xp = entry.xp;
    const stage = getEvoStageForLevel(level);
    const curFloor = xpForLevel(level);
    const nextLevelXp = xpForLevel(level + 1);
    const span = Math.max(1, nextLevelXp - curFloor);
    const progressPct = Math.max(0, Math.min(100, Math.round(((xp - curFloor) / span) * 100)));
    return {
      level,
      tier: stage.tier,
      stageClass: stage.stageClass,
      titanClass: stage.titanForms[key] || "",
      stageName: stage.names[key],
      xp,
      nextXp: nextLevelXp,
      progressPct,
      isTitan: stage.tier >= 5
    };
  }

  function addXp(id, amount) {
    const key = CREW[id] ? id : getBuddy();
    const gain = Math.max(0, Math.floor(amount));
    if (!gain) return { leveledUp: false, evolved: false, info: getLevelInfo(key) };

    const store = loadMascotStore();
    const beforeLv = store[key].level;
    const beforeTier = getEvoStageForLevel(beforeLv).tier;

    store[key].xp += gain;
    store[key].level = Math.max(beforeLv, levelFromXp(store[key].xp));
    saveMascotStore(store);

    const info = getLevelInfo(key);
    return {
      leveledUp: info.level > beforeLv,
      evolved: info.tier > beforeTier,
      prevLevel: beforeLv,
      info
    };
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

  function stageClassesFor(id, level) {
    const st = getEvoStageForLevel(level);
    const classes = [st.stageClass, `lv-${st.tier}`];
    if (st.titanForms[id]) classes.push(st.titanForms[id]);
    return classes;
  }

  function mascotHtml(id, level = getLevel(id)) {
    const cls = stageClassesFor(id, level).join(" ");
    const evoShell = `<span class="m-aura"></span><span class="m-wings"><i></i><i></i></span><span class="m-crown"><i></i><i></i><i></i></span><span class="m-arms"><i></i><i></i></span>`;
    if (id === "glow") {
      return `<div class="mascot glow ${cls}" data-level="${level}">${evoShell}<span class="m-wisp l"></span><span class="m-wisp r"></span><span class="m-head"><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-mouth"></i></span><span class="m-skirt"><i></i><i></i><i></i></span><span class="m-tail"></span></div>`;
    }
    if (id === "spark") {
      return `<div class="mascot spark ${cls}" data-level="${level}">${evoShell}<span class="m-bolt l"></span><span class="m-bolt r"></span><span class="m-head"><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-mouth"></i></span><span class="m-body"><i class="m-core">⚡</i></span></div>`;
    }
    if (id === "rex") {
      return `<div class="mascot rex ${cls}" data-level="${level}">${evoShell}<span class="m-spikes"><i></i><i></i><i></i></span><span class="m-head"><span class="m-goggles"></span><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-snout"></i></span><span class="m-body"><i class="m-arm"></i><i class="m-scarf"></i></span><span class="m-tail"></span></div>`;
    }
    return `<div class="mascot bit ${cls}" data-level="${level}">${evoShell}<span class="m-antenna"></span><span class="m-ear l"></span><span class="m-ear r"></span><span class="m-head"><span class="m-visor"><i class="m-eye l"></i><i class="m-eye r"></i><i class="m-mouth"></i></span></span><span class="m-body"><i class="m-badge"></i></span></div>`;
  }

  // Updates an existing mascot DOM node's CSS classes in place so CSS transitions smoothly animate baby -> titan
  function syncMascotElement(host, id, level, triggerBurst = false) {
    if (!host) return;
    const existing = host.querySelector(`.mascot.${id}`);
    if (!existing || !existing.querySelector(".m-aura")) {
      host.innerHTML = mascotHtml(id, level);
      return;
    }
    existing.classList.remove(...ALL_STAGE_CLASSES);
    existing.classList.add(...stageClassesFor(id, level));
    existing.dataset.level = String(level);
    if (triggerBurst) {
      existing.classList.remove("evolving");
      void existing.offsetWidth;
      existing.classList.add("evolving");
    }
  }

  /* =========================================================
     CANVAS EVOLUTION HELPER (Used inside upgraded games)
     ========================================================= */
  function drawEvolutionFx(ctx, x, y, tierOrLevel, color = "#08d9ff", t = 0, radius = 16) {
    if (!ctx) return;
    // Supports either tier (1..5) or raw level if >= 5 passed via getEvoTier
    const tier = Math.max(1, Math.min(5, tierOrLevel));
    if (tier <= 1) return;
    const sec = t / 1000;
    ctx.save();
    ctx.translate(x, y);

    if (tier >= 3) {
      ctx.save();
      ctx.rotate(sec * (tier >= 5 ? 2.4 : 1.4));
      ctx.strokeStyle = color;
      ctx.globalAlpha = tier >= 5 ? 0.72 : 0.4;
      ctx.lineWidth = tier >= 5 ? 2.2 : 1.5;
      ctx.setLineDash(tier >= 5 ? [7, 5] : [4, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, radius + (tier - 2) * 3.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (tier >= 4) {
      const span = tier >= 5 ? radius * 1.45 : radius * 1.15;
      const flap = Math.sin(sec * 7) * 2.5;
      ctx.fillStyle = color;
      ctx.globalAlpha = tier >= 5 ? 0.55 : 0.38;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.45, -2);
      ctx.lineTo(-span, -radius * 0.8 + flap);
      ctx.lineTo(-span * 0.75, radius * 0.5 + flap * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(radius * 0.45, -2);
      ctx.lineTo(span, -radius * 0.8 + flap);
      ctx.lineTo(span * 0.75, radius * 0.5 + flap * 0.5);
      ctx.closePath();
      ctx.fill();
    }

    if (tier >= 5) {
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = "#ffd11a";
      const cy = -radius - 4;
      ctx.beginPath();
      ctx.moveTo(-7, cy + 5);
      ctx.lineTo(-5, cy - 2);
      ctx.lineTo(-2, cy + 2);
      ctx.lineTo(0, cy - 5);
      ctx.lineTo(2, cy + 2);
      ctx.lineTo(5, cy - 2);
      ctx.lineTo(7, cy + 5);
      ctx.closePath();
      ctx.fill();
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
    return daily.done
      ? `REX LV.${lvl.level} · ${lvl.stageName}<br>DAILY CLEARED ✓`
      : `REX LV.${lvl.level} · ${lvl.stageName}<br>TURBO SCROLL 1.7x`;
  }

  function renderHeroBuddy() {
    const wrap = document.querySelector(".hero-buddy");
    if (!wrap) return;
    const id = getBuddy();
    const lv = getLevel(id);
    wrap.dataset.buddy = id;
    wrap.innerHTML = `
      <button class="hero-buddy-trigger" type="button" title="Click to switch active buddy & passive buff">
        ${mascotHtml(id, lv)}
      </button>
      <a class="buddy-bubble" href="#crew" title="View Crew, Evolution & Passive Buffs">${heroBubbleText(id)}</a>
    `;
    const btn = wrap.querySelector(".hero-buddy-trigger");
    if (btn) {
      btn.addEventListener("click", () => {
        const nextIdx = (CREW_ORDER.indexOf(getBuddy()) + 1) % CREW_ORDER.length;
        const nextId = CREW_ORDER[nextIdx];
        setBuddy(nextId);
        playMascotSfx(nextId);
        renderHeroBuddy();
        renderCrewCards();
      });
    }
  }

  function selectBuddy(id, cardEl = null) {
    if (!CREW[id]) return;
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

  function renderCrewCards() {
    const grid = document.querySelector(".crew-grid");
    if (!grid) return;
    const activeId = getBuddy();
    const stats = getStats();
    const daily = getDailyChallenge();
    const sfxOn = isSfxOn();
    const scanOn = isScanlinesOn();
    const nextUnplayed = stats.unplayed[0] || GAMES[0];

    grid.querySelectorAll(".crew-card").forEach(card => {
      const id = card.dataset.buddy || (card.classList.contains("bit-card") ? "bit"
        : card.classList.contains("glow-card") ? "glow"
        : card.classList.contains("spark-card") ? "spark"
        : card.classList.contains("rex-card") ? "rex" : null);
      if (!id) return;

      const info = CREW[id];
      const lvl = getLevelInfo(id);
      const isActive = id === activeId;
      card.classList.toggle("active", isActive);
      card.classList.toggle("active-buddy", isActive);
      card.dataset.buddy = id;
      card.setAttribute("aria-pressed", isActive ? "true" : "false");

      // Sync card mascot CSS classes in-place so transitions animate smoothly between evolution stages
      let stage = card.querySelector(".mascot-stage");
      const curMascot = card.querySelector(".mascot");
      if (!stage && curMascot) {
        stage = document.createElement("div");
        stage.className = "mascot-stage";
        curMascot.replaceWith(stage);
      }
      if (stage) {
        syncMascotElement(stage, id, lvl.level);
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
      }

      const xpLabel = `${lvl.xp.toLocaleString("en-US")}/${lvl.nextXp.toLocaleString("en-US")} XP`;
      const pipsHtml = [1, 2, 3, 4, 5].map(n => `<i class="${n <= lvl.tier ? "on" : ""}"></i>`).join("");
      const evoHtml = `
        <div class="crew-evo">
          <div class="crew-evo-top">
            <span class="crew-evo-stage">LV.${lvl.level} · ${lvl.stageName}</span>
            <span class="crew-evo-xp">${xpLabel}</span>
          </div>
          <div class="crew-xp-bar"><span class="crew-xp-fill" style="width:${lvl.progressPct}%"></span></div>
          <div class="crew-evo-pips" aria-label="Evolution stage ${lvl.tier} of 5 (thresholds: Lv.1, 5, 10, 15, 20)">${pipsHtml}</div>
        </div>
      `;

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
          ${actionHtml}
          <button class="crew-equip ${isActive ? "is-active" : ""}" type="button" data-equip="${id}">
            ${isActive ? "✓ BUFF ACTIVE" : "★ ACTIVATE BUDDY"}
          </button>
        </div>
      `;
    });

    if (!grid.dataset.crewBound) {
      grid.dataset.crewBound = "1";
      grid.addEventListener("click", e => {
        if (e.target.closest("a.crew-action")) return;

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
          : card.classList.contains("rex-card") ? "rex" : null);
        if (id) selectBuddy(id, card);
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
    const xpLabel = `${lvl.xp}/${lvl.nextXp} XP`;

    bar.dataset.buddy = id;
    bar.innerHTML = `
      <div class="crew-bar-left">
        <div class="crew-bar-avatar" title="Click to switch buddy & passive buff">${mascotHtml(id, lvl.level)}</div>
        <div class="crew-bar-copy">
          <span class="crew-bar-tag">LV.${lvl.level} · ${lvl.stageName} · ${info.buffTitle}</span>
          <strong>${info.name}</strong>
          <p>${info.buffDesc} (${xpLabel})</p>
        </div>
      </div>
      <div class="crew-bar-actions">
        <button class="crew-bar-btn" type="button" data-lib-act="surprise">🎲 SURPRISE ME</button>
        <a class="crew-bar-btn primary" href="game.html?game=${encodeURIComponent(daily.game.id)}">🏆 DAILY: ${daily.game.short}</a>
        <button class="crew-bar-btn ghost" type="button" data-lib-act="switch">⇄ BUDDY</button>
      </div>
    `;

    const switchBuddy = () => {
      const next = CREW_ORDER[(CREW_ORDER.indexOf(getBuddy()) + 1) % CREW_ORDER.length];
      setBuddy(next);
      playMascotSfx(next);
      renderLibraryBar();
    };
    bar.querySelector(".crew-bar-avatar")?.addEventListener("click", switchBuddy);
    bar.querySelector('[data-lib-act="switch"]')?.addEventListener("click", switchBuddy);
    bar.querySelector('[data-lib-act="surprise"]')?.addEventListener("click", () => {
      playMascotSfx("glow");
      const pick = pickSurpriseGame();
      location.href = `game.html?game=${encodeURIComponent(pick.id)}`;
    });
  }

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

    function updatePanel(customLine = null, celebrate = false, evolved = false) {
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
        : `🏆 DAILY: ${daily.game.short}`;

      const xpLabel = `${lvl.xp}/${lvl.nextXp} XP`;
      const alreadyRendered = panel.dataset.rendered === "1" && panel.dataset.buddy === id;

      panel.dataset.buddy = id;
      panel.dataset.rendered = "1";
      panel.classList.toggle("celebrate", celebrate);
      panel.classList.toggle("levelup", evolved);

      if (alreadyRendered) {
        // Update CSS classes & text in-place so CSS transitions smoothly animate baby -> titan!
        const av = panel.querySelector(".cab-buddy-avatar");
        syncMascotElement(av, id, lvl.level, evolved);
        const lvNode = panel.querySelector(".cab-buddy-level");
        const txtNode = panel.querySelector(".cab-buddy-text");
        const fillNode = panel.querySelector(".cab-xp-fill");
        const xpNode = panel.querySelector(".cab-xp-txt");
        if (lvNode) lvNode.textContent = `LV.${lvl.level} · ${lvl.stageName}`;
        if (txtNode && customLine) txtNode.textContent = customLine;
        if (fillNode) fillNode.style.width = `${lvl.progressPct}%`;
        if (xpNode) xpNode.textContent = xpLabel;
        return;
      }

      panel.innerHTML = `
        <div class="cab-buddy-avatar" aria-hidden="true">${mascotHtml(id, lvl.level)}</div>
        <div class="cab-buddy-speech">
          <div class="cab-buddy-head">
            <span class="cab-buddy-name">${info.name}</span>
            <span class="cab-buddy-level">LV.${lvl.level} · ${lvl.stageName}</span>
            <span class="cab-buddy-role">${info.buffTitle}</span>
          </div>
          <p class="cab-buddy-text">${customLine || defaultLine}</p>
          <div class="cab-xp-row">
            <div class="cab-xp-bar"><span class="cab-xp-fill" style="width:${lvl.progressPct}%"></span></div>
            <span class="cab-xp-txt">${xpLabel}</span>
          </div>
        </div>
        <div class="cab-buddy-actions">
          <button class="cab-buddy-btn" type="button" data-cab-act="power">${powerLabel}</button>
        </div>
      `;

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

    function awardPlayXp(rawGain) {
      const id = getBuddy();
      const res = addXp(id, rawGain);
      if (res.evolved) {
        window.DHOL_SFX?.play("victory");
        updatePanel(`EVOLVED TO LV.${res.info.level} ${res.info.stageName}!`, true, true);
      } else if (res.leveledUp) {
        window.DHOL_SFX?.play("powerup");
        updatePanel(`${CREW[id].name} REACHED LV.${res.info.level}! (${res.info.stageName})`, true, false);
      } else {
        const fill = panel.querySelector(".cab-xp-fill");
        const txt = panel.querySelector(".cab-xp-txt");
        if (fill) fill.style.width = `${res.info.progressPct}%`;
        if (txt) txt.textContent = `${res.info.xp}/${res.info.nextXp} XP`;
      }
    }

    updatePanel();

    const highEl = document.getElementById("high");
    if (highEl && !highEl.dataset.buddyObserved) {
      highEl.dataset.buddyObserved = "1";
      let lastVal = Number(highEl.textContent) || 0;
      const obs = new MutationObserver(() => {
        const nextVal = Number(highEl.textContent) || 0;
        if (nextVal > lastVal) {
          lastVal = nextVal;
          const id = getBuddy();
          playMascotSfx(id);
          if (id === "bit") syncBitTicker(true);

          let xpRes = addXp(id, 35);
          const daily = getDailyChallenge();
          let dailyBonus = false;
          if (currentGame?.id === daily.game.id && daily.done) {
            try {
              const dKey = `${DAILY_XP_PREFIX}${daily.seed}_${id}`;
              if (!localStorage.getItem(dKey)) {
                localStorage.setItem(dKey, "1");
                const dRes = addXp(id, 120);
                xpRes = {
                  leveledUp: xpRes.leveledUp || dRes.leveledUp,
                  evolved: xpRes.evolved || dRes.evolved,
                  info: dRes.info
                };
                dailyBonus = true;
              }
            } catch {}
          }

          if (xpRes.evolved) {
            window.DHOL_SFX?.play("victory");
            updatePanel(`EVOLVED TO LV.${xpRes.info.level} ${xpRes.info.stageName}!`, true, true);
          } else {
            const extra = dailyBonus ? "+155 XP (DAILY!)" : "+35 RECORD XP";
            updatePanel(`${CREW[id].name}: NEW RECORD ${nextVal}! (${extra})`, true, false);
          }
        } else {
          lastVal = nextVal;
        }
      });
      obs.observe(highEl, { childList: true, characterData: true, subtree: true });
    }

    const mountEl = document.getElementById("mount");
    if (mountEl && !mountEl.dataset.xpObserved) {
      mountEl.dataset.xpObserved = "1";
      const isMeterGame = currentGame?.unit === "m";
      const xpRate = isMeterGame ? 0.1 : 0.03;
      let lastScore = 0;
      let sessionXp = 0;
      let carryXp = 0;
      const SESSION_CAP = 150;

      const hudObs = new MutationObserver(() => {
        const scoreNode = mountEl.querySelector(".hud span:first-child b");
        if (!scoreNode) return;
        const val = parseInt(String(scoreNode.textContent).replace(/[^0-9]/g, ""), 10) || 0;
        if (val < lastScore) {
          lastScore = val;
          sessionXp = 0;
          carryXp = 0;
          return;
        }
        const delta = val - lastScore;
        if (delta > 0) {
          lastScore = val;
          if (sessionXp < SESSION_CAP) {
            carryXp += delta * xpRate;
            if (carryXp >= 1) {
              const grant = Math.min(Math.floor(carryXp), SESSION_CAP - sessionXp);
              carryXp -= grant;
              sessionXp += grant;
              if (grant > 0) awardPlayXp(grant);
            }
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
      }
    });
  }

  window.DHOL_CREW = {
    getBuddy,
    setBuddy,
    getActiveBuff: getBuddy,
    getXp,
    getLevel,
    getEvoTier,
    getLevelInfo,
    drawEvolutionFx
  };

  document.addEventListener("DOMContentLoaded", () => {
    loadMascotStore();
    setScanlines(isScanlinesOn());
    hydrateHomeCardScores();
    applyPassiveBuff();
    renderHeroBuddy();
    renderCrewCards();
    renderLibraryBar();
    renderCabinetBuddy();
  });
})();
