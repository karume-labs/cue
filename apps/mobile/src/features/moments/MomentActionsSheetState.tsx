import { Image as ImageIcon, Play } from "lucide-react-native";
import type { ForwardedRef } from "react";
import { TouchableOpacity, View } from "react-native";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useMomentActionsSheetStatePart2 } from "@/features/moments/MomentActionsSheetStatePart2";
import type { MomentActionsSheetProps } from "@/features/moments/moment-actions-sheet-props";

export type { MomentActionsSheetProps } from "@/features/moments/moment-actions-sheet-props";

export const MomentActionsSheetState = (
  props: MomentActionsSheetProps,
  ref: ForwardedRef<BottomSheetModal>,
) => {
  const useMomentActionsSheetStatePart2Result = useMomentActionsSheetStatePart2(
    props,
    ref,
  );
  const { moment, onPlay, onClose } = useMomentActionsSheetStatePart2Result;
  const { colors, sheetBottom, compact } =
    useMomentActionsSheetStatePart2Result;
  const { actionsInScroll, snapPoints, renderBackdrop } =
    useMomentActionsSheetStatePart2Result;
  const { run, isPhoto, actions } = useMomentActionsSheetStatePart2Result;
  const { destructiveActions, details } = useMomentActionsSheetStatePart2Result;
  const actionsBlock = moment ? (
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
        accessibilityLabel={isPhoto ? "Open photo" : "Play moment"}
        className="min-h-12 flex-row items-center gap-3 rounded-md border border-primary bg-primary px-4"
      >
        <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
          {isPhoto ? "Open photo" : "Play moment"}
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

export const useMomentActionsSheetState = MomentActionsSheetState;
