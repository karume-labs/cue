import { setStatus } from "@/scripts/theme-song-fade";
import { onReady, onStateChange } from "@/scripts/theme-song-state";
import type { ThemeSongContext } from "@/scripts/theme-song-types";

export const attachPlayer = (ctx: ThemeSongContext) => {
  const mount = ctx.mount;
  const api = window.YT;
  if (!mount || !api || ctx.player) return;
  // The iframe is built here, not by the API, so it can carry the
  // referrer policy YouTube needs. Without a Referer header the player
  // stops with Error 153 ("video player configuration error").
  const iframe = document.createElement("iframe");
  iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  iframe.setAttribute("allow", "autoplay; encrypted-media");
  iframe.setAttribute("title", `${ctx.songTitle} player`);
  iframe.setAttribute("tabindex", "-1");
  iframe.style.cssText = "display:block;width:200px;height:120px;border:0";
  const params = new URLSearchParams({
    enablejsapi: "1",
    autoplay: "0",
    controls: "0",
    disablekb: "1",
    fs: "0",
    iv_load_policy: "3",
    loop: "1",
    playlist: ctx.videoId,
    modestbranding: "1",
    playsinline: "1",
    rel: "0",
    origin: window.location.origin,
  });
  iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(ctx.videoId)}?${params.toString()}`;
  mount.replaceChildren(iframe);
  ctx.player = new api.Player(iframe, {
    events: {
      onReady: () => onReady(ctx),
      onStateChange: (event) => onStateChange(ctx, event),
      onError: () => setStatus(ctx, "blocked"),
    },
  });
};

export const loadPlayer = (ctx: ThemeSongContext) => {
  if (window.YT?.Player) {
    attachPlayer(ctx);
    return;
  }
  window.onYouTubeIframeAPIReady = () => attachPlayer(ctx);
  if (
    document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
  ) {
    return;
  }
  const script = document.createElement("script");
  script.src = "https://www.youtube.com/iframe_api";
  script.async = true;
  document.head.appendChild(script);
};
