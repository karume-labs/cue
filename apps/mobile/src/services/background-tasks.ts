import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { runMonthlyCuesResetIfDue } from "@/features/cues/monthly-reset";
import { storage } from "@/features/shared/store/storage";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { checkForUpdates } from "@/features/updates/service";
import { runDailyBackupIfDue } from "@/services/backup-service";
import {
  routeNotificationData,
  scheduleLocalNotification,
} from "@/services/notification-service";
import { StreamService } from "@/services/stream-service";
import { searchTorrents } from "@/services/torrents/search";

const BACKGROUND_MOVIE_UPDATER = "BACKGROUND_MOVIE_UPDATER";
const NOTIFIED_4K_KEY = "cue.background.notified4k";

// Remembers which bookmarked movies already sent a 4K notice, so each run of
// the background task does not post the same notice again.
const readNotified4k = (): string[] => {
  try {
    const raw = storage.getString(NOTIFIED_4K_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
};

const writeNotified4k = (ids: string[]): void => {
  try {
    storage.set(NOTIFIED_4K_KEY, JSON.stringify(ids));
  } catch {
    // Storage unavailable: the in-memory set still stops repeats this run.
  }
};

// Define the background task using expo-task-manager
TaskManager.defineTask(BACKGROUND_MOVIE_UPDATER, async () => {
  try {
    // Reset Cue preferences once a month even if the app stays closed.
    try {
      runMonthlyCuesResetIfDue();
    } catch (error) {
      console.error("Monthly Cue reset failed:", error);
    }

    // Daily backup (silent, only when a folder is configured and a day passed).
    try {
      await runDailyBackupIfDue();
    } catch (error) {
      console.error("Background backup failed:", error);
    }

    // Cleanup inactive streaming directories to prevent disk accumulation
    try {
      await StreamService.cleanupInactiveStreams();
    } catch (error) {
      console.error("Streaming cleanup failed:", error);
    }

    // The update check also runs while the app is closed. When a newer build is
    // there, the update sheet opens the next time the app is in front.
    try {
      await checkForUpdates(false, false);
    } catch (error) {
      console.error("Background update check failed:", error);
    }

    // 1. Fetch bookmarked movies from Zustand Store
    const state = useAppStore.getState();
    const bookmarkedMovies = state.bookmarks;
    const bookmarkedIds = new Set(bookmarkedMovies.map((movie) => movie.id));
    const storedNotified = readNotified4k();
    const notified4k = new Set(
      storedNotified.filter((id) => bookmarkedIds.has(id)),
    );
    if (notified4k.size !== storedNotified.length) {
      writeNotified4k([...notified4k]);
    }

    if (bookmarkedMovies.length === 0) {
      return BackgroundTask.BackgroundTaskResult.Success;
    }

    // 2. Check bookmarked movies for a new 4K release. Each movie notifies
    // once while it stays bookmarked; later runs skip it.
    for (const movie of bookmarkedMovies) {
      // 4K detection is only reliable for movies (YTS exposes quality metadata)
      if (movie.mediaType !== "movie" || notified4k.has(movie.id)) {
        continue;
      }

      const torrents = await searchTorrents(movie);
      const has4K = torrents.some((t) => t.quality === "2160p");

      if (has4K) {
        await scheduleLocalNotification(
          "New Quality Available!",
          `${movie.title} is now available in 4K!`,
          routeNotificationData(`/media/${movie.mediaType}/${movie.tmdbId}`),
          `cue-4k-${movie.id}`,
        );
        notified4k.add(movie.id);
        writeNotified4k([...notified4k]);
        break; // One notice per run keeps background work light.
      }
    }

    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (error) {
    console.error("Background task failed:", error);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

// Runs daily when the app is launched or brought to the foreground.
export const runStartupBackups = async () => {
  try {
    await runDailyBackupIfDue();
  } catch (error) {
    console.error("Startup backup failed:", error);
  }
};

export const registerBackgroundTasks = async () => {
  try {
    // expo-task-manager dispatches background-fetch events from native before
    // JS has imported this module on a cold start, which logs
    // "No task registered for key BACKGROUND_MOVIE_UPDATER". Registering only
    // once (and only after the task is defined above) keeps this idempotent.
    const alreadyRegistered = await TaskManager.isTaskRegisteredAsync(
      BACKGROUND_MOVIE_UPDATER,
    );
    if (alreadyRegistered) {
      return;
    }
    await BackgroundTask.registerTaskAsync(BACKGROUND_MOVIE_UPDATER, {
      minimumInterval: 15, // 15 minutes
    });
  } catch (_err) {}
};
