import type {
  BottomSheetBackdropProps,
  BottomSheetScrollViewMethods,
} from "@gorhom/bottom-sheet";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import { useStickyActiveList } from "@/components/ui/StickyActiveItem";
import { mergeCategories } from "@/features/moments/predefined-categories";
import { useKeyboardVisible } from "@/lib/hooks/use-keyboard-visible";
import { useOverlayRegistration } from "@/lib/overlay-gate";
import { useSheetSnapPoints } from "@/lib/responsive";
import { useBottomInset } from "@/lib/safe-area";
import { useControlledSheet } from "@/lib/use-controlled-sheet";
import { useThemeColors } from "@/lib/use-theme-colors";
import { useCategoriesStore } from "@/stores/categories-store";

export interface CategorySheetProps {
  visible: boolean;
  /** The category the item has now, so the row shows a check. */
  selectedId?: string;
  /** Sheet heading. The reel calls these collections. */
  title?: string;
  onSelect: (categoryId: string | null) => void;
  onClose: () => void;
}

export const CategorySheetState = ({
  visible,
  selectedId,
  title = "Category",
  onSelect,
  onClose,
}: CategorySheetProps) => {
  const colors = useThemeColors();
  // The last row clears the phone's navigation bar.
  const sheetBottom = useBottomInset();
  const keyboardVisible = useKeyboardVisible();
  const snapPoints = useSheetSnapPoints("65%");
  const scrollRef = useRef<BottomSheetScrollViewMethods>(null);
  const rowY = useRef<Record<string, number>>({});
  const focusedRowY = useRef<number | null>(null);
  const { sheetRef, handleDismiss } = useControlledSheet(visible);
  // The category that is in use now stays in view while the list scrolls.
  const sticky = useStickyActiveList("vertical", { surface: "popover" });
  const userCategories = useCategoriesStore((store) => store.categories);
  const categories = mergeCategories(userCategories);
  const addCategory = useCategoriesStore((store) => store.addCategory);
  const renameCategory = useCategoriesStore((store) => store.renameCategory);
  const removeCategory = useCategoriesStore((store) => store.removeCategory);
  useOverlayRegistration(visible);
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState("");
  const [draft, setDraft] = useState<Record<string, string>>({});
  // A category takes its tag off every moment, so removing one asks first.
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  useEffect(() => {
    if (!visible) {
      setEditing(false);
      setNewName("");
      setDraft({});
      setPendingDelete(null);
    }
  }, [visible]);

  // A rename field in the list can sit behind the keyboard and the pinned
  // add row. Bring the focused row into view once the keyboard has opened.
  useEffect(() => {
    const sub = Keyboard.addListener("keyboardDidShow", () => {
      if (focusedRowY.current == null) return;
      scrollRef.current?.scrollTo({
        y: Math.max(0, focusedRowY.current - 12),
        animated: true,
      });
    });
    return () => sub.remove();
  }, []);

  const create = () => {
    const entry = addCategory(newName);
    setNewName("");
    if (entry) onSelect(entry.id);
  };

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
  return {
    categories,
    colors,
    create,
    draft,
    editing,
    focusedRowY,
    handleDismiss,
    keyboardVisible,
    newName,
    onClose,
    onSelect,
    pendingDelete,
    removeCategory,
    renameCategory,
    renderBackdrop,
    rowY,
    scrollRef,
    selectedId,
    setDraft,
    setEditing,
    setNewName,
    setPendingDelete,
    sheetBottom,
    sheetRef,
    snapPoints,
    sticky,
    title,
  };
};

export const useCategorySheetState = CategorySheetState;
