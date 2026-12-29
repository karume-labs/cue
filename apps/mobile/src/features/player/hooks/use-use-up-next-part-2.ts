import { useCallback } from "react";
import { resolveEpisodeFileIndex } from "@/features/media/services/pick-source/episode-source";
import { findLocalEpisodeDownload } from "@/features/media/services/pick-source/next-episode";
import { playEpisode } from "@/features/media/services/pick-source/play-actions";
import { pushToPlayer } from "@/features/media/services/pick-source/route-builder";
import type { UpNextOptions } from "@/features/player/hooks/up-next-options";
import { useUpNextPart } from "@/features/player/hooks/use-use-up-next-part";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { decodeParam } from "@/lib/route-params";

export const useUpNextPart2 = (options: UpNextOptions) => {
  const useUpNextPartResult = useUpNextPart(options);
  const { movie, isLocal, hash } = useUpNextPartResult;
  const { magnet, ended, setSwitchTarget } = useUpNextPartResult;
  const { setSwitchFileIndex, setIsSwitchLoading, setResumeMode } =
    useUpNextPartResult;
  const { interactControls, state, setEnded } = useUpNextPartResult;
  const { setIsPlaying, setCurrentTime, currentTimeRef } = useUpNextPartResult;
  const { duration, currentTime, upNextDismissed } = useUpNextPartResult;
  const { setUpNextDismissed, nextEpisode, warmRef } = useUpNextPartResult;
  const { warmSwitchTarget } = useUpNextPartResult;
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
  const switchToEpisode = useCallback(
    async (
      targetSeason: number,
      targetEpisode: number,
      _options?: { auto?: boolean },
    ) => {
      if (movie?.mediaType !== "tv") return;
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
          skipCatchUp: true,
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
              // The new episode shows the controls for three seconds, then
              // they hide on the usual timer.
              interactControls();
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
        // The next episode inside the player never asks about earlier ones.
        skipCatchUp: true,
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
      interactControls,
      setSwitchFileIndex,
      setSwitchTarget,
      state.setIsPreparing,
    ],
  );
  return {
    ended,
    duration,
    currentTime,
    upNextDismissed,
    setUpNextDismissed,
    nextEpisode,
    warmSwitchTarget,
    switchToEpisode,
  };
};
