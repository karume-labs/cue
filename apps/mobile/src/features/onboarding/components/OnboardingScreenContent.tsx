import { View } from "react-native";
import Animated from "react-native-reanimated";
import { AdvancedSearchSlide } from "@/features/advanced-search/components/AdvancedSearchSlide";
import { OnboardingScreenContentPart2 } from "@/features/onboarding/components/OnboardingScreenContentPart2";
import { OnboardingScreenContentPart3 } from "@/features/onboarding/components/OnboardingScreenContentPart3";
import { OnboardingScreenContentPart4 } from "@/features/onboarding/components/OnboardingScreenContentPart4";
import { OnboardingScreenContentPart5 } from "@/features/onboarding/components/OnboardingScreenContentPart5";
import type { useOnboardingScreenState } from "@/features/onboarding/components/OnboardingScreenState";
import { OnboardingSourcePickSlide } from "@/features/onboarding/components/OnboardingSourcePickSlide";
import { WelcomeSlide } from "@/features/onboarding/components/WelcomeSlide";

interface OnboardingScreenContentProps {
  state: ReturnType<typeof useOnboardingScreenState>;
}

export const OnboardingScreenContent = ({
  state,
}: OnboardingScreenContentProps) => {
  const {
    bottomControlsHeight,
    currentSlideReady,
    firstSlideIndex,
    flatListRef,
    galleryAllowed,
    handleToggleTag,
    insets,
    onViewableItemsChanged,
    permissions,
    selectedTags,
    slides,
    swipePanResponder,
    width,
  } = state;
  return (
    <View className="flex-1 bg-background" {...swipePanResponder.panHandlers}>
      {/* The Animated FlatList */}
      <Animated.FlatList
        ref={flatListRef}
        data={slides}
        extraData={{ permissions, galleryAllowed }}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={currentSlideReady}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
        initialScrollIndex={firstSlideIndex}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item }) => {
          if (item.type === "welcome") {
            return (
              <View style={{ width }} className="flex-1">
                <WelcomeSlide
                  selectedTags={selectedTags}
                  onToggleTag={handleToggleTag}
                  topInset={insets.top}
                  bottomPadding={bottomControlsHeight}
                />
              </View>
            );
          }
          if (item.type === "tmdbKey") {
            return (
              <View style={{ width }} className="flex-1">
                <OnboardingScreenContentPart4 state={state} item={item} />
              </View>
            );
          }
          if (item.type === "sourcePick") {
            return (
              <View style={{ width }} className="flex-1">
                <OnboardingSourcePickSlide state={state} item={item} />
              </View>
            );
          }
          if (item.type === "advancedSearch") {
            return (
              <View style={{ width }} className="flex-1">
                <AdvancedSearchSlide
                  topInset={insets.top}
                  bottomPadding={bottomControlsHeight}
                />
              </View>
            );
          }
          if (item.type === "storage") {
            return (
              <View style={{ width }} className="flex-1">
                <OnboardingScreenContentPart3 state={state} item={item} />
              </View>
            );
          }
          if (item.permission) {
            const type = item.permission;
            return (
              <View style={{ width }} className="flex-1">
                <OnboardingScreenContentPart5
                  state={state}
                  item={item}
                  type={type}
                />
              </View>
            );
          }
          return null;
        }}
      />

      {/* Bottom Controls */}
      <OnboardingScreenContentPart2 state={state} />
    </View>
  );
};
