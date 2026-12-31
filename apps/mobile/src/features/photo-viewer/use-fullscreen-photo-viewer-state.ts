import { useCallback, useEffect, useRef, useState } from "react";
import type {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { setImmersive } from "@/lib/immersive";

export interface FullscreenPhotoViewerProps {
  visible: boolean;
  photos: string[];
  initialIndex?: number;
  /** Fill the screen with a poster; screenshots keep their whole frame. */
  fill?: boolean;
  /** False when the screen under the viewer keeps the system bars hidden. */
  restoreSystemBars?: boolean;
  onClose: () => void;
}

export const useFullscreenPhotoViewerState = ({
  visible,
  photos,
  initialIndex = 0,
  restoreSystemBars = true,
  onClose,
}: FullscreenPhotoViewerProps) => {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<string>>(null);
  const startIndex = Math.min(
    Math.max(0, initialIndex),
    Math.max(0, photos.length - 1),
  );
  const [activeIndex, setActiveIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const [controls, setControls] = useState(true);
  const controlsRef = useRef(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
  }, []);

  const showControls = useCallback(() => {
    controlsRef.current = true;
    setControls(true);
    clearTimer();
    hideTimer.current = setTimeout(() => {
      controlsRef.current = false;
      setControls(false);
    }, 3500);
  }, [clearTimer]);

  const hideControls = useCallback(() => {
    clearTimer();
    controlsRef.current = false;
    setControls(false);
  }, [clearTimer]);

  const toggleControls = useCallback(() => {
    if (controlsRef.current) hideControls();
    else showControls();
  }, [hideControls, showControls]);

  useEffect(() => {
    if (!visible) return;
    setImmersive(true);
    return () => {
      if (restoreSystemBars) setImmersive(false);
    };
  }, [visible, restoreSystemBars]);

  useEffect(() => {
    if (!visible) {
      clearTimer();
      return;
    }
    const next = Math.min(
      Math.max(0, initialIndex),
      Math.max(0, photos.length - 1),
    );
    setActiveIndex(next);
    setZoomed(false);
    showControls();
    const frame = requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({
        offset: next * width,
        animated: false,
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimer();
    };
  }, [visible, initialIndex, photos.length, width, showControls, clearTimer]);

  const handleClose = useCallback(() => {
    clearTimer();
    onClose();
  }, [clearTimer, onClose]);

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(event.nativeEvent.contentOffset.x / width);
      setActiveIndex(Math.min(Math.max(0, next), photos.length - 1));
      setZoomed(false);
      showControls();
    },
    [photos.length, showControls, width],
  );

  const handleZoomChange = useCallback(
    (isZoomed: boolean) => {
      setZoomed(isZoomed);
      if (isZoomed) hideControls();
    },
    [hideControls],
  );

  return {
    activeIndex,
    controls,
    handleClose,
    handleMomentumScrollEnd,
    handleZoomChange,
    height,
    insets,
    listRef,
    photos,
    startIndex,
    toggleControls,
    visible,
    width,
    zoomed,
  };
};
