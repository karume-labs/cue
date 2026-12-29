import { useCallback, useMemo, useRef, useState } from "react";
import { resolveEpisodeFileIndex } from "@/features/media/services/pick-source/episode-source";
import type { UpNextOptions } from "@/features/player/hooks/up-next-options";
import { decodeParam } from "@/lib/route-params";

export const useUpNextPart = (options: UpNextOptions) => {
  const {
    mediaType,
    movie,
    seasonEpisodes,
    activeEpisodeNum,
    isLocal,
    hash,
    magnet,
    ended,
    setSwitchTarget,
    setSwitchFileIndex,
    setIsSwitchLoading,
    setResumeMode,
    interactControls,
    state,
  } = options;
  const {
    setEnded,
    setIsPlaying,
    setCurrentTime,
    currentTimeRef,
    duration,
    currentTime,
  } = state;

  const [upNextDismissed, setUpNextDismissed] = useState(false);

  // The next episode in the active season, announced on the card over the end
  // of the current one (only for shows, outside a multi-select watch queue).
  const nextEpisode = useMemo(() => {
    if (mediaType !== "tv" || !seasonEpisodes || !activeEpisodeNum) {
      return undefined;
    }
    const index = seasonEpisodes.findIndex(
      (ep) => ep.episodeNumber === activeEpisodeNum,
    );
    if (index === -1 || index === seasonEpisodes.length - 1) {
      return undefined;
    }
    return seasonEpisodes[index + 1];
  }, [mediaType, seasonEpisodes, activeEpisodeNum]);

  // The pack file listing for the next episode, asked for while the card is
  // still up. The switch at the end of the episode awaits this instead of
  // probing the pack then, so the two episodes meet with no lookup in between.
  const warmRef = useRef<{
    key: string;
    promise: Promise<number | undefined>;
  } | null>(null);

  const warmSwitchTarget = useCallback(
    (targetSeason: number, targetEpisode: number) => {
      if (isLocal || !hash || !magnet || !movie || movie.mediaType !== "tv") {
        return;
      }
      const magnetUri = decodeParam(magnet);
      if (!magnetUri) return;
      const key = `${targetSeason}:${targetEpisode}`;
      if (warmRef.current?.key === key) return;
      warmRef.current = {
        key,
        promise: resolveEpisodeFileIndex(
          movie,
          hash,
          magnetUri,
          targetSeason,
          targetEpisode,
        ).catch(() => undefined),
      };
    },
    [isLocal, hash, magnet, movie],
  );

  // Switch to another episode in place: a local download wins, then the active
  // pack (stream mode), then fall back to a fresh auto-picked source. An
  // automatic switch keeps the control chrome out of the new episode; one the
  // viewer asked for shows it, and it times out as usual.
  return {
    movie,
    isLocal,
    hash,
    magnet,
    ended,
    setSwitchTarget,
    setSwitchFileIndex,
    setIsSwitchLoading,
    setResumeMode,
    interactControls,
    state,
    setEnded,
    setIsPlaying,
    setCurrentTime,
    currentTimeRef,
    duration,
    currentTime,
    upNextDismissed,
    setUpNextDismissed,
    nextEpisode,
    warmRef,
    warmSwitchTarget,
  };
};
