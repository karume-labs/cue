import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { BellRing, Trash2 } from "lucide-react-native";
import { forwardRef, useCallback, useMemo } from "react";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/bottom-sheet-modal";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { releaseDateOf, releaseLabel } from "@/features/media/utils/release";
import { cancelReleaseReminder } from "@/features/reminders/releaseReminders";
import { useAppStore } from "@/features/shared/store/useAppStore";
import { useBottomInset } from "@/lib/safeArea";
import { useThemeColors } from "@/lib/useThemeColors";
import { DownloadService } from "@/services/downloads/DownloadManager";

const MODES = [
  {
    value: "batch" as const,
    label: "All at once",
    hint: "Every download runs together and shares the connection.",
  },
  {
    value: "oneAtATime" as const,
    label: "One at a time",
    hint: "Downloads wait in a queue and run one after another.",
  },
];

const manualDateLabel = (isoDate: string): string => {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// Download settings, opened from the Downloads screen: how many downloads run
// together, and the release reminders saved from unreleased titles.
const DownloadSettingsSheet = forwardRef<BottomSheetModal>((_, ref) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const downloadMode = useAppStore(
    (state) => state.settings.downloadMode ?? "batch",
  );
  const updateSettings = useAppStore((state) => state.updateSettings);
  const reminders = useAppStore((state) => state.releaseReminders ?? {});
  const removeReleaseReminder = useAppStore(
    (state) => state.removeReleaseReminder,
  );
  const reminderList = Object.values(reminders);
  const snapPoints = useMemo(() => ["60%"], []);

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

  const chooseMode = (mode: "batch" | "oneAtATime") => {
    updateSettings({ downloadMode: mode });
    // Applies the new mode to rows already saved: queued rows start at once
    // for "All at once", and extras pause for "One at a time".
    void DownloadService.enforceDownloadMode();
  };

  const removeReminder = async (movieId: string) => {
    await cancelReleaseReminder(movieId);
    removeReleaseReminder(movieId);
  };

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      enablePanDownToClose
    >
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 16,
          paddingBottom: sheetBottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[22px] leading-[28px] font-bold text-foreground mb-6">
          Download settings
        </Text>

        <Text className="text-[13px] leading-[18px] font-semibold text-muted-foreground uppercase tracking-widest mb-3">
          Download mode
        </Text>
        <View className="gap-2 mb-8">
          {MODES.map((mode) => {
            const selected = downloadMode === mode.value;
            return (
              <TouchableOpacity
                key={mode.value}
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
            );
          })}
        </View>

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
                    className="size-8 items-center justify-center rounded-xs bg-destructive/10 border border-destructive/20"
                  >
                    <Icon as={Trash2} size={14} className="text-destructive" />
                  </HelpTouchable>
                </View>
              );
            })}
          </View>
        )}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

DownloadSettingsSheet.displayName = "DownloadSettingsSheet";

export default DownloadSettingsSheet;
