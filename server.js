import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const HOST = "0.0.0.0";
const GAMES_DIR = path.join(__dirname, "games");
const EXCLUDED_GAMES = new Set(["_template.js"]);

app.get("/api/games", (_req, res) => {
  try {
    const entries = fs.readdirSync(GAMES_DIR, { withFileTypes: true });
    const files = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".js") && !EXCLUDED_GAMES.has(entry.name))
      .map((entry) => entry.name)
      .sort();
    res.json({ files });
  } catch (error) {
    console.error("Failed to list /games:", error);
    res.status(500).json({ error: "Unable to list games directory" });
  }
});

app.use(express.static(__dirname, {
  extensions: ["html"]
}));

const server = app.listen(PORT, HOST, () => {
  console.log(`DHØL ARCADE listening on http://${HOST}:${PORT}`);
});

const shutdown = () => {
  server.closeAllConnections?.();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 50).unref();
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
