/* STARSHIELD // VANGUARD — 60fps Orbital Arena Defense Shooter */

const GAME_ID = "starshield";
const HIGH_KEY = `dhol_${GAME_ID}`;

const shell = document.getElementById("ss-shell");
const canvas = document.getElementById("ss-canvas");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const BUDDY_THEMES = {
  bit: { primary: "#38e8ff", accent: "#ffb627", hull: "#dff6ff" },
  glow: { primary: "#ff218c", accent: "#38e8ff", hull: "#ffd6ec" },
  spark: { primary: "#8cf126", accent: "#ffb627", hull: "#eaffd0" },
  rex: { primary: "#ff9e18", accent: "#38e8ff", hull: "#ffe6c4" },
  nova: { primary: "#ffb627", accent: "#ff218c", hull: "#fff3c4" },
  void: { primary: "#a855f7", accent: "#ff218c", hull: "#f0dcff" },
  panda: { primary: "#22c55e", accent: "#f8fafc", hull: "#dcfce7" },
  werewolf: { primary: "#ef4444", accent: "#fde047", hull: "#fee2e2" },
  rabbit: { primary: "#f472b6", accent: "#38e8ff", hull: "#fce7f3" },
  skull: { primary: "#2dd4bf", accent: "#f1f5f9", hull: "#ccfbf1" }
};

function getActiveBuddy() {
  try {
    const b = window.DHOL_CREW?.getBuddy?.() || document.documentElement.dataset.buddy || localStorage.getItem("dhol_buddy");
    return BUDDY_THEMES[b] ? b : "bit";
  } catch {
    return "bit";
  }
}

const hullBar = document.getElementById("ss-hull-bar");
const hullVal = document.getElementById("ss-hull-val");
const novaBar = document.getElementById("ss-nova-bar");
const novaVal = document.getElementById("ss-nova-val");
const waveVal = document.getElementById("ss-wave-val");
const comboVal = document.getElementById("ss-combo-val");
const scoreVal = document.getElementById("ss-score-val");
const bestVal = document.getElementById("ss-best-val");

const muteBtn = document.getElementById("ss-mute-btn");
const muteIcon = document.getElementById("ss-mute-icon");
const pauseBtn = document.getElementById("ss-pause-btn");
const titleMuteBtn = document.getElementById("ss-title-mute");
const startBtn = document.getElementById("ss-start-btn");

const modalLayer = document.getElementById("ss-modal-layer");
const modalCard = modalLayer.querySelector(".ss-modal-card");
const modalTag = document.getElementById("ss-modal-tag");
const modalTitle = document.getElementById("ss-modal-title");
const modalSub = document.getElementById("ss-modal-sub");
const mScore = document.getElementById("ss-m-score");
const mBest = document.getElementById("ss-m-best");
const mWave = document.getElementById("ss-m-wave");
const mReward = document.getElementById("ss-m-reward");
const modalActions = document.getElementById("ss-modal-actions");

const movePad = document.getElementById("ss-move-pad");
const moveStick = document.getElementById("ss-move-stick");
const touchDashBtn = document.getElementById("ss-touch-dash");
const touchNovaBtn = document.getElementById("ss-touch-nova");

// =========================================================
// AUDIO SYNTHESIS (Web Audio procedural SFX + mute toggle)
// =========================================================
let audioCtx = null;
let muted = false;
try {
  muted = localStorage.getItem("dhol_sfx") === "off";
} catch {}

function ensureAudio() {
  if (muted) return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function synthTone(freq, endFreq, dur, type = "triangle", gainPeak = 0.07, delay = 0) {
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {}
}

function playCue(cue) {
  if (muted) return;
  switch (cue) {
    case "shoot":
      synthTone(740, 290, 0.07, "square", 0.032);
      break;
    case "hit":
      synthTone(240, 110, 0.06, "triangle", 0.045);
      break;
    case "kill":
      synthTone(480, 180, 0.11, "sawtooth", 0.05);
      synthTone(760, 1080, 0.08, "triangle", 0.04, 0.02);
      break;
    case "parry":
      synthTone(580, 1280, 0.13, "sine", 0.08);
      synthTone(880, 1520, 0.11, "triangle", 0.06, 0.04);
      break;
    case "dash":
      synthTone(320, 720, 0.12, "sawtooth", 0.055);
      break;
    case "nova":
      synthTone(140, 48, 0.34, "sawtooth", 0.09);
      synthTone(520, 1180, 0.25, "triangle", 0.06, 0.03);
      break;
    case "damage":
      synthTone(165, 52, 0.22, "sawtooth", 0.095);
      break;
    case "pickup":
      synthTone(660, 990, 0.09, "triangle", 0.06);
      synthTone(990, 1320, 0.11, "triangle", 0.05, 0.06);
      break;
    case "wave":
      synthTone(440, 587, 0.09, "triangle", 0.06, 0);
      synthTone(587, 880, 0.15, "triangle", 0.06, 0.08);
      break;
    case "victory":
      synthTone(523, 523, 0.1, "square", 0.05, 0);
      synthTone(659, 659, 0.1, "square", 0.05, 0.09);
      synthTone(784, 784, 0.1, "square", 0.05, 0.18);
      synthTone(1046, 1175, 0.28, "square", 0.06, 0.27);
      break;
    case "gameover":
      synthTone(360, 270, 0.14, "sawtooth", 0.065, 0);
      synthTone(270, 140, 0.3, "sawtooth", 0.075, 0.14);
      break;
  }
}

function syncMuteUi() {
  if (titleMuteBtn) titleMuteBtn.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
  if (muteBtn) {
    muteBtn.classList.toggle("is-muted", muted);
    muteBtn.setAttribute("aria-pressed", String(!muted));
    if (muteIcon) {
      muteIcon.innerHTML = muted
        ? `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>`
        : `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>`;
    }
  }
}

function toggleMute() {
  muted = !muted;
  try {
    localStorage.setItem("dhol_sfx", muted ? "off" : "on");
  } catch {}
  syncMuteUi();
  if (!muted) playCue("pickup");
}

// =========================================================
// PERSISTENT SCORE & DHØL CREW REWARD BRIDGE
// =========================================================
function getHighScore() {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem(HIGH_KEY)) || 0));
  } catch {
    return 0;
  }
}

function saveHighScore(val) {
  const prev = getHighScore();
  if (val > prev) {
    try {
      localStorage.setItem(HIGH_KEY, String(Math.floor(val)));
    } catch {}
    return true;
  }
  return false;
}

