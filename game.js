// DHØL Arcade — Full-Viewport Game Shell Controller
import { loadGame } from "./games.js";
import { getGamePresentation, startBackdropLoop } from "./game-backdrops.js";

const params = new URLSearchParams(window.location.search);
const requestedId = params.get("game") || window.location.hash.replace("#", "") || null;

const gsShell = document.getElementById("gs-shell");
const keyartImg = document.getElementById("gs-keyart-img");
const backdropCanvas = document.getElementById("gs-backdrop-canvas");
const emblemSlot = document.getElementById("gs-emblem-slot");
const kickerEl = document.getElementById("gs-title-kicker");
const lockupEl = document.getElementById("gs-title-lockup");
const titleBestEl = document.getElementById("gs-title-best");
const startBtn = document.getElementById("gs-start-btn");
const hintEl = document.getElementById("gs-control-hint");
const titleMuteBtn = document.getElementById("gs-title-mute");
const titleMabarBtn = document.getElementById("gs-title-mabar");
const backTitleBtn = document.getElementById("gs-back-title");
const playMabarBtn = document.getElementById("mabar-toggle");
const playSfxBtn = document.getElementById("sfx-toggle");
const fullscreenBtn = document.getElementById("gs-fullscreen-btn");
const mountEl = document.getElementById("mount");

let stopBackdrop = null;
let currentGameId = "neon";

function setText(selector, value) {
  const element = document.querySelector(selector);
  if (element) element.textContent = value;
}

function getHighScore(id) {
  try {
    return Number(localStorage.getItem(`dhol_${id}`)) || 0;
  } catch {
    return 0;
  }
}

function isModalOpen() {
  const modal = document.getElementById("dhol-modal-backdrop");
  return Boolean(modal && !modal.hidden);
}

function isTypingTarget(target) {
  return Boolean(
    target &&
    (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)
  );
}

function syncAudioButtons() {
  const muted = Boolean(window.DHOL_SFX?.isMuted?.());
  if (titleMuteBtn) {
    titleMuteBtn.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
    titleMuteBtn.setAttribute("aria-pressed", String(!muted));
    titleMuteBtn.classList.toggle("muted", muted);
  }
  if (playSfxBtn) {
    playSfxBtn.textContent = muted ? "🔇 SFX OFF" : "🔊 SFX ON";
    playSfxBtn.setAttribute("aria-pressed", String(!muted));
    playSfxBtn.classList.toggle("muted", muted);
  }
}

function syncTitleBest(scoreValue) {
  if (!titleBestEl) return;
  const numeric = Number(scoreValue) || 0;
  if (numeric > 0) {
    titleBestEl.hidden = false;
    titleBestEl.innerHTML = `PERSONAL BEST · <b>${numeric.toLocaleString("en-US")}</b>`;
  } else {
    titleBestEl.hidden = true;
    titleBestEl.textContent = "";
  }
}

function syncTitleMabar() {
  if (!titleMabarBtn || !playMabarBtn) return;
  const label = (playMabarBtn.textContent || "⚔ MABAR").trim();
  const active = playMabarBtn.classList.contains("active");
  titleMabarBtn.textContent = label;
  titleMabarBtn.classList.toggle("active", active);
}

function startBackdrop() {
  if (!backdropCanvas) return;
  stopBackdrop?.();
  stopBackdrop = startBackdropLoop(backdropCanvas, currentGameId);
}

function stopBackdropLoop() {
  stopBackdrop?.();
  stopBackdrop = null;
}

