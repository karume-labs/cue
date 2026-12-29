import { EyeOff, Heart } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import type { useCueMenuSheetState } from "@/features/cues/CueMenuSheetState";

interface CueMenuSheetContentPart2Props {
  state: ReturnType<typeof useCueMenuSheetState>;
}

export const CueMenuSheetContentPart2 = ({
  state,
}: CueMenuSheetContentPart2Props) => {
  const {
    close,
    destructiveRowClass,
    handleToggleLike,
    hideCue,
    isLiked,
    markHidden,
    primaryRowClass,
    rowClass,
    target,
  } = state;
  return target ? (
    <>
      <TouchableOpacity
        onPress={handleToggleLike}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={isLiked ? "Unlike title" : "Like title"}
        className={isLiked ? rowClass : primaryRowClass}
      >
        <Text
          className={
            isLiked
              ? "text-foreground text-[15px] leading-[22px] font-semibold"
              : "text-primary-foreground text-[15px] leading-[22px] font-bold"
          }
        >
          {isLiked ? "Unlike title" : "Like title"}
        </Text>
        <Icon
          as={Heart}
          size={18}
          className={
            isLiked
              ? "text-primary fill-primary"
              : "text-primary-foreground fill-primary-foreground"
          }
        />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={close}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="Cancel"
        className={rowClass}
      >
        <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
          Cancel
        </Text>
      </TouchableOpacity>
      {target.isCue ? (
        <>
          <View className="h-px bg-border/50 my-1" />
          <TouchableOpacity
            onPress={() => {
              hideCue(target.key);
              markHidden();
            }}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Not interested"
            className={destructiveRowClass}
          >
            <Text className="text-primary/70 text-[15px] leading-[22px] font-semibold">
              Not interested
            </Text>
            <Icon as={EyeOff} size={18} className="text-primary/70" />
          </TouchableOpacity>
        </>
      ) : null}
    </>
  ) : null;
};
