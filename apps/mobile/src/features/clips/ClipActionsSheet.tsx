import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import {
  Download,
  Image as ImageIcon,
  type LucideIcon,
  Pencil,
  Play,
  Share2,
  Tag,
  Trash2,
} from "lucide-react-native";
import { forwardRef, useCallback, useMemo } from "react";
import { TouchableOpacity, useWindowDimensions, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { episodeLabel } from "@/features/clips/groupByMedia";
import { formatTime } from "@/lib/format";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";
import type { Clip } from "@/stores/clipsStore";

interface ClipActionsSheetProps {
  /** The clip the sheet acts on. `null` closes the sheet. */
  clip: Clip | null;
  categoryName?: string;
  /** Opens the clip in the reel. The row tap, repeated here. */
  onPlay: () => void;
  /** Copies the clip file to the gallery, or cuts it when it has no file yet. */
  onSave?: () => void;
  onEdit: () => void;
  onShare: () => void;
  onTag: () => void;
  onDelete: () => void;
  onClose: () => void;
}

// The clip actions that do not fit in the card: Play first, then save, edit,
// share and category, then delete. Like the episode actions sheet, the primary
// action sits in its own group at the top, divided from the other actions and
// from the dimmed destructive action at the bottom.
export const ClipActionsSheet = forwardRef<
  BottomSheetModal,
  ClipActionsSheetProps
>(
  (
    {
      clip,
      categoryName,
      onPlay,
      onSave,
      onEdit,
      onShare,
      onTag,
      onDelete,
      onClose,
    },
    ref,
  ) => {
    const colors = useThemeColors();
    // The last row clears the phone's navigation bar.
    const sheetBottom = useBottomInset();
    const { height: windowHeight } = useWindowDimensions();
    // A short screen cannot fit the stacked actions and a useful part of the
    // clip details. Two buttons per row keep the footer short, and a short
    // landscape screen needs the taller snap point so the footer fits.
    const compact = windowHeight < 760;
    const snapPoints = useMemo(
      () => (windowHeight < 600 ? ["92%"] : ["72%", "92%"]),
      [windowHeight],
    );

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          pressBehavior="close"
        />
      ),
      [],
    );

    // Run the action, then close the sheet.
    const run = (action?: () => void) => {
      if (!action) return;
      if (typeof ref === "object") ref?.current?.dismiss();
      onClose();
      action();
    };

    const isPhoto = clip?.kind === "photo";
    const label = clip ? episodeLabel(clip.season, clip.episode) : "";
    const timing = clip
      ? isPhoto
        ? `${formatTime(clip.startSeconds)} · Photo`
        : `${formatTime(clip.startSeconds)} → ${formatTime(clip.endSeconds)}`
      : "";
    const meta = clip
      ? [label, timing, clip.origin === "shared" ? "From a shared link" : null]
          .filter(Boolean)
          .join(" · ")
      : "";
    const note = clip?.note?.trim();

    const actions: {
      key: string;
      label: string;
      icon: LucideIcon;
      onPress: () => void;
    }[] = [];
    const destructiveActions: typeof actions = [];

    if (clip) {
      if (onSave && !clip.galleryUri && (clip.path || !isPhoto)) {
        actions.push({
          key: "save",
          label: "Save to device",
          icon: Download,
          onPress: () => run(onSave),
        });
      }
      actions.push({
        key: "edit",
        label: isPhoto ? "Edit photo" : "Edit clip",
        icon: Pencil,
        onPress: () => run(onEdit),
      });
      actions.push({
        key: "share",
        label: "Share clip",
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
        label: "Delete clip",
        icon: Trash2,
        onPress: () => run(onDelete),
      });
    }

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.popover }}
        handleIndicatorStyle={{ backgroundColor: colors.border }}
        enablePanDownToClose
        onDismiss={onClose}
      >
        <BottomSheetView style={{ flex: 1, paddingBottom: sheetBottom }}>
          <BottomSheetScrollView
            contentContainerStyle={{
              paddingHorizontal: 24,
              paddingTop: 8,
              paddingBottom: 12,
            }}
          >
            {clip && (
              <>
                <Text
                  numberOfLines={2}
                  className="text-[22px] leading-[28px] font-bold text-foreground"
                >
                  {clip.title}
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
            )}
          </BottomSheetScrollView>

          {clip ? (
            <View className="border-t border-border/40 px-6 pt-3 gap-2">
              <TouchableOpacity
                onPress={() => run(onPlay)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={isPhoto ? "Open photo" : "Play clip"}
                className="min-h-12 flex-row items-center gap-3 rounded-md border border-primary bg-primary px-4"
              >
                <Icon
                  as={isPhoto ? ImageIcon : Play}
                  size={18}
                  className={
                    isPhoto
                      ? "text-primary-foreground"
                      : "text-primary-foreground fill-primary-foreground"
                  }
                />
                <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
                  {isPhoto ? "Open photo" : "Play clip"}
                </Text>
              </TouchableOpacity>
              {actions.length > 0 || destructiveActions.length > 0 ? (
                <View className="h-px bg-border/50 my-1" />
              ) : null}
              {compact ? (
                <View className="gap-2">
                  {actions
                    .reduce<(typeof actions)[]>(
                      (rows, _action, index, list) => {
                        if (index % 2 === 0)
                          rows.push(list.slice(index, index + 2));
                        return rows;
                      },
                      [],
                    )
                    .map((row) => (
                      <View
                        key={row.map((action) => action.key).join("-")}
                        className="flex-row gap-2"
                      >
                        {row.map((action) => (
                          <TouchableOpacity
                            key={action.key}
                            onPress={action.onPress}
                            activeOpacity={0.7}
                            accessibilityRole="button"
                            accessibilityLabel={action.label}
                            className="min-h-11 flex-1 flex-row items-center gap-2 rounded-md border border-border/60 bg-muted/40 px-3"
                          >
                            <Icon
                              as={action.icon}
                              size={16}
                              className="text-foreground"
                            />
                            <Text
                              numberOfLines={2}
                              className="flex-1 text-foreground text-[13px] leading-[16px] font-semibold"
                            >
                              {action.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                        {row.length === 1 ? <View className="flex-1" /> : null}
                      </View>
                    ))}
                </View>
              ) : (
                actions.map((action) => (
                  <TouchableOpacity
                    key={action.key}
                    onPress={action.onPress}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={action.label}
                    className="min-h-12 flex-row items-center gap-3 rounded-md border border-border/60 bg-muted/40 px-4"
                  >
                    <Icon
                      as={action.icon}
                      size={18}
                      className="text-foreground"
                    />
                    <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
                      {action.label}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
              {destructiveActions.length > 0 && actions.length > 0 ? (
                <View className="h-px bg-border/50 my-1" />
              ) : null}
              {destructiveActions.map((action) => (
                <TouchableOpacity
                  key={action.key}
                  onPress={action.onPress}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  className="min-h-10 flex-row items-center gap-3 rounded-md border border-primary/20 bg-primary/10 px-4"
                >
                  <Icon
                    as={action.icon}
                    size={18}
                    className="text-primary/70"
                  />
                  <Text className="text-primary/70 text-[15px] leading-[22px] font-semibold">
                    {action.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

ClipActionsSheet.displayName = "ClipActionsSheet";

export default ClipActionsSheet;
