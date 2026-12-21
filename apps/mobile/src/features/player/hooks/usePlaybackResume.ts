import { useCallback, useEffect, useRef } from "react";
import type { PlaybackState } from "@/features/player/hooks/usePlaybackState";
import type { PlayerRoute } from "@/features/player/hooks/usePlayerRoute";
import { useAppStore } from "@/features/shared/store/useAppStore";
import type { Movie } from "@/types/movie";

interface UsePlaybackResumeOptions {
  movie: Movie | undefined;
  state: PlaybackState;
  route: PlayerRoute;
}

// Writes the current playback position to both the episode and media-level
// watch-history slots, keeping Continue Watching and cards in sync. Returns
// saveProgress so the exit handlers (and video events) share one writer.
export const usePlaybackResume = ({
  movie,
  state,
  route,
}: UsePlaybackResumeOptions) => {
  const {
    lastSavedTime,
    resumeMode,
    setShowResumeDialog,
    setResumeTimeLabel,
    didPromptRef,
  } = state;
  const { watchKey, mediaId, savedCurrentTime, startAtSeconds } = route;

  const updateWatchHistory = useAppStore((store) => store.updateWatchHistory);
  const historyEnabled = useAppStore(
    (store) => store.settings.watchHistoryEnabled !== false,
  );
  // One seek per source/resume decision. The dialog can be open while the
  // video advances from zero, so the saved time must still be applied when the
  // user taps Resume, not only while currentTime is exactly zero.
  const resumedSourceRef = useRef<string | null>(null);

  const saveProgress = useCallback(
    (time: number) => {
      // Mark the time even when history is off, so progress ticks still wait
      // for the 10-second threshold instead of calling this every tick.
      lastSavedTime.current = time;
      if (!movie || !historyEnabled) return;
      updateWatchHistory(watchKey, time, movie);
      if (watchKey !== mediaId) {
        updateWatchHistory(mediaId, time, movie);
      }
    },
    [
      watchKey,
      mediaId,
      movie,
      historyEnabled,
      updateWatchHistory,
      lastSavedTime,
    ],
  );

  // Ask whether to resume when there's meaningful saved progress.
  useEffect(() => {
    if (resumeMode !== "prompt" || didPromptRef.current || !movie) return;
    didPromptRef.current = true;
    const mins = Math.floor(savedCurrentTime / 60);
    const secs = Math.floor(savedCurrentTime % 60)
      .toString()
      .padStart(2, "0");
    setResumeTimeLabel(`${mins}:${secs}`);
    setShowResumeDialog(true);
  }, [
    resumeMode,
    movie,
    savedCurrentTime,
    didPromptRef,
    setResumeTimeLabel,
    setShowResumeDialog,
  ]);

  // Seek once per source when the resume decision is made. Waiting on
  // currentTime === 0 breaks if the player advanced while the dialog was open.
  // biome-ignore lint/correctness/useExhaustiveDependencies: videoRef is stable; the seek fires when the source or decision changes.
  useEffect(() => {
    if (!movie || !state.videoSource) return;
    const source = state.videoSource;
    if (resumedSourceRef.current === source) return;

    // A highlight or clip jump wins over the saved position.
    const target = startAtSeconds > 0 ? startAtSeconds : savedCurrentTime;
    if (target > 0 && (startAtSeconds > 0 || resumeMode === "resume")) {
      // Give the player a moment to load the source before seeking.
      const timer = setTimeout(() => {
        // Tagged so a device test can prove playback started at the saved time.
        console.info(
          `[resume] seek ${target}s (mode=${startAtSeconds > 0 ? "startAt" : resumeMode})`,
        );
        state.videoRef.current?.seek(target);
        resumedSourceRef.current = source;
      }, 500);
      return () => clearTimeout(timer);
    }
    if (resumeMode === "restart") {
      state.videoRef.current?.seek(0);
      resumedSourceRef.current = source;
    }
  }, [movie, state.videoSource, resumeMode, savedCurrentTime, startAtSeconds]);

  return { saveProgress };
};
