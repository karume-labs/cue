import { Image as ImageIcon, Play } from "lucide-react-native";
import type { ForwardedRef } from "react";
import { TouchableOpacity, View } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useClipActionsSheetStatePart2 } from "@/features/clips/ClipActionsSheetStatePart2";
import type { ClipActionsSheetProps } from "@/features/clips/clip-actions-sheet-props";

export type { ClipActionsSheetProps } from "@/features/clips/clip-actions-sheet-props";

export const ClipActionsSheetState = (
  props: ClipActionsSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const useClipActionsSheetStatePart2Result = useClipActionsSheetStatePart2(
    props,
    ref,
  );
  const { clip, onPlay, onClose } = useClipActionsSheetStatePart2Result;
  const { colors, sheetBottom, compact } = useClipActionsSheetStatePart2Result;
  const { actionsInScroll, snapPoints, renderBackdrop } =
    useClipActionsSheetStatePart2Result;
  const { run, isPhoto, actions } = useClipActionsSheetStatePart2Result;
  const { destructiveActions, details } = useClipActionsSheetStatePart2Result;
  const actionsBlock = clip ? (
    <View
      className={`gap-2 ${
        actionsInScroll
          ? "mt-2 border-t border-border/40 pt-3"
          : "border-t border-border/40 px-6 pt-3"
      }`}
    >
      <TouchableOpacity
        onPress={() => run(onPlay)}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={isPhoto ? "Open photo" : "Play clip"}
        className="min-h-12 flex-row items-center gap-3 rounded-md border border-primary bg-primary px-4"
      >
        <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
          {isPhoto ? "Open photo" : "Play clip"}
        </Text>
        <Icon
          as={isPhoto ? ImageIcon : Play}
          size={18}
          className={
            isPhoto
              ? "text-primary-foreground"
              : "text-primary-foreground fill-primary-foreground"
          }
        />
      </TouchableOpacity>
      {actions.length > 0 || destructiveActions.length > 0 ? (
        <View className="h-px bg-border/50 my-1" />
      ) : null}
      {compact ? (
        <View className="gap-2">
          {actions
            .reduce<(typeof actions)[]>((rows, _action, index, list) => {
              if (index % 2 === 0) rows.push(list.slice(index, index + 2));
              return rows;
            }, [])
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
                    <Text
                      numberOfLines={2}
                      className="flex-1 text-foreground text-[13px] leading-[16px] font-semibold"
                    >
                      {action.label}
                    </Text>
                    <Icon
                      as={action.icon}
                      size={16}
                      className="text-foreground"
                    />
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
            <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
              {action.label}
            </Text>
            <Icon as={action.icon} size={18} className="text-foreground" />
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
          <Text className="text-primary/70 text-[15px] leading-[22px] font-semibold">
            {action.label}
          </Text>
          <Icon as={action.icon} size={18} className="text-primary/70" />
        </TouchableOpacity>
      ))}
    </View>
  ) : null;
  return {
    actionsBlock,
    actionsInScroll,
    colors,
    details,
    onClose,
    ref,
    renderBackdrop,
    sheetBottom,
    snapPoints,
  };
};

export const useClipActionsSheetState = ClipActionsSheetState;
