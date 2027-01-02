import "@/styles/global.css";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { PortalHost } from "@rn-primitives/portal";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BrandSplash } from "@/components/core/BrandSplash";
import { KeyboardInsetView } from "@/components/layout/KeyboardInsetView";
import { ToastHost } from "@/components/ui/ToastHost";
import { CueMenuSheet } from "@/features/cues/CueMenuSheet";
import { HelpProvider } from "@/features/help";
import { MarkPreviousEpisodesSheet } from "@/features/media/components/MarkPreviousEpisodesSheet";
import { SettingsProvider } from "@/features/settings/contexts/SettingsProvider";
import { OfflineBanner } from "@/features/shared/components/OfflineBanner";
import { OrientationFade } from "@/features/shared/components/OrientationFade";
import type { useRootLayoutState } from "@/features/shared/components/RootLayoutState";
import {
  queryClient,
  RouteGuard,
} from "@/features/shared/components/RootLayoutState";
import { ForceUpdateGate } from "@/features/updates/ForceUpdateGate";
import { UpdateGate } from "@/features/updates/UpdateGate";

interface RootLayoutContentProps {
  state: ReturnType<typeof useRootLayoutState>;
}

export const RootLayoutContent = ({ state }: RootLayoutContentProps) => {
  const {
    bootReady,
    cuesReady,
    handleSplashDone,
    handleSplashShown,
    navTheme,
    pendingLaunchGate,
    screens,
    splashDone,
    splashHandedOff,
    startupCheckDone,
    theme,
  } = state;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardInsetView>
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
                  {bootReady && !pendingLaunchGate ? screens : null}
                  {/* The Cue long-press sheet sits above every screen, so a card
                  in any list opens the same sheet. */}
                  <CueMenuSheet />
                  {/* Asks about earlier episodes just before a player opens. */}
                  <MarkPreviousEpisodesSheet />
                  {/* Runs the startup update check while the splash is still up.
                  The sheet serves manual checks and background downloads; the
                  launch gate below handles update prompts at app start. */}
                  {bootReady ? <UpdateGate splashDone={splashDone} /> : null}
                  {/* Launch gate for updates: a full-screen block when more than
                  10 releases behind, or a prompt with Skip when within 10. */}
                  {bootReady ? (
                    <ForceUpdateGate splashDone={splashDone} />
                  ) : null}
                </ThemeProvider>
              </BottomSheetModalProvider>
              <PortalHost />
            </SettingsProvider>
          </QueryClientProvider>
          {/* The offline alert rides on top of the toast stack, at the bottom. */}
          <ToastHost leading={<OfflineBanner />} />
          <OrientationFade />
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
      </KeyboardInsetView>
    </GestureHandlerRootView>
  );
};
