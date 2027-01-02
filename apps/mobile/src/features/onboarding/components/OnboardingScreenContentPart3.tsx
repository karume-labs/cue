import { View } from "react-native";
import { PageScroll } from "@/components/layout/PageScroll";
import { Text } from "@/components/ui/Text";
import { FolderSelectionSlide } from "@/features/onboarding/components/FolderSelectionSlide";
import type {
  OnboardingSlide,
  useOnboardingScreenState,
} from "@/features/onboarding/components/OnboardingScreenState";
import { SettingsLink } from "@/features/settings/components/SettingsLink";
import { openAppSettings } from "@/lib/system-settings";

interface OnboardingScreenContentPart3Props {
  state: ReturnType<typeof useOnboardingScreenState>;
  item: OnboardingSlide;
}

export const OnboardingScreenContentPart3 = ({
  state,
  item,
}: OnboardingScreenContentPart3Props) => {
  const { bottomControlsHeight, colors, galleryAllowed, gutter, insets } =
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
      <Text className="text-[15px] leading-[22px] text-muted-foreground text-center mb-5">
        {item.description}
      </Text>
      <FolderSelectionSlide />

      {/* Gallery access is explained here and asked for again
                      when a moment is saved. */}
      <View className="mt-4 rounded-md border border-border/60 bg-card px-4 py-3">
        <Text className="text-[15px] leading-[22px] font-semibold text-foreground">
          Save moments to your gallery
        </Text>
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {galleryAllowed
            ? "Allowed. Moments go to a Cue album."
            : "Not allowed. You can allow it later when you save a moment."}
        </Text>
        {!galleryAllowed && (
          <Text
            onPress={openAppSettings}
            accessibilityRole="link"
            accessibilityLabel="Open Android Settings for photo access"
            className="mt-1 text-[13px] leading-[18px] font-semibold text-primary underline"
          >
            Open phone Settings
          </Text>
        )}
      </View>
      <Text className="mt-3 text-center text-[13px] leading-[18px] text-muted-foreground">
        Change gallery access later in{" "}
        <SettingsLink focus="storage" label="Open Storage settings">
          Settings › Storage
        </SettingsLink>
        .
      </Text>
    </PageScroll>
  );
};
