import type { BottomSheetModal } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useRef } from "react";

// A bottom sheet opened by React state instead of a ref call. The library
// locks a modal that is dismissed before it was presented, so dismiss() runs
// only while the sheet is really open.
export const useControlledSheet = (open: boolean) => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const isPresented = useRef(false);

  useEffect(() => {
    if (open && !isPresented.current) {
      isPresented.current = true;
      sheetRef.current?.present();
    } else if (!open && isPresented.current) {
      isPresented.current = false;
      sheetRef.current?.dismiss();
    }
  }, [open]);

  const handleDismiss = useCallback(() => {
    isPresented.current = false;
  }, []);

  return { sheetRef, handleDismiss };
};
