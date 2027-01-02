import { useEffect, useState } from "react";
import {
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

export interface ZoomablePhotoGestureProps {
  width: number;
  height: number;
  active: boolean;
  onTap: () => void;
  onZoomChange: (zoomed: boolean) => void;
}

export const useZoomablePhotoState = (props: ZoomablePhotoGestureProps) => {
  const { width, height, active, onTap, onZoomChange } = props;
  const [zoomed, setZoomed] = useState(false);
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);

  useEffect(() => {
    if (active) return;
    scale.value = 1;
    savedScale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
    savedX.value = 0;
    savedY.value = 0;
    setZoomed(false);
  }, [active, savedScale, savedX, savedY, scale, translateX, translateY]);

  const clampPan = () => {
    const boundX = (width * (Math.max(1, scale.value) - 1)) / 2;
    const boundY = (height * (Math.max(1, scale.value) - 1)) / 2;
    translateX.value = withTiming(
      Math.min(boundX, Math.max(-boundX, translateX.value)),
      { duration: 140 },
    );
    translateY.value = withTiming(
      Math.min(boundY, Math.max(-boundY, translateY.value)),
      { duration: 140 },
    );
    savedX.value = translateX.value;
    savedY.value = translateY.value;
  };

  const pinch = usePinchGesture({
    onActivate: () => {
      savedScale.value = scale.value;
      onZoomChange(true);
    },
    onUpdate: (event) => {
      scale.value = Math.min(4, Math.max(1, savedScale.value * event.scale));
    },
    onDeactivate: () => {
      savedScale.value = scale.value;
      const next = scale.value > 1.01;
      if (!next) {
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedX.value = 0;
        savedY.value = 0;
      } else {
        clampPan();
      }
      setZoomed(next);
      onZoomChange(next);
    },
    runOnJS: true,
  });

  const pan = usePanGesture({
    enabled: zoomed,
    onActivate: () => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    },
    onUpdate: (event) => {
      const boundX = (width * (Math.max(1, scale.value) - 1)) / 2;
      const boundY = (height * (Math.max(1, scale.value) - 1)) / 2;
      translateX.value = Math.min(
        boundX,
        Math.max(-boundX, savedX.value + event.translationX),
      );
      translateY.value = Math.min(
        boundY,
        Math.max(-boundY, savedY.value + event.translationY),
      );
    },
    onDeactivate: () => {
      savedX.value = translateX.value;
      savedY.value = translateY.value;
    },
    runOnJS: true,
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    maxDuration: 280,
    onDeactivate: () => {
      if (scale.value > 1.01) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedX.value = 0;
        savedY.value = 0;
        setZoomed(false);
        onZoomChange(false);
        return;
      }
      scale.value = withTiming(2.2);
      savedScale.value = 2.2;
      setZoomed(true);
      onZoomChange(true);
    },
    runOnJS: true,
  });

  const singleTap = useTapGesture({
    numberOfTaps: 1,
    onDeactivate: () => onTap(),
    runOnJS: true,
  });

  const taps = useExclusiveGestures(doubleTap, singleTap);
  const composed = useSimultaneousGestures(pinch, pan, taps);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));
  return { animatedStyle, composed };
};
