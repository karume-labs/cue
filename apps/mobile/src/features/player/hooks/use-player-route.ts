import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useMemo, useRef, useState } from "react";
import { usePlayerRoutePart } from "@/features/player/hooks/use-use-player-route-part";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { parseEpisodeFromName } from "@/services/torrents/structure";

export type { QueueItem } from "@/features/player/hooks/player-route-types";

// Parses the player route and derives everything episode-related: the active
// queue position, the in-player switch target, the progress key and the short
// header label.
export const usePlayerRoute = () => {
  const usePlayerRoutePartResult = usePlayerRoutePart();
  const { mode, magnet, hash } = usePlayerRoutePartResult;
  const { downloadId, fileIndex, season } = usePlayerRoutePartResult;
  const { episode, resume, startAt } = usePlayerRoutePartResult;
  const { fromReel, mediaType, tmdbId } = usePlayerRoutePartResult;
  const { mediaId, isLocal, isDirect } = usePlayerRoutePartResult;
  const { directUrl, directTitle, localEpisodeSource } =
    usePlayerRoutePartResult;
  const { queueItems, queueIndex, setQueueIndex } = usePlayerRoutePartResult;
  const { switchTarget, setSwitchTarget, switchFileIndex } =
    usePlayerRoutePartResult;
  const { setSwitchFileIndex } = usePlayerRoutePartResult;
  const [isSwitchLoading, setIsSwitchLoading] = useState(false);
  const episodesSheetRef = useRef<BottomSheetModal>(null);

  const activeEpisode = queueItems[queueIndex] ?? null;
  const activeFileIndex =
    activeEpisode?.fileIndex ??
    switchFileIndex ??
    (fileIndex != null ? Number(fileIndex) : undefined);
  const activeSeason =
    switchTarget?.season ??
    activeEpisode?.season ??
    (season != null ? Number(season) : undefined);
  const activeEpisodeNum =
    switchTarget?.episode ??
    activeEpisode?.episode ??
    (episode != null ? Number(episode) : undefined);

  // Series episodes share the same mediaId, so progress must be tracked per
  // episode (e.g. "tv:123:s01e02") instead of one slot per show. The episode
  // is taken from the player route params (streaming a pack file) or parsed
  // from the downloaded file's name (local playback of a pack file).
  const watchKey = useMemo(() => {
    const seasonNum = activeSeason;
    const episodeNum = activeEpisodeNum;
    if (seasonNum != null && episodeNum != null) {
      return `${mediaId}:s${String(seasonNum).padStart(2, "0")}e${String(
        episodeNum,
      ).padStart(2, "0")}`;
    }
    if (isLocal && downloadId && localEpisodeSource) {
      const [fileName, label] = localEpisodeSource.split("\u0001");
      const parsed = fileName ? parseEpisodeFromName(fileName) : undefined;
      if (parsed?.episode != null) {
        const s =
          parsed.season != null ? String(parsed.season).padStart(2, "0") : "??";
        return `${mediaId}:s${s}e${String(parsed.episode).padStart(2, "0")}`;
      }
      if (label) return `${mediaId}:${label.toLowerCase()}`;
    }
    return mediaId;
  }, [
    isLocal,
    downloadId,
    localEpisodeSource,
    mediaId,
    activeSeason,
    activeEpisodeNum,
  ]);

  // Short "S08E09" label shown next to the show name in the player header so
  // it's always clear which episode is actually playing.
  const episodeSubtitle = useMemo(() => {
    if (activeEpisodeNum == null) return null;
    const s =
      activeSeason != null ? String(activeSeason).padStart(2, "0") : "??";
    return `S${s}E${String(activeEpisodeNum).padStart(2, "0")}`;
  }, [activeSeason, activeEpisodeNum]);

  const savedCurrentTime = useAppStore(
    (state) => state.watchHistory[watchKey]?.currentTime || 0,
  );
  // Set by entry points that already asked the user (Continue Watching).
  const forceResume = (Array.isArray(resume) ? resume[0] : resume) === "1";
  // Jump to an exact second (used by moments).
  const startAtRaw = Array.isArray(startAt) ? startAt[0] : startAt;
  const startAtSeconds = startAtRaw ? Number(startAtRaw) : 0;
  // The player was opened from the reels view: the reels button goes back.
  const fromReelRaw = Array.isArray(fromReel) ? fromReel[0] : fromReel;
  const openedFromReel = fromReelRaw === "1";
  return {
    mediaType,
    tmdbId,
    mediaId,
    isLocal,
    isDirect,
    directUrl,
    directTitle,
    mode,
    magnet,
    hash,
    downloadId,
    queueItems,
    queueIndex,
    setQueueIndex,
    activeEpisode,
    activeFileIndex,
    activeSeason,
    activeEpisodeNum,
    watchKey,
    episodeSubtitle,
    savedCurrentTime,
    forceResume,
    startAtSeconds,
    openedFromReel,
    switchTarget,
    setSwitchTarget,
    switchFileIndex,
    setSwitchFileIndex,
    isSwitchLoading,
    setIsSwitchLoading,
    episodesSheetRef,
  };
};

export type PlayerRoute = ReturnType<typeof usePlayerRoute>;
