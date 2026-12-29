import { StatusBar } from "expo-status-bar";
import { FlatList, View } from "react-native";
import { ReelScreenContentPart2 } from "@/features/reels/components/ReelScreenContentPart2";
import type { useReelScreenState } from "@/features/reels/components/use-reel-screen-state";
import { ReelSlide } from "@/features/reels/ReelSlide";

interface ReelScreenContentProps {
  state: ReturnType<typeof useReelScreenState>;
}

export const ReelScreenContent = ({ state }: ReelScreenContentProps) => {
  const {
    handleScrollEnd,
    height,
    index,
    initialIndex,
    isFocused,
    openPlayer,
    openWatchFull,
    pages,
    paused,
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
            onOpenPlayer={openPlayer}
            onWatchFull={openWatchFull}
          />
        )}
      />

      {/* One bar for the whole reel: back, what is playing, and where it is. */}
      <ReelScreenContentPart2 state={state} />
    </View>
  );
};
