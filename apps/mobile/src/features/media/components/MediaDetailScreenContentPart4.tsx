import { View } from "react-native";
import { MediaPrimaryAction } from "@/features/media/components/MediaPrimaryAction";
import type { useMediaDetailViewState } from "@/features/media/components/use-media-detail-view-state";
import { MAX_CONTENT_WIDTH } from "@/lib/responsive";

interface MediaDetailScreenContentPart4Props {
  state: ReturnType<typeof useMediaDetailViewState> & {
    movie: NonNullable<ReturnType<typeof useMediaDetailViewState>["movie"]>;
  };
}

export const MediaDetailScreenContentPart4 = ({
  state,
}: MediaDetailScreenContentPart4Props) => {
  const {
    handleDownloadPress,
    handlePrimaryPlay,
    insets,
    isDownloadLoading,
    isPlayLoading,
    movie,
    primaryPlayDisabled,
    primaryPlayLabel,
    activeDownload,
    completeDownloads,
    handleToggleReminder,
    pausedDownload,
    progress,
    reminderSet,
  } = state;
  return (
    <View
      className="border-t border-border/40 bg-background px-5 pt-3"
      style={{ paddingBottom: insets.bottom + 12 }}
    >
      <View
        className="flex-row gap-3 w-full self-center"
        style={{ maxWidth: MAX_CONTENT_WIDTH }}
      >
        <MediaPrimaryAction
          movie={movie}
          activeDownload={activeDownload}
          pausedDownload={pausedDownload}
          completeDownloads={completeDownloads}
          progress={progress}
          isPlayLoading={isPlayLoading}
          isDownloadLoading={isDownloadLoading}
          playLabel={primaryPlayLabel}
          playDisabled={primaryPlayDisabled}
          onPrimaryPlay={handlePrimaryPlay}
          onDownloadPress={handleDownloadPress}
          reminderSet={reminderSet}
          onToggleReminder={() => void handleToggleReminder()}
        />
      </View>
    </View>
  );
};
