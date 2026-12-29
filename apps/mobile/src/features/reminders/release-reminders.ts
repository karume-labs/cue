import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { isUnreleased, releaseDateOf } from "@/features/media/utils/release";
import {
  RELEASE_REMINDER_PREFIX,
  releaseReminderId,
  scheduleNativeReminder,
} from "@/features/reminders/release-reminders-helpers";
import type { Movie } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

export {
  ReminderResult,
  scheduleReleaseReminder,
} from "@/features/reminders/release-reminders-helpers";
export { releaseReminderId };

// Release-day reminders for titles that are not out yet. On Android the notice
// is scheduled by the native module, because expo-notifications cannot show a
// poster there: the native alarm posts the title poster with the Cue badge and
// opens the title detail screen through a cue:// deep link. Other platforms
// use expo-notifications with the route data.

// Kept on Android only to clear reminders scheduled by builds that used
// expo-notifications (they have no poster). Native reminders use the same id
// prefix, so expo-notifications only holds old leftovers.
const clearLegacyExpoReminders = async (): Promise<void> => {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.identifier.startsWith(RELEASE_REMINDER_PREFIX)) {
        await Notifications.cancelScheduledNotificationAsync(
          item.identifier,
        ).catch(() => {});
      }
    }
  } catch {
    // expo-notifications may not be available: no legacy reminders to clear.
  }
};

// Re-registers every saved reminder with the native scheduler on Android. This
// gives reminders saved before the native path, or restored from a backup, the
// poster notification too. Old expo-notifications copies are cleared even when
// no reminder is saved or the grant is missing, so they cannot fire a second
// notice without a poster. It only checks the grant and never prompts.
export const resyncReleaseReminders = async (
  reminders: Record<string, Movie>,
): Promise<void> => {
  if (Platform.OS !== "android") return;
  await clearLegacyExpoReminders();
  const list = Object.values(reminders ?? {});
  if (list.length === 0) return;
  const permission = await Notifications.getPermissionsAsync().catch(
    () => null,
  );
  if (!permission?.granted) return;
  for (const movie of list) {
    const date = releaseDateOf(movie);
    if (!date || !isUnreleased(movie)) continue;
    const when = new Date(`${date}T09:00:00`);
    // A reminder whose moment has passed already fired (or was missed).
    // Scheduling it again would fire it at once on every app start.
    if (when.getTime() <= Date.now()) continue;
    await scheduleNativeReminder(movie, when.getTime());
  }
};

export const cancelReleaseReminder = async (movieId: string) => {
  const id = releaseReminderId(movieId);
  if (Platform.OS === "android") {
    try {
      await TorrentDaemon.cancelMediaNotification(id);
    } catch {
      // Nothing scheduled: nothing to cancel.
    }
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Nothing scheduled in expo-notifications: nothing to cancel.
  }
};
