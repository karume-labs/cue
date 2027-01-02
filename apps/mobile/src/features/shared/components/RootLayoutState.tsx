import "@/styles/global.css";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useMemo } from "react";
import { useRootLayoutStatePart3 } from "@/features/shared/components/use-root-layout-state-part-3";
import { useAppStore } from "@/features/shared/store/use-app-store";
import { applyAppTheme } from "@/lib/app-theme";
import { releaseNavigationLock } from "@/lib/navigation";
import { registerBackgroundTasks } from "@/services/background-tasks";

export { queryClient } from "@/features/shared/components/root-query-client";

// Set the saved theme before the first render. Applying it in an effect made the
// first pass lay out text with the wrong theme, and chip labels stayed momentped
// until the next re-measure. The store hydrates from MMKV synchronously.
export const savedTheme = useAppStore.getState().settings?.theme ?? "device";

export { RootRouteGuard as RouteGuard } from "@/features/shared/components/RootRouteGuard";

export const RootLayoutState = () => {
  const useRootLayoutStatePart3Result = useRootLayoutStatePart3();
  const { hasSeenOnboarding, cuesReady, splashHandedOff } =
    useRootLayoutStatePart3Result;
  const { splashDone, handleSplashShown, handleSplashDone } =
    useRootLayoutStatePart3Result;
  const { startupCheckDone, pendingLaunchGate, theme } =
    useRootLayoutStatePart3Result;
  const { navTheme, bootReady } = useRootLayoutStatePart3Result;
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
        <Stack.Screen name="liked" options={{ headerShown: false }} />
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
        <Stack.Screen name="tmdb-guide" options={{ headerShown: false }} />
        <Stack.Screen
          name="onboarding-settings"
          options={{ headerTitle: "Settings" }}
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
  return {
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
  };
};

export const useRootLayoutState = RootLayoutState;

registerBackgroundTasks().catch(() => {});
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ fade: true, duration: 220 });
applyAppTheme(savedTheme);
