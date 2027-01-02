import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { FlatList, View } from "react-native";
import { CategorySheet } from "@/features/moments/CategorySheet";
import { FullscreenPhotoViewer } from "@/features/photo-viewer/FullscreenPhotoViewer";
import { ReelScreenContentPart2 } from "@/features/reels/components/ReelScreenContentPart2";
import type { useReelScreenState } from "@/features/reels/components/use-reel-screen-state";
import { ReelSlide } from "@/features/reels/ReelSlide";
import { setImmersive } from "@/lib/immersive";

interface ReelScreenContentProps {
  state: ReturnType<typeof useReelScreenState>;
}

export const ReelScreenContent = ({ state }: ReelScreenContentProps) => {
  // The reel stays full screen while it is open; the photo viewer leaves the
  // system bars hidden when it closes back onto the reel.
  useEffect(() => () => setImmersive(false), []);
  const {
    closeCollections,
    closePeep,
    collectionsOpen,
    collectionsSelectedId,
    handleScrollEnd,
    height,
    index,
    initialIndex,
    isFocused,
    markRewatch,
    openCollections,
    openPeep,
    openPlayer,
    openWatchFull,
    pages,
    paused,
    photoViewer,
    selectCollection,
    setPaused,
    toggleLike,
  } = state;
  return (
    <View className="flex-1 bg-black">
      <StatusBar hidden />
      <FlatList
        data={pages}
        keyExtractor={(entry) => entry.id}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        initialScrollIndex={initialIndex}
        getItemLayout={(_, itemIndex) => ({
          length: height,
          offset: height * itemIndex,
          index: itemIndex,
        })}
        onMomentumScrollEnd={handleScrollEnd}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        renderItem={({ item, index: itemIndex }) => (
          <ReelSlide
            entry={item}
            height={height}
            active={itemIndex === index && isFocused}
            paused={paused}
            onTogglePaused={() => setPaused((value) => !value)}
            onLike={toggleLike}
            onRewatch={markRewatch}
            onOpenCollections={openCollections}
            onOpenPlayer={openPlayer}
            onPeep={openPeep}
            onWatchFull={openWatchFull}
          />
        )}
      />

      {/* One bar for the whole reel: back, what is playing, and where it is. */}
      <ReelScreenContentPart2 state={state} />
      <FullscreenPhotoViewer
        visible={photoViewer != null}
        photos={photoViewer?.photos ?? []}
        initialIndex={photoViewer?.index ?? 0}
        restoreSystemBars={false}
        onClose={closePeep}
      />
      <CategorySheet
        visible={collectionsOpen}
        selectedId={collectionsSelectedId}
        title="Collections"
        onSelect={selectCollection}
        onClose={closeCollections}
      />
    </View>
  );
};
