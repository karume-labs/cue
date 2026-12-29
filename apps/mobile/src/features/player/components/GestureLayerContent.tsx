import { Pressable } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";
import type { useGestureLayerState } from "@/features/player/components/use-gesture-layer-state";

interface GestureLayerContentProps {
  state: ReturnType<typeof useGestureLayerState>;
}

export const GestureLayerContent = ({ state }: GestureLayerContentProps) => {
  const { composed, handlePress } = state;
  return (
    <GestureDetector gesture={composed}>
      <Pressable
        className="absolute inset-0 z-0 bg-transparent"
        onPress={(event) => handlePress(event.nativeEvent.pageX)}
      />
    </GestureDetector>
  );
};
