import { GestureLayerContent } from "@/features/player/components/GestureLayerContent";
import {
  type GestureLayerProps,
  useGestureLayerState,
} from "@/features/player/components/use-gesture-layer-state";

export const GestureLayer = (props: GestureLayerProps) => {
  const state = useGestureLayerState(props);
  return <GestureLayerContent state={state} />;
};
