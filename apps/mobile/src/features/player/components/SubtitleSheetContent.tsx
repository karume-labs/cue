import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Button } from "@/components/ui/Button";
import {
  dismissSheet,
  SheetCloseButton,
} from "@/components/ui/SheetCloseButton";
import { Switch } from "@/components/ui/Switch";
import { Text } from "@/components/ui/Text";
import { HELP } from "@/features/help/catalog";
import { SubtitleSheetContentPart2 } from "@/features/player/components/SubtitleSheetContentPart2";
import type { useSubtitleSheetState } from "@/features/player/components/SubtitleSheetState";
import { BORDER, FOREGROUND, POPOVER } from "@/lib/colors";
import { setOverlayOpen } from "@/lib/overlay-gate";

interface SubtitleSheetContentProps {
  state: ReturnType<typeof useSubtitleSheetState>;
}

export const SubtitleSheetContent = ({ state }: SubtitleSheetContentProps) => {
  const {
    enabled,
    onChangePosition,
    onToggleEnabled,
    overlayId,
    position,
    ref,
    renderBackdrop,
    sheetBottom,
    snapPoints,
    statusText,
    sticky,
  } = state;
  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: POPOVER /* --color-popover */ }}
      handleIndicatorStyle={{
        backgroundColor: BORDER /* --color-border */,
      }}
      enablePanDownToClose
      onChange={(index) => {
        setOverlayOpen(overlayId, index >= 0);
        if (index >= 0) sticky.reset();
      }}
    >
      {/* The sheet's own scroll view: a plain one grew past the sheet in
            landscape, so the Sync Delay controls below the list could not be
            reached. The rows keep their taps because the content panning
            gesture is off. */}
      <View style={{ flex: 1 }}>
        <BottomSheetScrollView
          {...sticky.scrollProps}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingBottom: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-[22px] leading-[28px] font-bold text-foreground mb-2">
            Subtitles
          </Text>
          {statusText && (
            <Text className="text-[13px] leading-[18px] text-muted-foreground mb-4">
              {statusText}
            </Text>
          )}
          {!statusText && <View className="mb-4" />}

          <View className="flex-row items-center justify-between mb-6">
            <Text className="text-foreground/80 text-[15px] leading-[22px]">
              Enabled
            </Text>
            <Switch
              checked={enabled}
              onCheckedChange={onToggleEnabled}
              accessibilityLabel="Toggle subtitles"
            />
          </View>

          <SubtitleSheetContentPart2 state={state} />
          <View className="flex-row items-center justify-between bg-muted/30 p-4 rounded-md mb-2">
            <Button
              help={HELP.subtitleMoveDown}
              onPress={() => onChangePosition(position - 5)}
              variant="outline"
              size="icon"
              className="size-12 border-border/50"
              disabled={!enabled || position <= 2}
              accessibilityLabel="Move subtitles down"
            >
              <ChevronDown size={20} color={FOREGROUND} />
            </Button>
            <View className="items-center">
              <Text className="text-2xl font-bold text-foreground">
                {position}%
              </Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">
                From the bottom
              </Text>
            </View>
            <Button
              help={HELP.subtitleMoveUp}
              onPress={() => onChangePosition(position + 5)}
              variant="outline"
              size="icon"
              className="size-12 border-border/50"
              disabled={!enabled || position >= 80}
              accessibilityLabel="Move subtitles up"
            >
              <ChevronUp size={20} color={FOREGROUND} />
            </Button>
          </View>
        </BottomSheetScrollView>
        <View
          style={{ paddingBottom: sheetBottom }}
          className="border-t border-border/40 px-6 pt-3"
        >
          <SheetCloseButton onPress={() => dismissSheet(ref)} />
        </View>
      </View>
    </BottomSheetModal>
  );
};
