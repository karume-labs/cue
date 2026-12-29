import { useAppStore } from "@/features/shared/store/use-app-store";
import { loadSubtitleCues, type SubtitleCue } from "@/lib/subtitles";
import { autoFetchSubtitle } from "@/services/subtitles/auto-fetch";
import type { Clip } from "@/stores/clips-store";

export const loadPhotoCues = async (clip: Clip): Promise<SubtitleCue[]> => {
  // A cut clip file starts at zero; cues from the source do not line up.
  if (clip.path) return [];
  const download = clip.downloadId
    ? useAppStore.getState().downloads[clip.downloadId]
    : undefined;
  if (download?.localSubtitlePath) {
    return loadSubtitleCues(download.localSubtitlePath);
  }
  if (!clip.tmdbId || !clip.mediaType) return [];
  const locale =
    Intl.DateTimeFormat().resolvedOptions().locale?.slice(0, 2) || "en";
  const found = await autoFetchSubtitle({
    tmdbId: clip.tmdbId,
    type: clip.mediaType,
    season: clip.season,
    episode: clip.episode,
    language: locale,
  }).catch(() => null);
  if (!found) return [];
  return loadSubtitleCues(found.uri);
};
