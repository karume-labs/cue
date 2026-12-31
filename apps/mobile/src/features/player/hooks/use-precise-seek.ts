import { useRef, useState } from "react";
import { usePreciseSeekLifecycle } from "@/features/player/hooks/use-precise-seek-lifecycle";
import { useReducedMotion } from "@/features/player/hooks/use-reduced-motion";
import { createPreciseSeekCommands } from "@/features/player/lib/precise-seek-commands";
import {
  createPreciseSeekController,
  type PreciseSeekArgs,
  type PreciseSeekLatest,
} from "@/features/player/lib/precise-seek-controller";
import {
  PRECISE_STEP_SECONDS,
  type PreciseSeekMode,
} from "@/features/player/lib/precise-seek-math";

export type {
  FinishPullArgs,
  PreciseSeekMode,
} from "@/features/player/lib/precise-seek-math";

// State for the pull-up filmstrip. `shift` is the shared pixel offset: 0 is
// the normal player, -stripHeight is the open strip. The same value moves the
// video and timeline, so the reveal follows the finger 1:1.
export const usePreciseSeek = (args: PreciseSeekArgs) => {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<PreciseSeekMode>("closed");
  const [selectedTime, setSelectedTime] = useState(0);
  const modeRef = useRef<PreciseSeekMode>("closed");
  const selectedRef = useRef(0);
  const lastPreviewRef = useRef(0);
  const latest = useRef<PreciseSeekLatest>({ ...args, reduceMotion });
  Object.assign(latest.current, args, { reduceMotion });

  const controller = createPreciseSeekController({
    latest,
    modeRef,
    selectedRef,
    lastPreviewRef,
    setMode,
    setSelectedTime,
  });
  const commands = createPreciseSeekCommands({
    latest,
    modeRef,
    selectedRef,
    lastPreviewRef,
    select: controller.select,
    snapClosed: controller.snapClosed,
  });

  usePreciseSeekLifecycle({
    mode,
    stripHeight: args.stripHeight,
    shift: args.shift,
    modeRef,
    animateShift: controller.animateShift,
    close: commands.close,
    mountedRef: controller.mountedRef,
  });

  return {
    mode,
    isOpen: mode === "open",
    panelVisible: mode !== "closed",
    selectedTime,
    reduceMotion,
    stripHeight: args.stripHeight,
    openManual: controller.openManual,
    beginPull: controller.beginPull,
    updatePull: controller.updatePull,
    cancelPull: controller.cancelPull,
    finishPull: controller.finishPull,
    close: commands.close,
    playFromSelected: commands.playFromSelected,
    scrubFilmstrip: commands.scrubFilmstrip,
    seekTo: commands.seekTo,
    stepBy: commands.stepBy,
    stepSeconds: PRECISE_STEP_SECONDS,
  };
};
