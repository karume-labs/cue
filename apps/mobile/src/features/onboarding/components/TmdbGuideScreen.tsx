import { View } from "react-native";
import { BackButton } from "@/components/ui/BackButton";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { OnboardingScreenContentPart4 } from "@/features/onboarding/components/OnboardingScreenContentPart4";
import { TMDB_KEY_SLIDE } from "@/features/onboarding/components/onboarding-slides";
import type { useTmdbGuideState } from "@/features/onboarding/components/use-tmdb-guide-state";

interface TmdbGuideScreenProps {
  state: ReturnType<typeof useTmdbGuideState>;
}

export const TmdbGuideScreen = ({ state }: TmdbGuideScreenProps) => {
  const { checkingKey, goBack, handleContinue, insets, keyValid, lockedHint } =
    state;
  return (
    <View className="flex-1 bg-background">
      <View style={{ paddingTop: insets.top }} className="px-4">
        <View className="flex-row items-center gap-3 py-3">
          <BackButton onPress={goBack} />
          <Text variant="title" className="text-foreground">
            TMDB key guide
          </Text>
        </View>
      </View>

      <OnboardingScreenContentPart4
        state={state}
        item={TMDB_KEY_SLIDE}
        topPadding={12}
      />

      <View
        style={{ paddingBottom: Math.max(insets.bottom, 24) }}
        className="px-8 w-full"
      >
        <View className="min-h-6 justify-center px-1">
          {lockedHint && (
            <Text
              className="text-[13px] leading-[18px] text-muted-foreground text-center"
              accessibilityLiveRegion="polite"
            >
              Add a valid TMDB key first, then press the button again.
            </Text>
          )}
        </View>
        <Button
          className="w-full min-h-12 py-3 rounded-md"
          loading={checkingKey}
          disabled={checkingKey}
          onPress={handleContinue}
        >
          <Text
            className="font-bold text-[22px] leading-[28px] text-center text-primary-foreground"
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {keyValid ? "Continue" : "Check key"}
          </Text>
        </Button>
      </View>
    </View>
  );
};
