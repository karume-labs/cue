import "@/styles/global.css";
import { useEffect } from "react";
import { AppState } from "react-native";
import { Uniwind } from "uniwind";
import { startIndexing } from "@/features/advanced-search/index/indexer";
import { reconcileAdvancedSearch } from "@/features/advanced-search/model/download";
import { loadEmbedder } from "@/features/advanced-search/model/embedder";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import {
  clearCreditsCache,
  readCredits,
  refreshCredits,
} from "@/features/credits/credit-source";
import { useCreditsStore } from "@/features/credits/credits-store";
import { BUNDLED_CREDITS } from "@/features/credits/types";
import { applySavedCues, refreshCues } from "@/features/cues/cue-source";
import { resyncReleaseReminders } from "@/features/reminders/release-reminders";
import { useRootLayoutStatePart } from "@/features/shared/components/use-root-layout-state-part";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { preloadCues } from "@/services/tmdb/cue-preload";

export const useRootLayoutStatePart2 = () => {
  const useRootLayoutStatePartResult = useRootLayoutStatePart();
  const { hasSeenOnboarding, cuesReady, setCuesReady } =
    useRootLayoutStatePartResult;
  const { splashHandedOff, splashDone, handleSplashShown } =
    useRootLayoutStatePartResult;
  const { handleSplashDone, startupCheckDone, pendingLaunchGate } =
    useRootLayoutStatePartResult;
  const { theme, creditsEnabled, navTheme } = useRootLayoutStatePartResult;
  const { bootReady } = useRootLayoutStatePartResult;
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
  // biome-ignore lint/correctness/useExhaustiveDependencies: refs and state setters are stable; the dependency list is intentional.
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
