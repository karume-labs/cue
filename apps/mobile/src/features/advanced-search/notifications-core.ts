import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import {
  ALERT_CHANNEL,
  NOTICE_ID,
  NOTICE_KEY,
  NoticeKind,
  PROGRESS_CHANNEL,
} from "@/features/advanced-search/notifications-helpers";

export {
  MIN_INTERVAL_MS,
  MIN_PERCENT_STEP,
  noticeKind,
} from "@/features/advanced-search/notifications-helpers";
export { ALERT_CHANNEL, NOTICE_ID, NOTICE_KEY, NoticeKind, PROGRESS_CHANNEL };

// Notices for the model download. One id, so a progress notice is replaced in
// place instead of stacking, and the same id is used for the finished and
// failed notices so the shade never holds two stories about one download.

let channelsReady = false;
let permission: boolean | null = null;
export const lastPosted = { percent: -1, at: 0 };

// Notifications are allowed in onboarding. In the app the permission is only
// checked, never asked for: no system dialog opens during normal use.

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

export const post = async (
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
