import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "64kb" }));

const BLOCKED_EXACT = new Set([
  "/server.js",
  "/package.json",
  "/package-lock.json",
  "/bun.lock",
  "/eslint.config.js",
  "/firestore.rules",
  "/firebase-blueprint.json",
  "/security_spec.md",
  "/src/firebase-client.ts"
]);

app.use((req, res, next) => {
  const reqPath = (req.path || "/").toLowerCase();
  if (
    reqPath.startsWith("/.") ||
    reqPath.startsWith("/node_modules") ||
    BLOCKED_EXACT.has(reqPath) ||
    reqPath.endsWith(".ts")
  ) {
    return res.status(404).end();
  }
  next();
});

app.use("/assets", express.static(path.join(__dirname, "public", "assets")));
app.use("/src/assets", express.static(path.join(__dirname, "src", "assets")));
app.use(express.static(__dirname, { extensions: ["html"] }));

app.get("/api/games", (_req, res) => {
  try {
    const gamesDir = path.join(__dirname, "games");
    const entries = fs.readdirSync(gamesDir, { withFileTypes: true });
    const files = entries
      .filter((d) => d.isFile() && d.name.endsWith(".js") && d.name !== "_template.js")
      .map((d) => d.name)
      .sort((a, b) => a.localeCompare(b));
    res.json({ files });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to list games." });
  }
});

