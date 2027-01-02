import { View } from "react-native";
import { PageScroll } from "@/components/layout/PageScroll";
import { Text } from "@/components/ui/Text";
import type {
  OnboardingSlide,
  useOnboardingScreenState,
} from "@/features/onboarding/components/OnboardingScreenState";
import { SettingsLink } from "@/features/settings/components/SettingsLink";

interface OnboardingSourcePickSlideProps {
  state: ReturnType<typeof useOnboardingScreenState>;
  item: OnboardingSlide;
}

export const OnboardingSourcePickSlide = ({
  state,
  item,
}: OnboardingSourcePickSlideProps) => {
  const { bottomControlsHeight, colors, gutter, insets } = state;
  return (
    <PageScroll
      topPadding={insets.top + 24}
      bottomPadding={bottomControlsHeight}
      sidePadding={gutter + 12}
    >
      <View className="items-center mb-4">
        <View className="rounded-md bg-primary/20 items-center justify-center size-20">
          <item.icon size={40} color={colors.primary} />
        </View>
      </View>
      <Text className="text-3xl font-bold text-foreground text-center mb-2 leading-tight">
        {item.title}
      </Text>
      <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-5">
        {item.description}
      </Text>
      <View className="rounded-md border border-border/60 bg-card px-4 py-3">
        <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
          Play card: resume or S1E1
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          On a show card, Play resumes the episode in progress. A new show
          starts at S1E1. Download does the same. Auto pick picks the best
          healthy source for your internet speed, with no episode picker.
        </Text>
      </View>
      <View className="mt-3 rounded-md border border-border/60 bg-card px-4 py-3">
        <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
          Tap a poster to choose an episode
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          The show page lists every season and episode. Its Play and Download
          buttons stay fixed at the bottom of the screen.
        </Text>
      </View>
      <View className="mt-3 rounded-md border border-border/60 bg-card px-4 py-3">
        <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
          Choose manually
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          Cue opens the source list for the episode it chose so you pick a
          source yourself. Change this any time in{" "}
          <SettingsLink
            focus="source-picking"
            label="Open Source picking settings"
          >
            Settings › Source picking
          </SettingsLink>
          .
        </Text>
      </View>
    </PageScroll>
  );
};
