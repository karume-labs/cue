import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { isUnreleased, releaseDateOf } from "@/features/media/utils/release";
import { NOTIFICATION_ROUTE_KEY } from "@/services/notification-service";
import type { Movie } from "@/types/movie";
import TorrentDaemon from "~/modules/torrent-daemon";

export const RELEASE_REMINDER_PREFIX = "cue-release-";

export const releaseReminderId = (movieId: string) =>
  `${RELEASE_REMINDER_PREFIX}${movieId}`;

export interface ReminderResult {
  ok: boolean;
  message: string;
}

export const dateLabel = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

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
      return { ok: true, message: `Reminder set for ${dateLabel(date)}.` };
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
    return { ok: true, message: `Reminder set for ${dateLabel(date)}.` };
  } catch (error) {
    console.error("Failed to set release reminder:", error);
    return { ok: false, message: "Could not set the reminder." };
  }
};

export const scheduleNativeReminder = async (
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
