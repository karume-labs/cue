import { RecordingPill } from "@/features/player/components/RecordingPill";
import type { usePlayerClipRecording } from "@/features/player/hooks/use-player-clip-recording";

interface RecordingPillLayerProps {
  recording: ReturnType<typeof usePlayerClipRecording>;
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
  if (!recording.clipMinimised || recording.clipStart == null) return null;
  const startAt = recording.clipStart;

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
