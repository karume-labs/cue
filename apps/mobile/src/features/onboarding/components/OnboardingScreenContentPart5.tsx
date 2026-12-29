import { View } from "react-native";
import { PageScroll } from "@/components/layout/PageScroll";
import { Text } from "@/components/ui/Text";
import type {
  OnboardingSlide,
  useOnboardingScreenState,
} from "@/features/onboarding/components/OnboardingScreenState";
import type { PermissionSlideType } from "@/features/onboarding/components/PermissionSlide";
import { PermissionSlide } from "@/features/onboarding/components/PermissionSlide";

interface OnboardingScreenContentPart5Props {
  state: ReturnType<typeof useOnboardingScreenState>;
  item: OnboardingSlide;
  type: PermissionSlideType;
}

export const OnboardingScreenContentPart5 = ({
  state,
  item,
  type,
}: OnboardingScreenContentPart5Props) => {
  const { bottomControlsHeight, colors, gutter, insets, permissionGranted } =
    state;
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
      <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-6">
        {item.description}
      </Text>
      <PermissionSlide type={type} granted={permissionGranted(type)} />
    </PageScroll>
  );
};
