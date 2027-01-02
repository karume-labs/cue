import {
  Download,
  Film,
  Image as ImageIcon,
  Pencil,
  Share2,
  Tag,
  Trash2,
} from "lucide-react-native";
import type { ForwardedRef } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type { SheetActionRowItem } from "@/components/ui/SheetActionGroup";
import { SheetActionHeader } from "@/components/ui/SheetActionHeader";
import type { SheetActionTileItem } from "@/components/ui/SheetActionTiles";
import { Text } from "@/components/ui/Text";
import { useMomentActionsSheetStatePart } from "@/features/moments/MomentActionsSheetStatePart";
import type { MomentActionsSheetProps } from "@/features/moments/moment-actions-sheet-props";
import { useEpisodeInfo } from "@/features/moments/use-episode-info";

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
  const { note } = useMomentActionsSheetStatePartResult;
  const info = useEpisodeInfo(
    moment?.mediaType,
    moment?.tmdbId,
    moment?.season,
    moment?.episode,
  );

  const actions: SheetActionTileItem[] = [];
  const groupActions: SheetActionRowItem[] = [];
  if (moment) {
    if (onSave && !moment.galleryUri && (moment.path || !isPhoto)) {
      actions.push({
        key: "save",
        label: "Save",
        icon: Download,
        onPress: () => run(onSave),
        accessibilityLabel: "Save to device",
      });
    }
    actions.push({
      key: "share",
      label: "Share",
      icon: Share2,
      onPress: () => run(onShare),
      accessibilityLabel: "Share moment",
    });
    actions.push({
      key: "edit",
      label: "Edit",
      icon: Pencil,
      onPress: () => run(onEdit),
      accessibilityLabel: isPhoto ? "Edit photo" : "Edit moment",
    });
    groupActions.push({
      key: "category",
      label: "Category",
      icon: Tag,
      value: categoryName ?? "Add",
      showChevron: true,
      onPress: () => run(onTag),
      accessibilityLabel: categoryName
        ? `Change category, ${categoryName}`
        : "Add a category",
    });
    groupActions.push({
      key: "delete",
      label: "Delete moment",
      icon: Trash2,
      destructive: true,
      onPress: () => run(onDelete),
    });
  }

  const imageUri =
    moment && isPhoto && moment.path
      ? moment.path.startsWith("file://")
        ? moment.path
        : `file://${moment.path}`
      : (moment?.frameUri ?? info.stillUrl);

  const details = moment ? (
    <>
      <SheetActionHeader
        title={moment.title}
        meta={meta}
        imageUri={imageUri}
        icon={isPhoto ? ImageIcon : Film}
      />
      {note ? (
        <Text className="mt-4 text-foreground text-[15px] leading-[22px]">
          {note}
        </Text>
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
    groupActions,
    details,
  };
};

export const useMomentActionsSheetStatePart2 = MomentActionsSheetStatePart2;
