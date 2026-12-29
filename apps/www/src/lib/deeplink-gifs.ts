/**
 * The GIFs shown on a deep-link landing page while the phone tries to open
 * Cue. One is picked at random for each visit. The files live in
 * `public/deeplink/`.
 */
export const DEEPLINK_GIFS = [
  "bocchi-the-rock-bocchi.gif",
  "evernight.gif",
  "gura-gura.gif",
  "limbus.gif",
  "rem.gif",
  "rem-ram.gif",
  "shigure-loli-dark.gif",
  "shigure-loli.gif",
  "touhou.gif",
  "zero-two.gif",
] as const;

/** How long the loader stays on screen before the page gives up on the app. */
export const DEEPLINK_MIN_OPEN_MS = 5000;

/** Progress percent (0 to 100) of the loader bar after the given time. */
export const deeplinkProgress = (elapsedMs: number): number =>
  Math.min(100, Math.max(0, (elapsedMs / DEEPLINK_MIN_OPEN_MS) * 100));