function applyPresentation(game) {
  const pres = getGamePresentation(game.id);
  currentGameId = game.id;

  if (gsShell) {
    gsShell.dataset.game = game.id;
    gsShell.style.setProperty("--gs-accent", pres.accent);
    gsShell.style.setProperty("--gs-accent-ink", pres.accentInk);
    gsShell.style.setProperty("--gs-shadow", pres.shadow);
  }
  if (emblemSlot) emblemSlot.innerHTML = pres.emblem;
  if (kickerEl) kickerEl.textContent = pres.kicker;
  if (lockupEl) {
    lockupEl.textContent = "";
    lockupEl.appendChild(document.createTextNode(pres.line1));
    const sub = document.createElement("span");
    sub.textContent = pres.line2;
    lockupEl.appendChild(sub);
  }
  if (startBtn) startBtn.textContent = pres.cta;
  if (hintEl) hintEl.textContent = pres.hint;

  const cleanSub = pres.line2.replace(/^\/\//, "").trim();
  document.title = `${pres.line1} ${cleanSub} — DHØL ARCADE`;

  const best = getHighScore(game.id);
  setText("#high", best);
  syncTitleBest(best);

  if (keyartImg && pres.keyArt) {
    keyartImg.onerror = () => {
      keyartImg.hidden = true;
      startBackdrop();
    };
    keyartImg.onload = () => {
      stopBackdropLoop();
    };
    keyartImg.src = pres.keyArt;
    keyartImg.hidden = false;
    stopBackdropLoop();
  } else {
    if (keyartImg) {
      keyartImg.hidden = true;
      keyartImg.removeAttribute("src");
    }
    startBackdrop();
  }
}

function fitPlayfield() {
  if (!mountEl || gsShell?.dataset.state !== "PLAYING") return;
  const canvas = mountEl.querySelector("canvas");
  if (!canvas) return;

  const playUi = mountEl.querySelector(".play-ui");
  const wrap = canvas.parentElement && canvas.parentElement !== playUi ? canvas.parentElement : null;
  const screenEl = mountEl.querySelector(".screen") || mountEl;
  const screenRect = screenEl.getBoundingClientRect();

  let usedH = 38;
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
}

function launchGame() {
  if (!gsShell || gsShell.dataset.state === "PLAYING") return;
  startBtn?.blur();
  stopBackdropLoop();
  gsShell.dataset.state = "PLAYING";

  requestAnimationFrame(() => {
    fitPlayfield();
    setTimeout(fitPlayfield, 90);
    // Auto-trigger inner start overlay so the player jumps straight into action in 1 click
    const innerOverlay = mountEl?.querySelector(".center-message");
    const innerStartBtn = innerOverlay?.querySelector(".action-btn");
    if (innerOverlay && !innerOverlay.classList.contains("hidden") && innerStartBtn) {
      innerStartBtn.click();
    }
  });
}

function returnToTitle() {
  if (!gsShell || gsShell.dataset.state === "TITLE_MENU") return;
  backTitleBtn?.blur();
  gsShell.dataset.state = "TITLE_MENU";
  const highEl = document.getElementById("high");
  if (highEl) syncTitleBest(highEl.textContent);
  if (!keyartImg || keyartImg.hidden || !keyartImg.getAttribute("src")) {
    startBackdrop();
  }
}

function toggleNativeFullscreen() {
  fullscreenBtn?.blur();
  if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => {});
  }
}

