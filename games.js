// DHØL Arcade — Automatic Game Discovery & Rich Library Cards
// Local server discovery + bundled fallback (no external API dependency).
// Adding a new game requires only one new .js file in /games/.

const EXCLUDED = new Set(["_template.js"]);

const LOCAL_FALLBACK_FILES = [
  "break-void.js",
  "bubble.js",
  "color.js",
  "croak.js",
  "forest.js",
  "neon.js",
  "orbit-core.js",
  "runner.js",
  "sky.js",
  "snake.js",
  "starshield.js",
  "turbo.js"
];

const SCORE_UNITS = {
  sky: "m",
  turbo: "m"
};

const KEY_ART_IMAGES = {
  starshield: "/assets/aistudio/image_b2465f38.png",
  forest: "/src/assets/images/mystic_forest_art_1796799602856.jpg",
  sky: "/src/assets/images/sky_bound_art_1796799602216.jpg",
  snake: "/src/assets/images/pixel_snake_art_1796799602977.jpg",
  croak: "/src/assets/images/croak_rush_art_1796799605303.jpg",
  "break-void": "/src/assets/images/break_void_art_1796799881697.jpg",
  runner: "/src/assets/images/star_runner_art_1796799882693.jpg",
  bubble: "/src/assets/images/bubble_burst_art_1796799884422.jpg"
};

let cachedGamesPromise = null;

function readScore(id) {
  try {
    return Number(localStorage.getItem(`dhol_${id}`)) || 0;
  } catch {
    return 0;
  }
}

