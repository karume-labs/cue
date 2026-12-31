import {
  Download as DownloadIcon,
  FilePlay,
  Library as LibraryIcon,
  SlidersHorizontal,
} from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import DownloadsScreen from "@/app/(tabs)/downloads";
import { BrowseMoviesGrid } from "@/components/core/BrowseMoviesGrid";
import { FilterBottomSheetButton } from "@/components/core/FilterBottomSheetButton";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Text";
import { CuesSection } from "@/features/cues/components/CuesSection";
import { ContinueWatchingCarousel } from "@/features/discover/components/ContinueWatchingCarousel";
import { ExploreRecommendations } from "@/features/discover/components/ExploreRecommendations";
import { HelpTouchable } from "@/features/help";
import { HELP } from "@/features/help/catalog";
import { pickFileToPlay } from "@/features/player/lib/play-file-from-device";
import { PlaylistCarousel } from "@/features/playlists/components/PlaylistCarousel";
import type { useLibraryScreenState } from "@/features/shared/components/LibraryScreenState";
import { LibraryEmpty } from "@/features/shared/components/LibraryScreenState";
import { showLongPressHint } from "@/lib/long-press-feedback";

interface LibraryScreenContentPart2Props {
  state: ReturnType<typeof useLibraryScreenState>;
}

export const LibraryScreenContentPart2 = ({
  state,
}: LibraryScreenContentPart2Props) => {
  const {
    downloadsMounted,
    handleRefresh,
    movies,
    openSettingsRequest,
    refreshing,
    segment,
    setFilters,
    setOpenSettingsRequest,
    showActiveRequest,
    toggleSegment,
  } = state;
  return (
    <>
      <View className="flex-row items-center gap-3 pt-3 px-4">
        <Text variant="title" className="flex-1 text-foreground">
          {segment === "library" ? "Library" : "Downloads"}
        </Text>
        <HelpTouchable
          help={HELP.playFileFromDevice}
          onPress={() => void pickFileToPlay()}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Import and play a file from this device"
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon as={FilePlay} className="text-foreground" size={18} />
        </HelpTouchable>
        <TouchableOpacity
          onPress={toggleSegment}
          onLongPress={() =>
            showLongPressHint(segment === "library" ? "Downloads" : "Library")
          }
          accessibilityRole="button"
          accessibilityLabel={
            segment === "library" ? "Show your downloads" : "Show your library"
          }
          className="bg-card size-12 rounded-md border border-border items-center justify-center"
        >
          <Icon
            as={segment === "library" ? DownloadIcon : LibraryIcon}
            className="text-foreground"
            size={18}
          />
        </TouchableOpacity>
        {/* The last icon keeps its slot on both segments: Library filters on
              the library side, download settings on the downloads side. */}
        {segment === "library" ? (
          <FilterBottomSheetButton onFilterChange={setFilters} />
        ) : (
          <HelpTouchable
            help={HELP.downloadSettings}
            onPress={() => setOpenSettingsRequest((value) => value + 1)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Download settings"
            className="bg-card size-12 rounded-md border border-border items-center justify-center"
          >
            <Icon
              as={SlidersHorizontal}
              className="text-foreground"
              size={18}
            />
          </HelpTouchable>
        )}
      </View>

      <View className="pt-3" />

      <View
        style={{
          flex: 1,
          display: segment === "library" ? "flex" : "none",
        }}
      >
        <BrowseMoviesGrid
          movies={movies}
          emptyComponent={<LibraryEmpty />}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          Header={
            <>
              <ContinueWatchingCarousel />
              <CuesSection />
              <PlaylistCarousel />
              <ExploreRecommendations />
            </>
          }
        />
      </View>
      {downloadsMounted && (
        <View
          style={{
            flex: 1,
            display: segment === "downloads" ? "flex" : "none",
          }}
        >
          <DownloadsScreen
            embedded
            showActiveRequest={showActiveRequest}
            openSettingsRequest={openSettingsRequest}
          />
        </View>
      )}
    </>
  );
};
