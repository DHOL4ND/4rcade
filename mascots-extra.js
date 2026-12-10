// DHØL Arcade — 4 Additional Pixel Mascots (Panda, Werewolf, Rabbit, Skull)
// 16x16 pixel matrices with strict symmetric eye alignment (eyeL[0] < eyeR[0], eyeL[1] === eyeR[1])

(function () {
  "use strict";

  const EXTRA_META = {
    panda: {
      id: "panda",
      name: "PANDA",
      fullName: "BAMBOO MONK",
      role: "ZEN BRAWLER",
      perk: "+25% Coins & +25% XP across every cabinet",
      price: 280,
      coinMult: 1.25,
      xpMult: 1.25,
      primary: "#22c55e",
      secondary: "#f8fafc",
      dark: "#0f172a",
      eye: "#22c55e",
      aura: "#4ade80"
    },
    werewolf: {
      id: "werewolf",
      name: "WEREWOLF",
      fullName: "BLOOD LYCAN",
      role: "APEX HUNTER",
      perk: "+45% Mascot XP gain per run",
      price: 340,
      coinMult: 1.0,
      xpMult: 1.45,
      primary: "#ef4444",
      secondary: "#fde047",
      dark: "#1f1215",
      eye: "#fde047",
      aura: "#f87171"
    },
    rabbit: {
      id: "rabbit",
      name: "RABBIT",
      fullName: "CYBER HARE",
      role: "TREASURE HOPPER",
      perk: "+45% Coin drops from all arcade scores",
      price: 260,
      coinMult: 1.45,
      xpMult: 1.05,
      primary: "#f472b6",
      secondary: "#38e8ff",
      dark: "#261026",
      eye: "#38e8ff",
      aura: "#f9a8d4"
    },
    skull: {
      id: "skull",
      name: "SKULL",
      fullName: "BONE REAPER",
      role: "SOUL COLLECTOR",
      perk: "+50% XP & +35% Coins master bonus",
      price: 420,
      coinMult: 1.35,
      xpMult: 1.5,
      primary: "#2dd4bf",
      secondary: "#f1f5f9",
      dark: "#0c1f21",
      eye: "#2dd4bf",
      aura: "#5eead4"
    }
  };

  // Legend:
  // '.' transparent
  // 'O' dark outline / shadow
  // 'B' base/main fill (white fur / slate fur / pink suit / bone)
  // 'A' accent fill (bamboo green / crimson fur / cyan ear / teal rune)
  // 'S' secondary shade / belly / patch
  // 'E' glowing eyes (always symmetric!)
  // 'H' highlight
  // 'G' gold / fang / belt buckle
  const SPRITES = {
    panda: [
      ".OOO........OOO.",
      "OSSO.OOOOOO.OSSO",
      "OSSOBBBBBBBBOSSO",
      ".OOBBBEBBBEBBBO.",
      ".OBBBBOHHHOBBBO.",
      ".OBBBOEOOEOOBBO.",
      ".OBBBOHHHHHOBBO.",
      "..OOOBBBBBBOOO..",
      "..OAAAAGGGGAAO..",
      ".OOAABBBBBAAOO..",
      ".OAAABBBBBAAAO..",
      "..OSSOSSSSOSSO..",
      "..OSSO....OSSO..",
      "..OBBO....OBBO..",
      "..OGGO....OGGO..",
      "..OOOO....OOOO.."
    ],
    werewolf: [
      ".OO..........OO.",
      ".OBO........OBO.",
      ".OBBO.OOOO.OBBO.",
      "..OBBBBBBBBBBBO.",
      "..OBBOOOOOOBBBO.",
      ".OBBOEOOOEOOBBO.",
      ".OBBBHHHHHHBBBO.",
      "..OOBBHHHHBBOO..",
      "..OAAAAGGGGAAO..",
      ".OOAABBBBBAAOO..",
      "OOBBABBBBBBABBO.",
      "OBBO.OSSSSO.OBBO",
      ".OO..OBBBO..OO..",
      ".....OBBOOBBO...",
      ".....OSSO.OSSO..",
      ".....OOOO.OOOO.."
    ],
    rabbit: [
      ".OO..........OO.",
      "OBAO........OBAO",
      "OBAO........OBAO",
      ".OBAO.OOOO.OBAO.",
      "..OBBGGGGGGBBBO.",
      "..OBBBBBBBBBBBO.",
      "..OBBOEBBOEBBBO.",
      "..OBBBBBBBBBBBO.",
      "..OSSSSGGSSSSO..",
      "..OSSAAAAAASSO..",
      ".OOSSABBBBASSOO.",
      ".OBBBAAAAAABBBO.",
      "..OBBO....OBBO..",
      "..OAAO....OAAO..",
      "..OBBO....OBBO..",
      "..OOOO....OOOO.."
    ],
    skull: [
      "....OOOOOOOO....",
      "..OOSSSSSSSSOO..",
      ".OSSABBBBBBAASO.",
      ".OSABBBBBBBBBSO.",
      ".OSBBHHHHHHBBSO.",
      ".OSBBOEOOEOOBSO.",
      ".OSBBBOOOOBBBSO.",
      "..OSBBBBBBBBBSO.",
      "..OOSSGGGGSSOO..",
      "..OSSABBBBASSO..",
      ".OSSSABBBBASSOO.",
      ".OBBOSSSSSSOBBO.",
      "..OO.OSSSSO.OO..",
      ".....OSSO.OSSO..",
      ".....OSSO.OSSO..",
      ".....OOOO.OOOO.."
    ]
  };

  const PALETTES = {
    panda: {
      O: "#0b0e1e",
      B: "#f1f5f9",
      A: "#16a34a",
      S: "#1e293b",
      E: "#34ff8a",
      H: "#f4b98d",
      G: "#ffd11a"
    },
    werewolf: {
      O: "#0b0e1e",
      B: "#7c8ea6",
      A: "#dc2626",
      S: "#475569",
      E: "#fde047",
      H: "#f4b98d",
      G: "#ffd11a"
    },
    rabbit: {
      O: "#0b0e1e",
      B: "#f472b6",
      A: "#08d9ff",
      S: "#1c2547",
      E: "#38e8ff",
      H: "#fbcfe8",
      G: "#ffd11a"
    },
    skull: {
      O: "#0b0e1e",
      B: "#e2e8f0",
      A: "#14b8a6",
      S: "#1b2436",
      E: "#2dd4bf",
      H: "#ffffff",
      G: "#2dd4bf"
    }
  };

  // Explicit symmetric eye grid positions (col, row) on 16x16 matrix
  const RIGS = {
    panda: { eyeL: [6, 5], eyeR: [9, 5], headRow: 1, torsoRow: 8 },
    werewolf: { eyeL: [5, 5], eyeR: [9, 5], headRow: 2, torsoRow: 8 },
    rabbit: { eyeL: [6, 6], eyeR: [9, 6], headRow: 3, torsoRow: 8 },
    skull: { eyeL: [6, 5], eyeR: [9, 5], headRow: 1, torsoRow: 8 }
  };

  function drawExtraMascot(ctx, id, lv, cx, cy, sizePx, timeMs, opts = {}) {
    const grid = SPRITES[id];
    const pal = PALETTES[id];
    const meta = EXTRA_META[id];
    if (!grid || !pal || !meta) return false;

    const bobAmp = opts.bobAmp ?? 2;
    const squashX = opts.squashX ?? 1;
    const squashY = opts.squashY ?? 1;
    const t = (timeMs || 0) * 0.001;
    const bob = bobAmp ? Math.round(Math.sin(t * 4.2) * bobAmp) : 0;
    const blink = (t % 3.6) > 3.48;

    const px = Math.max(1, sizePx / 16);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(cx), Math.round(cy + bob));
    if (opts.rot) ctx.rotate(opts.rot);
    if (opts.flipX) ctx.scale(-1, 1);
    ctx.scale(squashX, squashY);

    if (opts.shadow) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(Math.round(-6 * px), Math.round(7.4 * px), Math.round(12 * px), Math.max(2, Math.round(px * 1.3)));
    }

    const ox = -8 * px;
    const oy = -8 * px;

    // Lv.5 Transcendent Pixel Wing Aura behind sprite
    if (lv >= 5) {
      const flap = Math.round(Math.sin(t * 7) * px);
      ctx.fillStyle = meta.aura;
      ctx.fillRect(Math.round(ox - 3 * px), Math.round(oy + 6 * px + flap), Math.ceil(3 * px), Math.ceil(5 * px));
      ctx.fillRect(Math.round(-ox), Math.round(oy + 6 * px + flap), Math.ceil(3 * px), Math.ceil(5 * px));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(ox - 2 * px), Math.round(oy + 7 * px + flap), Math.ceil(px), Math.ceil(2 * px));
      ctx.fillRect(Math.round(-ox + px), Math.round(oy + 7 * px + flap), Math.ceil(px), Math.ceil(2 * px));
    }

    for (let r = 0; r < 16; r++) {
      const row = grid[r];
      for (let c = 0; c < 16; c++) {
        const ch = row[c];
        if (ch === ".") continue;
        if (ch === "E" && blink) {
          ctx.fillStyle = pal.O;
        } else {
          ctx.fillStyle = pal[ch] || pal.B;
        }
        ctx.fillRect(
          Math.floor(ox + c * px),
          Math.floor(oy + r * px),
          Math.ceil(px),
          Math.ceil(px)
        );
      }
    }

    // Lv.2+ Signature Headband / Visor
    if (lv >= 2) {
      ctx.fillStyle = meta.primary;
      ctx.fillRect(Math.floor(ox + 3 * px), Math.floor(oy + 4 * px), Math.ceil(10 * px), Math.max(1, Math.ceil(px * 0.9)));
      ctx.fillStyle = meta.secondary;
      ctx.fillRect(Math.floor(ox + 7 * px), Math.floor(oy + 4 * px), Math.ceil(2 * px), Math.max(1, Math.ceil(px * 0.9)));
    }

    // Lv.3+ Signature Side Weapon / Emblem
    if (lv >= 3) {
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(Math.floor(-ox - px), Math.floor(oy + 7 * px), Math.ceil(px * 1.4), Math.ceil(6 * px));
      ctx.fillStyle = meta.aura;
      ctx.fillRect(Math.floor(-ox - px * 1.4), Math.floor(oy + 5.5 * px), Math.ceil(px * 2.2), Math.ceil(px * 1.8));
    }

    // Lv.4+ Floating Pixel Crown
    if (lv >= 4) {
      const crownY = Math.floor(oy - 2.6 * px + Math.round(Math.sin(t * 5) * 1));
      ctx.fillStyle = "#ffd11a";
      ctx.fillRect(Math.floor(-3 * px), crownY + Math.ceil(px), Math.ceil(6 * px), Math.ceil(px * 1.2));
      ctx.fillRect(Math.floor(-3 * px), crownY, Math.ceil(px * 1.2), Math.ceil(px));
      ctx.fillRect(Math.floor(-0.6 * px), crownY - Math.ceil(px * 0.5), Math.ceil(px * 1.2), Math.ceil(px * 1.5));
      ctx.fillRect(Math.floor(1.8 * px), crownY, Math.ceil(px * 1.2), Math.ceil(px));
    }

    ctx.restore();
    return true;
  }

  window.DHOL_EXTRA_MASCOTS = Object.freeze({
    IDS: ["panda", "werewolf", "rabbit", "skull"],
    META: EXTRA_META,
    SPRITES,
    PALETTES,
    RIGS,
    drawExtraSprite: drawExtraMascot
  });
})();
