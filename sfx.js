/* DHØL ARCADE — Zero-dependency Web Audio Retro SFX Synth */
(() => {
  const STORAGE_KEY = "dhol_sfx";
  let ctx = null;
  let muted = false;
  try {
    muted = localStorage.getItem(STORAGE_KEY) === "off";
  } catch {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, endFreq, duration, type = "square", gainPeak = 0.08, delay = 0) {
    const audio = ensureCtx();
    if (!audio) return;
    try {
      const now = audio.currentTime + delay;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {}
  }

  const PRESETS = {
    shoot: () => tone(780, 220, 0.09, "square", 0.06),
    hit: () => tone(220, 90, 0.08, "sawtooth", 0.07),
    pop: () => tone(420, 820, 0.09, "triangle", 0.08),
    jump: () => tone(260, 560, 0.12, "square", 0.06),
    coin: () => {
      tone(740, 920, 0.07, "square", 0.06, 0);
      tone(988, 1320, 0.11, "square", 0.06, 0.06);
    },
    powerup: () => {
      tone(440, 660, 0.08, "triangle", 0.07, 0);
      tone(660, 880, 0.08, "triangle", 0.07, 0.07);
      tone(880, 1180, 0.14, "square", 0.06, 0.14);
    },
    clear: () => {
      tone(523, 659, 0.08, "square", 0.06, 0);
      tone(659, 784, 0.08, "square", 0.06, 0.07);
      tone(784, 1046, 0.15, "square", 0.07, 0.14);
    },
    step: () => tone(240, 300, 0.04, "triangle", 0.04),
    dash: () => tone(340, 740, 0.13, "sawtooth", 0.06),
    crash: () => {
      tone(160, 48, 0.24, "sawtooth", 0.1, 0);
      tone(110, 40, 0.28, "square", 0.07, 0.04);
    },
    gameover: () => {
      tone(392, 330, 0.12, "sawtooth", 0.07, 0);
      tone(330, 262, 0.14, "sawtooth", 0.07, 0.12);
      tone(262, 165, 0.26, "sawtooth", 0.08, 0.26);
    },
    victory: () => {
      tone(523, 523, 0.09, "square", 0.06, 0);
      tone(659, 659, 0.09, "square", 0.06, 0.09);
      tone(784, 784, 0.09, "square", 0.06, 0.18);
      tone(1046, 1174, 0.24, "square", 0.07, 0.27);
    }
  };

  function syncButton(btn) {
    if (!btn) return;
    btn.textContent = muted ? "🔇 SFX OFF" : "🔊 SFX ON";
    btn.setAttribute("aria-pressed", String(!muted));
    btn.classList.toggle("muted", muted);
  }

  window.DHOL_SFX = {
    play(name) {
      if (muted) return;
      PRESETS[name]?.();
    },
    isMuted() {
      return muted;
    },
    toggle() {
      muted = !muted;
      try {
        localStorage.setItem(STORAGE_KEY, muted ? "off" : "on");
      } catch {}
      if (!muted) PRESETS.coin();
      syncButton(document.getElementById("sfx-toggle"));
      return muted;
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("sfx-toggle");
    if (!btn) return;
    syncButton(btn);
    btn.addEventListener("click", () => window.DHOL_SFX.toggle());
  });
})();
