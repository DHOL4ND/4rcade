const key = "color";

function readScore(id) {
  try { return +localStorage.getItem("dhol_"+id)||0 } catch(e) { return 0 }
}

function save(score) {
  const old = readScore(key);
  if (score > old) {
    try { localStorage.setItem("dhol_"+key, score) } catch(e) {}
    const high = document.getElementById("high");
    if (high) high.textContent = score;
    return true;
  }
  return false;
}

function sfx(name) {
  window.DHOL_SFX?.play(name);
}

function shell(html, help) {
  const mount = document.getElementById("mount");
  const controls = document.getElementById("controls");
  mount.innerHTML = `<div class="screen color-screen">${html ? `<div class="play-ui">${html}</div>` : ""}</div>`;
  controls.textContent = help;
}

export const gameInfo = {
  id: "color",
  title: "COLOR SWAP",
  name: "Color Swap",
  description: "Match colors and clear the board.",
  category: "puzzle",
  art: "COLOR",
  thumbnail: "",
  version: "1.3.0"
};

let cleanupFn = null;

export function init() {
  cleanupFn?.();
  cleanupFn = color();
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}

function color(){
  const pxCoin = `<svg class="hud-px-icon coin" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="5" y="2" width="6" height="12" fill="#ffd11a"/><rect x="3" y="4" width="10" height="8" fill="#ffd11a"/><rect x="4" y="3" width="8" height="10" fill="#ff9e18"/><rect x="5" y="4" width="6" height="8" fill="#ffd11a"/><rect x="7" y="5" width="2" height="6" fill="#fff4a3"/><rect x="5" y="4" width="2" height="2" fill="#ffffff"/></svg>`;
  const pxWingL = `<svg class="hud-px-icon wing" viewBox="0 0 18 14" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="2" width="10" height="3" fill="#ffd11a"/><rect x="4" y="5" width="10" height="3" fill="#ffe77a"/><rect x="7" y="8" width="9" height="3" fill="#ff9e18"/><rect x="11" y="10" width="5" height="2" fill="#ffd11a"/></svg>`;
  const pxWingR = `<svg class="hud-px-icon wing" viewBox="0 0 18 14" shape-rendering="crispEdges" aria-hidden="true"><rect x="6" y="2" width="10" height="3" fill="#ffd11a"/><rect x="4" y="5" width="10" height="3" fill="#ffe77a"/><rect x="2" y="8" width="9" height="3" fill="#ff9e18"/><rect x="2" y="10" width="5" height="2" fill="#ffd11a"/></svg>`;
  const pxHeart = `<svg class="hud-px-icon heart" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="3" width="4" height="3" fill="#ff218c"/><rect x="9" y="3" width="4" height="3" fill="#ff218c"/><rect x="2" y="4" width="12" height="4" fill="#ff218c"/><rect x="3" y="8" width="10" height="3" fill="#d9146e"/><rect x="5" y="11" width="6" height="2" fill="#d9146e"/><rect x="7" y="13" width="2" height="1" fill="#a10a4e"/><rect x="4" y="4" width="2" height="2" fill="#ff9fd0"/></svg>`;
  const pxRuneStar = `<svg class="goal-px-svg" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="7" y="1" width="2" height="14" fill="#c46cff"/><rect x="1" y="7" width="14" height="2" fill="#c46cff"/><rect x="5" y="5" width="6" height="6" fill="#ffd11a"/><rect x="7" y="3" width="2" height="10" fill="#ffe985"/><rect x="3" y="7" width="10" height="2" fill="#ffe985"/><rect x="7" y="7" width="2" height="2" fill="#ffffff"/></svg>`;
  const pxConstellationL = `<svg class="color-constellation left" viewBox="0 0 160 300" fill="none" shape-rendering="crispEdges" aria-hidden="true"><line x1="36" y1="42" x2="88" y2="74" stroke="rgba(130,170,255,0.22)" stroke-width="1"/><line x1="88" y1="74" x2="62" y2="118" stroke="rgba(130,170,255,0.22)" stroke-width="1"/><line x1="62" y1="118" x2="112" y2="148" stroke="rgba(130,170,255,0.18)" stroke-width="1"/><line x1="62" y1="118" x2="28" y2="162" stroke="rgba(130,170,255,0.18)" stroke-width="1"/><line x1="48" y1="224" x2="96" y2="256" stroke="rgba(130,170,255,0.2)" stroke-width="1"/><line x1="96" y1="256" x2="128" y2="218" stroke="rgba(130,170,255,0.2)" stroke-width="1"/><rect x="34" y="40" width="4" height="4" fill="#9bc0ff"/><rect x="86" y="72" width="5" height="5" fill="#ffd11a"/><rect x="60" y="116" width="4" height="4" fill="#08d9ff"/><rect x="110" y="146" width="3" height="3" fill="#9bc0ff"/><rect x="26" y="160" width="3" height="3" fill="#9bc0ff"/><rect x="46" y="222" width="4" height="4" fill="#c46cff"/><rect x="94" y="254" width="5" height="5" fill="#ffffff"/><rect x="126" y="216" width="4" height="4" fill="#08d9ff"/></svg>`;
  const pxConstellationR = `<svg class="color-constellation right" viewBox="0 0 160 300" fill="none" shape-rendering="crispEdges" aria-hidden="true"><line x1="124" y1="54" x2="74" y2="88" stroke="rgba(130,170,255,0.22)" stroke-width="1"/><line x1="74" y1="88" x2="108" y2="132" stroke="rgba(130,170,255,0.2)" stroke-width="1"/><line x1="108" y1="132" x2="54" y2="168" stroke="rgba(130,170,255,0.18)" stroke-width="1"/><line x1="98" y1="216" x2="56" y2="246" stroke="rgba(130,170,255,0.2)" stroke-width="1"/><line x1="56" y1="246" x2="112" y2="270" stroke="rgba(130,170,255,0.2)" stroke-width="1"/><rect x="122" y="52" width="4" height="4" fill="#ffd11a"/><rect x="72" y="86" width="5" height="5" fill="#ffffff"/><rect x="106" y="130" width="4" height="4" fill="#08d9ff"/><rect x="52" y="166" width="3" height="3" fill="#9bc0ff"/><rect x="96" y="214" width="4" height="4" fill="#c46cff"/><rect x="54" y="244" width="5" height="5" fill="#9bc0ff"/><rect x="110" y="268" width="4" height="4" fill="#ffd11a"/></svg>`;

  shell(`
    ${pxConstellationL}
    ${pxConstellationR}
    <div class="color-stage">
      <div class="color-puzzle-banner">
        <span class="banner-wing left" aria-hidden="true"></span>
        <span class="game-kicker" id="cpzl">PUZZLE / 001</span>
        <span class="banner-wing right" aria-hidden="true"></span>
      </div>

      <div class="color-head">
        <div class="color-instructions">
          <span class="step"><b>1</b> PICK</span>
          <span class="arrow">→</span>
          <span class="step"><b>2</b> SWAP</span>
          <span class="arrow">→</span>
          <span class="step"><b>3</b> MATCH 3+</span>
        </div>
        <div class="color-legend">
          <span><i class="legend-dot pink"></i>PINK</span>
          <span><i class="legend-dot cyan"></i>CYAN</span>
          <span><i class="legend-dot lime"></i>LIME</span>
          <span><i class="legend-dot yellow"></i>GOLD</span>
        </div>
      </div>

      <div class="color-status">
        <div><small>SCORE:</small><span class="status-val">${pxCoin}<b id="cs">0</b></span></div>
        <div class="combo-box"><small>COMBO</small><span class="status-val">${pxWingL}<b id="combo">x1</b>${pxWingR}</span></div>
        <div><small>MOVES:</small><span class="status-val">${pxHeart}<b id="moves">30</b></span></div>
      </div>

      <div class="neon-wrap color-wrap">
        <span class="frame-corner tl" aria-hidden="true"></span>
        <span class="frame-corner tr" aria-hidden="true"></span>
        <span class="frame-corner bl" aria-hidden="true"></span>
        <span class="frame-corner br" aria-hidden="true"></span>
        <div class="color-toast" id="ct">MAKE A MATCH</div>
        <div class="color-board-frame">
          <div class="color-board" id="cg"></div>
          <div class="color-fx-layer" id="cfx" aria-hidden="true"></div>
        </div>
        <div class="center-message" id="co">
          <div class="pixel-title small-title">COLOR<br>SWAP</div>
          <div class="message-sub">SWIPE OR CLICK TO SWAP · MATCH 4+ FOR BONUS MOVES</div>
          <div class="mini-help"><span>SWIPE ANY TILE</span><span>OR CLICK ADJACENT</span></div>
          <button class="action-btn" id="cstart">START PUZZLE</button>
        </div>
      </div>

      <div class="color-footer">
        <div class="goal-card">
          <span class="goal-icon">${pxRuneStar}</span>
          <div><b>YOUR GOAL:</b><small>MATCH 4+ TILES FOR +2 MOVES. AUTO-HINT AFTER 4.5S IDLE.</small></div>
        </div>
        <div class="game-actions">
          <button class="action-btn small ghost" id="chint">HINT</button>
          <button class="action-btn small" id="crestart">RESTART</button>
        </div>
      </div>
    </div>
  `,`Controls: Swipe/drag any tile into an adjacent neighbor, or click one tile then an adjacent tile. Match 4+ tiles or build x3+ cascades for bonus moves!`);

  const TILE_STYLES = [
    { name: "PINK", color: "#ff218c", bg: "#2e103b", border: "#9b2a7d", inner: "#ff72ba", rgb: "255,33,140" },
    { name: "CYAN", color: "#08d9ff", bg: "#10244a", border: "#2672b8", inner: "#78ecff", rgb: "8,217,255" },
    { name: "LIME", color: "#8cf126", bg: "#142f1c", border: "#3d8c30", inner: "#c7ff78", rgb: "140,241,38" },
    { name: "GOLD", color: "#ffd11a", bg: "#3b230d", border: "#b87a24", inner: "#ffea75", rgb: "255,209,26" }
  ];

  // Rich 24x24 16-bit faceted pixel gems matching the mockup art
  const pxGems = [
    // 0: PINK — 4-pointed radiant magenta star jewel
    `<svg class="tile-px-svg" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="10" y="2" width="4" height="20" fill="#630836"/>
      <rect x="2" y="10" width="20" height="4" fill="#630836"/>
      <rect x="8" y="6" width="8" height="12" fill="#8c0c4d"/>
      <rect x="6" y="8" width="12" height="8" fill="#8c0c4d"/>
      <rect x="11" y="3" width="2" height="18" fill="#e61c80"/>
      <rect x="3" y="11" width="18" height="2" fill="#e61c80"/>
      <rect x="9" y="7" width="6" height="10" fill="#ff3ca6"/>
      <rect x="7" y="9" width="10" height="6" fill="#ff3ca6"/>
      <rect x="11" y="4" width="1" height="7" fill="#ff8ad0"/>
      <rect x="4" y="11" width="7" height="1" fill="#ff8ad0"/>
      <rect x="10" y="10" width="4" height="4" fill="#ffb8e4"/>
      <rect x="11" y="11" width="2" height="2" fill="#ffffff"/>
    </svg>`,
    // 1: CYAN — Faceted octagonal sapphire diamond
    `<svg class="tile-px-svg" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="7" y="2" width="10" height="20" fill="#073b6e"/>
      <rect x="4" y="5" width="16" height="14" fill="#073b6e"/>
      <rect x="2" y="8" width="20" height="8" fill="#073b6e"/>
      <rect x="8" y="3" width="8" height="18" fill="#0a84cc"/>
      <rect x="5" y="6" width="14" height="12" fill="#0a84cc"/>
      <rect x="3" y="9" width="18" height="6" fill="#0a84cc"/>
      <rect x="8" y="4" width="6" height="7" fill="#32cbff"/>
      <rect x="5" y="7" width="7" height="6" fill="#32cbff"/>
      <rect x="8" y="7" width="8" height="10" fill="#18a8f0"/>
      <rect x="9" y="8" width="6" height="8" fill="#63e6ff"/>
      <rect x="10" y="9" width="3" height="3" fill="#ffffff"/>
      <rect x="7" y="5" width="3" height="2" fill="#d9f9ff"/>
    </svg>`,
    // 2: LIME — Faceted 3D emerald pyramid triangle
    `<svg class="tile-px-svg" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="10" y="2" width="4" height="3" fill="#1b5916"/>
      <rect x="8" y="5" width="8" height="4" fill="#1b5916"/>
      <rect x="6" y="9" width="12" height="4" fill="#1b5916"/>
      <rect x="4" y="13" width="16" height="4" fill="#1b5916"/>
      <rect x="2" y="17" width="20" height="4" fill="#1b5916"/>
      <rect x="11" y="3" width="2" height="3" fill="#5bd629"/>
      <rect x="9" y="6" width="6" height="3" fill="#5bd629"/>
      <rect x="7" y="9" width="10" height="4" fill="#46ba1e"/>
      <rect x="5" y="13" width="14" height="4" fill="#3aa616"/>
      <rect x="3" y="17" width="18" height="3" fill="#2c8510"/>
      <rect x="10" y="5" width="2" height="12" fill="#9eff47"/>
      <rect x="7" y="10" width="4" height="7" fill="#8cf126"/>
      <rect x="4" y="15" width="8" height="3" fill="#6ee022"/>
      <rect x="10" y="6" width="2" height="5" fill="#e6ffad"/>
      <rect x="8" y="11" width="2" height="2" fill="#ffffff"/>
    </svg>`,
    // 3: GOLD — Concentric carved golden square artifact
    `<svg class="tile-px-svg" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" fill="#703b07"/>
      <rect x="4" y="4" width="16" height="16" fill="#d98714"/>
      <rect x="4" y="4" width="15" height="3" fill="#ffd94a"/>
      <rect x="4" y="4" width="3" height="15" fill="#ffd94a"/>
      <rect x="6" y="17" width="14" height="3" fill="#9c5508"/>
      <rect x="17" y="6" width="3" height="14" fill="#9c5508"/>
      <rect x="7" y="7" width="10" height="10" fill="#592e04"/>
      <rect x="8" y="8" width="8" height="8" fill="#ffb81c"/>
      <rect x="8" y="8" width="7" height="2" fill="#ffe985"/>
      <rect x="8" y="8" width="2" height="7" fill="#ffe985"/>
      <rect x="10" y="10" width="4" height="4" fill="#703b07"/>
      <rect x="11" y="11" width="2" height="2" fill="#ffd11a"/>
      <rect x="5" y="5" width="2" height="2" fill="#ffffff"/>
    </svg>`
  ];

  const reducedMotion = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  let board = [], sel = null, score = 0, combo = 1, bestCombo = 1, moves = 30, puzzleRound = 1;
  let running = false, locked = false, runId = 0, hintPair = null, idleTimer = null, toastTimer = null;
  let dragState = null, suppressClick = false;

  const el = id => document.getElementById(id);

  function animMs(ms) {
    return reducedMotion ? 16 : ms;
  }

  function clearIdleHint(){
    clearTimeout(idleTimer);
    if(hintPair){
      hintPair=null;
      document.querySelectorAll(".color-tile.hint-pulse").forEach(t=>t.classList.remove("hint-pulse"));
    }
  }

  function scheduleIdleHint(){
    clearTimeout(idleTimer);
    if(!running||locked)return;
    idleTimer=setTimeout(()=>showHint(true),4500);
  }

  function findLegalPair(b=board){
    for(let i=0;i<36;i++){
      const r=Math.floor(i/6),c=i%6;
      const swaps=[];
      if(c<5)swaps.push(i+1);
      if(r<5)swaps.push(i+6);
      for(const j of swaps){
        [b[i],b[j]]=[b[j],b[i]];
        const ok=findMatches(b).length>0;
        [b[i],b[j]]=[b[j],b[i]];
        if(ok)return [i,j];
      }
    }
    return null;
  }

  function showHint(auto=false){
    if(!running||locked)return;
    const pair=findLegalPair(board);
    if(!pair)return;
    hintPair=pair;
    document.querySelectorAll(".color-tile").forEach(t=>{
      const i=+t.dataset.i;
      t.classList.toggle("hint-pulse",i===pair[0]||i===pair[1]);
    });
    if(!auto){
      sfx("step");
      showToast("TRY THIS SWAP!","info");
    }
  }

  function start(){
    runId++;
    clearIdleHint();
    board=makeBoard();
    sel=null;score=0;combo=1;bestCombo=1;moves=30;puzzleRound=1;running=true;locked=false;dragState=null;suppressClick=false;
    el("cs").textContent=0;el("combo").textContent="x1";el("moves").textContent=30;
    const pzlEl = el("cpzl");
    if (pzlEl) pzlEl.textContent = "PUZZLE / 001";
    const fxEl = el("cfx");
    if (fxEl) fxEl.innerHTML = "";
    el("ct").textContent="MAKE A MATCH";
    el("ct").className="color-toast";
    el("co").classList.add("hidden");
    sfx("powerup");
    render();
    scheduleIdleHint();
  }

  function makeBoard(){
    for(let attempt=0;attempt<500;attempt++){
      const b=Array.from({length:36},()=>Math.floor(Math.random()*4));
      if(!findMatches(b).length && findLegalPair(b)) return b;
    }
    const b=Array(36).fill(0);
    for(let i=0;i<36;i++){
      const choices=[0,1,2,3].filter(v=>{
        const r=Math.floor(i/6),c=i%6;
        return !(c>=2 && b[i-1]===v && b[i-2]===v) &&
               !(r>=2 && b[i-6]===v && b[i-12]===v);
      });
      b[i]=choices[Math.floor(Math.random()*choices.length)];
    }
    return findLegalPair(b)?b:Array.from({length:36},(_,i)=>(i*7)%4);
  }

  function getGridStepPx() {
    const t0 = document.querySelector('.color-tile[data-i="0"]');
    const t6 = document.querySelector('.color-tile[data-i="6"]');
    if (t0 && t6) {
      return t6.getBoundingClientRect().top - t0.getBoundingClientRect().top;
    }
    return 66;
  }

  function render(dropOffsets = null){
    const cg = el("cg");
    if (!cg) return;
    cg.innerHTML = board.map((v,i)=>{
      const st = TILE_STYLES[v];
      return `<button class="color-tile" data-i="${i}" style="--tile:${st.color};--tile-bg:${st.bg};--tile-border:${st.border};--tile-inner:${st.inner};--tile-rgb:${st.rgb}">
        <span class="tile-reticle" aria-hidden="true"></span>
        <span class="tile-shape">${pxGems[v]}</span>
        <small>${st.name}</small>
      </button>`;
    }).join("");

    document.querySelectorAll(".color-tile").forEach(b=>{
      b.onclick = () => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        pick(+b.dataset.i);
      };
    });

    if (dropOffsets && !reducedMotion) {
      const stepY = getGridStepPx();
      const dropping = [];
      for (let i = 0; i < 36; i++) {
        const rows = dropOffsets[i] || 0;
        if (rows > 0) {
          const tile = document.querySelector(`.color-tile[data-i="${i}"]`);
          if (tile) {
            tile.style.transition = "none";
            tile.style.transform = `translate3d(0, ${-Math.round(rows * stepY)}px, 0)`;
            dropping.push({ tile, rows });
          }
        }
      }
      if (dropping.length) {
        cg.getBoundingClientRect();
        requestAnimationFrame(() => {
          dropping.forEach(({ tile, rows }) => {
            const dur = Math.min(260, 145 + rows * 25);
            tile.style.transition = `transform ${dur}ms cubic-bezier(0.22, 1, 0.36, 1)`;
            tile.style.transform = "translate3d(0, 0, 0)";
            tile.addEventListener("transitionend", () => {
              tile.style.transition = "";
              tile.style.transform = "";
            }, { once: true });
          });
        });
      }
    }

    updateSelection();
  }

  function updateSelection(){
    document.querySelectorAll(".color-tile").forEach(b=>{
      const i=+b.dataset.i;
      b.classList.toggle("selected",i===sel);
      b.classList.toggle("possible",sel!==null&&isAdjacent(sel,i));
    });
  }

  function isAdjacent(a,b){
    if(a===null||b===null)return false;
    const ar=Math.floor(a/6),ac=a%6,br=Math.floor(b/6),bc=b%6;
    return Math.abs(ar-br)+Math.abs(ac-bc)===1;
  }

  function spawnPopSparks(indices) {
    const fx = el("cfx");
    const frame = fx?.parentElement;
    if (!fx || !frame || reducedMotion) return;
    const frameRect = frame.getBoundingClientRect();
    indices.forEach(idx => {
      const tile = document.querySelector(`.color-tile[data-i="${idx}"]`);
      if (!tile) return;
      const r = tile.getBoundingClientRect();
      const cx = r.left - frameRect.left + r.width / 2;
      const cy = r.top - frameRect.top + r.height / 2;
      const col = TILE_STYLES[board[idx]]?.color || "#ffd11a";
      for (let p = 0; p < 5; p++) {
        const spark = document.createElement("span");
        spark.className = "color-px-spark";
        const ang = (Math.PI * 2 * p) / 5 + (Math.random() - 0.5) * 0.5;
        const dist = 16 + Math.random() * 20;
        spark.style.left = `${Math.round(cx)}px`;
        spark.style.top = `${Math.round(cy)}px`;
        spark.style.background = p === 0 ? "#ffffff" : col;
        spark.style.setProperty("--sx", `${Math.round(Math.cos(ang) * dist)}px`);
        spark.style.setProperty("--sy", `${Math.round(Math.sin(ang) * dist)}px`);
        fx.appendChild(spark);
        setTimeout(() => spark.remove(), 340);
      }
    });
  }

  function performSwap(a, b) {
    if (!running || locked) return;
    const token = runId;
    sel = null;
    locked = true;
    clearIdleHint();
    updateSelection();

    const tileA = document.querySelector(`.color-tile[data-i="${a}"]`);
    const tileB = document.querySelector(`.color-tile[data-i="${b}"]`);
    [board[a], board[b]] = [board[b], board[a]];
    const matched = findMatches(board);

    if (!tileA || !tileB) {
      finalizeSwap(a, b, matched, token);
      return;
    }

    const rA = tileA.getBoundingClientRect();
    const rB = tileB.getBoundingClientRect();
    const dx = Math.round(rB.left - rA.left);
    const dy = Math.round(rB.top - rA.top);
    const slideDur = animMs(160);

    tileA.classList.add("swapping-lead");
    tileB.classList.add("swapping-follow");
    tileA.style.transition = `transform ${slideDur}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    tileB.style.transition = `transform ${slideDur}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    sfx("dash");

    requestAnimationFrame(() => {
      if (token !== runId) return;
      tileA.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;
      tileB.style.transform = `translate3d(${-dx}px, ${-dy}px, 0) scale(0.96)`;
    });

    setTimeout(() => {
      if (token !== runId) return;
      if (!matched.length) {
        // Revert logical swap and smoothly slide tiles back!
        [board[a], board[b]] = [board[b], board[a]];
        tileA.classList.add("swap-reject");
        tileB.classList.add("swap-reject");
        sfx("crash");
        showToast("NO MATCH — TRY ANOTHER SWAP", "bad");

        const backDur = animMs(155);
        setTimeout(() => {
          if (token !== runId) return;
          tileA.style.transition = `transform ${backDur}ms cubic-bezier(0.3, 0.9, 0.35, 1.05)`;
          tileB.style.transition = `transform ${backDur}ms cubic-bezier(0.3, 0.9, 0.35, 1.05)`;
          tileA.style.transform = "translate3d(0, 0, 0)";
          tileB.style.transform = "translate3d(0, 0, 0)";
          setTimeout(() => {
            if (token !== runId) return;
            locked = false;
            render();
            scheduleIdleHint();
          }, backDur + 12);
        }, animMs(45));
        return;
      }

      finalizeSwap(a, b, matched, token);
    }, slideDur + 10);
  }

  function finalizeSwap(a, b, matched, token) {
    if (token !== runId) return;
    if (!matched.length) {
      [board[a], board[b]] = [board[b], board[a]];
      locked = false;
      sfx("crash");
      showToast("NO MATCH — TRY ANOTHER SWAP", "bad");
      render();
      scheduleIdleHint();
      return;
    }

    moves--;
    el("moves").textContent = moves;
    combo = 1;
    let earnedMoves = 0;
    if (matched.length >= 4) {
      earnedMoves = 2;
      moves += 2;
      el("moves").textContent = moves;
    }
    render();
    resolveMatches(matched, earnedMoves, () => {
      el("moves").textContent = moves;
      if (moves <= 0) {
        end(false);
      } else if (!findLegalPair(board)) {
        puzzleRound++;
        const pzlEl = el("cpzl");
        if (pzlEl) pzlEl.textContent = `PUZZLE / ${String(puzzleRound).padStart(3, "0")}`;
        showToast("NO MOVES — FRESH BOARD", "info");
        board = makeBoard();
        locked = false;
        render();
        scheduleIdleHint();
      } else {
        locked = false;
        scheduleIdleHint();
      }
    });
  }

  function pick(i){
    if(!running||locked)return;
    clearIdleHint();
    if(sel===null){
      sel=i;
      sfx("step");
      showToast("SWIPE OR PICK ADJACENT TILE","info");
      updateSelection();
      scheduleIdleHint();
      return;
    }
    if(i===sel){
      sel=null;showToast("SELECTION CLEARED","info");updateSelection();scheduleIdleHint();return;
    }
    if(!isAdjacent(sel,i)){
      sel=i;
      sfx("step");
      showToast("SELECTED NEW TILE — SWAP ADJACENT","info");
      updateSelection();
      scheduleIdleHint();
      return;
    }
    performSwap(sel, i);
  }

  function resolveMatches(matched,earnedMoves,done){
    const token=runId;
    if(!matched.length){done();return}
    bestCombo=Math.max(bestCombo,combo);
    const gained=matched.length*30*combo;
    score+=gained;
    el("cs").textContent=score;
    el("combo").textContent="x"+combo;

    if(combo>=3&&earnedMoves===0){
      moves+=1;
      el("moves").textContent=moves;
      sfx("powerup");
      showToast("+"+gained+" · COMBO +1 MOVE!","good");
    } else if(earnedMoves>0&&combo===1){
      sfx("powerup");
      showToast("+"+gained+" · 4+ MATCH +2 MOVES!","good");
    } else {
      sfx(combo>=2?"clear":"pop");
      showToast("+"+gained+(combo>1?" (x"+combo+")":" POINTS"),"good");
    }

    spawnPopSparks(matched);
    matched.forEach(i=>{
      const tile=document.querySelector(`[data-i="${i}"]`);
      if(tile)tile.classList.add("clearing");
    });

    setTimeout(()=>{
      if(token!==runId)return;
      matched.forEach(i=>board[i]=null);
      const dropOffsets = collapse();
      const next=findMatches(board);
      combo=Math.min(9,combo+1);
      render(dropOffsets);
      const settleMs = animMs(200);
      setTimeout(() => {
        if (token !== runId) return;
        if(next.length){
          el("combo").textContent="x"+combo;
          resolveMatches(next,0,done);
        }else{
          el("combo").textContent="x"+Math.max(1,combo-1);
          done();
        }
      }, settleMs);
    }, animMs(215));
  }

  function findMatches(b=board){
    const m=new Set();
    for(let r=0;r<6;r++){
      for(let c=0;c<6;c++){
        const k=r*6+c,v=b[k];
        if(v===null||v===undefined)continue;
        if(c<=3&&b[k+1]===v&&b[k+2]===v){
          m.add(k);m.add(k+1);m.add(k+2);
          if(c<=2&&b[k+3]===v)m.add(k+3);
          if(c<=1&&b[k+4]===v)m.add(k+4);
        }
        if(r<=3&&b[k+6]===v&&b[k+12]===v){
          m.add(k);m.add(k+6);m.add(k+12);
          if(r<=2&&b[k+18]===v)m.add(k+18);
          if(r<=1&&b[k+24]===v)m.add(k+24);
        }
      }
    }
    return [...m];
  }

  function collapse(){
    const dropOffsets = Array(36).fill(0);
    for(let c=0;c<6;c++){
      const surviving=[];
      for(let r=5;r>=0;r--){
        const v=board[r*6+c];
        if(v!==null&&v!==undefined)surviving.push({ val: v, fromRow: r });
      }
      let spawnIdx = 0;
      for(let r=5;r>=0;r--){
        const s = surviving[5 - r];
        if (s) {
          board[r*6+c] = s.val;
          dropOffsets[r*6+c] = Math.max(0, r - s.fromRow);
        } else {
          board[r*6+c] = Math.floor(Math.random()*4);
          spawnIdx++;
          dropOffsets[r*6+c] = r + spawnIdx;
        }
      }
    }
    return dropOffsets;
  }

  function showToast(text,type){
    const t=el("ct");t.textContent=text;t.className="color-toast "+type;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{t.textContent="MAKE A MATCH";t.className="color-toast"},1200);
  }

  function end(win=true){
    running=false;locked=false;dragState=null;
    clearIdleHint();
    sfx("gameover");
    const record=save(score);
    el("co").classList.remove("hidden");
    el("co").innerHTML=`
      <div class="pixel-title small-title">${record?"NEW RECORD!":(win?"PUZZLE COMPLETE":"OUT OF MOVES")}</div>
      <div class="final-score">${score}</div>
      <div class="message-sub">BEST COMBO x${bestCombo}</div>
      <button class="action-btn" id="cagain">PLAY AGAIN</button>`;
    el("cagain").onclick=start;
  }

  // Swipe / Drag gesture support on the board
  const cgEl = el("cg");
  if (cgEl) {
    let suppressTimer = null;
    const armSuppressClick = () => {
      suppressClick = true;
      clearTimeout(suppressTimer);
      suppressTimer = setTimeout(() => {
        suppressClick = false;
      }, 120);
    };

    cgEl.addEventListener("pointerdown", e => {
      if (!running || locked || e.button > 1 || dragState) return;
      const tile = e.target.closest(".color-tile");
      if (!tile) return;
      const idx = +tile.dataset.i;
      suppressClick = false;
      dragState = {
        idx,
        tile,
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
        moved: false,
        swapped: false
      };
      try { cgEl.setPointerCapture(e.pointerId); } catch {}
    });

    cgEl.addEventListener("pointermove", e => {
      if (!dragState || dragState.swapped || e.pointerId !== dragState.pointerId || !running || locked) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const adx = Math.abs(dx), ady = Math.abs(dy);
      if (adx < 4 && ady < 4) return;
      if (adx >= 8 || ady >= 8) dragState.moved = true;

      const r = Math.floor(dragState.idx / 6);
      const c = dragState.idx % 6;
      let tr = r, tc = c;
      if (adx >= ady) {
        tc += dx > 0 ? 1 : -1;
      } else {
        tr += dy > 0 ? 1 : -1;
      }
      const inGrid = tr >= 0 && tr < 6 && tc >= 0 && tc < 6;

      if (Math.max(adx, ady) >= 18) {
        dragState.tile.style.transform = "";
        dragState.swapped = true;
        armSuppressClick();
        const srcIdx = dragState.idx;
        const pid = dragState.pointerId;
        dragState = null;
        try { cgEl.releasePointerCapture(pid); } catch {}
        if (inGrid) {
          performSwap(srcIdx, tr * 6 + tc);
        }
        return;
      }

      // Live tactile drag nudge before swipe threshold triggers
      const pull = Math.min(8, Math.max(adx, ady) * 0.45) * (inGrid ? 1 : 0.35);
      const nx = adx >= ady ? Math.sign(dx) * pull : 0;
      const ny = ady > adx ? Math.sign(dy) * pull : 0;
      dragState.tile.style.transform = `translate3d(${Math.round(nx)}px, ${Math.round(ny)}px, 0) scale(1.04)`;
    });

    const resetDrag = e => {
      if (!dragState || (e && e.pointerId !== dragState.pointerId)) return;
      dragState.tile.style.transform = "";
      if (dragState.moved) armSuppressClick();
      const pid = dragState.pointerId;
      dragState = null;
      try { cgEl.releasePointerCapture(pid); } catch {}
    };
    cgEl.addEventListener("pointerup", resetDrag);
    cgEl.addEventListener("pointercancel", resetDrag);
  }

  el("cstart").onclick=start;
  el("crestart").onclick=start;
  el("chint").onclick=()=>showHint(false);

  return () => {
    runId++;
    running=false;
    clearIdleHint();
    clearTimeout(toastTimer);
  };
}
