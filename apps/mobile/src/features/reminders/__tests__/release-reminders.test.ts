import { describe, expect, mock, test } from "bun:test";
import { makeMovie } from "@/lib/test-fixtures";

// The Android reminder must go through the native module so the notification
// carries the poster and the Cue badge.

let scheduledArgs: unknown[] | null = null;
let cancelledId: string | null = null;
let expoDbScheduled = 0;
let expoScheduled: { identifier: string }[] = [];
let expoCancelled: string[] = [];

mock.module("react-native", () => ({
  Platform: { OS: "android" },
}));

mock.module("expo-notifications", () => ({
  getPermissionsAsync: async () => ({ granted: true }),
  getAllScheduledNotificationsAsync: async () => expoScheduled,
  cancelScheduledNotificationAsync: async (id: string) => {
    expoCancelled.push(id);
  },
  scheduleNotificationAsync: async () => {
    expoDbScheduled += 1;
    return "expo-id";
  },
  SchedulableTriggerInputTypes: { DATE: "date" },
}));

mock.module("@/services/notification-service", () => ({
  NOTIFICATION_ROUTE_KEY: "route",
}));

mock.module("~/modules/torrent-daemon", () => ({
  default: {
    scheduleMediaNotification: async (...args: unknown[]) => {
      scheduledArgs = args;
      return true;
    },
    cancelMediaNotification: async (id: string) => {
      cancelledId = id;
    },
  },
}));

const {
  cancelReleaseReminder,
  releaseReminderId,
  resyncReleaseReminders,
  scheduleReleaseReminder,
} = await import("@/features/reminders/release-reminders");

const movie = makeMovie({
  id: "movie:603692",
  title: "Upcoming Film",
  mediaType: "movie",
  tmdbId: 603692,
  releaseDate: "2099-05-01",
  status: "Post Production",
  large_cover_image: "https://image.tmdb.org/t/p/w500/poster.jpg",
  medium_cover_image: "https://image.tmdb.org/t/p/w342/poster.jpg",
  small_cover_image: "https://image.tmdb.org/t/p/w185/poster.jpg",
});

describe("Android release reminders", () => {
  test("schedule uses the native poster scheduler and opens the detail link", async () => {
    scheduledArgs = null;
    expoDbScheduled = 0;
    expoScheduled = [];
    expoCancelled = [];
    const result = await scheduleReleaseReminder(movie);
    expect(result.ok).toBe(true);
    expect(expoDbScheduled).toBe(0);
    expect(scheduledArgs).toEqual([
      releaseReminderId(movie.id),
      "Upcoming Film is out",
      "Release day. Tap to open it in Cue.",
      "https://image.tmdb.org/t/p/w500/poster.jpg",
      "cue://media/movie/603692",
      new Date("2099-05-01T09:00:00").getTime(),
    ]);
  });

  test("startup resync schedules saved reminders and clears old expo copies", async () => {
    scheduledArgs = null;
    expoScheduled = [
      { identifier: "cue-release-old" },
      { identifier: "unrelated-notice" },
    ];
    expoCancelled = [];
    await resyncReleaseReminders({ [movie.id]: movie });
    expect(scheduledArgs?.[0]).toBe(releaseReminderId(movie.id));
    expect(scheduledArgs?.[3]).toBe(
      "https://image.tmdb.org/t/p/w500/poster.jpg",
    );
    expect(expoCancelled).toEqual(["cue-release-old"]);
  });

  test("startup resync clears old expo copies even with no saved reminders", async () => {
    scheduledArgs = null;
    expoScheduled = [
      { identifier: "cue-release-old" },
      { identifier: "unrelated-notice" },
    ];
    expoCancelled = [];
    await resyncReleaseReminders({});
    expect(scheduledArgs).toBeNull();
    expect(expoCancelled).toEqual(["cue-release-old"]);
  });

  test("cancel removes the native reminder", async () => {
    cancelledId = null;
    expoCancelled = [];
    expoScheduled = [];
    await cancelReleaseReminder(movie.id);
    expect(cancelledId).toBe(releaseReminderId(movie.id));
    expect(expoCancelled).toEqual([releaseReminderId(movie.id)]);
  });
});