function grantRunRewards(finalScore, isNewRecord, clearedBoss) {
  const crew = window.DHOL_CREW;
  const baseCoins = Math.min(90, Math.floor(finalScore / 85)) + (isNewRecord ? 25 : 0) + (clearedBoss ? 40 : 0);
  const baseXp = Math.min(160, Math.floor(finalScore / 45)) + (isNewRecord ? 35 : 0) + (clearedBoss ? 50 : 0);

  let actualCoins = baseCoins;
  if (crew?.getBuddy && crew?.addCoins && baseCoins > 0) {
    const buddy = crew.getBuddy();
    const coinMult = buddy === "rabbit" ? 1.45 : (buddy === "nova" || buddy === "skull") ? 1.35 : buddy === "panda" ? 1.25 : 1;
    actualCoins = Math.round(baseCoins * coinMult);
    crew.addCoins(actualCoins);
  }

  if (crew?.getBuddy && crew?.getXp && baseXp > 0) {
    const buddy = crew.getBuddy();
    const xpMult = buddy === "skull" ? 1.5 : buddy === "werewolf" ? 1.45 : buddy === "void" ? 1.4 : buddy === "panda" ? 1.25 : 1;
    const xpGain = Math.round(baseXp * xpMult);
    try {
      const curXp = crew.getXp(buddy);
      localStorage.setItem(`dhol_xp_${buddy}`, String(curXp + xpGain));
    } catch {}
  }

  try {
    window.dispatchEvent(new Event("dhol:scores-updated"));
    window.DHOL_AUTH?.scheduleSync?.(() => {
      const scores = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("dhol_") && !k.startsWith("dhol_xp_") && !k.startsWith("dhol_daily_")) {
          const gid = k.slice(5);
          const v = Number(localStorage.getItem(k));
          if (Number.isFinite(v) && v >= 0) scores[gid] = v;
        }
      }
      const buddy = crew?.getBuddy?.() || "bit";
      const xpMap = {};
      ["bit", "glow", "spark", "rex", "nova", "void", "panda", "werewolf", "rabbit", "skull"].forEach(id => {
        xpMap[id] = crew?.getXp?.(id) || 0;
      });
      return {
        activeBuddy: buddy,
        buddyLevel: crew?.getLevel?.(buddy) || 1,
        coins: crew?.getCoins?.() || 0,
        unlocked: crew?.getUnlocked?.() || ["bit"],
        xpMap,
        scores,
        totalScore: Object.values(scores).reduce((a, b) => a + b, 0),
        gamesPlayed: Object.values(scores).filter(v => v > 0).length,
        topGame: "STARSHIELD",
        topScore: Math.max(finalScore, getHighScore())
      };
    }, true);
  } catch {}

  return actualCoins;
}

// =========================================================
// CANVAS SIZING & WORLD ARENA SETUP
// =========================================================
let W = window.innerWidth;
let H = window.innerHeight;
let DPR = Math.min(2, window.devicePixelRatio || 1);

function resizeCanvas() {
  W = window.innerWidth;
  H = window.innerHeight;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(W * DPR);
  canvas.height = Math.floor(H * DPR);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// =========================================================
// POOLED PARTICLES (Zero GC Churn at 60fps)
// =========================================================
const MAX_PARTICLES = 280;
const particlePool = Array.from({ length: MAX_PARTICLES }, () => ({
  active: false,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  size: 2,
  life: 0,
  maxLife: 1,
  color: "#ffffff"
}));
let poolCursor = 0;

function spawnBurst(x, y, color, count = 10, speedMin = 50, speedMax = 240, size = 2.6) {
  for (let i = 0; i < count; i++) {
    const p = particlePool[poolCursor];
    poolCursor = (poolCursor + 1) % MAX_PARTICLES;
    const ang = Math.random() * Math.PI * 2;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(ang) * spd;
    p.vy = Math.sin(ang) * spd;
    p.size = size * (0.7 + Math.random() * 0.7);
    p.maxLife = 0.25 + Math.random() * 0.42;
    p.life = p.maxLife;
    p.color = color;
  }
}

// =========================================================
// INPUT TRACKING (Continuous held vs Edge justPressed + Buffer)
// =========================================================
const held = Object.create(null);
const justPressed = Object.create(null);
let dashBufferTimer = 0;
let novaBufferTimer = 0;

const pointer = {
  x: W * 0.65,
  y: H * 0.5,
  firing: false,
  moved: false
};

const touchMove = {
  active: false,
  pointerId: null,
  dx: 0,
  dy: 0
};

function clearAllInputs() {
  for (const k in held) held[k] = false;
  for (const k in justPressed) justPressed[k] = false;
  pointer.firing = false;
  touchMove.active = false;
  touchMove.dx = 0;
  touchMove.dy = 0;
}

window.addEventListener("keydown", e => {
  const code = e.code;
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(code)) {
    e.preventDefault();
  }

  if (!held[code]) {
    justPressed[code] = true;
    if (code === "ShiftLeft" || code === "ShiftRight") dashBufferTimer = 0.14;
    if (code === "KeyE" || code === "KeyQ") novaBufferTimer = 0.14;
  }
  held[code] = true;

  if (code === "KeyM" && !e.repeat) {
    toggleMute();
    return;
  }

  if (gameState === "TITLE_MENU" && (code === "Enter" || code === "Space")) {
    startNewSortie();
    return;
  }

  if ((code === "Escape" || code === "KeyP") && !e.repeat) {
    if (gameState === "PLAYING") setGameState("PAUSED");
    else if (gameState === "PAUSED") setGameState("PLAYING");
  }
});

window.addEventListener("keyup", e => {
  held[e.code] = false;
});

window.addEventListener("blur", () => {
  clearAllInputs();
  if (gameState === "PLAYING") {
    setGameState("PAUSED");
  }
});

canvas.addEventListener("pointermove", e => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.moved = true;
});

canvas.addEventListener("pointerdown", e => {
  if (gameState !== "PLAYING") return;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.moved = true;
  if (e.button === 2) {
    dashBufferTimer = 0.14;
  } else {
    pointer.firing = true;
  }
});

window.addEventListener("pointerup", () => {
  pointer.firing = false;
});

canvas.addEventListener("contextmenu", e => e.preventDefault());

// Touch pad handling
if (movePad && moveStick) {
  const maxR = 36;
  const updateStick = (cx, cy) => {
    const rect = movePad.getBoundingClientRect();
    const ox = rect.left + rect.width / 2;
    const oy = rect.top + rect.height / 2;
    let dx = cx - ox;
    let dy = cy - oy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    moveStick.style.transform = `translate(${dx}px, ${dy}px)`;
    touchMove.dx = dx / maxR;
    touchMove.dy = dy / maxR;
  };
  movePad.addEventListener("pointerdown", e => {
    e.preventDefault();
    touchMove.active = true;
    touchMove.pointerId = e.pointerId;
    movePad.setPointerCapture(e.pointerId);
    updateStick(e.clientX, e.clientY);
  });
  movePad.addEventListener("pointermove", e => {
    if (!touchMove.active || e.pointerId !== touchMove.pointerId) return;
    updateStick(e.clientX, e.clientY);
  });
  const resetStick = e => {
    if (e.pointerId !== touchMove.pointerId) return;
    touchMove.active = false;
    touchMove.dx = 0;
    touchMove.dy = 0;
    moveStick.style.transform = "translate(0px, 0px)";
  };
  movePad.addEventListener("pointerup", resetStick);
  movePad.addEventListener("pointercancel", resetStick);
}

if (touchDashBtn) {
  touchDashBtn.addEventListener("pointerdown", e => {
    e.preventDefault();
    dashBufferTimer = 0.16;
  });
}
if (touchNovaBtn) {
  touchNovaBtn.addEventListener("pointerdown", e => {
    e.preventDefault();
    novaBufferTimer = 0.16;
  });
}

// =========================================================
// SIMULATION STATE
// =========================================================
let gameState = "TITLE_MENU"; // TITLE_MENU | PLAYING | PAUSED | VICTORY | GAME_OVER
let endlessMode = false;
let simTime = 0;
let hitstopTimer = 0;
let shakeTrauma = 0;

let score = 0;
let bestScore = getHighScore();
let wave = 1;
let waveBannerTimer = 0;
let waveEnemiesRemaining = 0;
let spawnQueueTimer = 0;
let bossDefeatedOnce = false;
let rewardGrantedForRun = false;

