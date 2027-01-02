import { Play } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { ReelSlideDetails } from "@/features/reels/ReelSlideDetails";
import type { useReelSlideState } from "@/features/reels/use-reel-slide-state";

interface ReelSlideContentPart2Props {
  state: ReturnType<typeof useReelSlideState>;
}

export const ReelSlideContentPart2 = ({
  state,
}: ReelSlideContentPart2Props) => {
  const { ended, entry, fullLabel, onWatchFull } = state;
  return (
    <>
      {ended && fullLabel ? (
        <View
          pointerEvents="box-none"
          className="absolute inset-0 items-center justify-center px-8"
        >
          <View
            className="items-center rounded-lg border border-white/15 bg-black/75 px-5 py-4"
            style={{ gap: 10, maxWidth: 320 }}
          >
            <Text className="text-[13px] leading-[18px] font-semibold text-white/80">
              End of moment
            </Text>
            <HelpTouchable
              help={HELP.reelWatchFull}
              onPress={() => onWatchFull(entry)}
              accessibilityRole="button"
              accessibilityLabel={fullLabel}
              className="h-11 flex-row items-center gap-2 rounded-md bg-primary px-4"
            >
              <Text className="text-[14px] leading-[20px] font-bold text-primary-foreground">
                {fullLabel}
              </Text>
              <Icon
                as={Play}
                size={16}
                className="text-primary-foreground fill-primary-foreground"
              />
            </HelpTouchable>
          </View>
        </View>
      ) : null}

      {/* Details, show poster and the seek timeline, above the nav bar. */}
      <ReelSlideDetails state={state} />
    </>
  );
};
