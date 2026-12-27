import "@/styles/global.css";

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";

import { PortalHost } from "@rn-primitives/portal";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SettingsProvider } from "@/features/settings/contexts/SettingsContext";

export { ErrorBoundary } from "expo-router";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import {
  DarkTheme,
  DefaultTheme,
  type Theme,
  ThemeProvider,
  useSegments,
} from "expo-router";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, BackHandler, Linking, View } from "react-native";
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Uniwind } from "uniwind";
import { BrandSplash } from "@/components/core/BrandSplash";
import ToastHost from "@/components/ui/toast";
import { startIndexing } from "@/features/advanced-search/index/indexer";
import { reconcileAdvancedSearch } from "@/features/advanced-search/model/download";
import { loadEmbedder } from "@/features/advanced-search/model/embedder";
import { noticeKind } from "@/features/advanced-search/notifications";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import { destinationForNotice } from "@/features/advanced-search/state-machine";
import {
  clearCreditsCache,
  readCredits,
  refreshCredits,
} from "@/features/credits/creditSource";
import { useCreditsStore } from "@/features/credits/creditsStore";
import { BUNDLED_CREDITS } from "@/features/credits/types";
import CueMenuSheet from "@/features/cues/CueMenuSheet";
import { applySavedCues, refreshCues } from "@/features/cues/cueSource";
import { runMonthlyCuesResetIfDue } from "@/features/cues/monthlyReset";
import { HelpProvider } from "@/features/help";
import { resyncReleaseReminders } from "@/features/reminders/releaseReminders";
import OfflineBanner from "@/features/shared/components/OfflineBanner";
import { useAppStore } from "@/features/shared/store/useAppStore";
import ForceUpdateGate from "@/features/updates/ForceUpdateGate";
import { useUpdatesStore } from "@/features/updates/store";
import UpdateGate from "@/features/updates/UpdateGate";
import {
  cancelSystemOrientationRestore,
  restoreSystemOrientation,
} from "@/lib/appOrientation";
import { deepLinkRoute } from "@/lib/deepLinks";
import { releaseNavigationLock, router } from "@/lib/navigation";
import { closeTopSheet } from "@/lib/sheetBack";
import { useThemeColors } from "@/lib/useThemeColors";
import {
  registerBackgroundTasks,
  runStartupBackups,
} from "@/services/BackgroundTasks";
import { cleanupOrphanClipFiles } from "@/services/clips/ClipService";
import { DownloadService } from "@/services/downloads/DownloadManager";
import { NOTIFICATION_ROUTE_KEY } from "@/services/NotificationService";
import { measureThroughput } from "@/services/network/throughput";
import { StreamService } from "@/services/StreamService";
import { preloadCues } from "@/services/tmdb/cuePreload";
import { scheduleWidgetSync } from "@/services/widgets/widgetSync";
import { useClipsStore } from "@/stores/clipsStore";
import { useOnboardingStore } from "@/stores/onboardingStore";

// Register the background task. expo-task-manager can fire the
// background-fetch handler on app launch before this module registers it,
// which logs "No task registered for key BACKGROUND_MOVIE_UPDATER". The
// call below is safe to run at import time: `defineTask` runs as a module
// side-effect when this import is first evaluated, and `registerTaskAsync`
// is idempotent. We swallow errors so it never blocks startup.
registerBackgroundTasks().catch(() => {});

// Keep the native splash visible until the first screen has rendered, so an
// already-onboarded user never sees the onboarding screen flash.
SplashScreen.preventAutoHideAsync().catch(() => {});
// A short crossfade instead of an abrupt swap, so the hand-off from the launch
// window to the first screen reads as one move rather than two splash images.
SplashScreen.setOptions({ fade: true, duration: 220 });

// Lists and details already come from the TMDB disk cache; keeping them in
// memory for a while longer means a tab switch reads no disk at all, and a
// screen that mounts again does not re-fetch just for mounting.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      gcTime: 30 * 60_000,
    },
  },
});

// Set the saved theme before the first render. Applying it in an effect made the
// first pass lay out text with the wrong theme, and chip labels stayed clipped
// until the next re-measure. The store hydrates from MMKV synchronously.
const savedTheme = useAppStore.getState().settings?.theme ?? "dark";
Uniwind.setTheme(savedTheme);

