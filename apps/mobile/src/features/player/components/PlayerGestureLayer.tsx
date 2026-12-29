import type { RefObject } from "react";
import { GestureLayer } from "@/features/player/components/GestureLayer";
import type { PlayerGestureHudHandle } from "@/features/player/components/PlayerGestureHud";
import type { useControlsVisibility } from "@/features/player/hooks/use-controls-visibility";
import type { usePlaybackSession } from "@/features/player/hooks/use-playback-session";
import type { useSeekGestures } from "@/features/player/hooks/use-seek-gestures";
import type { useAppStore } from "@/features/shared/store/use-app-store";
import type { useTimedNotice } from "@/lib/hooks/use-timed-notice";

type UpdateSettings = ReturnType<typeof useAppStore.getState>["updateSettings"];

interface PlayerGestureLayerProps {
  hudRef: RefObject<PlayerGestureHudHandle | null>;
  controls: ReturnType<typeof useControlsVisibility>;
  session: ReturnType<typeof usePlaybackSession>;
  seeks: ReturnType<typeof useSeekGestures>;
  locked: boolean;
  playerFit: string;
  updateSettings: UpdateSettings;
  playerNote: ReturnType<typeof useTimedNotice>;
}

export const PlayerGestureLayer: React.FC<PlayerGestureLayerProps> = ({
  hudRef,
  controls,
  session,
  seeks,
  locked,
  playerFit,
  updateSettings,
  playerNote,
}) => {
  if (locked) return null;

  return (
    <GestureLayer
      onSingleTap={controls.toggleControls}
      onCenterTap={session.handlePlayPause}
      onDoubleTapLeft={seeks.seekBackward}
      onDoubleTapRight={seeks.seekForward}
      onControlsInteract={controls.interactControls}
      onLongPressStart={seeks.handleLongPressStart}
      onLongPressEnd={seeks.handleLongPressEnd}
      onSwipeStart={(side, percent) => hudRef.current?.show(side, percent)}
      onSwipeUpdate={(percent) => hudRef.current?.update(percent)}
      onSwipeEnd={() => hudRef.current?.hide()}
      onPinch={(mode) => {
        if (mode === playerFit) return;
        updateSettings({ playerFit: mode });
        playerNote.showNotice(
          mode === "fill"
            ? "Filled the screen. The edges are cropped."
            : "Fit to screen. The whole frame is shown.",
        );
      }}
      onBrightnessBlocked={() =>
        playerNote.showNotice(
          'To change brightness, allow "Modify system settings" for Cue in Android Settings.',
        )
      }
    />
  );
};
