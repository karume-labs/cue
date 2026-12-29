import { Platform } from "react-native";
import type { CuePlaybackProps } from "@/features/player/live-activity/CuePlaybackActivity";

// Start, update and end the playback Live Activity. iOS only: Android gets the
// media notification and the lock screen controls from the player itself, so
// every call here is a no-op there. Each call is guarded, because a build
// without the widget target must still play video.

type ActivityHandle = {
  update: (props: CuePlaybackProps) => Promise<void>;
  end: () => Promise<void>;
};

let handle: ActivityHandle | null = null;

export const isLiveActivitySupported = Platform.OS === "ios";

const factory = () => {
  // Required lazily: the widget module and @expo/ui have no Android side.
  const { cuePlaybackActivity } =
    require("@/features/player/live-activity/CuePlaybackActivity") as typeof import("@/features/player/live-activity/CuePlaybackActivity");
  return cuePlaybackActivity;
};

export const startPlaybackActivity = async (props: CuePlaybackProps) => {
  if (!isLiveActivitySupported) return;
  try {
    const live = factory();
    const existing = live.getInstances();
    const activity =
      existing.length > 0 ? existing[0] : live.start(props, "cue://player");
    handle = activity;
    await activity.update(props);
  } catch {
    handle = null;
  }
};

export const updatePlaybackActivity = async (props: CuePlaybackProps) => {
  if (!isLiveActivitySupported || !handle) return;
  try {
    await handle.update(props);
  } catch {
    // A failed update must never touch playback.
  }
};

export const endPlaybackActivity = async () => {
  if (!isLiveActivitySupported) return;
  const current = handle;
  handle = null;
  if (!current) return;
  try {
    await current.end();
  } catch {
    // The activity may already be gone.
  }
};