// cue://downloads?downloadId=<id> opens the Downloads view inside the Library
// tab, and cue://media/<type>/<id> opens a title detail screen (download and
// release reminder notifications, widgets, and share links).

// Route-only work lives in its own component. RootLayout used to subscribe to
// useSegments itself, so every navigation re-rendered every provider and the
// root sheets before the new screen could draw. This component subscribes
// instead, and the root tree stays still while routes change.
const RouteGuard: React.FC = () => {
  const segments = useSegments() as string[];
  const hasSeenOnboarding = useOnboardingStore(
    (store) => store.hasSeenOnboarding,
  );
  const inPlayer = segments[0] === "player";

  // The player is the only screen that turns the window to landscape. Put it
  // back to the phone's own rotation setting only when the route leaves the
  // player (a back exit, native pop, swipe-back, PiP close, or navigation
  // reset). A new player mount cancels any pending delayed restore.
  const wasInPlayer = useRef(inPlayer);
  useEffect(() => {
    const leftPlayer = wasInPlayer.current && !inPlayer;
    wasInPlayer.current = inPlayer;
    if (inPlayer) {
      cancelSystemOrientationRestore();
      return;
    }
    if (leftPlayer) restoreSystemOrientation();
  }, [inPlayer]);

  // Expo Router itself routes the cue:// links (see +native-intent.tsx), so
  // this only waits for a cold-start link before redirecting the root path to
  // the Discover tab.
  const [initialLink, setInitialLink] = useState<
    "pending" | "handled" | "none"
  >("pending");
  useEffect(() => {
    let alive = true;
    Linking.getInitialURL()
      .then((url) => {
        if (!alive) return;
        setInitialLink(url && deepLinkRoute(url) ? "handled" : "none");
      })
      .catch(() => {
        if (alive) setInitialLink("none");
      });
    return () => {
      alive = false;
    };
  }, []);

  // The root route is the onboarding screen. A finished user who cold-starts
  // there would stay on an empty stack (the guard hides that screen), which is
  // the black page with no skeletons. Send them to the tabs instead.
  useEffect(() => {
    if (segments.length === 0) {
      // Wait for a deep link to land before showing the default tab.
      if (initialLink !== "none") return;
      if (hasSeenOnboarding) router.replace("/(tabs)/discover");
      return;
    }
    if (!hasSeenOnboarding && segments[0] !== "index") {
      router.replace("/");
    }
  }, [hasSeenOnboarding, segments, initialLink]);

  return null;
};

