// DHØL Arcade — Automatic Game Discovery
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
  "turbo.js"
];

let cachedGamesPromise = null;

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

export async function renderLibrary(container, filter = "all") {
  container.innerHTML = `<p class="empty-games">LOADING GAMES...</p>`;
  const games = await discoverGames();

  const visible = games.filter(game =>
    filter === "all" || game.category === filter
  );

  container.innerHTML = visible.map(game => `
    <article class="play-card" data-game="${escapeHtml(game.id)}">
      <div class="play-art">
        <span class="mini-score">
          DHØL / ${escapeHtml((game.category || "arcade").toUpperCase())}
        </span>
        <div>
          <h2>${escapeHtml(game.art || game.title)}</h2>
          <div class="game-dots">•••</div>
        </div>
      </div>

      <div class="play-meta">
        <div>
          <h3>${escapeHtml(game.name || game.title)}</h3>
          <p>${escapeHtml((game.category || "arcade").toUpperCase())} · PLAYABLE</p>
        </div>

        <a class="launch"
           href="game.html?game=${encodeURIComponent(game.id)}">
          PLAY →
        </a>
      </div>
    </article>
  `).join("");

  if (!visible.length) {
    container.innerHTML = `<p class="empty-games">NO GAMES FOUND.</p>`;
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

  const getFilter = () => {
    const value = location.hash.replace("#", "").toLowerCase();
    return validFilters.has(value) ? value : "all";
  };

  const syncFilterButtons = filter => {
    document.querySelectorAll(".filter").forEach(item => {
      item.classList.toggle(
        "active",
        item.dataset.filter === filter
      );
    });
  };

  const render = () => {
    const activeFilter = getFilter();
    syncFilterButtons(activeFilter);
    return renderLibrary(
      document.getElementById("library"),
      activeFilter
    );
  };

  document.querySelectorAll(".filter").forEach(button => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter || "all";

      history.pushState(
        null,
        "",
        location.pathname +
        location.search +
        (filter === "all" ? "" : "#" + filter)
      );

      render();
    });
  });

  window.addEventListener("hashchange", render);
  window.addEventListener("popstate", render);

  render();
}
