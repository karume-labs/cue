import type { WatchHistoryEntry } from "@/features/shared/store/types";

/**
 * Seasons where every recorded episode is finished (marked watched by hand, or
 * played to the end). Used for the outlined season chips.
 */
export const watchedSeasonsFor = ({
  mediaId,
  seasons,
  watchHistory,
  episodeRuntimeSeconds = 0,
}: {
  mediaId: string;
  seasons: number[];
  watchHistory: Record<string, WatchHistoryEntry>;
  episodeRuntimeSeconds?: number;
}): number[] => {
  const counts = new Map<number, { total: number; done: number }>();
  for (const [key, entry] of Object.entries(watchHistory)) {
    if (!key.startsWith(`${mediaId}:s`)) continue;
    const match = key.match(/s(\d{2})e(\d{2})$/);
    if (!match) continue;
    const season = Number(match[1]);
    if (!seasons.includes(season)) continue;
    const done =
      Boolean(entry.watched) ||
      (episodeRuntimeSeconds > 0 &&
        entry.currentTime / episodeRuntimeSeconds >= 0.95);
    const current = counts.get(season) ?? { total: 0, done: 0 };
    current.total += 1;
    if (done) current.done += 1;
    counts.set(season, current);
  }
  return seasons.filter((season) => {
    const item = counts.get(season);
    return item != null && item.total > 0 && item.done >= item.total;
  });
};
