import type { Status, ThemeSongContext } from "@/scripts/theme-song-types";

export const setStatus = (ctx: ThemeSongContext, next: Status) => {
  ctx.status = next;
  ctx.root.dataset.state = next;
  if (!ctx.toggle) return;
  const playing = next === "playing";
  ctx.toggle.setAttribute("aria-pressed", String(playing));
  ctx.toggle.setAttribute(
    "aria-label",
    playing ? `Pause ${ctx.songTitle}` : `Play ${ctx.songTitle}`,
  );
  if (ctx.sub) {
    ctx.sub.textContent =
      next === "blocked"
        ? "Tap to play"
        : next === "paused" && ctx.userPaused
          ? "Paused"
          : ctx.defaultSub;
  }
};

export const cancelFade = (ctx: ThemeSongContext) => {
  if (ctx.fadeFrame) cancelAnimationFrame(ctx.fadeFrame);
  ctx.fadeFrame = 0;
  if (ctx.fadeTimer) {
    clearTimeout(ctx.fadeTimer);
    ctx.fadeTimer = undefined;
  }
  if (ctx.checkTimer) {
    clearTimeout(ctx.checkTimer);
    ctx.checkTimer = undefined;
  }
};

export const fadeVolumeTo = (
  ctx: ThemeSongContext,
  target: number,
  duration: number,
  done?: () => void,
) => {
  if (!ctx.player) {
    done?.();
    return;
  }
  const active = ctx.player;
  const from = Math.max(0, Math.min(100, active.getVolume()));
  const startedAt = performance.now();
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    if (ctx.fadeFrame) cancelAnimationFrame(ctx.fadeFrame);
    ctx.fadeFrame = 0;
    if (ctx.fadeTimer) clearTimeout(ctx.fadeTimer);
    ctx.fadeTimer = undefined;
    active.setVolume(target);
    done?.();
  };
  // Fallback for hidden tabs, where requestAnimationFrame pauses.
  ctx.fadeTimer = setTimeout(finish, duration + 150);
  const step = (now: number) => {
    if (settled) return;
    const t = Math.min(1, (now - startedAt) / duration);
    // Smoothstep: gentle start and end.
    const eased = t * t * (3 - 2 * t);
    active.setVolume(Math.round(from + (target - from) * eased));
    if (t < 1) {
      ctx.fadeFrame = requestAnimationFrame(step);
    } else {
      finish();
    }
  };
  ctx.fadeFrame = requestAnimationFrame(step);
};
