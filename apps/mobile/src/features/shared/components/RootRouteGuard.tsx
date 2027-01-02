import { deepLinkRoute } from "@shared/deep-links";
import { router, useSegments } from "expo-router";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Linking } from "react-native";
import {
  cancelSystemOrientationRestore,
  restoreSystemOrientation,
} from "@/lib/app-orientation";
import { useOnboardingStore } from "@/stores/onboarding-store";

// Route-only work lives in its own component. RootLayout used to subscribe to
// useSegments itself, so every navigation re-rendered every provider and the
// root sheets before the new screen could draw. This component subscribes
// instead, and the root tree stays still while routes change.
export const RootRouteGuard: React.FC = () => {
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
    const inOnboardingSettings = segments[0] === "onboarding-settings";
    if (
      !hasSeenOnboarding &&
      segments[0] !== "index" &&
      !inOnboardingSettings
    ) {
      router.replace("/");
    }
  }, [hasSeenOnboarding, segments, initialLink]);

  return null;
};

export const RouteGuard = RootRouteGuard;
