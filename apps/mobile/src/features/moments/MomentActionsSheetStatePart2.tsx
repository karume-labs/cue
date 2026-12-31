import { Download, Pencil, Share2, Tag, Trash2 } from "lucide-react-native";
import type { ForwardedRef } from "react";
import { View } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Text } from "@/components/ui/Text";
import { useMomentActionsSheetStatePart } from "@/features/moments/MomentActionsSheetStatePart";
import type { MomentActionsSheetProps } from "@/features/moments/moment-actions-sheet-props";

export const MomentActionsSheetStatePart2 = (
  props: MomentActionsSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const {
    moment,
    categoryName,
    onPlay,
    onSave,
    onEdit,
    onShare,
    onTag,
    onDelete,
    onClose,
  } = props;
  const useMomentActionsSheetStatePartResult = useMomentActionsSheetStatePart(
    props,
    ref,
  );
  const { colors, sheetBottom, compact } = useMomentActionsSheetStatePartResult;
  const { actionsInScroll, snapPoints, renderBackdrop } =
    useMomentActionsSheetStatePartResult;
  const { run, isPhoto, meta } = useMomentActionsSheetStatePartResult;
  const { note, actions, destructiveActions } =
    useMomentActionsSheetStatePartResult;
  if (moment) {
    if (onSave && !moment.galleryUri && (moment.path || !isPhoto)) {
      actions.push({
        key: "save",
        label: "Save to device",
        icon: Download,
        onPress: () => run(onSave),
      });
    }
    actions.push({
      key: "edit",
      label: isPhoto ? "Edit photo" : "Edit moment",
      icon: Pencil,
      onPress: () => run(onEdit),
    });
    actions.push({
      key: "share",
      label: "Share moment",
      icon: Share2,
      onPress: () => run(onShare),
    });
    actions.push({
      key: "category",
      label: categoryName ? `Category: ${categoryName}` : "Add a category",
      icon: Tag,
      onPress: () => run(onTag),
    });
    destructiveActions.push({
      key: "delete",
      label: "Delete moment",
      icon: Trash2,
      onPress: () => run(onDelete),
    });
  }

  const details = moment ? (
    <>
      <Text
        numberOfLines={2}
        className="text-[22px] leading-[28px] font-bold text-foreground"
      >
        {moment.title}
      </Text>
      <Text className="text-muted-foreground text-[13px] leading-[18px] mt-1 mb-4">
        {meta}
      </Text>
      {note ? (
        <View className="mb-2 rounded-md border border-border/60 bg-muted/40 p-3">
          <Text className="text-foreground text-[14px] leading-[20px]">
            {note}
          </Text>
        </View>
      ) : null}
    </>
  ) : null;

  // A short window puts the actions in the scroll area, so every action
  // scrolls into view instead of going under the screen edge.
  return {
    moment,
    onPlay,
    onClose,
    colors,
    sheetBottom,
    compact,
    actionsInScroll,
    snapPoints,
    renderBackdrop,
    run,
    isPhoto,
    actions,
    destructiveActions,
    details,
  };
};

export const useMomentActionsSheetStatePart2 = MomentActionsSheetStatePart2;
