import { cancelFade, setStatus } from "@/scripts/theme-song-fade";
import { loadPlayer } from "@/scripts/theme-song-player";
import { softPause, startPlayback } from "@/scripts/theme-song-state";
import type { ThemeSongContext } from "@/scripts/theme-song-types";

export const initThemeSong = () => {
  const root = document.querySelector<HTMLElement>("[data-theme-song]");
  if (!root) return;
  // Move the pill out of the article: the article's reveal animation adds
  // a transform, which would trap position: fixed inside the post.
  if (root.parentElement !== document.body) document.body.appendChild(root);
  const videoId = root.dataset.videoId ?? "";
  const songTitle = root.dataset.title ?? "Theme song";
  const mount = root.querySelector<HTMLElement>(".theme-song-player");
  const toggle = root.querySelector<HTMLButtonElement>(".theme-song-toggle");
  const sub = root.querySelector<HTMLElement>(".theme-song-sub");
  const article = document.querySelector<HTMLElement>(".prose-doc");
  const ctx: ThemeSongContext = {
    root,
    videoId,
    songTitle,
    mount,
    toggle,
    sub,
    player: null,
    ready: false,
    status: "loading",
    reading: true,
    userPaused: false,
    hasPlayed: false,
    pausedForHidden: false,
    pendingGesture: false,
    fadeFrame: 0,
    fadeTimer: undefined,
    checkTimer: undefined,
    defaultSub: sub?.textContent ?? "",
  };

  toggle?.addEventListener("click", () => {
    if (ctx.status === "playing") {
      ctx.userPaused = true;
      softPause(ctx, "paused");
      return;
    }
    ctx.userPaused = false;
    if (!ctx.ready || !ctx.player) {
      ctx.pendingGesture = true;
      return;
    }
    startPlayback(ctx, true);
  });

  if (article && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible === ctx.reading) return;
        ctx.reading = visible;
        if (!ctx.reading) {
          if (ctx.status === "playing") softPause(ctx, "paused");
        } else if (
          !ctx.userPaused &&
          ctx.hasPlayed &&
          ctx.status === "paused" &&
          ctx.ready
        ) {
          startPlayback(ctx, false);
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(article);
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (ctx.status === "playing") {
        ctx.pausedForHidden = true;
        softPause(ctx, "paused");
      }
    } else if (
      ctx.pausedForHidden &&
      !ctx.userPaused &&
      ctx.reading &&
      ctx.ready
    ) {
      ctx.pausedForHidden = false;
      startPlayback(ctx, false);
    }
  });

  window.addEventListener("pagehide", () => {
    cancelFade(ctx);
    try {
      ctx.player?.pauseVideo();
    } catch {
      // Nothing to stop.
    }
  });

  setStatus(ctx, "loading");
  loadPlayer(ctx);
};
