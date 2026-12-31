import type { PreciseSeekLatest } from "@/features/player/lib/precise-seek-controller";
import {
  type PreciseSeekMode,
  stepTime,
} from "@/features/player/lib/precise-seek-math";

interface CommandsDeps {
  latest: { current: PreciseSeekLatest };
  modeRef: { current: PreciseSeekMode };
  selectedRef: { current: number };
  lastPreviewRef: { current: number };
  select: (time: number) => number;
  snapClosed: () => void;
}

// Commands that change the selected time or leave the filmstrip: closing,
// playing from the selection, filmstrip scroll preview and second stepping.
export const createPreciseSeekCommands = ({
  latest,
  modeRef,
  selectedRef,
  lastPreviewRef,
  select,
  snapClosed,
}: CommandsDeps) => {
  const close = () => {
    if (modeRef.current === "closed") return;
    const current = latest.current;
    current.onSeek(selectedRef.current);
    current.onControlsInteract();
    snapClosed();
  };

  const playFromSelected = () => {
    if (modeRef.current === "closed") return;
    const current = latest.current;
    const time = selectedRef.current;
    if (current.ended) {
      current.onReplay();
      current.onSeek(time);
    } else {
      current.onSeek(time);
      if (!current.isPlaying) current.onPlayPause();
    }
    current.onControlsInteract();
    snapClosed();
  };

  const scrubFilmstrip = (time: number) => {
    const next = select(time);
    const now = Date.now();
    if (now - lastPreviewRef.current < 80) return;
    lastPreviewRef.current = now;
    latest.current.onSeek(next);
  };

  const seekTo = (time: number) => {
    const next = select(time);
    latest.current.onSeek(next);
    latest.current.onControlsInteract();
  };

  const stepBy = (deltaSeconds: number) => {
    const next = select(
      stepTime(selectedRef.current, deltaSeconds, latest.current.duration),
    );
    latest.current.onSeek(next);
    latest.current.onControlsInteract();
  };

  return { close, playFromSelected, scrubFilmstrip, seekTo, stepBy };
};
