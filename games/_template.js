// DHØL Arcade Game Module Template
// Copy this file to /games/<your-game-id>.js and export gameInfo + lifecycle hooks.

export const gameInfo = {
  id: "template-game",
  title: "TEMPLATE GAME",
  name: "Template Game",
  description: "Starter scaffold for adding a new cabinet to DHØL Arcade.",
  category: "arcade",
  art: "TEMPLATE",
  thumbnail: "",
  version: "1.0.0"
};

let cleanupFn = null;

export function init(runtime) {
  cleanupFn?.();
  const mount = document.getElementById("mount");
  if (!mount) return;
  mount.innerHTML = `<div class="screen"><div class="play-ui"><canvas id="tpl-canvas" class="game-canvas" width="640" height="420"></canvas></div></div>`;
  const canvas = document.getElementById("tpl-canvas");
  if (runtime) {
    runtime.canvas = canvas;
    runtime.ctx = canvas?.getContext("2d") || null;
  }
  cleanupFn = () => {};
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {
  cleanupFn?.();
  cleanupFn = null;
}
