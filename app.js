// DHØL Arcade — Dashboard KPI Stats, Daily Check-In Streak, Featured Arenas & Live Hall of Fame

(function () {
  "use strict";

  const GAME_IDS = [
    "neon", "break-void", "orbit-core", "runner",
    "sky", "turbo", "snake", "bubble",
    "croak", "color", "forest", "starshield"
  ];

  const RANK_TIERS = [
    { tier: "ROOKIE", min: 0 },
    { tier: "CHALLENGER", min: 1000 },
    { tier: "ACE PILOT", min: 3000 },
    { tier: "CYBER MASTER", min: 6000 },
    { tier: "GRANDMASTER", min: 10000 },
    { tier: "ARCADE TITAN", min: 16000 }
  ];

  const FEATURED = [
    {
      id: "starshield",
      title: "STARSHIELD // VANGUARD",
      desc: "Twin-stick orbital arena shooter. Parry projectiles, dash-ram foes & unleash Star Nova.",
      href: "starshield.html",
      img: "/assets/aistudio/image_b2465f38.png",
      cat: "ARCADE"
    },
    {
      id: "break-void",
      title: "BREAK // VOID",
      desc: "Smash cosmic void brick walls with Wide, Multi-Ball, Pierce & Slow capsules.",
      href: "game.html?game=break-void",
      img: "/src/assets/images/break_void_art_1796799881697.jpg",
      cat: "ARCADE"
    },
    {
      id: "croak",
      title: "CROAK HOP",
      desc: "Hop your mascot across neon highways & river log lanes to reach lilypad crowns.",
      href: "game.html?game=croak",
      img: "/src/assets/images/croak_rush_art_1796799605303.jpg",
      cat: "ADVENTURE"
    },
    {
      id: "forest",
      title: "MYSTIC FOREST",
      desc: "Navigate enchanted labyrinths, blink-dash over thorns & collect forest gems.",
      href: "game.html?game=forest",
      img: "/src/assets/images/mystic_forest_art_1796799602856.jpg",
      cat: "ADVENTURE"
    }
  ];

  function readScore(id) {
    try {
      const n = Number(localStorage.getItem(`dhol_${id}`));
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch {
      return 0;
    }
  }

  function getTier(totalScore) {
    let tier = RANK_TIERS[0].tier;
    for (const r of RANK_TIERS) {
      if (totalScore >= r.min) tier = r.tier;
    }
    return tier;
  }

  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function yesterdayStr() {
    const d = new Date(Date.now() - 86400000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function readStreak() {
    try {
      const s = JSON.parse(localStorage.getItem("dhol_daily_streak") || "{}");
      return {
        count: Math.max(0, Math.floor(Number(s.count) || 0)),
        best: Math.max(0, Math.floor(Number(s.best) || 0)),
        lastDate: typeof s.lastDate === "string" ? s.lastDate : ""
      };
    } catch {
      return { count: 0, best: 0, lastDate: "" };
    }
  }

  function saveStreak(next) {
    try {
      localStorage.setItem("dhol_daily_streak", JSON.stringify(next));
    } catch {}
  }

  function renderDashboardStats() {
    let totalScore = 0;
    let played = 0;
    for (const id of GAME_IDS) {
      const s = readScore(id);
      totalScore += s;
      if (s > 0) played++;
    }
    const tier = getTier(totalScore);
    const streak = readStreak();

    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    set("dash-rank", tier);
    set("ticker-rank", tier);
    set("dash-total-score", totalScore.toLocaleString("en-US"));
    set("ticker-total", totalScore.toLocaleString("en-US"));
    set("dash-games-played", `${played} / 12`);
    set("ticker-played", String(played));
    set("dash-streak", `${streak.count} DAY${streak.count === 1 ? "" : "S"}`);
  }

  function renderStreakSection() {
    const daysEl = document.getElementById("streak-days");
    const claimBtn = document.getElementById("streak-claim-btn");
    const titleEl = document.getElementById("streak-title");
    const subEl = document.getElementById("streak-sub");
    if (!daysEl || !claimBtn) return;

    const today = todayStr();
    const yest = yesterdayStr();
    const st = readStreak();
    const claimedToday = st.lastDate === today;
    const effectiveCount = st.lastDate === today || st.lastDate === yest ? st.count : 0;

    if (titleEl) {
      titleEl.textContent = claimedToday
        ? `STREAK ACTIVE · ${st.count} DAY${st.count === 1 ? "" : "S"}`
        : "DAILY ARCADE BONUS";
    }
    if (subEl) {
      const nextCoins = 60 + Math.min(6, effectiveCount) * 15;
      const nextXp = 45 + Math.min(6, effectiveCount) * 10;
      subEl.textContent = claimedToday
        ? `Today's bonus collected (+${nextCoins} coins). Return tomorrow to keep building!`
        : `Claim today's reward: +${nextCoins} 🪙 & +${nextXp} XP for your active buddy.`;
    }

    const cycleIndex = effectiveCount % 7;
    daysEl.innerHTML = Array.from({ length: 7 }, (_, i) => {
      const dayNum = i + 1;
      const isDone = i < (claimedToday ? ((effectiveCount - 1) % 7) + 1 : cycleIndex);
      const isNext = !claimedToday && i === cycleIndex;
      const rewardCoins = 60 + i * 15;
      return `<div class="streak-day ${isDone ? "claimed" : isNext ? "today" : ""}">D${dayNum}<br>${rewardCoins}🪙</div>`;
    }).join("");

    claimBtn.disabled = claimedToday;
    claimBtn.textContent = claimedToday ? "CLAIMED ✓" : "CLAIM REWARD";

    claimBtn.onclick = () => {
      const cur = readStreak();
      if (cur.lastDate === todayStr()) return;
      const prevValid = cur.lastDate === yesterdayStr();
      const nextCount = prevValid ? cur.count + 1 : 1;
      const nextBest = Math.max(cur.best, nextCount);
      saveStreak({ count: nextCount, best: nextBest, lastDate: todayStr() });

      const step = Math.min(6, (nextCount - 1) % 7);
      const coins = 60 + step * 15;
      const xp = 45 + step * 10;
      window.DHOL_CREW?.addCoins?.(coins);
      window.DHOL_CREW?.addXp?.(window.DHOL_CREW.getBuddy(), xp);
      window.DHOL_SFX?.play?.("powerup");
      window.DHOL_CREW?.syncCloud?.(true);

      renderDashboardStats();
      renderStreakSection();
    };
  }

  function renderFeaturedGames() {
    const grid = document.getElementById("featured-games-grid");
    if (!grid) return;

    grid.innerHTML = FEATURED.map((g) => {
      const best = readScore(g.id);
      return `
        <a class="featured-card" href="${g.href}">
          <div class="featured-thumb">
            <img src="${g.img}" alt="${g.title} key art" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'">
            <div class="featured-thumb-fallback" style="display:none">${g.title}</div>
          </div>
          <div class="featured-body">
            <h3>${g.title}</h3>
            <p>${g.desc}</p>
            <div class="featured-foot">
              <span>${g.cat}</span>
              <span>${best > 0 ? `BEST ${best.toLocaleString("en-US")}` : "PLAY NOW →"}</span>
            </div>
          </div>
        </a>
      `;
    }).join("");
  }

  function escapeHtml(v) {
    return String(v || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  let lbUnsub = null;
  function initLeaderboard() {
    const body = document.getElementById("leaderboard-body");
    if (!body) return;

    const subscribe = () => {
      const auth = window.DHOL_AUTH;
      if (!auth?.subscribeLeaderboard || lbUnsub) return false;
      lbUnsub = auth.subscribeLeaderboard((entries) => {
        if (!entries || !entries.length) {
          body.innerHTML = `<tr><td colspan="7" class="lb-empty">No scores synced yet. Play any game and login with Google to claim #1!</td></tr>`;
          return;
        }
        body.innerHTML = entries.map((e, i) => `
          <tr>
            <td class="num">#${i + 1}</td>
            <td>
              <span class="lb-player">
                <span>${escapeHtml(e.displayName || "PLAYER")}</span>
              </span>
            </td>
            <td>${escapeHtml(String(e.activeBuddy || "bit").toUpperCase())} LV.${Number(e.buddyLevel || 1)}</td>
            <td>${escapeHtml(e.rankTier || "ROOKIE")}</td>
            <td>${escapeHtml(e.topGame || "NONE")}</td>
            <td class="num">${Number(e.gamesPlayed || 0)}/12</td>
            <td class="num">${Number(e.totalScore || 0).toLocaleString("en-US")}</td>
          </tr>
        `).join("");
      });
      return true;
    };

    if (!subscribe()) {
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        if (subscribe() || tries > 25) {
          clearInterval(timer);
          if (!lbUnsub) {
            body.innerHTML = `<tr><td colspan="7" class="lb-empty">Leaderboard ready — login with Google to sync your scores!</td></tr>`;
          }
        }
      }, 200);
    }
  }

  function boot() {
    renderDashboardStats();
    renderStreakSection();
    renderFeaturedGames();
    initLeaderboard();

    window.addEventListener("dhol:scores-updated", () => {
      renderDashboardStats();
      renderFeaturedGames();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
