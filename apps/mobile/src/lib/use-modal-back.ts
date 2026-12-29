import { useEffect, useRef } from "react";
import { BackHandler } from "react-native";
import { registerSheetCloser } from "@/lib/sheet-back";

/**
 * Closes one modal layer on hardware back before the screen underneath moves.
 * The newest open layer wins, so a bottom sheet over a modal closes first and a
 * modal over a bottom sheet closes first. Returning false keeps the layer open
 * and still consumes the back press.
 */
export const useModalBack = (active: boolean, onClose: () => unknown) => {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!active) return;
    const close = () => closeRef.current() !== false;
    const unregister = registerSheetCloser(close);
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      close,
    );
    return () => {
      unregister();
      subscription.remove();
    };
  }, [active]);
};
