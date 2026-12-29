import { BottomSheetScrollView } from "@gorhom/bottom-sheet";
import { BellRing, Trash2 } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import {
  dismissSheet,
  SheetCloseButton,
} from "@/components/ui/SheetCloseButton";
import { StickyActiveItem } from "@/components/ui/StickyActiveItem";
import { Text } from "@/components/ui/Text";
import type { useDownloadSettingsSheetState } from "@/features/downloads/components/DownloadSettingsSheetState";
import {
  MODES,
  manualDateLabel,
} from "@/features/downloads/components/DownloadSettingsSheetState";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { releaseDateOf, releaseLabel } from "@/features/media/utils/release";

interface DownloadSettingsSheetContentProps {
  state: ReturnType<typeof useDownloadSettingsSheetState>;
}

export const DownloadSettingsSheetContent = ({
  state,
}: DownloadSettingsSheetContentProps) => {
  const { chooseMode, colors, downloadMode, ref, reminderList, sticky } = state;
  const { removeReminder, renderBackdrop, sheetBottom, snapPoints } = state;
  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose
      onChange={(index) => {
        if (index >= 0) sticky.reset();
      }}
    >
      <View style={{ flex: 1 }}>
        <BottomSheetScrollView
          {...sticky.scrollProps}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 16,
            paddingBottom: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-[22px] leading-[28px] font-bold text-foreground mb-6">
            Download settings
          </Text>
          <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Download mode
          </Text>
          {MODES.map((mode, index) => {
            const selected = downloadMode === mode.value;
            return (
              <StickyActiveItem
                key={mode.value}
                list={sticky}
                active={selected}
                style={{
                  marginTop: index === 0 ? 0 : 8,
                  marginBottom: index === MODES.length - 1 ? 32 : 0,
                }}
              >
                <TouchableOpacity
                  onPress={() => chooseMode(mode.value)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  className={`rounded-md border p-4 ${
                    selected
                      ? "border-primary bg-primary/10"
                      : "border-border/60 bg-card"
                  }`}
                >
                  <Text
                    className={`text-[15px] leading-[22px] font-semibold ${
                      selected ? "text-primary" : "text-foreground"
                    }`}
                  >
                    {mode.label}
                  </Text>
                  <Text className="text-[13px] leading-[18px] text-muted-foreground mt-0.5">
                    {mode.hint}
                  </Text>
                </TouchableOpacity>
              </StickyActiveItem>
            );
          })}
          <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
            Release reminders
          </Text>
          {reminderList.length === 0 ? (
            <Text className="text-[13px] leading-[18px] text-muted-foreground">
              No reminders yet. Open a title that is not out and tap Remind me.
            </Text>
          ) : (
            <View className="bg-card border border-border/60 rounded-md overflow-hidden">
              {reminderList.map((movie, index) => {
                const date = releaseDateOf(movie);
                return (
                  <View
                    key={movie.id}
                    className={`flex-row items-center justify-between gap-3 p-4 ${
                      index > 0 ? "border-t border-border/10" : ""
                    }`}
                  >
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="text-[15px] leading-[22px] font-semibold text-foreground"
                      >
                        {movie.title}
                      </Text>
                      <Text className="text-[13px] leading-[18px] text-muted-foreground">
                        {date ? manualDateLabel(date) : releaseLabel(movie)}
                      </Text>
                    </View>
                    <BellRing size={16} color={colors.primary} />
                    <HelpTouchable
                      help={HELP.removeReminder}
                      onPress={() => void removeReminder(movie.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove reminder for ${movie.title}`}
                      className="size-8 items-center justify-center rounded-xs bg-primary/10 border border-primary/20"
                    >
                      <Icon as={Trash2} size={14} className="text-primary/70" />
                    </HelpTouchable>
                  </View>
                );
              })}
            </View>
          )}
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
