import { Platform } from "react-native";
import type { WatchHistoryEntry } from "@/features/shared/store/types";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { etaSeconds, formatEta } from "@/lib/format";

// Pushes a small snapshot of app state to the home screen widgets. The widgets
// read only this snapshot, so they still show the last state when the app is
// closed, and tapping a row opens the matching screen in Cue.

interface WidgetRow {
  title: string;
  subtitle: string;
  /** 0-100 for a bar, or -1 for none. */
  progress: number;
  route: string;
}

const episodeKey = /^(.+):s(\d{1,2})e(\d{1,2})$/;

const progressPercent = (
  entry: WatchHistoryEntry,
  fallbackRuntime = 0,
): number => {
  if (entry.watched) return 100;
  const runtime =
    fallbackRuntime > 0
      ? fallbackRuntime
      : entry.movie?.runtime && entry.movie.runtime > 0
        ? entry.movie.runtime * 60
        : 0;
  if (runtime <= 0) return 0;
  return Math.min(100, Math.round((entry.currentTime / runtime) * 100));
};

const continueRows = (): WidgetRow[] => {
  const { watchHistory } = useAppStore.getState();
  const byTitle = new Map<
    string,
    {
      title: string;
      subtitle: string;
      progress: number;
      route: string;
      at: number;
    }
  >();
  for (const [key, entry] of Object.entries(watchHistory)) {
    if (!entry.movie || entry.watched) continue;
    const percent = progressPercent(entry);
    if (percent <= 1 || percent >= 96) continue;
    const match = key.match(episodeKey);
    const showId = match ? match[1] : key;
    const at = entry.updatedAt ?? 0;
    const existing = byTitle.get(showId);
    if (existing && existing.at >= at) continue;
    const subtitle = match
      ? `S${Number(match[2])}E${match[3]} · ${percent}% watched`
      : `${percent}% watched`;
    byTitle.set(showId, {
      title: entry.movie.title,
      subtitle,
      progress: percent,
      route: `cue://media/${entry.movie.mediaType}/${entry.movie.tmdbId}`,
      at,
    });
  }
  return [...byTitle.values()]
    .sort((a, b) => b.at - a.at)
    .slice(0, 3)
    .map(({ title, subtitle, progress, route }) => ({
      title,
      subtitle,
      progress,
      route,
    }));
};

const downloadRows = (): WidgetRow[] => {
  const { downloads } = useAppStore.getState();
  return Object.values(downloads)
    .filter((download) => download.state !== "complete")
    .sort((a, b) => b.progress - a.progress)
    .slice(0, 3)
    .map((download) => {
      const percent = Math.round(download.progress * 100);
      const label =
        download.state === "paused"
          ? "Paused"
          : download.state === "queued"
            ? "Queued"
            : "Downloading";
      const eta =
        download.state === "downloading"
          ? etaSeconds(download.progress, download.totalBytes, download.speed)
          : null;
      const etaText = eta != null ? formatEta(eta) : "";
      return {
        title: download.movie.title,
        subtitle: `${label} · ${percent}%${etaText ? ` · ${etaText}` : ""}`,
        progress: percent,
        route: "cue://library?tab=downloads",
      };
    });
};

const savedRows = (): WidgetRow[] => {
  const { bookmarks } = useAppStore.getState();
  return bookmarks.slice(0, 3).map((movie) => ({
    title: movie.title,
    subtitle: `${movie.year || ""}${movie.year ? " · " : ""}${
      movie.mediaType === "tv" ? "Series" : "Movie"
    }`,
    progress: -1,
    route: `cue://media/${movie.mediaType}/${movie.tmdbId}`,
  }));
};

let pending: ReturnType<typeof setTimeout> | null = null;

export const syncWidgets = async (): Promise<void> => {
  if (Platform.OS !== "android") return;
  try {
    // Required lazily so a build without the module still runs.
    const native = require("~/modules/cue-widgets").default as {
      update: (snapshot: string) => Promise<void>;
    };
    const snapshot = JSON.stringify({
      continueWatching: continueRows(),
      downloads: downloadRows(),
      saved: savedRows(),
    });
    await native.update(snapshot);
  } catch {
    // Widgets are an extra; the app never fails over them.
  }
};

/** Pushes the state now and after every store change, at most twice a second. */
export const scheduleWidgetSync = (): ReturnType<typeof setTimeout> => {
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    pending = null;
    void syncWidgets();
  }, 600);
  return pending;
};