let combo = 1;
let comboTimer = 0;
let maxCombo = 1;

const player = {
  x: W * 0.5,
  y: H * 0.5,
  vx: 0,
  vy: 0,
  angle: 0,
  hull: 100,
  maxHull: 100,
  nova: 0,
  fireCooldown: 0,
  dashTimer: 0,
  dashCooldown: 0,
  invulnTimer: 0,
  hitFlash: 0,
  squashX: 1,
  squashY: 1,
  rapidTimer: 0
};

let playerBolts = [];
let enemyProjectiles = [];
let enemies = [];
let pickups = [];
let rings = [];
let floatTexts = [];
let afterimages = [];

const stars = Array.from({ length: 90 }, () => ({
  x: Math.random(),
  y: Math.random(),
  z: 0.4 + Math.random() * 1.4,
  twinkle: Math.random() * 6.28
}));

// =========================================================
// STATE MACHINE & MODALS
// =========================================================
function setGameState(next, meta = {}) {
  gameState = next;
  shell.setAttribute("data-state", next);
  clearAllInputs();

  if (next === "PLAYING") {
    modalLayer.hidden = true;
    lastTimestamp = performance.now();
    return;
  }

  if (next === "TITLE_MENU") {
    modalLayer.hidden = true;
    return;
  }

  modalLayer.hidden = false;
  modalCard.setAttribute("data-variant", next);

  mScore.textContent = score.toLocaleString("en-US");
  mBest.textContent = bestScore.toLocaleString("en-US");
  mWave.textContent = endlessMode ? `ENDLESS ${wave}` : `${String(wave).padStart(2, "0")}/05`;

  if (next === "PAUSED") {
    modalTag.textContent = "PAUSED";
    modalTitle.textContent = "SORTIE PAUSED";
    modalSub.textContent = "Relay stabilizers held. Resume when ready.";
    mReward.textContent = `×${maxCombo} MAX COMBO`;
    modalActions.innerHTML = `
      <button class="ss-m-btn primary" id="ss-m-resume" type="button">RESUME</button>
      <button class="ss-m-btn" id="ss-m-restart" type="button">RESTART</button>
      <a class="ss-m-btn" href="games.html">ARCADE</a>
    `;
    document.getElementById("ss-m-resume").onclick = () => setGameState("PLAYING");
    document.getElementById("ss-m-restart").onclick = () => startNewSortie();
  } else if (next === "VICTORY") {
    const earned = meta.coins || 0;
    modalTag.textContent = "SECTOR 05 CLEARED";
    modalTitle.textContent = "RELAY DEFENDED";
    modalSub.textContent = meta.isNewRecord
      ? "Solaris Dreadnought shattered — New DHØL Record!"
      : "Dreadnought destroyed. Push into Endless Overdrive or extract cleanly.";
    mReward.textContent = `+${earned} 🪙 SYNCED`;
    modalActions.innerHTML = `
      <button class="ss-m-btn primary" id="ss-m-endless" type="button">ENDLESS MODE</button>
      <button class="ss-m-btn" id="ss-m-restart" type="button">PLAY AGAIN</button>
      <a class="ss-m-btn" href="games.html">ARCADE</a>
    `;
    document.getElementById("ss-m-endless").onclick = () => {
      endlessMode = true;
      wave = 6;
      player.hull = Math.min(player.maxHull, player.hull + 35);
      startWave(wave);
      setGameState("PLAYING");
    };
    document.getElementById("ss-m-restart").onclick = () => startNewSortie();
  } else if (next === "GAME_OVER") {
    const earned = meta.coins || 0;
    modalTag.textContent = "HULL BREACH";
    modalTitle.textContent = meta.isNewRecord ? "NEW RECORD!" : "SHIP LOST";
    modalSub.textContent = `Reached Sector ${wave} with ×${maxCombo} peak combo.`;
    mReward.textContent = `+${earned} 🪙 SYNCED`;
    modalActions.innerHTML = `
      <button class="ss-m-btn primary" id="ss-m-restart" type="button">SORTIE AGAIN</button>
      <a class="ss-m-btn" href="games.html">BACK TO ARCADE</a>
    `;
    document.getElementById("ss-m-restart").onclick = () => startNewSortie();
  }
}

function startWave(w) {
  wave = w;
  waveBannerTimer = 2.0;
  playCue("wave");

  if (w === 5 && !endlessMode) {
    waveEnemiesRemaining = 3; // Escorts + Dreadnought Boss
    spawnBoss();
  } else {
    waveEnemiesRemaining = 7 + w * 4;
  }
  spawnQueueTimer = 0.45;
  syncHud();
}

function startNewSortie() {
  ensureAudio();
  score = 0;
  bestScore = getHighScore();
  wave = 1;
  endlessMode = false;
  bossDefeatedOnce = false;
  rewardGrantedForRun = false;
  combo = 1;
  comboTimer = 0;
  maxCombo = 1;
  hitstopTimer = 0;
  shakeTrauma = 0;

  player.x = W * 0.5;
  player.y = H * 0.5;
  player.vx = 0;
  player.vy = 0;
  player.angle = -Math.PI / 2;
  player.hull = 100;
  player.nova = 35;
  player.fireCooldown = 0;
  player.dashTimer = 0;
  player.dashCooldown = 0;
  player.invulnTimer = 0.6;
  player.hitFlash = 0;
  player.squashX = 1;
  player.squashY = 1;
  player.rapidTimer = 0;

  playerBolts = [];
  enemyProjectiles = [];
  enemies = [];
  pickups = [];
  rings = [];
  floatTexts = [];
  afterimages = [];
  for (const p of particlePool) p.active = false;

  startWave(1);
  setGameState("PLAYING");
}

// =========================================================
// ENEMY & BOSS SPAWNING
// =========================================================
function edgeSpawnPoint() {
  const margin = 38;
  const side = Math.floor(Math.random() * 4);
  if (side === 0) return { x: Math.random() * W, y: -margin };
  if (side === 1) return { x: W + margin, y: Math.random() * H };
  if (side === 2) return { x: Math.random() * W, y: H + margin };
  return { x: -margin, y: Math.random() * H };
}

function spawnEnemy() {
  const pos = edgeSpawnPoint();
  const roll = Math.random();
  let kind = "scout";
  if (wave >= 3 && roll < 0.2) kind = "mine";
  else if (wave >= 2 && roll < 0.44) kind = "splitter";
  else if (roll < 0.72 && wave >= 2) kind = "lancer";

  const scale = 1 + (wave - 1) * 0.14;
  if (kind === "scout") {
    enemies.push({
      kind, x: pos.x, y: pos.y, vx: 0, vy: 0,
      r: 14, hp: Math.round(2 * scale), maxHp: Math.round(2 * scale),
      speed: 145 + wave * 11, points: 110, flash: 0,
      phaseTimer: Math.random() * 6, aimAngle: 0, telegraph: 0
    });
  } else if (kind === "lancer") {
    enemies.push({
      kind, x: pos.x, y: pos.y, vx: 0, vy: 0,
      r: 17, hp: Math.round(3 * scale), maxHp: Math.round(3 * scale),
      speed: 92 + wave * 6, points: 185, flash: 0,
      phaseTimer: 1.4 + Math.random() * 0.9, aimAngle: 0, telegraph: 0
    });
  } else if (kind === "splitter") {
    enemies.push({
      kind, x: pos.x, y: pos.y, vx: 0, vy: 0,
      r: 22, hp: Math.round(5 * scale), maxHp: Math.round(5 * scale),
      speed: 78 + wave * 5, points: 240, flash: 0,
      phaseTimer: 0, aimAngle: 0, telegraph: 0
    });
  } else {
    // Void Mine
    const tx = W * (0.2 + Math.random() * 0.6);
    const ty = H * (0.2 + Math.random() * 0.6);
    enemies.push({
      kind: "mine", x: pos.x, y: pos.y, vx: 0, vy: 0,
      tx, ty, r: 15, hp: Math.round(3 * scale), maxHp: Math.round(3 * scale),
      speed: 115, points: 210, flash: 0,
      phaseTimer: 1.5, aimAngle: 0, telegraph: 0
    });
  }
}

