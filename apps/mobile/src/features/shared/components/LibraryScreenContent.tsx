import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FloatingCounter } from "@/components/core/FloatingCounter";
import { ScreenTip } from "@/features/onboarding/components/ScreenTip";
import { LibraryScreenContentPart2 } from "@/features/shared/components/LibraryScreenContentPart2";
import type { useLibraryScreenState } from "@/features/shared/components/LibraryScreenState";
import { tabBarSpace } from "@/lib/constants";

interface LibraryScreenContentProps {
  state: ReturnType<typeof useLibraryScreenState>;
}

export const LibraryScreenContent = ({ state }: LibraryScreenContentProps) => {
  const {
    activeDownloads,
    activeDownloadsLabel,
    insets,
    openActiveDownloads,
    segment,
    sideRail,
  } = state;
  return (
    <View className="flex-1 bg-background">
      <SafeAreaView
        edges={["top", "left", "right"]}
        className="flex-1 bg-background"
        style={{ flex: 1 }}
      >
        <LibraryScreenContentPart2 state={state} />
        <ScreenTip tipId="library" path="/library" />
      </SafeAreaView>
      {segment === "library" && (
        <FloatingCounter
          count={activeDownloads}
          bottom={tabBarSpace(insets.bottom, sideRail)}
          onPress={openActiveDownloads}
          accessibilityLabel={activeDownloadsLabel}
        />
      )}
    </View>
  );
};
