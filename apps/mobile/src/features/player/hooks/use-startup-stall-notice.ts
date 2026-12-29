import { useEffect, useRef } from "react";
import {
  clearBadSource,
  markBadSource,
} from "@/features/media/services/pick-source/bad-sources";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import TorrentDaemon from "~/modules/torrent-daemon";

interface UseStartupStallNoticeArgs {
  state: ReturnType<typeof usePlaybackState>;
  videoKey: string;
  mode: string | null | undefined;
  hash: string | null | undefined;
}

// A dead source stays on the buffering spinner forever when the tracker has
// no peer for it. A slow but healthy source is different: its downloaded
// bytes keep growing, and it can take a few minutes to deliver the first
// frame on a slow link. So the check watches the torrent byte counter and only
// gives up after 4 minutes with no new data at all.
export const useStartupStallNotice = ({
  state,
  videoKey,
  mode,
  hash,
}: UseStartupStallNoticeArgs) => {
  const startupStateRef = useRef(state);
  startupStateRef.current = state;

  useEffect(() => {
    const key = videoKey;
    const isStream = mode === "stream" && Boolean(hash);
    // Wait until the stream URL exists: metadata resolution happens before
    // the player starts reading bytes.
    if (isStream && startupStateRef.current.videoSource === null) return;
    const stallLimitMs = isStream ? 240_000 : 180_000;
    let lastBytes = 0;
    let lastProgressAt = Date.now();
    const readBytes = (): number | null => {
      if (!isStream || !hash) return null;
      try {
        const raw = TorrentDaemon.getTorrentStats(hash);
        if (!raw) return null;
        const stats = JSON.parse(raw) as { bytes_completed?: number };
        return typeof stats.bytes_completed === "number"
          ? stats.bytes_completed
          : null;
      } catch {
        return null;
      }
    };
    const timer = setInterval(() => {
      const current = startupStateRef.current;
      if (
        current.videoSource === null ||
        current.playableDuration > 0 ||
        current.currentTimeRef.current > 0.5 ||
        (!current.isPreparing && !current.isBuffering)
      ) {
        return;
      }
      const bytes = readBytes();
      if (bytes != null && bytes > lastBytes) {
        lastBytes = bytes;
        lastProgressAt = Date.now();
        if (hash) clearBadSource(hash);
      }
      if (Date.now() - lastProgressAt < stallLimitMs) return;
      clearInterval(timer);
      console.warn(`[stream] startup timeout key=${key.slice(0, 80)}`);
      // Auto-pick must skip this source next time if it never delivered a
      // single byte. A slow source that did deliver data stays eligible.
      if (hash && lastBytes === 0) markBadSource(hash);
      current.setPlaybackError({
        title: "Playback unavailable",
        message: "This source did not start.",
        sourceFailure: true,
      });
    }, 5_000);
    return () => clearInterval(timer);
  }, [videoKey, mode, hash]);
};
