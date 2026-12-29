import { useCallback, useEffect, useRef, useState } from "react";
import { useHelpOpen } from "@/features/help";

// Show/hide the control chrome with a 3s auto-hide timeout. All interactions
// (taps, seeks, sheet opens) refresh the timer through interactControls.
// While a long-press label or its help dialog is open the controls stay up.
export const useControlsVisibility = () => {
  const [showControls, setShowControls] = useState(true);
  const controlsTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const helpOpen = useHelpOpen();
  const helpOpenRef = useRef(helpOpen);
  helpOpenRef.current = helpOpen;

  const clearHide = useCallback(() => {
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = undefined;
  }, []);

  const hideLater = useCallback(() => {
    clearHide();
    controlsTimeout.current = setTimeout(() => {
      controlsTimeout.current = undefined;
      if (helpOpenRef.current) return;
      setShowControls(false);
    }, 3000);
  }, [clearHide]);

  const interactControls = useCallback(() => {
    setShowControls(true);
    hideLater();
  }, [hideLater]);

  const toggleControls = useCallback(() => {
    setShowControls((prev) => {
      clearHide();
      if (!prev) {
        hideLater();
      }
      return !prev;
    });
  }, [clearHide, hideLater]);

  useEffect(() => {
    interactControls();
    return clearHide;
  }, [interactControls, clearHide]);

  useEffect(() => {
    if (helpOpen) {
      clearHide();
      setShowControls(true);
      return;
    }
    hideLater();
  }, [helpOpen, clearHide, hideLater]);

  return { showControls, setShowControls, interactControls, toggleControls };
};
