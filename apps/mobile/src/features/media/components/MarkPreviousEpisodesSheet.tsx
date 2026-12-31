import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { Check, X } from "lucide-react-native";
import { useCallback, useEffect, useRef } from "react";
import { TouchableOpacity, View } from "react-native";
import { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { useMarkPromptStore } from "@/features/media/mark-previous-prompt";
import { router } from "@/lib/navigation";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

const promptBody = (season: number, episode: number): string => {
  if (season > 1 && episode > 1) {
    return episode === 2
      ? `Season ${season}, episode 2 is starting. Mark the earlier seasons and episode 1 as watched?`
      : `Season ${season}, episode ${episode} is starting. Mark the earlier seasons and episodes 1–${episode - 1} as watched?`;
  }
  if (season > 1) {
    return season === 2
      ? "Season 2 is starting. Mark season 1 as watched?"
      : `Season ${season} is starting. Mark seasons 1–${season - 1} as watched?`;
  }
  return episode === 2
    ? "Episode 2 is starting. Mark episode 1 as watched?"
    : `Episode ${episode} is starting. Mark episodes 1–${episode - 1} as watched?`;
};

// Shown just before the player opens for an episode in the middle of a show.
// The player opens after the user marks the earlier episodes or skips them.
export const MarkPreviousEpisodesSheet = () => {
  const pending = useMarkPromptStore((state) => state.pending);
  const editingSettings = useMarkPromptStore((state) => state.editingSettings);
  const resolve = useMarkPromptStore((state) => state.resolve);
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const sheetRef = useRef<BottomSheetModal>(null);
  // The sheet library locks a modal that is dismissed before it was presented:
  // its status then stays "dismissing", and every later present() draws
  // nothing. So dismiss() runs only while the sheet is really open.
  const isPresented = useRef(false);
  const visible = Boolean(pending && !editingSettings);

  useEffect(() => {
    if (visible && !isPresented.current) {
      isPresented.current = true;
      sheetRef.current?.present();
    } else if (!visible && isPresented.current) {
      isPresented.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  const openSettings = () => {
    useMarkPromptStore.getState().editSettings();
    router.push("/settings");
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="none"
      />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose={false}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: colors.popover }}
      handleIndicatorStyle={{ backgroundColor: colors.border }}
      onDismiss={() => {
        isPresented.current = false;
        // Back closes the sheet without a choice, so the player does not open.
        // The prompt is kept only while the user is away in Settings.
        const state = useMarkPromptStore.getState();
        if (state.pending && !state.editingSettings) state.cancel();
      }}
    >
      <BottomSheetView
        style={{ paddingBottom: sheetBottom + 16 }}
        className="px-6 pt-2 gap-4"
      >
        <View className="gap-1">
          <Text className="text-[20px] leading-[26px] font-bold text-foreground">
            Mark earlier episodes?
          </Text>
          <Text className="text-[14px] leading-[20px] text-muted-foreground">
            {pending ? promptBody(pending.season, pending.episode) : ""}
          </Text>
        </View>
        <View className="gap-2">
          <TouchableOpacity
            onPress={() => resolve(true)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Mark earlier episodes as watched"
            className="min-h-12 flex-row items-center justify-center gap-2 rounded-md bg-primary px-4"
          >
            <Text className="text-primary-foreground text-[15px] leading-[22px] font-bold">
              Mark as watched
            </Text>
            <Icon as={Check} size={18} className="text-primary-foreground" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => resolve(false)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Do not mark earlier episodes"
            className="min-h-12 flex-row items-center justify-center gap-2 rounded-md border border-border/60 bg-muted/40 px-4"
          >
            <Text className="text-foreground text-[15px] leading-[22px] font-semibold">
              Don&apos;t mark
            </Text>
            <Icon as={X} size={18} className="text-foreground" />
          </TouchableOpacity>
        </View>
        <Text className="text-[12px] leading-[16px] text-muted-foreground">
          You can set Cue to always or never mark them in{" "}
          <Text
            onPress={openSettings}
            accessibilityRole="link"
            accessibilityLabel="Open Earlier episodes settings"
            className="font-semibold text-primary underline"
          >
            Settings › Earlier episodes
          </Text>
          .
        </Text>
      </BottomSheetView>
    </BottomSheetModal>
  );
};