function spawnBoss() {
  enemies.push({
    kind: "boss",
    x: W * 0.5,
    y: -70,
    vx: 0,
    vy: 0,
    r: 46,
    hp: 95,
    maxHp: 95,
    speed: 68,
    points: 2500,
    flash: 0,
    phaseTimer: 1.8,
    aimAngle: Math.PI / 2,
    telegraph: 0,
    sweepDir: 1
  });
}

// =========================================================
// COMBAT ACTIONS
// =========================================================
function triggerDash() {
  if (player.dashCooldown > 0 || player.dashTimer > 0) return;
  let dx = 0;
  let dy = 0;
  if (held.KeyW || held.ArrowUp) dy -= 1;
  if (held.KeyS || held.ArrowDown) dy += 1;
  if (held.KeyA || held.ArrowLeft) dx -= 1;
  if (held.KeyD || held.ArrowRight) dx += 1;
  if (touchMove.active && (Math.abs(touchMove.dx) > 0.12 || Math.abs(touchMove.dy) > 0.12)) {
    dx = touchMove.dx;
    dy = touchMove.dy;
  }
  const mag = Math.hypot(dx, dy);
  if (mag > 0.01) {
    dx /= mag;
    dy /= mag;
  } else {
    dx = Math.cos(player.angle);
    dy = Math.sin(player.angle);
  }

  player.vx = dx * 690;
  player.vy = dy * 690;
  player.dashTimer = 0.2;
  player.dashCooldown = 0.72;
  player.invulnTimer = Math.max(player.invulnTimer, 0.24);
  player.squashX = 1.42;
  player.squashY = 0.68;
  playCue("dash");
  rings.push({ x: player.x, y: player.y, r: 12, maxR: 54, life: 0.25, maxLife: 0.25, color: "#38e8ff" });
  spawnBurst(player.x, player.y, "#38e8ff", 10, 40, 180, 2.5);
}

function triggerNova() {
  if (player.nova < 100) return;
  player.nova = 0;
  hitstopTimer = 0.065;
  shakeTrauma = 14;
  player.squashX = 1.35;
  player.squashY = 1.35;
  playCue("nova");

  rings.push({ x: player.x, y: player.y, r: 18, maxR: 320, life: 0.48, maxLife: 0.48, color: "#ffb627" });
  rings.push({ x: player.x, y: player.y, r: 10, maxR: 250, life: 0.36, maxLife: 0.36, color: "#38e8ff" });
  spawnBurst(player.x, player.y, "#ffb627", 28, 90, 390, 3.6);

  // Clear enemy projectiles within 320px
  for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = enemyProjectiles[i];
    if (Math.hypot(ep.x - player.x, ep.y - player.y) < 330) {
      spawnBurst(ep.x, ep.y, "#38e8ff", 5, 30, 120, 2);
      enemyProjectiles.splice(i, 1);
    }
  }

  // Heavy shockwave damage to enemies within 320px
  for (let i = enemies.length - 1; i >= 0; i--) {
    const en = enemies[i];
    const d = Math.hypot(en.x - player.x, en.y - player.y);
    if (d < 320) {
      damageEnemy(en, i, 7);
    }
  }
}

function addScore(pts) {
  const earned = Math.round(pts * combo);
  score += earned;
  if (score > bestScore) {
    bestScore = score;
    saveHighScore(bestScore);
  }
  return earned;
}

function damageEnemy(en, index, dmg) {
  en.hp -= dmg;
  en.flash = 0.08;
  if (en.hp <= 0) {
    enemies.splice(index, 1);
    const pts = addScore(en.points);
    combo = Math.min(12, combo + 1);
    comboTimer = 3.2;
    maxCombo = Math.max(maxCombo, combo);
    player.nova = Math.min(100, player.nova + (en.kind === "boss" ? 50 : 9));

    playCue("kill");
    const burstColor = en.kind === "lancer" ? "#ff5268" : en.kind === "splitter" ? "#c084fc" : en.kind === "boss" ? "#ffb627" : "#38e8ff";
    spawnBurst(en.x, en.y, burstColor, en.kind === "boss" ? 55 : 16, 60, 260, en.kind === "boss" ? 4.2 : 2.8);
    floatTexts.push({ x: en.x, y: en.y - 8, text: `+${pts}`, color: "#ffb627", life: 0.72 });

    if (en.kind === "boss") {
      hitstopTimer = 0.08;
      shakeTrauma = 18;
    } else if (en.kind === "splitter") {
      hitstopTimer = Math.max(hitstopTimer, 0.032);
      shakeTrauma = Math.max(shakeTrauma, 5);
      for (let s = 0; s < 2; s++) {
        const ang = Math.random() * Math.PI * 2;
        enemies.push({
          kind: "shard",
          x: en.x + Math.cos(ang) * 14,
          y: en.y + Math.sin(ang) * 14,
          vx: Math.cos(ang) * 150,
          vy: Math.sin(ang) * 150,
          r: 10, hp: 1, maxHp: 1, speed: 185, points: 75,
          flash: 0.08, phaseTimer: 0, aimAngle: 0, telegraph: 0
        });
      }
    }

    // Occasional pickup drop
    if (en.kind !== "shard" && Math.random() < 0.22) {
      const pKind = player.hull < 65 && Math.random() < 0.45 ? "repair" : Math.random() < 0.5 ? "rapid" : "charge";
      pickups.push({ x: en.x, y: en.y, kind: pKind, life: 9.5, bob: Math.random() * 6.28 });
    }

    if (en.kind === "boss" && !bossDefeatedOnce && !endlessMode) {
      bossDefeatedOnce = true;
      finishRun("VICTORY");
    }
  } else {
    playCue("hit");
    spawnBurst(en.x, en.y, "#ffffff", 4, 40, 130, 1.8);
  }
}

function damagePlayer(dmg) {
  if (player.invulnTimer > 0 || gameState !== "PLAYING") return;
  player.hull = Math.max(0, player.hull - dmg);
  player.invulnTimer = 0.85;
  player.hitFlash = 0.16;
  combo = 1;
  comboTimer = 0;
  hitstopTimer = 0.055;
  shakeTrauma = 13;
  player.squashX = 0.72;
  player.squashY = 1.34;
  playCue("damage");
  spawnBurst(player.x, player.y, "#ff5268", 18, 60, 240, 3);

  if (player.hull <= 0) {
    finishRun("GAME_OVER");
  }
}

