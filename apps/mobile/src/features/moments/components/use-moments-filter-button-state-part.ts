import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { BottomSheetModal } from "@/components/ui/BottomSheetModal";
import type {
  Draft,
  MomentsFilterButtonProps,
} from "@/features/moments/components/moments-filter-button-types";
import { setOverlayOpen } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useThemeColors } from "@/lib/use-theme-colors";

export const useMomentsFilterButtonStatePart = (
  props: MomentsFilterButtonProps,
) => {
  const { likedOnly, categoryId, kind, origin, onChange } = props;
  const colors = useThemeColors();
  const sheetBottom = useBottomInset();
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const overlayId = useId();
  useEffect(() => () => setOverlayOpen(overlayId, false), [overlayId]);

  const snapPoints = useSheetSnapPoints("55%");
  const [draft, setDraft] = useState<Draft>({
    likedOnly,
    categoryId,
    kind,
    origin,
  });

  const appliedCount =
    (likedOnly ? 1 : 0) +
    (categoryId ? 1 : 0) +
    (kind !== "all" ? 1 : 0) +
    (origin !== "all" ? 1 : 0);
  const draftCount =
    (draft.likedOnly ? 1 : 0) +
    (draft.categoryId ? 1 : 0) +
    (draft.kind !== "all" ? 1 : 0) +
    (draft.origin !== "all" ? 1 : 0);

  const handleOpenPress = useCallback(() => {
    setDraft({ likedOnly, categoryId, kind, origin });
    bottomSheetRef.current?.present();
  }, [likedOnly, categoryId, kind, origin]);

  const handleApply = useCallback(() => {
    onChange(draft);
    bottomSheetRef.current?.dismiss();
  }, [draft, onChange]);

  const handleReset = useCallback(() => {
    setDraft({
      likedOnly: false,
      categoryId: null,
      kind: "all",
      origin: "all",
    });
    onChange({
      likedOnly: false,
      categoryId: null,
      kind: "all",
      origin: "all",
    });
  }, [onChange]);
  return {
    colors,
    sheetBottom,
    bottomSheetRef,
    overlayId,
    snapPoints,
    draft,
    setDraft,
    appliedCount,
    draftCount,
    handleOpenPress,
    handleApply,
    handleReset,
  };
};
