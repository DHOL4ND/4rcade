// STARSHIELD // VANGUARD — Catalog entry for auto-discovery (opens dedicated starshield.html viewport)

export const gameInfo = {
  id: "starshield",
  title: "STARSHIELD // VANGUARD",
  name: "Starshield Vanguard",
  description: "Pilot your mascot vanguard ship in a 360° orbital arena shooter with parry-dash & Nova.",
  category: "arcade",
  art: "SHIELD",
  thumbnail: "/assets/aistudio/image_b2465f38.png",
  href: "starshield.html",
  version: "2.0.0"
};

export function init() {
  window.location.replace("starshield.html");
}

export function update() {}
export function draw() {}
export function input() {}
export function destroy() {}