function finishRun(endState) {
  const isNewRecord = saveHighScore(score);
  let coinsEarned = 0;
  if (!rewardGrantedForRun) {
    rewardGrantedForRun = true;
    coinsEarned = grantRunRewards(score, isNewRecord, endState === "VICTORY");
  }
  playCue(endState === "VICTORY" ? "victory" : "gameover");
  setGameState(endState, { isNewRecord, coins: coinsEarned });
}

// =========================================================
// SIMULATION UPDATE (60fps + Clamped Delta Time)
// =========================================================
function updateSimulation(dt) {
  simTime += dt;

  // Ambient stars always drift slowly
  for (const s of stars) {
    s.y += (0.008 + 0.014 * s.z) * dt;
    if (s.y > 1) {
      s.y = 0;
      s.x = Math.random();
    }
  }

  if (gameState !== "PLAYING") return;

  if (hitstopTimer > 0) {
    hitstopTimer -= dt;
    return;
  }

  shakeTrauma = Math.max(0, shakeTrauma - dt * 26);
  if (waveBannerTimer > 0) waveBannerTimer -= dt;

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }

  // Input buffer decay
  if (dashBufferTimer > 0) {
    dashBufferTimer -= dt;
    if (player.dashCooldown <= 0) {
      dashBufferTimer = 0;
      triggerDash();
    }
  }
  if (novaBufferTimer > 0) {
    novaBufferTimer -= dt;
    if (player.nova >= 100) {
      novaBufferTimer = 0;
      triggerNova();
    }
  }

  // Movement acceleration + damping
  let mx = 0;
  let my = 0;
  if (held.KeyW || held.ArrowUp) my -= 1;
  if (held.KeyS || held.ArrowDown) my += 1;
  if (held.KeyA || held.ArrowLeft) mx -= 1;
  if (held.KeyD || held.ArrowRight) mx += 1;
  if (touchMove.active) {
    mx = touchMove.dx;
    my = touchMove.dy;
  }
  const mLen = Math.hypot(mx, my);
  if (mLen > 1) {
    mx /= mLen;
    my /= mLen;
  }

  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    afterimages.push({ x: player.x, y: player.y, angle: player.angle, life: 0.14, maxLife: 0.14 });
  } else {
    const accel = 1650;
    player.vx += mx * accel * dt;
    player.vy += my * accel * dt;
    const damp = Math.exp(-5.4 * dt);
    player.vx *= damp;
    player.vy *= damp;
  }

  player.x = Math.max(24, Math.min(W - 24, player.x + player.vx * dt));
  player.y = Math.max(24, Math.min(H - 24, player.y + player.vy * dt));

  // Spring squash & stretch recovery
  player.squashX += (1 - player.squashX) * Math.min(1, dt * 15);
  player.squashY += (1 - player.squashY) * Math.min(1, dt * 15);
  if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (player.hitFlash > 0) player.hitFlash = Math.max(0, player.hitFlash - dt);
  if (player.rapidTimer > 0) player.rapidTimer = Math.max(0, player.rapidTimer - dt);

  // Aim direction (mouse reticle or nearest target for touch/keyboard-only)
  if (pointer.moved && !touchMove.active) {
    player.angle = Math.atan2(pointer.y - player.y, pointer.x - player.x);
  } else if (enemies.length > 0) {
    let closest = enemies[0];
    let bestD = Infinity;
    for (const en of enemies) {
      const d = Math.hypot(en.x - player.x, en.y - player.y);
      if (d < bestD) {
        bestD = d;
        closest = en;
      }
    }
    player.angle = Math.atan2(closest.y - player.y, closest.x - player.x);
  }

  // Firing plasma bolts
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  const wantsFire = pointer.firing || held.Space || touchMove.active;
  if (wantsFire && player.fireCooldown <= 0) {
    player.fireCooldown = player.rapidTimer > 0 ? 0.085 : 0.145;
    const cos = Math.cos(player.angle);
    const sin = Math.sin(player.angle);
    const speed = 720;
    if (player.rapidTimer > 0) {
      for (const offset of [-0.09, 0.09]) {
        const a = player.angle + offset;
        playerBolts.push({
          x: player.x + Math.cos(a) * 18,
          y: player.y + Math.sin(a) * 18,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          life: 1.25,
          dmg: 1,
          color: "#ffb627"
        });
      }
    } else {
      playerBolts.push({
        x: player.x + cos * 18,
        y: player.y + sin * 18,
        vx: cos * speed,
        vy: sin * speed,
        life: 1.25,
        dmg: 1,
        color: "#38e8ff"
      });
    }
    player.squashX = 0.88;
    player.squashY = 1.12;
    playCue("shoot");
  }

  // Wave spawner
  if (waveEnemiesRemaining > 0) {
    spawnQueueTimer -= dt;
    if (spawnQueueTimer <= 0 && enemies.length < (wave === 5 ? 6 : 11)) {
      spawnEnemy();
      waveEnemiesRemaining--;
      spawnQueueTimer = Math.max(0.38, 1.05 - wave * 0.09);
    }
  } else if (enemies.length === 0) {
    if (endlessMode || wave < 5) {
      player.hull = Math.min(player.maxHull, player.hull + 12);
      startWave(wave + 1);
    }
  }

  // Player bolts update & hit detection
  for (let i = playerBolts.length - 1; i >= 0; i--) {
    const b = playerBolts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
      playerBolts.splice(i, 1);
      continue;
    }
    let hit = false;
    for (let j = enemies.length - 1; j >= 0; j--) {
      const en = enemies[j];
      if (Math.hypot(b.x - en.x, b.y - en.y) < en.r + 6) {
        hit = true;
        damageEnemy(en, j, b.dmg);
        break;
      }
    }
    if (hit) playerBolts.splice(i, 1);
  }

  // Enemies AI + telegraphs
  for (let i = enemies.length - 1; i >= 0; i--) {
    const en = enemies[i];
    if (en.flash > 0) en.flash = Math.max(0, en.flash - dt);

    const dx = player.x - en.x;
    const dy = player.y - en.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;

    if (en.kind === "scout" || en.kind === "shard") {
      const flank = Math.sin(simTime * 3.5 + en.phaseTimer) * 0.42;
      const ax = nx - ny * flank;
      const ay = ny + nx * flank;
      en.x += ax * en.speed * dt;
      en.y += ay * en.speed * dt;
      en.aimAngle = Math.atan2(dy, dx);
    } else if (en.kind === "splitter") {
      en.x += nx * en.speed * dt;
      en.y += ny * en.speed * dt;
      en.aimAngle += dt * 1.8;
    } else if (en.kind === "lancer") {
      if (en.telegraph > 0) {
        en.telegraph -= dt;
        if (en.telegraph <= 0) {
          enemyProjectiles.push({
            x: en.x + Math.cos(en.aimAngle) * 18,
            y: en.y + Math.sin(en.aimAngle) * 18,
            vx: Math.cos(en.aimAngle) * 380,
            vy: Math.sin(en.aimAngle) * 380,
            r: 5.5,
            color: "#ff5268",
            life: 3.5
          });
          en.phaseTimer = 1.7;
        }
      } else {
        if (dist > 220) {
          en.x += nx * en.speed * dt;
          en.y += ny * en.speed * dt;
        } else {
          en.x -= ny * en.speed * 0.65 * dt;
          en.y += nx * en.speed * 0.65 * dt;
        }
        en.aimAngle = Math.atan2(dy, dx);
        en.phaseTimer -= dt;
        if (en.phaseTimer <= 0) {
          en.telegraph = 0.65; // Laser windup telegraph before firing
        }
      }
    } else if (en.kind === "mine") {
      const mdx = en.tx - en.x;
      const mdy = en.ty - en.y;
      const mDist = Math.hypot(mdx, mdy);
      if (mDist > 12) {
        en.x += (mdx / mDist) * en.speed * dt;
        en.y += (mdy / mDist) * en.speed * dt;
      } else {
        en.telegraph += dt;
        if (en.telegraph >= 1.15) {
          en.telegraph = 0;
          for (let k = 0; k < 6; k++) {
            const ang = (k * Math.PI) / 3 + simTime * 0.5;
            enemyProjectiles.push({
              x: en.x, y: en.y,
              vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 230,
              r: 5, color: "#ff9b42", life: 3.2
            });
          }
          rings.push({ x: en.x, y: en.y, r: 8, maxR: 48, life: 0.3, maxLife: 0.3, color: "#ff9b42" });
        }
      }
    } else if (en.kind === "boss") {
      const targetX = W * 0.5 + Math.cos(simTime * 0.65) * Math.min(220, W * 0.25);
      const targetY = Math.min(145, H * 0.24) + Math.sin(simTime * 1.1) * 24;
      en.x += (targetX - en.x) * Math.min(1, dt * 2.2);
      en.y += (targetY - en.y) * Math.min(1, dt * 2.2);
      en.aimAngle = Math.atan2(player.y - en.y, player.x - en.x);
      en.phaseTimer -= dt;
      if (en.telegraph > 0) {
        en.telegraph -= dt;
        if (en.telegraph <= 0) {
          for (let k = -2; k <= 2; k++) {
            const a = en.aimAngle + k * 0.16;
            enemyProjectiles.push({
              x: en.x + Math.cos(a) * 32,
              y: en.y + Math.sin(a) * 32,
              vx: Math.cos(a) * 320,
              vy: Math.sin(a) * 320,
              r: 6,
              color: "#ff5268",
              life: 4.0
            });
          }
          en.phaseTimer = en.hp < en.maxHp * 0.5 ? 1.15 : 1.7;
        }
      } else if (en.phaseTimer <= 0) {
        en.telegraph = 0.72;
      }
    }

    // Player-enemy collision (parry dash slams minor foes, else hurts player)
    if (dist < en.r + 14) {
      if (player.dashTimer > 0 && en.kind !== "boss") {
        player.nova = Math.min(100, player.nova + 18);
        playCue("parry");
        hitstopTimer = 0.04;
        damageEnemy(en, i, 4);
      } else {
        damagePlayer(en.kind === "boss" ? 24 : 18);
        if (en.kind !== "boss") {
          en.vx = -nx * 140;
          en.vy = -ny * 140;
        }
      }
    }
  }

  // Enemy projectiles & Parry Dash Reflection
  for (let i = enemyProjectiles.length - 1; i >= 0; i--) {
    const ep = enemyProjectiles[i];
    ep.x += ep.vx * dt;
    ep.y += ep.vy * dt;
    ep.life -= dt;
    if (ep.life <= 0 || ep.x < -30 || ep.x > W + 30 || ep.y < -30 || ep.y > H + 30) {
      enemyProjectiles.splice(i, 1);
      continue;
    }
    const d = Math.hypot(ep.x - player.x, ep.y - player.y);
    if (player.dashTimer > 0 && d < 32) {
      // Deflect projectile back as a high-speed cyan player bolt!
      enemyProjectiles.splice(i, 1);
      const ang = Math.atan2(ep.vy, ep.vx) + Math.PI;
      playerBolts.push({
        x: ep.x, y: ep.y,
        vx: Math.cos(ang) * 760, vy: Math.sin(ang) * 760,
        life: 1.3, dmg: 3, color: "#7bf174"
      });
      player.nova = Math.min(100, player.nova + 16);
      addScore(75);
      playCue("parry");
      hitstopTimer = 0.032;
      spawnBurst(ep.x, ep.y, "#7bf174", 8, 50, 190, 2.4);
      floatTexts.push({ x: ep.x, y: ep.y - 6, text: "PARRY!", color: "#7bf174", life: 0.6 });
    } else if (d < ep.r + 12) {
      enemyProjectiles.splice(i, 1);
      damagePlayer(14);
    }
  }

  // Pickups
  for (let i = pickups.length - 1; i >= 0; i--) {
    const pk = pickups[i];
    pk.life -= dt;
    pk.bob += dt * 4;
    if (pk.life <= 0) {
      pickups.splice(i, 1);
      continue;
    }
    const d = Math.hypot(pk.x - player.x, pk.y - player.y);
    if (d < 85) {
      pk.x += ((player.x - pk.x) / Math.max(1, d)) * 220 * dt;
      pk.y += ((player.y - pk.y) / Math.max(1, d)) * 220 * dt;
    }
    if (d < 24) {
      pickups.splice(i, 1);
      playCue("pickup");
      if (pk.kind === "repair") {
        player.hull = Math.min(player.maxHull, player.hull + 22);
        floatTexts.push({ x: player.x, y: player.y - 16, text: "+22 HULL", color: "#7bf174", life: 0.75 });
      } else if (pk.kind === "rapid") {
        player.rapidTimer = 7.0;
        floatTexts.push({ x: player.x, y: player.y - 16, text: "TWIN OVERDRIVE", color: "#ffb627", life: 0.75 });
      } else {
        player.nova = Math.min(100, player.nova + 35);
        floatTexts.push({ x: player.x, y: player.y - 16, text: "+35% NOVA", color: "#38e8ff", life: 0.75 });
      }
      spawnBurst(player.x, player.y, "#ffb627", 8, 40, 150, 2.2);
    }
  }

  // Transient FX
  for (const p of particlePool) {
    if (!p.active) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-3.2 * dt);
    p.vy *= Math.exp(-3.2 * dt);
    p.life -= dt;
    if (p.life <= 0) p.active = false;
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life -= dt;
    if (r.life <= 0) rings.splice(i, 1);
  }
  for (let i = afterimages.length - 1; i >= 0; i--) {
    afterimages[i].life -= dt;
    if (afterimages[i].life <= 0) afterimages.splice(i, 1);
  }
  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const ft = floatTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) floatTexts.splice(i, 1);
  }

  syncHud();
}

