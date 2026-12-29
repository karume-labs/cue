import { useEffect, useRef } from "react";
import type { usePlaybackState } from "@/features/player/hooks/use-playback-state";
import {
  endPlaybackActivity,
  isLiveActivitySupported,
  startPlaybackActivity,
  updatePlaybackActivity,
} from "@/features/player/live-activity";
import { formatTime } from "@/lib/format";

interface UsePlayerLiveActivityArgs {
  title: string;
  episodeSubtitle?: string | null;
  state: ReturnType<typeof usePlaybackState>;
}

// iOS Live Activity: it starts when the player opens and ends when the player
// closes. Android shows a media notification instead, so these calls return
// at once there.
export const usePlayerLiveActivity = ({
  title,
  episodeSubtitle,
  state,
}: UsePlayerLiveActivityArgs) => {
  const startActivityRef = useRef({ isPlaying: state.isPlaying });
  startActivityRef.current = { isPlaying: state.isPlaying };
  const startClockRef = useRef({ currentTime: state.currentTime });
  startClockRef.current = { currentTime: state.currentTime };
  const firstDurationRef = useRef(state.duration);
  useEffect(() => {
    if (!isLiveActivitySupported) return;
    void startPlaybackActivity({
      title: title || "Cue",
      subtitle: episodeSubtitle ?? "",
      playing: startActivityRef.current.isPlaying,
      elapsed: formatTime(startClockRef.current.currentTime),
      total:
        firstDurationRef.current > 0
          ? `of ${formatTime(firstDurationRef.current)}`
          : "",
    });
    return () => {
      void endPlaybackActivity();
    };
  }, [title, episodeSubtitle]);

  const elapsedWhole = Math.floor(state.currentTime);
  useEffect(() => {
    if (!isLiveActivitySupported) return;
    void updatePlaybackActivity({
      title: title || "Cue",
      subtitle: episodeSubtitle ?? "",
      playing: state.isPlaying,
      elapsed: formatTime(elapsedWhole),
      total: state.duration > 0 ? `of ${formatTime(state.duration)}` : "",
    });
  }, [elapsedWhole, state.isPlaying, state.duration, title, episodeSubtitle]);
};
