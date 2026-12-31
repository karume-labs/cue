import { useAppStore } from "@/features/shared/store/use-app-store";
import { loadSubtitleCues, type SubtitleCue } from "@/lib/subtitles";
import { autoFetchSubtitle } from "@/services/subtitles/auto-fetch";
import type { Moment } from "@/stores/moments-store";

export const loadPhotoCues = async (moment: Moment): Promise<SubtitleCue[]> => {
  // A cut moment file starts at zero; cues from the source do not line up.
  if (moment.path) return [];
  const download = moment.downloadId
    ? useAppStore.getState().downloads[moment.downloadId]
    : undefined;
  if (download?.localSubtitlePath) {
    return loadSubtitleCues(download.localSubtitlePath);
  }
  if (!moment.tmdbId || !moment.mediaType) return [];
  const locale =
    Intl.DateTimeFormat().resolvedOptions().locale?.slice(0, 2) || "en";
  const found = await autoFetchSubtitle({
    tmdbId: moment.tmdbId,
    type: moment.mediaType,
    season: moment.season,
    episode: moment.episode,
    language: locale,
  }).catch(() => null);
  if (!found) return [];
  return loadSubtitleCues(found.uri);
};
