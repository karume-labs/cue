import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import type { RefObject } from "react";
import { ClipSheet } from "@/features/player/components/ClipSheet";
import type { usePlayerClipActions } from "@/features/player/hooks/use-player-clip-actions";
import type { usePlayerClipRecording } from "@/features/player/hooks/use-player-clip-recording";

interface PlayerClipSheetProps {
  sheetRef: RefObject<BottomSheetModal | null>;
  recording: ReturnType<typeof usePlayerClipRecording>;
  actions: ReturnType<typeof usePlayerClipActions>;
  currentTime: number;
  duration: number;
  seekTo: (at: number) => void;
  setIsPlaying: (playing: boolean) => void;
}

export const PlayerClipSheet: React.FC<PlayerClipSheetProps> = ({
  sheetRef,
  recording,
  actions,
  currentTime,
  duration,
  seekTo,
  setIsPlaying,
}) => (
  <ClipSheet
    ref={sheetRef}
    startSeconds={recording.clipStart ?? 0}
    endSeconds={recording.clipEnd}
    currentTime={currentTime}
    duration={duration}
    exporting={recording.clipExporting}
    previewing={recording.clipPreviewing}
    message={recording.clipMessage}
    note={recording.clipNote}
    onNoteChange={recording.setClipNote}
    onSave={actions.save}
    onAdjustStart={(delta) => recording.adjustStart(duration, delta)}
    onAdjustEnd={(delta) => recording.adjustEnd(duration, delta)}
    onSetEndHere={() => recording.setEndHere(currentTime)}
    onPreview={() => recording.togglePreview(seekTo, setIsPlaying)}
    onExport={() => void actions.exportClip()}
    onMakePhoto={actions.makePhoto}
    onMinimise={actions.minimise}
    onCancel={actions.cancel}
    onClose={actions.close}
  />
);
