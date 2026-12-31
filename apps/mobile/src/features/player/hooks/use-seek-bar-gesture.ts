import { useMemo, useRef } from "react";
import { Gesture } from "react-native-gesture-handler";
import type { usePlayerScrubState } from "@/features/player/hooks/use-player-scrub-state";
import type { usePreciseSeek } from "@/features/player/hooks/use-precise-seek";
import {
  PULL_START_PX,
  timeAtTrackX,
} from "@/features/player/lib/precise-seek-math";

interface UseSeekBarGestureArgs {
  scrub: ReturnType<typeof usePlayerScrubState>;
  precise: ReturnType<typeof usePreciseSeek>;
  span: number;
}

interface GestureState {
  active: boolean;
  pulling: boolean;
  time: number;
}

// One pan on the timeline drives both scrub and pull-up. A horizontal move
// follows the finger along the track; pulling up past a small threshold hands
// the gesture to the filmstrip, and sideways wobble is ignored while pulling.
export const useSeekBarGesture = ({
  scrub,
  precise,
  span,
}: UseSeekBarGestureArgs) => {
  const latest = useRef({ scrub, precise, span });
  latest.current = { scrub, precise, span };
  const stateRef = useRef<GestureState>({
    active: false,
    pulling: false,
    time: 0,
  });

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onStart((event) => {
          const { scrub: current, precise: film, span: total } = latest.current;
          if (film.mode !== "closed") return;
          const time = timeAtTrackX(event.x, total, current.trackWidth || 1);
          stateRef.current = { active: true, pulling: false, time };
          current.onSlidingStart(time);
        })
        .onUpdate((event) => {
          const state = stateRef.current;
          if (!state.active) return;
          const { scrub: current, precise: film, span: total } = latest.current;
          const pullPx = Math.max(0, -event.translationY);
          if (!state.pulling) {
            if (pullPx >= PULL_START_PX) {
              state.pulling = true;
              film.beginPull(state.time);
              film.updatePull(pullPx);
              return;
            }
            const time = timeAtTrackX(event.x, total, current.trackWidth || 1);
            state.time = time;
            current.onValueChange(time);
            return;
          }
          film.updatePull(pullPx);
        })
        .onEnd((event) => {
          const state = stateRef.current;
          if (!state.active) return;
          state.active = false;
          const { scrub: current, precise: film } = latest.current;
          if (!state.pulling) {
            current.onSlidingComplete(state.time);
            return;
          }
          const result = film.finishPull({
            pullPx: Math.max(0, -event.translationY),
            velocityY: event.velocityY,
            time: state.time,
          });
          if (result === "open") current.cancelScrub();
          else current.onSlidingComplete(state.time);
        })
        .onFinalize(() => {
          const state = stateRef.current;
          if (!state.active) return;
          state.active = false;
          const { scrub: current, precise: film } = latest.current;
          if (state.pulling) film.cancelPull();
          current.cancelScrub();
        })
        .runOnJS(true),
    [],
  );

  return gesture;
};
