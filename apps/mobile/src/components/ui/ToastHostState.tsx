import type { ReactNode } from "react";
import { useCallback, useEffect, useState } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TOAST_MAX_WIDTH } from "@/components/ui/toast-constants";
import type { ToastItem } from "@/features/shared/store/toast-store";
import { useToastStore } from "@/features/shared/store/toast-store";

export { ToastRow } from "@/components/ui/ToastRow";

export interface ShownToast {
  toast: ToastItem;
  /** False once the toast left the store and is fading out. */
  visible: boolean;
}

// The toast layer. It sits above every screen near the bottom edge and holds
// up to three toasts in one stack, newest at the bottom. A toast that leaves
// the store stays mounted while it fades out. `leading` rides at the top of
// the same stack, for the fixed offline alert: it then never covers a toast
// and a toast never covers it.
export interface ToastHostProps {
  leading?: ReactNode;
}

export const ToastHostState = ({ leading }: ToastHostProps) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);
  const [shown, setShown] = useState<ShownToast[]>([]);

  useEffect(() => {
    setShown((prev) => {
      const activeIds = new Set(toasts.map((toast) => toast.id));
      // Toasts that left the store fade out where they were.
      const next = prev.map((item) =>
        activeIds.has(item.toast.id) || !item.visible
          ? item
          : { ...item, visible: false },
      );
      const knownIds = new Set(prev.map((item) => item.toast.id));
      for (const toast of toasts) {
        if (!knownIds.has(toast.id)) next.push({ toast, visible: true });
      }
      return next;
    });
  }, [toasts]);

  const removeShown = useCallback((id: number) => {
    setShown((prev) => prev.filter((item) => item.toast.id !== id));
  }, []);

  const maxWidth = Math.min(TOAST_MAX_WIDTH, width - 32);
  return { dismiss, insets, leading, maxWidth, removeShown, shown };
};

export const useToastHostState = ToastHostState;
