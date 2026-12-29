import { View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import type { useOnboardingScreenState } from "@/features/onboarding/components/OnboardingScreenState";
import { PaginatorDot } from "@/features/onboarding/components/OnboardingScreenState";

interface OnboardingScreenContentPart2Props {
  state: ReturnType<typeof useOnboardingScreenState>;
}

export const OnboardingScreenContentPart2 = ({
  state,
}: OnboardingScreenContentPart2Props) => {
  const {
    ctaDisabled,
    ctaLabel,
    currentIndex,
    handleNext,
    hintText,
    insets,
    lockedHint,
    slides,
  } = state;
  return (
    <View
      style={{ paddingBottom: Math.max(insets.bottom, 24) }}
      className="px-8 w-full"
    >
      <View className="flex-row justify-center h-16 items-center gap-2">
        {slides.map((slide, i) => (
          <PaginatorDot key={slide.id} active={i === currentIndex} />
        ))}
      </View>

      {/* Space is kept for the hint so the button does not jump. */}
      <View className="min-h-6 justify-center px-1">
        {lockedHint && (
          <Text
            className="text-[13px] leading-[18px] text-muted-foreground text-center"
            accessibilityLiveRegion="polite"
          >
            {hintText}
          </Text>
        )}
      </View>

      <Button
        className="w-full min-h-12 py-3 rounded-md"
        loading={ctaDisabled}
        disabled={ctaDisabled}
        onPress={handleNext}
      >
        <Text
          className="font-bold text-[22px] leading-[28px] text-center text-primary-foreground"
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {ctaLabel}
        </Text>
      </Button>
    </View>
  );
};
