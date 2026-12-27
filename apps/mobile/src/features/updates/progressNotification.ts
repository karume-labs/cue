import * as Notifications from "expo-notifications";
import { AppState, Platform } from "react-native";

// The app update download shows its progress in the status bar only while Cue
// is in the background (the "island" spot on Android). Inside the app the
// sheet and the Settings row already show the percentage, so no banner sits on
// top of the screen.

const UPDATE_NOTIFICATION_ID = "cue-update-download";
const UPDATE_CHANNEL_ID = "update-download-progress";

let channelReady = false;
// Notifications are posted and cleared through one queue, so a late progress
// update can never post a stale notice after the download is done or stopped.
let noticeQueue: Promise<void> = Promise.resolve();

const backgrounded = () => AppState.currentState !== "active";

const ensureUpdateChannel = async (): Promise<void> => {
  if (Platform.OS !== "android" || channelReady) return;
  await Notifications.setNotificationChannelAsync(UPDATE_CHANNEL_ID, {
    name: "Update download",
    importance: Notifications.AndroidImportance.LOW,
    showBadge: false,
    sound: null,
    enableVibrate: false,
    enableLights: false,
  });
  channelReady = true;
};

const dismissNotice = async (): Promise<void> => {
  try {
    await Notifications.dismissNotificationAsync(UPDATE_NOTIFICATION_ID);
  } catch {
    // Nothing to clear.
  }
};

const postNotice = async (
  percent: number,
  version: string,
  bytesLabel: string,
): Promise<void> => {
  try {
    if (!backgrounded()) {
      await dismissNotice();
      return;
    }
    await ensureUpdateChannel();
    if (!backgrounded()) {
      await dismissNotice();
      return;
    }
    await Notifications.scheduleNotificationAsync({
      identifier: UPDATE_NOTIFICATION_ID,
      content: {
        title: `Downloading Cue ${version}`,
        body: `${Math.round(percent)}% · ${bytesLabel}`,
        data: { route: "/settings/about" },
        autoDismiss: false,
        // The low channel keeps the progress silent on Android 8+; these
        // fields keep older Android and iOS silent as well.
        sound: false,
        vibrate: [],
      },
      trigger:
        Platform.OS === "android" ? { channelId: UPDATE_CHANNEL_ID } : null,
    });
  } catch {
    // Notifications are a nice extra; the download never depends on them.
  }
};

export const updateDownloadNotice = (
  percent: number,
  version: string,
  bytesLabel: string,
): Promise<void> => {
  if (Platform.OS === "web") return Promise.resolve();
  noticeQueue = noticeQueue.then(() =>
    postNotice(percent, version, bytesLabel),
  );
  return noticeQueue;
};

export const clearUpdateDownloadNotice = (): Promise<void> => {
  if (Platform.OS === "web") return Promise.resolve();
  noticeQueue = noticeQueue.then(dismissNotice);
  return noticeQueue;
};
