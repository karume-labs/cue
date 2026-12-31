import type { ReelEntry } from "@/features/reels/types";
import { magnetFromHash } from "@/services/torrents/magnet";

// What the end-of-moment button opens: the full title the moment came from.
// A moment with a known source opens the player on the whole title with no moment
// start time, so the saved place or the start of the title applies. A moment
// without its own source opens the title page instead.
export type WatchFullTarget =
  | {
      kind: "player";
      label: string;
      mediaType: "movie" | "tv";
      tmdbId: number;
      /** Player route params for the title, with no moment start time. */
      params: Record<string, string>;
    }
  | {
      kind: "detail";
      label: string;
      mediaType: "movie" | "tv";
      tmdbId: number;
      /** Title page params, such as the episode to scroll to. */
      params: Record<string, string>;
    };

/** Button label for the full title, or null when the moment has no title. */
export const watchFullLabel = (
  entry: Pick<ReelEntry, "mediaType" | "tmdbId" | "season" | "episode">,
): string | null => {
  const id = entry.tmdbId;
  if (id == null || !Number.isFinite(id) || id <= 0) return null;
  if (entry.mediaType === "tv") {
    return entry.season != null && entry.episode != null
      ? "Watch full episode"
      : "Watch full show";
  }
  return "Watch full movie";
};

export const watchFullTarget = (
  entry: ReelEntry,
  now: number = Date.now(),
): WatchFullTarget | null => {
  const label = watchFullLabel(entry);
  if (!label || entry.tmdbId == null) return null;
  const mediaType = entry.mediaType === "tv" ? "tv" : "movie";
  const tmdbId = entry.tmdbId;

  const params: Record<string, string> = {};
  if (entry.season != null) params.season = String(entry.season);
  if (entry.episode != null) params.episode = String(entry.episode);
  if (entry.fileIndex != null) params.fileIndex = String(entry.fileIndex);

  if (entry.mode === "stream" && entry.hash) {
    const magnet = entry.magnet ?? magnetFromHash(entry.hash, entry.title);
    return {
      kind: "player",
      label,
      mediaType,
      tmdbId,
      params: {
        ...params,
        mode: "stream",
        hash: entry.hash,
        magnet: encodeURIComponent(magnet),
      },
    };
  }

  if (entry.mode === "local" && entry.downloadId) {
    const localParams: Record<string, string> = {
      ...params,
      mode: "local",
      downloadId: entry.downloadId,
    };
    if (entry.magnet) localParams.magnet = encodeURIComponent(entry.magnet);
    if (entry.hash) localParams.hash = entry.hash;
    return { kind: "player", label, mediaType, tmdbId, params: localParams };
  }

  // The moment kept no source: open the title page so the user can pick one.
  const detailParams: Record<string, string> = {};
  if (mediaType === "tv" && entry.season != null && entry.episode != null) {
    detailParams.season = String(entry.season);
    detailParams.episode = String(entry.episode);
    // A fresh value per tap so the same link scrolls and flashes again.
    detailParams.focus = String(now);
  }
  return {
    kind: "detail",
    label,
    mediaType,
    tmdbId,
    params: detailParams,
  };
};
