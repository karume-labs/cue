import type { RefObject } from "react";
import { View } from "react-native";
import { PageScroll } from "@/components/layout/PageScroll";
import { Text } from "@/components/ui/Text";
import type { OnboardingSlide } from "@/features/onboarding/components/onboarding-slides";
import {
  TmdbKeySlide,
  type TmdbKeySlideHandle,
} from "@/features/onboarding/components/TmdbKeySlide";
import { saveTmdbKey } from "@/services/tmdb-key-store";

export interface OnboardingTmdbStepState {
  bottomControlsHeight: number;
  colors: { primary: string };
  gutter: number;
  insets: { top: number };
  keyRef: RefObject<TmdbKeySlideHandle | null>;
  keyValid: boolean;
  setCheckingKey: (checking: boolean) => void;
  setKeyValid: (valid: boolean) => void;
}

interface OnboardingScreenContentPart4Props {
  state: OnboardingTmdbStepState;
  item: OnboardingSlide;
  topPadding?: number;
}

export const OnboardingScreenContentPart4 = ({
  state,
  item,
  topPadding,
}: OnboardingScreenContentPart4Props) => {
  const {
    bottomControlsHeight,
    colors,
    gutter,
    insets,
    keyRef,
    setCheckingKey,
    setKeyValid,
  } = state;
  return (
    <PageScroll
      topPadding={topPadding ?? insets.top + 24}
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
      <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-6">
        {item.description}
      </Text>
      {state.keyValid && (
        <Text className="text-[13px] leading-[18px] text-muted-foreground text-center mb-4">
          Your TMDB key is already saved. Press Continue to keep it, or enter a
          new key to replace it.
        </Text>
      )}
      <TmdbKeySlide
        ref={keyRef}
        onCheckingChange={setCheckingKey}
        onKeyChange={() => setKeyValid(false)}
        onValidKey={async (key) => {
          await saveTmdbKey(key);
          setKeyValid(true);
        }}
      />
    </PageScroll>
  );
};
