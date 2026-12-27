import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AdvancedSearchSlide from "@/features/advanced-search/components/AdvancedSearchSlide";
import { advancedSearchDownloader } from "@/features/advanced-search/model/download";
import { useAdvancedSearchStore } from "@/features/advanced-search/state";
import { router } from "@/lib/navigation";
import { useOnboardingStore } from "@/stores/onboardingStore";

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

  const leave = () => {
    if (!hasSeenOnboarding) {
      // Onboarding reads the state and starts after this step.
      router.replace("/");
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/settings");
  };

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
