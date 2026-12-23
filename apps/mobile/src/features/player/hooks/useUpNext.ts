import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { resolveEpisodeFileIndex } from "@/features/media/services/pickSource/episodeSource";
import { findLocalEpisodeDownload } from "@/features/media/services/pickSource/nextEpisode";
import { playEpisode } from "@/features/media/services/pickSource/playActions";
import { pushToPlayer } from "@/features/media/services/pickSource/routeBuilder";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { decodeParam } from "@/lib/routeParams";
import type { MediaType, Movie, TvEpisode } from "@/types/movie";
import type { PlaybackState, ResumeMode } from "./usePlaybackState";

// The card takes over the last seconds of an episode, so the viewer has seen
// it coming before the episode ends: the countdown on the card is the video's
// own remaining time, and the end of the episode drops straight into the next
// one instead of into a post-roll wait.
const UP_NEXT_LEAD_SECONDS = 5;

interface UpNextOptions {
  mediaType: MediaType;
  movie: Movie | undefined;
  seasonEpisodes: TvEpisode[] | undefined;
  activeEpisodeNum: number | undefined;
  isLocal: boolean;
  hash?: string;
  magnet?: string;
  ended: boolean;
  setSwitchTarget: (target: { season: number; episode: number } | null) => void;
  setSwitchFileIndex: (index: number | undefined) => void;
  setIsSwitchLoading: (loading: boolean) => void;
  setResumeMode: (mode: ResumeMode) => void;
  setShowControls: (visible: boolean) => void;
  interactControls: () => void;
  state: PlaybackState;
}

// "Up Next" for shows: the following episode of the active season, announced
// over the end of the current one and started the moment it finishes, plus
// in-place episode switching (local download wins, then the active pack, then
// a fresh auto-picked source).
export const useUpNext = (options: UpNextOptions) => {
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
    setShowControls,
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
  const switchToEpisode = useCallback(
    async (
      targetSeason: number,
      targetEpisode: number,
      options?: { auto?: boolean },
    ) => {
      if (movie?.mediaType !== "tv") return;
      const auto = options?.auto ?? false;
      const local = findLocalEpisodeDownload(
        movie,
        targetSeason,
        targetEpisode,
        useAppStore.getState().downloads,
      );
      if (local) {
        pushToPlayer(movie, {
          mode: "local",
          downloadId: local.id,
          season: targetSeason,
          episode: targetEpisode,
        });
        return;
      }
      if (!isLocal && hash) {
        const magnetUri = decodeParam(magnet);
        if (magnetUri) {
          const key = `${targetSeason}:${targetEpisode}`;
          const warmed =
            warmRef.current?.key === key ? warmRef.current.promise : null;
          setIsSwitchLoading(true);
          state.setIsPreparing(true);
          try {
            const fileIndex = warmed
              ? await warmed
              : await resolveEpisodeFileIndex(
                  movie,
                  hash,
                  magnetUri,
                  targetSeason,
                  targetEpisode,
                );
            if (fileIndex != null) {
              setSwitchFileIndex(fileIndex);
              setSwitchTarget({ season: targetSeason, episode: targetEpisode });
              setResumeMode("resume");
              setEnded(false);
              setIsPlaying(true);
              setCurrentTime(0);
              currentTimeRef.current = 0;
              setUpNextDismissed(false);
              if (auto) setShowControls(false);
              else interactControls();
              return;
            }
          } catch (error) {
            console.error("Failed to switch episode in pack:", error);
            state.setIsPreparing(false);
          } finally {
            setIsSwitchLoading(false);
          }
        }
      }
      const preferredQuality =
        useAppStore.getState().settings.preferredQuality ?? "720p";
      playEpisode(movie, targetSeason, targetEpisode, {
        preferredQuality,
        onLoading: setIsSwitchLoading,
      });
    },
    [
      movie,
      isLocal,
      hash,
      magnet,
      currentTimeRef,
      setCurrentTime,
      setEnded,
      setIsPlaying,
      setIsSwitchLoading,
      setResumeMode,
      setShowControls,
      interactControls,
      setSwitchFileIndex,
      setSwitchTarget,
      state.setIsPreparing,
    ],
  );

  const nextEpisodeRef = useRef<() => void>(() => {});
  nextEpisodeRef.current = () => {
    if (!nextEpisode) return;
    switchToEpisode(nextEpisode.seasonNumber, nextEpisode.episodeNumber, {
      auto: true,
    });
  };

  // The card belongs to the last seconds of the episode. It appears before the
  // end, counts down with the video's own remaining time, and the moment the
  // episode ends the next one starts: no second clock that can fall behind the
  // video, and no post-roll wait after it.
  const remainingSeconds = duration > 0 ? duration - currentTime : 0;
  const nearEnd = duration > 0 && remainingSeconds <= UP_NEXT_LEAD_SECONDS;
  const upNextVisible =
    Boolean(nextEpisode) && !upNextDismissed && (ended || nearEnd);
  const upNextCountdown = upNextVisible
    ? Math.max(1, Math.ceil(remainingSeconds))
    : null;

  // One auto-play attempt per episode: a re-render while the episode is still
  // ending must not start the switch twice.
  const autoSwitchedRef = useRef(false);
  useEffect(() => {
    if (!upNextVisible || !nextEpisode) {
      autoSwitchedRef.current = false;
      return;
    }
    // Probe the pack now, while there are still seconds left, so the switch at
    // the end does not wait for the file listing.
    warmSwitchTarget(nextEpisode.seasonNumber, nextEpisode.episodeNumber);
    if (ended && !autoSwitchedRef.current) {
      autoSwitchedRef.current = true;
      nextEpisodeRef.current?.();
    }
  }, [upNextVisible, ended, nextEpisode, warmSwitchTarget]);

  return {
    nextEpisode,
    upNextVisible,
    upNextCountdown,
    setUpNextDismissed,
    switchToEpisode,
  };
};
