import "@/styles/global.css";
import * as Notifications from "expo-notifications";
import { useEffect } from "react";
import { AppState } from "react-native";
import { noticeKind } from "@/features/advanced-search/notifications";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import { destinationForNotice } from "@/features/advanced-search/state-machine";
import { runMonthlyCuesResetIfDue } from "@/features/cues/monthly-reset";
import { useRootLayoutStatePart2 } from "@/features/shared/components/use-root-layout-state-part-2";
import { router } from "@/lib/navigation";
import { runStartupBackups } from "@/services/background-tasks";
import { DownloadService } from "@/services/downloads/download-manager";
import { watchDownloadNetwork } from "@/services/downloads/download-network-watch";
import { cleanupOrphanMomentFiles } from "@/services/moments/moment-service";
import { measureThroughput } from "@/services/network/throughput";
import { NOTIFICATION_ROUTE_KEY } from "@/services/notification-service";
import { StreamService } from "@/services/stream-service";
import { useMomentsStore } from "@/stores/moments-store";

export const useRootLayoutStatePart3 = () => {
  const useRootLayoutStatePart2Result = useRootLayoutStatePart2();
  const { hasSeenOnboarding, cuesReady, splashHandedOff } =
    useRootLayoutStatePart2Result;
  const { splashDone, handleSplashShown, handleSplashDone } =
    useRootLayoutStatePart2Result;
  const { startupCheckDone, pendingLaunchGate, theme } =
    useRootLayoutStatePart2Result;
  const { navTheme, bootReady } = useRootLayoutStatePart2Result;
  useEffect(() => {
    runMonthlyCuesResetIfDue();
    runStartupBackups();
    // Clear files left behind by a stream that was cut off by a crash or a
    // swipe-away. Nothing else runs this, so the files would stay forever.
    StreamService.cleanupOrphanedStreamData();
    // Drop moment, photo and frame files that old deletes left behind.
    cleanupOrphanMomentFiles(useMomentsStore.getState().moments);
    void measureThroughput();
    const stopNetworkWatch = watchDownloadNetwork(DownloadService);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        runMonthlyCuesResetIfDue();
        DownloadService.reconcileDownloads();
        runStartupBackups();
        StreamService.cleanupOrphanedStreamData();
        // A fresh speed sample lets auto-pick fit the current connection.
        void measureThroughput();
      }
    });
    return () => {
      subscription.remove();
      stopNetworkWatch();
    };
  }, []);

  // Tapping a notification navigates to the route it carried (e.g. the media
  // detail for a new 4K release) instead of dropping the user at the home tab.
  useEffect(() => {
    const openRoute = (route: unknown) => {
      if (typeof route !== "string" || !route.startsWith("/")) return;
      router.push(route as never);
    };

    // Advanced search notices decide their destination from the state that is
    // true now, so a stale progress tap after a finished download lands on the
    // "continue" screen instead of a progress bar.
    const handleData = (data: unknown) => {
      const kind = noticeKind(data);
      if (kind) {
        const status = useAdvancedSearchStore.getState().status;
        router.push(destinationForNotice(kind, status) as never);
        return;
      }
      const route =
        typeof data === "object" && data !== null
          ? (data as Record<string, unknown>)[NOTIFICATION_ROUTE_KEY]
          : undefined;
      openRoute(route);
    };

    // Cold start: the app launched from a notification tap. The sync lookup
    // can throw when the native notification module is unavailable.
    try {
      const lastResponse = Notifications.getLastNotificationResponse();
      if (lastResponse) {
        handleData(lastResponse.notification.request.content.data);
      }
    } catch {
      // Startup must continue even when notification routing is unavailable.
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        handleData(response.notification.request.content.data);
      },
    );
    return () => subscription.remove();
  }, []);

  // The screen list never changes except when the onboarding guard flips. Kept
  // in one memo so a root re-render (a settings change, a theme switch) does not
  // walk every mounted screen again. That walk cost about 1.5 s on the phone and
  // was the real reason the colours took a second to appear.
  return {
    hasSeenOnboarding,
    cuesReady,
    splashHandedOff,
    splashDone,
    handleSplashShown,
    handleSplashDone,
    startupCheckDone,
    pendingLaunchGate,
    theme,
    navTheme,
    bootReady,
  };
};
