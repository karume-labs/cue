import { View } from "react-native";
import { GestureLayer } from "@/features/player/components/GestureLayer";
import type { useSeekGestures } from "@/features/player/hooks/use-seek-gestures";

interface ReelGestureLayerProps {
  seeks: ReturnType<typeof useSeekGestures>;
  onTogglePlay: () => void;
}

const noop = () => {};

// The player's gesture layer for a reel page: a tap plays or pauses, a double
// tap on a side seeks, and a long press seeks while the finger stays down.
// Swipes stay with the reel list, and a reel has no brightness or volume pan.
export const ReelGestureLayer = ({
  seeks,
  onTogglePlay,
}: ReelGestureLayerProps) => (
  <View className="absolute inset-0">
    <GestureLayer
      disableSwipe
      onSingleTap={onTogglePlay}
      onCenterTap={onTogglePlay}
      onDoubleTapLeft={seeks.seekBackward}
      onDoubleTapRight={seeks.seekForward}
      onControlsInteract={noop}
      onLongPressStart={seeks.handleLongPressStart}
      onLongPressEnd={seeks.handleLongPressEnd}
      onSwipeStart={noop}
      onSwipeUpdate={noop}
      onSwipeEnd={noop}
      onPinch={noop}
    />
  </View>
);
