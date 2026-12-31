import { useEffect } from "react";
import {
  initPlayerBoostFromSystem,
  resetPlayerBoost,
} from "@/features/player/lib/player-boost";

// One boost state per player screen. It starts from the device levels and is
// cleared when the player closes, so the next screen has no boost left over.
export const usePlayerBoostSession = () => {
  useEffect(() => {
    void initPlayerBoostFromSystem();
    return () => resetPlayerBoost();
  }, []);
};
