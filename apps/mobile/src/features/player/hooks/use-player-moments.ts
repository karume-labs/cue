import { useMemo } from "react";
import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import type { usePlayerInteractions } from "@/features/player/hooks/use-player-interactions";
import { usePlayerMomentActions } from "@/features/player/hooks/use-player-moment-actions";
import { usePlayerMomentRecording } from "@/features/player/hooks/use-player-moment-recording";
import { usePlayerPhotoFlow } from "@/features/player/hooks/use-player-photo-flow";
import type { usePlayerPresentation } from "@/features/player/hooks/use-player-presentation";
import { useStallDetector } from "@/features/player/hooks/use-stall-detector";
import { buildTimelineMarks } from "@/features/player/lib/timeline-marks";
import { useMomentsStore } from "@/stores/moments-store";

interface PlayerMomentsArgs {
  core: ReturnType<typeof usePlayerCore>;
  presentation: ReturnType<typeof usePlayerPresentation>;
  interactions: ReturnType<typeof usePlayerInteractions>;
}

export const usePlayerMoments = ({
  core,
  presentation,
  interactions,
}: PlayerMomentsArgs) => {
  const { route, state, playerNote } = core;
  const { momentSheetRef } = interactions;
  const recording = usePlayerMomentRecording();
  const photo = usePlayerPhotoFlow({
    route,
    title: presentation.momentTitle,
    videoSource: state.videoSource,
    momentNote: recording.momentNote,
    playerNote,
  });
  const momentActions = usePlayerMomentActions({
    route,
    title: presentation.momentTitle,
    videoSource: state.videoSource,
    currentTime: state.currentTime,
    setIsPlaying: state.setIsPlaying,
    playerNote,
    dismissSheet: () => momentSheetRef.current?.dismiss(),
    openPhoto: photo.openPhoto,
    recording,
  });
  const savedMoments = useMomentsStore((store) => store.moments);
  const stalled = useStallDetector({
    playing: state.isPlaying,
    isBuffering: state.isBuffering,
    currentTime: state.currentTime,
  });
  // Only the moments of this episode go on the seek bar.
  const timelineMarks = useMemo(
    () =>
      buildTimelineMarks({
        moments: savedMoments
          .filter(
            (moment) =>
              moment.mediaId === route.mediaId &&
              moment.season === route.activeSeason &&
              moment.episode === route.activeEpisodeNum,
          )
          .map((moment) => ({
            start: moment.startSeconds,
            end: moment.endSeconds,
          })),
        duration: state.duration,
      }),
    [
      savedMoments,
      route.mediaId,
      route.activeSeason,
      route.activeEpisodeNum,
      state.duration,
    ],
  );

  return { recording, photo, momentActions, stalled, timelineMarks };
};