const RootLayout: React.FC = () => {
  // An open bottom sheet takes the hardware back press: it closes the top
  // sheet and the screen stays where it is. With no sheet open the press falls
  // through to normal navigation.
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () =>
      closeTopSheet(),
    );
    return () => subscription.remove();
  }, []);
  // Keep the home screen widgets in step with saved titles, progress and
  // downloads, including when the app returns to the foreground.
  useEffect(() => {
    scheduleWidgetSync();
    const unsubscribe = useAppStore.subscribe(() => {
      scheduleWidgetSync();
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") scheduleWidgetSync();
    });
    return () => {
      unsubscribe();
      subscription.remove();
    };
  }, []);
  const hasSeenOnboarding = useOnboardingStore(
    (store) => store.hasSeenOnboarding,
  );
  // The Cues list is asked for before the splash goes away, so the first
  // screen already shows the current shelf.
  const [cuesReady, setCuesReady] = useState(false);
  // The branded start overlay: it takes over from the native splash, then
  // fades into the first screen.
  const [splashHandedOff, setSplashHandedOff] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const handleSplashShown = useCallback(() => {
    // The overlay is drawn with the same colour and mark size as the native
    // splash, so it takes over the moment it has laid out.
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => setSplashHandedOff(true));
  }, []);
  const handleSplashDone = useCallback(() => {
    setSplashDone(true);
  }, []);
  // The splash waits for the startup update check. If that check finds a hard
  // block, the screens stay unmounted and the gate shows as the splash goes.
  const startupCheckDone = useUpdatesStore((state) => state.startupCheckDone);
  const launchBlocked = useUpdatesStore((state) => state.launchBlocked);
  const launchPrompt = useUpdatesStore((state) => state.launchPrompt);
  const hardBlocked = useUpdatesStore((state) => state.hardBlocked);
  // The launch gate owns the screen while a hard block or a launch prompt is
  // open. The screens stay unmounted until the user updates or skips.
  const pendingLaunchGate = launchPrompt || (launchBlocked && hardBlocked);
  const theme = useAppStore((state) => state.settings.theme ?? "dark");

  const creditsEnabled = useAppStore(
    (state) => state.settings.creditsEnabled ?? true,
  );
  const colors = useThemeColors();
  const navTheme: Theme = useMemo(() => {
    const base = theme === "light" ? DefaultTheme : DarkTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: colors.background,
        card: colors.card,
        text: colors.foreground,
        border: colors.border,
        primary: colors.primary,
        notification: colors.notification,
      },
    };
  }, [theme, colors]);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  // Never let boot wait on a font, a list or a route that never arrives: after
  // this the app draws with what it has, so a cold start shows the screen with
  // its skeletons instead of a black page.
  const [bootTimedOut, setBootTimedOut] = useState(false);
  const insets = useSafeAreaInsets();
  // The offline bar already covers the status bar area. Screens under it get a
  // top inset of zero, so their headers sit right below the bar instead of
  // leaving a second status bar gap.
  const [offlineHeight, setOfflineHeight] = useState(0);
  const screenInsets = useMemo(
    () =>
      offlineHeight > 0
        ? { ...insets, top: Math.max(0, insets.top - offlineHeight) }
        : insets,
    [insets, offlineHeight],
  );
  useEffect(() => {
    // Short: the bundled font loads in about 200 ms, so 900 ms only covers a
    // slow device. The splash must not outstay the first screen.
    const timer = setTimeout(() => setBootTimedOut(true), 900);
    return () => clearTimeout(timer);
  }, []);
  const bootReady = fontsLoaded || Boolean(fontError) || bootTimedOut;

  // Saved release reminders move to the native poster scheduler on Android, so
  // every reminder shows the title poster with the Cue badge when it fires.
  useEffect(() => {
    void resyncReleaseReminders(useAppStore.getState().releaseReminders ?? {});
  }, []);

  // Theme choice: the same value drives the CSS variables and the native chrome.
  // setTheme also calls Appearance.setColorScheme, which makes Android redraw the
  // window, so the call is timed and logged to keep the cost visible.
  useEffect(() => {
    const _start = Date.now();
    // The Settings buttons already switched the theme in the press handler, in
    // the same batch as the store write. Setting it again here would notify
    // every styled component a second time for nothing.
    if (Uniwind.currentTheme !== theme) {
      Uniwind.setTheme(theme);
    }
  }, [theme]);

  // Credits: the saved list (or the one in the APK) is in place at once. A
  // refresh runs once, a few seconds after the first screen, and only when the
  // local toggle is on. It is skipped while the player is open.
  useEffect(() => {
    const { startSession, setList } = useCreditsStore.getState();
    startSession();
    if (!creditsEnabled) {
      // Off: no saved copy is kept, so nothing can show and nothing is fetched.
      // About still shows the list that came with the app.
      clearCreditsCache();
      setList(BUNDLED_CREDITS);
      return;
    }
    setList(readCredits().list);
    let alive = true;
    const timer = setTimeout(async () => {
      if (!alive) return;
      const result = await refreshCredits();
      if (alive) setList(result.list);
    }, 4000);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [creditsEnabled]);

  // The Cues list starts from the saved copy or the one in the app, so the
  // splash never waits on the network. The newest list is asked for in the
  // background and takes over when it arrives.
  useEffect(() => {
    let alive = true;
    const _start = applySavedCues();
    setCuesReady(true);
    // J6: fill the cache for any Cue that is not on disk yet.
    void preloadCues("app start");
    refreshCues()
      .then((result) => {
        if (alive && result.source === "latest") void preloadCues("app start");
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Advanced search: repair the saved state against the disk, then warm the
  // model and pick the index back up. All of it is background work.
  useEffect(() => {
    void reconcileAdvancedSearch().then(() => {
      if (useAdvancedSearchStore.getState().status !== "READY") return;
      void loadEmbedder().then((embedder) => {
        if (embedder) void startIndexing();
      });
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (
        state === "active" &&
        useAdvancedSearchStore.getState().status === "READY"
      ) {
        void startIndexing();
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    runMonthlyCuesResetIfDue();
    runStartupBackups();
    // Clear files left behind by a stream that was cut off by a crash or a
    // swipe-away. Nothing else runs this, so the files would stay forever.
    StreamService.cleanupOrphanedStreamData();
    // Drop clip, photo and frame files that old deletes left behind.
    cleanupOrphanClipFiles(useClipsStore.getState().clips);
    void measureThroughput();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        runMonthlyCuesResetIfDue();
        DownloadService.reconcileDownloads();
        runStartupBackups();
        StreamService.cleanupOrphanedStreamData();
      }
    });
    return () => subscription.remove();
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

    // Cold start: the app launched from a notification tap.
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (response) {
          handleData(response.notification.request.content.data);
        }
      })
      .catch(() => {});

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
  const screens = useMemo(
    () => (
      <Stack
        screenOptions={{ freezeOnBlur: true }}
        screenListeners={{ transitionEnd: releaseNavigationLock }}
      >
        <Stack.Protected guard={hasSeenOnboarding}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!hasSeenOnboarding}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Screen
          name="cues"
          options={{
            headerShown: false,
            presentation: "modal",
          }}
        />
        <Stack.Screen name="history" options={{ headerShown: false }} />
        <Stack.Screen
          name="continue-watching"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="media/[type]/[id]"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="media/[type]/[id]/season/[season]"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="media/[type]/[id]/sources"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="similar/[type]/[id]"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="advanced-search"
          options={{
            headerShown: false,
            presentation: "fullScreenModal",
            animation: "fade",
          }}
        />
        <Stack.Screen
          name="reel"
          options={{
            headerShown: false,
            presentation: "fullScreenModal",
            animation: "fade",
          }}
        />
        {/* Both screens draw their own header, so the stack adds none: with the
            default one the title appeared twice. */}
        <Stack.Screen name="playlists" options={{ headerShown: false }} />
        <Stack.Screen name="playlist/[id]" options={{ headerShown: false }} />
        <Stack.Screen
          name="player/[type]/[id]"
          options={{
            headerShown: false,
            presentation: "fullScreenModal",
            // A fade instead of the modal slide: the window also turns back to
            // portrait on exit, and sliding a landscape page down while it
            // rotates is what looked like jitter.
            animation: "fade",
          }}
        />
      </Stack>
    ),
    [hasSeenOnboarding],
  );

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HelpProvider>
        <RouteGuard />
        <QueryClientProvider client={queryClient}>
          <SettingsProvider>
            <StatusBar style={theme === "light" ? "dark" : "light"} />
            <BottomSheetModalProvider>
              <ThemeProvider value={navTheme}>
                {/* Screens mount only once Inter is registered. Mounting them
                  before that measured every string in the fallback font and
                  painted it in Inter: headings lost their tops and chip labels
                  lost their last letters. The splash still covers this wait. */}
                {/* The offline bar lives above the screens rather than over them,
                  so it pushes them down instead of covering a header. */}
                <View style={{ flex: 1 }}>
                  <OfflineBanner onHeightChange={setOfflineHeight} />
                  {bootReady && !pendingLaunchGate ? (
                    <SafeAreaInsetsContext.Provider value={screenInsets}>
                      {screens}
                    </SafeAreaInsetsContext.Provider>
                  ) : null}
                </View>
                {/* The Cue long-press sheet sits above every screen, so a card
                  in any list opens the same sheet. */}
                <CueMenuSheet />
                {/* Runs the startup update check while the splash is still up.
                  The sheet serves manual checks and background downloads; the
                  launch gate below handles update prompts at app start. */}
                {bootReady ? <UpdateGate splashDone={splashDone} /> : null}
                {/* Launch gate for updates: a full-screen block when more than
                  3 releases behind, or a prompt with Skip when within 3. */}
                {bootReady ? <ForceUpdateGate splashDone={splashDone} /> : null}
              </ThemeProvider>
            </BottomSheetModalProvider>
            <PortalHost />
          </SettingsProvider>
        </QueryClientProvider>
        <ToastHost />
        {!splashDone && (
          <BrandSplash
            ready={
              splashHandedOff && bootReady && cuesReady && startupCheckDone
            }
            skipFade={pendingLaunchGate}
            onShown={handleSplashShown}
            onDone={handleSplashDone}
          />
        )}
      </HelpProvider>
    </GestureHandlerRootView>
  );
};

export default RootLayout;
