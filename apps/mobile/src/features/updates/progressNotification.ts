import * as Notifications from "expo-notifications";
import { AppState, Platform } from "react-native";

// The app update download shows its progress in the status bar only while Cue
// is in the background (the "island" spot on Android). Inside the app the
// sheet and the Settings row already show the percentage, so no banner sits on
// top of the screen.

const UPDATE_NOTIFICATION_ID = "cue-update-download";

const backgrounded = () => AppState.currentState !== "active";

export const updateDownloadNotice = async (
  percent: number,
  version: string,
  bytesLabel: string,
): Promise<void> => {
  if (Platform.OS === "web") return;
  try {
    if (!backgrounded()) {
      await Notifications.dismissNotificationAsync(
        UPDATE_NOTIFICATION_ID,
      ).catch(() => {});
      return;
    }
    await Notifications.scheduleNotificationAsync({
      identifier: UPDATE_NOTIFICATION_ID,
      content: {
        title: `Downloading Cue ${version}`,
        body: `${Math.round(percent)}% · ${bytesLabel}`,
        data: { route: "/settings/about" },
        autoDismiss: false,
      },
      trigger: null,
    });
  } catch {
    // Notifications are a nice extra; the download never depends on them.
  }
};

export const clearUpdateDownloadNotice = async (): Promise<void> => {
  if (Platform.OS === "web") return;
  try {
    await Notifications.dismissNotificationAsync(UPDATE_NOTIFICATION_ID);
  } catch {
    // Nothing to clear.
  }
};
