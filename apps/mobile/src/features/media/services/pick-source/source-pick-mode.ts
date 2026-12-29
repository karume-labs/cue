import type { SourcePickMode } from "@/features/shared/store/types";
import { useAppStore } from "@/features/shared/store/use-app-store";

// The source picking setting is read at the moment of the action, so a change
// in Settings applies to the next tap without a restart.
export const getSourcePickMode = (): SourcePickMode =>
  useAppStore.getState().settings.sourcePickMode === "manual"
    ? "manual"
    : "auto";

export const shouldAutoPickSource = (): boolean =>
  getSourcePickMode() === "auto";
