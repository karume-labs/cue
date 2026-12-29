import * as Notifications from "expo-notifications";
import { AppState } from "react-native";
import { formatModelSize } from "@/features/advanced-search/model/manifest";
import {
  ALERT_CHANNEL,
  lastPosted,
  MIN_INTERVAL_MS,
  MIN_PERCENT_STEP,
  NOTICE_ID,
  PROGRESS_CHANNEL,
  post,
} from "@/features/advanced-search/notifications-core";

export {
  canPost,
  checkNotificationGrant,
  ensureChannels,
} from "@/features/advanced-search/notifications-core";
export {
  ALERT_CHANNEL,
  NOTICE_ID,
  NOTICE_KEY,
  NoticeKind,
  noticeKind,
  PROGRESS_CHANNEL,
} from "@/features/advanced-search/notifications-helpers";

/**
 * Progress, only while the app is away: the screen already shows the same bar,
 * and a notice over a visible screen is noise. Throttled to one per percent or
 * one per second, whichever comes first.
 */
export const postProgress = async (
  bytes: number,
  totalBytes: number,
): Promise<void> => {
  if (AppState.currentState === "active") {
    if (lastPosted.percent !== -1) await dismissNotices();
    return;
  }
  const percent = totalBytes > 0 ? Math.round((bytes / totalBytes) * 100) : 0;
  const now = Date.now();
  const moved = percent - lastPosted.percent >= MIN_PERCENT_STEP;
  const waited = now - lastPosted.at >= MIN_INTERVAL_MS;
  if (!moved && !waited) return;
  lastPosted.percent = percent;
  lastPosted.at = now;
  await post(
    "progress",
    "Downloading Advanced search",
    `${percent}% · ${formatModelSize(bytes)} of ${formatModelSize(totalBytes)}`,
    PROGRESS_CHANNEL,
  );
};

export const postComplete = async (): Promise<void> => {
  lastPosted.percent = -1;
  lastPosted.at = 0;
  await post(
    "complete",
    "Advanced search is ready",
    "Tap to continue. Search now understands what you mean, offline.",
    ALERT_CHANNEL,
  );
};

export const postFailed = async (message: string): Promise<void> => {
  lastPosted.percent = -1;
  lastPosted.at = 0;
  await post("failed", "Download paused, tap to retry", message, ALERT_CHANNEL);
};

/** Removes every notice this feature posted. */
export const dismissNotices = async (): Promise<void> => {
  lastPosted.percent = -1;
  lastPosted.at = 0;
  try {
    await Notifications.dismissNotificationAsync(NOTICE_ID);
  } catch {
    // Nothing posted, nothing to dismiss.
  }
};
