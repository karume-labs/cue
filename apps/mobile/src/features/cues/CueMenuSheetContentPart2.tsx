import { EyeOff, Heart } from "lucide-react-native";
import {
  SheetActionGroup,
  type SheetActionRowItem,
} from "@/components/ui/SheetActionGroup";
import { SheetPrimaryAction } from "@/components/ui/SheetPrimaryAction";
import type { useCueMenuSheetState } from "@/features/cues/CueMenuSheetState";

interface CueMenuSheetContentPart2Props {
  state: ReturnType<typeof useCueMenuSheetState>;
}

export const CueMenuSheetContentPart2 = ({
  state,
}: CueMenuSheetContentPart2Props) => {
  const { handleToggleLike, hideCue, isLiked, markHidden, target } = state;
  if (!target) return null;
  const rows: SheetActionRowItem[] = [];
  if (target.isCue) {
    rows.push({
      key: "not-interested",
      label: "Not interested",
      icon: EyeOff,
      destructive: true,
      onPress: () => {
        hideCue(target.key);
        markHidden();
      },
    });
  }
  return (
    <>
      <SheetPrimaryAction
        label={isLiked ? "Unlike title" : "Like title"}
        icon={Heart}
        iconClassName={
          isLiked
            ? "text-primary-foreground"
            : "text-primary-foreground fill-primary-foreground"
        }
        onPress={handleToggleLike}
        accessibilityLabel={isLiked ? "Unlike title" : "Like title"}
      />
      <SheetActionGroup actions={rows} />
    </>
  );
};