function syncHud() {
  const hInt = Math.max(0, Math.round(player.hull));
  const nInt = Math.min(100, Math.round(player.nova));
  hullBar.style.width = `${hInt}%`;
  hullVal.textContent = String(hInt);
  novaBar.style.width = `${nInt}%`;
  novaVal.textContent = `${nInt}%`;
  waveVal.textContent = endlessMode ? `∞${wave}` : `${String(wave).padStart(2, "0")}/05`;
  comboVal.textContent = `×${combo}`;
  scoreVal.textContent = String(score).padStart(6, "0");
  bestVal.textContent = String(bestScore).padStart(6, "0");
}

// =========================================================
// CANVAS RENDERING
// =========================================================
function pxRing(x, y, r, color, linePx = 2, dashed = false, rot = 0) {
  if (window.DHOL_CREW?.drawPixelRing) {
    window.DHOL_CREW.drawPixelRing(ctx, x, y, r, color, linePx, dashed, rot);
    return;
  }
  const step = Math.max(2, Math.round(linePx));
  const segs = Math.max(12, Math.round((r * 2 * Math.PI) / (step * 2.2)));
  const ix = Math.round(x), iy = Math.round(y);
  ctx.fillStyle = color;
  for (let i = 0; i < segs; i++) {
    if (dashed && i % 2 === 1) continue;
    const a = rot + (i * Math.PI * 2) / segs;
    ctx.fillRect(ix + Math.round(Math.cos(a) * r) - 1, iy + Math.round(Math.sin(a) * r) - 1, step, step);
  }
}

