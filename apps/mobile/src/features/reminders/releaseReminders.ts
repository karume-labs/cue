import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { isUnreleased, releaseDateOf } from "@/features/media/utils/release";
import { NOTIFICATION_ROUTE_KEY } from "@/services/NotificationService";
import type { Movie } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

// Release-day reminders for titles that are not out yet. On Android the notice
// is scheduled by the native module, because expo-notifications cannot show a
// poster there: the native alarm posts the title poster with the Cue badge and
// opens the title detail screen through a cue:// deep link. Other platforms
// use expo-notifications with the route data.

const RELEASE_REMINDER_PREFIX = "cue-release-";

export const releaseReminderId = (movieId: string) =>
  `${RELEASE_REMINDER_PREFIX}${movieId}`;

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

export interface ReminderResult {
  ok: boolean;
  message: string;
}

const dateLabel = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// Schedules one notice for 9:00 on the release day. It only checks the
// notification grant that onboarding asked for, so no system dialog opens here.
export const scheduleReleaseReminder = async (
  movie: Movie,
): Promise<ReminderResult> => {
  if (Platform.OS === "web") {
    return { ok: false, message: "Reminders are not available here." };
  }
  const date = releaseDateOf(movie);
  if (!date) return { ok: false, message: "No release date yet." };
  if (!isUnreleased(movie)) {
    return { ok: false, message: "This title is already out." };
  }
  try {
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      return {
        ok: false,
        message: "Allow notifications during onboarding to get reminders.",
      };
    }
    const when = new Date(`${date}T09:00:00`);
    const id = releaseReminderId(movie.id);
    const title = `${movie.title} is out`;
    const body = "Release day. Tap to open it in Cue.";

    if (Platform.OS === "android") {
      const scheduled = await scheduleNativeReminder(movie, when.getTime());
      if (!scheduled) {
        return { ok: false, message: "Could not set the reminder." };
      }
      // Drop any old expo-scheduled copy with the same id.
      await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
      return { ok: true, message: `Reminder set for ${dateLabel(date)}` };
    }

    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: {
        title,
        body,
        data: {
          [NOTIFICATION_ROUTE_KEY]: `/media/${movie.mediaType}/${movie.tmdbId}`,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: when,
      },
    });
    return { ok: true, message: `Reminder set for ${dateLabel(date)}` };
  } catch (error) {
    console.error("Failed to set release reminder:", error);
    return { ok: false, message: "Could not set the reminder." };
  }
};

// Schedules one reminder through the native Android module, which posts the
// title poster with the Cue badge. Returns false when the native call fails.
const scheduleNativeReminder = async (
  movie: Movie,
  triggerAt: number,
): Promise<boolean> => {
  const poster =
    movie.large_cover_image ||
    movie.medium_cover_image ||
    movie.small_cover_image ||
    "";
  try {
    return await TorrentDaemon.scheduleMediaNotification(
      releaseReminderId(movie.id),
      `${movie.title} is out`,
      "Release day. Tap to open it in Cue.",
      poster,
      `cue://media/${movie.mediaType}/${movie.tmdbId}`,
      triggerAt,
    );
  } catch (error) {
    console.error("Failed to schedule native release reminder:", error);
    return false;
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
