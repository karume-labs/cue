import { SlidersHorizontal } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/Icon";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { Text } from "@/components/ui/Text";
import { ToggleDownloadStatus } from "@/features/downloads/components/ToggleDownloadStatus";
import type { useDownloadsScreenState } from "@/features/downloads/components/use-downloads-screen-state";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { notifyOpening } from "@/lib/navigation-toast";

interface DownloadsScreenContentPart2Props {
  state: ReturnType<typeof useDownloadsScreenState>;
}

export const DownloadsScreenContentPart2 = ({
  state,
}: DownloadsScreenContentPart2Props) => {
  const {
    activeDownloads,
    allPaused,
    embedded,
    handleToggleAll,
    index,
    setIndex,
    settingsSheetRef,
    toggleAction,
  } = state;
  return (
    <View
      className="flex-row items-center gap-2 px-5 mb-2 w-full self-center"
      style={{ maxWidth: 900 }}
    >
      <View className="flex-1">
        <Tabs
          value={index === 0 ? "active" : "completed"}
          onValueChange={(value) => {
            const next = value === "completed" ? 1 : 0;
            if (next === index) return;
            setIndex(next);
            notifyOpening(
              next === 1 ? "Completed Downloads" : "Active Downloads",
            );
          }}
          className="w-full"
        >
          <TabsList className="w-full">
            <TabsTrigger value="active" className="flex-1">
              <Text className="text-[15px] leading-[22px] font-medium">
                Active
              </Text>
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex-1">
              <Text className="text-[15px] leading-[22px] font-medium">
                Completed
              </Text>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </View>
      {index === 0 && activeDownloads.length > 0 && (
        <ToggleDownloadStatus
          isAllPaused={toggleAction ? toggleAction === "resume" : allPaused}
          busy={toggleAction !== null}
          onToggle={handleToggleAll}
        />
      )}
      {!embedded && (
        <HelpTouchable
          help={HELP.downloadSettings}
          onPress={() => settingsSheetRef.current?.present()}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Download settings"
          className="size-11 items-center justify-center rounded-md border border-border bg-card"
        >
          <Icon as={SlidersHorizontal} size={18} className="text-foreground" />
        </HelpTouchable>
      )}
    </View>
  );
};