export function getGameSceneSvg(id) {
  switch (id) {
    case "starshield":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <circle cx="225" cy="90" r="54" fill="none" stroke="#38e8ff" stroke-width="2" opacity="0.45"/>
        <circle cx="225" cy="90" r="36" fill="none" stroke="#ffb627" stroke-width="1.5" stroke-dasharray="6 5" opacity="0.5"/>
        <polygon points="154,78 106,58 120,78 106,98" fill="#e8f2ff"/>
        <polygon points="142,78 124,70 124,86" fill="#38e8ff"/>
        <rect x="168" y="76" width="22" height="4" rx="2" fill="#ffb627"/>
        <circle cx="242" cy="60" r="8" fill="#ff5268"/>
        <circle cx="264" cy="112" r="6" fill="#c084fc"/>
      </svg>`;
    case "neon":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <g fill="#ff218c">
          <rect x="64" y="28" width="18" height="12" rx="2"/><rect x="68" y="23" width="4" height="5"/><rect x="74" y="23" width="4" height="5"/>
          <rect x="114" y="28" width="18" height="12" rx="2"/><rect x="118" y="23" width="4" height="5"/><rect x="124" y="23" width="4" height="5"/>
          <rect x="164" y="28" width="18" height="12" rx="2"/><rect x="168" y="23" width="4" height="5"/><rect x="174" y="23" width="4" height="5"/>
          <rect x="214" y="28" width="18" height="12" rx="2"/><rect x="218" y="23" width="4" height="5"/><rect x="224" y="23" width="4" height="5"/>
        </g>
        <g fill="#ffd11a">
          <rect x="88" y="54" width="16" height="10" rx="2"/><rect x="138" y="54" width="16" height="10" rx="2"/>
          <rect x="188" y="54" width="16" height="10" rx="2"/><rect x="238" y="54" width="16" height="10" rx="2"/>
        </g>
        <rect x="158" y="82" width="4" height="22" rx="2" fill="#08d9ff"/>
        <rect x="158" y="68" width="4" height="10" rx="2" fill="#ffffff"/>
        <polygon points="160,118 140,148 153,144 160,152 167,144 180,148" fill="#08d9ff"/>
        <polygon points="160,124 152,140 168,140" fill="#f7f7fb"/>
      </svg>`;
    case "break-void":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <g rx="2">
          <rect x="44" y="24" width="42" height="11" rx="2" fill="#ff218c"/>
          <rect x="92" y="24" width="42" height="11" rx="2" fill="#ff218c"/>
          <rect x="140" y="24" width="42" height="11" rx="2" fill="#8d35ff"/>
          <rect x="188" y="24" width="42" height="11" rx="2" fill="#08d9ff"/>
          <rect x="236" y="24" width="42" height="11" rx="2" fill="#ffd11a"/>
          <rect x="44" y="40" width="42" height="11" rx="2" fill="#8d35ff"/>
          <rect x="92" y="40" width="42" height="11" rx="2" fill="#08d9ff"/>
          <rect x="188" y="40" width="42" height="11" rx="2" fill="#ff218c"/>
          <rect x="236" y="40" width="42" height="11" rx="2" fill="#8cf126"/>
          <rect x="92" y="56" width="42" height="11" rx="2" fill="#ffd11a"/>
          <rect x="140" y="56" width="42" height="11" rx="2" fill="#8cf126"/>
        </g>
        <line x1="164" y1="68" x2="196" y2="112" stroke="#08d9ff" stroke-width="3" stroke-dasharray="4 4" opacity="0.7"/>
        <circle cx="198" cy="112" r="7" fill="#ffd11a"/>
        <circle cx="198" cy="112" r="12" fill="#ffd11a" opacity="0.22"/>
        <rect x="116" y="142" width="88" height="11" rx="5" fill="#08d9ff"/>
        <rect x="128" y="144" width="64" height="4" rx="2" fill="#ffffff" opacity="0.65"/>
      </svg>`;
    case "orbit-core":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <circle cx="160" cy="90" r="64" fill="none" stroke="#29346e" stroke-width="1.5" stroke-dasharray="5 5"/>
        <circle cx="160" cy="90" r="44" fill="none" stroke="#08d9ff" stroke-width="2" opacity="0.45"/>
        <path d="M 122 68 A 44 44 0 0 1 198 68" fill="none" stroke="#08d9ff" stroke-width="7" stroke-linecap="round"/>
        <circle cx="160" cy="90" r="20" fill="#08d9ff" opacity="0.2"/>
        <circle cx="160" cy="90" r="13" fill="#08d9ff"/>
        <circle cx="156" cy="86" r="4" fill="#ffffff" opacity="0.8"/>
        <polygon points="88,48 98,54 90,62" fill="#ff218c"/>
        <polygon points="234,116 222,110 232,102" fill="#ff218c"/>
        <circle cx="222" cy="48" r="5" fill="#ffd11a"/>
      </svg>`;
    case "runner":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <path d="M0 142 Q55 100 115 142 T235 142 T320 142 L320 180 L0 180 Z" fill="#191645"/>
        <rect x="0" y="142" width="320" height="4" fill="#08d9ff" opacity="0.6"/>
        <polygon points="178,142 188,118 198,142" fill="#ff218c"/>
        <polygon points="198,142 208,122 218,142" fill="#ff218c"/>
        <polygon points="154,48 157,57 166,57 159,62 161,71 154,65 147,71 149,62 142,57 151,57" fill="#08d9ff"/>
        <polygon points="234,36 237,44 245,44 239,49 241,57 234,52 227,57 229,49 223,44 231,44" fill="#8cf126"/>
        <rect x="84" y="88" width="22" height="22" rx="3" fill="#ffd11a"/>
        <rect x="86" y="79" width="6" height="9" fill="#ffd11a"/>
        <rect x="100" y="79" width="6" height="9" fill="#ffd11a"/>
        <rect x="92" y="95" width="4" height="4" fill="#0a0e29"/>
        <rect x="100" y="95" width="4" height="4" fill="#0a0e29"/>
      </svg>`;
    case "sky":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <circle cx="62" cy="36" r="2" fill="#ffffff" opacity="0.7"/>
        <circle cx="255" cy="42" r="2.5" fill="#08d9ff" opacity="0.8"/>
        <circle cx="218" cy="24" r="1.5" fill="#ffffff" opacity="0.6"/>
        <rect x="52" y="132" width="76" height="8" rx="3" fill="#8d35ff"/>
        <rect x="184" y="108" width="76" height="8" rx="3" fill="#08d9ff"/>
        <rect x="116" y="64" width="70" height="8" rx="3" fill="#ffd11a"/>
        <rect x="148" y="84" width="22" height="28" rx="4" fill="#f4f5ff"/>
        <rect x="152" y="88" width="14" height="9" rx="2" fill="#08d9ff"/>
        <rect x="143" y="96" width="5" height="16" rx="2" fill="#8d35ff"/>
        <rect x="170" y="96" width="5" height="16" rx="2" fill="#8d35ff"/>
        <polygon points="144,113 148,128 152,113" fill="#ff218c"/>
        <polygon points="166,113 170,128 174,113" fill="#08d9ff"/>
      </svg>`;
    case "turbo":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <polygon points="118,32 202,32 280,180 40,180" fill="#171d40"/>
        <line x1="118" y1="32" x2="40" y2="180" stroke="#ff218c" stroke-width="3"/>
        <line x1="202" y1="32" x2="280" y2="180" stroke="#08d9ff" stroke-width="3"/>
        <line x1="160" y1="36" x2="160" y2="176" stroke="#ffd11a" stroke-width="3" stroke-dasharray="14 12"/>
        <rect x="112" y="62" width="24" height="34" rx="4" fill="#08d9ff"/>
        <rect x="186" y="78" width="24" height="34" rx="4" fill="#ffd11a"/>
        <rect x="145" y="114" width="30" height="44" rx="5" fill="#ff218c"/>
        <rect x="151" y="122" width="18" height="10" rx="2" fill="#101538"/>
        <rect x="151" y="158" width="5" height="10" fill="#08d9ff"/>
        <rect x="164" y="158" width="5" height="10" fill="#08d9ff"/>
      </svg>`;
    case "snake":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <g fill="#08d9ff">
          <rect x="74" y="106" width="18" height="18" rx="3" opacity="0.75"/>
          <rect x="96" y="106" width="18" height="18" rx="3" opacity="0.85"/>
          <rect x="118" y="106" width="18" height="18" rx="3"/>
          <rect x="118" y="84" width="18" height="18" rx="3"/>
          <rect x="140" y="84" width="18" height="18" rx="3"/>
          <rect x="162" y="84" width="18" height="18" rx="3"/>
        </g>
        <rect x="184" y="83" width="20" height="20" rx="4" fill="#8cf126"/>
        <rect x="197" y="87" width="4" height="4" fill="#08101f"/>
        <rect x="197" y="95" width="4" height="4" fill="#08101f"/>
        <rect x="204" y="91" width="6" height="3" fill="#ff218c"/>
        <rect x="234" y="85" width="16" height="16" rx="3" fill="#ff218c"/>
        <rect x="238" y="88" width="5" height="5" fill="#ff8ec6"/>
        <rect x="242" y="79" width="5" height="5" fill="#8cf126"/>
      </svg>`;
    case "bubble":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <g>
          <circle cx="96" cy="36" r="15" fill="#ff218c"/><circle cx="91" cy="31" r="4" fill="#ff9fd0"/>
          <circle cx="128" cy="36" r="15" fill="#ff218c"/><circle cx="123" cy="31" r="4" fill="#ff9fd0"/>
          <circle cx="160" cy="36" r="15" fill="#08d9ff"/><circle cx="155" cy="31" r="4" fill="#aef6ff"/>
          <circle cx="192" cy="36" r="15" fill="#8cf126"/><circle cx="187" cy="31" r="4" fill="#d5ffad"/>
          <circle cx="224" cy="36" r="15" fill="#ffd11a"/><circle cx="219" cy="31" r="4" fill="#fff4b3"/>
          <circle cx="112" cy="64" r="15" fill="#08d9ff"/><circle cx="107" cy="59" r="4" fill="#aef6ff"/>
          <circle cx="144" cy="64" r="15" fill="#ffd11a"/><circle cx="139" cy="59" r="4" fill="#fff4b3"/>
          <circle cx="176" cy="64" r="15" fill="#ff218c"/><circle cx="171" cy="59" r="4" fill="#ff9fd0"/>
          <circle cx="208" cy="64" r="15" fill="#8cf126"/><circle cx="203" cy="59" r="4" fill="#d5ffad"/>
        </g>
        <line x1="160" y1="142" x2="128" y2="86" stroke="#ffffff" stroke-width="2" stroke-dasharray="5 5" opacity="0.5"/>
        <circle cx="160" cy="142" r="14" fill="#ff218c"/><circle cx="155" cy="137" r="4" fill="#ff9fd0"/>
      </svg>`;
    case "croak":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <rect x="0" y="54" width="320" height="58" fill="#0b2d56" opacity="0.85"/>
        <rect x="0" y="114" width="320" height="50" fill="#181b35" opacity="0.85"/>
        <circle cx="80" cy="34" r="14" fill="#185432" stroke="#8cf126" stroke-width="2"/>
        <circle cx="160" cy="34" r="14" fill="#185432" stroke="#8cf126" stroke-width="2"/>
        <circle cx="240" cy="34" r="14" fill="#185432" stroke="#8cf126" stroke-width="2"/>
        <rect x="46" y="64" width="84" height="16" rx="4" fill="#8d5528"/>
        <rect x="172" y="88" width="94" height="16" rx="4" fill="#8d5528"/>
        <rect x="52" y="128" width="44" height="20" rx="3" fill="#ff218c"/>
        <rect x="218" y="128" width="48" height="20" rx="3" fill="#08d9ff"/>
        <circle cx="160" cy="96" r="11" fill="#8cf126"/>
        <circle cx="155" cy="87" r="4" fill="#ffffff"/><circle cx="165" cy="87" r="4" fill="#ffffff"/>
        <circle cx="155" cy="87" r="2" fill="#08101f"/><circle cx="165" cy="87" r="2" fill="#08101f"/>
      </svg>`;
    case "color":
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <g>
          <rect x="88" y="30" width="32" height="32" rx="4" fill="#1b2048" stroke="#ff218c" stroke-width="2"/>
          <polygon points="104,37 113,46 104,55 95,46" fill="#ff218c"/>
          <rect x="126" y="30" width="32" height="32" rx="4" fill="#1b2048" stroke="#08d9ff" stroke-width="2"/>
          <circle cx="142" cy="46" r="8" fill="#08d9ff"/>
          <rect x="164" y="30" width="32" height="32" rx="4" fill="#1b2048" stroke="#8cf126" stroke-width="2"/>
          <polygon points="180,38 189,54 171,54" fill="#8cf126"/>
          <rect x="202" y="30" width="32" height="32" rx="4" fill="#1b2048" stroke="#ffd11a" stroke-width="2"/>
          <rect x="211" y="39" width="14" height="14" fill="#ffd11a"/>

          <rect x="88" y="68" width="32" height="32" rx="4" fill="#1b2048" stroke="#ffd11a" stroke-width="2"/>
          <rect x="97" y="77" width="14" height="14" fill="#ffd11a"/>
          <rect x="126" y="68" width="32" height="32" rx="4" fill="#252c63" stroke="#ffffff" stroke-width="2"/>
          <polygon points="142,75 151,84 142,93 133,84" fill="#ff218c"/>
          <rect x="164" y="68" width="32" height="32" rx="4" fill="#1b2048" stroke="#08d9ff" stroke-width="2"/>
          <circle cx="180" cy="84" r="8" fill="#08d9ff"/>
          <rect x="202" y="68" width="32" height="32" rx="4" fill="#1b2048" stroke="#ff218c" stroke-width="2"/>
          <polygon points="218,75 227,84 218,93 209,84" fill="#ff218c"/>

          <rect x="88" y="106" width="32" height="32" rx="4" fill="#1b2048" stroke="#8cf126" stroke-width="2"/>
          <polygon points="104,114 113,130 95,130" fill="#8cf126"/>
          <rect x="126" y="106" width="32" height="32" rx="4" fill="#1b2048" stroke="#8cf126" stroke-width="2"/>
          <polygon points="142,114 151,130 133,130" fill="#8cf126"/>
          <rect x="164" y="106" width="32" height="32" rx="4" fill="#1b2048" stroke="#ffd11a" stroke-width="2"/>
          <rect x="173" y="115" width="14" height="14" fill="#ffd11a"/>
          <rect x="202" y="106" width="32" height="32" rx="4" fill="#1b2048" stroke="#08d9ff" stroke-width="2"/>
          <circle cx="218" cy="122" r="8" fill="#08d9ff"/>
        </g>
      </svg>`;
    case "forest":
    default:
      return `<svg class="card-scene" viewBox="0 0 320 180" aria-hidden="true">
        <g>
          <rect x="92" y="32" width="36" height="36" rx="4" fill="#0f2922" stroke="#255442"/>
          <rect x="134" y="32" width="36" height="36" rx="4" fill="#163b2a" stroke="#8cf126"/>
          <polygon points="152,41 160,50 152,59 144,50" fill="#8cf126"/>
          <rect x="176" y="32" width="36" height="36" rx="4" fill="#251438" stroke="#ff218c"/>
          <path d="M188 44 L200 56 M200 44 L188 56" stroke="#ff218c" stroke-width="3"/>
          <rect x="92" y="74" width="36" height="36" rx="4" fill="#0f2922" stroke="#08d9ff"/>
          <circle cx="110" cy="87" r="7" fill="#dfe5f4" stroke="#08d9ff" stroke-width="2"/>
          <rect x="102" y="94" width="16" height="10" rx="3" fill="#8d35ff"/>
          <rect x="134" y="74" width="36" height="36" rx="4" fill="#0f2922" stroke="#255442"/>
          <rect x="176" y="74" width="36" height="36" rx="4" fill="#1d1438" stroke="#8d35ff"/>
          <circle cx="194" cy="92" r="10" fill="none" stroke="#c46cff" stroke-width="3"/>
          <circle cx="194" cy="92" r="4" fill="#8d35ff"/>
        </g>
      </svg>`;
  }
}

async function getGameFileList() {
  try {
    const response = await fetch("/api/games", { cache: "no-store" });
    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.files) && data.files.length > 0) {
        return data.files.filter(name =>
          typeof name === "string" && name.endsWith(".js") && !EXCLUDED.has(name)
        );
      }
    }
  } catch (error) {
    console.warn("DHØL: local /api/games endpoint unavailable; using bundled list.", error);
  }
  return LOCAL_FALLBACK_FILES;
}

async function loadGamesFromFiles(fileNames) {
  const games = [];
  for (const file of fileNames) {
    try {
      const module = await import(`./games/${encodeURIComponent(file)}`);
      if (module.gameInfo?.id && module.gameInfo?.title) {
        games.push({
          ...module.gameInfo,
          file,
          module
        });
      }
    } catch (error) {
      console.warn(`DHØL: skipped ${file}`, error);
    }
  }
  return games;
}

export async function discoverGames() {
  if (!cachedGamesPromise) {
    cachedGamesPromise = (async () => {
      const fileNames = await getGameFileList();
      return loadGamesFromFiles(fileNames);
    })();
  }
  return cachedGamesPromise;
}

export async function loadGame(id) {
  if (!id) return null;
  const games = await discoverGames();
  return games.find(game => game.id === id) || null;
}

export async function renderLibrary(container, filter = "all", query = "") {
  container.innerHTML = `<p class="empty-games">LOADING GAMES...</p>`;
  const games = await discoverGames();
  const normalizedQuery = query.trim().toLowerCase();

  const visible = games.filter(game => {
    const matchesCategory = filter === "all" || game.category === filter;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    const searchable = [
      game.name,
      game.title,
      game.category,
      game.description
    ].filter(Boolean).join(" ").toLowerCase();
    return searchable.includes(normalizedQuery);
  });

  container.innerHTML = visible.map(game => {
    const id = game.id;
    const cat = (game.category || "arcade").toUpperCase();
    const best = readScore(id);
    const unit = SCORE_UNITS[id] || "";
    const bestText = best > 0 ? `BEST ${best.toLocaleString("en-US")}${unit}` : "READY TO PLAY";
    const href = game.href || `game.html?game=${encodeURIComponent(id)}`;
    const artSrc = KEY_ART_IMAGES[id] || game.thumbnail || "";

    return `
    <article class="play-card" data-game="${escapeHtml(id)}">
      <a class="play-art" href="${href}" aria-label="Play ${escapeHtml(game.name || game.title)}">
        <div class="play-grid-bg" aria-hidden="true"></div>
        ${getGameSceneSvg(id)}
        ${artSrc ? `<img class="card-keyart" src="${escapeHtml(artSrc)}" alt="${escapeHtml(game.name || game.title)} key art" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">` : ""}
        <div class="play-art-scrim" aria-hidden="true"></div>
        <span class="mini-score">${escapeHtml(cat)}</span>
        <div class="play-art-title">
          <h2>${escapeHtml(game.art || game.title)}</h2>
        </div>
      </a>

      <div class="play-meta">
        <div class="play-copy">
          <h3>${escapeHtml(game.name || game.title)}</h3>
          <p class="play-desc">${escapeHtml(game.description || "")}</p>
          <div class="play-submeta">
            <span>${escapeHtml(cat)}</span>
            <span aria-hidden="true">·</span>
            <span class="play-best ${best > 0 ? "has-best" : ""}">${escapeHtml(bestText)}</span>
          </div>
        </div>

        <a class="launch" href="${href}">PLAY →</a>
      </div>
    </article>
  `;
  }).join("");

  if (!visible.length) {
    container.innerHTML = `<p class="empty-games">NO GAMES FOUND${normalizedQuery ? ` FOR "${escapeHtml(query.trim().toUpperCase())}"` : ""}.</p>`;
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

if (document.getElementById("library")) {
  const validFilters = new Set([
    "all", "arcade", "puzzle", "adventure", "racing"
  ]);

  const searchInput = document.getElementById("game-search");
  const clearBtn = document.querySelector(".search-clear");

  const getFilter = () => {
    const value = location.hash.replace("#", "").toLowerCase();
    return validFilters.has(value) ? value : "all";
  };

  const getQuery = () => {
    const params = new URLSearchParams(location.search);
    return params.get("q") || "";
  };

  const syncSearchControls = query => {
    if (searchInput && searchInput.value !== query) {
      searchInput.value = query;
    }
    if (clearBtn) {
      clearBtn.hidden = !query.trim();
    }
  };

  const syncFilterButtons = filter => {
    document.querySelectorAll(".filter").forEach(item => {
      item.classList.toggle(
        "active",
        item.dataset.filter === filter
      );
    });
  };

  const buildUrl = (filter, query) => {
    const params = new URLSearchParams(location.search);
    if (query.trim()) params.set("q", query.trim());
    else params.delete("q");
    const qs = params.toString();
    return location.pathname + (qs ? "?" + qs : "") + (filter === "all" ? "" : "#" + filter);
  };

  const render = () => {
    const activeFilter = getFilter();
    const activeQuery = searchInput ? searchInput.value : getQuery();
    syncFilterButtons(activeFilter);
    if (clearBtn) clearBtn.hidden = !activeQuery.trim();
    return renderLibrary(
      document.getElementById("library"),
      activeFilter,
      activeQuery
    );
  };

  if (searchInput) {
    const initialQuery = getQuery();
    syncSearchControls(initialQuery);

    const onSearchChange = () => {
      const activeFilter = getFilter();
      history.replaceState(null, "", buildUrl(activeFilter, searchInput.value));
      render();
    };

    searchInput.addEventListener("input", onSearchChange);
    searchInput.addEventListener("search", onSearchChange);

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        searchInput.value = "";
        onSearchChange();
        searchInput.focus();
      });
    }
  }

  document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter || "all";
      const query = searchInput ? searchInput.value : getQuery();

      history.pushState(
        null,
        "",
        buildUrl(filter, query)
      );

      render();
    });
  });

  window.addEventListener("hashchange", render);
  window.addEventListener("popstate", () => {
    syncSearchControls(getQuery());
    render();
  });
  window.addEventListener("dhol:scores-updated", render);

  render();
}
