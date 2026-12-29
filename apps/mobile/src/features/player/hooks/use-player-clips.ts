import { useMemo } from "react";
import { usePlayerClipActions } from "@/features/player/hooks/use-player-clip-actions";
import { usePlayerClipRecording } from "@/features/player/hooks/use-player-clip-recording";
import type { usePlayerCore } from "@/features/player/hooks/use-player-core";
import type { usePlayerInteractions } from "@/features/player/hooks/use-player-interactions";
import { usePlayerPhotoFlow } from "@/features/player/hooks/use-player-photo-flow";
import type { usePlayerPresentation } from "@/features/player/hooks/use-player-presentation";
import { useStallDetector } from "@/features/player/hooks/use-stall-detector";
import { buildTimelineMarks } from "@/features/player/lib/timeline-marks";
import { useClipsStore } from "@/stores/clips-store";

interface PlayerClipsArgs {
  core: ReturnType<typeof usePlayerCore>;
  presentation: ReturnType<typeof usePlayerPresentation>;
  interactions: ReturnType<typeof usePlayerInteractions>;
}

export const usePlayerClips = ({
  core,
  presentation,
  interactions,
}: PlayerClipsArgs) => {
  const { route, state, playerNote } = core;
  const { clipSheetRef } = interactions;
  const recording = usePlayerClipRecording();
  const photo = usePlayerPhotoFlow({
    route,
    title: presentation.clipTitle,
    videoSource: state.videoSource,
    clipNote: recording.clipNote,
    playerNote,
  });
  const clipActions = usePlayerClipActions({
    route,
    title: presentation.clipTitle,
    videoSource: state.videoSource,
    currentTime: state.currentTime,
    setIsPlaying: state.setIsPlaying,
    playerNote,
    dismissSheet: () => clipSheetRef.current?.dismiss(),
    openPhoto: photo.openPhoto,
    recording,
  });
  const savedClips = useClipsStore((store) => store.clips);
  const stalled = useStallDetector({
    playing: state.isPlaying,
    isBuffering: state.isBuffering,
    currentTime: state.currentTime,
  });
  // Only the clips of this episode go on the seek bar.
  const timelineMarks = useMemo(
    () =>
      buildTimelineMarks({
        clips: savedClips
          .filter(
            (clip) =>
              clip.mediaId === route.mediaId &&
              clip.season === route.activeSeason &&
              clip.episode === route.activeEpisodeNum,
          )
          .map((clip) => ({
            start: clip.startSeconds,
            end: clip.endSeconds,
          })),
        duration: state.duration,
      }),
    [
      savedClips,
      route.mediaId,
      route.activeSeason,
      route.activeEpisodeNum,
      state.duration,
    ],
  );

  return { recording, photo, clipActions, stalled, timelineMarks };
};
