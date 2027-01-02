import { ChevronLeft, Heart, Plus } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import type { useReelScreenState } from "@/features/reels/components/use-reel-screen-state";
import { showAllMoments } from "@/features/reels/reel-show-all";
import { PRIMARY } from "@/lib/colors";
import { router } from "@/lib/navigation";
import { useMomentsStore } from "@/stores/moments-store";

interface ReelScreenContentPart2Props {
  state: ReturnType<typeof useReelScreenState>;
}

export const ReelScreenContentPart2 = ({
  state,
}: ReelScreenContentPart2Props) => {
  const {
    current,
    handleAddShared,
    index,
    insets,
    likedOnly,
    pages,
    sharedAdded,
    sharedData,
    stopAll,
  } = state;
  const hasMoments = useMomentsStore((store) => store.moments.length > 0);
  return (
    <>
      <View
        className="absolute left-0 right-0 flex-row items-center px-3"
        style={{ top: insets.top + 8, gap: 10 }}
        pointerEvents="box-none"
      >
        <HelpTouchable
          help={HELP.reelClose}
          onPress={() => {
            stopAll();
            router.back();
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Close the reel"
          className="size-10 items-center justify-center rounded-md bg-black/50"
        >
          <Icon as={ChevronLeft} size={22} className="text-white" />
        </HelpTouchable>
        <View className="flex-1 flex-row items-center" style={{ gap: 6 }}>
          <Text className="text-[13px] leading-[18px] font-semibold text-white">
            Moments
          </Text>
          {likedOnly && (
            <Icon
              as={Heart}
              size={13}
              className="text-primary"
              fill={PRIMARY}
            />
          )}
          {current?.categoryName && (
            <Text
              numberOfLines={1}
              className="text-[13px] leading-[18px] text-white/70"
            >
              · {current.categoryName}
            </Text>
          )}
        </View>
        <Text className="text-[13px] leading-[18px] font-semibold text-white/70">
          {pages.length > 0 ? `${index + 1} / ${pages.length}` : "0 / 0"}
        </Text>
      </View>

      {sharedData && current?.id === "shared-moment" && (
        <View
          className="absolute left-0 right-0 items-center px-4"
          style={{ top: insets.top + 60 }}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            onPress={handleAddShared}
            disabled={sharedAdded}
            accessibilityRole="button"
            accessibilityLabel={
              sharedAdded ? "Added to your moments" : "Add to my moments"
            }
            className={`flex-row items-center rounded-md px-4 h-10 ${
              sharedAdded ? "bg-black/60" : "bg-primary"
            }`}
            style={{ gap: 6 }}
          >
            <Text
              className={`text-[13px] leading-[18px] font-semibold ${
                sharedAdded ? "text-white" : "text-primary-foreground"
              }`}
            >
              {sharedAdded ? "Added to your moments" : "Add to my moments"}
            </Text>
            <Icon
              as={Plus}
              size={16}
              className={sharedAdded ? "text-white" : "text-primary-foreground"}
            />
          </TouchableOpacity>
        </View>
      )}

      {pages.length === 0 && (
        <View className="absolute inset-0 items-center justify-center px-8 gap-4">
          <Text className="text-center text-[15px] leading-[22px] text-white/80">
            {hasMoments
              ? "Nothing to show here yet. Like a moment, or clear the filter, to see it in the reel."
              : "No moments yet. Mark a moment in the player to see it in the reel."}
          </Text>
          <TouchableOpacity
            onPress={() => showAllMoments(hasMoments, stopAll)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={hasMoments ? "Show all moments" : "Open Home"}
            className="min-h-10 items-center justify-center rounded-md bg-primary px-4"
          >
            <Text className="text-[13px] leading-[18px] font-bold text-primary-foreground">
              {hasMoments ? "Show all moments" : "Open Home"}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </>
  );
};
