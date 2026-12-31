import { forwardRef, useEffect, useImperativeHandle } from "react";
import { GestureHud } from "@/features/player/components/GestureHud";
import { useGestureHud } from "@/features/player/hooks/use-gesture-hud";
import { usePlayerBoostStore } from "@/features/player/lib/player-boost";

export interface PlayerGestureHudHandle {
  /** Show the HUD on one side at the given level. */
  show: (side: "brightness" | "volume", percent?: number) => void;
  /** Move the level bar; called on every swipe frame. */
  update: (percent: number) => void;
  /** Fade the HUD out after the swipe ends. */
  hide: () => void;
  /** Keep the HUD up while the user drags its own track. */
  awake: () => void;
}

interface PlayerGestureHudProps {
  onAnnounce?: (message: string) => void;
}

// Owns the HUD state. A swipe then redraws only this small view, not the whole
// player screen, so the level bar follows the finger without lag.
export const PlayerGestureHud = forwardRef<
  PlayerGestureHudHandle,
  PlayerGestureHudProps
>(({ onAnnounce }, ref) => {
  const { side, percent, visible, show, update, hide, hideNow, awake } =
    useGestureHud();
  const warningVisible = usePlayerBoostStore((s) => s.warningVisible);
  useEffect(() => {
    if (warningVisible) hideNow();
  }, [warningVisible, hideNow]);

  useImperativeHandle(ref, () => ({ show, update, hide, awake }), [
    show,
    update,
    hide,
    awake,
  ]);

  return (
    <GestureHud
      side={side}
      percent={percent}
      visible={visible}
      onPercentChange={update}
      onInteract={awake}
      onRequestHide={hide}
      onAnnounce={onAnnounce}
    />
  );
});

PlayerGestureHud.displayName = "PlayerGestureHud";