async function boot() {
  syncAudioButtons();
  syncTitleMabar();

  if (titleMuteBtn) {
    titleMuteBtn.addEventListener("click", () => {
      titleMuteBtn.blur();
      window.DHOL_SFX?.toggle();
      syncAudioButtons();
    });
  }
  if (playSfxBtn) {
    playSfxBtn.addEventListener("click", () => {
      setTimeout(syncAudioButtons, 0);
    });
  }
  if (titleMabarBtn && playMabarBtn) {
    titleMabarBtn.addEventListener("click", () => {
      titleMabarBtn.blur();
      playMabarBtn.click();
    });
    new MutationObserver(syncTitleMabar).observe(playMabarBtn, {
      childList: true,
      characterData: true,
      attributes: true,
      subtree: true
    });
  }
  if (backTitleBtn) {
    backTitleBtn.addEventListener("click", returnToTitle);
  }
  if (fullscreenBtn) {
    fullscreenBtn.addEventListener("click", toggleNativeFullscreen);
  }

  const game = await loadGame(requestedId);

  if (!game) {
    currentGameId = "neon";
    if (kickerEl) kickerEl.textContent = "DHØL ARCADE · GAME NOT FOUND";
    if (lockupEl) lockupEl.innerHTML = `CHOOSE<span>A GAME</span>`;
    if (hintEl) {
      hintEl.textContent = requestedId
        ? `Game "${requestedId}" was not found in the DHØL catalog.`
        : "Select any arcade title from the DHØL catalog.";
    }
    if (startBtn) {
      startBtn.textContent = "BROWSE ARCADE";
      startBtn.addEventListener("click", () => {
        location.href = "games.html";
      });
    }
    startBackdrop();
    return;
  }

  // If Starshield is somehow requested with its dedicated page link directly
  setText("#title", game.title);
  setText("#desc", game.description || "");
  applyPresentation(game);

  const runtime = {
    game,
    canvas: document.querySelector("#mount canvas"),
    ctx: document.querySelector("#mount canvas")?.getContext("2d"),
    score: 0
  };

  if (typeof game.module.init === "function") {
    await game.module.init(runtime);
  }

  // Keep #gs-title-best synced whenever a new personal record is set
  const highEl = document.getElementById("high");
  if (highEl) {
    new MutationObserver(() => syncTitleBest(highEl.textContent)).observe(highEl, {
      childList: true,
      characterData: true,
      subtree: true
    });
  }

  if (mountEl) {
    new MutationObserver(fitPlayfield).observe(mountEl, { childList: true, subtree: true });
  }

  startBtn?.addEventListener("click", launchGame);

  const onShellKeydown = event => {
    if (isModalOpen() || isTypingTarget(event.target)) return;

    const state = gsShell?.dataset.state || "TITLE_MENU";
    if (state === "TITLE_MENU") {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        launchGame();
      } else if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === "m") {
        event.preventDefault();
        window.DHOL_SFX?.toggle();
        syncAudioButtons();
      } else if (event.key === "Escape") {
        location.href = "games.html";
      }
      return;
    }

    if (state === "PLAYING" && !event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === "f") {
      event.preventDefault();
      toggleNativeFullscreen();
    }
  };

  const keyHandler = event => {
    if (gsShell?.dataset.state !== "PLAYING") return;
    game.module.input?.(event, runtime);
  };
  const pointerHandler = event => {
    if (gsShell?.dataset.state !== "PLAYING") return;
    game.module.input?.(event, runtime);
  };

  window.addEventListener("keydown", onShellKeydown);
  window.addEventListener("keydown", keyHandler);
  window.addEventListener("pointerdown", pointerHandler);
  window.addEventListener("resize", fitPlayfield);
  window.addEventListener("orientationchange", () => setTimeout(fitPlayfield, 120));
  document.addEventListener("fullscreenchange", () => setTimeout(fitPlayfield, 80));

  let last = performance.now();
  let frameId;

  const loop = now => {
    const delta = (now - last) / 1000;
    last = now;

    if (gsShell?.dataset.state === "PLAYING") {
      game.module.update?.(runtime, delta);
      game.module.draw?.(runtime);
    }

    frameId = requestAnimationFrame(loop);
  };

  frameId = requestAnimationFrame(loop);

  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(frameId);
    stopBackdropLoop();
    window.removeEventListener("keydown", onShellKeydown);
    window.removeEventListener("keydown", keyHandler);
    window.removeEventListener("pointerdown", pointerHandler);
    window.removeEventListener("resize", fitPlayfield);
    game.module.destroy?.(runtime);
  }, { once: true });
}

boot().catch(error => {
  console.error(error);
  if (kickerEl) kickerEl.textContent = "SYSTEM ERROR";
  if (lockupEl) lockupEl.innerHTML = `LOAD<span>ERROR</span>`;
  if (hintEl) hintEl.textContent = "The game could not be loaded. Return to DHØL Arcade to retry.";
  setText("#title", "LOAD ERROR");
});
