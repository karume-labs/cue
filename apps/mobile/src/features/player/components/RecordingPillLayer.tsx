import { RecordingPill } from "@/features/player/components/RecordingPill";
import type { usePlayerMomentRecording } from "@/features/player/hooks/use-player-moment-recording";

interface RecordingPillLayerProps {
  recording: ReturnType<typeof usePlayerMomentRecording>;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  onTogglePause: () => void;
  onOpen: () => void;
  onStop: (endAt: number) => void;
  onDiscard: () => void;
}

export const RecordingPillLayer: React.FC<RecordingPillLayerProps> = ({
  recording,
  currentTime,
  duration,
  isPlaying,
  onTogglePause,
  onOpen,
  onStop,
  onDiscard,
}) => {
  if (!recording.momentMinimised || recording.momentStart == null) return null;
  const startAt = recording.momentStart;

  return (
    <RecordingPill
      elapsed={Math.max(0, currentTime - startAt)}
      paused={!isPlaying}
      onTogglePause={onTogglePause}
      onOpen={onOpen}
      onStop={() => {
        const limit = duration > 0 ? duration : Infinity;
        const endAt = Math.min(limit, Math.max(currentTime, startAt + 1));
        onStop(endAt);
      }}
      onDiscard={onDiscard}
    />
  );
};