let cachedDecisionsAi = null;
function getDecisionsAi() {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;
  if (!cachedDecisionsAi) {
    cachedDecisionsAi = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return cachedDecisionsAi;
}

function sortProbabilities(probMap) {
  return Object.entries(probMap || {})
    .map(([key, probability]) => ({ key, probability: Number(probability) || 0 }))
    .sort((a, b) => b.probability - a.probability);
}

function topLegendLabel(scoreAnswer, fallbackLabels) {
  const probs = scoreAnswer?.probabilities || {};
  let bestIdx = String(Math.round(Number(scoreAnswer?.score) || 0));
  let bestP = -1;
  for (const [k, p] of Object.entries(probs)) {
    if (Number(p) > bestP) {
      bestP = Number(p);
      bestIdx = k;
    }
  }
  const legendVal = scoreAnswer?.legend?.[bestIdx];
  return legendVal || fallbackLabels[Number(bestIdx)] || "Standard";
}

app.post("/api/decide/triage", async (req, res) => {
  const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  const gameHint = typeof req.body?.gameHint === "string" ? req.body.gameHint.trim().slice(0, 40) : "";

  if (rawText.length < 4 || rawText.length > 1500) {
    return res.status(400).json({ error: "Feedback text must be between 4 and 1500 characters." });
  }

  const ai = getDecisionsAi();
  if (!ai) {
    return res.status(503).json({ error: "GEMINI_API_KEY is not configured on the server." });
  }

  const severityCriteria = [
    "0 - Chatter / Cosmetic only",
    "1 - Minor visual or text polish",
    "2 - Moderate gameplay friction or tuning note",
    "3 - Major gameplay bug or broken mechanic",
    "4 - Critical crash, softlock, or freeze"
  ];

  try {
    const payload = { note: rawText, gameHint: gameHint || "auto" };
    const result = await ai.decisions.create({
      model: "gemini-decision-1",
      input: [{ type: "text", text: JSON.stringify(payload) }],
      questions: {
        actionable: {
          type: "noul",
          instructions: "Does the playtest note contain specific, actionable product feedback, bug reproduction info, or a concrete suggestion?",
          criteria: {
            true_description: "Describes a reproducible bug, balance detail, UX issue, or specific feature request.",
            false_description: "Low-signal spam, empty praise, or incoherent chatter."
          }
        },
        category: {
          type: "choice",
          instructions: "Which engineering/design category best classifies this playtest note?",
          criteria: {
            audio_visual: "Visual polish, sprites, UI layout, animations, or sound effects.",
            balance_tuning: "Difficulty curve, enemy speed, cooldowns, score rewards, or spawns.",
            bug_crash: "Freezes, crashes, collision errors, wrong counters, or broken states.",
            controls_ux: "Keyboard, mouse, swipe, touch pad ergonomics, or hints.",
            feature_idea: "New mechanics, game modes, mascots, or requested additions.",
            praise_spam: "Casual praise, memes, or non-actionable noise."
          }
        },
        target_game: {
          type: "choice",
          instructions: "Which DHOL Arcade title (or platform overall) does this note refer to? Respect gameHint if provided and consistent.",
          criteria: {
            "break-void": "Break//Void neon brick breaker with paddle and multi-ball.",
            bubble: "Bubble Burst neon orb cannon puzzle shooter.",
            color: "Color Swap 6x6 tile-matching cascade puzzle.",
            croak: "Croak Hop river/traffic crossing adventure.",
            forest: "Mystic Forest grid labyrinth with blink dash and gems.",
            neon: "Neon Invaders 100-level vertical retro space shooter.",
            "orbit-core": "Orbit//Core circular reactor parry defense game.",
            platform_arcade: "DHOL Arcade lobby, dashboard, mascots, leaderboard, or Mabar overall.",
            runner: "Star Runner endless horizon side-scrolling jump & air-dash game.",
            sky: "Skybound vertical jetpack climber with springs and fuel.",
            snake: "Pixel Snake grid serpent with phase/slow-mo pickups.",
            starshield: "Starshield Vanguard 360 twin-stick orbital shooter with Nova Blast and Dreadnought.",
            turbo: "Turbo Dash midnight highway lane racer with near-miss nitro."
          }
        },
        severity: {
          type: "score",
          instructions: "How severe or urgent is this playtest report?",
          criteria: severityCriteria
        }
      }
    });

    const ans = result.answers;
    if (!ans) {
      return res.status(400).json({ error: "Decision evaluation returned no answers." });
    }

    const actAns = ans.actionable;
    const catAns = ans.category;
    const gameAns = ans.target_game;
    const sevAns = ans.severity;

    const actProb = actAns?.type === "noul" ? Number(actAns.noul) || 0 : 0.5;
    const actConf = actAns?.type === "noul" ? Number(actAns.confidence) || 0.5 : 0.5;
    const accepted = actProb >= 0.55;
    const sevScore = sevAns?.type === "score" ? Number(sevAns.score) || 0 : 0;

    let verdict = "LOW SIGNAL";
    if (accepted && sevScore >= 2.75) verdict = "CRITICAL PRIORITY";
    else if (accepted && sevScore >= 1.75) verdict = "ACTIONABLE BUG / TUNING";
    else if (accepted) verdict = "ACCEPTED NOTE";

    res.json({
      verdict,
      actionable: {
        accepted,
        probability: actProb,
        confidence: actConf
      },
      category: {
        choice: catAns?.type === "choice" ? catAns.choice : "feature_idea",
        distribution: catAns?.type === "choice" ? sortProbabilities(catAns.probabilities) : []
      },
      targetGame: {
        choice: gameAns?.type === "choice" ? gameAns.choice : (gameHint || "platform_arcade")
      },
      severity: {
        score: sevScore,
        label: sevAns?.type === "score" ? topLegendLabel(sevAns, ["Noise", "Minor", "Moderate", "Major", "Critical"]) : "Minor"
      }
    });
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    res.status(status).json({ error: err instanceof Error ? err.message : "Triage evaluation failed." });
  }
});

app.post("/api/decide/match", async (req, res) => {
  const mood = typeof req.body?.mood === "string" ? req.body.mood.trim() : "";
  if (mood.length < 3 || mood.length > 800) {
    return res.status(400).json({ error: "Mood description must be between 3 and 800 characters." });
  }

  const ai = getDecisionsAi();
  if (!ai) {
    return res.status(503).json({ error: "GEMINI_API_KEY is not configured on the server." });
  }

  const intensityCriteria = [
    "0 - Chill and zero timer stress",
    "1 - Steady rhythm and light strategy",
    "2 - Fast arcade tempo",
    "3 - Hyper adrenaline bullet/reflex rush"
  ];

  try {
    const result = await ai.decisions.create({
      model: "gemini-decision-1",
      input: [{ type: "text", text: JSON.stringify({ player_mood: mood }) }],
      questions: {
        best_fit: {
          type: "choice",
          instructions: "Which DHOL Arcade game best matches what the player wants right now?",
          criteria: {
            "break-void": "Neon brick breaker with powerups, piercing balls, and combo multipliers.",
            bubble: "Color-matching bubble cannon puzzle with prism & bomb shots.",
            color: "Relaxed zero-timer 6x6 tile swap match-3/4 brain teaser.",
            croak: "Classic river & highway lane crossing adventure with diving turtles and shield bubbles.",
            forest: "Tactical grid labyrinth stealth & blink-dash adventure.",
            neon: "Old-school 100-level vertical pixel space shooter with waves and bosses.",
            "orbit-core": "Circular reactor parry-dash defense with radial shockwave pulses.",
            runner: "Side-scrolling endless horizon sprint with double jump and air-dash.",
            sky: "Vertical jetpack jumper with springs, star combos, and screen wrap.",
            snake: "Classic retro cyber-grid pixel snake with phase and slow-mo pickups.",
            starshield: "Fast 360 twin-stick arena shooter with dash-parry, Nova Blast, and boss battle.",
            turbo: "High-speed midnight highway lane dodging racer with near-miss nitro."
          }
        },
        wants_fast_action: {
          type: "noul",
          instructions: "Does the player prefer fast action, reflexes, or real-time dodging over calm puzzle play?",
          criteria: {
            true_description: "Mentions speed, dodging, shooting, parrying, bosses, racing, or adrenaline.",
            false_description: "Mentions calm, chill, puzzle, brain teaser, zero stress, or relaxed pace."
          }
        },
        intensity: {
          type: "score",
          instructions: "What gameplay intensity level matches this player's mood?",
          criteria: intensityCriteria
        }
      }
    });

    const ans = result.answers;
    if (!ans) {
      return res.status(400).json({ error: "Match evaluation returned no answers." });
    }

    const fitAns = ans.best_fit;
    const actionAns = ans.wants_fast_action;
    const intAns = ans.intensity;

    res.json({
      bestFit: {
        choice: fitAns?.type === "choice" ? fitAns.choice : "starshield",
        confidence: fitAns?.type === "choice" ? Number(fitAns.confidence) || 0.5 : 0.5,
        distribution: fitAns?.type === "choice" ? sortProbabilities(fitAns.probabilities) : []
      },
      wantsFastAction: {
        probability: actionAns?.type === "noul" ? Number(actionAns.noul) || 0 : 0.5
      },
      intensity: {
        score: intAns?.type === "score" ? Number(intAns.score) || 0 : 1,
        label: intAns?.type === "score" ? topLegendLabel(intAns, ["Chill", "Steady", "Fast", "Hyper"]) : "Steady"
      }
    });
  } catch (err) {
    const status = typeof err?.status === "number" ? err.status : 500;
    res.status(status).json({ error: err instanceof Error ? err.message : "Match evaluation failed." });
  }
});

app.use((_req, res) => {
  res.status(404).sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`DHØL ARCADE server running on http://0.0.0.0:${PORT}`);
});
