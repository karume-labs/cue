import { requireOptionalNativeModule } from "expo-modules-core";
import { Platform } from "react-native";

interface SelectionColorNative {
  applySelectionForeground(color: string | null): boolean;
}

const native =
  Platform.OS === "android"
    ? requireOptionalNativeModule<SelectionColorNative>("SelectionColor")
    : null;

// Android paints only the selection background, so the selected text needs its
// own foreground colour. Other platforms keep their native selection style.
export const applySelectionForeground = (color: string | null): void => {
  native?.applySelectionForeground(color);
};