function render() {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Camera shake offset (quantized to pixels)
  if (gameState === "PLAYING" && shakeTrauma > 0.2) {
    const sx = Math.round((Math.random() - 0.5) * shakeTrauma);
    const sy = Math.round((Math.random() - 0.5) * shakeTrauma);
    ctx.translate(sx, sy);
  }

  // Banded 16-bit deep space backdrop
  ctx.fillStyle = "#040614";
  ctx.fillRect(-20, -20, W + 40, H + 40);
  ctx.fillStyle = "#070c24";
  ctx.fillRect(Math.round(W * 0.08), Math.round(H * 0.08), Math.round(W * 0.84), Math.round(H * 0.84));
  ctx.fillStyle = "#0c1538";
  ctx.fillRect(Math.round(W * 0.22), Math.round(H * 0.2), Math.round(W * 0.56), Math.round(H * 0.6));

  // Pixel orbital sector rings
  [120, 240, 380].forEach((rad, idx) => {
    pxRing(W * 0.5, H * 0.5, rad, "rgba(56, 232, 255, 0.14)", 2, idx % 2 === 1, simTime * (idx === 1 ? -0.18 : 0.12));
  });

  // Quantized parallax pixel starfield
  for (const s of stars) {
    const alpha = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(simTime * 2.2 + s.twinkle));
    const sz = Math.max(2, Math.round(s.z * 1.5));
    ctx.fillStyle = `rgba(218, 232, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(Math.round(s.x * W), Math.round(s.y * H), sz, sz);
  }

  if (gameState === "TITLE_MENU") {
    ctx.restore();
    return;
  }

  // Pixel shockwave rings
  for (const r of rings) {
    const t = 1 - r.life / r.maxLife;
    const rad = r.r + (r.maxR - r.r) * t;
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
    pxRing(r.x, r.y, rad, r.color, 3, false);
  }
  ctx.globalAlpha = 1;

  // Pixel crate pickups
  for (const pk of pickups) {
    const px = Math.round(pk.x);
    const py = Math.round(pk.y + Math.sin(pk.bob) * 3);
    const col = pk.kind === "repair" ? "#7bf174" : pk.kind === "rapid" ? "#ffb627" : "#38e8ff";
    const glyph = pk.kind === "repair" ? "+" : pk.kind === "rapid" ? "R" : "N";
    ctx.fillStyle = "#040614";
    ctx.fillRect(px - 10, py - 10, 20, 20);
    ctx.fillStyle = col;
    ctx.fillRect(px - 8, py - 8, 16, 16);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 8, py - 8, 16, 2);
    ctx.fillStyle = "#040614";
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillText(glyph, px + 1, py + 4);
  }

  // Enemy laser windup telegraphs & 16-bit pixel invaders
  for (const en of enemies) {
    if ((en.kind === "lancer" || en.kind === "boss") && en.telegraph > 0) {
      ctx.save();
      const pulseCol = Math.floor(simTime * 20) % 2 === 0 ? "#ff5268" : "#ffb627";
      ctx.fillStyle = pulseCol;
      for (let d = 24; d < 520; d += 18) {
        const lx = Math.round(en.x + Math.cos(en.aimAngle) * d);
        const ly = Math.round(en.y + Math.sin(en.aimAngle) * d);
        ctx.fillRect(lx - 2, ly - 2, en.kind === "boss" ? 5 : 3, en.kind === "boss" ? 5 : 3);
      }
      ctx.restore();
    }

    if (en.kind === "mine" && en.telegraph > 0.25) {
      pxRing(en.x, en.y, en.r + en.telegraph * 26, "#ff9b42", 2, true, simTime * 4);
    }

    ctx.save();
    ctx.translate(Math.round(en.x), Math.round(en.y));
    ctx.rotate(en.aimAngle);
    const isHit = en.flash > 0;
    const r = Math.round(en.r);

    if (en.kind === "scout" || en.kind === "shard") {
      const col = isHit ? "#ffffff" : en.kind === "shard" ? "#c084fc" : "#38e8ff";
      ctx.fillStyle = "#040614";
      ctx.fillRect(-r - 2, -r, r * 2 + 6, r * 2);
      ctx.fillStyle = col;
      ctx.fillRect(-r, -Math.round(r * 0.72), Math.round(r * 1.15), Math.round(r * 1.44));
      ctx.fillRect(-Math.round(r * 0.2), -Math.round(r * 0.42), r, Math.round(r * 0.84));
      ctx.fillRect(Math.round(r * 0.4), -3, Math.round(r * 0.8), 6);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-2, -3, 5, 6);
    } else if (en.kind === "lancer") {
      const col = isHit ? "#ffffff" : "#ff5268";
      ctx.fillStyle = "#040614";
      ctx.fillRect(-r - 2, -r, r * 2 + 8, r * 2);
      ctx.fillStyle = col;
      ctx.fillRect(-r, -Math.round(r * 0.82), Math.round(r * 0.9), Math.round(r * 1.64));
      ctx.fillRect(-4, -Math.round(r * 0.45), r + 4, Math.round(r * 0.9));
      ctx.fillRect(r - 2, -3, 8, 6);
      ctx.fillStyle = "#ffb627";
      ctx.fillRect(-6, -4, 6, 8);
    } else if (en.kind === "splitter") {
      const col = isHit ? "#ffffff" : "#a855f7";
      ctx.fillStyle = "#040614";
      ctx.fillRect(-r - 2, -r - 2, r * 2 + 4, r * 2 + 4);
      ctx.fillStyle = col;
      ctx.fillRect(-r, -Math.round(r * 0.6), r * 2, Math.round(r * 1.2));
      ctx.fillRect(-Math.round(r * 0.6), -r, Math.round(r * 1.2), r * 2);
      ctx.fillStyle = "#e9d5ff";
      ctx.fillRect(-Math.round(r * 0.35), -Math.round(r * 0.35), Math.round(r * 0.7), Math.round(r * 0.7));
    } else if (en.kind === "mine") {
      const col = isHit ? "#ffffff" : "#ff9b42";
      ctx.fillStyle = col;
      ctx.fillRect(-r, -4, r * 2, 8);
      ctx.fillRect(-4, -r, 8, r * 2);
      ctx.fillRect(-Math.round(r * 0.7), -Math.round(r * 0.7), Math.round(r * 1.4), Math.round(r * 1.4));
      ctx.fillStyle = "#080d22";
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = "#ff5268";
      ctx.fillRect(-2, -2, 4, 4);
    } else if (en.kind === "boss") {
      const col = isHit ? "#ffffff" : "#ff5268";
      ctx.fillStyle = "#040614";
      ctx.fillRect(-r - 4, -r - 4, r * 2 + 12, r * 2 + 8);
      ctx.fillStyle = col;
      ctx.fillRect(-r, -Math.round(r * 0.86), Math.round(r * 1.35), Math.round(r * 1.72));
      ctx.fillRect(0, -Math.round(r * 0.56), r, Math.round(r * 1.12));
      ctx.fillRect(r - 4, -12, 12, 24);
      ctx.fillStyle = "#ffb627";
      ctx.fillRect(-r, -Math.round(r * 0.86), Math.round(r * 1.35), 5);
      ctx.fillRect(-r, Math.round(r * 0.86) - 5, Math.round(r * 1.35), 5);
      ctx.fillStyle = "#040614";
      ctx.fillRect(-10, -14, 24, 28);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-2, -8, 10, 16);

      ctx.restore();
      ctx.save();
      const bw = 96;
      const pct = Math.max(0, en.hp / en.maxHp);
      const hx = Math.round(en.x - bw / 2);
      const hy = Math.round(en.y - en.r - 20);
      ctx.fillStyle = "#040614";
      ctx.fillRect(hx - 2, hy - 2, bw + 4, 11);
      ctx.fillStyle = "#151c3d";
      ctx.fillRect(hx, hy, bw, 7);
      ctx.fillStyle = "#ffb627";
      ctx.fillRect(hx, hy, Math.round(bw * pct), 7);
      ctx.restore();
      continue;
    }
    ctx.restore();
  }

  // Pixel plasma bolts & enemy projectiles
  for (const b of playerBolts) {
    const bx = Math.round(b.x);
    const by = Math.round(b.y);
    ctx.fillStyle = b.color;
    ctx.fillRect(bx - 4, by - 4, 8, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(bx - 2, by - 2, 4, 4);
  }
  for (const ep of enemyProjectiles) {
    const px = Math.round(ep.x);
    const py = Math.round(ep.y);
    const sz = Math.max(6, Math.round(ep.r * 2));
    const half = Math.round(sz / 2);
    ctx.fillStyle = ep.color;
    ctx.fillRect(px - half, py - half, sz, sz);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }

  // Pixel dash afterimages
  const buddy = getActiveBuddy();
  const theme = BUDDY_THEMES[buddy];
  for (const ai of afterimages) {
    ctx.save();
    ctx.globalAlpha = (ai.life / ai.maxLife) * 0.42;
    ctx.translate(Math.round(ai.x), Math.round(ai.y));
    ctx.rotate(ai.angle);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(-14, -10, 22, 20);
    ctx.fillRect(8, -5, 10, 10);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // Player Buddy Vanguard Pixel Starfighter
  const showShip = player.invulnTimer <= 0 || Math.floor(simTime * 22) % 2 === 0;
  if (showShip) {
    const evoLv = window.DHOL_CREW?.getLevel?.(buddy) || 1;
    const px = Math.round(player.x);
    const py = Math.round(player.y);

    ctx.save();
    ctx.translate(px, py);
    window.DHOL_CREW?.drawEvolutionFx?.(ctx, 0, 0, evoLv, theme.primary, simTime * 1000, 22, buddy);
    ctx.rotate(player.angle);
    ctx.scale(player.squashX, player.squashY);

    // Parry dash pixel shield ring
    if (player.dashTimer > 0) {
      pxRing(0, 0, 28, "#7bf174", 3, false);
    }

    // Stepped pixel engine flame
    const fLen = 8 + (Math.floor(simTime * 24) % 2) * 5;
    ctx.fillStyle = player.dashTimer > 0 ? "#7bf174" : theme.accent;
    ctx.fillRect(-12 - fLen, -5, fLen, 10);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-10 - Math.round(fLen * 0.5), -2, Math.round(fLen * 0.5), 4);

    // Pixel Starfighter outline + stepped hull
    ctx.fillStyle = "#040614";
    ctx.fillRect(-15, -15, 22, 30);
    ctx.fillRect(-5, -10, 24, 20);
    ctx.fillRect(14, -4, 9, 8);

    ctx.fillStyle = player.hitFlash > 0 ? "#ff5268" : theme.hull;
    ctx.fillRect(-13, -13, 16, 26);
    ctx.fillRect(-6, -8, 22, 16);
    ctx.fillRect(14, -3, 7, 6);

    // Buddy accent wing stripes & gun pods
    ctx.fillStyle = theme.primary;
    ctx.fillRect(-12, -13, 12, 5);
    ctx.fillRect(-12, 8, 12, 5);
    ctx.fillRect(2, -7, 11, 14);

    // Upright mascot pilot inside cockpit
    ctx.save();
    ctx.rotate(-player.angle);
    ctx.fillStyle = "#060b20";
    ctx.fillRect(-8, -8, 16, 16);
    const drewSprite = window.DHOL_CREW?.drawMascotSprite?.(
      ctx,
      buddy,
      evoLv,
      0,
      0,
      20,
      simTime * 1000,
      { bobAmp: 0 }
    );
    if (!drewSprite) {
      ctx.fillStyle = theme.primary;
      ctx.fillRect(-4, -4, 8, 8);
    }
    ctx.restore();

    ctx.restore();
  }

  // Quantized pixel particles
  for (const p of particlePool) {
    if (!p.active) continue;
    const sz = Math.max(2, Math.round(p.size));
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x - sz * 0.5), Math.round(p.y - sz * 0.5), sz, sz);
  }
  ctx.globalAlpha = 1;

  // Floating combo/reward popups
  for (const ft of floatTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / 0.75);
    ctx.font = '700 11px "Silkscreen", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "#040614";
    ctx.fillText(ft.text, Math.round(ft.x) + 2, Math.round(ft.y) + 2);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
  }
  ctx.globalAlpha = 1;

  // Center wave announcement banner
  if (waveBannerTimer > 0) {
    ctx.globalAlpha = Math.min(1, waveBannerTimer);
    ctx.font = '18px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = wave === 5 && !endlessMode ? "#ff5268" : "#ffb627";
    const msg = wave === 5 && !endlessMode ? "SECTOR 05 // DREADNOUGHT" : `SECTOR ${String(wave).padStart(2, "0")}`;
    ctx.fillText(msg, W * 0.5, H * 0.22);
    ctx.globalAlpha = 1;
  }

  // Crisp 16-bit pixel aim reticle
  if (gameState === "PLAYING" && pointer.moved && !touchMove.active) {
    const rx = Math.round(pointer.x);
    const ry = Math.round(pointer.y);
    pxRing(rx, ry, 10, "rgba(56, 232, 255, 0.8)", 2, true);
    ctx.fillStyle = "#38e8ff";
    ctx.fillRect(rx - 14, ry - 1, 7, 2);
    ctx.fillRect(rx + 7, ry - 1, 7, 2);
    ctx.fillRect(rx - 1, ry - 14, 2, 7);
    ctx.fillRect(rx - 1, ry + 7, 2, 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(rx - 1, ry - 1, 2, 2);
  }

  ctx.restore();
}

// =========================================================
// WIRE BUTTONS & 60FPS MAIN LOOP
// =========================================================
startBtn.addEventListener("click", startNewSortie);
muteBtn.addEventListener("click", toggleMute);
titleMuteBtn.addEventListener("click", toggleMute);
pauseBtn.addEventListener("click", () => {
  if (gameState === "PLAYING") setGameState("PAUSED");
  else if (gameState === "PAUSED") setGameState("PLAYING");
});

syncMuteUi();
syncHud();

let lastTimestamp = performance.now();
function loop(now) {
  const rawDt = (now - lastTimestamp) / 1000;
  lastTimestamp = now;
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  updateSimulation(dt);
  render();

  for (const k in justPressed) justPressed[k] = false;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
