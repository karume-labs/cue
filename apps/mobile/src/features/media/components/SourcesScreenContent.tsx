import { ChevronLeft, X } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Icon } from "@/components/ui/Icon";
import { Skeleton } from "@/components/ui/Skeleton";
import { Text } from "@/components/ui/Text";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { BulkDownloadBar } from "@/features/media/components/BulkDownloadBar";
import { SourcesScreenContentPart2 } from "@/features/media/components/SourcesScreenContentPart2";
import type { useSourcesScreenState } from "@/features/media/components/use-sources-screen-state";
import { router } from "@/lib/navigation";

interface SourcesScreenContentProps {
  state: ReturnType<typeof useSourcesScreenState>;
}

export const SourcesScreenContent = ({ state }: SourcesScreenContentProps) => {
  const {
    bulkBusy,
    canSelect,
    clearSelection,
    handleBulkDownload,
    handleClearTarget,
    handleToggleSelectionMode,
    hasTorrents,
    isLoading,
    mode,
    movie,
    selectAllVisible,
    selectedTorrents,
    selectionMode,
    target,
    visibleTorrents,
  } = state;
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      // A style, not only the class: with `flex-1` alone the container had no
      // height, so the source list (the only flexible child) collapsed to 0 px
      // and drew nothing, while the header above it still painted.
      style={{ flex: 1 }}
      className="bg-background"
    >
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 gap-3 border-b border-border/40 bg-background">
        <HelpTouchable
          help={HELP.back}
          onPress={() => router.back()}
          className="size-10 bg-muted items-center justify-center rounded-md border border-border/10"
        >
          <Icon as={ChevronLeft} size={20} className="text-foreground" />
        </HelpTouchable>
        <View className="flex-1">
          <Text
            className="text-foreground font-bold text-[17px] leading-[24px]"
            numberOfLines={1}
          >
            {mode === "stream" ? "Choose what to watch" : "Choose a source"}
          </Text>
          {/* The loaded subtitle is a 13/18 line directly under the title. */}
          {isLoading ? (
            <Skeleton className="h-[18px] w-32 rounded-md" />
          ) : (
            <Text
              className="text-muted-foreground text-[13px] leading-[18px]"
              numberOfLines={1}
            >
              {movie?.title ?? ""}
            </Text>
          )}
        </View>
        {canSelect && !isLoading && hasTorrents && (
          <TouchableOpacity
            accessibilityLabel="Clear season or episode"
            onPress={handleToggleSelectionMode}
            activeOpacity={0.7}
            className={`min-h-9 px-4 justify-center rounded-xs border border-border/60 ${selectionMode ? "bg-primary border-primary" : "bg-muted/50"}`}
          >
            <Text
              className={`text-[13px] leading-[18px] font-bold ${selectionMode ? "text-primary-foreground" : "text-foreground"}`}
            >
              {selectionMode ? "Done" : "Select"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Target badge */}
      {target.season != null && (
        <View className="flex-row items-center justify-between bg-primary/10 border border-primary/20 rounded-md mx-4 mt-3 px-4 py-2.5">
          <Text className="text-primary text-[15px] leading-[22px] font-bold">
            {target.episode != null
              ? `S${target.season}E${target.episode}`
              : `Season ${target.season}`}
          </Text>
          <HelpTouchable
            help={HELP.sourcesClearTarget}
            onPress={handleClearTarget}
            hitSlop={8}
            className="p-1"
          >
            <Icon as={X} size={16} className="text-primary" />
          </HelpTouchable>
        </View>
      )}

      {/* Search + filters, in the same shape as the home search bar */}
      <SourcesScreenContentPart2 state={state} />

      {selectionMode && selectedTorrents.length > 0 && (
        <BulkDownloadBar
          count={selectedTorrents.length}
          busy={bulkBusy}
          onSelectAll={() => selectAllVisible(visibleTorrents)}
          onClear={clearSelection}
          onDownload={handleBulkDownload}
        />
      )}
    </SafeAreaView>
  );
};
