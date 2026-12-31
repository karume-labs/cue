import type { BottomSheetBackdropProps } from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import type { LucideIcon } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import { useStickyActiveList } from "@/components/ui/StickyActiveItem";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export interface ChoiceSettingProps<T extends string> {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  description: string;
  value: T;
  options: readonly ChoiceOption<T>[];
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  saveLabel?: string;
  bordered?: boolean;
  /** Opens the options sheet when the screen appears. */
  autoOpen?: boolean;
}

export const ChoiceSettingState = <T extends string>({
  icon,
  title,
  subtitle,
  description,
  value,
  options,
  onChange,
  accessibilityLabel,
  saveLabel = "Save",
  bordered = false,
  autoOpen = false,
}: ChoiceSettingProps<T>) => {
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const sheetRef = useRef<BottomSheetModal>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<T>(value);
  const snapPoints = useSheetSnapPoints(options.length > 2 ? "65%" : "50%");
  // The chosen option stays in view while the list scrolls.
  const sticky = useStickyActiveList("vertical", { surface: "popover" });

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const openSheet = useCallback(() => {
    setDraft(value);
    setSheetOpen(true);
    sheetRef.current?.present();
  }, [value]);

  const autoOpened = useRef(false);
  useEffect(() => {
    if (!autoOpen) {
      autoOpened.current = false;
      return;
    }
    if (autoOpened.current) return;
    autoOpened.current = true;
    // Wait for the Settings screen to finish its push animation.
    const timer = setTimeout(openSheet, 350);
    return () => clearTimeout(timer);
  }, [autoOpen, openSheet]);

  const save = () => {
    sheetRef.current?.dismiss();
    if (draft !== value) onChange(draft);
  };
  return {
    accessibilityLabel,
    bordered,
    colors,
    description,
    draft,
    icon,
    openSheet,
    options,
    renderBackdrop,
    save,
    saveLabel,
    setDraft,
    setSheetOpen,
    sheetBottom,
    sheetOpen,
    sheetRef,
    snapPoints,
    sticky,
    subtitle,
    title,
  };
};

export const useChoiceSettingState = ChoiceSettingState;
