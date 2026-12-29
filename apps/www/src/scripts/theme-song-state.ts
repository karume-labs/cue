import { cancelFade, fadeVolumeTo, setStatus } from "@/scripts/theme-song-fade";
import {
  AUTOPLAY_CHECK_MS,
  FADE_IN_MS,
  FADE_OUT_MS,
  GESTURE_CHECK_MS,
  TARGET_VOLUME,
  type ThemeSongContext,
  YT_STATE_BUFFERING,
  YT_STATE_ENDED,
  YT_STATE_PAUSED,
  YT_STATE_PLAYING,
} from "@/scripts/theme-song-types";

// Stop without a click: fade the volume to zero, then pause.
export const softPause = (ctx: ThemeSongContext, next: "paused" | "idle") => {
  if (!ctx.player) return;
  cancelFade(ctx);
  const active = ctx.player;
  setStatus(ctx, next);
  if (active.getPlayerState() !== YT_STATE_PLAYING) {
    active.pauseVideo();
    return;
  }
  fadeVolumeTo(ctx, 0, FADE_OUT_MS, () => {
    if (ctx.status !== "playing") active.pauseVideo();
  });
};

export const startPlayback = (ctx: ThemeSongContext, fromGesture: boolean) => {
  if (!ctx.player || !ctx.ready) return;
  cancelFade(ctx);
  ctx.player.unMute();
  if (ctx.player.getPlayerState() === YT_STATE_PLAYING) {
    setStatus(ctx, "playing");
    fadeVolumeTo(ctx, TARGET_VOLUME, FADE_IN_MS);
    return;
  }
  ctx.player.setVolume(0);
  ctx.player.playVideo();
  // If nothing starts, the browser is waiting for a tap.
  ctx.checkTimer = setTimeout(
    () => {
      ctx.checkTimer = undefined;
      if (!ctx.player) return;
      const state = ctx.player.getPlayerState();
      if (state !== YT_STATE_PLAYING && state !== YT_STATE_BUFFERING) {
        setStatus(ctx, "blocked");
      }
    },
    fromGesture ? GESTURE_CHECK_MS : AUTOPLAY_CHECK_MS,
  );
};

export const onStateChange = (
  ctx: ThemeSongContext,
  event: { data: number },
) => {
  if (event.data === YT_STATE_PLAYING) {
    ctx.hasPlayed = true;
    if (ctx.checkTimer) {
      clearTimeout(ctx.checkTimer);
      ctx.checkTimer = undefined;
    }
    setStatus(ctx, "playing");
    fadeVolumeTo(ctx, TARGET_VOLUME, FADE_IN_MS);
  } else if (event.data === YT_STATE_PAUSED) {
    if (ctx.status === "playing") {
      cancelFade(ctx);
      setStatus(ctx, "paused");
    }
  } else if (event.data === YT_STATE_ENDED) {
    // The loop flag usually restarts the video; this is the fallback.
    if (!ctx.userPaused && ctx.reading) ctx.player?.playVideo();
  }
};

export const onReady = (ctx: ThemeSongContext) => {
  ctx.ready = true;
  try {
    ctx.player?.setVolume(0);
  } catch {
    // The fade sets the volume on the first frame anyway.
  }
  if (ctx.pendingGesture) {
    ctx.pendingGesture = false;
    startPlayback(ctx, true);
  } else if (ctx.reading && !ctx.userPaused) {
    startPlayback(ctx, false);
  } else {
    setStatus(ctx, "idle");
  }
};
