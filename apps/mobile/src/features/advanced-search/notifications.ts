import * as Notifications from "expo-notifications";
import { AppState, Platform } from "react-native";
import { formatModelSize } from "./model/manifest";

// Notices for the model download. One id, so a progress notice is replaced in
// place instead of stacking, and the same id is used for the finished and
// failed notices so the shade never holds two stories about one download.

export const PROGRESS_CHANNEL = "advanced-search-progress";
export const ALERT_CHANNEL = "advanced-search-alerts";
export const NOTICE_ID = "advanced-search-download";
/** The key the router reads to know a tap belongs to this feature. */
export const NOTICE_KEY = "advancedSearch";
export type NoticeKind = "progress" | "complete" | "failed";

let channelsReady = false;
let permission: boolean | null = null;
let lastPosted = { percent: -1, at: 0 };

// Notifications are allowed in onboarding. In the app the permission is only
// checked, never asked for: no system dialog opens during normal use.

const MIN_PERCENT_STEP = 1;
const MIN_INTERVAL_MS = 1000;

export const ensureChannels = async (): Promise<void> => {
  if (channelsReady || Platform.OS !== "android") {
    channelsReady = true;
    return;
  }
  try {
    await Notifications.setNotificationChannelAsync(PROGRESS_CHANNEL, {
      name: "Advanced search download",
      importance: Notifications.AndroidImportance.LOW,
      showBadge: false,
      sound: null,
    });
    await Notifications.setNotificationChannelAsync(ALERT_CHANNEL, {
      name: "Advanced search",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    channelsReady = true;
  } catch (error) {
    console.warn("[advanced-search] channels failed", error);
  }
};

/**
 * Checks the notification grant once. It never asks: the permission belongs to
 * onboarding, and a missing grant never blocks the download because the
 * screens show the same progress.
 */
export const checkNotificationGrant = async (): Promise<boolean> => {
  if (permission !== null) return permission;
  try {
    await ensureChannels();
    const current = await Notifications.getPermissionsAsync();
    permission = current.granted;
  } catch (error) {
    console.warn("[advanced-search] permission check failed", error);
    permission = false;
  }
  return permission;
};

/** Whether a notice may be posted, without ever asking. */
export const canPost = async (): Promise<boolean> => {
  if (permission === false) return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    permission = current.granted;
    return current.granted;
  } catch {
    return false;
  }
};

const post = async (
  kind: NoticeKind,
  title: string,
  body: string,
  channel: string,
): Promise<void> => {
  if (!(await canPost())) return;
  try {
    await ensureChannels();
    await Notifications.scheduleNotificationAsync({
      identifier: NOTICE_ID,
      content: {
        title,
        body,
        data: { [NOTICE_KEY]: kind },
        ...(kind === "progress" ? { sound: false, vibrate: [] } : {}),
      },
      // The channel belongs on the trigger. A null trigger uses the fallback
      // high-importance channel and re-alerts on every progress update.
      trigger: Platform.OS === "android" ? { channelId: channel } : null,
    });
  } catch (error) {
    console.warn("[advanced-search] notice failed", error);
  }
};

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
  lastPosted = { percent, at: now };
  await post(
    "progress",
    "Downloading Advanced search",
    `${percent}% · ${formatModelSize(bytes)} of ${formatModelSize(totalBytes)}`,
    PROGRESS_CHANNEL,
  );
};

export const postComplete = async (): Promise<void> => {
  lastPosted = { percent: -1, at: 0 };
  await post(
    "complete",
    "Advanced search is ready",
    "Tap to continue. Search now understands what you mean, offline.",
    ALERT_CHANNEL,
  );
};

export const postFailed = async (message: string): Promise<void> => {
  lastPosted = { percent: -1, at: 0 };
  await post("failed", "Download paused, tap to retry", message, ALERT_CHANNEL);
};

/** Removes every notice this feature posted. */
export const dismissNotices = async (): Promise<void> => {
  lastPosted = { percent: -1, at: 0 };
  try {
    await Notifications.dismissNotificationAsync(NOTICE_ID);
  } catch {
    // Nothing posted, nothing to dismiss.
  }
};

/** The notice kind a tap carried, or null for another feature's notice. */
export const noticeKind = (data: unknown): NoticeKind | null => {
  if (typeof data !== "object" || data === null) return null;
  const value = (data as Record<string, unknown>)[NOTICE_KEY];
  return value === "progress" || value === "complete" || value === "failed"
    ? value
    : null;
};
