/* DHØL ARCADE — Playtest Lab (Sort, Score & Decide via Gemini Decision 1) */
(() => {
  const QUEUE_KEY = "dhol_lab_triage_queue_v1";

  const GAME_META = {
    "break-void": { title: "Break//Void", href: "game.html?game=break-void" },
    bubble: { title: "Bubble Burst", href: "game.html?game=bubble" },
    color: { title: "Color Swap", href: "game.html?game=color" },
    croak: { title: "Croak Hop", href: "game.html?game=croak" },
    forest: { title: "Mystic Forest", href: "game.html?game=forest" },
    neon: { title: "Neon Invaders", href: "game.html?game=neon" },
    "orbit-core": { title: "Orbit//Core", href: "game.html?game=orbit-core" },
    platform_arcade: { title: "DHØL Platform", href: "games.html" },
    runner: { title: "Star Runner", href: "game.html?game=runner" },
    sky: { title: "Skybound", href: "game.html?game=sky" },
    snake: { title: "Pixel Snake", href: "game.html?game=snake" },
    starshield: { title: "Starshield Vanguard", href: "starshield.html" },
    turbo: { title: "Turbo Dash", href: "game.html?game=turbo" }
  };

  const CATEGORY_LABELS = {
    audio_visual: "Audio & Visuals",
    balance_tuning: "Balance Tuning",
    bug_crash: "Bug / Crash",
    controls_ux: "Controls & UX",
    feature_idea: "Feature Idea",
    praise_spam: "Chatter / Noise"
  };

  const TRIAGE_PRESETS = [
    {
      label: "Critical Bug",
      game: "starshield",
      text: "In Starshield Vanguard Sector 5, if I trigger Nova Blast on the exact frame the Dreadnought fires its laser sweep, the wave counter freezes and no more enemies spawn."
    },
    {
      label: "Balance Note",
      game: "orbit-core",
      text: "Orbit//Core purple mines spawn too fast after 45 seconds when Dash is on cooldown; slowing mine spawn by 15% would make parry chains feel much fairer."
    },
    {
      label: "Controls UX",
      game: "forest",
      text: "Adding an optional keyboard shortcut hint for Blink Dash right beside the touch pad on mobile screens would help new players discover the dash move faster."
    },
    {
      label: "Low Signal",
      game: "",
      text: "yo first!! lol cool site gg ez"
    }
  ];

  const MATCH_PRESETS = [
    { label: "Boss & Parry Rush", mood: "I want fast 360 twin-stick shooting where I can dash-parry projectiles and fight a boss." },
    { label: "Chill Brain Teaser", mood: "Relaxed puzzle game with clever color matching and zero timer stress after work." },
    { label: "High-Speed Reflex", mood: "Pure adrenaline lane dodging and near-miss speed boosts in short 2-minute runs." },
    { label: "Classic Retro Wave", mood: "Old-school pixel arcade nostalgia like Space Invaders or Snake." }
  ];

  let activeTab = "triage"; // "triage" | "match"
  let activeFilter = "all"; // "all" | "actionable" | "critical" | "bugs" | "features"
  let triageQueue = [];
  let lastTriageResult = null;
  let lastMatchResult = null;
  let busy = false;

  try {
    const saved = JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]");
    if (Array.isArray(saved)) triageQueue = saved.slice(0, 24);
  } catch {
    triageQueue = [];
  }

  function persistQueue() {
    try {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(triageQueue.slice(0, 24)));
    } catch {}
  }

  function esc(val) {
    return String(val ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function pct(p) {
    return `${(Math.max(0, Math.min(1, Number(p) || 0)) * 100).toFixed(1)}%`;
  }

  function initLab() {
    const root = document.getElementById("lab-workbench");
    if (!root) return;

    root.innerHTML = `
      <div class="lab-shell">
        <div class="lab-header">
          <div>
            <span class="label">06 / GEMINI DECISION 1 ENGINE</span>
            <h2>PLAYTEST <em>LAB</em></h2>
            <p>Sort feedback, score bug severity on a calibrated rubric, or match your session vibe using real probability outputs.</p>
          </div>
          <div class="lab-tabs" role="tablist" aria-label="Playtest Lab Modes">
            <button class="lab-tab active" data-tab="triage" role="tab" aria-selected="true" type="button">TRIAGE &amp; SCORE</button>
            <button class="lab-tab" data-tab="match" role="tab" aria-selected="false" type="button">ARCADE MATCHER</button>
          </div>
        </div>

        <div class="lab-error" id="lab-error" hidden></div>

        <div class="lab-pane" id="lab-pane-triage">
          <div class="lab-grid">
            <form class="lab-form" id="lab-triage-form">
              <div class="lab-presets">
                <span>TRY SAMPLE:</span>
                ${TRIAGE_PRESETS.map((p, idx) => `<button type="button" class="lab-preset-btn" data-triage-preset="${idx}">${esc(p.label)}</button>`).join("")}
              </div>
              <label class="lab-field">
                <span>GAME CONTEXT (OPTIONAL)</span>
                <select id="lab-triage-game">
                  <option value="">Auto-detect from note</option>
                  ${Object.entries(GAME_META).map(([k, v]) => `<option value="${esc(k)}">${esc(v.title)}</option>`).join("")}
                </select>
              </label>
              <label class="lab-field">
                <span>PLAYTEST NOTE OR BUG REPORT</span>
                <textarea id="lab-triage-text" rows="4" maxlength="1500" placeholder="Describe a bug, difficulty spike, control quirk, or feature request..." required></textarea>
              </label>
              <div class="lab-form-foot">
                <span class="lab-char-hint" id="lab-triage-count">0 / 1500</span>
                <button class="button primary lab-submit" id="lab-triage-submit" type="submit">RUN TRIAGE →</button>
              </div>
            </form>

            <div class="lab-result-panel" id="lab-triage-result">
              <div class="lab-empty">
                <strong>READY TO SCORE</strong>
                <p>Submit a playtest note to run calibrated Yes/No actionability, multi-class category &amp; game routing, and 5-level severity scoring.</p>
              </div>
            </div>
          </div>

          <div class="lab-queue-wrap">
            <div class="lab-queue-head">
              <div>
                <strong>TRIAGE QUEUE</strong>
                <span id="lab-queue-count">0 items</span>
              </div>
              <div class="lab-queue-filters">
                <button type="button" class="lab-filter active" data-filter="all">ALL</button>
                <button type="button" class="lab-filter" data-filter="actionable">ACTIONABLE</button>
                <button type="button" class="lab-filter" data-filter="critical">PRIORITY 3+</button>
                <button type="button" class="lab-filter" data-filter="bugs">BUGS</button>
                <button type="button" class="lab-filter" data-filter="features">IDEAS</button>
                <button type="button" class="lab-clear-btn" id="lab-clear-queue">CLEAR</button>
              </div>
            </div>
            <div class="lab-queue-list" id="lab-queue-list"></div>
          </div>
        </div>

        <div class="lab-pane" id="lab-pane-match" hidden>
          <div class="lab-grid">
            <form class="lab-form" id="lab-match-form">
              <div class="lab-presets">
                <span>TRY VIBE:</span>
                ${MATCH_PRESETS.map((p, idx) => `<button type="button" class="lab-preset-btn" data-match-preset="${idx}">${esc(p.label)}</button>`).join("")}
              </div>
              <label class="lab-field">
                <span>WHAT DO YOU FEEL LIKE PLAYING?</span>
                <textarea id="lab-match-text" rows="4" maxlength="800" placeholder="e.g., Tight dodging shooter with parries, or a calm zero-timer puzzle..." required></textarea>
              </label>
              <div class="lab-form-foot">
                <span class="lab-char-hint" id="lab-match-count">0 / 800</span>
                <button class="button primary lab-submit" id="lab-match-submit" type="submit">MATCH GAME →</button>
              </div>
            </form>

            <div class="lab-result-panel" id="lab-match-result">
              <div class="lab-empty">
                <strong>GAME SCOUT STANDBY</strong>
                <p>Describe your mood, session length, or favorite mechanics to route straight into the best-fit DHØL cabinet.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    bindEvents(root);
    renderQueue();
  }

  function showError(msg) {
    const el = document.getElementById("lab-error");
    if (!el) return;
    if (!msg) {
      el.hidden = true;
      el.textContent = "";
    } else {
      el.hidden = false;
      el.textContent = msg;
    }
  }

  function renderTriageResult(data) {
    const panel = document.getElementById("lab-triage-result");
    if (!panel) return;
    if (!data) {
      panel.innerHTML = `<div class="lab-empty"><strong>READY TO SCORE</strong><p>Submit a playtest note to run calibrated triage.</p></div>`;
      return;
    }

    const gMeta = GAME_META[data.targetGame?.choice] || GAME_META.platform_arcade;
    const catLabel = CATEGORY_LABELS[data.category?.choice] || data.category?.choice || "Other";
    const sevPct = Math.max(0, Math.min(100, ((Number(data.severity?.score) || 0) / 4) * 100));
    const actClass = data.actionable?.accepted ? "is-good" : "is-low";

    const catBars = (data.category?.distribution || []).slice(0, 4).map(item => `
      <div class="lab-prob-row">
        <span>${esc(CATEGORY_LABELS[item.key] || item.key)}</span>
        <div class="lab-prob-track"><i style="width:${pct(item.probability)}"></i></div>
        <b>${pct(item.probability)}</b>
      </div>
    `).join("");

    panel.innerHTML = `
      <div class="lab-scorecard">
        <div class="lab-verdict-row ${actClass}">
          <strong>${esc(data.verdict)}</strong>
          <span>P(Actionable) ${pct(data.actionable?.probability)} · Confidence ${pct(data.actionable?.confidence)}</span>
        </div>

        <div class="lab-meta-line">
          <span>CATEGORY: <b>${esc(catLabel)}</b></span>
          <span aria-hidden="true">·</span>
          <span>TARGET: <b>${esc(gMeta.title)}</b></span>
        </div>

        <div class="lab-rubric-box">
          <div class="lab-rubric-head">
            <span>SEVERITY RUBRIC (0–4)</span>
            <b>${Number(data.severity?.score || 0).toFixed(2)} · ${esc(data.severity?.label || "")}</b>
          </div>
          <div class="lab-rubric-track"><i style="width:${sevPct.toFixed(1)}%"></i></div>
        </div>

        <div class="lab-prob-list">
          ${catBars}
        </div>
      </div>
    `;
  }

  function renderMatchResult(data) {
    const panel = document.getElementById("lab-match-result");
    if (!panel) return;
    if (!data) return;

    const topId = data.bestFit?.choice || "starshield";
    const topMeta = GAME_META[topId] || GAME_META.starshield;
    const intensityPct = Math.max(0, Math.min(100, ((Number(data.intensity?.score) || 0) / 3) * 100));

    const runnerBars = (data.bestFit?.distribution || []).slice(0, 4).map(item => {
      const m = GAME_META[item.key] || { title: item.key, href: `game.html?game=${encodeURIComponent(item.key)}` };
      return `
        <div class="lab-prob-row">
          <span>${esc(m.title)}</span>
          <div class="lab-prob-track"><i style="width:${pct(item.probability)}"></i></div>
          <b>${pct(item.probability)}</b>
        </div>
      `;
    }).join("");

    panel.innerHTML = `
      <div class="lab-scorecard">
        <div class="lab-verdict-row is-good">
          <strong>${esc(topMeta.title)}</strong>
          <span>Match Confidence ${pct(data.bestFit?.confidence)}</span>
        </div>

        <div class="lab-meta-line">
          <span>ACTION FIT: <b>${pct(data.wantsFastAction?.probability)}</b></span>
          <span aria-hidden="true">·</span>
          <span>PACE: <b>${esc(data.intensity?.label || "")} (${Number(data.intensity?.score || 0).toFixed(2)}/3)</b></span>
        </div>

        <div class="lab-rubric-box">
          <div class="lab-rubric-head">
            <span>SESSION INTENSITY</span>
            <b>${Number(data.intensity?.score || 0).toFixed(2)} / 3.00</b>
          </div>
          <div class="lab-rubric-track"><i style="width:${intensityPct.toFixed(1)}%"></i></div>
        </div>

        <div class="lab-prob-list">
          ${runnerBars}
        </div>

        <div class="lab-match-cta">
          <a class="button primary" href="${esc(topMeta.href)}">PLAY ${esc(topMeta.title.toUpperCase())} →</a>
        </div>
      </div>
    `;
  }

  function renderQueue() {
    const list = document.getElementById("lab-queue-list");
    const countEl = document.getElementById("lab-queue-count");
    if (!list || !countEl) return;

    const filtered = triageQueue.filter(item => {
      if (activeFilter === "actionable") return item.actionable?.accepted;
      if (activeFilter === "critical") return (item.severity?.score || 0) >= 2.5;
      if (activeFilter === "bugs") return item.category?.choice === "bug_crash";
      if (activeFilter === "features") return item.category?.choice === "feature_idea";
      return true;
    });

    countEl.textContent = `${filtered.length} of ${triageQueue.length} item${triageQueue.length === 1 ? "" : "s"}`;

    if (!filtered.length) {
      list.innerHTML = `<div class="lab-queue-empty">No triaged notes match this view yet.</div>`;
      return;
    }

    list.innerHTML = filtered.map(item => {
      const gMeta = GAME_META[item.targetGame?.choice] || GAME_META.platform_arcade;
      const catLabel = CATEGORY_LABELS[item.category?.choice] || item.category?.choice || "Note";
      const sevVal = Number(item.severity?.score || 0);
      const sevClass = sevVal >= 2.75 ? "sev-high" : sevVal >= 1.5 ? "sev-mid" : "sev-low";
      return `
        <article class="lab-queue-item ${sevClass}">
          <div class="lab-q-top">
            <span class="lab-q-title">${esc(item.verdict)}</span>
            <span class="lab-q-meta">
              ${esc(gMeta.title)} · ${esc(catLabel)} · Score ${sevVal.toFixed(2)} · P(Act) ${pct(item.actionable?.probability)}
            </span>
          </div>
          <p class="lab-q-text">${esc(item.text)}</p>
          <div class="lab-q-actions">
            <a href="${esc(gMeta.href)}">OPEN ${esc(gMeta.title.toUpperCase())} →</a>
            <button type="button" data-remove-id="${esc(item.id)}">REMOVE</button>
          </div>
        </article>
      `;
    }).join("");

    list.querySelectorAll("[data-remove-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-remove-id");
        triageQueue = triageQueue.filter(x => x.id !== id);
        persistQueue();
        renderQueue();
      });
    });
  }

  function bindEvents(root) {
    const tabs = root.querySelectorAll(".lab-tab");
    const triagePane = document.getElementById("lab-pane-triage");
    const matchPane = document.getElementById("lab-pane-match");

    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        activeTab = tab.dataset.tab === "match" ? "match" : "triage";
        tabs.forEach(t => {
          const on = t.dataset.tab === activeTab;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", String(on));
        });
        triagePane.hidden = activeTab !== "triage";
        matchPane.hidden = activeTab !== "match";
        showError("");
      });
    });

    const triageInput = document.getElementById("lab-triage-text");
    const triageGame = document.getElementById("lab-triage-game");
    const triageCount = document.getElementById("lab-triage-count");
    const triageSubmit = document.getElementById("lab-triage-submit");

    triageInput?.addEventListener("input", () => {
      triageCount.textContent = `${triageInput.value.length} / 1500`;
    });

    root.querySelectorAll("[data-triage-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-triage-preset"));
        const p = TRIAGE_PRESETS[idx];
        if (!p || !triageInput) return;
        triageInput.value = p.text;
        if (triageGame) triageGame.value = p.game;
        triageCount.textContent = `${p.text.length} / 1500`;
      });
    });

    const matchInput = document.getElementById("lab-match-text");
    const matchCount = document.getElementById("lab-match-count");
    const matchSubmit = document.getElementById("lab-match-submit");

    matchInput?.addEventListener("input", () => {
      matchCount.textContent = `${matchInput.value.length} / 800`;
    });

    root.querySelectorAll("[data-match-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-match-preset"));
        const p = MATCH_PRESETS[idx];
        if (!p || !matchInput) return;
        matchInput.value = p.mood;
        matchCount.textContent = `${p.mood.length} / 800`;
      });
    });

    // Prevent global game/search listeners from capturing keys while typing in Lab
    [triageInput, matchInput].forEach(el => {
      el?.addEventListener("keydown", e => e.stopPropagation());
    });

    document.getElementById("lab-triage-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      if (busy) return;
      const text = (triageInput?.value || "").trim();
      const gameHint = triageGame?.value || "";
      if (text.length < 4) {
        showError("Please enter at least 4 characters to evaluate.");
        return;
      }

      busy = true;
      showError("");
      triageSubmit.disabled = true;
      triageSubmit.textContent = "EVALUATING...";

      try {
        const res = await fetch("/api/decide/triage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, gameHint })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `Server returned HTTP ${res.status}`);
        }
        lastTriageResult = data;
        renderTriageResult(lastTriageResult);

        triageQueue.unshift({
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          text,
          createdAt: Date.now(),
          ...data
        });
        triageQueue = triageQueue.slice(0, 24);
        persistQueue();
        renderQueue();
      } catch (err) {
        showError(err instanceof Error ? err.message : "Failed to score feedback.");
      } finally {
        busy = false;
        triageSubmit.disabled = false;
        triageSubmit.textContent = "RUN TRIAGE →";
      }
    });

    document.getElementById("lab-match-form")?.addEventListener("submit", async e => {
      e.preventDefault();
      if (busy) return;
      const mood = (matchInput?.value || "").trim();
      if (mood.length < 3) {
        showError("Please describe your mood in at least 3 characters.");
        return;
      }

      busy = true;
      showError("");
      matchSubmit.disabled = true;
      matchSubmit.textContent = "MATCHING...";

      try {
        const res = await fetch("/api/decide/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mood })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || `Server returned HTTP ${res.status}`);
        }
        lastMatchResult = data;
        renderMatchResult(lastMatchResult);
      } catch (err) {
        showError(err instanceof Error ? err.message : "Failed to match game.");
      } finally {
        busy = false;
        matchSubmit.disabled = false;
        matchSubmit.textContent = "MATCH GAME →";
      }
    });

    root.querySelectorAll(".lab-filter").forEach(btn => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter || "all";
        root.querySelectorAll(".lab-filter").forEach(f => f.classList.toggle("active", f === btn));
        renderQueue();
      });
    });

    document.getElementById("lab-clear-queue")?.addEventListener("click", () => {
      triageQueue = [];
      persistQueue();
      renderQueue();
    });
  }

  document.addEventListener("DOMContentLoaded", initLab);
})();
