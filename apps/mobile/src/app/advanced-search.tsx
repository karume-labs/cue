import { useIsFocused, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdvancedSearchSlide } from "@/features/advanced-search/components/AdvancedSearchSlide";
import { advancedSearchDownloader } from "@/features/advanced-search/model/download";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import { releaseNavigationLock, router } from "@/lib/navigation";
import { useModalBack } from "@/lib/use-modal-back";
import { useOnboardingStore } from "@/stores/onboarding-store";

/**
 * The screen a notification opens. It shows the same download view as
 * onboarding, so a tap always lands on live progress, and it decides where
 * "continue" goes from the state that is true now.
 */
const AdvancedSearchRoute = () => {
  const params = useLocalSearchParams<{ done?: string; retry?: string }>();
  const insets = useSafeAreaInsets();
  const status = useAdvancedSearchStore((state) => state.status);
  const setStatus = useAdvancedSearchStore((state) => state.setStatus);
  const hasSeenOnboarding = useOnboardingStore(
    (state) => state.hasSeenOnboarding,
  );

  // A tap on a stale progress notice after the download finished must not sit
  // on a progress screen: the state decides, not the notice.
  useEffect(() => {
    if (params.retry === "1" && status === "DOWNLOAD_FAILED") {
      setStatus("DOWNLOADING");
      void advancedSearchDownloader.start();
    }
  }, [params.retry, status, setStatus]);

  const isFocused = useIsFocused();
  const leave = () => {
    // A hardware back can arrive before the push transition has finished.
    releaseNavigationLock();
    if (!hasSeenOnboarding) {
      // Onboarding reads the state and starts after this step.
      router.replace("/");
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings");
  };
  useModalBack(isFocused, leave);

  return (
    <View className="flex-1 bg-background">
      <StatusBar style="light" />
      <AdvancedSearchSlide
        onContinue={leave}
        topInset={insets.top}
        bottomPadding={insets.bottom + 24}
      />
    </View>
  );
};

export default AdvancedSearchRoute;
