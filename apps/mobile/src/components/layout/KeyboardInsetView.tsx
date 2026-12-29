import { type ReactNode, useEffect, useState } from "react";
import { Keyboard, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Android 15 and newer draw the app edge to edge, so the keyboard no longer
// resizes the window and adjustResize does nothing. On those versions the
// keyboard height is added as bottom padding, so every screen and bottom sheet
// moves above the keyboard as it did with adjustResize.
const usesKeyboardInset =
  Platform.OS === "android" && Number(Platform.Version) >= 35;

interface KeyboardInsetViewProps {
  children: ReactNode;
}

export const KeyboardInsetView: React.FC<KeyboardInsetViewProps> = ({
  children,
}) => {
  const insets = useSafeAreaInsets();
  const [keyboardInset, setKeyboardInset] = useState(0);

  useEffect(() => {
    if (!usesKeyboardInset) return;
    // The keyboard event height stops at the navigation bar, so the bottom
    // safe area inset is added to clear the full keyboard area.
    const show = Keyboard.addListener("keyboardDidShow", (event) => {
      setKeyboardInset(event.endCoordinates.height + insets.bottom);
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardInset(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [insets.bottom]);

  if (!usesKeyboardInset) return <>{children}</>;

  // A bottom margin makes the view itself shorter. Bottom padding would not:
  // the bottom sheet host fills its parent and ignores the parent's padding.
  return (
    <View style={{ flex: 1, marginBottom: keyboardInset }}>{children}</View>
  );
};
