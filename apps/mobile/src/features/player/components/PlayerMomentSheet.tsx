import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import type { RefObject } from "react";
import { MomentSheet } from "@/features/player/components/MomentSheet";
import type { usePlayerMomentActions } from "@/features/player/hooks/use-player-moment-actions";
import type { usePlayerMomentRecording } from "@/features/player/hooks/use-player-moment-recording";

interface PlayerMomentSheetProps {
  sheetRef: RefObject<BottomSheetModal | null>;
  recording: ReturnType<typeof usePlayerMomentRecording>;
  actions: ReturnType<typeof usePlayerMomentActions>;
  currentTime: number;
  duration: number;
  seekTo: (at: number) => void;
  setIsPlaying: (playing: boolean) => void;
}

export const PlayerMomentSheet: React.FC<PlayerMomentSheetProps> = ({
  sheetRef,
  recording,
  actions,
  currentTime,
  duration,
  seekTo,
  setIsPlaying,
}) => (
  <MomentSheet
    ref={sheetRef}
    startSeconds={recording.momentStart ?? 0}
    endSeconds={recording.momentEnd}
    currentTime={currentTime}
    duration={duration}
    exporting={recording.momentExporting}
    previewing={recording.momentPreviewing}
    message={recording.momentMessage}
    note={recording.momentNote}
    onNoteChange={recording.setMomentNote}
    onSave={actions.save}
    onAdjustStart={(delta) => recording.adjustStart(duration, delta)}
    onAdjustEnd={(delta) => recording.adjustEnd(duration, delta)}
    onSetEndHere={() => recording.setEndHere(currentTime)}
    onPreview={() => recording.togglePreview(seekTo, setIsPlaying)}
    onExport={() => void actions.exportMoment()}
    onMakePhoto={actions.makePhoto}
    onMinimise={actions.minimise}
    onCancel={actions.cancel}
    onClose={actions.close}
  />
);
